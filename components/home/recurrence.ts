import type { RecurrenceFreq, Weekday } from '@/lib/rrule'

export type RecurrenceDraft = { freq: RecurrenceFreq | ''; interval: number; weekdays: Weekday[] }

const FREQS: RecurrenceFreq[] = ['daily', 'weekly', 'monthly', 'yearly']
const DAYS: Weekday[] = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']

/** Read a stored RRULE back into the recurrence builder's fields. */
export function parseRecurrence(rrule: string | null | undefined): RecurrenceDraft {
  const rule = rrule ?? ''
  const freq = /FREQ=(\w+)/i.exec(rule)?.[1]?.toLowerCase()
  const byday = /BYDAY=([\w,]+)/i.exec(rule)?.[1]?.toUpperCase().split(',') ?? []
  return {
    freq: FREQS.find((f) => f === freq) ?? '',
    interval: Math.max(1, Number(/INTERVAL=(\d+)/i.exec(rule)?.[1] ?? 1)),
    weekdays: DAYS.filter((d) => byday.includes(d)),
  }
}
