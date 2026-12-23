'use server'

import { revalidatePath } from 'next/cache'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { todayKey } from '@/lib/today'
import { nextDueDate } from '@/components/home/next-due'

export type MarkBillPaidResult =
  | { error: string }
  | { success: true; nextDue: string | null }

/**
 * Mark a bill or subscription as paid from the Today timeline.
 *
 * Moves the due column (`next_due` for bills, `next_charge` for subscriptions)
 * on from its current date by the row's RRULE, so a bill due on the 1st stays on
 * the 1st however late it's paid. A one-off bill has its due date cleared, so it
 * drops out of "due today". `seenDue` is the due date the caller was looking at:
 * if it has moved on, the other person already marked it paid.
 *
 * RLS already scopes rows to the caller's household; we also filter by
 * household_id for safety.
 */
export async function markBillPaidAction(
  kind: 'bill' | 'subscription',
  id: string,
  seenDue: string,
): Promise<MarkBillPaidResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const table = kind === 'bill' ? 'bills' : 'subscriptions'
  const dueColumn = kind === 'bill' ? 'next_due' : 'next_charge'

  const { data: row, error: loadError } = await supabase
    .from(table)
    .select(`recurrence_rrule, due:${dueColumn}`)
    .eq('id', id)
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .maybeSingle<{ recurrence_rrule: string | null; due: string | null }>()

  if (loadError) return { error: loadError.message }
  if (!row) return { error: 'That bill no longer exists.' }
  if (row.due !== seenDue) {
    revalidatePath('/dashboard')
    return { success: true, nextDue: row.due }
  }

  const nextDue = nextDueDate(row.recurrence_rrule, row.due, todayKey())
  const { error } = await supabase
    .from(table)
    .update({ [dueColumn]: nextDue })
    .eq('id', id)
    .eq('household_id', householdId)

  if (error) return { error: error.message }
  revalidatePath('/dashboard')
  revalidatePath('/money', 'layout')
  return { success: true, nextDue }
}
