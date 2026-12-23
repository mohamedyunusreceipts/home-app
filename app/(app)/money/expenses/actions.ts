'use server'

import { requireHousehold } from '@/lib/auth/redirects'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { amountField } from '@/lib/form-fields'
import { computeSplits, type SplitType, type CustomAmounts } from '@/components/money/split'

export type AddExpenseResult = { error: string } | { success: true }

const SPLIT_TYPES: readonly SplitType[] = ['equal', 'me_only', 'partner_only', 'custom_amount']

/**
 * Insert an expense and its computed splits. When `id` is given this replaces an
 * existing expense: the new one is saved first and only then is the old one
 * removed, so a failure can never lose the original.
 * The split rows are derived from the
 * pure computeSplits() helper, then inserted with the same household_id so RLS
 * is consistent. Best-effort cleanup of the expense if splits fail to insert.
 */
export async function saveExpenseAction(formData: FormData): Promise<AddExpenseResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const date = String(formData.get('date') ?? '').trim()
  const amount = amountField(formData, 'amount')
  const category = String(formData.get('category') ?? '').trim()
  const paidBy = String(formData.get('paid_by_user_id') ?? '').trim()
  const splitTypeRaw = String(formData.get('split_type') ?? '').trim()
  const description = String(formData.get('description') ?? '').trim()
  const receiptDriveFileId = String(formData.get('receipt_drive_file_id') ?? '').trim()
  const replaceId = String(formData.get('id') ?? '').trim()

  if (!date) return { error: 'Please choose a date.' }
  if (amount == null || amount < 0) return { error: 'Please enter a valid amount.' }
  if (!category) return { error: 'Please choose a category.' }
  if (!paidBy) return { error: 'Please choose who paid.' }
  if (!SPLIT_TYPES.includes(splitTypeRaw as SplitType)) {
    return { error: 'Please choose how to split this expense.' }
  }
  const splitType = splitTypeRaw as SplitType

  // Shares are worked out from the payer's side, so "the other person" must be
  // whoever did NOT pay, regardless of who is filling in the form.
  const { data: members } = await supabase
    .from('household_members')
    .select('user_id')
    .eq('household_id', householdId)
  const memberIds = (members ?? []).map((m) => m.user_id as string)
  if (!memberIds.includes(paidBy)) return { error: 'Please choose who paid.' }
  const otherId = memberIds.find((m) => m !== paidBy) ?? ''

  if (splitType !== 'me_only' && !otherId) {
    return {
      error: 'Splitting needs a second person — invite your partner from Settings, then try again.',
    }
  }

  let custom: CustomAmounts | undefined
  if (splitType === 'custom_amount') {
    const meAmount = amountField(formData, 'custom_me')
    const partnerAmount = amountField(formData, 'custom_partner')
    if (meAmount == null || partnerAmount == null) {
      return { error: 'Enter both custom amounts.' }
    }
    custom = { meAmount, partnerAmount }
  }

  let shares
  try {
    shares = computeSplits(
      amount,
      splitType,
      { meUserId: paidBy, partnerUserId: otherId },
      custom,
    )
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Could not compute the split.' }
  }

  const { data: inserted, error: expenseError } = await supabase
    .from('expenses')
    .insert({
      household_id: householdId,
      date,
      amount,
      category,
      paid_by_user_id: paidBy,
      split_type: splitType,
      description: description || null,
      receipt_drive_file_id: receiptDriveFileId || null,
    })
    .select('id')
    .single<{ id: string }>()

  if (expenseError || !inserted) {
    return { error: expenseError?.message ?? 'Could not save the expense.' }
  }

  const splitPayload = shares.map((s) => ({
    household_id: householdId,
    expense_id: inserted.id,
    user_id: s.userId,
    share_amount: s.shareAmount,
  }))

  const { error: splitError } = await supabase.from('expense_splits').insert(splitPayload)
  if (splitError) {
    // Roll back the orphaned expense so the data stays consistent.
    await supabase.from('expenses').delete().eq('id', inserted.id)
    return { error: splitError.message }
  }

  if (replaceId) {
    const removed = await removeExpense(replaceId)
    if ('error' in removed) {
      await supabase.from('expenses').delete().eq('id', inserted.id)
      return removed
    }
  }
  revalidatePath('/money', 'layout')
  return { success: true }
}

async function removeExpense(id: string): Promise<AddExpenseResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()
  const { error } = await supabase
    .from('expenses')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('household_id', householdId)
  return error ? { error: `Could not update: ${error.message}` } : { success: true }
}

export async function deleteExpenseAction(id: string): Promise<AddExpenseResult> {
  const result = await removeExpense(id)
  revalidatePath('/money', 'layout')
  return result
}
