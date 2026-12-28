'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'

export type PrefKey = 'salaah' | 'mba' | 'money' | 'partner'
const KEYS: PrefKey[] = ['salaah', 'mba', 'money', 'partner']

export async function setNotificationPref(key: PrefKey, on: boolean): Promise<{ error: string } | { success: true }> {
  const user = await requireUser()
  if (!KEYS.includes(key)) return { error: 'Unknown setting.' }
  const supabase = await createClient()
  const { error } = await supabase
    .from('notification_prefs')
    .upsert({ user_id: user.id, [key]: on, updated_at: new Date().toISOString() })
  if (error) return { error: `Could not save: ${error.message}` }
  revalidatePath('/settings')
  return { success: true }
}
