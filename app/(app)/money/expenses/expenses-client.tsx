'use client'

import { useState } from 'react'
import { AddButton } from '@/components/money/ui'
import { Panel } from '@/components/money/blocks'
import { formatZar } from '@/components/money/format'
import type { MemberOption } from '@/components/money/map'
import { dateLabel, monthLabel } from '@/lib/month-label'
import { ExpenseForm, type ExpenseItem } from './expense-form'

export function ExpensesClient({
  items,
  members,
  currentUserId,
  categories,
  today,
  startOpen,
}: {
  items: ExpenseItem[]
  members: MemberOption[]
  currentUserId: string
  categories: string[]
  today: string
  startOpen: boolean
}) {
  const [open, setOpen] = useState<ExpenseItem | 'new' | null>(startOpen ? 'new' : null)
  const name = (id: string) =>
    id === currentUserId ? 'You' : (members.find((m) => m.userId === id)?.name.split(' ')[0] ?? 'Partner')
  const months = [...new Set(items.map((i) => i.date.slice(0, 7)))]

  function effect(e: ExpenseItem): string {
    const other = Object.entries(e.shares).find(([id, share]) => id !== e.paidBy && share > 0)
    if (!other) return 'nothing to pay back'
    return `${name(other[0])} ${other[0] === currentUserId ? 'owe' : 'owes'} ${formatZar(other[1])}`
  }

  return (
    <>
      <AddButton onClick={() => setOpen('new')}>Add an expense</AddButton>
      {items.length === 0 ? (
        <p className="px-1 text-[14.5px] text-[#6B5547]">
          Add things one of you paid for, like dinner or furniture, and we&apos;ll work out who owes what.
        </p>
      ) : null}
      {months.map((m) => {
        const rows = items.filter((i) => i.date.startsWith(m))
        return (
          <Panel key={m} title={monthLabel(m)} aside={formatZar(rows.reduce((s, r) => s + r.amount, 0))}>
            <ul className="divide-y divide-[#F2EBDF]">
              {rows.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => setOpen(e)} className="flex min-h-[56px] w-full items-center justify-between gap-3 py-2 text-left">
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold text-terracotta-900">{e.description || e.category}</span>
                      <span className="block text-[13px] text-[#8a7163]">
                        {dateLabel(e.date)} · {name(e.paidBy)} paid · {effect(e)}
                      </span>
                    </span>
                    <span className="shrink-0 text-[15px] font-semibold tabular-nums">{formatZar(e.amount)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        )
      })}
      {open ? (
        <ExpenseForm
          key={open === 'new' ? 'new' : open.id}
          members={members}
          currentUserId={currentUserId}
          categories={categories}
          today={today}
          expense={open === 'new' ? null : open}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </>
  )
}
