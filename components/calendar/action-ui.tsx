'use client'

// Small client helpers for calling server actions, shared by the Calendar,
// Travel, Vault and Wardrobe screens.

import { useState, useTransition } from 'react'
import { unstable_rethrow } from 'next/navigation'
import { useShell } from '@/components/shell/shell-context'

type Failure = { error: string }

const OFFLINE = 'Something went wrong. Check your connection and try again.'

/**
 * Runs a server action with pending + error state. `onSuccess` runs in the same
 * transition, so `pending` stays true until any navigation or refresh it starts
 * has finished — a second tap can't submit twice.
 */
export function useAction() {
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function run<T extends object>(
    fn: () => Promise<Failure | T>,
    onSuccess?: (result: T) => void,
    onError?: (message: string) => void,
  ) {
    setError(null)
    start(async () => {
      let result: Failure | T
      try {
        result = await fn()
      } catch (e) {
        unstable_rethrow(e) // let redirect() through
        result = { error: OFFLINE }
      }
      if ('error' in result) {
        const message = String(result.error)
        setError(message)
        onError?.(message)
        return
      }
      const value = result as T
      if (onSuccess) start(() => onSuccess(value))
    })
  }

  return { pending, error, run }
}

/** Two-tap delete: the first tap arms it, the second runs it. Errors are toasted. */
export function ConfirmButton({
  action,
  onDone,
  label = 'Delete',
  confirmLabel = 'Tap again to delete',
  doneMessage = 'Deleted',
  ariaLabel,
  className = '',
}: {
  action: () => Promise<Failure | { success: true }>
  onDone?: () => void
  label?: string
  confirmLabel?: string
  doneMessage?: string
  ariaLabel?: string
  className?: string
}) {
  const { showToast } = useShell()
  const { pending, run } = useAction()
  const [armed, setArmed] = useState(false)

  function handleClick() {
    if (!armed) {
      setArmed(true)
      setTimeout(() => setArmed(false), 4000)
      return
    }
    setArmed(false)
    run(
      action,
      () => {
        showToast(doneMessage)
        onDone?.()
      },
      showToast,
    )
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={handleClick}
      aria-label={ariaLabel && !armed && !pending ? ariaLabel : undefined}
      className={`min-h-[44px] shrink-0 rounded-full border px-3 text-[13px] font-semibold text-[#A63D2F] disabled:opacity-60 ${
        armed ? 'border-[#E5B5AB] bg-[#FBE7E2]' : 'border-transparent'
      } ${className}`}
    >
      {pending ? 'Working…' : armed ? confirmLabel : label}
    </button>
  )
}

/** Build the FormData for an action that only needs a few ids. */
export function fields(values: Record<string, string>): FormData {
  const fd = new FormData()
  for (const [key, value] of Object.entries(values)) fd.set(key, value)
  return fd
}
