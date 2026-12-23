import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { todayKey } from '@/lib/today'

const SHOWN = 3

/** Reminders someone is waiting on you for, so opening the app is enough to see them. */
export async function RemindersNotice({ userId, householdId }: { userId: string; householdId: string }) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('nudges')
    .select('id, body')
    .eq('household_id', householdId)
    .eq('to_user_id', userId)
    .is('done_at', null)
    .lte('start_on', todayKey())
    .order('created_at')
  if (!data?.length) return null

  return (
    <Link
      href="/reminders"
      className="mt-4 block rounded-[18px] border border-terracotta-100 bg-[#FBF2EE] px-4 py-3.5"
    >
      <span className="block text-[13px] font-semibold text-terracotta-600">Still to do for you</span>
      {data.slice(0, SHOWN).map((n) => (
        <span key={n.id} className="mt-1 block text-[15.5px] font-semibold text-terracotta-900">
          {n.body}
        </span>
      ))}
      {data.length > SHOWN ? (
        <span className="mt-1 block text-[13px] text-[#6B5547]">and {data.length - SHOWN} more</span>
      ) : null}
    </Link>
  )
}
