import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { FoodTabs } from '@/components/food/tabs'
import type { PantryItemRow } from '@/components/food/types'
import { BudgetMealsPanel } from './budget-panel'

export default async function BudgetMealsPage() {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const { data: pantry } = await supabase
    .from('pantry_items')
    .select('name')
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .returns<Pick<PantryItemRow, 'name'>[]>()

  return (
    <main className="min-h-screen px-4 pt-2 pb-[120px]">
      <div className="mx-auto max-w-2xl space-y-5">
        <ScreenHeader title="Budget meals" backHref="/food" backLabel="Back to Food" />
        <p className="-mt-3 text-sage-600">Get affordable meal ideas for the week, using what you already have.</p>

        <FoodTabs active="/food/budget" />

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-terracotta-700">Plan on a budget</CardTitle>
          </CardHeader>
          <CardContent>
            <BudgetMealsPanel pantryNames={(pantry ?? []).map((p) => p.name)} />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
