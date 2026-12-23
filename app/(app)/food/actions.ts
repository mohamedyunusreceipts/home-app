'use server'

import { revalidatePath } from 'next/cache'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { generateGroceryList, withoutAlreadyListed } from '@/components/food/grocery-gen'
import { isDate, weekDates, MEAL_SLOTS, type MealSlot } from '@/components/food/types'

export type ActionResult = { error: string } | { success: true }

function isSlot(value: string): value is MealSlot {
  return (MEAL_SLOTS as readonly string[]).includes(value)
}

/**
 * Set what's planned for a day's slot: a saved recipe, free text, or nothing
 * (which clears it). The live row is updated in place, so a failure leaves the
 * old meal as it was.
 */
export async function saveMealAction(
  date: string,
  slot: MealSlot,
  meal: { recipeId: string | null; text: string },
): Promise<ActionResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  if (!isDate(date)) return { error: 'Missing date.' }
  if (!isSlot(slot)) return { error: 'Invalid meal slot.' }
  const text = meal.text.trim().slice(0, 200)
  const now = new Date().toISOString()

  const update = (patch: Record<string, string | null>) =>
    supabase
      .from('meal_plan')
      .update({ ...patch, updated_at: now })
      .eq('household_id', householdId)
      .eq('date', date)
      .eq('slot', slot)
      .is('deleted_at', null)
      .select('id')

  const done = (): ActionResult => {
    revalidatePath('/food', 'layout')
    revalidatePath('/dashboard')
    return { success: true }
  }

  if (!meal.recipeId && !text) {
    const { error } = await update({ deleted_at: now })
    return error ? { error: error.message } : done()
  }

  const values = { recipe_id: meal.recipeId, free_text: meal.recipeId ? null : text }
  const updated = await update(values)
  if (updated.error) return { error: updated.error.message }
  if (updated.data.length > 0) return done()

  const { error } = await supabase
    .from('meal_plan')
    .insert({ household_id: householdId, date, slot, ...values })
  if (!error) return done()
  // Unique violation: the other phone filled this slot a moment ago.
  if (error.code !== '23505') return { error: error.message }
  const retry = await update(values)
  return retry.error ? { error: retry.error.message } : done()
}

export type BuildListResult = { error: string } | { success: true; added: number }

/**
 * "Build list from this week's meals" — the deterministic generator.
 * Loads the week's planned recipes' ingredients + the current pantry, diffs
 * them via the PURE generateGroceryList(), and inserts the shortfall as
 * grocery_items with source='meal_plan', leaving out anything still to buy.
 */
export async function buildListFromWeekAction(weekStart: string): Promise<BuildListResult> {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()

  if (!isDate(weekStart)) return { error: 'Unknown week.' }
  const dates = weekDates(weekStart)

  // Planned meals for the week that point at a recipe.
  const { data: plan, error: planError } = await supabase
    .from('meal_plan')
    .select('recipe_id')
    .eq('household_id', householdId)
    .in('date', dates)
    .is('deleted_at', null)
    .not('recipe_id', 'is', null)
    .returns<{ recipe_id: string }[]>()

  if (planError) return { error: planError.message }
  const recipeIds = [...new Set((plan ?? []).map((p) => p.recipe_id))]
  if (recipeIds.length === 0) {
    return { error: 'No recipes are planned for this week yet.' }
  }

  type Line = { name: string; qty: number | null; unit: string | null }
  const [ingredients, pantry, listed] = await Promise.all([
    supabase
      .from('recipe_ingredients')
      .select('name, qty, unit')
      .eq('household_id', householdId)
      .in('recipe_id', recipeIds)
      .is('deleted_at', null)
      .returns<Line[]>(),
    supabase
      .from('pantry_items')
      .select('name, qty, unit')
      .eq('household_id', householdId)
      .is('deleted_at', null)
      .returns<Line[]>(),
    supabase
      .from('grocery_items')
      .select('name, unit')
      .eq('household_id', householdId)
      .eq('checked', false)
      .is('deleted_at', null)
      .returns<Pick<Line, 'name' | 'unit'>[]>(),
  ])
  const loadError = ingredients.error ?? pantry.error ?? listed.error
  if (loadError) return { error: loadError.message }

  const lines = withoutAlreadyListed(
    generateGroceryList(ingredients.data ?? [], pantry.data ?? []),
    listed.data ?? [],
  )
  if (lines.length === 0) {
    return { success: true, added: 0 }
  }

  const rows = lines.map((l) => ({
    household_id: householdId,
    name: l.name,
    qty: l.qty,
    unit: l.unit,
    source: 'meal_plan' as const,
    checked: false,
    added_by_user_id: user.id,
  }))

  const { error } = await supabase.from('grocery_items').insert(rows)
  if (error) return { error: error.message }

  revalidatePath('/food', 'layout')
  return { success: true, added: rows.length }
}
