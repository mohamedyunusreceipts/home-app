'use client'

import Link from 'next/link'
import { NavIcon } from './nav-icon'
import { NAV_ITEMS } from './nav-items'
import { Sheet } from './sheet'
import { useShell } from './shell-context'

/** Everything that isn't in the bottom bar, grouped. */
export function MoreSheet() {
  const { closeSheet } = useShell()
  const items = NAV_ITEMS.filter((i) => !i.bar)
  const groups = [...new Set(items.map((i) => i.group))]

  return (
    <Sheet title="More" onClose={closeSheet}>
      <div className="space-y-4">
        {groups.map((group) => (
          <section key={group}>
            <h2 className="mb-1.5 text-[13px] font-semibold text-[#8a7163]">{group}</h2>
            <div className="grid grid-cols-3 gap-2">
              {items
                .filter((i) => i.group === group)
                .map((i) => (
                  <Link
                    key={i.href}
                    href={i.href}
                    prefetch
                    onClick={closeSheet}
                    className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-cream-300 bg-cream-50 px-1 text-center text-[13px] font-semibold text-terracotta-900"
                  >
                    <span className="text-[#5F8160]">
                      <NavIcon d={i.icon} size={24} />
                    </span>
                    {i.label}
                  </Link>
                ))}
            </div>
          </section>
        ))}
      </div>
    </Sheet>
  )
}
