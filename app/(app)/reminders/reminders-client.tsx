'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { AddButton, Field, FormSheet, inputCls } from '@/components/money/ui'
import { Panel } from '@/components/money/blocks'
import { useShell } from '@/components/shell/shell-context'
import { dateLabel } from '@/lib/month-label'
import { deleteNudge, saveNudge, setNudgeDone } from './actions'

export interface Nudge {
  id: string
  from: string
  to: string
  body: string
  everyDays: number
  hour: number
  startOn: string
  doneOn: string | null
}

const EVERY = [
  { value: 1, label: 'Every day' },
  { value: 2, label: 'Every 2 days' },
  { value: 7, label: 'Every week' },
]
const everyText = (n: number) => EVERY.find((e) => e.value === n)?.label ?? `Every ${n} days`
const hourText = (h: number) => `${String(h).padStart(2, '0')}:00`

export function RemindersClient({
  me,
  people,
  items,
  today,
  startOpen,
}: {
  me: string
  people: { id: string; name: string }[]
  items: Nudge[]
  today: string
  startOpen: boolean
}) {
  const router = useRouter()
  const { showToast } = useShell()
  const [, start] = useTransition()
  const [open, setOpen] = useState<Nudge | 'new' | null>(startOpen ? 'new' : null)
  // Ticks show at once; the server refresh then confirms them.
  const [ticked, setTicked] = useState<Record<string, boolean>>({})
  const editing = open && open !== 'new' ? open : null
  const partner = people.find((p) => p.id !== me)
  const name = (id: string) => (id === me ? 'you' : (people.find((p) => p.id === id)?.name ?? 'your partner'))
  const isDone = (n: Nudge) => ticked[n.id] ?? n.doneOn !== null

  function tick(n: Nudge, done: boolean) {
    setTicked((t) => ({ ...t, [n.id]: done }))
    start(async () => {
      const r = await setNudgeDone(n.id, done).catch(() => ({ error: 'No connection. Try again.' }))
      if ('error' in r) {
        setTicked((t) => ({ ...t, [n.id]: !done }))
        showToast(r.error)
      } else {
        showToast(done ? 'Done. No more reminders for this one.' : 'Reminders are back on')
        router.refresh()
      }
    })
  }

  const row = (n: Nudge) => (
    <li key={n.id} className="flex items-start gap-1 py-1.5">
      <button
        type="button"
        role="checkbox"
        aria-checked={isDone(n)}
        aria-label={`Done: ${n.body}`}
        onClick={() => tick(n, !isDone(n))}
        className="flex size-11 shrink-0 items-center justify-center"
      >
        <span
          className={`flex size-[26px] items-center justify-center rounded-full border-2 text-[14px] text-white ${
            isDone(n) ? 'border-[#5F8160] bg-[#5F8160]' : 'border-[#C4B59A] bg-white'
          }`}
        >
          {isDone(n) ? '✓' : ''}
        </span>
      </button>
      <button type="button" onClick={() => setOpen(n)} className="min-h-[44px] min-w-0 flex-1 py-1 text-left">
        <span className={`block text-[15.5px] font-semibold ${isDone(n) ? 'text-[#8a7163] line-through' : 'text-terracotta-900'}`}>
          {n.body}
        </span>
        <span className="block text-[13px] text-[#8a7163]">
          {n.from === n.to ? 'From yourself' : `From ${name(n.from)}`}
          {isDone(n)
            ? n.doneOn
              ? ` · done ${dateLabel(n.doneOn)}`
              : ''
            : ` · ${everyText(n.everyDays).toLowerCase()} at ${hourText(n.hour)}${n.startOn > today ? ` from ${dateLabel(n.startOn)}` : ''}`}
        </span>
      </button>
    </li>
  )

  const openItems = items.filter((n) => !isDone(n))
  const mine = openItems.filter((n) => n.to === me)
  const theirs = openItems.filter((n) => n.to !== me)
  const done = items.filter(isDone)

  return (
    <>
      <AddButton onClick={() => setOpen('new')}>{partner ? `Remind ${partner.name}` : 'Add a reminder'}</AddButton>
      <Panel title="For you" aside={mine.length ? `${mine.length}` : undefined}>
        {mine.length ? <ul className="divide-y divide-[#F2EBDF]">{mine.map(row)}</ul> : <p className="text-[14px] text-[#6B5547]">Nothing to do. 🎉</p>}
      </Panel>
      {partner ? (
        <Panel title={`For ${partner.name}`} aside={theirs.length ? `${theirs.length}` : undefined}>
          {theirs.length ? (
            <ul className="divide-y divide-[#F2EBDF]">{theirs.map(row)}</ul>
          ) : (
            <p className="text-[14px] text-[#6B5547]">
              Write something once and we&apos;ll keep reminding {partner.name} until it&apos;s ticked off.
            </p>
          )}
        </Panel>
      ) : null}
      {done.length ? (
        <details className="px-1">
          <summary className="min-h-[44px] cursor-pointer py-2 text-[14.5px] font-semibold text-sage-600">Done ({done.length})</summary>
          <ul className="divide-y divide-[#F2EBDF]">{done.map(row)}</ul>
        </details>
      ) : null}

      {open ? (
        <FormSheet
          title={editing ? 'Edit reminder' : 'New reminder'}
          subtitle="It repeats until it's marked done."
          onClose={() => setOpen(null)}
          action={saveNudge}
          onDelete={editing ? () => deleteNudge(editing.id) : undefined}
        >
          <input type="hidden" name="id" value={editing?.id ?? ''} />
          <Field label="What?">
            <textarea name="body" required rows={2} maxLength={300} autoFocus={!editing} className={inputCls} defaultValue={editing?.body ?? ''} placeholder="Please add water to my car" />
          </Field>
          <Field label="Who should remember?">
            <select name="to" className={inputCls} defaultValue={editing?.to ?? partner?.id ?? me}>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id === me ? 'Me' : p.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="How often">
              <select name="every_days" className={inputCls} defaultValue={editing?.everyDays ?? 1}>
                {EVERY.map((e) => (
                  <option key={e.value} value={e.value}>
                    {e.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="What time">
              <select name="remind_hour" className={inputCls} defaultValue={editing?.hour ?? 17}>
                {Array.from({ length: 16 }, (_, i) => i + 6).map((h) => (
                  <option key={h} value={h}>
                    {hourText(h)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Start on">
            <input type="date" name="start_on" className={inputCls} defaultValue={editing?.startOn ?? today} />
          </Field>
        </FormSheet>
      ) : null}
    </>
  )
}
