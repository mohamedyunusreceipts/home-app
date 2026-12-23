import { headers } from 'next/headers'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { ScreenHeader } from '@/components/shell/screen-header'
import { NotificationsCard } from './notifications-card'
import { HouseholdCard } from './household-card'
import { DriveCard } from './drive-card'
import { LeaveHousehold } from './leave-household'
import { signOutAction } from './actions'

type MemberRow = {
  user_id: string
  role: string
  profiles: { display_name: string | null; email: string } | null
}

export default async function SettingsPage() {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()

  const [{ data: household }, { data: members }, { data: existingInvite }, prefs, devices, mba] = await Promise.all([
    supabase.from('households').select('name, drive_root_folder_id').eq('id', householdId).single(),
    supabase
      .from('household_members')
      .select('user_id, role, profiles ( display_name, email )')
      .eq('household_id', householdId)
      .returns<MemberRow[]>(),
    supabase
      .from('invites')
      .select('token')
      .eq('household_id', householdId)
      .is('used_at', null)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle(),
    supabase.from('notification_prefs').select('salaah, mba, money, partner').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('push_subscriptions')
      .select('id, device_label, last_success_at, last_received_at, last_error')
      .eq('user_id', user.id)
      .order('created_at'),
    supabase.from('mba_courses').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
  ])

  // Order with the signed-in user first so their avatar reads as the leading
  // (terracotta) circle, then derive a display name per member.
  const memberRows = [...(members ?? [])].sort((a, b) => {
    if (a.user_id === user.id) return -1
    if (b.user_id === user.id) return 1
    return 0
  })
  const memberNames = memberRows.map(
    (m) => m.profiles?.display_name || m.profiles?.email?.split('@')[0] || 'Partner',
  )

  const isOwner = memberRows.some((m) => m.user_id === user.id && m.role === 'owner')
  const hasPartner = memberRows.length >= 2
  const driveConnected = Boolean(household?.drive_root_folder_id)

  // Build the app origin from the incoming request headers (avoids hardcoding).
  const h = await headers()
  const proto = h.get('x-forwarded-proto') ?? 'http'
  const host = h.get('host') ?? 'localhost:3000'
  const appOrigin = `${proto}://${host}`

  return (
    <main className="mx-auto max-w-xl px-[22px] pb-[120px] pt-2">
      <ScreenHeader title="Settings" />

      <div className="space-y-4">
        <HouseholdCard
          householdName={household?.name ?? 'Your household'}
          memberNames={memberNames}
          appOrigin={appOrigin}
          initialToken={existingInvite?.token ?? null}
          canInvite={!hasPartner}
        />

        <NotificationsCard
          prefs={{
            salaah: prefs.data?.salaah ?? true,
            mba: prefs.data?.mba ?? true,
            money: prefs.data?.money ?? true,
            partner: prefs.data?.partner ?? true,
          }}
          devices={(devices.data ?? []).map((d) => ({
            id: d.id,
            label: d.device_label ?? 'Device',
            received: when(d.last_received_at),
            sent: when(d.last_success_at),
            problem: d.last_error,
          }))}
          showMba={(mba.count ?? 0) > 0}
        />

        <DriveCard connected={driveConnected} isOwner={isOwner} />

        <form action={signOutAction}>
          <button
            type="submit"
            className="w-full rounded-[16px] border border-[#F4DDD2] bg-[#FBF2EE] px-4 py-3.5 text-sm font-semibold text-[#974F38] transition-opacity hover:opacity-90"
          >
            Sign out
          </button>
        </form>

        <LeaveHousehold />
      </div>
    </main>
  )
}

/** "23 Dec, 14:05" in South African time, or null. */
function when(iso: string | null): string | null {
  if (!iso) return null
  return new Intl.DateTimeFormat('en-ZA', {
    timeZone: 'Africa/Johannesburg',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}
