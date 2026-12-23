'use client'

import { useState } from 'react'
import { AddButton, Field, FormSheet, inputCls, MoneyInput } from '@/components/money/ui'
import { Panel } from '@/components/money/blocks'
import { formatZarRounded as zar } from '@/components/money/format'
import { deleteBondItem, saveStatement } from '../actions'

type Item = { id: string; month: string; monthText: string; balance: number; expected: number | null }

/** Differences up to this are just the bank's daily interest. */
const NORMAL_GAP = 100

export function StatementsClient({
  items,
  defaultMonth,
  minMonth,
}: {
  items: Item[]
  defaultMonth: string
  minMonth: string
}) {
  const [open, setOpen] = useState<Item | 'new' | null>(null)
  const editing = open && open !== 'new' ? open : null
  return (
    <>
      <AddButton onClick={() => setOpen('new')}>Add a statement balance</AddButton>
      <Panel title="Statements">
        {items.length === 0 ? (
          <p className="text-[14px] text-[#6B5547]">None yet.</p>
        ) : (
          <ul className="divide-y divide-[#F2EBDF]">
            {items.map((s) => {
              const gap = s.expected == null ? 0 : s.balance - s.expected
              const ok = Math.abs(gap) <= NORMAL_GAP
              return (
                <li key={s.id}>
                  <button type="button" onClick={() => setOpen(s)} className="flex min-h-[56px] w-full items-center justify-between gap-3 py-2.5 text-left">
                    <span>
                      <span className="block text-[15px] font-semibold text-terracotta-900">{s.monthText}</span>
                      <span className="block text-[13px] text-[#8a7163]">
                        Bank {zar(s.balance)}
                        {s.expected != null ? ` · ours ${zar(s.expected)}` : ''}
                      </span>
                    </span>
                    <span className={`shrink-0 text-right text-[13px] font-semibold ${ok ? 'text-[#3B523C]' : 'text-[#A63D2F]'}`}>
                      {ok ? '✓ Matches' : `${zar(Math.abs(gap))} ${gap > 0 ? 'more' : 'less'} than ours`}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
      {items.some((s) => s.expected != null && Math.abs(s.balance - s.expected) > NORMAL_GAP) ? (
        <p className="px-1 text-[13.5px] text-[#6B5547]">
          A bigger gap usually means a missing extra payment, a rate change that isn&apos;t captured, or a
          different bank fee.
        </p>
      ) : null}
      {open ? (
        <FormSheet
          title="Statement balance"
          onClose={() => setOpen(null)}
          action={saveStatement}
          onDelete={editing ? () => deleteBondItem('statement', editing.id) : undefined}
        >
          <Field label="Month">
            <input type="month" name="month" required min={minMonth} readOnly={Boolean(editing)} className={inputCls} defaultValue={editing?.month ?? defaultMonth} />
          </Field>
          <Field label="Closing balance">
            <MoneyInput name="closing_balance" required defaultValue={editing?.balance ?? ''} />
          </Field>
        </FormSheet>
      ) : null}
    </>
  )
}
