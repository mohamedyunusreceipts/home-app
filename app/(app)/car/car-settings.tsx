'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Panel } from '@/components/money/blocks'
import { Field, inputCls } from '@/components/money/ui'
import { Switch } from '@/components/shell/switch'
import { useShell } from '@/components/shell/shell-context'
import { createLink, deleteLink, setLocation, tryAgain } from './actions'

interface LinkVM {
  id: string
  label: string
  withLocation: boolean
  used: string
}

const OFFLINE = 'Something went wrong. Check your connection and try again.'

export function TryAgain({ carId }: { carId: string }) {
  const router = useRouter()
  const { showToast } = useShell()
  const [pending, start] = useTransition()
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await tryAgain(carId).catch(() => ({ error: OFFLINE }))
          showToast('error' in r ? r.error : 'It will try again within the hour')
          router.refresh()
        })
      }
      className="mt-2 block min-h-[44px] font-semibold underline disabled:opacity-60"
    >
      Try again
    </button>
  )
}

export function CarSettings({ carId, locationOn, links }: { carId: string; locationOn: boolean; links: LinkVM[] }) {
  const router = useRouter()
  const { showToast } = useShell()
  const [pending, start] = useTransition()
  const [label, setLabel] = useState('')
  const [share, setShare] = useState(false)
  const [key, setKey] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)

  const run = (fn: () => Promise<{ error: string } | { success: true }>, done: string) =>
    start(async () => {
      const r = await fn().catch(() => ({ error: OFFLINE }))
      showToast('error' in r ? r.error : done)
      setConfirming(null)
      router.refresh()
    })

  return (
    <>
      <Panel title="Location">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[14.5px] text-[#6B5547]">
            Save where the car was last seen. Only you can see it, and only the latest place is kept.
          </p>
          <Switch
            label="Save the car’s location"
            checked={locationOn}
            disabled={pending}
            onChange={(on) => run(() => setLocation(carId, on), on ? 'Location is on' : 'Location is off and deleted')}
          />
        </div>
      </Panel>

      <Panel title="Links for other devices">
        <p className="text-[14.5px] text-[#6B5547]">
          A link lets one device, like your glasses, see these readings. It can’t control the car.
        </p>
        <ul className="mt-2">
          {links.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 border-t border-[#F2EBDF] py-2">
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold break-words text-terracotta-900">{l.label}</span>
                <span className="block text-[13px] text-[#8a7163]">
                  {l.used}
                  {l.withLocation ? ', includes location' : ''}
                </span>
              </span>
              <button
                type="button"
                disabled={pending}
                onClick={() => (confirming === l.id ? run(() => deleteLink(l.id), 'Link switched off') : setConfirming(l.id))}
                className="min-h-[44px] shrink-0 px-2 text-[14px] font-semibold text-terracotta-600 disabled:opacity-60"
              >
                {confirming === l.id ? 'Tap again to switch off' : 'Switch off'}
              </button>
            </li>
          ))}
        </ul>

        {key ? (
          <div className="mt-3 rounded-[14px] border border-[#EFDDB0] bg-[#FBF3DF] p-3.5 text-[13.5px] text-[#6F4E0E]">
            <p className="font-semibold">Copy this key now. It won’t be shown again.</p>
            <p className="mt-1.5 font-mono text-[13px] break-all select-all">{key}</p>
            <div className="mt-2 flex gap-4">
              <button
                type="button"
                className="min-h-[44px] font-semibold underline"
                onClick={() =>
                  navigator.clipboard.writeText(key).then(
                    () => showToast('Key copied'),
                    () => showToast('Could not copy. Press and hold the key instead.'),
                  )
                }
              >
                Copy
              </button>
              <button type="button" className="min-h-[44px] font-semibold underline" onClick={() => setKey(null)}>
                I’ve saved it
              </button>
            </div>
          </div>
        ) : (
          <form
            className="mt-3 space-y-3 border-t border-[#F2EBDF] pt-3"
            onSubmit={(e) => {
              e.preventDefault()
              start(async () => {
                const r = await createLink(carId, label, share).catch(() => ({ error: OFFLINE }))
                if ('error' in r) return showToast(r.error)
                setKey(r.key)
                setLabel('')
                setShare(false)
                router.refresh()
              })
            }}
          >
            <Field label="Name for a new link">
              <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} placeholder="G2 glasses" className={inputCls} />
            </Field>
            <div className="flex items-center justify-between gap-4 text-[14.5px] text-[#6B5547]">
              <span>Include location</span>
              <Switch label="Include location in this link" checked={share} disabled={pending} onChange={setShare} />
            </div>
            <button
              type="submit"
              disabled={pending || !label.trim()}
              className="min-h-[46px] w-full rounded-full bg-terracotta-400 text-[15px] font-semibold text-cream-50 hover:bg-terracotta-500 disabled:opacity-60"
            >
              Make link
            </button>
          </form>
        )}
      </Panel>
    </>
  )
}
