'use client'

import { useEffect, useRef, useState, useTransition, type ComponentProps } from 'react'
import { useRouter } from 'next/navigation'
import { AddButton, FormSheet } from '@/components/money/ui'
import { useShell } from '@/components/shell/shell-context'

type Result = { error: string } | { success: true }
type SheetProps = Omit<ComponentProps<typeof FormSheet>, 'onClose'>

/** "+ Add …" button that opens the form in a bottom sheet. */
export function AddSheet({ label, ...sheet }: { label: string } & SheetProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <AddButton onClick={() => setOpen(true)}>{label}</AddButton>
      {open ? <FormSheet {...sheet} onClose={() => setOpen(false)} /> : null}
    </>
  )
}

/** Small "Edit" button; its sheet holds the form and the two-tap delete. */
export function EditSheet({ itemName, ...sheet }: { itemName: string } & SheetProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Edit ${itemName}`}
        className="min-h-[44px] shrink-0 rounded-lg px-3 text-sm font-medium text-terracotta-600 hover:bg-terracotta-50"
      >
        Edit
      </button>
      {open ? <FormSheet {...sheet} onClose={() => setOpen(false)} /> : null}
    </>
  )
}

const CONFIRM_MS = 4000

/** Destructive button that needs a second tap; failures show as a toast. */
export function ConfirmButton({
  label,
  ariaLabel,
  confirmLabel = 'Tap again',
  action,
  done,
  onDone,
}: {
  label: string
  ariaLabel?: string
  confirmLabel?: string
  action: () => Promise<Result>
  /** Toast once it has worked. */
  done: string
  onDone?: () => void
}) {
  const router = useRouter()
  const { showToast } = useShell()
  const [pending, start] = useTransition()
  const [confirming, setConfirming] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  function tap() {
    if (timer.current) clearTimeout(timer.current)
    if (!confirming) {
      setConfirming(true)
      timer.current = setTimeout(() => setConfirming(false), CONFIRM_MS)
      return
    }
    setConfirming(false)
    start(async () => {
      const r = await action().catch(() => ({ error: 'That didn’t work. Check your connection.' }))
      if ('error' in r) {
        showToast(r.error)
        return
      }
      showToast(done)
      if (onDone) onDone()
      else router.refresh()
    })
  }

  return (
    <button
      type="button"
      onClick={tap}
      disabled={pending}
      aria-label={confirming ? undefined : ariaLabel}
      className={`min-h-[44px] shrink-0 rounded-lg px-3 text-sm font-medium text-[#A63D2F] disabled:opacity-60 ${
        confirming ? 'bg-[#FBE7E2]' : 'hover:bg-terracotta-50'
      }`}
    >
      {pending ? 'Working…' : confirming ? confirmLabel : label}
    </button>
  )
}
