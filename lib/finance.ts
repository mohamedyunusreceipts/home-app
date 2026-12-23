// Household cost maths: monthly equivalents, who carries what, who owes whom for
// a normal month, and what it all costs in future years. Pure — no I/O.
//
// Two different questions are kept apart throughout:
//   split     — whose cost it is (the agreed share)
//   paidFrom  — whose account the money actually leaves

import type { Pair } from '@/lib/mortgage/ledger'

export type Frequency = 'weekly' | 'monthly' | 'quarterly' | 'biannually' | 'annually'
export type CostSplit = 'a' | 'b' | 'rule' | 'equal' | 'custom'
export type PaidFrom = 'a' | 'b' | 'joint'

export const FREQUENCIES: { value: Frequency; label: string; perMonth: number }[] = [
  { value: 'monthly', label: 'Every month', perMonth: 1 },
  { value: 'weekly', label: 'Every week', perMonth: 52 / 12 },
  { value: 'quarterly', label: 'Every 3 months', perMonth: 1 / 3 },
  { value: 'biannually', label: 'Twice a year', perMonth: 1 / 6 },
  { value: 'annually', label: 'Once a year', perMonth: 1 / 12 },
]

export const COST_CATEGORIES = [
  'Housing',
  'Utilities',
  'Insurance',
  'Transport',
  'Groceries & household',
  'Health',
  'Communication',
  'Subscriptions',
  'Personal',
  'Savings & investments',
  'Family & giving',
  'Other',
] as const

export interface FinanceSettings {
  incomeA: number | null
  incomeB: number | null
  splitMethod: 'fixed' | 'income_ratio'
  fixedPctA: number
}

export interface Cost {
  id: string
  category: string
  name: string
  amount: number
  frequency: Frequency
  split: CostSplit
  customPctA: number | null
  paidFrom: PaidFrom
  /** Annual increase %, null = household default. */
  annualIncrease: number | null
}

/** Partner A's share (0..1) under the household's split rule. */
export function ruleShareA(s: FinanceSettings): number {
  const total = (s.incomeA ?? 0) + (s.incomeB ?? 0)
  if (s.splitMethod === 'income_ratio' && total > 0) return (s.incomeA ?? 0) / total
  return s.fixedPctA / 100
}

export function monthlyAmount(amount: number, frequency: Frequency): number {
  return amount * (FREQUENCIES.find((f) => f.value === frequency)?.perMonth ?? 1)
}

export function costShareA(cost: Pick<Cost, 'split' | 'customPctA'>, ruleA: number): number {
  switch (cost.split) {
    case 'a':
      return 1
    case 'b':
      return 0
    case 'equal':
      return 0.5
    case 'custom':
      return (cost.customPctA ?? 50) / 100
    default:
      return ruleA
  }
}

export interface MonthPlan {
  total: number
  share: Pair
  /** What leaves each person's own account. */
  paid: Pair
  /** What each should move into the joint account to cover joint payments. */
  intoJoint: Pair
  /** Positive = A pays B; negative = B pays A. */
  aOwesB: number
}

/** A normal month. The bond instalment is passed in as just another cost. */
export function monthPlan(costs: Cost[], ruleA: number): MonthPlan {
  const plan: MonthPlan = {
    total: 0,
    share: { a: 0, b: 0 },
    paid: { a: 0, b: 0 },
    intoJoint: { a: 0, b: 0 },
    aOwesB: 0,
  }
  for (const c of costs) {
    const m = monthlyAmount(c.amount, c.frequency)
    const a = m * costShareA(c, ruleA)
    const b = m - a
    plan.total += m
    plan.share.a += a
    plan.share.b += b
    if (c.paidFrom === 'a') {
      plan.paid.a += m
      plan.aOwesB -= b
    } else if (c.paidFrom === 'b') {
      plan.paid.b += m
      plan.aOwesB += a
    } else {
      plan.intoJoint.a += a
      plan.intoJoint.b += b
    }
  }
  return plan
}

/** Monthly cost `years` from now, each item growing at its own rate. */
export function forecast(costs: Cost[], ruleA: number, defaultIncrease: number, years: number): Pair {
  const out: Pair = { a: 0, b: 0 }
  for (const c of costs) {
    const growth = Math.pow(1 + (c.annualIncrease ?? defaultIncrease) / 100, years)
    const m = monthlyAmount(c.amount, c.frequency) * growth
    const a = m * costShareA(c, ruleA)
    out.a += a
    out.b += m - a
  }
  return out
}

/** Next date a monthly debit on `day` falls, from `today` (YYYY-MM-DD) inclusive. */
export function nextDebitDate(day: number, today: string): string {
  const [y, m, d] = today.split('-').map(Number) as [number, number, number]
  const at = (year: number, month0: number) => {
    const lastDay = new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate()
    return new Date(Date.UTC(year, month0, Math.min(day, lastDay)))
  }
  const thisMonth = at(y, m - 1)
  const pick = thisMonth.getUTCDate() >= d ? thisMonth : at(y, m)
  return pick.toISOString().slice(0, 10)
}
