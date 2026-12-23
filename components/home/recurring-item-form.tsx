'use client'

import { Field, inputCls } from '@/components/money/ui'
import { RecurrenceBuilder } from '@/components/home/recurrence-builder'
import type { ChoreRow } from '@/components/home/map'

export type Member = { id: string; label: string }

/** Fields for a chore (or an older cleaning task: same columns). Goes in a sheet. */
export function RecurringItemForm({ members, row }: { members: Member[]; row?: ChoreRow }) {
  return (
    <>
      <Field label="What needs doing?">
        <input
          name="name"
          type="text"
          required
          maxLength={120}
          defaultValue={row?.name}
          placeholder="e.g. Take out the bins"
          className={inputCls}
        />
      </Field>
      <Field label="Who does it?">
        <select
          name="assignee_user_id"
          defaultValue={row?.assignee_user_id ?? ''}
          className={inputCls}
        >
          <option value="">Either of us</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </Field>
      <RecurrenceBuilder defaultValue={row?.recurrence_rrule} />
      <Field
        label={row ? 'Next due (optional)' : 'First due (optional)'}
        hint="It shows on Today from this date. If it repeats and you leave this blank, it starts on the first matching day."
      >
        <input
          name="next_due"
          type="date"
          defaultValue={row?.next_due ?? ''}
          className={inputCls}
        />
      </Field>
    </>
  )
}
