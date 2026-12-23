'use server'

import { revalidatePath } from 'next/cache'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { accessible, annuity, monthsBetween } from '@/lib/mortgage/ledger'
import { bondMonth, loadHouseholdFinance } from '@/lib/household-finance'
import { amountField, dateField, pctField, signedField, textField } from '@/lib/form-fields'

export type ActionResult = { error: string } | { success: true }

function refresh() {
  revalidatePath('/mortgage', 'layout')
  revalidatePath('/money', 'layout')
}

const rand = (n: number) =>
  `R ${Math.round(n).toLocaleString('en-ZA').replace(/\u00a0/g, ' ')}`

async function context() {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const f = await loadHouseholdFinance(supabase, householdId, user.id)
  return { householdId, supabase, f }
}

export async function saveBond(fd: FormData): Promise<ActionResult> {
  const { householdId, supabase, f } = await context()
  const lender = textField(fd, 'lender')
  const principal = amountField(fd, 'original_principal')
  const startDate = textField(fd, 'start_month')
  const years = amountField(fd, 'term_years')
  const linked = fd.get('rate_is_prime_linked') === 'on'
  const prime = amountField(fd, 'prime')
  const margin = signedField(fd, 'prime_delta') ?? 0
  const ownRate = amountField(fd, 'annual_rate')
  const rate = linked ? (prime == null ? null : prime + margin) : ownRate

  if (!lender) return { error: 'Enter your bank.' }
  if (!principal) return { error: 'Enter the bond amount.' }
  if (!/^\d{4}-\d{2}/.test(startDate)) return { error: 'Choose the first instalment month.' }
  if (!years || years > 40) return { error: 'Enter the term in years (up to 40).' }
  if (rate == null || rate <= 0 || rate > 40) return { error: 'Enter a valid interest rate.' }

  const months = Math.round(years * 12)
  const paidFrom = textField(fd, 'paid_from')
  const extraMode = textField(fd, 'extra_mode')
  const accessRule = textField(fd, 'access_rule')
  const row = {
    household_id: householdId,
    lender,
    account_ref: textField(fd, 'account_ref') || null,
    property_name: textField(fd, 'property_name') || null,
    purchase_price: amountField(fd, 'purchase_price'),
    original_principal: principal,
    start_date: `${startDate.slice(0, 7)}-01`,
    term_months: months,
    contractual_instalment: Math.round(annuity(principal, rate, months) * 100) / 100,
    current_annual_rate: rate,
    rate_is_prime_linked: linked,
    prime_delta: linked ? margin : null,
    start_prime_rate: linked ? prime : null,
    admin_fee: amountField(fd, 'admin_fee') ?? 0,
    paid_from: ['a', 'b', 'joint'].includes(paidFrom) ? paidFrom : 'joint',
    extra_mode: extraMode === 'term_fixed' ? 'term_fixed' : 'instalment_fixed',
    access_rule: ['extras_only', 'bank_share'].includes(accessRule) ? accessRule : 'extras_less_interest',
    recurring_extra_a: amountField(fd, 'recurring_extra_a') ?? 0,
    recurring_extra_b: amountField(fd, 'recurring_extra_b') ?? 0,
    updated_at: new Date().toISOString(),
  }
  const { error } = f.bond
    ? await supabase.from('mortgages').update(row).eq('id', f.bond.id)
    : await supabase.from('mortgages').insert(row)
  if (error) return { error: `Could not save: ${error.message}` }
  refresh()
  return { success: true }
}

export async function saveTransaction(fd: FormData): Promise<ActionResult> {
  const { householdId, supabase, f } = await context()
  if (!f.bond) return { error: 'Set up your bond first.' }
  const id = textField(fd, 'id')
  const kind = textField(fd, 'kind')
  const amount = amountField(fd, 'amount')
  const date = dateField(fd, 'occurred_on')
  const who = textField(fd, 'who')
  if (kind !== 'extra_deposit' && kind !== 'withdrawal') return { error: 'Is this money in or money out?' }
  if (!amount) return { error: 'Enter an amount.' }
  if (!date) return { error: 'Choose a date.' }
  if (who !== 'a' && who !== 'b' && who !== 'both') return { error: 'Choose whose money it is.' }

  // A withdrawal can't be more than that person's accessible amount, worked out
  // as it stands in that month, without counting the entry being edited.
  if (kind === 'withdrawal') {
    const row = bondMonth(f.bond, date)
    if (!row) return { error: `You can only withdraw once the bond has started.` }
    const access = accessible(row, f.bond.accessRule)
    const editing = f.bond.transactions.find((t) => t.id === id && t.kind === 'withdrawal')
    const back = editing && monthsBetween(editing.date, date) >= 0 ? editing.amount : 0
    const limit =
      (who === 'a' ? access.a : who === 'b' ? access.b : access.a + access.b) +
      (editing && editing.who === who ? back : 0)
    if (amount > limit + 0.01) {
      const name = who === 'a' ? f.a.name : who === 'b' ? f.b.name : 'You both'
      return { error: `${name} can take out up to ${rand(limit)} that month.` }
    }
  }

  const row = {
    household_id: householdId,
    mortgage_id: f.bond.id,
    occurred_on: date,
    amount,
    kind,
    contributed_by_user_id: who === 'a' ? f.a.id : who === 'b' ? f.b.id : null,
    note: textField(fd, 'note') || null,
    updated_at: new Date().toISOString(),
  }
  const { error } = id
    ? await supabase.from('mortgage_transactions').update(row).eq('id', id).eq('household_id', householdId)
    : await supabase.from('mortgage_transactions').insert(row)
  if (error) return { error: `Could not save: ${error.message}` }
  refresh()
  return { success: true }
}

export async function saveRateChange(fd: FormData): Promise<ActionResult> {
  const { householdId, supabase, f } = await context()
  if (!f.bond) return { error: 'Set up your bond first.' }
  const effective = dateField(fd, 'effective_on')
  const rate = amountField(fd, 'rate')
  if (!effective) return { error: 'Choose the date it takes effect.' }
  if (!rate || rate > 40) return { error: 'Enter the new rate, e.g. 10.5.' }
  const { error } = await supabase.from('mortgage_rate_changes').upsert(
    {
      household_id: householdId,
      mortgage_id: f.bond.id,
      effective_on: effective,
      rate,
      note: textField(fd, 'note') || null,
    },
    { onConflict: 'mortgage_id,effective_on' },
  )
  if (error) return { error: `Could not save: ${error.message}` }
  refresh()
  return { success: true }
}

export async function savePurchaseCost(fd: FormData): Promise<ActionResult> {
  const { householdId, supabase } = await context()
  const id = textField(fd, 'id')
  const name = textField(fd, 'name')
  const kind = textField(fd, 'kind') === 'credit' ? 'credit' : 'cost'
  const amount = amountField(fd, 'amount')
  const who = textField(fd, 'who')
  const custom = pctField(fd, 'pct_a')
  const date = dateField(fd, 'occurred_on')
  const intoBond = kind === 'credit' && fd.get('into_bond') === 'on'
  if (!name) return { error: 'Give it a name.' }
  if (amount == null) return { error: 'Enter an amount.' }
  if (custom === 'invalid' || (who === 'custom' && custom == null)) {
    return { error: 'Enter a share between 0 and 100%.' }
  }
  if (intoBond && !date) return { error: 'Add the date it was paid into the bond.' }
  const row = {
    household_id: householdId,
    occurred_on: date,
    name,
    kind,
    amount,
    pct_a: who === 'a' ? 100 : who === 'b' ? 0 : who === 'custom' ? custom : null,
    into_bond: intoBond,
    note: textField(fd, 'note') || null,
  }
  const { error } = id
    ? await supabase.from('purchase_costs').update(row).eq('id', id).eq('household_id', householdId)
    : await supabase.from('purchase_costs').insert(row)
  if (error) return { error: `Could not save: ${error.message}` }
  refresh()
  return { success: true }
}

/** Save the bank's closing balance for a month; the rest comes from the ledger. */
export async function saveStatement(fd: FormData): Promise<ActionResult> {
  const { householdId, supabase, f } = await context()
  if (!f.bond) return { error: 'Set up your bond first.' }
  const month = textField(fd, 'month')
  const balance = amountField(fd, 'closing_balance')
  if (!/^\d{4}-\d{2}/.test(month)) return { error: 'Choose the statement month.' }
  if (balance == null) return { error: 'Enter the closing balance.' }
  const key = `${month.slice(0, 7)}-01`
  const row = bondMonth(f.bond, key)
  if (!row) return { error: 'That month is outside your bond term.' }
  const { error } = await supabase.from('mortgage_statements').upsert(
    {
      household_id: householdId,
      mortgage_id: f.bond.id,
      statement_month: key,
      closing_balance: balance,
      interest_charged: Math.round(row.interest * 100) / 100,
      annual_rate: row.rate,
      total_paid: null,
      note: textField(fd, 'note') || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'mortgage_id,statement_month' },
  )
  if (error) return { error: `Could not save: ${error.message}` }
  refresh()
  return { success: true }
}

const DELETABLE = {
  transaction: 'mortgage_transactions',
  rate: 'mortgage_rate_changes',
  purchase: 'purchase_costs',
  statement: 'mortgage_statements',
} as const

export async function deleteBondItem(kind: keyof typeof DELETABLE, id: string): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const table = DELETABLE[kind]
  if (!table) return { error: 'Unknown item.' }
  const supabase = await createClient()
  const { error } = await supabase.from(table).delete().eq('id', id).eq('household_id', householdId)
  if (error) return { error: `Could not delete: ${error.message}` }
  refresh()
  return { success: true }
}
