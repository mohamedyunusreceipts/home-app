// Every destination in the app, once. The desktop sidebar lists them all; on a
// phone the bottom bar shows the everyday ones and "More" shows the rest.

export type NavItem = {
  href: string
  label: string
  // SVG path `d` attribute, drawn in a 24x24 viewBox with currentColor stroke.
  icon: string
  /** In the phone's bottom bar (so not repeated under More). */
  bar?: boolean
  group: 'Every day' | 'Together' | 'Faith' | 'Study' | 'Keep' | 'App'
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Today', group: 'Every day', bar: true, icon: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' },
  { href: '/money', label: 'Money', group: 'Every day', bar: true, icon: 'M3 7h18v11H3zM3 11h18M7 15h3' },
  { href: '/food', label: 'Food', group: 'Every day', bar: true, icon: 'M5 3v8a3 3 0 0 0 6 0V3M8 3v18M16 3c-1.5 0-3 1.5-3 5s1.5 5 3 5v8' },
  { href: '/home', label: 'House', group: 'Every day', icon: 'M3 11.5 12 4l9 7.5M5 10v10h14V10M9 20v-6h6v6' },
  { href: '/calendar', label: 'Calendar', group: 'Every day', icon: 'M4 5h16v16H4zM4 9h16M8 3v4M16 3v4' },
  { href: '/car', label: 'Car', group: 'Every day', icon: 'M5 11l1.6-4.4A2.4 2.4 0 0 1 8.9 5h6.2a2.4 2.4 0 0 1 2.3 1.6L19 11M4 11h16v6H4zM6 17v2M18 17v2M7.5 14h.01M16.5 14h.01' },
  { href: '/mortgage', label: 'Bond', group: 'Every day', icon: 'M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6' },
  { href: '/reminders', label: 'Reminders', group: 'Together', icon: 'M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h10' },
  { href: '/notes', label: 'Notes', group: 'Together', icon: 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z' },
  { href: '/travel', label: 'Travel', group: 'Together', icon: 'M2 16l9-3V5a1.5 1.5 0 0 1 3 0v6l7 2.5v2l-7-1.5v4l2 1.5v1l-4-1-4 1v-1l2-1.5v-4z' },
  { href: '/salaah', label: 'Salaah', group: 'Faith', icon: 'M20 14.5A7.5 7.5 0 1 1 9.5 4a6 6 0 1 0 10.5 10.5z' },
  { href: '/qibla', label: 'Qibla', group: 'Faith', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z' },
  { href: '/quran', label: "Qur'an", group: 'Faith', icon: 'M12 7c-2-1.3-4.5-1.3-7 0v11c2.5-1.3 5-1.3 7 0m0-11c2-1.3 4.5-1.3 7 0v11c-2.5-1.3-5-1.3-7 0m0-11v11' },
  { href: '/mba', label: 'MBA', group: 'Study', icon: 'M2 9l10-5 10 5-10 5zM6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5M22 9v6' },
  { href: '/wardrobe', label: 'Wardrobe', group: 'Keep', icon: 'M10 6a2 2 0 1 1 2.6 1.9c-.4.1-.6.4-.6.8V10l8.5 6a1.3 1.3 0 0 1-.8 2.4H4.3a1.3 1.3 0 0 1-.8-2.4L12 10' },
  { href: '/vault', label: 'Vault', group: 'Keep', icon: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3' },
  { href: '/notifications', label: 'Notifications', group: 'App', icon: 'M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 20a2 2 0 0 0 4 0' },
  { href: '/settings', label: 'Settings', group: 'App', icon: 'M4 7h10m4 0h2M4 17h2m4 0h10M16 5v4M8 15v4' },
]

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}
