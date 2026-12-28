'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

const AWAY_MS = 60_000

/**
 * Screens are kept for a short while so moving between them is instant. When
 * the app comes back after a minute or more away, fetch fresh copies.
 */
export function ResumeRefresh() {
  const router = useRouter()
  useEffect(() => {
    let hiddenAt = 0
    const onChange = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) router.refresh()
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [router])
  return null
}
