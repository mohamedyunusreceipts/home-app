import Link from 'next/link'

/** The Food module's tabs (spec §9.2). */
export const FOOD_TABS: ReadonlyArray<{ href: string; label: string }> = [
  { href: '/food', label: 'Menu & list' },
  { href: '/food/recipes', label: 'Recipes' },
  { href: '/food/catalogue', label: 'Catalogue' },
  { href: '/food/pantry', label: 'Pantry' },
  { href: '/food/leftovers', label: 'Leftovers' },
  { href: '/food/budget', label: 'Budget meals' },
]

/** Tab strip; each page passes its own href, and `/food` leaves itself out. */
export function FoodTabs({ active }: { active: string }) {
  return (
    <nav className="flex flex-wrap gap-2" aria-label="Food sections">
      {FOOD_TABS.filter((tab) => active !== '/food' || tab.href !== '/food').map((tab) => {
        const isActive = tab.href === active
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium ${
              isActive
                ? 'bg-terracotta-400 text-cream-50'
                : 'border border-sage-300 text-sage-800 hover:bg-sage-50'
            }`}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
