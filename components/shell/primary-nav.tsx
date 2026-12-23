'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { NavIcon } from './nav-icon'
import { isActive, NAV_ITEMS } from './nav-items'
import { useShell } from './shell-context'

/** Desktop sidebar (≥768px): every destination, grouped, plus quick add. */
export function PrimaryNav() {
  const pathname = usePathname()
  const { openQuickAdd } = useShell()
  const groups = [...new Set(NAV_ITEMS.map((i) => i.group))]

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col overflow-y-auto border-r border-cream-300 bg-cream-100 px-3 pt-6 pb-6 md:flex"
    >
      <button
        type="button"
        onClick={openQuickAdd}
        className="mb-3 min-h-[42px] shrink-0 rounded-full bg-terracotta-400 text-sm font-semibold text-cream-50 hover:bg-terracotta-500"
      >
        + Quick add
      </button>
      {groups.map((group) => (
        <div key={group} className="mt-2 border-t border-cream-300 pt-2 first-of-type:border-t-0">
          {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
            const active = isActive(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-terracotta-100 text-terracotta-700'
                    : 'text-sage-700 hover:bg-cream-200 hover:text-sage-800',
                )}
              >
                <NavIcon d={item.icon} />
                {item.label}
              </Link>
            )
          })}
        </div>
      ))}
    </nav>
  )
}
