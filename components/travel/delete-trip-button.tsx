'use client'

import { deleteTripAction } from '@/app/(app)/travel/actions'
import { ConfirmButton, fields } from '@/components/calendar/action-ui'

/** Two-tap delete (soft-delete) for a trip, on the edit page. */
export function DeleteTripButton({ tripId }: { tripId: string }) {
  return (
    <ConfirmButton
      action={() => deleteTripAction(fields({ id: tripId }))}
      label="Delete trip"
      confirmLabel="Tap again to delete this trip and everything in it"
      className="w-full"
    />
  )
}
