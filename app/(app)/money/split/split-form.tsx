'use client'

import { useState } from 'react'
import { ActionForm, Field, inputCls, MoneyInput } from '@/components/money/ui'
import { ShareBar } from '@/components/money/blocks'
import { ruleShareA, type FinanceSettings } from '@/lib/finance'
import { parseAmount } from '@/lib/form-fields'
import { saveSplitSettings } from '../finance-actions'

export function SplitForm({
  names,
  settings,
  ownershipA,
  defaultIncrease,
  settleFrom,
}: {
  names: { a: string; b: string }
  settings: FinanceSettings
  ownershipA: number
  defaultIncrease: number
  settleFrom: string
}) {
  const [method, setMethod] = useState(settings.splitMethod)
  const [incomeA, setIncomeA] = useState(String(settings.incomeA ?? ''))
  const [incomeB, setIncomeB] = useState(String(settings.incomeB ?? ''))
  const [fixed, setFixed] = useState(String(settings.fixedPctA))
  const share = ruleShareA({
    splitMethod: method,
    incomeA: parseAmount(incomeA),
    incomeB: parseAmount(incomeB),
    fixedPctA: parseAmount(fixed) ?? 50,
  })

  return (
    <ActionForm action={saveSplitSettings}>
      <Field label="Shared costs are split">
        <select name="split_method" className={inputCls} value={method} onChange={(e) => setMethod(e.target.value as FinanceSettings['splitMethod'])}>
          <option value="income_ratio">By income: whoever earns more pays more</option>
          <option value="fixed">By a fixed share</option>
        </select>
      </Field>
      {method === 'fixed' ? (
        <Field label={`${names.a}'s share (%)`}>
          <input name="fixed_pct_a" inputMode="decimal" className={inputCls} value={fixed} onChange={(e) => setFixed(e.target.value)} />
        </Field>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <Field label={`${names.a}, take-home pay`}>
          <MoneyInput name="income_a" value={incomeA} onChange={(e) => setIncomeA(e.target.value)} />
        </Field>
        <Field label={`${names.b}, take-home pay`}>
          <MoneyInput name="income_b" value={incomeB} onChange={(e) => setIncomeB(e.target.value)} />
        </Field>
      </div>
      <p className="text-[12.5px] text-[#8a7163]">Both of you can see this.</p>
      <ShareBar {...names} shareA={share} />
      <Field label="Settle up monthly from" hint="The first month you'll square up household costs.">
        <input type="month" name="settle_from" className={inputCls} defaultValue={settleFrom} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={`${names.a} owns (%)`} hint="Share of the home">
          <input name="ownership_pct_a" inputMode="decimal" className={inputCls} defaultValue={ownershipA} />
        </Field>
        <Field label="Yearly increase (%)" hint="Used when a cost has none">
          <input name="default_annual_increase" inputMode="decimal" className={inputCls} defaultValue={defaultIncrease} />
        </Field>
      </div>
    </ActionForm>
  )
}
