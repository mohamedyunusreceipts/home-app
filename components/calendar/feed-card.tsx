'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { rotateIcalTokenAction } from '@/app/(app)/calendar/actions'
import { ConfirmButton, useAction } from './action-ui'

export function FeedCard({
  initialToken,
  origin,
}: {
  initialToken: string | null
  origin: string
}) {
  const [token, setToken] = useState<string | null>(initialToken)
  const { pending, error, run } = useAction()
  const [copied, setCopied] = useState(false)

  const feedUrl = token ? `${origin.replace(/\/+$/, '')}/api/ical/${token}` : null

  /** Mint a new link and show it. */
  async function rotate() {
    const res = await rotateIcalTokenAction()
    if (!('error' in res)) {
      setToken(res.token)
      setCopied(false)
    }
    return res
  }

  async function copy() {
    if (!feedUrl) return
    try {
      await navigator.clipboard.writeText(feedUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard may be unavailable (insecure context) — fail quietly.
    }
  }

  return (
    <div className="space-y-3">
      {feedUrl ? (
        <div className="space-y-2">
          <label className="block text-sm font-medium text-sage-800">Your feed URL</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              readOnly
              value={feedUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full truncate rounded-md border border-sage-300 bg-sage-50 px-3 py-2 text-sm text-sage-700"
            />
            <Button type="button" variant="outline" size="sm" onClick={copy}>
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-sage-600">
          No feed link yet. Create one to subscribe from your calendar app.
        </p>
      )}

      {error && (
        <p className="text-sm text-terracotta-700" role="alert">
          {error}
        </p>
      )}

      {token ? (
        <>
          <ConfirmButton
            action={rotate}
            label="Replace link"
            confirmLabel="Tap again — the old link will stop working"
            doneMessage="New link ready"
          />
          <p className="text-xs text-sage-500">
            Only do this if the link has leaked. The old link stops working straight
            away, so every phone using it must subscribe again with the new one.
          </p>
        </>
      ) : (
        <Button type="button" onClick={() => run(rotate)} disabled={pending} size="lg">
          {pending ? 'Working…' : 'Create feed link'}
        </Button>
      )}
    </div>
  )
}
