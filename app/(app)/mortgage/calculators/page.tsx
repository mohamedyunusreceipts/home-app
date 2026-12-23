import { redirect } from 'next/navigation'
import { ScreenHeader } from '@/components/shell/screen-header'
import { Page } from '@/components/money/blocks'
import { Calculators } from '@/components/mortgage/calculators'
import { WhatIf } from '@/components/mortgage/what-if'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { addMonths } from '@/lib/mortgage/ledger'
import { loadHouseholdFinance } from '@/lib/household-finance'

export default async function MortgageCalculatorsPage() {
  const { user, householdId } = await requireHousehold()
  const f = await loadHouseholdFinance(await createClient(), householdId, user.id)
  if (!f.bond) redirect('/mortgage/setup')
  const { now, started } = f.bond.summary
  const from = started ? addMonths(now.month, 1) : f.bond.startDate

  return (
    <Page>
      <ScreenHeader title="What if?" backHref="/mortgage" backLabel="Back to Bond" />
      <WhatIf input={f.bond.input} from={from} today={f.today} />
      <details className="pt-2">
        <summary className="min-h-[44px] cursor-pointer px-1 py-2 text-[15px] font-semibold text-sage-600">
          Other calculators
        </summary>
        <div className="mt-2">
          <Calculators
            defaults={{
              principal: f.bond.principal,
              annualRate: now.rate,
              termMonths: f.bond.termMonths,
              instalment: Math.round((f.bond.ledger[now.index]?.instalment ?? now.instalment) * 100) / 100,
              currentBalance: Math.round(now.closing * 100) / 100,
            }}
          />
        </div>
      </details>
    </Page>
  )
}
