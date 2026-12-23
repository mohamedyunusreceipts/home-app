import { ScreenHeader } from '@/components/shell/screen-header'
import { LinkRow, Page, Panel } from '@/components/money/blocks'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { loadHouseholdFinance } from '@/lib/household-finance'
import { SetupForm } from './setup-form'

export default async function MortgageSetupPage() {
  const { user, householdId } = await requireHousehold()
  const f = await loadHouseholdFinance(await createClient(), householdId, user.id)
  const b = f.bond
  return (
    <Page>
      <ScreenHeader title={b ? 'Bond details' : 'Set up your bond'} backHref="/mortgage" backLabel="Back to Bond" />
      <Panel>
        <SetupForm
          names={{ a: f.a.name, b: f.b.name }}
          bond={
            b
              ? {
                  lender: b.lender,
                  accountRef: b.accountRef,
                  propertyName: b.propertyName,
                  purchasePrice: b.purchasePrice,
                  principal: b.principal,
                  startMonth: b.startDate.slice(0, 7),
                  years: b.termMonths / 12,
                  primeLinked: b.primeLinked,
                  prime: b.startPrime ?? b.startRate - b.primeDelta,
                  margin: b.primeDelta,
                  rate: b.startRate,
                  adminFee: b.adminFee,
                  paidFrom: b.paidFrom,
                  extraMode: b.extraMode,
                  accessRule: b.accessRule,
                  recurringExtraA: b.recurringExtraA,
                  recurringExtraB: b.recurringExtraB,
                }
              : null
          }
        />
      </Panel>
      <LinkRow href="/money/split" label="How you split costs" note={`${f.a.name} ${Math.round(f.ruleA * 100)}% · ${f.b.name} ${100 - Math.round(f.ruleA * 100)}%`} />
    </Page>
  )
}
