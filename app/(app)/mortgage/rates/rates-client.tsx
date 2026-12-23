'use client'

import { useState } from 'react'
import { AddButton, Field, FormSheet, inputCls } from '@/components/money/ui'
import { Panel } from '@/components/money/blocks'
import type { RateChange } from '@/lib/household-finance'
import { deleteBondItem, saveRateChange } from '../actions'

type Item = RateChange & { dateText: string; yours: string; rateText: string }

export function RatesClient({
  items,
  primeLinked,
  margin,
  today,
}: {
  items: Item[]
  primeLinked: boolean
  margin: number
  today: string
}) {
  const [open, setOpen] = useState<Item | 'new' | null>(null)
  const editing = open && open !== 'new' ? open : null
  return (
    <>
      <AddButton onClick={() => setOpen('new')}>Add a rate change</AddButton>
      <Panel title="Changes">
        {items.length === 0 ? (
          <p className="text-[14px] text-[#6B5547]">
            None yet. When the Reserve Bank moves rates, add the new {primeLinked ? 'prime' : ''} rate here
            and everything recalculates from that month.
          </p>
        ) : (
          <ul className="divide-y divide-[#F2EBDF]">
            {items.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setOpen(r)} className="flex min-h-[56px] w-full items-center justify-between gap-3 py-2 text-left">
                  <span>
                    <span className="block text-[15px] font-semibold text-terracotta-900">{r.dateText}</span>
                    <span className="block text-[13px] text-[#8a7163]">
                      {primeLinked ? `Prime ${r.rateText}` : ''}
                      {r.note ? `${primeLinked ? ' · ' : ''}${r.note}` : ''}
                    </span>
                  </span>
                  <span className="text-[15px] font-semibold text-terracotta-900 tabular-nums">{r.yours}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {open ? (
        <FormSheet
          title={editing ? 'Edit rate change' : 'New rate'}
          onClose={() => setOpen(null)}
          action={saveRateChange}
          onDelete={editing ? () => deleteBondItem('rate', editing.id) : undefined}
        >
          <Field
            label={primeLinked ? 'New prime rate (%)' : 'New rate (%)'}
            hint={primeLinked ? `Your bond is prime ${margin < 0 ? 'less' : 'plus'} ${Math.abs(margin)}%. We work that out for you.` : undefined}
          >
            <input name="rate" required inputMode="decimal" className={inputCls} defaultValue={editing?.rate ?? ''} placeholder="10.50" />
          </Field>
          <Field label="From">
            <input type="date" name="effective_on" required readOnly={Boolean(editing)} className={inputCls} defaultValue={editing?.effectiveOn ?? today} />
          </Field>
          <Field label="Note (optional)">
            <input name="note" maxLength={200} className={inputCls} defaultValue={editing?.note ?? ''} placeholder="Reserve Bank cut 0.25%" />
          </Field>
        </FormSheet>
      ) : null}
    </>
  )
}
