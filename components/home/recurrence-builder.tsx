'use client'

import { useState } from 'react'
import { Field, inputCls } from '@/components/money/ui'
import { parseRecurrence } from '@/components/home/recurrence'
import { buildRrule, describeRrule, type RecurrenceFreq, type Weekday } from '@/lib/rrule'

const WEEKDAYS: { code: Weekday; label: string }[] = [
  { code: 'MO', label: 'Mon' },
  { code: 'TU', label: 'Tue' },
  { code: 'WE', label: 'Wed' },
  { code: 'TH', label: 'Thu' },
  { code: 'FR', label: 'Fri' },
  { code: 'SA', label: 'Sat' },
  { code: 'SU', label: 'Sun' },
]

const UNIT: Record<RecurrenceFreq, string> = {
  daily: 'days',
  weekly: 'weeks',
  monthly: 'months',
  yearly: 'years',
}

/**
 * Recurrence builder (design spec §9.3). "Doesn't repeat" by default; otherwise a
 * daily / weekly / monthly / yearly cadence with an interval (and weekdays for
 * weekly rules). The RRULE is written into a hidden input named `name` so it
 * submits with the enclosing form. An existing rule is sent back untouched
 * unless the user changes something here.
 */
export function RecurrenceBuilder({
  name = 'recurrence_rrule',
  defaultValue = null,
}: {
  name?: string
  defaultValue?: string | null
}) {
  const [draft, setDraft] = useState(() => parseRecurrence(defaultValue))
  const [touched, setTouched] = useState(false)
  const { freq, interval, weekdays } = draft

  function change(patch: Partial<typeof draft>) {
    setDraft((prev) => ({ ...prev, ...patch }))
    setTouched(true)
  }

  let rrule = defaultValue ?? ''
  if (touched) {
    rrule = freq
      ? buildRrule({
          freq,
          interval,
          weekdays: freq === 'weekly' && weekdays.length > 0 ? weekdays : undefined,
        })
      : ''
  }

  let description = ''
  try {
    if (rrule) description = describeRrule(rrule)
  } catch {
    // An odd stored rule just goes undescribed.
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={rrule} />
      <Field label="Repeats">
        <select
          value={freq}
          onChange={(e) => change({ freq: e.target.value as RecurrenceFreq | '' })}
          className={inputCls}
        >
          <option value="">Doesn&apos;t repeat</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </Field>

      {freq ? (
        <Field label={`Every how many ${UNIT[freq]}?`}>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={interval}
            onChange={(e) =>
              change({ interval: Math.max(1, Math.round(Number(e.target.value)) || 1) })
            }
            onFocus={(e) => e.target.select()}
            className={inputCls}
          />
        </Field>
      ) : null}

      {freq === 'weekly' ? (
        <div>
          <p className="text-[13px] font-semibold text-terracotta-900">On days</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {WEEKDAYS.map((d) => {
              const active = weekdays.includes(d.code)
              return (
                <button
                  key={d.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    change({
                      weekdays: active
                        ? weekdays.filter((w) => w !== d.code)
                        : [...weekdays, d.code],
                    })
                  }
                  className={`min-h-[44px] min-w-[48px] rounded-[12px] border px-2.5 text-sm ${
                    active
                      ? 'border-terracotta-400 bg-terracotta-400 text-cream-50'
                      : 'border-cream-300 bg-white text-sage-800'
                  }`}
                >
                  {d.label}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      {description ? <p className="text-[13px] text-sage-600">Repeats {description}.</p> : null}
    </div>
  )
}
