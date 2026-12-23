import { ScreenHeader } from '@/components/shell/screen-header'
import { Page } from '@/components/money/blocks'
import { resolveMembers } from '@/components/money/members'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { todayKey } from '@/lib/today'
import { RemindersClient, type Nudge } from './reminders-client'

export default async function RemindersPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const [{ data, error }, members] = await Promise.all([
    supabase
      .from('nudges')
      .select('id, from_user_id, to_user_id, body, every_days, remind_hour, start_on, done_at, created_at')
      .eq('household_id', householdId)
      .order('created_at', { ascending: false })
      .limit(200),
    resolveMembers(supabase, householdId),
  ])
  if (error) throw new Error(error.message)

  const items: Nudge[] = (data ?? []).map((n) => ({
    id: n.id,
    from: n.from_user_id,
    to: n.to_user_id,
    body: n.body,
    everyDays: n.every_days,
    hour: n.remind_hour,
    startOn: n.start_on,
    doneOn: n.done_at ? todayKey(new Date(n.done_at)) : null,
  }))

  return (
    <Page>
      <ScreenHeader title="Reminders" />
      <RemindersClient
        me={user.id}
        people={members.map((m) => ({ id: m.userId, name: m.name.split(' ')[0]! }))}
        items={items}
        today={todayKey()}
        startOpen={(await searchParams).new === '1'}
      />
    </Page>
  )
}
