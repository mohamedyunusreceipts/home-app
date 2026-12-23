'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { inputCls } from '@/components/money/ui'
import { ConfirmButton } from '@/components/home/action-sheets'
import { formatDate, expiryLabel, daysUntil } from '@/components/food/format'
import type { LeftoverRow, RecipeRow } from '@/components/food/types'
import { addLeftoverAction, removeLeftoverAction } from './actions'

export function LeftoversList({
  items,
  recipes,
}: {
  items: LeftoverRow[]
  recipes: Pick<RecipeRow, 'id' | 'name'>[]
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function add(form: HTMLFormElement) {
    setPending(true)
    setError(null)
    const result = await addLeftoverAction(new FormData(form)).catch(() => ({
      error: 'That didn’t save. Check your connection.',
    }))
    setPending(false)
    if ('error' in result) {
      setError(result.error)
      return
    }
    form.reset()
    router.refresh()
  }

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <p className="text-sage-700">No leftovers tracked. Add one below so nothing goes to waste.</p>
      ) : (
        <ul className="divide-y divide-sage-100">
          {items.map((item) => {
            const days = daysUntil(item.consume_by)
            const soon = Number.isFinite(days) && days <= 2
            return (
              <li key={item.id} className="flex min-h-[48px] items-center gap-2">
                <span className="min-w-0 flex-1 text-base break-words text-sage-900">{item.name}</span>
                <span
                  className={soon ? 'text-xs font-medium text-terracotta-700' : 'text-xs text-sage-500'}
                  title={formatDate(item.consume_by)}
                >
                  {expiryLabel(item.consume_by)}
                </span>
                <ConfirmButton
                  label="Finished"
                  ariaLabel={`${item.name} is finished`}
                  action={() => removeLeftoverAction(item.id)}
                  done={`${item.name} cleared`}
                />
              </li>
            )
          })}
        </ul>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          add(e.currentTarget)
        }}
        className="grid gap-2 pt-2"
      >
        <input type="text" name="name" required placeholder="Leftover" className={inputCls} disabled={pending} />
        <label className="flex items-center gap-2 text-sm text-[#8a7163]">
          <span className="shrink-0">Eat by</span>
          <input type="date" name="consume_by" required className={inputCls} disabled={pending} />
        </label>
        <select name="from_recipe_id" aria-label="From recipe" className={inputCls} disabled={pending} defaultValue="">
          <option value="">— from recipe (optional) —</option>
          {recipes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <Button type="submit" disabled={pending} className="h-11">
          Add
        </Button>
      </form>

      {error && (
        <p className="text-sm text-terracotta-700" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
