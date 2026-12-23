import { describe, expect, it } from 'vitest'
import {
  accessible,
  addMonths,
  annuity,
  buildLedger,
  interestShare,
  monthsBetween,
  summarise,
  type LedgerInput,
} from '@/lib/mortgage/ledger'

// Made-up figures. The engine was also checked month by month against the
// household's own workbook when it was written.
const BASE: LedgerInput = {
  principal: 1_000_000,
  startDate: '2030-01-01',
  termMonths: 240,
  startRate: 12,
  rateChanges: [],
  adminFee: 50,
  shareA: 0.6,
  extraMode: 'term_fixed',
  accessRule: 'extras_less_interest',
  recurringExtraA: 0,
  recurringExtraB: 0,
  extras: [],
}

describe('buildLedger', () => {
  it('pays off exactly at the end of the term with no extras', () => {
    const rows = buildLedger(BASE)
    expect(rows).toHaveLength(240)
    expect(rows[0]!.interest).toBeCloseTo(10_000, 6)
    expect(rows[0]!.instalment).toBeCloseTo(annuity(1_000_000, 12, 240), 6)
    expect(rows[239]!.closing).toBeCloseTo(0, 4)
    expect(rows.every((r) => Math.abs(r.redraw) < 0.01)).toBe(true)
  })

  it('splits the instalment and the fee by the agreed share', () => {
    const [m] = buildLedger(BASE)
    const pay = m!.instalment + 50
    expect(m!.normal.a).toBeCloseTo(pay * 0.6, 6)
    expect(m!.normal.a + m!.normal.b).toBeCloseTo(pay, 6)
  })

  it('counts money dated before the first month in month 1', () => {
    const rows = buildLedger({ ...BASE, extras: [{ date: '2029-11-20', a: 100_000, b: 0 }] })
    expect(rows[0]!.extras.a).toBe(100_000)
    expect(rows[1]!.extras.a).toBe(0)
  })

  it('term_fixed lowers the instalment; instalment_fixed finishes sooner', () => {
    const extras = [{ date: '2030-01-10', a: 400_000, b: 0 }]
    const shrink = buildLedger({ ...BASE, extras })
    const keep = buildLedger({ ...BASE, extras, extraMode: 'instalment_fixed' })
    expect(shrink[1]!.instalment).toBeLessThan(shrink[0]!.instalment * 0.65)
    expect(shrink[238]!.closing).toBeGreaterThan(1)
    expect(keep[1]!.instalment).toBeCloseTo(keep[0]!.instalment, 4)
    expect(summarise(keep, 1_000_000, '2030-01-01').paidOffMonth! < '2042-01-01').toBe(true)
  })

  it('applies rate changes from the month they take effect, whatever their order', () => {
    const rows = buildLedger({
      ...BASE,
      rateChanges: [
        { effectiveOn: '2030-07-01', annualRate: 10 },
        { effectiveOn: '2030-03-15', annualRate: 11 },
      ],
    })
    expect([rows[1]!.rate, rows[2]!.rate, rows[3]!.rate, rows[6]!.rate]).toEqual([12, 12, 11, 10])
  })

  it('never goes below zero or keeps charging once paid off', () => {
    const rows = buildLedger({ ...BASE, extras: [{ date: '2030-02-01', a: 0, b: 2_000_000 }] })
    expect(rows[1]!.closing).toBe(0)
    expect(rows[2]!).toMatchObject({ instalment: 0, fee: 0, interest: 0, closing: 0 })
  })
})

describe('accessible', () => {
  const rows = buildLedger({
    ...BASE,
    extras: [
      { date: '2030-01-05', a: 80_000, b: 20_000 },
      { date: '2030-04-05', a: -30_000, b: 0 },
    ],
  })
  const row = rows[5]!

  it('gives extras in full, or less the interest share, or a share of the redraw', () => {
    expect(accessible(row, 'extras_only')).toEqual({ a: 50_000, b: 20_000 })
    const keep = 1 - interestShare(row)
    const less = accessible(row, 'extras_less_interest')
    expect(less.a).toBeCloseTo(50_000 * keep, 6)
    expect(less.b).toBeCloseTo(20_000 * keep, 6)
    const bank = accessible(row, 'bank_share')
    expect(bank.a + bank.b).toBeCloseTo(row.redraw, 6)
    expect(bank.a / bank.b).toBeCloseTo(2.5, 6)
  })

  it('is never more than the bank has available, and zero with no extras', () => {
    const tight = { ...row, redraw: 10_000 }
    expect(accessible(tight, 'extras_only')).toEqual({ a: 10_000, b: 10_000 })
    expect(accessible(buildLedger(BASE)[3]!, 'bank_share')).toEqual({ a: 0, b: 0 })
  })
})

describe('summarise', () => {
  const rows = buildLedger({ ...BASE, extras: [{ date: '2030-01-05', a: 600_000, b: 0 }] })

  it('reports month 1 before the bond starts, without claiming milestones', () => {
    const s = summarise(rows, 1_000_000, '2029-12-20')
    expect(s.started).toBe(false)
    expect(s.now.index).toBe(1)
    expect(s.milestones.every((m) => !m.reached)).toBe(true)
  })

  it('tracks the current month and reached milestones', () => {
    const s = summarise(rows, 1_000_000, '2030-06-15')
    expect(s.now.month).toBe('2030-06-01')
    expect(s.milestones.map((m) => m.reached)).toEqual([true, true, false, false])
    expect(s.interestSaved).toBeGreaterThan(0)
  })
})

describe('month helpers', () => {
  it('cross year ends in both directions', () => {
    expect(addMonths('2030-12-15', 1)).toBe('2031-01-01')
    expect(addMonths('2030-01-31', -1)).toBe('2029-12-01')
    expect(monthsBetween('2029-11-01', '2030-02-28')).toBe(3)
  })
})
