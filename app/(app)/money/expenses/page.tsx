import { ScreenHeader } from '@/components/shell/screen-header'
import { Page } from '@/components/money/blocks'
import { categoryOptions } from '@/components/money/categories'
import type { ExpenseRow } from '@/components/money/map'
import { resolveMembers } from '@/components/money/members'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { todayKey } from '@/lib/today'
import { ExpensesClient } from './expenses-client'

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const [expenses, splits, members] = await Promise.all([
    supabase
      .from('expenses')
      .select('id, household_id, date, amount, category, paid_by_user_id, split_type, description, receipt_drive_file_id, created_at')
      .eq('household_id', householdId)
      .is('deleted_at', null)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .returns<ExpenseRow[]>(),
    supabase.from('expense_splits').select('expense_id, user_id, share_amount').eq('household_id', householdId),
    resolveMembers(supabase, householdId),
  ])
  if (expenses.error || splits.error) throw new Error((expenses.error ?? splits.error)!.message)

  const shares = new Map<string, Record<string, number>>()
  for (const s of splits.data ?? []) {
    shares.set(s.expense_id, { ...shares.get(s.expense_id), [s.user_id]: Number(s.share_amount) })
  }
  const items = (expenses.data ?? []).map((e) => ({
    id: e.id,
    date: e.date,
    amount: Number(e.amount),
    category: e.category,
    paidBy: e.paid_by_user_id,
    splitType: e.split_type,
    description: e.description,
    receiptFileId: e.receipt_drive_file_id,
    shares: shares.get(e.id) ?? {},
  }))

  return (
    <Page>
      <ScreenHeader title="Shared expenses" backHref="/money" backLabel="Back to Money" />
      <ExpensesClient
        items={items}
        members={members}
        currentUserId={user.id}
        categories={categoryOptions(items.map((e) => e.category))}
        today={todayKey()}
        startOpen={(await searchParams).new === '1'}
      />
    </Page>
  )
}
