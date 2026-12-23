'use client'

import { useRef, useState, type KeyboardEvent } from 'react'
import { inputCls } from '@/components/money/ui'
import { useShell } from '@/components/shell/shell-context'
import { formatDayMonth, formatWeekday } from '@/components/food/format'
import type { MealSlot } from '@/components/food/types'
import { saveMealAction } from '@/app/(app)/food/actions'

export type RecipeOption = { id: string; name: string }

const SUGGESTIONS_ID = 'meal-suggestions'

const SLOT_LABEL: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Supper',
}

/** Enter moves to the next day, so a week can be typed in one go. */
function focusNext(current: HTMLInputElement) {
  const all = [...document.querySelectorAll<HTMLInputElement>('input[data-meal]')]
  const next = all[all.indexOf(current) + 1]
  if (next) next.focus()
  else current.blur()
}

/**
 * The week's menu: one always-editable line per day, saved when you leave it.
 * `meals` maps `${date}|${slot}` to what's planned.
 */
export function WeekMenu({
  dates,
  today,
  meals,
  recipes,
  dishes,
}: {
  dates: string[]
  today: string
  meals: Record<string, string | undefined>
  recipes: RecipeOption[]
  /** Catalogue dishes, offered as suggestions only. */
  dishes: string[]
}) {
  // Start with everything showing if this week already has a breakfast or lunch.
  const [allMeals, setAllMeals] = useState(() =>
    dates.some((d) => meals[`${d}|breakfast`] || meals[`${d}|lunch`]),
  )
  const slots: MealSlot[] = allMeals ? ['breakfast', 'lunch', 'dinner'] : ['dinner']
  const suggestions = [...new Set([...recipes.map((r) => r.name), ...dishes])]

  return (
    <div>
      <datalist id={SUGGESTIONS_ID}>
        {suggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <ul className={allMeals ? 'space-y-4' : 'space-y-2'}>
        {dates.map((date) => {
          const isToday = date === today
          return (
            <li key={date} className="flex items-start gap-2">
              <div
                className={`w-[58px] shrink-0 pt-1.5 leading-tight ${
                  isToday ? 'text-terracotta-600' : 'text-terracotta-900'
                }`}
              >
                <span className="block text-[14px] font-semibold">
                  {isToday ? 'Today' : formatWeekday(date)}
                </span>
                <span className="block text-[12px] text-[#8a7163]">{formatDayMonth(date)}</span>
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                {slots.map((slot) => (
                  <MealInput
                    key={slot}
                    date={date}
                    slot={slot}
                    value={meals[`${date}|${slot}`] ?? ''}
                    placeholder={allMeals ? SLOT_LABEL[slot] : 'What’s for supper?'}
                    recipes={recipes}
                    highlight={isToday}
                  />
                ))}
              </div>
            </li>
          )
        })}
      </ul>

      <button
        type="button"
        onClick={() => setAllMeals((v) => !v)}
        className="mt-1 min-h-[44px] text-[14px] font-semibold text-terracotta-600"
      >
        {allMeals ? 'Show suppers only' : 'Add breakfast & lunch too'}
      </button>
    </div>
  )
}

function MealInput({
  date,
  slot,
  value,
  placeholder,
  recipes,
  highlight,
}: {
  date: string
  slot: MealSlot
  value: string
  placeholder: string
  recipes: RecipeOption[]
  highlight: boolean
}) {
  const { showToast } = useShell()
  const inFlight = useRef<string | null>(null)
  const [text, setText] = useState(value)
  const [saved, setSaved] = useState(value)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState<string | null>(null)

  // Pick up a change from the other phone, unless something is being typed here.
  const [lastValue, setLastValue] = useState(value)
  if (value !== lastValue) {
    setLastValue(value)
    if (text === saved) {
      setText(value)
      setSaved(value)
    }
  }

  async function save() {
    const next = text.trim()
    if (next === (inFlight.current ?? saved.trim())) {
      setError(null)
      return
    }
    inFlight.current = next
    setStatus('saving')
    setError(null)
    const recipe = recipes.find((r) => r.name.trim().toLowerCase() === next.toLowerCase())
    const result = await saveMealAction(date, slot, {
      recipeId: recipe?.id ?? null,
      text: next,
    }).catch(() => ({ error: 'no connection' }))
    if (inFlight.current === next) inFlight.current = null
    if ('error' in result) {
      setStatus('idle')
      setError(result.error)
      // Also as a toast, in case they have already moved to another week.
      showToast(`${formatWeekday(date)} ${SLOT_LABEL[slot].toLowerCase()} not saved`)
      return
    }
    setSaved(next)
    // Tidy stray spaces, but leave anything typed since alone.
    setText((now) => (now.trim() === next ? next : now))
    setStatus('saved')
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    focusNext(e.currentTarget)
  }

  const note = status === 'saving' ? 'Saving…' : status === 'saved' && text === saved ? 'Saved' : ''

  return (
    <div>
      <div className="relative">
        <input
          type="text"
          data-meal=""
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={save}
          onKeyDown={onKeyDown}
          list={SUGGESTIONS_ID}
          maxLength={200}
          enterKeyHint="next"
          autoComplete="off"
          placeholder={placeholder}
          aria-label={`${SLOT_LABEL[slot]}, ${formatWeekday(date)} ${formatDayMonth(date)}`}
          aria-invalid={error ? true : undefined}
          className={`${inputCls} ${note ? 'pr-[68px]' : ''} ${
            error ? 'border-[#A63D2F]' : highlight ? 'border-terracotta-300' : ''
          }`}
        />
        <span
          role="status"
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[12px] text-sage-600"
        >
          {note}
        </span>
      </div>
      {error ? (
        <div role="alert" className="flex items-center gap-2 text-[13px] text-[#A63D2F]">
          <span className="min-w-0 flex-1 break-words">Not saved: {error}</span>
          <button type="button" onClick={save} className="min-h-[44px] px-2 font-semibold underline">
            Try again
          </button>
        </div>
      ) : null}
    </div>
  )
}
