'use client'

import { Field, inputCls } from '@/components/money/ui'
import { RecurrenceBuilder } from '@/components/home/recurrence-builder'
import type { MaintenanceReminderRow } from '@/components/home/map'

/** Fields for a maintenance reminder. Goes in a sheet. */
export function MaintenanceForm({ row }: { row?: MaintenanceReminderRow }) {
  return (
    <>
      <Field label="Item">
        <input
          name="item"
          type="text"
          required
          maxLength={120}
          defaultValue={row?.item}
          placeholder="e.g. Service the geyser"
          className={inputCls}
        />
      </Field>
      <RecurrenceBuilder defaultValue={row?.recurrence_rrule} />
      <Field label="Next due (optional)" hint="It shows on Today from this date.">
        <input
          name="next_due"
          type="date"
          defaultValue={row?.next_due ?? ''}
          className={inputCls}
        />
      </Field>
      <Field label="Notes (optional)">
        <textarea
          name="notes"
          rows={2}
          maxLength={500}
          defaultValue={row?.notes ?? ''}
          placeholder="Anything worth remembering"
          className={inputCls}
        />
      </Field>
    </>
  )
}
