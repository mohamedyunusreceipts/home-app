'use client'

import { useState } from 'react'
import { Field, FormSheet, inputCls } from '@/components/money/ui'
import { saveEventAction } from '@/app/(app)/calendar/actions'
import { dayKeyOf, timeLabelOf } from './month'
import type { ManualEventRow } from './types'

/** 'YYYY-MM-DDTHH:mm' in SAST. All-day events get a sensible time in case the
 *  user switches All-day off. */
function toLocalInput(iso: string, allDay: boolean, fallbackTime: string): string {
  const time = allDay ? fallbackTime : timeLabelOf({ start: iso, all_day: false })
  return `${dayKeyOf(iso)}T${time}`
}

interface EventDialogProps {
  /** The stored event being edited, or null to create one. */
  event: ManualEventRow | null
  /** Day a new event starts on, 'YYYY-MM-DD'. */
  defaultDay: string
  onClose: () => void
  /** Called with the start day once saved. */
  onSaved: (day: string) => void
}

export function EventDialog({ event, defaultDay, onClose, onSaved }: EventDialogProps) {
  const [allDay, setAllDay] = useState(event?.all_day ?? false)
  const [start, setStart] = useState(
    event ? toLocalInput(event.start, event.all_day, '09:00') : `${defaultDay}T09:00`,
  )
  const [end, setEnd] = useState(
    event?.end ? toLocalInput(event.end, event.all_day, '10:00') : '',
  )

  function dateField(value: string, set: (v: string) => void, fallbackTime: string) {
    return {
      type: allDay ? 'date' : 'datetime-local',
      value: allDay ? value.slice(0, 10) : value,
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        const v = e.target.value
        // Keep the time while all-day is on, so switching back doesn't lose it.
        set(allDay && v ? `${v}T${value.slice(11) || fallbackTime}` : v)
      },
      className: inputCls,
    }
  }

  return (
    <FormSheet
      title={event ? 'Edit event' : 'New event'}
      onClose={onClose}
      submitLabel="Save event"
      saved="Event saved"
      action={async (fd) => {
        const result = await saveEventAction(fd)
        if (!('error' in result)) onSaved(start.slice(0, 10))
        return result
      }}
    >
      {event && <input type="hidden" name="id" value={event.id} />}

      <Field label="Title">
        <input
          name="title"
          type="text"
          required
          defaultValue={event?.title ?? ''}
          placeholder="e.g. Dinner with friends"
          className={inputCls}
        />
      </Field>

      <label className="flex min-h-[44px] items-center gap-2.5 text-[15px] text-terracotta-900">
        <input
          type="checkbox"
          name="all_day"
          checked={allDay}
          onChange={(e) => setAllDay(e.target.checked)}
          className="size-5 accent-terracotta-500"
        />
        All day
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={allDay ? 'First day' : 'Starts'}>
          <input name="start" required {...dateField(start, setStart, '09:00')} />
        </Field>
        <Field label={allDay ? 'Last day (optional)' : 'Ends (optional)'}>
          <input name="end" {...dateField(end, setEnd, '10:00')} />
        </Field>
      </div>

      <Field label="Location (optional)">
        <input
          name="location"
          type="text"
          defaultValue={event?.location ?? ''}
          className={inputCls}
        />
      </Field>

      <Field label="Notes (optional)">
        <textarea name="notes" rows={3} defaultValue={event?.notes ?? ''} className={inputCls} />
      </Field>
    </FormSheet>
  )
}
