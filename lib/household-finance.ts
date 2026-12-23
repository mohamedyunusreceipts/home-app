// Loads everything the Money and Bond screens share, in one shape: who the two
// partners are, how they split costs, the recurring costs, and the bond ledger.

import type { SupabaseClient } from '@supabase/supabase-js'
import {
  accessible,
  addMonths,
  buildLedger,
  monthsBetween,
  summarise,
  type AccessRule,
  type BondSummary,
  type ExtraMode,
  type LedgerExtra,
  type LedgerInput,
  type LedgerMonth,
  type Pair,
} from '@/lib/mortgage/ledger'
import {
  monthPlan,
  ruleShareA,
  type Cost,
  type CostSplit,
  type FinanceSettings,
  type Frequency,
  type MonthPlan,
  type PaidFrom,
} from '@/lib/finance'
import { todayKey } from '@/lib/today'

export interface Person {
  id: string | null
  name: string
}

export interface CostRow extends Cost {
  debitDay: number | null
  method: string | null
  provider: string | null
  essential: boolean
  note: string | null
}

export interface BondTransaction {
  id: string
  date: string
  amount: number
  kind: 'extra_deposit' | 'withdrawal'
  /** 'both' = shared, credited by ownership. */
  who: 'a' | 'b' | 'both'
  note: string | null
}

export interface RateChange {
  id: string
  effectiveOn: string
  rate: number
  note: string | null
}

export interface PurchaseCost {
  id: string
  date: string | null
  name: string
  kind: 'cost' | 'credit'
  amount: number
  pctA: number | null
  intoBond: boolean
  note: string | null
}

export interface Bond {
  id: string
  lender: string
  accountRef: string | null
  propertyName: string | null
  principal: number
  startDate: string
  termMonths: number
  adminFee: number
  primeLinked: boolean
  primeDelta: number
  startPrime: number | null
  startRate: number
  extraMode: ExtraMode
  accessRule: AccessRule
  recurringExtraA: number
  recurringExtraB: number
  purchasePrice: number | null
  paidFrom: PaidFrom
  transactions: BondTransaction[]
  rateChanges: RateChange[]
  /** What the ledger was built from, so screens can try out changes. */
  input: LedgerInput
  ledger: LedgerMonth[]
  summary: BondSummary
  access: Pair
}

export interface HouseholdFinance {
  today: string
  a: Person
  b: Person
  /** Which partner the signed-in user is. */
  me: 'a' | 'b'
  /** False until someone has saved the split settings. */
  configured: boolean
  settings: FinanceSettings
  ruleA: number
  ownershipA: number
  defaultIncrease: number
  settleFrom: string | null
  costs: CostRow[]
  purchases: PurchaseCost[]
  bond: Bond | null
}

const firstName = (s: string | null | undefined) => (s ?? '').trim().split(/\s+/)[0] || 'Partner'
const num = (v: unknown): number => Number(v ?? 0)
const maybe = (v: unknown): number | null => (v == null ? null : Number(v))

type MemberRow = {
  user_id: string
  profiles: { display_name: string | null; email: string } | null
}

export async function loadHouseholdFinance(
  supabase: SupabaseClient,
  householdId: string,
  userId: string,
): Promise<HouseholdFinance> {
  const [members, fin, costs, purchases, mortgage, txs, rates] = await Promise.all([
    supabase
      .from('household_members')
      .select('user_id, profiles ( display_name, email )')
      .eq('household_id', householdId)
      .order('joined_at')
      .returns<MemberRow[]>(),
    supabase.from('household_finance').select('*').eq('household_id', householdId).maybeSingle(),
    supabase.from('household_costs').select('*').eq('household_id', householdId).order('created_at'),
    supabase.from('purchase_costs').select('*').eq('household_id', householdId).order('created_at'),
    supabase.from('mortgages').select('*').eq('household_id', householdId).maybeSingle(),
    supabase
      .from('mortgage_transactions')
      .select('id, occurred_on, amount, kind, contributed_by_user_id, note')
      .eq('household_id', householdId)
      .order('occurred_on', { ascending: false }),
    supabase
      .from('mortgage_rate_changes')
      .select('id, effective_on, rate, note')
      .eq('household_id', householdId)
      .order('effective_on', { ascending: false }),
  ])
  const failed = [members, fin, costs, purchases, mortgage, txs, rates].find((r) => r.error)
  if (failed?.error) throw new Error(`Could not load household finances: ${failed.error.message}`)

  const today = todayKey()
  const list = members.data ?? []
  const aId = (fin.data?.partner_a_user_id as string | undefined) ?? list[0]?.user_id ?? userId
  const rowA = list.find((m) => m.user_id === aId)
  const rowB = list.find((m) => m.user_id !== aId)
  const person = (m: MemberRow | undefined): Person => ({
    id: m?.user_id ?? null,
    name: firstName(m?.profiles?.display_name || m?.profiles?.email?.split('@')[0]),
  })

  const settings: FinanceSettings = {
    incomeA: maybe(fin.data?.income_a),
    incomeB: maybe(fin.data?.income_b),
    splitMethod: fin.data?.split_method ?? 'fixed',
    fixedPctA: fin.data ? num(fin.data.fixed_pct_a) : 50,
  }
  const ruleA = ruleShareA(settings)
  const ownershipA = fin.data ? num(fin.data.ownership_pct_a) / 100 : 0.5

  const purchaseRows: PurchaseCost[] = (purchases.data ?? []).map((p) => ({
    id: p.id,
    date: p.occurred_on,
    name: p.name,
    kind: p.kind,
    amount: num(p.amount),
    pctA: maybe(p.pct_a),
    intoBond: p.into_bond,
    note: p.note,
  }))

  let bond: Bond | null = null
  if (mortgage.data) {
    const m = mortgage.data
    const linked = Boolean(m.rate_is_prime_linked)
    const delta = num(m.prime_delta)
    const startPrime = maybe(m.start_prime_rate)
    const startRate = linked && startPrime != null ? startPrime + delta : num(m.current_annual_rate)

    const transactions: BondTransaction[] = (txs.data ?? []).map((t) => ({
      id: t.id,
      date: t.occurred_on,
      amount: num(t.amount),
      kind: t.kind,
      who: t.contributed_by_user_id == null ? 'both' : t.contributed_by_user_id === aId ? 'a' : 'b',
      note: t.note,
    }))
    const rateChanges: RateChange[] = (rates.data ?? []).map((r) => ({
      id: r.id,
      effectiveOn: r.effective_on,
      rate: num(r.rate),
      note: r.note,
    }))

    const extras: LedgerExtra[] = transactions.map((t) => {
      const signed = t.kind === 'withdrawal' ? -t.amount : t.amount
      const a = t.who === 'a' ? signed : t.who === 'b' ? 0 : signed * ownershipA
      return { date: t.date, a, b: signed - a }
    })
    for (const p of purchaseRows) {
      if (p.kind === 'credit' && p.intoBond && p.date) {
        const a = p.amount * (p.pctA == null ? ownershipA : p.pctA / 100)
        extras.push({ date: p.date, a, b: p.amount - a })
      }
    }

    const principal = num(m.original_principal)
    const accessRule = m.access_rule as AccessRule
    const input: LedgerInput = {
      principal,
      startDate: m.start_date,
      termMonths: m.term_months,
      startRate,
      rateChanges: rateChanges.map((r) => ({
        effectiveOn: r.effectiveOn,
        annualRate: linked ? r.rate + delta : r.rate,
      })),
      adminFee: num(m.admin_fee),
      shareA: ruleA,
      extraMode: m.extra_mode as ExtraMode,
      accessRule,
      recurringExtraA: num(m.recurring_extra_a),
      recurringExtraB: num(m.recurring_extra_b),
      extras,
    }
    const ledger = buildLedger(input)
    const summary = summarise(ledger, principal, today)
    bond = {
      id: m.id,
      lender: m.lender,
      accountRef: m.account_ref,
      propertyName: m.property_name,
      principal,
      startDate: m.start_date,
      termMonths: m.term_months,
      adminFee: num(m.admin_fee),
      primeLinked: linked,
      primeDelta: delta,
      startPrime,
      startRate,
      extraMode: m.extra_mode as ExtraMode,
      accessRule,
      recurringExtraA: num(m.recurring_extra_a),
      recurringExtraB: num(m.recurring_extra_b),
      purchasePrice: maybe(m.purchase_price),
      paidFrom: m.paid_from as PaidFrom,
      transactions,
      rateChanges,
      input,
      ledger,
      summary,
      access: accessible(summary.now, accessRule),
    }
  }

  return {
    today,
    a: person(rowA),
    b: person(rowB),
    me: aId === userId ? 'a' : 'b',
    configured: Boolean(fin.data),
    settings,
    ruleA,
    ownershipA,
    defaultIncrease: fin.data ? num(fin.data.default_annual_increase) : 5,
    settleFrom: (fin.data?.settle_from as string | null | undefined) ?? null,
    costs: (costs.data ?? []).map((c) => ({
      id: c.id,
      category: c.category,
      name: c.name,
      amount: num(c.amount),
      frequency: c.frequency as Frequency,
      split: c.split as CostSplit,
      customPctA: maybe(c.custom_pct_a),
      paidFrom: c.paid_from as PaidFrom,
      annualIncrease: maybe(c.annual_increase),
      debitDay: c.debit_day,
      method: c.method,
      provider: c.provider,
      essential: c.essential,
      note: c.note,
    })),
    purchases: purchaseRows,
    bond,
  }
}

/** The ledger row for a month, or null when the bond isn't running then. */
export function bondMonth(bond: Bond | null, month: string): LedgerMonth | null {
  if (!bond) return null
  return bond.ledger[monthsBetween(bond.startDate, month)] ?? null
}

export const BOND_COST_ID = 'bond'

/** All costs for one month, with that month's actual bond instalment included. */
export function costsForMonth(f: HouseholdFinance, month: string): Cost[] {
  const row = bondMonth(f.bond, month)
  if (!row || !f.bond) return f.costs
  const extra = (split: 'a' | 'b', amount: number): Cost[] =>
    amount > 0
      ? [{ id: `${BOND_COST_ID}-${split}`, category: 'Housing', name: `Extra into the bond (${f[split].name})`, amount, frequency: 'monthly', split, customPctA: null, paidFrom: split, annualIncrease: 0 }]
      : []
  return [
    {
      id: BOND_COST_ID,
      category: 'Housing',
      name: 'Bond instalment + bank fee',
      amount: row.instalment + row.fee,
      frequency: 'monthly',
      split: 'rule',
      customPctA: null,
      paidFrom: f.bond.paidFrom,
      annualIncrease: 0,
    },
    ...extra('a', f.bond.recurringExtraA),
    ...extra('b', f.bond.recurringExtraB),
    ...f.costs,
  ]
}

export function planForMonth(f: HouseholdFinance, month: string): MonthPlan {
  return monthPlan(costsForMonth(f, month), f.ruleA)
}

/** The month the Money screens open on: now, or the first settle-up month if later. */
export function defaultMonth(f: HouseholdFinance): string {
  const now = addMonths(f.today, 0)
  const from = f.settleFrom ? addMonths(f.settleFrom, 0) : now
  return from > now ? from : now
}

/** Net once-off purchase costs per partner (credits reduce them). */
export function purchaseTotals(f: HouseholdFinance): Pair {
  const out: Pair = { a: 0, b: 0 }
  for (const p of f.purchases) {
    const signed = p.kind === 'credit' ? -p.amount : p.amount
    const a = signed * (p.pctA == null ? f.ownershipA : p.pctA / 100)
    out.a += a
    out.b += signed - a
  }
  return out
}

export { dateLabel, monthLabel } from '@/lib/month-label'
