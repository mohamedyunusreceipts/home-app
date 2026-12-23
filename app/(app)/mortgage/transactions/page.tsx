import { redirect } from 'next/navigation'
import { ScreenHeader } from '@/components/shell/screen-header'
import { Page, Tile } from '@/components/money/blocks'
import { formatZarRounded as zar } from '@/components/money/format'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { dateLabel, loadHouseholdFinance } from '@/lib/household-finance'
import { TransactionsClient } from './transactions-client'

export default async function MortgageTransactionsPage() {
  const { user, householdId } = await requireHousehold()
  const f = await loadHouseholdFinance(await createClient(), householdId, user.id)
  if (!f.bond) redirect('/mortgage/setup')

  const net = { a: 0, b: 0 }
  for (const t of f.bond.transactions) {
    const signed = t.kind === 'withdrawal' ? -t.amount : t.amount
    const a = t.who === 'a' ? signed : t.who === 'b' ? 0 : signed * f.ownershipA
    net.a += a
    net.b += signed - a
  }

  return (
    <Page>
      <ScreenHeader title="Extra payments" backHref="/mortgage" backLabel="Back to Bond" />
      <div className="grid grid-cols-2 gap-2.5">
        <Tile label={`${f.a.name}, net extra`} value={zar(net.a)} />
        <Tile label={`${f.b.name}, net extra`} value={zar(net.b)} />
      </div>
      <TransactionsClient
        items={f.bond.transactions.map((t) => ({ ...t, dateText: dateLabel(t.date) }))}
        names={{ a: f.a.name, b: f.b.name }}
        me={f.me}
        today={f.today}
        access={f.bond.summary.started ? f.bond.access : { a: 0, b: 0 }}
      />
    </Page>
  )
}
