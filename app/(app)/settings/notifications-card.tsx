'use client'

import { useCallback, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { PushToggle } from '@/components/shell/push-toggle'
import { useShell } from '@/components/shell/shell-context'
import { Switch } from '@/components/shell/switch'
import type { PushStatus } from '@/lib/push-client'
import { setNotificationPref, type PrefKey } from './notification-actions'

export interface Device {
  id: string
  label: string
  received: string | null
  sent: string | null
  problem: string | null
}

const TOPICS: { key: PrefKey; label: string; note: string }[] = [
  { key: 'salaah', label: 'Prayer times', note: 'At each prayer you chose on the Salaah page' },
  { key: 'mba', label: 'MBA', note: 'Lectures today, and work due in 7, 2 and 1 days' },
  { key: 'money', label: 'Money', note: 'Repayments, and settling up on the 1st' },
  { key: 'partner', label: 'From each other', note: 'Reminders and notes' },
]

export function NotificationsCard({
  prefs,
  devices,
  showMba,
}: {
  prefs: Record<PrefKey, boolean>
  devices: Device[]
  showMba: boolean
}) {
  const router = useRouter()
  const { showToast } = useShell()
  const [, start] = useTransition()
  const [on, setOn] = useState(prefs)
  const [status, setStatus] = useState<PushStatus | null>(null)
  const [test, setTest] = useState<{ busy: boolean; message: string | null; bad?: boolean }>({ busy: false, message: null })
  const onStatus = useCallback((s: PushStatus) => setStatus(s), [])

  function toggle(key: PrefKey, next: boolean) {
    setOn((p) => ({ ...p, [key]: next }))
    start(async () => {
      const r = await setNotificationPref(key, next).catch(() => ({ error: 'No connection. Try again.' }))
      if ('error' in r) {
        setOn((p) => ({ ...p, [key]: !next }))
        showToast(r.error)
      }
    })
  }

  async function sendTest() {
    setTest({ busy: true, message: null })
    try {
      const res = await fetch('/api/push/test', { method: 'POST' })
      const r = (await res.json()) as { attempted?: number; sent?: number; errors?: string[] }
      if (!res.ok) throw new Error()
      if (!r.attempted) setTest({ busy: false, bad: true, message: r.errors?.[0] ?? 'No devices are set up yet. Turn notifications on above first.' })
      else if (!r.sent) setTest({ busy: false, bad: true, message: `It couldn’t be sent: ${r.errors?.[0] ?? 'unknown problem'}` })
      else {
        setTest({ busy: false, message: `Sent to ${r.sent} device${r.sent === 1 ? '' : 's'}. It should pop up within a few seconds.` })
        setTimeout(() => router.refresh(), 5000)
      }
    } catch {
      setTest({ busy: false, bad: true, message: 'The test could not be sent. Check your connection.' })
    }
  }

  return (
    <section id="notifications" className="rounded-[20px] border border-cream-300 bg-cream-50 p-[18px]">
      <h2 className="mb-3 font-serif text-[18px] font-semibold text-terracotta-900">Notifications</h2>
      <PushToggle onChange={onStatus} />

      {status === 'on' ? (
        <>
          <button
            type="button"
            onClick={() => void sendTest()}
            disabled={test.busy}
            className="mt-4 min-h-[46px] w-full rounded-full border border-[#B9CDB9] bg-[#F1F5F1] text-[14.5px] font-semibold text-sage-700 disabled:opacity-60"
          >
            {test.busy ? 'Sending…' : 'Send me a test'}
          </button>
          {test.message ? (
            <p role="status" className={`mt-2 text-[13.5px] ${test.bad ? 'text-[#A63D2F]' : 'text-[#3B523C]'}`}>
              {test.message}
            </p>
          ) : null}
        </>
      ) : null}

      <ul className="mt-4 divide-y divide-[#F2EBDF] border-t border-[#F2EBDF]">
        {TOPICS.filter((t) => t.key !== 'mba' || showMba).map((t) => (
          <li key={t.key} className="flex items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-terracotta-900">{t.label}</p>
              <p className="text-[13px] text-[#6B5547]">{t.note}</p>
            </div>
            <Switch label={t.label} checked={on[t.key]} onChange={(next) => toggle(t.key, next)} />
          </li>
        ))}
      </ul>

      <details className="border-t border-[#F2EBDF] pt-3">
        <summary className="min-h-[36px] cursor-pointer text-[14.5px] font-semibold text-sage-600">
          Not getting them, or getting them late?
        </summary>
        <ol className="mt-1 list-decimal space-y-2 pl-5 text-[14px] text-[#4A372D]">
          <li>Tap “Send me a test”. If it pops up, this device is fine.</li>
          <li>
            <strong>Android:</strong> phones delay apps to save battery. Open Settings, Apps, then Chrome (and
            Home, if it&apos;s listed), Battery, and choose <strong>Unrestricted</strong>. On Samsung, also
            check it isn&apos;t under “Sleeping apps”.
          </li>
          <li>
            <strong>iPhone:</strong> open Home from the Home Screen icon, not Safari. Check Settings,
            Notifications, Home is allowed, and that a Focus or Do Not Disturb isn&apos;t hiding it.
          </li>
          <li>Open the app now and then. That repairs a connection your phone may have dropped.</li>
        </ol>
        {devices.length ? (
          <>
            <h3 className="mt-4 text-[13.5px] font-semibold text-terracotta-900">Your devices</h3>
            <ul className="mt-1 space-y-1 text-[13.5px] text-[#6B5547]">
              {devices.map((d) => (
                <li key={d.id}>
                  <strong className="text-terracotta-900">{d.label}</strong>:{' '}
                  {d.problem
                    ? `problem: ${d.problem}`
                    : d.received
                      ? `last arrived ${d.received}`
                      : d.sent
                        ? `last sent ${d.sent}, arrival not confirmed yet`
                        : 'nothing sent yet'}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </details>
    </section>
  )
}
