import { ScreenHeader } from '@/components/shell/screen-header'
import { Page } from '@/components/money/blocks'
import { budgetProgress, effectiveBudgets } from '@/components/money/budget'
import { categoryOptions } from '@/components/money/categories'
import type { BudgetRow } from '@/components/money/map'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { todayKey } from '@/lib/today'
import { BudgetClient } from './budget-client'

export default async function BudgetPage() {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()
  const month = todayKey().slice(0, 7)
  const [budgets, expenses] = await Promise.all([
    supabase
      .from('budgets')
      .select('id, household_id, month, category, limit_amount')
      .eq('household_id', householdId)
      .lte('month', `${month}-01`)
      .is('deleted_at', null)
      .returns<BudgetRow[]>(),
    supabase
      .from('expenses')
      .select('date, amount, category')
      .eq('household_id', householdId)
      .is('deleted_at', null)
      .gte('date', `${month}-01`),
  ])
  if (budgets.error || expenses.error) throw new Error((budgets.error ?? expenses.error)!.message)
  const spend = (expenses.data ?? [])
    .filter((e) => (e.date as string).startsWith(month))
    .map((e) => ({ category: e.category as string, amount: Number(e.amount) }))
  const limits = effectiveBudgets(budgets.data ?? [])
  const progress = budgetProgress(limits, spend)

  return (
    <Page>
      <ScreenHeader title="Budget" backHref="/money" backLabel="Back to Money" />
      <BudgetClient
        month={month}
        rows={progress}
        categories={categoryOptions(progress.map((p) => p.category))}
      />
    </Page>
  )
}
