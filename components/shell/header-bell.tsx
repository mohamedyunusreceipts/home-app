'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { fetchNotificationsAction } from '@/app/(app)/notifications/actions'
import { NavIcon } from './nav-icon'

/** Link to the inbox with an unread count, refreshed when the app comes back into view. */
export function HeaderBell() {
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    let cancelled = false
    const load = () => {
      if (document.visibilityState !== 'visible') return
      fetchNotificationsAction(1)
        .then((r) => !cancelled && setUnread(r.unread))
        .catch(() => {})
    }
    load()
    document.addEventListener('visibilitychange', load)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', load)
    }
  }, [])

  return (
    <Link
      href="/notifications"
      aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      className="relative flex size-11 items-center justify-center rounded-full text-[#6B5547] hover:bg-cream-200"
    >
      <NavIcon d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 20a2 2 0 0 0 4 0" />
      {unread > 0 ? (
        <span aria-hidden="true" className="absolute top-1 right-1 min-w-[18px] rounded-full bg-[#B4483A] px-1 text-center text-[11px] leading-[18px] font-bold text-white">
          {unread > 99 ? '99+' : unread}
        </span>
      ) : null}
    </Link>
  )
}
