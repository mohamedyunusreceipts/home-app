'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useShell } from '@/components/shell/shell-context'
import { formatZarRounded as zar } from '@/components/money/format'
import { settleMonth, unsettleMonth } from '../finance-actions'

export function SettleMonth({
  month,
  settled,
  canSettle,
}: {
  month: string
  settled: { amount: number; from: string } | null
  canSettle: boolean
}) {
  const router = useRouter()
  const { showToast } = useShell()
  const [pending, start] = useTransition()

  function run(fn: (month: string) => Promise<{ error: string } | { success: true }>, message: string) {
    start(async () => {
      const r = await fn(month)
      showToast('error' in r ? r.error : message)
      router.refresh()
    })
  }

  if (settled) {
    return (
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-[14px] font-semibold text-[#3B523C]">
          ✓ {settled.from} paid {zar(settled.amount)}
        </p>
        <button type="button" disabled={pending} onClick={() => run(unsettleMonth, 'Marked as not paid')} className="min-h-[44px] px-2 text-[14px] font-semibold text-[#8a7163] underline disabled:opacity-60">
          Undo
        </button>
      </div>
    )
  }
  if (!canSettle) return null
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => run(settleMonth, 'Marked as paid')}
      className="mt-3 min-h-[44px] rounded-full bg-terracotta-400 px-5 text-[14px] font-semibold text-cream-50 hover:bg-terracotta-500 disabled:opacity-60"
    >
      {pending ? 'Saving…' : 'Mark as paid'}
    </button>
  )
}
