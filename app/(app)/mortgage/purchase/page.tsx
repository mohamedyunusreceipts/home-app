import { ScreenHeader } from '@/components/shell/screen-header'
import { Page, PairTable, Panel } from '@/components/money/blocks'
import { formatZarRounded as zar } from '@/components/money/format'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { dateLabel, loadHouseholdFinance, purchaseTotals } from '@/lib/household-finance'
import { PurchaseClient } from './purchase-client'

export default async function PurchasePage() {
  const { user, householdId } = await requireHousehold()
  const f = await loadHouseholdFinance(await createClient(), householdId, user.id)
  const net = purchaseTotals(f)
  const sum = (kind: 'cost' | 'credit') => {
    const only = purchaseTotals({ ...f, purchases: f.purchases.filter((p) => p.kind === kind) })
    return { a: zar(only.a), b: zar(only.b), total: zar(only.a + only.b) }
  }
  return (
    <Page>
      <ScreenHeader title="Buying costs" backHref="/mortgage" backLabel="Back to Bond" />
      <Panel title="Who paid what">
        <PairTable
          a={f.a.name}
          b={f.b.name}
          rows={[
            { label: 'Costs', ...sum('cost') },
            { label: 'Money back', ...sum('credit') },
            { label: 'Net', a: zar(net.a), b: zar(net.b), total: zar(net.a + net.b), strong: true },
          ]}
        />
      </Panel>
      <PurchaseClient
        names={{ a: f.a.name, b: f.b.name }}
        ownershipA={f.ownershipA * 100}
        items={f.purchases.map((p) => ({ ...p, dateText: p.date ? dateLabel(p.date) : 'No date yet' }))}
      />
    </Page>
  )
}
