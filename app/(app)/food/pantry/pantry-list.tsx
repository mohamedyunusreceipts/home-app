'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { inputCls } from '@/components/money/ui'
import { EditSheet } from '@/components/home/action-sheets'
import { formatQty, formatDate, expiryLabel, daysUntil } from '@/components/food/format'
import type { PantryItemRow } from '@/components/food/types'
import { addPantryItemAction, removePantryItemAction, updatePantryItemAction } from './actions'

/** Name on its own line on phones; amount, unit and expiry share the next ones. */
function PantryFields({ item, disabled }: { item?: PantryItemRow; disabled?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_90px_90px_170px]">
      <input
        type="text"
        name="name"
        required
        maxLength={120}
        aria-label="Item"
        placeholder="Item"
        defaultValue={item?.name}
        className={`${inputCls} col-span-2 sm:col-span-1`}
        disabled={disabled}
      />
      <input
        type="number"
        name="qty"
        inputMode="decimal"
        step="0.001"
        min="0"
        aria-label="Amount"
        placeholder="Amount"
        defaultValue={item?.qty ?? ''}
        className={inputCls}
        disabled={disabled}
      />
      <input
        type="text"
        name="unit"
        maxLength={20}
        aria-label="Unit"
        placeholder="Unit"
        defaultValue={item?.unit ?? ''}
        className={inputCls}
        disabled={disabled}
      />
      <label className="col-span-2 flex items-center gap-2 text-sm text-[#8a7163] sm:col-span-1">
        <span className="shrink-0">Expires</span>
        <input
          type="date"
          name="expires_on"
          defaultValue={item?.expires_on ?? ''}
          className={inputCls}
          disabled={disabled}
        />
      </label>
    </div>
  )
}

export function PantryList({ items }: { items: PantryItemRow[] }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function add(form: HTMLFormElement) {
    setPending(true)
    setError(null)
    const result = await addPantryItemAction(new FormData(form)).catch(() => ({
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
        <p className="text-sage-700">Your pantry is empty. Add what you have on hand below.</p>
      ) : (
        <ul className="divide-y divide-sage-100">
          {items.map((item) => {
            const soon = item.expires_on != null && daysUntil(item.expires_on) <= 3
            return (
              <li key={item.id} className="flex min-h-[48px] items-center gap-2">
                <div className="min-w-0 flex-1 text-base break-words text-sage-900">
                  {item.name}
                  {formatQty(item.qty, item.unit) && (
                    <span className="text-sage-500"> · {formatQty(item.qty, item.unit)}</span>
                  )}
                  {item.expires_on && (
                    <span
                      className={`block text-xs ${soon ? 'font-medium text-terracotta-700' : 'text-sage-500'}`}
                      title={formatDate(item.expires_on)}
                    >
                      {expiryLabel(item.expires_on)}
                    </span>
                  )}
                </div>
                <EditSheet
                  itemName={item.name}
                  title="Edit pantry item"
                  action={updatePantryItemAction.bind(null, item.id)}
                  onDelete={removePantryItemAction.bind(null, item.id)}
                  deleteLabel="Remove from pantry"
                >
                  <PantryFields item={item} />
                </EditSheet>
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
        className="space-y-2 pt-2"
      >
        <PantryFields disabled={pending} />
        <Button type="submit" disabled={pending} className="h-11 w-full">
          {pending ? 'Saving…' : 'Add to pantry'}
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
