'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { inputCls } from '@/components/money/ui'
import { useShell } from '@/components/shell/shell-context'
import type { RecipeRow } from '@/components/food/types'
import { createRecipeAction, updateRecipeAction, type IngredientInputDTO } from './actions'

type IngredientDraft = { name: string; qty: string; unit: string }

const emptyIngredient: IngredientDraft = { name: '', qty: '', unit: '' }

/**
 * Upload a recipe photo via /api/drive/upload (subcategory RecipePhotos).
 * Returns the Drive file id, or null with a human message when Drive isn't
 * connected (409) or upload otherwise fails — the recipe still saves without it.
 */
async function uploadPhoto(file: File): Promise<{ id: string } | { message: string }> {
  const fd = new FormData()
  fd.set('file', file)
  fd.set('module', 'Food')
  fd.set('subcategory', 'RecipePhotos')
  const res = await fetch('/api/drive/upload', { method: 'POST', body: fd })
  if (res.status === 409) {
    return { message: 'Google Drive isn’t connected, so the photo wasn’t saved. The recipe will still be saved.' }
  }
  if (!res.ok) {
    return { message: 'Couldn’t upload the photo. The recipe will still be saved.' }
  }
  const body = (await res.json().catch(() => ({}))) as { driveFileId?: string }
  const id = body.driveFileId
  return id ? { id } : { message: 'Photo upload returned no id; saving without it.' }
}

export type RecipeDraft = Pick<
  RecipeRow,
  'id' | 'name' | 'servings' | 'prep_min' | 'cook_min' | 'tags' | 'source_url' | 'instructions_md'
> & { ingredients: IngredientInputDTO[] }

/** Add a recipe, or edit `recipe` when given (`onDone` then closes the form). */
export function RecipeForm({ recipe, onDone }: { recipe?: RecipeDraft; onDone?: () => void }) {
  const router = useRouter()
  const { showToast } = useShell()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [ingredients, setIngredients] = useState<IngredientDraft[]>(() =>
    recipe?.ingredients.length
      ? recipe.ingredients.map((i) => ({
          name: i.name,
          qty: i.qty == null ? '' : String(i.qty),
          unit: i.unit ?? '',
        }))
      : [{ ...emptyIngredient }],
  )
  const [photo, setPhoto] = useState<File | null>(null)

  function updateIngredient(idx: number, patch: Partial<IngredientDraft>) {
    setIngredients((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)))
  }

  async function handleSubmit(form: HTMLFormElement) {
    const formData = new FormData(form)
    formData.delete('photo')
    setPending(true)
    setError(null)
    setNotice(null)

    // Optional photo upload first (degrades gracefully).
    if (photo) {
      const result = await uploadPhoto(photo).catch(() => ({
        message: 'Couldn’t upload the photo. The recipe will still be saved.',
      }))
      if ('id' in result) {
        formData.set('photo_drive_file_id', result.id)
      } else {
        setNotice(result.message)
      }
    }

    const cleaned = ingredients
      .map((i) => ({
        name: i.name.trim(),
        qty: i.qty.trim() === '' ? null : Number(i.qty),
        unit: i.unit.trim() || null,
      }))
      .filter((i) => i.name !== '')
    formData.set('ingredients', JSON.stringify(cleaned))

    const result = await (
      recipe ? updateRecipeAction(recipe.id, formData) : createRecipeAction(formData)
    ).catch(() => ({ error: 'That didn’t save. Check your connection.' }))
    setPending(false)
    if ('error' in result) {
      setError(result.error)
      return
    }
    showToast('Recipe saved')
    router.refresh()
    if (onDone) {
      onDone()
      return
    }
    form.reset()
    setIngredients([{ ...emptyIngredient }])
    setPhoto(null)
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        handleSubmit(e.currentTarget)
      }}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <label htmlFor="name" className="block text-sm font-medium text-sage-800">
            Recipe name
          </label>
          <input id="name" name="name" type="text" required defaultValue={recipe?.name} className={inputCls} disabled={pending} />
        </div>

        <div className="space-y-2">
          <label htmlFor="servings" className="block text-sm font-medium text-sage-800">
            Servings
          </label>
          <input id="servings" name="servings" type="number" inputMode="numeric" min="0" defaultValue={recipe?.servings ?? ''} className={inputCls} disabled={pending} />
        </div>
        <div className="space-y-2">
          <label htmlFor="prep_min" className="block text-sm font-medium text-sage-800">
            Prep (min)
          </label>
          <input id="prep_min" name="prep_min" type="number" inputMode="numeric" min="0" defaultValue={recipe?.prep_min ?? ''} className={inputCls} disabled={pending} />
        </div>
        <div className="space-y-2">
          <label htmlFor="cook_min" className="block text-sm font-medium text-sage-800">
            Cook (min)
          </label>
          <input id="cook_min" name="cook_min" type="number" inputMode="numeric" min="0" defaultValue={recipe?.cook_min ?? ''} className={inputCls} disabled={pending} />
        </div>
        <div className="space-y-2">
          <label htmlFor="source_url" className="block text-sm font-medium text-sage-800">
            Link to the original <span className="text-sage-500">(optional)</span>
          </label>
          <input id="source_url" name="source_url" type="text" inputMode="url" autoCapitalize="none" defaultValue={recipe?.source_url ?? ''} className={inputCls} disabled={pending} />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <label htmlFor="tags" className="block text-sm font-medium text-sage-800">
            Tags <span className="text-sage-500">(comma-separated)</span>
          </label>
          <input id="tags" name="tags" type="text" defaultValue={recipe?.tags.join(', ')} placeholder="e.g. vegetarian, quick" className={inputCls} disabled={pending} />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <label htmlFor="instructions_md" className="block text-sm font-medium text-sage-800">
            Instructions
          </label>
          <textarea id="instructions_md" name="instructions_md" rows={6} defaultValue={recipe?.instructions_md ?? ''} className={inputCls} disabled={pending} />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <label htmlFor="photo" className="block text-sm font-medium text-sage-800">
            {recipe ? 'Replace photo' : 'Photo'}{' '}
            <span className="text-sage-500">(optional, saved to Google Drive)</span>
          </label>
          <input
            id="photo"
            name="photo"
            type="file"
            accept="image/*"
            className={inputCls}
            disabled={pending}
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
          />
        </div>
      </div>

      <fieldset className="space-y-3 rounded-md border border-sage-200 p-3">
        <legend className="px-1 text-sm font-medium text-terracotta-700">Ingredients</legend>
        {ingredients.map((row, idx) => (
          <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2 sm:grid-cols-[1fr_90px_90px_auto]">
            <input
              type="text"
              aria-label={`Ingredient ${idx + 1} name`}
              placeholder="Ingredient"
              className={`${inputCls} col-span-3 sm:col-span-1`}
              value={row.name}
              disabled={pending}
              onChange={(e) => updateIngredient(idx, { name: e.target.value })}
            />
            <input
              type="number"
              step="0.001"
              min="0"
              aria-label={`Ingredient ${idx + 1} quantity`}
              placeholder="Qty"
              className={inputCls}
              value={row.qty}
              disabled={pending}
              onChange={(e) => updateIngredient(idx, { qty: e.target.value })}
            />
            <input
              type="text"
              aria-label={`Ingredient ${idx + 1} unit`}
              placeholder="Unit"
              className={inputCls}
              value={row.unit}
              disabled={pending}
              onChange={(e) => updateIngredient(idx, { unit: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              className="h-[46px]"
              disabled={pending || ingredients.length === 1}
              onClick={() => setIngredients((prev) => prev.filter((_, i) => i !== idx))}
            >
              Remove
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="h-11"
          disabled={pending}
          onClick={() => setIngredients((prev) => [...prev, { ...emptyIngredient }])}
        >
          Add ingredient
        </Button>
      </fieldset>

      {error && (
        <p className="text-sm text-terracotta-700" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="text-sm text-sage-600" role="status">
          {notice}
        </p>
      )}

      <Button type="submit" disabled={pending} className="h-12 w-full">
        {pending ? 'Saving…' : 'Save recipe'}
      </Button>
    </form>
  )
}
