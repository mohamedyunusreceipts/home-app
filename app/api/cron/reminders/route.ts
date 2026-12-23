import { type NextRequest, NextResponse } from 'next/server'
import { adminClient, notifyUser, wantsTopic } from '@/lib/notifications/notify'
import { dueReminders, isDaytime, nudgeDue } from '@/lib/reminders'
import { loadHouseholdFinance, monthLabel, planForMonth } from '@/lib/household-finance'
import { formatZarRounded } from '@/components/money/format'
import { addMonths } from '@/lib/mortgage/ledger'
import { todayKey } from '@/lib/today'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * POST|GET /api/cron/reminders — study reminders (deadlines 7, 2, 1 and 0 days
 * out; today's lectures; an online lecture starting within the hour), the monthly
 * settle-up on the 1st, and partners' nudges until they're marked done. Run every 15 minutes; see docs/reminders-cron.md.
 * reminder_log makes each reminder go out once.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const DAY = 86_400_000

/** Claim a reminder; false if it already went out. */
async function claim(admin: SupabaseClient, userId: string, key: string): Promise<boolean> {
  const { error } = await admin.from('reminder_log').insert({ user_id: userId, reminder_key: key })
  return !error
}

async function studyReminders(admin: SupabaseClient, now: Date): Promise<number> {
  const until = new Date(now.getTime() + 8 * DAY).toISOString()
  const [{ data: deadlines, error: e1 }, { data: sessions, error: e2 }] = await Promise.all([
    admin
      .from('mba_deadlines')
      .select('id, user_id, course_code, title, due_at, all_day')
      .eq('done', false)
      .gt('due_at', now.toISOString())
      .lte('due_at', until),
    admin
      .from('mba_sessions')
      .select('id, user_id, course_code, session_key, title, starts_at, mode, prepared')
      .gt('starts_at', now.toISOString())
      .lte('starts_at', new Date(now.getTime() + DAY).toISOString()),
  ])
  if (e1 || e2) throw new Error((e1 ?? e2)!.message)

  let sent = 0
  const users = new Set([...(deadlines ?? []), ...(sessions ?? [])].map((r) => r.user_id as string))
  for (const userId of users) {
    if (!(await wantsTopic(admin, userId, 'mba'))) continue
    const { data: member } = await admin
      .from('household_members')
      .select('household_id')
      .eq('user_id', userId)
      .limit(1)
      .maybeSingle()
    if (!member) continue
    const due = dueReminders(
      now,
      (deadlines ?? [])
        .filter((d) => d.user_id === userId)
        .map((d) => ({ id: d.id, courseCode: d.course_code, title: d.title, dueAt: d.due_at, allDay: d.all_day })),
      (sessions ?? [])
        .filter((s) => s.user_id === userId)
        .map((s) => ({
          id: s.id,
          courseCode: s.course_code,
          sessionKey: s.session_key,
          title: s.title,
          startsAt: new Date(s.starts_at).toISOString(),
          mode: s.mode,
          prepared: s.prepared,
        })),
    )
    for (const r of due) {
      if (!(await claim(admin, userId, r.key))) continue
      await notifyUser(admin, {
        householdId: member.household_id,
        userId,
        topic: 'mba',
        title: r.title,
        body: r.body,
        link: r.link,
        tag: r.key,
        ttl: r.ttl,
      })
      sent++
    }
  }
  return sent
}

async function monthlySettleUp(admin: SupabaseClient, now: Date): Promise<number> {
  const today = todayKey(now)
  if (!today.endsWith('-01') || !isDaytime(now, 8)) return 0
  const month = addMonths(today, 0)
  const { data } = await admin
    .from('household_finance')
    .select('household_id, partner_a_user_id')
    .not('settle_from', 'is', null)
    .lte('settle_from', month)
  let sent = 0
  for (const h of data ?? []) {
    const f = await loadHouseholdFinance(admin, h.household_id, h.partner_a_user_id)
    const { aOwesB } = planForMonth(f, month)
    if (Math.abs(aOwesB) < 1 || !f.a.id || !f.b.id) continue
    const [from, to] = aOwesB > 0 ? [f.a, f.b] : [f.b, f.a]
    for (const person of [f.a, f.b]) {
      if (!(await claim(admin, person.id!, `settle:${month}`))) continue
      const amount = formatZarRounded(Math.abs(aOwesB))
      await notifyUser(admin, {
        householdId: h.household_id,
        userId: person.id!,
        topic: 'money',
        title: `Settle up for ${monthLabel(month)}`,
        body: person.id === from.id ? `You pay ${to.name} ${amount}.` : `${from.name} pays you ${amount}.`,
        link: '/money/costs',
        tag: `settle-${month}`,
      })
      sent++
    }
  }
  return sent
}

/** "Please add water to my car" — repeated until the other person marks it done. */
async function nudges(admin: SupabaseClient, now: Date): Promise<number> {
  const today = todayKey(now)
  const { data, error } = await admin
    .from('nudges')
    .select('id, household_id, from_user_id, to_user_id, body, every_days, remind_hour, start_on, last_sent_on')
    .is('done_at', null)
    .lte('start_on', today)
  if (error) throw new Error(error.message)
  let sent = 0
  for (const n of data ?? []) {
    const schedule = {
      startOn: n.start_on,
      lastSentOn: n.last_sent_on,
      everyDays: n.every_days,
      remindHour: n.remind_hour,
    }
    if (!nudgeDue(schedule, now) || !(await claim(admin, n.to_user_id, `nudge:${n.id}:${today}`))) continue
    const { data: from } = await admin
      .from('profiles')
      .select('display_name')
      .eq('id', n.from_user_id)
      .maybeSingle()
    const name = (from?.display_name ?? '').split(' ')[0] || 'Your partner'
    await admin.from('nudges').update({ last_sent_on: today }).eq('id', n.id)
    await notifyUser(admin, {
      householdId: n.household_id,
      userId: n.to_user_id,
      topic: 'partner',
      title: n.from_user_id === n.to_user_id ? 'Reminder' : `Reminder from ${name}`,
      body: n.body,
      link: '/reminders',
      tag: `nudge-${n.id}`,
    })
    sent++
  }
  return sent
}

async function handle(request: NextRequest): Promise<Response> {
  const secret = process.env.CRON_SECRET
  if (!secret) return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 503 })
  if (request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admin = adminClient()
  const now = new Date()
  // One failing kind of reminder must not stop the others.
  const jobs = { study: studyReminders(admin, now), settle: monthlySettleUp(admin, now), nudges: nudges(admin, now) }
  const results = await Promise.allSettled(Object.values(jobs))
  const summary: Record<string, number | 'failed'> = {}
  Object.keys(jobs).forEach((name, i) => {
    const r = results[i]!
    if (r.status === 'rejected') console.error(`[cron/reminders] ${name}:`, r.reason)
    summary[name] = r.status === 'fulfilled' ? r.value : 'failed'
  })
  return NextResponse.json(summary, { status: results.every((r) => r.status === 'rejected') ? 500 : 200 })
}

export async function POST(request: NextRequest): Promise<Response> {
  return handle(request)
}

export async function GET(request: NextRequest): Promise<Response> {
  return handle(request)
}
