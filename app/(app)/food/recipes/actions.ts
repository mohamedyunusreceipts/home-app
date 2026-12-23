'use server'

import { revalidatePath } from 'next/cache'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { normaliseUrl } from '@/components/home/url'

export type IngredientInputDTO = {
  name: string
  qty: number | null
  unit: string | null
}

export type SaveRecipeResult = { error: string } | { success: true; id: string }

function intOrNull(value: FormDataEntryValue | null): number | null {
  const raw = String(value ?? '').trim()
  if (raw === '') return null
  const n = Number(raw)
  return Number.isInteger(n) && n >= 0 ? n : null
}

type RecipeInput = {
  row: Record<string, string | number | string[] | null>
  ingredients: IngredientInputDTO[]
}

/** Read the recipe form. Ingredients arrive as a JSON string in `ingredients`. */
function readRecipe(formData: FormData): { error: string } | RecipeInput {
  const name = String(formData.get('name') ?? '').trim()
  if (!name) return { error: 'Please give the recipe a name.' }

  const sourceRaw = String(formData.get('source_url') ?? '').trim()
  const sourceUrl = normaliseUrl(sourceRaw)
  if (sourceRaw && !sourceUrl) return { error: 'That source link doesn’t look like a web address.' }

  let ingredients: IngredientInputDTO[] = []
  const ingredientsRaw = String(formData.get('ingredients') ?? '').trim()
  if (ingredientsRaw) {
    try {
      const parsed = JSON.parse(ingredientsRaw) as unknown
      if (Array.isArray(parsed)) {
        ingredients = parsed
          .map((row) => {
            const r = (row ?? {}) as Record<string, unknown>
            const iname = typeof r.name === 'string' ? r.name.trim() : ''
            if (!iname) return null
            const qty = typeof r.qty === 'number' && Number.isFinite(r.qty) ? r.qty : null
            const unit = typeof r.unit === 'string' && r.unit.trim() ? r.unit.trim() : null
            return { name: iname, qty, unit }
          })
          .filter((x): x is IngredientInputDTO => x !== null)
      }
    } catch {
      return { error: 'Could not read the ingredient list.' }
    }
  }

  const photoId = String(formData.get('photo_drive_file_id') ?? '').trim()
  return {
    row: {
      name,
      servings: intOrNull(formData.get('servings')),
      prep_min: intOrNull(formData.get('prep_min')),
      cook_min: intOrNull(formData.get('cook_min')),
      instructions_md: String(formData.get('instructions_md') ?? '').trim() || null,
      source_url: sourceUrl,
      tags: String(formData.get('tags') ?? '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      // Left out when there's no new photo, so editing keeps the old one.
      ...(photoId ? { photo_drive_file_id: photoId } : {}),
    },
    ingredients,
  }
}

/** Rows to insert, a millisecond apart so they read back in the typed order. */
function ingredientRows(householdId: string, recipeId: string, items: IngredientInputDTO[]) {
  const base = Date.now()
  return items.map((item, i) => ({
    household_id: householdId,
    recipe_id: recipeId,
    ...item,
    created_at: new Date(base + i).toISOString(),
  }))
}

function refresh() {
  revalidatePath('/food', 'layout')
  revalidatePath('/dashboard')
}

/**
 * Create a recipe and its ingredient rows. `photo_drive_file_id` is supplied by
 * the client after a successful /api/drive/upload (or omitted if Drive isn't
 * connected — the form degrades to no photo).
 */
export async function createRecipeAction(formData: FormData): Promise<SaveRecipeResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const input = readRecipe(formData)
  if ('error' in input) return input

  const { data: inserted, error } = await supabase
    .from('recipes')
    .insert({ household_id: householdId, ...input.row })
    .select('id')
    .single<{ id: string }>()

  if (error || !inserted) {
    return { error: error?.message ?? 'Could not save the recipe.' }
  }

  if (input.ingredients.length > 0) {
    const { error: ingError } = await supabase
      .from('recipe_ingredients')
      .insert(ingredientRows(householdId, inserted.id, input.ingredients))
    if (ingError) {
      // Best-effort cleanup so we don't leave a recipe with no ingredients.
      await supabase.from('recipes').delete().eq('id', inserted.id)
      return { error: ingError.message }
    }
  }

  refresh()
  return { success: true, id: inserted.id }
}

/**
 * Save an edited recipe. New ingredient rows go in before the old ones are
 * retired, so a failure part-way never leaves the recipe without any.
 */
export async function updateRecipeAction(
  id: string,
  formData: FormData,
): Promise<SaveRecipeResult> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const input = readRecipe(formData)
  if ('error' in input) return input

  const { data: old, error: oldError } = await supabase
    .from('recipe_ingredients')
    .select('id')
    .eq('household_id', householdId)
    .eq('recipe_id', id)
    .is('deleted_at', null)
    .returns<{ id: string }[]>()
  if (oldError) return { error: oldError.message }

  const now = new Date().toISOString()
  const { data: updated, error } = await supabase
    .from('recipes')
    .update({ ...input.row, updated_at: now })
    .eq('household_id', householdId)
    .eq('id', id)
    .is('deleted_at', null)
    .select('id')
  if (error) return { error: error.message }
  if (updated.length === 0) return { error: 'That recipe no longer exists.' }

  let added: string[] = []
  if (input.ingredients.length > 0) {
    const { data, error: ingError } = await supabase
      .from('recipe_ingredients')
      .insert(ingredientRows(householdId, id, input.ingredients))
      .select('id')
    if (ingError) return { error: ingError.message }
    added = data.map((r) => r.id as string)
  }
  if (old.length > 0) {
    const { error: retireError } = await supabase
      .from('recipe_ingredients')
      .update({ deleted_at: now })
      .eq('household_id', householdId)
      .in(
        'id',
        old.map((r) => r.id),
      )
    if (retireError) {
      // Take the new rows back out rather than show every ingredient twice.
      if (added.length > 0) await supabase.from('recipe_ingredients').delete().in('id', added)
      return { error: retireError.message }
    }
  }

  refresh()
  return { success: true, id }
}

/** Delete a recipe (soft-delete). Meals planned with it keep its name as text. */
export async function deleteRecipeAction(
  id: string,
): Promise<{ error: string } | { success: true }> {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const { data: recipe, error: loadError } = await supabase
    .from('recipes')
    .select('name')
    .eq('household_id', householdId)
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle<{ name: string }>()
  if (loadError) return { error: loadError.message }
  if (!recipe) return { error: 'That recipe no longer exists.' }

  const { error: planError } = await supabase
    .from('meal_plan')
    .update({ recipe_id: null, free_text: recipe.name })
    .eq('household_id', householdId)
    .eq('recipe_id', id)
    .is('deleted_at', null)
  if (planError) return { error: planError.message }

  const { error } = await supabase
    .from('recipes')
    .update({ deleted_at: new Date().toISOString() })
    .eq('household_id', householdId)
    .eq('id', id)
  if (error) return { error: error.message }
  // No revalidate: it would re-render the page being left as "not found".
  return { success: true }
}
