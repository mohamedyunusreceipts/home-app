'use server'

import { revalidatePath } from 'next/cache'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { FREQUENCIES } from '@/lib/finance'
import { addMonths } from '@/lib/mortgage/ledger'
import { loadHouseholdFinance, planForMonth } from '@/lib/household-finance'
import { amountField, pctField, textField } from '@/lib/form-fields'

export type ActionResult = { error: string } | { success: true }

function refresh() {
  revalidatePath('/money', 'layout')
  revalidatePath('/mortgage', 'layout')
  revalidatePath('/dashboard')
}

/** How the two partners share costs. Partner A is fixed the first time it's saved. */
export async function saveSplitSettings(fd: FormData): Promise<ActionResult> {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const f = await loadHouseholdFinance(supabase, householdId, user.id)

  const method = textField(fd, 'split_method')
  if (method !== 'fixed' && method !== 'income_ratio') return { error: 'Choose how you split costs.' }
  const incomeA = amountField(fd, 'income_a')
  const incomeB = amountField(fd, 'income_b')
  if (method === 'income_ratio' && !((incomeA ?? 0) + (incomeB ?? 0) > 0)) {
    return { error: 'Enter your take-home pay to split by income.' }
  }
  const fixed = pctField(fd, 'fixed_pct_a')
  const owned = pctField(fd, 'ownership_pct_a')
  const increase = pctField(fd, 'default_annual_increase')
  if (fixed === 'invalid' || owned === 'invalid' || increase === 'invalid') {
    return { error: 'Percentages must be between 0 and 100.' }
  }
  const from = textField(fd, 'settle_from')

  const { error } = await supabase.from('household_finance').upsert({
    household_id: householdId,
    partner_a_user_id: f.a.id ?? user.id,
    income_a: incomeA,
    income_b: incomeB,
    split_method: method,
    fixed_pct_a: fixed ?? f.settings.fixedPctA,
    ownership_pct_a: owned ?? f.ownershipA * 100,
    default_annual_increase: increase ?? f.defaultIncrease,
    settle_from: /^\d{4}-\d{2}/.test(from) ? `${from.slice(0, 7)}-01` : null,
    updated_at: new Date().toISOString(),
  })
  if (error) return { error: `Could not save: ${error.message}` }
  refresh()
  return { success: true }
}

export async function saveCost(fd: FormData): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const id = textField(fd, 'id')
  const name = textField(fd, 'name')
  const amount = amountField(fd, 'amount')
  const frequency = textField(fd, 'frequency')
  const split = textField(fd, 'split')
  const paidFrom = textField(fd, 'paid_from')
  const custom = pctField(fd, 'custom_pct_a')
  const increase = pctField(fd, 'annual_increase')
  const day = amountField(fd, 'debit_day')

  if (!name) return { error: 'Give the cost a name.' }
  if (amount == null) return { error: 'Enter an amount.' }
  if (!FREQUENCIES.some((f) => f.value === frequency)) return { error: 'Choose how often it is paid.' }
  if (!['a', 'b', 'rule', 'equal', 'custom'].includes(split)) return { error: 'Choose whose cost it is.' }
  if (!['a', 'b', 'joint'].includes(paidFrom)) return { error: 'Choose which account pays it.' }
  if (custom === 'invalid' || increase === 'invalid') return { error: 'Percentages must be between 0 and 100.' }
  if (split === 'custom' && custom == null) return { error: 'Enter the custom share.' }
  if (day != null && (!Number.isInteger(day) || day < 1 || day > 31)) {
    return { error: 'The debit day must be between 1 and 31.' }
  }

  const row = {
    household_id: householdId,
    category: textField(fd, 'category') || 'Other',
    name,
    amount,
    frequency,
    split,
    custom_pct_a: split === 'custom' ? custom : null,
    paid_from: paidFrom,
    debit_day: day,
    method: textField(fd, 'method') || null,
    provider: textField(fd, 'provider') || null,
    essential: fd.get('essential') === 'on',
    annual_increase: increase,
    note: textField(fd, 'note') || null,
    updated_at: new Date().toISOString(),
  }
  const supabase = await createClient()
  const { error } = id
    ? await supabase.from('household_costs').update(row).eq('id', id).eq('household_id', householdId)
    : await supabase.from('household_costs').insert(row)
  if (error) return { error: `Could not save: ${error.message}` }
  refresh()
  return { success: true }
}

export async function deleteCost(id: string): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()
  const { error } = await supabase
    .from('household_costs')
    .delete()
    .eq('id', id)
    .eq('household_id', householdId)
  if (error) return { error: `Could not delete: ${error.message}` }
  refresh()
  return { success: true }
}

/** Mark a month's settle-up as paid. The amount is worked out here, not sent in. */
export async function settleMonth(month: string): Promise<ActionResult> {
  const { user, householdId } = await requireHousehold()
  if (!/^\d{4}-\d{2}-01$/.test(month)) return { error: 'Unknown month.' }
  const supabase = await createClient()
  const f = await loadHouseholdFinance(supabase, householdId, user.id)
  if (month > addMonths(f.today, 0)) return { error: 'That month has not started yet.' }
  if (!f.a.id || !f.b.id) return { error: 'You need two people in the household to settle up.' }
  const { aOwesB } = planForMonth(f, month)
  const { error } = await supabase.from('monthly_settlements').upsert({
    household_id: householdId,
    month,
    from_user_id: aOwesB >= 0 ? f.a.id : f.b.id,
    to_user_id: aOwesB >= 0 ? f.b.id : f.a.id,
    amount: Math.round(Math.abs(aOwesB) * 100) / 100,
  })
  if (error) return { error: `Could not save: ${error.message}` }
  refresh()
  return { success: true }
}

export async function unsettleMonth(month: string): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()
  const { error } = await supabase
    .from('monthly_settlements')
    .delete()
    .eq('household_id', householdId)
    .eq('month', month)
  if (error) return { error: `Could not undo: ${error.message}` }
  refresh()
  return { success: true }
}
