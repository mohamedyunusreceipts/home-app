'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { buildListFromWeekAction } from '@/app/(app)/food/actions'

/** Adds what the week's saved recipes need, less the pantry, to the list. */
export function BuildListButton({ weekStart }: { weekStart: string }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [message, setMessage] = useState<string | null>(null)

  function build() {
    setMessage(null)
    start(async () => {
      const result = await buildListFromWeekAction(weekStart).catch(() => ({
        error: 'That didn’t work. Check your connection.',
      }))
      if ('error' in result) {
        setMessage(result.error)
        return
      }
      setMessage(
        result.added === 0
          ? 'Nothing to add: it’s all on the list or in the pantry.'
          : `Added ${result.added} ${result.added === 1 ? 'item' : 'items'}.`,
      )
      router.refresh()
    })
  }

  return (
    <div>
      <button
        type="button"
        onClick={build}
        disabled={pending}
        className="min-h-[44px] text-left text-[14px] font-semibold text-terracotta-600 disabled:opacity-60"
      >
        {pending ? 'Adding…' : '+ Ingredients for this week’s recipes'}
      </button>
      {message ? (
        <p role="status" className="text-[13px] text-[#8a7163]">
          {message}
        </p>
      ) : null}
    </div>
  )
}
