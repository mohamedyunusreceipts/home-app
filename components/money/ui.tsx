'use client'

// Building blocks shared by the Money and Bond screens: cards, big-tap form
// fields, and one add/edit sheet with save, error and two-tap delete built in.

import { useState, useTransition, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Sheet } from '@/components/shell/sheet'
import { useShell } from '@/components/shell/shell-context'

type Result = { error: string } | { success: true }

export const inputCls =
  'w-full min-h-[46px] rounded-[12px] border border-cream-300 bg-white px-3 py-2.5 text-[16px] text-terracotta-900 placeholder:text-[#B5A48F] focus:border-terracotta-400 focus:outline-none'

export function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="text-[13px] font-semibold text-terracotta-900">{label}</span>
      <span className="mt-1 block">{children}</span>
      {hint ? <span className="mt-1 block text-[12px] text-[#8a7163]">{hint}</span> : null}
    </label>
  )
}

export function MoneyInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <span className="relative block">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[16px] text-[#8a7163]">
        R
      </span>
      <input {...props} type="text" inputMode="decimal" autoComplete="off" className={`${inputCls} pl-8`} />
    </span>
  )
}

export function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-terracotta-400 px-4 text-[15px] font-semibold text-cream-50 shadow-sm hover:bg-terracotta-500"
    >
      <span aria-hidden="true" className="text-[20px] leading-none">
        +
      </span>
      {children}
    </button>
  )
}

/** Form body: runs a server action, shows its error inline, toasts on success. */
export function ActionForm({
  action,
  onDone,
  saved = 'Saved',
  submitLabel = 'Save',
  onDelete,
  deleteLabel = 'Delete',
  children,
}: {
  action: (fd: FormData) => Promise<Result>
  onDone?: () => void
  saved?: string
  submitLabel?: string
  onDelete?: () => Promise<Result>
  deleteLabel?: string
  children: ReactNode
}) {
  const router = useRouter()
  const { showToast } = useShell()
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  function run(fn: () => Promise<Result>, message: string) {
    setError(null)
    start(async () => {
      const r = await fn().catch(() => ({ error: 'Something went wrong. Check your connection and try again.' }))
      if ('error' in r) {
        setError(r.error)
        return
      }
      showToast(message)
      router.refresh()
      onDone?.()
    })
  }

  return (
    <form
      onSubmit={(e) => {
        // Not `action={…}`: React resets those forms, which would wipe what was
        // typed whenever the server returns an error.
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        run(() => action(fd), saved)
      }}
      className="space-y-4"
    >
      {children}
      {error ? (
        <p role="alert" className="rounded-[12px] bg-[#FBE7E2] px-3 py-2 text-[14px] text-[#A63D2F]">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="min-h-[48px] w-full rounded-full bg-terracotta-400 px-4 text-[15px] font-semibold text-cream-50 hover:bg-terracotta-500 disabled:opacity-60"
      >
        {pending ? 'Saving…' : submitLabel}
      </button>
      {onDelete ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => (confirming ? run(onDelete, 'Deleted') : setConfirming(true))}
          className={`min-h-[44px] w-full rounded-full text-[14px] font-semibold text-[#A63D2F] disabled:opacity-60 ${
            confirming ? 'border border-[#E5B5AB] bg-[#FBE7E2]' : ''
          }`}
        >
          {confirming ? 'Tap again to delete for good' : deleteLabel}
        </button>
      ) : null}
    </form>
  )
}

export function FormSheet({
  title,
  subtitle,
  onClose,
  ...form
}: {
  title: string
  subtitle?: string
  onClose: () => void
} & Omit<React.ComponentProps<typeof ActionForm>, 'onDone'>) {
  return (
    <Sheet title={title} subtitle={subtitle} onClose={onClose}>
      <ActionForm {...form} onDone={onClose} />
    </Sheet>
  )
}
