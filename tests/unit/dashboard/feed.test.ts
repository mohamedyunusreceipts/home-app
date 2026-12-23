import { describe, it, expect } from 'vitest'
import { autoPaysToday } from '@/components/dashboard/feed'

describe('autoPaysToday', () => {
  const monthly = 'FREQ=MONTHLY'

  it('is true on the due date, even when the stored date is months old', () => {
    expect(autoPaysToday({ next_due: '2026-06-01', recurrence_rrule: monthly }, '2026-06-01')).toBe(true)
    expect(autoPaysToday({ next_due: '2026-03-01', recurrence_rrule: monthly }, '2026-06-01')).toBe(true)
  })

  it('is false on other days, before it starts, and for a past one-off', () => {
    expect(autoPaysToday({ next_due: '2026-03-01', recurrence_rrule: monthly }, '2026-06-02')).toBe(false)
    expect(autoPaysToday({ next_due: '2026-07-01', recurrence_rrule: monthly }, '2026-06-01')).toBe(false)
    expect(autoPaysToday({ next_due: '2026-05-01', recurrence_rrule: null }, '2026-06-01')).toBe(false)
  })
})
