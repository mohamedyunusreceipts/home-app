'use server'

import { revalidatePath } from 'next/cache'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'

export type ActionResult = { error: string } | { success: true }

// ── small parse helpers ─────────────────────────────────────────────────────
function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? '').trim()
}
function strOrNull(formData: FormData, key: string): string | null {
  const v = str(formData, key)
  return v === '' ? null : v
}
/** Parse an optional positive number; '' → null, invalid → null. */
function numOrNull(formData: FormData, key: string): number | null {
  const raw = str(formData, key)
  if (raw === '') return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}
/** Parse an optional integer; '' → null. */
function intOrNull(formData: FormData, key: string): number | null {
  const n = numOrNull(formData, key)
  return n == null ? null : Math.round(n)
}
/** Split a comma/space separated tags string into a clean string[]. */
function tags(formData: FormData, key: string): string[] {
  return str(formData, key)
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
}

const VAULT_TABLES = [
  'documents',
  'emergency_contacts',
  'vehicles',
  'vehicle_docs',
  'warranties',
  'gift_ideas',
] as const
type VaultTable = (typeof VAULT_TABLES)[number]

/** Insert a row, or update it when `id` is set. */
async function saveRow(
  table: VaultTable,
  householdId: string,
  id: string,
  values: Record<string, unknown>,
): Promise<ActionResult> {
  const supabase = await createClient()
  const { error } = id
    ? await supabase.from(table).update(values).eq('id', id).eq('household_id', householdId)
    : await supabase.from(table).insert({ ...values, household_id: householdId })
  if (error) return { error: error.message }
  revalidatePath('/vault')
  return { success: true }
}

/** Soft-delete any vault record. Deleting a vehicle also removes its documents. */
export async function deleteVaultRecordAction(formData: FormData): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const id = str(formData, 'id')
  const table = VAULT_TABLES.find((t) => t === str(formData, 'table'))
  if (!id || !table) return { error: 'Nothing to delete.' }

  const supabase = await createClient()
  const deleted = { deleted_at: new Date().toISOString() }
  if (table === 'vehicles') {
    const { error } = await supabase
      .from('vehicle_docs')
      .update(deleted)
      .eq('vehicle_id', id)
      .eq('household_id', householdId)
      .is('deleted_at', null)
    if (error) return { error: error.message }
  }
  const { error } = await supabase
    .from(table)
    .update(deleted)
    .eq('id', id)
    .eq('household_id', householdId)
  if (error) return { error: error.message }
  revalidatePath('/vault')
  return { success: true }
}

// ── documents ───────────────────────────────────────────────────────────────
export async function saveDocumentAction(formData: FormData): Promise<ActionResult> {
  const { user, householdId } = await requireHousehold()
  const id = str(formData, 'id')
  const name = str(formData, 'name')
  const kind = str(formData, 'kind')
  if (!name) return { error: 'Please enter a document name.' }
  if (!kind) return { error: 'Please choose a document kind.' }

  return saveRow('documents', householdId, id, {
    // Editing a document doesn't change who filed it.
    ...(id ? {} : { uploaded_by_user_id: user.id }),
    name,
    kind,
    drive_file_id: strOrNull(formData, 'drive_file_id'),
    expiry_date: strOrNull(formData, 'expiry_date'),
    notes: strOrNull(formData, 'notes'),
    tags: tags(formData, 'tags'),
  })
}

// ── emergency contacts ────────────────────────────────────────────────────────
export async function saveEmergencyContactAction(
  formData: FormData,
): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const name = str(formData, 'name')
  if (!name) return { error: 'Please enter a contact name.' }

  return saveRow('emergency_contacts', householdId, str(formData, 'id'), {
    name,
    relationship: strOrNull(formData, 'relationship'),
    phone: strOrNull(formData, 'phone'),
    email: strOrNull(formData, 'email'),
    notes: strOrNull(formData, 'notes'),
    is_medical: formData.get('is_medical') === 'on',
  })
}

// ── vehicles ──────────────────────────────────────────────────────────────────
export async function saveVehicleAction(formData: FormData): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const label = str(formData, 'label')
  if (!label) return { error: 'Please enter a label for the vehicle.' }

  return saveRow('vehicles', householdId, str(formData, 'id'), {
    label,
    make: strOrNull(formData, 'make'),
    model: strOrNull(formData, 'model'),
    year: intOrNull(formData, 'year'),
    plate: strOrNull(formData, 'plate'),
    vin: strOrNull(formData, 'vin'),
    insurance_expiry: strOrNull(formData, 'insurance_expiry'),
    license_expiry: strOrNull(formData, 'license_expiry'),
    service_due_date: strOrNull(formData, 'service_due_date'),
    notes: strOrNull(formData, 'notes'),
  })
}

// ── vehicle docs ──────────────────────────────────────────────────────────────
export async function saveVehicleDocAction(
  formData: FormData,
): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const vehicleId = str(formData, 'vehicle_id')
  const kind = str(formData, 'kind')
  if (!vehicleId) return { error: 'Please choose a vehicle.' }
  if (!kind) return { error: 'Please choose a document kind.' }

  return saveRow('vehicle_docs', householdId, str(formData, 'id'), {
    vehicle_id: vehicleId,
    kind,
    drive_file_id: strOrNull(formData, 'drive_file_id'),
    expiry_date: strOrNull(formData, 'expiry_date'),
  })
}

// ── warranties ────────────────────────────────────────────────────────────────
export async function saveWarrantyAction(formData: FormData): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const item = str(formData, 'item')
  if (!item) return { error: 'Please enter the item.' }

  return saveRow('warranties', householdId, str(formData, 'id'), {
    item,
    purchase_date: strOrNull(formData, 'purchase_date'),
    expiry_date: strOrNull(formData, 'expiry_date'),
    retailer: strOrNull(formData, 'retailer'),
    drive_file_id: strOrNull(formData, 'drive_file_id'),
    notes: strOrNull(formData, 'notes'),
  })
}

// ── gift ideas ────────────────────────────────────────────────────────────────
export async function saveGiftIdeaAction(formData: FormData): Promise<ActionResult> {
  const { user, householdId } = await requireHousehold()
  const id = str(formData, 'id')
  const idea = str(formData, 'idea')
  if (!idea) return { error: 'Please enter a gift idea.' }
  // Gift ideas are hidden from whoever they're for, so this would vanish from view.
  if (str(formData, 'for_user_id') === user.id) {
    return { error: "Gift ideas are hidden from the person they're for, so pick someone else." }
  }

  return saveRow('gift_ideas', householdId, id, {
    for_user_id: strOrNull(formData, 'for_user_id'),
    idea,
    url: strOrNull(formData, 'url'),
    price_estimate: numOrNull(formData, 'price_estimate'),
    occasion: strOrNull(formData, 'occasion'),
  })
}
