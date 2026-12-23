'use server'

import { revalidatePath } from 'next/cache'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { parseGroceryLines } from '@/components/food/grocery-lines'

export type ActionResult = { error: string } | { success: true }

function numOrNull(value: FormDataEntryValue | null): number | null {
  const raw = String(value ?? '').trim()
  if (raw === '') return null
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? n : null
}

function refresh() {
  revalidatePath('/food', 'layout')
}

export type AddLinesResult = { error: string } | { success: true; added: number }

/**
 * Add typed or pasted items (one per line or comma) by hand. Anything already
 * waiting to be bought is left alone rather than listed twice.
 */
export async function addGroceryLinesAction(raw: string): Promise<AddLinesResult> {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()

  const names = parseGroceryLines(raw)
  if (names.length === 0) return { error: 'Type something to add.' }

  const { data: listed, error: loadError } = await supabase
    .from('grocery_items')
    .select('name')
    .eq('household_id', householdId)
    .eq('checked', false)
    .is('deleted_at', null)
    .returns<{ name: string }[]>()
  if (loadError) return { error: loadError.message }

  const have = new Set((listed ?? []).map((i) => i.name.trim().toLowerCase()))
  const fresh = names.filter((name) => !have.has(name.toLowerCase()))
  if (fresh.length > 0) {
    // Same insert, same created_at: nudge each one so the typed order is kept.
    const base = Date.now()
    const { error } = await supabase.from('grocery_items').insert(
      fresh.map((name, i) => ({
        household_id: householdId,
        name,
        source: 'manual',
        checked: false,
        added_by_user_id: user.id,
        created_at: new Date(base + i).toISOString(),
      })),
    )
    if (error) return { error: error.message }
  }
  refresh()
  return { success: true, added: fresh.length }
}

/** Change an item's name or amount. */
export async function updateGroceryItemAction(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  const name = String(formData.get('name') ?? '').trim()
  if (!name) return { error: 'Please enter an item name.' }
  return patchItem(id, {
    name,
    qty: numOrNull(formData.get('qty')),
    unit: String(formData.get('unit') ?? '').trim() || null,
  })
}

/** Toggle the checked flag on a grocery item. */
export async function toggleGroceryItemAction(id: string, checked: boolean): Promise<ActionResult> {
  return patchItem(id, { checked })
}

/** Take an item off the list without buying it (soft-delete). */
export async function deleteGroceryItemAction(id: string): Promise<ActionResult> {
  return patchItem(id, { deleted_at: new Date().toISOString() })
}

async function patchItem(id: string, patch: Record<string, unknown>): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('grocery_items')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('household_id', householdId)
    .eq('id', id)
    .is('deleted_at', null)
    .select('id')
  if (error) return { error: error.message }
  refresh()
  if (data.length === 0) return { error: 'That item is no longer on the list.' }
  return { success: true }
}

/** Clear all checked items (soft-delete). */
export async function clearCheckedAction(): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()
  const { error } = await supabase
    .from('grocery_items')
    .update({ deleted_at: new Date().toISOString() })
    .eq('household_id', householdId)
    .eq('checked', true)
    .is('deleted_at', null)
  if (error) return { error: error.message }
  refresh()
  return { success: true }
}
