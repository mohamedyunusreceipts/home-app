'use client'

import Link from 'next/link'
import { NavIcon } from './nav-icon'
import { Sheet } from './sheet'
import { useShell } from './shell-context'

// Each tile opens the place where you type it in.
const QUICK_ITEMS = [
  { label: 'Expense', href: '/money/expenses?new=1', icon: 'M3 7h18v11H3zM3 11h18M7 15h3' },
  { label: 'Reminder', href: '/reminders?new=1', icon: 'M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h10' },
  { label: 'Menu or shopping', href: '/food', icon: 'M5 3v8a3 3 0 0 0 6 0V3M8 3v18M16 3c-1.5 0-3 1.5-3 5s1.5 5 3 5v8' },
  { label: 'Event', href: '/calendar', icon: 'M4 5h16v16H4zM4 9h16M8 3v4M16 3v4' },
  { label: 'Note', href: '/notes?new=1', icon: 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z' },
  { label: 'Chore', href: '/home/chores', icon: 'M3 11.5 12 4l9 7.5M5 10v10h14V10M9 20v-6h6v6' },
]

export function QuickAddSheet() {
  const { closeSheet } = useShell()
  return (
    <Sheet title="What would you like to add?" onClose={closeSheet}>
      <div className="grid grid-cols-2 gap-2.5">
        {QUICK_ITEMS.map((i) => (
          <Link
            key={i.label}
            href={i.href}
            prefetch
            onClick={closeSheet}
            className="flex min-h-[64px] items-center gap-3 rounded-[18px] border border-cream-300 bg-cream-50 px-4 text-[15px] font-semibold text-terracotta-900"
          >
            <span className="text-terracotta-500">
              <NavIcon d={i.icon} />
            </span>
            {i.label}
          </Link>
        ))}
      </div>
    </Sheet>
  )
}
