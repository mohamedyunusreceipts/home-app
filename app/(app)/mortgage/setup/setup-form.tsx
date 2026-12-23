'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ActionForm, Field, inputCls, MoneyInput } from '@/components/money/ui'
import type { AccessRule, ExtraMode } from '@/lib/mortgage/ledger'
import type { PaidFrom } from '@/lib/finance'
import { saveBond } from '../actions'

export interface BondDefaults {
  lender: string
  accountRef: string | null
  propertyName: string | null
  purchasePrice: number | null
  principal: number
  startMonth: string
  years: number
  primeLinked: boolean
  prime: number
  margin: number
  rate: number
  adminFee: number
  paidFrom: PaidFrom
  extraMode: ExtraMode
  accessRule: AccessRule
  recurringExtraA: number
  recurringExtraB: number
}

export function SetupForm({ bond, names }: { bond: BondDefaults | null; names: { a: string; b: string } }) {
  const router = useRouter()
  const [linked, setLinked] = useState(bond?.primeLinked ?? true)

  return (
    <ActionForm action={saveBond} saved="Bond saved" onDone={() => router.push('/mortgage')}>
      <Field label="Bank">
        <input name="lender" required maxLength={80} className={inputCls} defaultValue={bond?.lender ?? ''} placeholder="Standard Bank" />
      </Field>
      <Field label="Bond amount">
        <MoneyInput name="original_principal" required defaultValue={bond?.principal ?? ''} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="First instalment">
          <input type="month" name="start_month" required className={inputCls} defaultValue={bond?.startMonth ?? ''} />
        </Field>
        <Field label="Term (years)">
          <input name="term_years" required inputMode="decimal" className={inputCls} defaultValue={bond?.years ?? 20} />
        </Field>
      </div>

      <label className="flex min-h-[44px] items-center gap-3 text-[14.5px] text-terracotta-900">
        <input type="checkbox" name="rate_is_prime_linked" checked={linked} onChange={(e) => setLinked(e.target.checked)} className="size-5 accent-[#C77B5C]" />
        The rate moves with prime
      </label>
      {linked ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prime at the start (%)">
            <input name="prime" required inputMode="decimal" className={inputCls} defaultValue={bond?.prime ?? ''} placeholder="10.75" />
          </Field>
          <Field label="Above or below (%)" hint="−2 means prime less 2%">
            <input name="prime_delta" className={inputCls} defaultValue={bond?.margin ?? 0} />
          </Field>
        </div>
      ) : (
        <Field label="Interest rate (%)">
          <input name="annual_rate" required inputMode="decimal" className={inputCls} defaultValue={bond?.rate ?? ''} placeholder="10.50" />
        </Field>
      )}

      <Field label="Monthly bank fee">
        <MoneyInput name="admin_fee" defaultValue={bond?.adminFee ?? ''} placeholder="69" />
      </Field>
      <Field label="Which account pays the instalment?">
        <select name="paid_from" className={inputCls} defaultValue={bond?.paidFrom ?? 'joint'}>
          <option value="a">{names.a}&apos;s account</option>
          <option value="b">{names.b}&apos;s account</option>
          <option value="joint">Joint account</option>
        </select>
      </Field>
      <Field label="When you pay in extra" hint="Ask your bank which one they do. Many access bonds keep the instalment the same.">
        <select name="extra_mode" className={inputCls} defaultValue={bond?.extraMode ?? 'instalment_fixed'}>
          <option value="instalment_fixed">Instalment stays the same, paid off sooner</option>
          <option value="term_fixed">Instalment gets smaller, same end date</option>
        </select>
      </Field>
      <Field label="How much each of you can take out">
        <select name="access_rule" className={inputCls} defaultValue={bond?.accessRule ?? 'extras_less_interest'}>
          <option value="extras_less_interest">Your extras, less your share of interest</option>
          <option value="extras_only">Your extras, in full</option>
          <option value="bank_share">Share of what the bank allows</option>
        </select>
      </Field>

      <details open={Boolean(bond && (bond.recurringExtraA || bond.recurringExtraB))}>
        <summary className="min-h-[36px] cursor-pointer text-[14px] font-semibold text-sage-600">More (optional)</summary>
        <div className="mt-3 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label={`${names.a}, extra a month`}>
              <MoneyInput name="recurring_extra_a" defaultValue={bond?.recurringExtraA || ''} placeholder="0" />
            </Field>
            <Field label={`${names.b}, extra a month`}>
              <MoneyInput name="recurring_extra_b" defaultValue={bond?.recurringExtraB || ''} placeholder="0" />
            </Field>
          </div>
          <Field label="Home">
            <input name="property_name" maxLength={120} className={inputCls} defaultValue={bond?.propertyName ?? ''} placeholder="Name or address" />
          </Field>
          <Field label="Purchase price">
            <MoneyInput name="purchase_price" defaultValue={bond?.purchasePrice ?? ''} />
          </Field>
          <Field label="Bond account number">
            <input name="account_ref" maxLength={80} className={inputCls} defaultValue={bond?.accountRef ?? ''} />
          </Field>
        </div>
      </details>
    </ActionForm>
  )
}
