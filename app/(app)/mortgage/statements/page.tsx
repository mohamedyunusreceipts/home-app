import { redirect } from 'next/navigation'
import { ScreenHeader } from '@/components/shell/screen-header'
import { Page } from '@/components/money/blocks'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { addMonths } from '@/lib/mortgage/ledger'
import { bondMonth, loadHouseholdFinance, monthLabel } from '@/lib/household-finance'
import { StatementsClient } from './statements-client'

export default async function MortgageStatementsPage() {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const f = await loadHouseholdFinance(supabase, householdId, user.id)
  if (!f.bond) redirect('/mortgage/setup')
  const { data } = await supabase
    .from('mortgage_statements')
    .select('id, statement_month, closing_balance')
    .eq('household_id', householdId)
    .order('statement_month', { ascending: false })

  const items = (data ?? []).map((s) => {
    const row = bondMonth(f.bond, s.statement_month as string)
    return {
      id: s.id as string,
      month: (s.statement_month as string).slice(0, 7),
      monthText: monthLabel(s.statement_month as string),
      balance: Number(s.closing_balance),
      expected: row?.closing ?? null,
    }
  })
  const lastMonth = addMonths(f.today, -1).slice(0, 7)
  const start = f.bond.startDate.slice(0, 7)

  return (
    <Page>
      <ScreenHeader title="Bank check" backHref="/mortgage" backLabel="Back to Bond" />
      <p className="px-1 text-[14px] text-[#6B5547]">
        Type in the closing balance from your bank statement and we&apos;ll compare it with ours. The bank
        works out interest daily, so a small difference is normal.
      </p>
      <StatementsClient items={items} defaultMonth={lastMonth < start ? start : lastMonth} minMonth={start} />
    </Page>
  )
}
