'use client'

import { useEffect } from 'react'
import { syncPush } from '@/lib/push-client'

/** Quietly repairs this device's push subscription whenever the app is opened. */
export function PushSync() {
  useEffect(() => {
    syncPush().catch((err) => console.warn('[push] sync failed:', err))
  }, [])
  return null
}
