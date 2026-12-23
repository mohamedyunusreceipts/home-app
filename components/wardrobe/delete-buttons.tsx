'use client'

import { deleteItemAction, deleteOutfitAction } from '@/app/(app)/wardrobe/actions'
import { ConfirmButton, fields } from '@/components/calendar/action-ui'

/** Two-tap delete for a wardrobe item; the action returns to the wardrobe. */
export function DeleteItemButton({ id }: { id: string }) {
  return (
    <ConfirmButton
      action={() => deleteItemAction(fields({ id }))}
      label="Delete this item"
      className="mt-4 w-full"
    />
  )
}

/** Two-tap delete for a saved outfit. */
export function DeleteOutfitButton({ id, name }: { id: string; name: string }) {
  return (
    <ConfirmButton
      action={() => deleteOutfitAction(fields({ id }))}
      ariaLabel={`Delete ${name}`}
      doneMessage="Outfit deleted"
    />
  )
}
