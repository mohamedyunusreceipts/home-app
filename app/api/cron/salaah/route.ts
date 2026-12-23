import { type NextRequest, NextResponse } from 'next/server'
import { sendPushToUser } from '@/lib/notifications/push'
import { adminClient, wantsTopic } from '@/lib/notifications/notify'
import {
  computePrayerTimes,
  NOTIFIABLE_PRAYERS,
  type ComputedTimes,
  type NotifiablePrayer,
} from '@/lib/salaah/compute'

/**
 * POST|GET /api/cron/salaah — fire push notifications at each prayer time.
 *
 * Designed to be hit once a minute (e.g. by Supabase pg_cron + pg_net — see
 * docs/salaah-cron.md). Auth is a shared secret in the Authorization header.
 *
 * For every household with push enabled it computes today's times in that
 * household's own timezone/coords/method/madhab, and for each enabled prayer
 * whose time just passed (within the last ~6 minutes) it fans a push out to
 * every member, deduped via the salaah_notify_log unique constraint so
 * overlapping runs never double-send. If no device could be reached the claim is
 * released, and the next minute tries again while the prayer is still in window.
 * Prayer alerts are push-only: five a day would bury everything else in the inbox.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// A prayer fires if its time is in the window (now - WINDOW_MS, now]. The 6-min
// window tolerates minute-granularity cron jitter and brief outages without
// re-firing already-logged prayers (the log dedupes those).
const WINDOW_MS = 6 * 60 * 1000

/** A prayer alert that arrives half an hour late is worse than none. */
const TTL_SECONDS = 30 * 60

const PRAYER_LABEL: Record<NotifiablePrayer, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
}

interface SettingsRow {
  household_id: string
  latitude: number | null
  longitude: number | null
  timezone: string | null
  method: string
  madhab: string
  prayers: Record<string, boolean> | null
}

/** YYYY-MM-DD for `date` in the given IANA timezone (the prayer_date log key). */
function localDateKey(date: Date, timezone: string): string {
  // en-CA yields YYYY-MM-DD; pin to the location's zone so the key flips at the
  // location's local midnight, not the server's.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

async function handle(request: NextRequest): Promise<Response> {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 503 })
  }
  const auth = request.headers.get('authorization')
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = adminClient()

  const { data: rows, error } = await supabase
    .from('salaah_settings')
    .select('household_id, latitude, longitude, timezone, method, madhab, prayers')
    .eq('push_enabled', true)
    .returns<SettingsRow[]>()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const now = new Date()
  let checked = 0
  let sent = 0

  for (const row of rows ?? []) {
    checked += 1
    try {
      if (row.latitude == null || row.longitude == null) continue
      const timezone = row.timezone ?? 'Africa/Johannesburg'

      const times: ComputedTimes = computePrayerTimes({
        lat: row.latitude,
        lng: row.longitude,
        methodKey: row.method,
        madhabKey: row.madhab,
        date: now,
      })

      const prayerDate = localDateKey(now, timezone)

      for (const prayer of NOTIFIABLE_PRAYERS) {
        // Skip prayers the household has switched off.
        if (row.prayers?.[prayer] === false) continue

        const t = times[prayer].getTime()
        const nowMs = now.getTime()
        const due = t <= nowMs && t > nowMs - WINDOW_MS
        if (!due) continue

        // Dedupe: claim the (household, date, prayer) slot first. If the row
        // already exists the unique constraint makes this a no-op and we skip —
        // so only the first run for this prayer actually sends.
        const { error: logError } = await supabase
          .from('salaah_notify_log')
          .insert({
            household_id: row.household_id,
            prayer_date: prayerDate,
            prayer,
          })
        if (logError) {
          // 23505 = unique_violation → already sent; any other error → skip safely.
          continue
        }

        // Fan out to every member of the household.
        const { data: members } = await supabase
          .from('household_members')
          .select('user_id')
          .eq('household_id', row.household_id)
          .returns<{ user_id: string }[]>()

        const label = PRAYER_LABEL[prayer]
        let attempted = 0
        let delivered = 0
        for (const m of members ?? []) {
          try {
            if (!(await wantsTopic(supabase, m.user_id, 'salaah'))) continue
            const result = await sendPushToUser(
              supabase,
              m.user_id,
              {
                title: label,
                body: `It's time for ${label}`,
                link: '/salaah',
                tag: `salaah-${prayer}-${prayerDate}`,
              },
              { ttl: TTL_SECONDS },
            )
            attempted += result.attempted
            delivered += result.sent
          } catch (memberErr) {
            attempted += 1
            console.error('[cron/salaah] member notify failed:', memberErr)
          }
        }
        if (attempted > 0 && delivered === 0) {
          await supabase
            .from('salaah_notify_log')
            .delete()
            .eq('household_id', row.household_id)
            .eq('prayer_date', prayerDate)
            .eq('prayer', prayer)
          continue
        }
        sent += 1
      }
    } catch (householdErr) {
      // Never let one household's failure 500 the whole job.
      console.error('[cron/salaah] household failed:', row.household_id, householdErr)
    }
  }

  return NextResponse.json({ checked, sent })
}

export async function POST(request: NextRequest): Promise<Response> {
  return handle(request)
}

export async function GET(request: NextRequest): Promise<Response> {
  return handle(request)
}
