// Decides which study reminders are due right now. Pure, so timing is testable;
// the cron de-duplicates by `key`, so returning the same one twice is harmless.

import { dayKey, daysUntil, MBA_TZ } from '@/lib/mba/dates'
import { fmtTime } from '@/lib/mba/format'

export interface Reminder {
  key: string
  title: string
  body: string
  link: string
  /** Seconds after which the reminder is no longer worth delivering. */
  ttl: number
}

export interface ReminderDeadline {
  id: string
  courseCode: string | null
  title: string
  dueAt: string
  allDay: boolean
}

export interface ReminderSession {
  id: string
  courseCode: string
  sessionKey: string
  title: string
  startsAt: string
  mode: string | null
  prepared: boolean
}

/** Days before a deadline on which to remind. */
const LEAD_DAYS = [7, 2, 1, 0]
/** Send the day's reminders from 07:00, and never after 22:00. */
const FIRST_HOUR = 7
const LAST_HOUR = 22
const SOON_MS = 60 * 60_000

const hourFmt = new Intl.DateTimeFormat('en-GB', { timeZone: MBA_TZ, hour: '2-digit', hourCycle: 'h23' })

/** Hour of the day (0–23) in South Africa. */
export function homeHour(now: Date): number {
  return Number(hourFmt.format(now))
}

export function isDaytime(now: Date, from = FIRST_HOUR): boolean {
  const h = homeHour(now)
  return h >= from && h < LAST_HOUR
}

export function dueReminders(
  now: Date,
  deadlines: ReminderDeadline[],
  sessions: ReminderSession[],
): Reminder[] {
  const out: Reminder[] = []

  if (isDaytime(now)) {
    for (const d of deadlines) {
      const due = new Date(d.dueAt)
      const n = daysUntil(due, now)
      if (due <= now || !LEAD_DAYS.includes(n)) continue
      const when = n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`
      out.push({
        key: `deadline:${d.id}:${n}`,
        title: `${d.courseCode ? `${d.courseCode}: ` : ''}due ${when}`,
        body: `${d.title}${d.allDay ? '' : ` at ${fmtTime(d.dueAt)}`}`,
        link: '/mba',
        ttl: 12 * 3600,
      })
    }

    const today = sessions
      .filter((s) => dayKey(new Date(s.startsAt)) === dayKey(now) && new Date(s.startsAt) > now)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    const first = today[0]
    if (first) {
      const list = today.map((s) => `${fmtTime(s.startsAt)} ${s.courseCode} ${s.sessionKey}`).join(', ')
      const unread = today.filter((s) => !s.prepared).length
      out.push({
        key: `lectures:${dayKey(now)}`,
        title: today.length === 1 ? `Lecture today at ${fmtTime(first.startsAt)}` : `${today.length} lectures today`,
        body:
          (today.length === 1 ? `${first.courseCode} ${first.sessionKey}: ${first.title}` : list) +
          (unread ? '. Pre-reading still to do.' : ''),
        link: today.length === 1 ? `/mba/session/${first.id}` : '/mba',
        ttl: 6 * 3600,
      })
    }
  }

  for (const s of sessions) {
    const wait = new Date(s.startsAt).getTime() - now.getTime()
    if (s.mode === 'online' && wait > 0 && wait <= SOON_MS) {
      out.push({
        key: `soon:${s.id}:${s.startsAt}`,
        title: `${s.courseCode} ${s.sessionKey} starts at ${fmtTime(s.startsAt)}`,
        body: s.title,
        link: `/mba/session/${s.id}`,
        ttl: Math.max(60, Math.round(wait / 1000)),
      })
    }
  }
  return out
}

export interface NudgeSchedule {
  startOn: string // YYYY-MM-DD
  lastSentOn: string | null
  everyDays: number
  remindHour: number
}

/** Is a nudge due again? Once a day at most, from its hour until 22:00. */
export function nudgeDue(n: NudgeSchedule, now: Date): boolean {
  const today = dayKey(now)
  if (today < n.startOn || !isDaytime(now, n.remindHour)) return false
  if (!n.lastSentOn) return true
  const days = Math.round((Date.parse(today) - Date.parse(n.lastSentOn)) / 86_400_000)
  return days >= n.everyDays
}
