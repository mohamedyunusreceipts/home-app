'use client'

import { useState } from 'react'
import { AddButton, Field, FormSheet, inputCls, MoneyInput } from '@/components/money/ui'
import { Panel } from '@/components/money/blocks'
import type { BudgetProgress } from '@/components/money/budget'
import { formatZarRounded as zar } from '@/components/money/format'
import { saveBudgetAction } from './actions'

export function BudgetClient({ month, rows, categories }: { month: string; rows: BudgetProgress[]; categories: string[] }) {
  const [open, setOpen] = useState<BudgetProgress | 'new' | null>(null)
  const editing = open && open !== 'new' ? open : null
  return (
    <>
      <p className="px-1 text-[14px] text-[#6B5547]">
        Limits for the expenses you log. They carry on every month until you change them.
      </p>
      <AddButton onClick={() => setOpen('new')}>Set a limit</AddButton>
      <Panel title="This month">
        {rows.length === 0 ? (
          <p className="text-[14px] text-[#6B5547]">No limits yet.</p>
        ) : (
          <ul className="space-y-1">
            {rows.map((p) => (
              <li key={p.category}>
                <button type="button" onClick={() => setOpen(p)} className="min-h-[52px] w-full py-1.5 text-left">
                  <span className="flex justify-between gap-3 text-[14.5px]">
                    <span className="font-semibold text-terracotta-900">{p.category}</span>
                    <span className={p.over ? 'font-semibold text-[#A63D2F]' : 'text-[#6B5547]'}>
                      {zar(p.spent)}
                      {p.limit > 0 ? ` of ${zar(p.limit)}` : ' · no limit'}
                      {p.over ? ' · over' : ''}
                    </span>
                  </span>
                  {p.limit > 0 ? (
                    <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[#EDE4D4]">
                      <span className={`block h-full ${p.over ? 'bg-[#B4483A]' : p.warning ? 'bg-[#D19A3A]' : 'bg-[#7A9B7A]'}`} style={{ width: `${Math.min(100, Math.round(p.ratio * 100))}%` }} />
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {open ? (
        <FormSheet
          title={editing ? editing.category : 'Set a limit'}
          onClose={() => setOpen(null)}
          action={saveBudgetAction}
          deleteLabel="Remove this limit"
          onDelete={
            editing && editing.limit > 0
              ? () => {
                  const fd = new FormData()
                  fd.set('month', month)
                  fd.set('category', editing.category)
                  fd.set('limit_amount', '0')
                  return saveBudgetAction(fd)
                }
              : undefined
          }
        >
          <input type="hidden" name="month" value={month} />
          {editing ? (
            <input type="hidden" name="category" value={editing.category} />
          ) : (
            <Field label="Category">
              <select name="category" className={inputCls}>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Most you want to spend a month">
            <MoneyInput name="limit_amount" required defaultValue={editing?.limit || ''} placeholder="3 000" />
          </Field>
        </FormSheet>
      ) : null}
    </>
  )
}
