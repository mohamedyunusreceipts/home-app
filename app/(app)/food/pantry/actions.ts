'use server'

import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { dateField } from '@/lib/form-fields'

export type ActionResult = { error: string } | { success: true }

function numOrNull(value: FormDataEntryValue | null): number | null {
  const raw = String(value ?? '').trim()
  if (raw === '') return null
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? n : null
}

function pantryRow(formData: FormData) {
  return {
    name: String(formData.get('name') ?? '').trim(),
    qty: numOrNull(formData.get('qty')),
    unit: String(formData.get('unit') ?? '').trim() || null,
    expires_on: dateField(formData, 'expires_on'),
  }
}

/** Add a pantry item. */
export async function addPantryItemAction(formData: FormData): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const row = pantryRow(formData)
  if (!row.name) return { error: 'Please enter an item name.' }

  const { error } = await supabase
    .from('pantry_items')
    .insert({ household_id: householdId, ...row })
  if (error) return { error: error.message }
  return { success: true }
}

export async function updatePantryItemAction(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  const row = pantryRow(formData)
  if (!row.name) return { error: 'Please enter an item name.' }
  return patchItem(id, row)
}

/** Remove a pantry item (soft-delete). */
export async function removePantryItemAction(id: string): Promise<ActionResult> {
  return patchItem(id, { deleted_at: new Date().toISOString() })
}

async function patchItem(id: string, patch: Record<string, unknown>): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('pantry_items')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('household_id', householdId)
    .eq('id', id)
    .is('deleted_at', null)
    .select('id')
  if (error) return { error: error.message }
  if (data.length === 0) return { error: 'That item is no longer in the pantry.' }
  return { success: true }
}
