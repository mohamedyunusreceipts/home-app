'use client'

import { useState } from 'react'
import { AddButton, Field, FormSheet, inputCls, MoneyInput } from '@/components/money/ui'
import { Panel } from '@/components/money/blocks'
import { formatZarRounded as zar } from '@/components/money/format'
import type { BondTransaction } from '@/lib/household-finance'
import { deleteBondItem, saveTransaction } from '../actions'

export function TransactionsClient({
  items,
  names,
  me,
  today,
  access,
}: {
  items: (BondTransaction & { dateText: string })[]
  names: { a: string; b: string }
  me: 'a' | 'b'
  today: string
  access: { a: number; b: number }
}) {
  const [open, setOpen] = useState<BondTransaction | 'new' | null>(null)
  const [kind, setKind] = useState<'extra_deposit' | 'withdrawal'>('extra_deposit')
  const editing = open && open !== 'new' ? open : null
  const who = (w: BondTransaction['who']) => (w === 'both' ? 'Both of you' : names[w])

  function show(item: BondTransaction | 'new') {
    setKind(item === 'new' ? 'extra_deposit' : item.kind)
    setOpen(item)
  }

  return (
    <>
      <AddButton onClick={() => show('new')}>Add a payment or withdrawal</AddButton>
      <Panel title="History" aside={`${items.length}`}>
        {items.length === 0 ? (
          <p className="text-[14px] text-[#6B5547]">
            Nothing yet. Add lump sums, bonuses or tax refunds you pay in on top of the instalment.
          </p>
        ) : (
          <ul className="divide-y divide-[#F2EBDF]">
            {items.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => show(t)}
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 py-2.5 text-left"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold text-terracotta-900">
                      {t.note || (t.kind === 'withdrawal' ? 'Withdrawal' : 'Extra payment')}
                    </span>
                    <span className="block text-[13px] text-[#8a7163]">
                      {who(t.who)} · {t.dateText}
                      {t.date > today ? ' · planned' : ''}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 text-[15px] font-semibold tabular-nums ${
                      t.kind === 'withdrawal' ? 'text-[#A63D2F]' : 'text-[#3B523C]'
                    }`}
                  >
                    {t.kind === 'withdrawal' ? '−' : '+'}
                    {zar(t.amount)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {open ? (
        <FormSheet
          title={editing ? 'Edit entry' : 'Money in or out'}
          onClose={() => setOpen(null)}
          action={saveTransaction}
          onDelete={editing ? () => deleteBondItem('transaction', editing.id) : undefined}
        >
          <input type="hidden" name="id" value={editing?.id ?? ''} />
          <input type="hidden" name="kind" value={kind} />
          <div className="grid grid-cols-2 gap-1 rounded-full bg-cream-200 p-1" role="group" aria-label="Type">
            {(
              [
                ['extra_deposit', 'Pay in extra'],
                ['withdrawal', 'Take out'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={kind === value}
                onClick={() => setKind(value)}
                className={`min-h-[42px] rounded-full text-[14px] font-semibold ${
                  kind === value ? 'bg-white text-terracotta-900 shadow-sm' : 'text-[#6B5547]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <Field
            label="Amount"
            hint={
              kind === 'withdrawal'
                ? `Available now: ${names.a} ${zar(access.a)}, ${names.b} ${zar(access.b)}`
                : undefined
            }
          >
            <MoneyInput name="amount" required defaultValue={editing?.amount ?? ''} placeholder="5 000" />
          </Field>
          <Field label="Whose money?">
            <select name="who" className={inputCls} defaultValue={editing?.who ?? me}>
              <option value="a">{names.a}</option>
              <option value="b">{names.b}</option>
              <option value="both">Both of you</option>
            </select>
          </Field>
          <Field label="Date" hint="A future date is fine for something you're planning.">
            <input type="date" name="occurred_on" required className={inputCls} defaultValue={editing?.date ?? today} />
          </Field>
          <Field label="What is it? (optional)">
            <input name="note" maxLength={200} className={inputCls} defaultValue={editing?.note ?? ''} placeholder="Bonus, tax refund…" />
          </Field>
        </FormSheet>
      ) : null}
    </>
  )
}
