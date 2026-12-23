import { describe, it, expect } from 'vitest'
import { firstDueDate, nextDueDate } from '@/components/home/next-due'

describe('nextDueDate', () => {
  it('keeps the 1st when a bill due on the 1st is paid on the 5th', () => {
    expect(nextDueDate('FREQ=MONTHLY', '2026-06-01', '2026-06-05')).toBe('2026-07-01')
    expect(nextDueDate('RRULE:FREQ=MONTHLY;INTERVAL=1', '2026-06-01', '2026-06-05')).toBe('2026-07-01')
  })

  it('moves to the following turn when done early', () => {
    expect(nextDueDate('FREQ=MONTHLY', '2026-06-10', '2026-06-08')).toBe('2026-07-10')
  })

  it('skips missed turns so the result is after today', () => {
    expect(nextDueDate('FREQ=WEEKLY', '2026-06-01', '2026-06-22')).toBe('2026-06-29')
    expect(nextDueDate('FREQ=MONTHLY', '2026-01-15', '2026-06-20')).toBe('2026-07-15')
  })

  it('keeps an every-second-week rhythm from the due date', () => {
    expect(nextDueDate('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO', '2026-06-01', '2026-06-03')).toBe('2026-06-15')
  })

  it('uses the last day of a shorter month instead of skipping it', () => {
    expect(nextDueDate('FREQ=MONTHLY', '2026-01-31', '2026-01-31')).toBe('2026-02-28')
    expect(nextDueDate('FREQ=MONTHLY', '2026-01-31', '2026-03-02')).toBe('2026-03-31')
    expect(nextDueDate('FREQ=YEARLY', '2028-02-29', '2028-02-29')).toBe('2029-02-28')
  })

  it('respects a rule that carries its own start', () => {
    expect(
      nextDueDate('DTSTART:20260601T080000Z\nRRULE:FREQ=DAILY', '2026-06-05', '2026-06-05'),
    ).toBe('2026-06-06')
  })

  it('is null for one-off, broken and finished rules', () => {
    expect(nextDueDate(null, '2026-06-01', '2026-06-05')).toBeNull()
    expect(nextDueDate(' ', '2026-06-01', '2026-06-05')).toBeNull()
    expect(nextDueDate('NOT-AN-RRULE', '2026-06-01', '2026-06-05')).toBeNull()
    expect(nextDueDate('FREQ=DAILY;UNTIL=20260603T000000Z', '2026-06-01', '2026-06-05')).toBeNull()
  })
})

describe('firstDueDate', () => {
  // 2026-06-24 is a Wednesday.
  it('starts on the first matching weekday, today included', () => {
    expect(firstDueDate('FREQ=WEEKLY;BYDAY=WE', '2026-06-24')).toBe('2026-06-24')
    expect(firstDueDate('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO', '2026-06-24')).toBe('2026-06-29')
  })

  it('starts today without a weekday, and never for a one-off', () => {
    expect(firstDueDate('FREQ=MONTHLY', '2026-06-24')).toBe('2026-06-24')
    expect(firstDueDate(null, '2026-06-24')).toBeNull()
  })
})
