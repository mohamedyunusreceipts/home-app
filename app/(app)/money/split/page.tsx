import { ScreenHeader } from '@/components/shell/screen-header'
import { Page, Panel } from '@/components/money/blocks'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { loadHouseholdFinance } from '@/lib/household-finance'
import { SplitForm } from './split-form'

export default async function SplitPage() {
  const { user, householdId } = await requireHousehold()
  const f = await loadHouseholdFinance(await createClient(), householdId, user.id)
  return (
    <Page>
      <ScreenHeader title="How you split costs" backHref="/money/costs" backLabel="Back to Household costs" />
      <Panel>
        <SplitForm
          names={{ a: f.a.name, b: f.b.name }}
          settings={f.settings}
          ownershipA={f.ownershipA * 100}
          defaultIncrease={f.defaultIncrease}
          settleFrom={f.settleFrom?.slice(0, 7) ?? ''}
        />
      </Panel>
    </Page>
  )
}
