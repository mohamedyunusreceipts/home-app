'use client'

import { useCallback, useEffect, useState } from 'react'
import { syncPush, turnPushOff, turnPushOn, type PushStatus } from '@/lib/push-client'
import { useShell } from './shell-context'
import { Switch } from './switch'

const HELP: Record<Exclude<PushStatus, 'on'>, string> = {
  off: 'Off on this phone or computer.',
  blocked:
    'Blocked. Open your phone or browser settings, find Home (or this website), and allow notifications. Then come back here.',
  'needs-install':
    'On iPhone and iPad this only works from the Home Screen. In Safari tap Share, then “Add to Home Screen”, and open Home from there.',
  unsupported: 'This browser can’t receive notifications. Try Chrome, Edge or Safari.',
}

/** Turn notifications on or off for this device, with a reason when it can't. */
export function PushToggle({
  label = 'Notifications on this device',
  onChange,
}: {
  label?: string
  onChange?: (status: PushStatus) => void
}) {
  const [status, setStatus] = useState<PushStatus | 'loading'>('loading')
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const { showToast } = useShell()

  const apply = useCallback(
    (next: PushStatus) => {
      setStatus(next)
      onChange?.(next)
    },
    [onChange],
  )

  useEffect(() => {
    let cancelled = false
    syncPush()
      .then((next) => !cancelled && apply(next))
      .catch((err: unknown) => {
        if (cancelled) return
        apply('off')
        setProblem(err instanceof Error ? err.message : 'Could not check notifications.')
      })
    return () => {
      cancelled = true
    }
  }, [apply])

  async function toggle() {
    setBusy(true)
    setProblem(null)
    try {
      const next = status === 'on' ? await turnPushOff() : await turnPushOn()
      apply(next)
      if (next === 'on') showToast('Notifications are on')
      if (next === 'off' && status === 'on') showToast('Notifications are off')
    } catch (err) {
      console.error('[push]', err)
      setProblem(err instanceof Error ? err.message : 'That didn’t work. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold text-terracotta-900">{label}</p>
        <p className={`text-[13px] ${problem || status === 'blocked' ? 'text-[#A63D2F]' : 'text-[#6B5547]'}`}>
          {problem ?? (status === 'loading' ? 'Checking…' : status === 'on' ? 'On' : HELP[status])}
        </p>
      </div>
      <Switch
        label={label}
        checked={status === 'on'}
        disabled={busy || (status !== 'on' && status !== 'off')}
        onChange={() => void toggle()}
      />
    </div>
  )
}
