'use server'

import { revalidatePath } from 'next/cache'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { adminClient, notifyUser } from '@/lib/notifications/notify'
import { textField, dateField } from '@/lib/form-fields'
import { todayKey } from '@/lib/today'

export type ActionResult = { error: string } | { success: true }

function refresh() {
  revalidatePath('/reminders')
  revalidatePath('/dashboard')
}

export async function saveNudge(fd: FormData): Promise<ActionResult> {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const id = textField(fd, 'id')
  const body = textField(fd, 'body')
  const to = textField(fd, 'to')
  const every = Number(textField(fd, 'every_days') || 1)
  const hour = Number(textField(fd, 'remind_hour') || 17)
  if (!body) return { error: 'What should they remember?' }
  if (body.length > 300) return { error: 'Keep it under 300 characters.' }
  if (!Number.isInteger(every) || every < 1 || every > 30) return { error: 'Choose how often.' }
  if (!Number.isInteger(hour) || hour < 6 || hour > 21) return { error: 'Choose a time.' }
  const { data: member } = await supabase
    .from('household_members')
    .select('user_id')
    .eq('household_id', householdId)
    .eq('user_id', to)
    .maybeSingle()
  if (!member) return { error: 'Choose who to remind.' }

  const row = {
    body,
    to_user_id: to,
    every_days: every,
    remind_hour: hour,
    start_on: dateField(fd, 'start_on') ?? todayKey(),
  }
  const { error } = id
    ? await supabase.from('nudges').update({ ...row, last_sent_on: null }).eq('id', id).eq('household_id', householdId)
    : await supabase.from('nudges').insert({ ...row, household_id: householdId, from_user_id: user.id })
  if (error) return { error: `Could not save: ${error.message}` }
  refresh()
  return { success: true }
}

/** Mark done (and tell whoever asked), or reopen it. */
export async function setNudgeDone(id: string, done: boolean): Promise<ActionResult> {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const { data: nudge, error } = await supabase
    .from('nudges')
    .update({ done_at: done ? new Date().toISOString() : null })
    .eq('id', id)
    .eq('household_id', householdId)
    .select('body, from_user_id')
    .maybeSingle()
  if (error || !nudge) return { error: error ? `Could not save: ${error.message}` : 'That reminder is gone.' }
  if (done && nudge.from_user_id !== user.id) {
    try {
      const { data: me } = await supabase.from('profiles').select('display_name').eq('id', user.id).maybeSingle()
      await notifyUser(adminClient(), {
        householdId,
        userId: nudge.from_user_id,
        topic: 'partner',
        title: `${(me?.display_name ?? '').split(' ')[0] || 'Your partner'} did it ✓`,
        body: nudge.body,
        link: '/reminders',
        tag: `nudge-done-${id}`,
      })
    } catch (err) {
      console.error('[nudges] notify failed:', err)
    }
  }
  refresh()
  return { success: true }
}

export async function deleteNudge(id: string): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()
  const { error } = await supabase.from('nudges').delete().eq('id', id).eq('household_id', householdId)
  if (error) return { error: `Could not delete: ${error.message}` }
  refresh()
  return { success: true }
}
