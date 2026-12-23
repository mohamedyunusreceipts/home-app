import { describe, expect, it } from 'vitest'
import { effectiveBudgets } from '@/components/money/budget'
import { forecast, monthlyAmount, monthPlan, nextDebitDate, ruleShareA, type Cost } from '@/lib/finance'
import { parseAmount } from '@/lib/form-fields'

const cost = (over: Partial<Cost>): Cost => ({
  id: 'x',
  category: 'Other',
  name: 'x',
  amount: 1000,
  frequency: 'monthly',
  split: 'rule',
  customPctA: null,
  paidFrom: 'joint',
  annualIncrease: null,
  ...over,
})

describe('ruleShareA', () => {
  const s = { incomeA: 60_000, incomeB: 40_000, splitMethod: 'income_ratio' as const, fixedPctA: 50 }
  it('uses income, or the fixed share when incomes are missing', () => {
    expect(ruleShareA(s)).toBe(0.6)
    expect(ruleShareA({ ...s, incomeA: null, incomeB: null, fixedPctA: 70 })).toBe(0.7)
    expect(ruleShareA({ ...s, splitMethod: 'fixed' })).toBe(0.5)
  })
})

describe('monthPlan', () => {
  it('works out who pays whom from share and account', () => {
    const plan = monthPlan(
      [
        cost({ amount: 10_000, paidFrom: 'a' }), // B owes A 4 000
        cost({ amount: 2_000, paidFrom: 'b' }), // A owes B 1 200
        cost({ amount: 500, split: 'a', paidFrom: 'b' }), // A owes B 500
      ],
      0.6,
    )
    expect(plan.total).toBe(12_500)
    expect(plan.share).toEqual({ a: 7_700, b: 4_800 })
    expect(plan.paid).toEqual({ a: 10_000, b: 2_500 })
    expect(plan.aOwesB).toBe(-2_300)
    // Each ends up having paid exactly their share.
    expect(plan.paid.a + plan.aOwesB).toBe(plan.share.a)
    expect(plan.paid.b - plan.aOwesB).toBe(plan.share.b)
  })

  it('joint payments need contributions, not a transfer', () => {
    const plan = monthPlan([cost({ amount: 1_000, split: 'custom', customPctA: 25 })], 0.6)
    expect(plan.intoJoint).toEqual({ a: 250, b: 750 })
    expect(plan.aOwesB).toBe(0)
  })
})

describe('amounts and dates', () => {
  it('spreads other frequencies over the month', () => {
    expect(monthlyAmount(1_200, 'annually')).toBeCloseTo(100, 9)
    expect(monthlyAmount(100, 'weekly')).toBeCloseTo(433.333, 2)
  })

  it('grows each cost at its own rate', () => {
    const f = forecast([cost({ annualIncrease: 10 }), cost({}), cost({ annualIncrease: 0 })], 1, 5, 2)
    expect(f.a).toBeCloseTo(1_210 + 1_102.5 + 1_000, 6)
  })

  it('finds the next debit date, coping with short months', () => {
    expect(nextDebitDate(1, '2026-12-23')).toBe('2027-01-01')
    expect(nextDebitDate(23, '2026-12-23')).toBe('2026-12-23')
    expect(nextDebitDate(31, '2027-02-10')).toBe('2027-02-28')
  })

  it.each([
    ['1234.5', 1234.5],
    ['R 1 234,50', 1234.5],
    ['1,234', 1234],
    ['1,234,567.89', 1234567.89],
    ['-0,25', -0.25],
    ['', null],
    ['abc', null],
  ])('reads %s as %s', (raw, value) => {
    expect(parseAmount(raw)).toBe(value)
  })
})

describe('effectiveBudgets', () => {
  it('carries the latest limit forward and drops removed ones', () => {
    const row = (month: string, category: string, limit_amount: number) => ({ month, category, limit_amount })
    expect(
      effectiveBudgets([
        row('2026-10-01', 'Groceries', 4_000),
        row('2026-12-01', 'Groceries', 5_000),
        row('2026-09-01', 'Dining', 1_000),
        row('2026-11-01', 'Dining', 0),
      ]),
    ).toEqual([{ category: 'Groceries', limitAmount: 5_000 }])
  })
})
