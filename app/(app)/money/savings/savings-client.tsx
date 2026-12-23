'use client'

import { useState } from 'react'
import { AddButton, Field, FormSheet, inputCls, MoneyInput } from '@/components/money/ui'
import { formatZarRounded as zar } from '@/components/money/format'
import { dateLabel } from '@/lib/month-label'
import { adjustGoalAction, deleteGoalAction, saveGoalAction } from './actions'

interface Goal {
  id: string
  name: string
  target: number
  current: number
  deadline: string | null
}

export function SavingsClient({ goals }: { goals: Goal[] }) {
  const [form, setForm] = useState<{ kind: 'edit'; goal: Goal | null } | { kind: 'move'; goal: Goal } | null>(null)
  const close = () => setForm(null)
  return (
    <>
      <AddButton onClick={() => setForm({ kind: 'edit', goal: null })}>New goal</AddButton>
      {goals.length === 0 ? (
        <p className="px-1 text-[14.5px] text-[#6B5547]">A holiday, an emergency fund, anything you&apos;re saving for together.</p>
      ) : null}
      {goals.map((g) => {
        const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0
        return (
          <section key={g.id} className="rounded-[20px] border border-cream-300 bg-cream-50 p-[18px]">
            <h2 className="font-serif text-[18px] font-semibold text-terracotta-900">{g.name}</h2>
            <p className="mt-1 text-[15px] text-[#6B5547]">
              <strong className="text-[20px] text-terracotta-900 tabular-nums">{zar(g.current)}</strong> of {zar(g.target)}
              {g.deadline ? ` by ${dateLabel(g.deadline)}` : ''}
            </p>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#EDE4D4]">
              <div className="h-full bg-[#7A9B7A]" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => setForm({ kind: 'move', goal: g })} className="min-h-[44px] flex-1 rounded-full bg-sage-100 text-[14.5px] font-semibold text-sage-800">
                Add or take out
              </button>
              <button type="button" onClick={() => setForm({ kind: 'edit', goal: g })} className="min-h-[44px] rounded-full border border-cream-300 px-5 text-[14.5px] font-semibold text-[#6B5547]">
                Edit
              </button>
            </div>
          </section>
        )
      })}
      {form?.kind === 'move' ? (
        <FormSheet title={form.goal.name} onClose={close} action={adjustGoalAction} saved="Updated">
          <input type="hidden" name="goal_id" value={form.goal.id} />
          <Field label="What are you doing?">
            <select name="direction" className={inputCls}>
              <option value="in">Adding money</option>
              <option value="out">Taking money out</option>
            </select>
          </Field>
          <Field label="Amount">
            <MoneyInput name="delta" required />
          </Field>
        </FormSheet>
      ) : null}
      {form?.kind === 'edit' ? (
        <FormSheet
          title={form.goal ? 'Edit goal' : 'New goal'}
          onClose={close}
          action={saveGoalAction}
          onDelete={form.goal ? () => deleteGoalAction(form.goal!.id) : undefined}
        >
          <input type="hidden" name="id" value={form.goal?.id ?? ''} />
          <Field label="What are you saving for?">
            <input name="name" required maxLength={80} className={inputCls} defaultValue={form.goal?.name ?? ''} placeholder="Holiday fund" />
          </Field>
          <Field label="Target">
            <MoneyInput name="target" required defaultValue={form.goal?.target ?? ''} />
          </Field>
          <Field label="Saved so far">
            <MoneyInput name="current" defaultValue={form.goal?.current ?? ''} placeholder="0" />
          </Field>
          <Field label="By when? (optional)">
            <input type="date" name="deadline" className={inputCls} defaultValue={form.goal?.deadline ?? ''} />
          </Field>
        </FormSheet>
      ) : null}
    </>
  )
}
