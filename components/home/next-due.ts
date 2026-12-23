// Next-due maths for anything with a date-only due column and an RRULE: chores,
// cleaning, maintenance, bills and subscriptions. Pure, dates are YYYY-MM-DD.

import { nextOccurrence } from '@/lib/rrule'

const DAY_MS = 86_400_000

function parts(rule: string): Map<string, string> {
  const body = rule.trim().replace(/^RRULE:/i, '')
  return new Map(
    body
      .split(';')
      .filter(Boolean)
      .map((p) => {
        const [k = '', v = ''] = p.split('=')
        return [k.toUpperCase(), v.toUpperCase()] as const
      }),
  )
}

/** `iso` plus whole months, clamped to the end of a shorter month. */
function addMonthsClamped(iso: string, months: number): string {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number)
  const first = new Date(Date.UTC(y, m - 1 + months, 1))
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  first.setUTCDate(Math.min(d, lastDay))
  return first.toISOString().slice(0, 10)
}

/**
 * The due date after `currentDue`, counted from `currentDue` (not from when it
 * was done, so "the 1st" stays the 1st) and skipped forward until it is after
 * `today`. Null when the rule is blank, invalid or has ended.
 */
export function nextDueDate(
  rrule: string | null | undefined,
  currentDue: string | null | undefined,
  today: string,
): string | null {
  const rule = rrule?.trim()
  if (!rule) return null
  const anchor = currentDue?.slice(0, 10) || today
  const after = anchor > today ? anchor : today

  try {
    const p = parts(rule)
    const plain = [...p.keys()].every((k) => k === 'FREQ' || k === 'INTERVAL')
    const freq = p.get('FREQ')
    if (plain && (freq === 'MONTHLY' || freq === 'YEARLY') && Number(anchor.slice(8)) > 28) {
      // RFC 5545 skips months without a 29th/30th/31st, which would silently drop
      // a month-end bill. Use the last day of the short month instead.
      const step = Math.max(1, Number(p.get('INTERVAL') ?? 1) || 1) * (freq === 'YEARLY' ? 12 : 1)
      let n = step
      let next = addMonthsClamped(anchor, n)
      while (next <= after) next = addMonthsClamped(anchor, (n += step))
      return next
    }

    const anchored = /DTSTART/i.test(rule)
      ? rule
      : `DTSTART:${anchor.replaceAll('-', '')}T000000Z\nRRULE:${rule.replace(/^RRULE:/i, '')}`
    // End of day, so a rule with its own start time can't return the same date.
    const next = nextOccurrence(anchored, new Date(`${after}T23:59:59Z`))
    return next ? next.toISOString().slice(0, 10) : null
  } catch {
    return null
  }
}

/** First date a repeating item falls on, `today` included. Null if it doesn't repeat. */
export function firstDueDate(rrule: string | null | undefined, today: string): string | null {
  const rule = rrule?.trim()
  if (!rule) return null
  // Only a weekday list pins the rule to particular dates; otherwise start today.
  if (!parts(rule).has('BYDAY')) return today
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - DAY_MS).toISOString().slice(0, 10)
  return nextDueDate(rule.replace(/;?INTERVAL=\d+/i, ''), yesterday, yesterday)
}
