import Link from 'next/link'
import { ScreenHeader } from '@/components/shell/screen-header'
import { Panel } from '@/components/money/blocks'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { todayKey } from '@/lib/today'
import {
  addDays,
  isDate,
  mondayOf,
  weekDates,
  type MealPlanRow,
} from '@/components/food/types'
import { formatDayMonth } from '@/components/food/format'
import { BuildListButton } from '@/components/food/build-list-button'
import { ShoppingList, type ShoppingItem } from '@/components/food/shopping-list'
import { FoodTabs } from '@/components/food/tabs'
import { WeekMenu, type RecipeOption } from '@/components/food/week-menu'

/** Food: the week's menu and the shopping list, both typed straight in. */
export default async function FoodPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string | string[] }>
}) {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const { week } = await searchParams
  const today = todayKey()
  const thisWeek = mondayOf(today)
  const weekStart = typeof week === 'string' && isDate(week) ? mondayOf(week) : thisWeek
  const dates = weekDates(weekStart)

  const [recipeResult, planResult, dishResult, groceryResult] = await Promise.all([
    supabase
      .from('recipes')
      .select('id, name')
      .eq('household_id', householdId)
      .is('deleted_at', null)
      .order('name', { ascending: true })
      .returns<RecipeOption[]>(),
    supabase
      .from('meal_plan')
      .select('date, slot, recipe_id, free_text, recipes ( name )')
      .eq('household_id', householdId)
      .in('date', dates)
      .is('deleted_at', null)
      .returns<
        (Pick<MealPlanRow, 'date' | 'slot' | 'recipe_id' | 'free_text'> & {
          recipes: { name: string } | null
        })[]
      >(),
    supabase
      .from('catalogue_items')
      .select('name')
      .eq('household_id', householdId)
      .eq('kind', 'food')
      .order('name', { ascending: true })
      .returns<{ name: string }[]>(),
    supabase
      .from('grocery_items')
      .select('id, name, qty, unit, checked')
      .eq('household_id', householdId)
      .is('deleted_at', null)
      .order('created_at', { ascending: true })
      .returns<ShoppingItem[]>(),
  ])

  const meals: Record<string, string | undefined> = {}
  for (const row of planResult.data ?? []) {
    meals[`${row.date}|${row.slot}`] = row.recipes?.name ?? row.free_text ?? undefined
  }
  const hasRecipe = (planResult.data ?? []).some((row) => row.recipe_id)

  const title =
    weekStart === thisWeek
      ? 'This week'
      : weekStart === addDays(thisWeek, 7)
        ? 'Next week'
        : weekStart === addDays(thisWeek, -7)
          ? 'Last week'
          : 'Week of'

  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 pt-2 pb-[120px]">
      <ScreenHeader title="Food" />

      <Panel title="Menu">
        <div className="-mt-1 mb-3 flex items-center justify-between">
          <WeekLink href={`/food?week=${addDays(weekStart, -7)}`} label="Previous week" back />
          <div className="text-center">
            <p className="text-[14px] font-semibold text-terracotta-900">
              {title} · {formatDayMonth(weekStart)} – {formatDayMonth(addDays(weekStart, 6))}
            </p>
            {weekStart === thisWeek ? null : (
              <Link
                href="/food"
                className="inline-flex min-h-[44px] items-center text-[13px] font-semibold text-terracotta-600"
              >
                Back to this week
              </Link>
            )}
          </div>
          <WeekLink href={`/food?week=${addDays(weekStart, 7)}`} label="Next week" />
        </div>
        {planResult.error ? (
          // Blank boxes here would look like an empty week and invite overwriting it.
          <p role="alert" className="text-[14px] text-[#A63D2F]">
            Couldn&apos;t load the menu. Reopen the page to try again.
          </p>
        ) : (
          <WeekMenu
            key={weekStart}
            dates={dates}
            today={today}
            meals={meals}
            recipes={recipeResult.data ?? []}
            dishes={(dishResult.data ?? []).map((d) => d.name)}
          />
        )}
      </Panel>

      <Panel title="Shopping list">
        {groceryResult.error ? (
          <p role="alert" className="mb-2 text-[14px] text-[#A63D2F]">
            Couldn&apos;t load the list. Reopen the page to try again.
          </p>
        ) : null}
        <ShoppingList items={groceryResult.data ?? []} />
        {hasRecipe ? <BuildListButton key={weekStart} weekStart={weekStart} /> : null}
      </Panel>

      <FoodTabs active="/food" />
    </main>
  )
}

function WeekLink({ href, label, back = false }: { href: string; label: string; back?: boolean }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-label={label}
      className="flex size-11 shrink-0 items-center justify-center rounded-full text-[#8a7163] hover:bg-cream-200"
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={back ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} />
      </svg>
    </Link>
  )
}
