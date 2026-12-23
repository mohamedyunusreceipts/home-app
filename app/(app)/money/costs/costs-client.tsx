'use client'

import Link from 'next/link'
import { useState } from 'react'
import { AddButton, Field, FormSheet, inputCls, MoneyInput } from '@/components/money/ui'
import { Panel } from '@/components/money/blocks'
import { formatZarRounded as zar } from '@/components/money/format'
import { COST_CATEGORIES, FREQUENCIES, type CostSplit, type PaidFrom } from '@/lib/finance'
import type { CostRow } from '@/lib/household-finance'
import { deleteCost, saveCost } from '../finance-actions'

export interface CostGroup {
  category: string
  total: number
  items: {
    cost: CostRow | null // null = worked out from the bond
    id: string
    name: string
    monthly: number
    split: CostSplit
    customPctA: number | null
    paidFrom: PaidFrom
  }[]
}

export function CostsClient({
  groups,
  names,
  ruleA,
  bondId,
  defaultIncrease,
}: {
  groups: CostGroup[]
  names: { a: string; b: string }
  ruleA: number
  bondId: string
  defaultIncrease: number
}) {
  const [open, setOpen] = useState<CostRow | 'new' | null>(null)
  const [split, setSplit] = useState<CostSplit>('rule')
  const editing = open && open !== 'new' ? open : null
  const rule = `${Math.round(ruleA * 100)} / ${100 - Math.round(ruleA * 100)}`
  const account = (p: PaidFrom) => (p === 'joint' ? 'the joint account' : `${names[p]}'s account`)
  const whose = (i: CostGroup['items'][number]) =>
    i.split === 'a' || i.split === 'b'
      ? `${names[i.split]} only`
      : i.split === 'equal'
        ? 'Split 50 / 50'
        : i.split === 'custom'
          ? `Split ${Math.round(i.customPctA ?? 50)} / ${Math.round(100 - (i.customPctA ?? 50))}`
          : `Split ${rule}`

  function show(c: CostRow | 'new') {
    setSplit(c === 'new' ? 'rule' : c.split)
    setOpen(c)
  }

  return (
    <>
      <AddButton onClick={() => show('new')}>Add a cost</AddButton>
      {groups.map((g) => (
        <Panel key={g.category} title={g.category} aside={zar(g.total)}>
          <ul className="divide-y divide-[#F2EBDF]">
            {g.items.map((i) => {
              const body = (
                <>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold text-terracotta-900">{i.name}</span>
                    <span className="block text-[13px] text-[#8a7163]">
                      {whose(i)} · from {account(i.paidFrom)}
                      {i.cost?.debitDay ? ` · day ${i.cost.debitDay}` : ''}
                    </span>
                  </span>
                  <span className="shrink-0 text-[15px] font-semibold text-terracotta-900 tabular-nums">{zar(i.monthly)}</span>
                </>
              )
              const cls = 'flex min-h-[56px] w-full items-center justify-between gap-3 py-2 text-left'
              return (
                <li key={i.id}>
                  {i.cost ? (
                    <button type="button" className={cls} onClick={() => show(i.cost!)}>
                      {body}
                    </button>
                  ) : (
                    <Link href={i.id === bondId ? '/mortgage' : '/mortgage/setup'} className={cls}>
                      {body}
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        </Panel>
      ))}

      {open ? (
        <FormSheet
          title={editing ? 'Edit cost' : 'New cost'}
          onClose={() => setOpen(null)}
          action={saveCost}
          onDelete={editing ? () => deleteCost(editing.id) : undefined}
        >
          <input type="hidden" name="id" value={editing?.id ?? ''} />
          <Field label="What is it?">
            <input name="name" required maxLength={120} className={inputCls} defaultValue={editing?.name ?? ''} placeholder="Electricity" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount">
              <MoneyInput name="amount" required defaultValue={editing?.amount ?? ''} />
            </Field>
            <Field label="How often">
              <select name="frequency" className={inputCls} defaultValue={editing?.frequency ?? 'monthly'}>
                {FREQUENCIES.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Category">
            <select name="category" className={inputCls} defaultValue={editing?.category ?? 'Groceries & household'}>
              {[...new Set([...COST_CATEGORIES, ...(editing ? [editing.category] : [])])].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Whose cost is it?">
            <select name="split" className={inputCls} value={split} onChange={(e) => setSplit(e.target.value as CostSplit)}>
              <option value="rule">Shared, your usual split ({rule})</option>
              <option value="equal">Shared 50 / 50</option>
              <option value="custom">Shared, custom</option>
              <option value="a">{names.a} only</option>
              <option value="b">{names.b} only</option>
            </select>
          </Field>
          {split === 'custom' ? (
            <Field label={`${names.a}'s share (%)`}>
              <input name="custom_pct_a" required inputMode="decimal" className={inputCls} defaultValue={editing?.customPctA ?? ''} placeholder="70" />
            </Field>
          ) : null}
          <Field label="Which account pays it?" hint="This decides who needs to pay whom at the end of the month.">
            <select name="paid_from" className={inputCls} defaultValue={editing?.paidFrom ?? 'joint'}>
              <option value="a">{names.a}&apos;s account</option>
              <option value="b">{names.b}&apos;s account</option>
              <option value="joint">Joint account</option>
            </select>
          </Field>
          <details>
            <summary className="min-h-[36px] cursor-pointer text-[14px] font-semibold text-sage-600">More (optional)</summary>
            <div className="mt-3 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Day it goes off">
                  <input name="debit_day" inputMode="numeric" className={inputCls} defaultValue={editing?.debitDay ?? ''} placeholder="1" />
                </Field>
                <Field label="Yearly increase (%)">
                  <input name="annual_increase" inputMode="decimal" className={inputCls} defaultValue={editing?.annualIncrease ?? ''} placeholder={String(defaultIncrease)} />
                </Field>
              </div>
              <Field label="How it's paid">
                <select name="method" className={inputCls} defaultValue={editing?.method ?? ''}>
                  <option value="">Not sure</option>
                  {['Debit order', 'EFT', 'Card', 'Cash', 'Salary deduction'].map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </Field>
              <Field label="Paid to">
                <input name="provider" maxLength={120} className={inputCls} defaultValue={editing?.provider ?? ''} />
              </Field>
              <Field label="Note">
                <input name="note" maxLength={300} className={inputCls} defaultValue={editing?.note ?? ''} />
              </Field>
              <label className="flex min-h-[44px] items-center gap-3 text-[14.5px] text-terracotta-900">
                <input type="checkbox" name="essential" defaultChecked={editing?.essential ?? true} className="size-5 accent-[#C77B5C]" />
                We couldn&apos;t do without it
              </label>
            </div>
          </details>
        </FormSheet>
      ) : null}
    </>
  )
}
