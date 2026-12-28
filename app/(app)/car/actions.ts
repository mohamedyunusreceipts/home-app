'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { hashLinkKey, newLinkKey } from '@/lib/car/link-key'

type Result = { error: string } | { success: true }

/** Turning it off also deletes the saved position. */
export async function setLocation(carId: string, on: boolean): Promise<Result> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('cars')
    .update({ location_on: on })
    .eq('id', carId)
    .eq('owner_id', user.id)
    .select('id')
  if (error || !data?.length) return { error: 'Could not change that. Please try again.' }
  if (!on) {
    const { error: e } = await supabase.from('car_locations').delete().eq('car_id', carId)
    if (e) return { error: 'Location is off, but the last position could not be deleted. Please try again.' }
  }
  revalidatePath('/car')
  return { success: true }
}

export async function tryAgain(carId: string): Promise<Result> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('cars')
    .update({ paused: false })
    .eq('id', carId)
    .eq('owner_id', user.id)
    .select('id')
  if (error || !data?.length) return { error: 'Could not restart the checks. Please try again.' }
  revalidatePath('/car')
  return { success: true }
}

/** Make a link and return its key. This is the only time the key is shown. */
export async function createLink(
  carId: string,
  label: string,
  withLocation: boolean,
): Promise<{ error: string } | { key: string }> {
  const user = await requireUser()
  const supabase = await createClient()
  const clean = label.trim().slice(0, 40)
  if (!clean) return { error: 'Give the link a name.' }
  const key = newLinkKey()
  const { error } = await supabase
    .from('car_links')
    .insert({ car_id: carId, owner_id: user.id, label: clean, key_hash: hashLinkKey(key), with_location: withLocation })
  if (error) return { error: 'Could not make the link. Please try again.' }
  revalidatePath('/car')
  return { key }
}

export async function deleteLink(id: string): Promise<Result> {
  const user = await requireUser()
  const supabase = await createClient()
  const { error } = await supabase.from('car_links').delete().eq('id', id).eq('owner_id', user.id)
  if (error) return { error: 'Could not switch the link off. Please try again.' }
  revalidatePath('/car')
  return { success: true }
}
