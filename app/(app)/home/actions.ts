'use server'

import { revalidatePath } from 'next/cache'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { amountField, dateField } from '@/lib/form-fields'
import { isValidRrule } from '@/lib/rrule'
import { todayKey } from '@/lib/today'
import {
  computeTickOff,
  type ProjectStatus,
  type RecurringTable,
  type SharedListItem,
} from '@/components/home/map'
import { firstDueDate } from '@/components/home/next-due'
import { locateItem, mergeListItems, parseLines } from '@/components/home/list-items'
import { normaliseUrl } from '@/components/home/url'

type ActionResult = { error: string } | { success: true }

export type TickOffResult =
  | { error: string }
  | { success: true; nextDue: string | null }

const RECURRING_TABLES: RecurringTable[] = ['chores', 'cleaning_tasks', 'maintenance_reminders']
const PROJECT_STATUSES: ProjectStatus[] = ['idea', 'planning', 'in_progress', 'done']

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? '').trim()
}

function optStr(formData: FormData, key: string): string | null {
  const v = str(formData, key)
  return v === '' ? null : v
}

/** Normalise an optional RRULE from the recurrence builder; '' / invalid → null. */
function optRrule(formData: FormData, key: string): string | null {
  const v = str(formData, key)
  if (v === '' || !isValidRrule(v)) return null
  return v
}

function refresh() {
  revalidatePath('/home', 'layout')
  revalidatePath('/dashboard')
}

/** Update a household row, or soft-delete it, reporting if it has already gone. */
async function patchRow(
  table: RecurringTable | 'home_projects' | 'shared_lists' | 'shopping_links',
  id: string,
  patch: Record<string, unknown>,
): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from(table)
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .select('id')
  if (error) return { error: error.message }
  if (!data?.length) return { error: 'That item no longer exists.' }
  refresh()
  return { success: true }
}

function softDelete(table: Parameters<typeof patchRow>[0], id: string): Promise<ActionResult> {
  return patchRow(table, id, { deleted_at: new Date().toISOString() })
}

// ── Chores, cleaning tasks and maintenance reminders ─────────────────────────

/** Repeat rule + due date. A repeating item with no date starts at its first one. */
function schedule(formData: FormData) {
  const rrule = optRrule(formData, 'recurrence_rrule')
  return {
    recurrence_rrule: rrule,
    next_due: dateField(formData, 'next_due') ?? firstDueDate(rrule, todayKey()),
  }
}

function recurringRow(
  table: RecurringTable,
  formData: FormData,
): { error: string } | { row: Record<string, unknown> } {
  if (table === 'maintenance_reminders') {
    const item = str(formData, 'item')
    if (!item) return { error: 'Please name the maintenance item.' }
    return { row: { item, notes: optStr(formData, 'notes'), ...schedule(formData) } }
  }
  const name = str(formData, 'name')
  if (!name) return { error: 'Please give the chore a name.' }
  return {
    row: { name, assignee_user_id: optStr(formData, 'assignee_user_id'), ...schedule(formData) },
  }
}

async function addRecurring(table: RecurringTable, formData: FormData): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const parsed = recurringRow(table, formData)
  if ('error' in parsed) return parsed
  const supabase = await createClient()
  const { error } = await supabase
    .from(table)
    .insert({ household_id: householdId, ...parsed.row })
  if (error) return { error: error.message }
  refresh()
  return { success: true }
}

export async function addChoreAction(formData: FormData): Promise<ActionResult> {
  return addRecurring('chores', formData)
}

export async function addMaintenanceReminderAction(formData: FormData): Promise<ActionResult> {
  return addRecurring('maintenance_reminders', formData)
}

export async function updateRecurringAction(
  table: RecurringTable,
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  if (!RECURRING_TABLES.includes(table)) return { error: 'Unknown item.' }
  const parsed = recurringRow(table, formData)
  if ('error' in parsed) return parsed
  return patchRow(table, id, parsed.row)
}

export async function deleteRecurringAction(
  table: RecurringTable,
  id: string,
): Promise<ActionResult> {
  if (!RECURRING_TABLES.includes(table)) return { error: 'Unknown item.' }
  return softDelete(table, id)
}

/**
 * Tick off a chore, cleaning task or maintenance reminder. `seenDue` is the due
 * date the caller was looking at: if it has moved on, the other person already
 * ticked it, and ticking again would skip a turn.
 */
export async function completeRecurringAction(
  table: RecurringTable,
  id: string,
  seenDue: string | null,
): Promise<TickOffResult> {
  if (!RECURRING_TABLES.includes(table)) return { error: 'Unknown item.' }
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()

  const { data: row, error: loadError } = await supabase
    .from(table)
    .select('id, recurrence_rrule, next_due')
    .eq('id', id)
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .maybeSingle<{ id: string; recurrence_rrule: string | null; next_due: string | null }>()

  if (loadError) return { error: loadError.message }
  if (!row) return { error: 'That item no longer exists.' }
  if (row.next_due !== seenDue) {
    refresh()
    return { success: true, nextDue: row.next_due }
  }

  const patch = computeTickOff(row.recurrence_rrule, user.id, new Date(), row.next_due)
  const { error } = await supabase
    .from(table)
    .update(patch)
    .eq('id', id)
    .eq('household_id', householdId)

  if (error) return { error: error.message }
  refresh()
  return { success: true, nextDue: patch.next_due }
}

// ── Home projects ──────────────────────────────────────────────────────────────

function projectRow(formData: FormData) {
  const status = str(formData, 'status')
  return {
    name: str(formData, 'name'),
    status: PROJECT_STATUSES.find((s) => s === status) ?? 'idea',
    budget: amountField(formData, 'budget'),
    notes_md: optStr(formData, 'notes_md'),
  }
}

export async function addHomeProjectAction(formData: FormData): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const row = projectRow(formData)
  if (!row.name) return { error: 'Please give the project a name.' }

  const supabase = await createClient()
  // photo_drive_file_ids defaults to '{}'.
  const { error } = await supabase
    .from('home_projects')
    .insert({ household_id: householdId, ...row })
  if (error) return { error: error.message }
  refresh()
  return { success: true }
}

export async function updateHomeProjectAction(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  const row = projectRow(formData)
  if (!row.name) return { error: 'Please give the project a name.' }
  return patchRow('home_projects', id, row)
}

export async function deleteHomeProjectAction(id: string): Promise<ActionResult> {
  return softDelete('home_projects', id)
}

// ── Shared lists ───────────────────────────────────────────────────────────────

export async function addSharedListAction(formData: FormData): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const name = str(formData, 'name')
  if (!name) return { error: 'Please give the list a name.' }

  const { error } = await supabase.from('shared_lists').insert({
    household_id: householdId,
    name,
    items: mergeListItems([], parseLines(str(formData, 'items'))),
  })
  if (error) return { error: error.message }
  refresh()
  return { success: true }
}

/** Load a list's items, let `change` rework them, and save. */
async function changeListItems(
  listId: string,
  change: (items: SharedListItem[]) => SharedListItem[] | { error: string },
  patch: Record<string, unknown> = {},
): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()
  const { data: list, error } = await supabase
    .from('shared_lists')
    .select('items')
    .eq('id', listId)
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .maybeSingle<{ items: SharedListItem[] | null }>()

  if (error) return { error: error.message }
  if (!list) return { error: 'That list no longer exists.' }
  const items = change(list.items ?? [])
  if ('error' in items) return items
  return patchRow('shared_lists', listId, { ...patch, items })
}

/** Rename a list and edit its items (one per line); unchanged lines keep their tick. */
export async function updateSharedListAction(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  const name = str(formData, 'name')
  if (!name) return { error: 'Please give the list a name.' }
  const lines = parseLines(str(formData, 'items'))
  return changeListItems(id, (items) => mergeListItems(items, lines), { name })
}

export async function addSharedListItemAction(id: string, text: string): Promise<ActionResult> {
  const lines = parseLines(text)
  if (lines.length === 0) return { error: 'Type something to add.' }
  return changeListItems(id, (items) => [...items, ...mergeListItems([], lines)])
}

/** Tick or untick one item. */
export async function setSharedListItemAction(
  listId: string,
  index: number,
  text: string,
  checked: boolean,
): Promise<ActionResult> {
  return changeListItems(listId, (items) => {
    const at = locateItem(items, index, text)
    if (at === -1) return { error: 'That item is no longer on the list.' }
    return items.map((item, i) => (i === at ? { ...item, checked } : item))
  })
}

export async function deleteSharedListAction(id: string): Promise<ActionResult> {
  return softDelete('shared_lists', id)
}

// ── Shopping links ─────────────────────────────────────────────────────────────

function linkRow(
  formData: FormData,
): { error: string } | { row: Record<string, string | null> } {
  const label = str(formData, 'label')
  if (!label) return { error: 'Please give the link a label.' }
  const url = normaliseUrl(str(formData, 'url'))
  if (!url) return { error: 'Please paste a web link, like https://example.com.' }
  return {
    row: { label, url, category: optStr(formData, 'category'), notes: optStr(formData, 'notes') },
  }
}

export async function addShoppingLinkAction(formData: FormData): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const parsed = linkRow(formData)
  if ('error' in parsed) return parsed
  const supabase = await createClient()
  const { error } = await supabase
    .from('shopping_links')
    .insert({ household_id: householdId, ...parsed.row })
  if (error) return { error: error.message }
  refresh()
  return { success: true }
}

export async function updateShoppingLinkAction(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = linkRow(formData)
  if ('error' in parsed) return parsed
  return patchRow('shopping_links', id, parsed.row)
}

export async function deleteShoppingLinkAction(id: string): Promise<ActionResult> {
  return softDelete('shopping_links', id)
}
