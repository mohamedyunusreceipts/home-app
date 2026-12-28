'use server'

import { revalidatePath } from 'next/cache'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { adminClient, notifyUser } from '@/lib/notifications/notify'
import { dateField, textField } from '@/lib/form-fields'
import { todayKey } from '@/lib/today'

export type ActionResult = { error: string } | { success: true }

export async function saveNote(fd: FormData): Promise<ActionResult> {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const id = textField(fd, 'id')
  const body = String(fd.get('body') ?? '').trim()
  const title = textField(fd, 'title')
  if (!body) return { error: 'Write something first.' }
  if (body.length > 10_000) return { error: 'That note is too long.' }
  const row = {
    title: title.slice(0, 120) || null,
    body,
    written_on: dateField(fd, 'written_on') ?? todayKey(),
    updated_at: new Date().toISOString(),
  }
  if (id) {
    // RLS lets only the author through; no row back means it isn't yours.
    const { data, error } = await supabase.from('love_notes').update(row).eq('id', id).select('id')
    if (error) return { error: `Could not save: ${error.message}` }
    if (!data?.length) return { error: 'Only the person who wrote it can change it.' }
  } else {
    const { data, error } = await supabase
      .from('love_notes')
      .insert({ ...row, household_id: householdId, from_user_id: user.id })
      .select('id')
      .single()
    if (error) return { error: `Could not save: ${error.message}` }
    await tellPartner(user.id, householdId, title, data.id)
  }
  revalidatePath('/notes')
  return { success: true }
}

async function tellPartner(userId: string, householdId: string, title: string, noteId: string) {
  try {
    const supabase = await createClient()
    const { data: members } = await supabase
      .from('household_members')
      .select('user_id, profiles ( display_name )')
      .eq('household_id', householdId)
      .returns<{ user_id: string; profiles: { display_name: string | null } | null }[]>()
    const me = members?.find((m) => m.user_id === userId)?.profiles?.display_name?.split(' ')[0]
    const admin = adminClient()
    for (const m of members ?? []) {
      if (m.user_id === userId) continue
      await notifyUser(admin, {
        householdId,
        userId: m.user_id,
        topic: 'partner',
        title: `${me ?? 'Your partner'} wrote you a note 💌`,
        body: title || 'Tap to read it.',
        link: `/notes?note=${noteId}`,
        tag: `note-${noteId}`,
      })
    }
  } catch (err) {
    console.error('[notes] notify failed:', err)
  }
}

export async function deleteNote(id: string): Promise<ActionResult> {
  await requireHousehold()
  const supabase = await createClient()
  const { data, error } = await supabase.from('love_notes').delete().eq('id', id).select('id')
  if (error) return { error: `Could not delete: ${error.message}` }
  if (!data?.length) return { error: 'Only the person who wrote it can delete it.' }
  revalidatePath('/notes')
  return { success: true }
}
