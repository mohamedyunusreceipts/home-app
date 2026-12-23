import { redirect } from 'next/navigation'
import { ScreenHeader } from '@/components/shell/screen-header'
import { Page, Tile } from '@/components/money/blocks'
import { formatRate } from '@/components/mortgage/format'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { dateLabel, loadHouseholdFinance } from '@/lib/household-finance'
import { RatesClient } from './rates-client'

export default async function RatesPage() {
  const { user, householdId } = await requireHousehold()
  const f = await loadHouseholdFinance(await createClient(), householdId, user.id)
  const bond = f.bond
  if (!bond) redirect('/mortgage/setup')

  return (
    <Page>
      <ScreenHeader title="Rate changes" backHref="/mortgage" backLabel="Back to Bond" />
      <div className="grid grid-cols-2 gap-2.5">
        <Tile label="Your rate now" value={formatRate(bond.summary.now.rate)} />
        <Tile
          label="Rate at the start"
          value={formatRate(bond.startRate)}
          note={bond.primeLinked && bond.startPrime != null ? `Prime was ${formatRate(bond.startPrime)}` : undefined}
        />
      </div>
      <RatesClient
        primeLinked={bond.primeLinked}
        margin={bond.primeDelta}
        today={f.today}
        items={bond.rateChanges.map((r) => ({
          ...r,
          dateText: dateLabel(r.effectiveOn),
          yours: formatRate(bond.primeLinked ? r.rate + bond.primeDelta : r.rate),
          rateText: formatRate(r.rate),
        }))}
      />
    </Page>
  )
}
