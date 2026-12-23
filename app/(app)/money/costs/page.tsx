import Link from 'next/link'
import { ScreenHeader } from '@/components/shell/screen-header'
import { Banner, LinkRow, Page, PairTable, Panel, ShareBar } from '@/components/money/blocks'
import { formatZarRounded as zar } from '@/components/money/format'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { COST_CATEGORIES, forecast, monthlyAmount } from '@/lib/finance'
import { addMonths } from '@/lib/mortgage/ledger'
import {
  BOND_COST_ID,
  costsForMonth,
  defaultMonth,
  loadHouseholdFinance,
  monthLabel,
  planForMonth,
} from '@/lib/household-finance'
import { CostsClient, type CostGroup } from './costs-client'
import { SettleMonth } from './settle-month'

export default async function CostsPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const f = await loadHouseholdFinance(supabase, householdId, user.id)
  const wanted = (await searchParams).month
  const first = defaultMonth(f)
  const month = wanted && /^\d{4}-(0[1-9]|1[0-2])$/.test(wanted) ? `${wanted}-01` : first
  const thisMonth = addMonths(f.today, 0)

  const { data: settled } = await supabase
    .from('monthly_settlements')
    .select('month, amount, from_user_id')
    .eq('household_id', householdId)
    .eq('month', month)
    .maybeSingle()

  const plan = planForMonth(f, month)
  const all = costsForMonth(f, month)
  const byId = new Map(f.costs.map((c) => [c.id, c]))
  const names = { a: f.a.name, b: f.b.name }

  const order = [...COST_CATEGORIES, ...new Set(all.map((c) => c.category))]
  const groups: CostGroup[] = [...new Set(order)]
    .map((category) => {
      const items = all.filter((c) => c.category === category)
      return {
        category: category as string,
        total: items.reduce((s, c) => s + monthlyAmount(c.amount, c.frequency), 0),
        items: items.map((c) => ({
          cost: byId.get(c.id) ?? null,
          id: c.id,
          name: c.name,
          monthly: monthlyAmount(c.amount, c.frequency),
          split: c.split,
          customPctA: c.customPctA,
          paidFrom: c.paidFrom,
        })),
      }
    })
    .filter((g) => g.items.length)

  const from = plan.aOwesB >= 0 ? f.a : f.b
  const to = plan.aOwesB >= 0 ? f.b : f.a
  const joint = plan.intoJoint.a + plan.intoJoint.b
  const { incomeA, incomeB } = f.settings
  const yearRow = (label: string, years: number) => {
    const v = forecast(all, f.ruleA, f.defaultIncrease, years)
    return { label, a: zar(v.a), b: zar(v.b), total: zar(v.a + v.b) }
  }
  const shift = (n: number) => `/money/costs?month=${addMonths(month, n).slice(0, 7)}`
  const arrow = 'flex size-11 items-center justify-center rounded-full border border-cream-300 bg-cream-50 text-[18px] text-terracotta-900'

  return (
    <Page>
      <ScreenHeader title="Household costs" backHref="/money" backLabel="Back to Money" />

      {!f.configured ? (
        <Banner>
          Costs are split 50/50 until you{' '}
          <Link href="/money/split" className="font-semibold underline">
            choose how to share them
          </Link>
          .
        </Banner>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <Link href={shift(-1)} aria-label="Previous month" className={arrow}>
          ‹
        </Link>
        <p className="text-center font-serif text-[18px] font-semibold text-terracotta-900">{monthLabel(month)}</p>
        <Link href={shift(1)} aria-label="Next month" className={arrow}>
          ›
        </Link>
      </div>

      <section className="rounded-[22px] bg-sage-700 p-[18px] text-cream-50">
        <p className="text-[13px] text-sage-100">Total for the month</p>
        <p className="mt-1 font-serif text-[clamp(28px,9vw,38px)] leading-none font-semibold tabular-nums">
          {zar(plan.total)}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 text-[13px] text-sage-100">
          {(['a', 'b'] as const).map((k) => {
            const income = k === 'a' ? incomeA : incomeB
            return (
              <div key={k}>
                <p>{names[k]}&apos;s share</p>
                <p className="font-serif text-[20px] font-semibold text-cream-50 tabular-nums">{zar(plan.share[k])}</p>
                {income ? <p>{zar(income - plan.share[k])} left of pay</p> : null}
              </div>
            )
          })}
        </div>
      </section>

      <Panel title="Settling up">
        {Math.abs(plan.aOwesB) < 1 ? (
          <p className="text-[15px] text-terracotta-900">Nothing to pay each other this month.</p>
        ) : (
          <p className="font-serif text-[20px] font-semibold text-terracotta-900">
            {from.name} pays {to.name} {zar(Math.abs(plan.aOwesB))}
          </p>
        )}
        <SettleMonth
          month={month}
          settled={settled ? { amount: Number(settled.amount), from: settled.from_user_id === f.a.id ? f.a.name : f.b.name } : null}
          canSettle={month <= thisMonth && Math.abs(plan.aOwesB) >= 1 && Boolean(f.b.id)}
        />
        {joint > 0 ? (
          <p className="mt-2 text-[14px] text-[#6B5547]">
            Into the joint account: {names.a} {zar(plan.intoJoint.a)}, {names.b} {zar(plan.intoJoint.b)}.
          </p>
        ) : null}
        <details className="mt-3 text-[13.5px] text-[#6B5547]">
          <summary className="min-h-[32px] cursor-pointer font-semibold text-sage-600">How is this worked out?</summary>
          <div className="mt-1">
            <PairTable
              {...names}
              showTotal={false}
              rows={[
                { label: 'Your agreed share', a: zar(plan.share.a), b: zar(plan.share.b) },
                { label: 'Leaves your own account', a: zar(plan.paid.a), b: zar(plan.paid.b) },
                ...(joint > 0 ? [{ label: 'Goes to the joint account', a: zar(plan.intoJoint.a), b: zar(plan.intoJoint.b) }] : []),
              ]}
            />
          </div>
          <p className="mt-2">Whoever pays out less than their share makes up the difference.</p>
        </details>
      </Panel>

      <CostsClient groups={groups} names={names} ruleA={f.ruleA} bondId={BOND_COST_ID} defaultIncrease={f.defaultIncrease} />

      <Panel title="How it grows">
        <PairTable {...names} rows={[yearRow('Now', 0), yearRow('In 1 year', 1), yearRow('In 5 years', 5), yearRow('In 10 years', 10)]} />
        <p className="mt-2 text-[12.5px] text-[#8a7163]">
          Per month, with each cost rising by its own yearly increase. The bond is kept level.
        </p>
      </Panel>

      <LinkRow href="/money/split" label="How you split costs" note={f.settings.splitMethod === 'income_ratio' ? 'By income' : 'Fixed share'} />
      <div className="px-1 pt-1">
        <ShareBar {...names} shareA={f.ruleA} />
      </div>
    </Page>
  )
}
