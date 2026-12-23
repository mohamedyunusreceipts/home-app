'use client'

import { useState } from 'react'
import { AddButton, Field, FormSheet, inputCls, MoneyInput } from '@/components/money/ui'
import { Panel } from '@/components/money/blocks'
import { formatZarRounded as zar } from '@/components/money/format'
import type { PurchaseCost } from '@/lib/household-finance'
import { deleteBondItem, savePurchaseCost } from '../actions'

type Item = PurchaseCost & { dateText: string }
const whoOf = (p: Item | null) =>
  !p || p.pctA == null ? 'ownership' : p.pctA === 100 ? 'a' : p.pctA === 0 ? 'b' : 'custom'

export function PurchaseClient({
  items,
  names,
  ownershipA,
}: {
  items: Item[]
  names: { a: string; b: string }
  ownershipA: number
}) {
  const [open, setOpen] = useState<Item | 'new' | null>(null)
  const [kind, setKind] = useState<'cost' | 'credit'>('cost')
  const [who, setWho] = useState('ownership')
  const editing = open && open !== 'new' ? open : null

  function show(item: Item | 'new') {
    setKind(item === 'new' ? 'cost' : item.kind)
    setWho(whoOf(item === 'new' ? null : item))
    setOpen(item)
  }
  const split = (p: Item) => {
    const w = whoOf(p)
    if (w === 'a' || w === 'b') return names[w]
    const pct = p.pctA ?? ownershipA
    return `${Math.round(pct)} / ${Math.round(100 - pct)}`
  }

  return (
    <>
      <AddButton onClick={() => show('new')}>Add a cost or money back</AddButton>
      <Panel title="Everything so far">
        {items.length === 0 ? (
          <p className="text-[14px] text-[#6B5547]">Add your deposit, attorney fees and other once-off costs.</p>
        ) : (
          <ul className="divide-y divide-[#F2EBDF]">
            {items.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => show(p)} className="flex min-h-[56px] w-full items-center justify-between gap-3 py-2.5 text-left">
                  <span className="min-w-0">
                    <span className="block text-[14.5px] font-semibold text-terracotta-900">{p.name}</span>
                    <span className="block text-[12.5px] text-[#8a7163]">
                      {p.dateText} · {split(p)}
                      {p.intoBond ? ' · into the bond' : ''}
                    </span>
                  </span>
                  <span className={`shrink-0 text-[14.5px] font-semibold tabular-nums ${p.kind === 'credit' ? 'text-[#3B523C]' : 'text-terracotta-900'}`}>
                    {p.kind === 'credit' ? '−' : ''}
                    {zar(p.amount)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {open ? (
        <FormSheet
          title={editing ? 'Edit' : 'Add a buying cost'}
          onClose={() => setOpen(null)}
          action={savePurchaseCost}
          onDelete={editing ? () => deleteBondItem('purchase', editing.id) : undefined}
        >
          <input type="hidden" name="id" value={editing?.id ?? ''} />
          <Field label="Type">
            <select name="kind" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as 'cost' | 'credit')}>
              <option value="cost">Money we paid</option>
              <option value="credit">Money we got back</option>
            </select>
          </Field>
          <Field label="What is it?">
            <input name="name" required maxLength={120} className={inputCls} defaultValue={editing?.name ?? ''} placeholder="Transfer attorney fee" />
          </Field>
          <Field label="Amount">
            <MoneyInput name="amount" required defaultValue={editing?.amount ?? ''} />
          </Field>
          <Field label={kind === 'credit' ? 'Who gets it?' : 'Who paid?'}>
            <select name="who" className={inputCls} value={who} onChange={(e) => setWho(e.target.value)}>
              <option value="ownership">Shared by ownership</option>
              <option value="a">{names.a}</option>
              <option value="b">{names.b}</option>
              <option value="custom">Custom share</option>
            </select>
          </Field>
          {who === 'custom' ? (
            <Field label={`${names.a}'s share (%)`}>
              <input name="pct_a" required inputMode="decimal" className={inputCls} defaultValue={editing?.pctA ?? ''} placeholder="70" />
            </Field>
          ) : null}
          <Field label="Date (optional)">
            <input type="date" name="occurred_on" className={inputCls} defaultValue={editing?.date ?? ''} />
          </Field>
          {kind === 'credit' ? (
            <label className="flex min-h-[44px] items-center gap-3 text-[14.5px] text-terracotta-900">
              <input type="checkbox" name="into_bond" defaultChecked={editing?.intoBond} className="size-5 accent-[#C77B5C]" />
              We paid this into the bond
            </label>
          ) : null}
          <Field label="Note (optional)">
            <textarea name="note" rows={2} maxLength={500} className={inputCls} defaultValue={editing?.note ?? ''} />
          </Field>
        </FormSheet>
      ) : null}
    </>
  )
}
