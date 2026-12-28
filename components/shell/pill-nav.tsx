'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { NavIcon } from './nav-icon'
import { isActive, NAV_ITEMS } from './nav-items'
import { useShell } from './shell-context'

const item = 'flex h-[52px] w-[58px] flex-col items-center justify-center gap-0.5 rounded-[18px] text-[11px] font-semibold'
const colours = (active: boolean) => (active ? 'bg-[#F8E6DE] text-[#974F38]' : 'text-[#6B5547]')

/**
 * Phone bottom bar: Today, Money, "+", Food, More. "More" is here (rather than
 * only on Today) so every part of the app is two taps away from anywhere.
 */
export function PillNav() {
  const pathname = usePathname()
  const { openQuickAdd, openMore, sheet } = useShell()
  const bar = NAV_ITEMS.filter((i) => i.bar)
  const inBar = bar.some((i) => isActive(pathname, i.href))

  const link = (i: (typeof bar)[number]) => {
    const active = isActive(pathname, i.href)
    return (
      <Link key={i.href} href={i.href} prefetch aria-current={active ? 'page' : undefined} className={`${item} ${colours(active)}`}>
        <NavIcon d={i.icon} />
        {i.label}
      </Link>
    )
  }

  return (
    <nav
      aria-label="Primary"
      className="fixed left-1/2 z-40 flex max-w-[calc(100vw-16px)] -translate-x-1/2 items-center gap-0.5 rounded-[28px] border border-cream-300 bg-cream-50 p-[7px] shadow-[0_16px_36px_rgba(63,33,24,.24)] md:hidden"
      style={{ bottom: 'calc(18px + env(safe-area-inset-bottom))' }}
    >
      {bar.slice(0, 2).map(link)}
      <button
        type="button"
        onClick={openQuickAdd}
        aria-label="Quick add"
        className="mx-0.5 flex size-[52px] shrink-0 items-center justify-center rounded-full bg-terracotta-400 text-cream-50 shadow-[0_8px_18px_rgba(151,79,56,.4)]"
      >
        <NavIcon d="M12 5v14M5 12h14" size={26} />
      </button>
      {bar.slice(2).map(link)}
      <button type="button" onClick={openMore} aria-haspopup="dialog" className={`${item} ${colours(!inBar || sheet === 'more')}`}>
        <NavIcon d="M4 6h6v5H4zM14 6h6v5h-6zM4 14h6v5H4zM14 14h6v5h-6z" />
        More
      </button>
    </nav>
  )
}
