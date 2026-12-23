'use client'

import { useMemo, useState } from 'react'
import { Field, inputCls, MoneyInput } from '@/components/money/ui'
import { Panel, Tile } from '@/components/money/blocks'
import { formatZarRounded as zar } from '@/components/money/format'
import { parseAmount } from '@/lib/form-fields'
import { buildLedger, monthsBetween, summarise, type ExtraMode, type LedgerInput } from '@/lib/mortgage/ledger'
import { monthLabel } from '@/lib/month-label'

/** Try a lump sum, a monthly extra or a rate change on the real bond. */
export function WhatIf({ input, from, today }: { input: LedgerInput; from: string; today: string }) {
  const [monthly, setMonthly] = useState('2000')
  const [lump, setLump] = useState('')
  const [rate, setRate] = useState('')
  const [mode, setMode] = useState<ExtraMode>('instalment_fixed')

  const result = useMemo(() => {
    const extra = Math.max(0, parseAmount(monthly) ?? 0)
    const once = Math.max(0, parseAmount(lump) ?? 0)
    const change = parseAmount(rate) ?? 0
    const months = Math.max(0, input.termMonths - monthsBetween(input.startDate, from))
    const base = buildLedger({ ...input, extraMode: mode })
    const rateNow = base[Math.max(0, monthsBetween(input.startDate, from))]?.rate ?? input.startRate
    const shift = (r: number) => Math.max(0, r + change)
    // The change applies from the next month on; nothing already paid moves.
    const planned = change
      ? [
          ...input.rateChanges.map((r) => (r.effectiveOn > from ? { ...r, annualRate: shift(r.annualRate) } : r)),
          { effectiveOn: from, annualRate: shift(rateNow) },
        ]
      : input.rateChanges
    const addMonth = (i: number) => {
      const [y, m] = from.split('-').map(Number) as [number, number]
      const t = y * 12 + m - 1 + i
      return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}-01`
    }
    const trial = buildLedger({
      ...input,
      extraMode: mode,
      rateChanges: planned,
      extras: [
        ...input.extras,
        ...(once ? [{ date: from, a: once, b: 0 }] : []),
        ...(extra ? Array.from({ length: months }, (_, i) => ({ date: addMonth(i), a: extra, b: 0 })) : []),
      ],
    })
    const was = summarise(base, input.principal, today)
    const now = summarise(trial, input.principal, today)
    const at = monthsBetween(input.startDate, from) + 1
    const pay = (rows: typeof base) => (rows[at] ? rows[at].instalment + rows[at].fee : 0)
    return {
      sooner: was.paidOffMonth && now.paidOffMonth ? monthsBetween(now.paidOffMonth, was.paidOffMonth) : 0,
      paidOff: now.paidOffMonth,
      interest: was.totalInterest - now.totalInterest,
      instalment: pay(trial),
      instalmentWas: pay(base),
      month: base[at]?.month ?? from,
    }
  }, [monthly, lump, rate, mode, input, from, today])

  const years = Math.floor(Math.abs(result.sooner) / 12)
  const rest = Math.abs(result.sooner) % 12
  const span = [years ? `${years} yr` : '', rest ? `${rest} mo` : ''].filter(Boolean).join(' ')

  return (
    <Panel title="Try it on your bond">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Extra every month">
            <MoneyInput value={monthly} onChange={(e) => setMonthly(e.target.value)} placeholder="0" />
          </Field>
          <Field label="Once-off lump sum">
            <MoneyInput value={lump} onChange={(e) => setLump(e.target.value)} placeholder="0" />
          </Field>
        </div>
        <Field label="Rate goes up or down by (%)" hint="Use a minus for a cut, like −0.25">
          <input value={rate} onChange={(e) => setRate(e.target.value)} className={inputCls} placeholder="0" />
        </Field>
        <Field label="What happens to the instalment?">
          <select value={mode} onChange={(e) => setMode(e.target.value as ExtraMode)} className={inputCls}>
            <option value="instalment_fixed">Keep paying the same, finish sooner</option>
            <option value="term_fixed">Let it get smaller, same end date</option>
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-2.5" aria-live="polite">
          <Tile
            label="Paid off"
            value={result.paidOff ? monthLabel(result.paidOff) : 'After the term'}
            note={result.sooner ? `${span} ${result.sooner > 0 ? 'sooner' : 'later'}` : 'Same as now'}
          />
          <Tile
            label={result.interest >= 0 ? 'Interest saved' : 'Extra interest'}
            value={zar(Math.abs(result.interest))}
            note="Compared with doing nothing"
          />
          <Tile label={`Instalment, ${monthLabel(result.month)}`} value={zar(result.instalment)} note={`Otherwise ${zar(result.instalmentWas)}`} />
        </div>
      </div>
    </Panel>
  )
}
