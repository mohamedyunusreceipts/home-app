'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useShell } from '@/components/shell/shell-context'
import { completeRecurringAction } from '@/app/(app)/home/actions'
import { formatDate } from '@/components/home/format'
import type { RecurringTable } from '@/components/home/map'

/** "Done" for a chore, cleaning task or maintenance reminder. */
export function TickOffButton({
  table,
  id,
  name,
  due,
}: {
  table: RecurringTable
  id: string
  name: string
  due: string | null
}) {
  const router = useRouter()
  const { showToast } = useShell()
  const [pending, start] = useTransition()

  function handleClick() {
    start(async () => {
      const result = await completeRecurringAction(table, id, due).catch(() => ({
        error: 'That didn’t save. Check your connection.',
      }))
      if ('error' in result) {
        showToast(result.error)
        return
      }
      showToast(
        result.nextDue ? `${name} done · next ${formatDate(result.nextDue)}` : `${name} done`,
      )
      router.refresh()
    })
  }

  return (
    <Button
      variant="outline"
      onClick={handleClick}
      disabled={pending}
      aria-label={`Mark ${name} as done`}
      className="h-11 px-4"
    >
      {pending ? 'Saving…' : 'Done'}
    </Button>
  )
}
