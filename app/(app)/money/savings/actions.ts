'use server'

import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { amountField, signedField } from '@/lib/form-fields'

export type SaveResult = { error: string } | { success: true }

export async function saveGoalAction(formData: FormData): Promise<SaveResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const name = String(formData.get('name') ?? '').trim()
  const target = amountField(formData, 'target')
  const current = amountField(formData, 'current') ?? 0
  const deadline = String(formData.get('deadline') ?? '').trim()

  if (!name) return { error: 'Please name your goal.' }
  if (target == null || target <= 0) return { error: 'Please enter a valid target.' }
  if (current < 0) return { error: 'Saved-so-far cannot be negative.' }

  const id = String(formData.get('id') ?? '').trim()
  const row = { household_id: householdId, name, target, current, deadline: deadline || null }
  const { error } = id
    ? await supabase.from('savings_goals').update(row).eq('id', id).eq('household_id', householdId)
    : await supabase.from('savings_goals').insert(row)

  if (error) return { error: error.message }
  return { success: true }
}

/** Add to (or subtract from) a goal's running balance. */
export async function adjustGoalAction(formData: FormData): Promise<SaveResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const goalId = String(formData.get('goal_id') ?? '').trim()
  const delta = signedField(formData, 'delta')
  if (!goalId) return { error: 'Missing goal.' }
  if (delta == null) return { error: 'Please enter an amount.' }

  // Read the current value (RLS scopes this to the household), then clamp ≥ 0.
  const { data: goal } = await supabase
    .from('savings_goals')
    .select('id, current')
    .eq('id', goalId)
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .maybeSingle<{ id: string; current: number }>()

  if (!goal) return { error: 'Goal not found.' }

  const next = Math.max(0, Number(goal.current) + (formData.get('direction') === 'out' ? -delta : delta))
  const { error } = await supabase
    .from('savings_goals')
    .update({ current: next })
    .eq('id', goalId)
    .eq('household_id', householdId)

  if (error) return { error: error.message }
  return { success: true }
}

export async function deleteGoalAction(id: string): Promise<SaveResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()
  const { error } = await supabase
    .from('savings_goals')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('household_id', householdId)
  return error ? { error: error.message } : { success: true }
}
