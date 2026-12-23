// DB row shapes for the Food module (snake_case, as returned from Supabase).
// Kept inside components/food to stay within this workstream's scope.

import { todayKey } from '@/lib/today'

export type MealSlot = 'breakfast' | 'lunch' | 'dinner'
export const MEAL_SLOTS: readonly MealSlot[] = ['breakfast', 'lunch', 'dinner']

export type GrocerySource = 'manual' | 'meal_plan' | 'recipe'

export type RecipeRow = {
  id: string
  household_id: string
  name: string
  photo_drive_file_id: string | null
  servings: number | null
  prep_min: number | null
  cook_min: number | null
  instructions_md: string | null
  source_url: string | null
  tags: string[]
  created_at: string
}

export type RecipeIngredientRow = {
  id: string
  household_id: string
  recipe_id: string
  name: string
  qty: number | null
  unit: string | null
  pantry_item_id: string | null
}

export type MealPlanRow = {
  id: string
  household_id: string
  date: string
  slot: MealSlot
  recipe_id: string | null
  free_text: string | null
}

export type PantryItemRow = {
  id: string
  household_id: string
  name: string
  qty: number | null
  unit: string | null
  expires_on: string | null
}

export type GroceryItemRow = {
  id: string
  household_id: string
  name: string
  qty: number | null
  unit: string | null
  source: GrocerySource
  checked: boolean
  added_by_user_id: string | null
}

export type LeftoverRow = {
  id: string
  household_id: string
  name: string
  consume_by: string
  from_recipe_id: string | null
}

/** A real calendar date written YYYY-MM-DD. */
export function isDate(value: string): boolean {
  const ms = /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(`${value}T00:00:00Z`) : NaN
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value
}

/** `iso` moved by whole days. */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Monday of the week containing the date `iso`. */
export function mondayOf(iso: string): string {
  return addDays(iso, -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7))
}

/** Monday (YYYY-MM-DD) of the South African week containing `ref`. */
export function startOfWeek(ref = new Date()): string {
  return mondayOf(todayKey(ref))
}

/** The seven ISO dates of the week starting at `mondayIso`. */
export function weekDates(mondayIso: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(mondayIso, i))
}
