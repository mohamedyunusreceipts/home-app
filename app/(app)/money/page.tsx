import { ScreenHeader } from '@/components/shell/screen-header'
import Link from 'next/link'
import { Banner, LinkRow, Page, Panel, Tile } from '@/components/money/blocks'
import { computeOutstanding } from '@/components/money/settlement'
import { budgetProgress, effectiveBudgets } from '@/components/money/budget'
import { formatZarRounded as zar } from '@/components/money/format'
import type { BudgetRow } from '@/components/money/map'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { nextDebitDate } from '@/lib/finance'
import { addMonths } from '@/lib/mortgage/ledger'
import { dateLabel, defaultMonth, loadHouseholdFinance, monthLabel, planForMonth } from '@/lib/household-finance'

export default async function MoneyPage() {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const f = await loadHouseholdFinance(supabase, householdId, user.id)
  const thisMonth = addMonths(f.today, 0)

  const [expenses, splits, settlements, budgets, bills, subs] = await Promise.all([
    supabase.from('expenses').select('id, date, amount, category, paid_by_user_id').eq('household_id', householdId).is('deleted_at', null),
    supabase.from('expense_splits').select('expense_id, user_id, share_amount').eq('household_id', householdId),
    supabase.from('settlements').select('from_user_id, to_user_id, amount').eq('household_id', householdId),
    supabase
      .from('budgets')
      .select('id, household_id, month, category, limit_amount')
      .eq('household_id', householdId)
      .lte('month', thisMonth)
      .is('deleted_at', null)
      .returns<BudgetRow[]>(),
    supabase.from('bills').select('id', { count: 'exact', head: true }).eq('household_id', householdId).is('deleted_at', null),
    supabase.from('subscriptions').select('id', { count: 'exact', head: true }).eq('household_id', householdId).is('deleted_at', null),
  ])
  const failed = [expenses, splits, settlements, budgets].find((r) => r.error)
  if (failed?.error) throw new Error(failed.error.message)

  const month = defaultMonth(f)
  const plan = planForMonth(f, month)
  const hasCosts = plan.total > 0
  const from = plan.aOwesB >= 0 ? f.a : f.b
  const to = plan.aOwesB >= 0 ? f.b : f.a

  const memberIds = [f.a.id, f.b.id].filter((id): id is string => id != null)
  const live = new Set((expenses.data ?? []).map((e) => e.id))
  const once = computeOutstanding(
    (expenses.data ?? []).map((e) => ({ id: e.id, paidByUserId: e.paid_by_user_id, amount: Number(e.amount) })),
    (splits.data ?? [])
      .filter((s) => live.has(s.expense_id))
      .map((s) => ({ expenseId: s.expense_id, userId: s.user_id, shareAmount: Number(s.share_amount) })),
    (settlements.data ?? []).map((s) => ({ fromUserId: s.from_user_id, toUserId: s.to_user_id, amount: Number(s.amount) })),
    memberIds,
  )
  const nameOf = (id: string | null) => (id === user.id ? 'You' : id === f.a.id ? f.a.name : f.b.name)
  const square = once.outstanding <= 0 || !once.owerId
  const owes = square ? 'All square' : `${nameOf(once.owerId)} ${once.owerId === user.id ? 'owe' : 'owes'} ${once.owedId === user.id ? 'you' : nameOf(once.owedId)}`

  const spend = (expenses.data ?? [])
    .filter((e) => (e.date as string).slice(0, 7) === thisMonth.slice(0, 7))
    .map((e) => ({ category: e.category as string, amount: Number(e.amount) }))
  const spent = spend.reduce((s, e) => s + e.amount, 0)
  const close = budgetProgress(effectiveBudgets(budgets.data ?? []), spend).filter((b) => b.limit > 0 && b.ratio >= 0.75)

  // What goes off soon: dated household costs once settling up has begun.
  const week = new Date(Date.parse(f.today) + 7 * 86_400_000).toISOString().slice(0, 10)
  const coming =
    month === thisMonth
      ? f.costs
          .filter((c) => c.debitDay && c.frequency === 'monthly')
          .map((c) => ({ ...c, on: nextDebitDate(c.debitDay!, f.today) }))
          .filter((c) => c.on <= week)
          .sort((x, y) => x.on.localeCompare(y.on))
      : []
  const legacyBills = (bills.count ?? 0) + (subs.count ?? 0)

  return (
    <Page>
      <ScreenHeader title="Money" />

      <Link href="/money/costs" className="block rounded-[22px] bg-sage-700 p-[18px] text-cream-50">
        <span className="block text-[13px] text-sage-100">
          Household costs, {month === thisMonth ? 'this month' : monthLabel(month)}
        </span>
        <span className="mt-1 block font-serif text-[clamp(30px,10vw,40px)] leading-none font-semibold tabular-nums">
          {hasCosts ? zar(plan.total) : 'Not set up yet'}
        </span>
        {hasCosts ? (
          <>
            <span className="mt-3 block text-[14.5px]">
              {f.a.name} {zar(plan.share.a)} · {f.b.name} {zar(plan.share.b)}
            </span>
            {Math.abs(plan.aOwesB) >= 1 ? (
              <span className="mt-3 block rounded-[14px] bg-cream-50/15 px-3.5 py-2.5 text-[15px] font-semibold">
                {from.name} pays {to.name} {zar(Math.abs(plan.aOwesB))}
              </span>
            ) : null}
          </>
        ) : (
          <span className="mt-2 block text-[14px]">List what you pay for each month and see who owes what.</span>
        )}
      </Link>

      <div className="grid grid-cols-2 gap-2.5">
        <Link href="/money/who-owes-who">
          <Tile label="Once-off expenses" value={square ? 'All square ✓' : zar(once.outstanding)} note={square ? 'Nothing to pay back' : owes} />
        </Link>
        <Link href="/money/expenses">
          <Tile label="Logged this month" value={zar(spent)} note={`${spend.length} expense${spend.length === 1 ? '' : 's'}`} />
        </Link>
      </div>

      <Link
        href="/money/expenses?new=1"
        className="flex min-h-[48px] items-center justify-center rounded-full bg-terracotta-400 text-[15px] font-semibold text-cream-50 hover:bg-terracotta-500"
      >
        + Add an expense
      </Link>

      {close.map((b) => (
        <Banner key={b.category}>
          <strong>{b.category}</strong>: {zar(b.spent)} of your {zar(b.limit)} budget {b.over ? 'is over' : 'is used'}.
        </Banner>
      ))}

      {coming.length ? (
        <Panel title="Going off this week" aside={zar(coming.reduce((s, c) => s + c.amount, 0))}>
          <ul className="divide-y divide-[#F2EBDF] text-[14.5px]">
            {coming.map((c) => (
              <li key={c.id} className="flex justify-between gap-3 py-2">
                <span className="text-terracotta-900">
                  {c.name} <span className="text-[13px] text-[#8a7163]">{dateLabel(c.on)}</span>
                </span>
                <span className="font-semibold tabular-nums">{zar(c.amount)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <nav aria-label="Money" className="space-y-2">
        <LinkRow href="/money/costs" label="Household costs" note="Who pays what each month" />
        <LinkRow
          href="/mortgage"
          label="Bond"
          note={f.bond ? `${zar(f.bond.summary.now.closing)} ${f.bond.summary.started ? 'owed' : `after ${monthLabel(f.bond.startDate)}`}` : 'Set up your home loan'}
        />
        <LinkRow href="/money/expenses" label="Shared expenses" note="Once-off things one of you paid for" />
        <LinkRow href="/money/who-owes-who" label="Who owes who" note="Pay each other back for shared expenses" />
        <LinkRow href="/money/budget" label="Budget" note="Set a limit per category" />
        <LinkRow href="/money/savings" label="Savings goals" />
        {legacyBills ? <LinkRow href="/money/bills" label="Bills & subscriptions" note={`${legacyBills}`} /> : null}
      </nav>
    </Page>
  )
}
