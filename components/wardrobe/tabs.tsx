import Link from 'next/link'

/**
 * Wardrobe chip tab row (Focus Timeline redesign, README §7).
 *
 * One chip per wardrobe sub-route; the row scrolls sideways on a phone. Active chip = sage #7A9B7A / white; inactive chips =
 * #F1F5F1 / #5F8160. The caller passes the active href so the right chip lights.
 */
const TABS: { href: string; label: string }[] = [
  { href: '/wardrobe', label: 'Items' },
  { href: '/wardrobe/generator', label: 'Outfits' },
  { href: '/wardrobe/occasions', label: 'Saved' },
  { href: '/wardrobe/laundry', label: 'Laundry' },
  { href: '/wardrobe/packing', label: 'Packing' },
  { href: '/wardrobe/partner', label: 'Partner' },
  { href: '/wardrobe/preferences', label: 'Sizes' },
]

export function WardrobeTabs({ active }: { active: string }) {
  return (
    <nav
      className="-mx-[22px] flex gap-2 overflow-x-auto px-[22px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label="Wardrobe sections"
    >
      {TABS.map((tab) => {
        const isActive = tab.href === active
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? 'page' : undefined}
            className="shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors"
            style={
              isActive
                ? { background: '#7A9B7A', color: '#FFFFFF' }
                : { background: '#F1F5F1', color: '#5F8160' }
            }
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
