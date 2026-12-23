'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/shell/sheet'
import { ConfirmButton } from '@/components/home/action-sheets'
import { deleteRecipeAction } from '../actions'
import { RecipeForm, type RecipeDraft } from '../recipe-form'

export function RecipeActions({ recipe }: { recipe: RecipeDraft }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)

  return (
    <div className="flex items-center justify-between gap-3">
      <Button type="button" className="h-11 px-5" onClick={() => setEditing(true)}>
        Edit recipe
      </Button>
      <ConfirmButton
        label="Delete recipe"
        confirmLabel="Tap again to delete"
        action={() => deleteRecipeAction(recipe.id)}
        done="Recipe deleted"
        onDone={() => {
          router.replace('/food/recipes')
          router.refresh()
        }}
      />
      {editing ? (
        <Sheet title="Edit recipe" onClose={() => setEditing(false)}>
          <RecipeForm recipe={recipe} onDone={() => setEditing(false)} />
        </Sheet>
      ) : null}
    </div>
  )
}

/** The Drive photo, or nothing if Drive can't serve it. */
export function RecipePhoto({ fileId }: { fileId: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element -- redirects to a signed Drive URL
    <img
      src={`/api/drive/thumb/${fileId}?size=800`}
      alt=""
      onError={() => setFailed(true)}
      className="max-h-72 w-full rounded-xl object-cover"
    />
  )
}
