import { ScreenHeader } from '@/components/shell/screen-header'
import { Page } from '@/components/money/blocks'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { SavingsClient } from './savings-client'

export default async function SavingsPage() {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('savings_goals')
    .select('id, name, target, current, deadline')
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .order('created_at')
  if (error) throw new Error(error.message)
  return (
    <Page>
      <ScreenHeader title="Savings goals" backHref="/money" backLabel="Back to Money" />
      <SavingsClient
        goals={(data ?? []).map((g) => ({ id: g.id, name: g.name, target: Number(g.target), current: Number(g.current), deadline: g.deadline }))}
      />
    </Page>
  )
}
