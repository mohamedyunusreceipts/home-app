import { Panel } from '@/components/money/blocks'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { ShoppingList, type ShoppingItem } from '@/components/food/shopping-list'

/** The same shopping list as on /food, on its own (quick-add links here). */
export default async function GroceryPage() {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const { data: items, error } = await supabase
    .from('grocery_items')
    .select('id, name, qty, unit, checked')
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .order('created_at', { ascending: true })
    .returns<ShoppingItem[]>()

  return (
    <main className="mx-auto max-w-xl px-4 pt-2 pb-[120px]">
      <ScreenHeader title="Shopping list" backHref="/food" backLabel="Back to Food" />
      <Panel>
        {error ? (
          <p role="alert" className="mb-2 text-[14px] text-[#A63D2F]">
            Couldn&apos;t load the list. Reopen the page to try again.
          </p>
        ) : null}
        <ShoppingList items={items ?? []} />
      </Panel>
    </main>
  )
}
