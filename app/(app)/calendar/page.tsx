import Link from 'next/link'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { todayKey } from '@/lib/today'
import { ScreenHeader } from '@/components/shell/screen-header'
import { FocusTimeline } from '@/components/calendar/focus-timeline'
import { addDays } from '@/components/calendar/month'
import type { CalendarEventRow, ManualEventRow } from '@/components/calendar/types'

/** How far back the week arrows go. */
const HISTORY_DAYS = 180

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string | string[] }>
}) {
  const { event } = await searchParams
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const today = todayKey()
  const historyFrom = addDays(today, -HISTORY_DAYS)
  const todayStart = `${today}T00:00:00+02:00`
  const historyStart = `${historyFrom}T00:00:00+02:00`

  // v_calendar_all runs with security_invoker, so RLS scopes it to the caller's
  // household; the explicit eq is belt-and-braces and keeps the query intentful.
  const rowsQuery = () =>
    supabase
      .from('v_calendar_all')
      .select('household_id, source, source_id, title, start, end, all_day, category, link')
      .eq('household_id', householdId)

  // Past and future are fetched apart: the API caps a query at 1000 rows, and old
  // meals and chores must never crowd out what's coming up.
  const [future, past, manual] = await Promise.all([
    rowsQuery()
      .gte('end', todayStart)
      .order('start', { ascending: true })
      .returns<CalendarEventRow[]>(),
    rowsQuery()
      .gte('end', historyStart)
      .lt('end', todayStart)
      .order('start', { ascending: false })
      .returns<CalendarEventRow[]>(),
    // The view has no location or notes, so load the stored events as well.
    supabase
      .from('calendar_events')
      .select('id, title, start, end, all_day, location, notes')
      .eq('household_id', householdId)
      .is('deleted_at', null)
      .order('start', { ascending: false })
      .returns<ManualEventRow[]>(),
  ])
  const loadError = future.error ?? past.error ?? manual.error
  if (loadError) console.error('Calendar failed to load:', loadError.message)

  return (
    <main className="px-[22px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-xl">
        <ScreenHeader
          title="Calendar"
          action={
            <Link
              href="/calendar/birthdays"
              className="inline-flex min-h-[44px] items-center rounded-full font-semibold transition-colors"
              style={{
                border: '1px solid #E8DFCE',
                background: '#FFFDF9',
                padding: '7px 16px',
                fontSize: 13,
                color: '#793F2D',
              }}
            >
              Birthdays
            </Link>
          }
        />

        {loadError ? (
          <div role="alert" className="rounded-[14px] bg-[#FBE7E2] p-4 text-[14px] text-[#A63D2F]">
            <p className="font-semibold">Your calendar couldn&apos;t be loaded.</p>
            <p className="mt-1">Nothing has been lost. Check your connection and try again.</p>
            <Link
              href="/calendar"
              className="mt-2 inline-flex min-h-[44px] items-center font-semibold underline"
            >
              Try again
            </Link>
          </div>
        ) : (
          <FocusTimeline
            rows={[...(past.data ?? []), ...(future.data ?? [])]}
            manualEvents={manual.data ?? []}
            today={today}
            historyFrom={historyFrom}
            initialEventId={typeof event === 'string' ? event : null}
          />
        )}

        <Link
          href="/calendar/settings"
          className="mt-4 flex min-h-[44px] items-center justify-center text-[13px] font-semibold text-[#5F8160]"
        >
          Show this calendar in your phone&apos;s calendar app
        </Link>
      </div>
    </main>
  )
}
