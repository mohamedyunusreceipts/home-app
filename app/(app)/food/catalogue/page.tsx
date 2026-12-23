import { Card, CardContent } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { FoodTabs } from '@/components/food/tabs'
import { CatalogueSection, type CatalogueItem } from './catalogue-client'

type CatalogueRow = { id: string; kind: 'food' | 'dessert'; name: string }

export default async function CataloguePage() {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const { data: rows } = await supabase
    .from('catalogue_items')
    .select('id, kind, name')
    .eq('household_id', householdId)
    .order('name', { ascending: true })
    .returns<CatalogueRow[]>()

  const meals: CatalogueItem[] = []
  const desserts: CatalogueItem[] = []
  for (const row of rows ?? []) {
    if (row.kind === 'food') meals.push({ id: row.id, name: row.name })
    else desserts.push({ id: row.id, name: row.name })
  }

  return (
    <main className="min-h-screen px-4 pt-2 pb-[120px]">
      <div className="mx-auto max-w-4xl space-y-5">
        <ScreenHeader title="Catalogue" backHref="/food" backLabel="Back to Food" />
        <p className="-mt-3 text-sage-600">The dishes and treats you love. They show up as suggestions when you type the menu.</p>

        <FoodTabs active="/food/catalogue" />

        <Card>
          <CardContent className="grid gap-8 py-6 md:grid-cols-2">
            <CatalogueSection
              kind="food"
              title="Meals"
              placeholder="Add a meal"
              items={meals}
            />
            <CatalogueSection
              kind="dessert"
              title="Desserts"
              placeholder="Add a dessert"
              items={desserts}
            />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
