import Link from 'next/link'

export const HOME_SECTIONS = [
  { href: '/home/chores', label: 'Chores & cleaning' },
  { href: '/home/maintenance', label: 'Maintenance' },
  { href: '/home/projects', label: 'Projects' },
  { href: '/home/lists', label: 'Shared lists' },
  { href: '/home/shopping', label: 'Shopping links' },
] as const

/**
 * Tab bar across the House sections (design spec §9.3). `active` is the href of
 * the current section so it can be highlighted.
 */
export function SectionNav({ active }: { active: string }) {
  return (
    <nav aria-label="House sections" className="flex flex-wrap gap-2 border-b border-sage-200 pb-3">
      {HOME_SECTIONS.map((s) => {
        const isActive = s.href === active
        return (
          <Link
            key={s.href}
            href={s.href}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium ${
              isActive ? 'bg-terracotta-400 text-cream-50' : 'text-sage-700 hover:bg-sage-50'
            }`}
          >
            {s.label}
          </Link>
        )
      })}
    </nav>
  )
}
