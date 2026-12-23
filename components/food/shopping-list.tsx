'use client'

import { useOptimistic, useRef, useState, useTransition } from 'react'
import { Field, inputCls } from '@/components/money/ui'
import { ConfirmButton, EditSheet } from '@/components/home/action-sheets'
import { useShell } from '@/components/shell/shell-context'
import { formatQty } from '@/components/food/format'
import { parseGroceryLines } from '@/components/food/grocery-lines'
import type { GroceryItemRow } from '@/components/food/types'
import {
  addGroceryLinesAction,
  clearCheckedAction,
  deleteGroceryItemAction,
  toggleGroceryItemAction,
  updateGroceryItemAction,
} from '@/app/(app)/food/grocery/actions'

export type ShoppingItem = Pick<GroceryItemRow, 'id' | 'name' | 'qty' | 'unit' | 'checked'>
type Row = ShoppingItem & { adding?: boolean }
type Change = { add: string[] } | { id: string; checked: boolean }

const OFFLINE = 'That didn’t save. Check your connection.'

function applyChange(rows: Row[], change: Change): Row[] {
  if ('id' in change) {
    return rows.map((r) => (r.id === change.id ? { ...r, checked: change.checked } : r))
  }
  const have = new Set(rows.filter((r) => !r.checked).map((r) => r.name.trim().toLowerCase()))
  const fresh = change.add.filter((name) => !have.has(name.toLowerCase()))
  return [
    ...rows,
    ...fresh.map((name) => ({
      id: `new-${name}`,
      name,
      qty: null,
      unit: null,
      checked: false,
      adding: true,
    })),
  ]
}

/** Type to add, tap to tick off. Bought items fold away underneath. */
export function ShoppingList({ items }: { items: ShoppingItem[] }) {
  const { showToast } = useShell()
  const inputRef = useRef<HTMLInputElement>(null)
  const [rows, change] = useOptimistic<Row[], Change>(items, applyChange)
  const [, start] = useTransition()
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)

  function add(raw: string) {
    const names = parseGroceryLines(raw)
    inputRef.current?.focus()
    if (names.length === 0) return
    setText('')
    setError(null)
    start(async () => {
      change({ add: names })
      const result = await addGroceryLinesAction(raw).catch(() => ({ error: OFFLINE }))
      if ('error' in result) {
        setError(result.error)
        // Give the words back, ahead of anything typed since.
        setText((now) => [names.join(', '), now].filter(Boolean).join(', '))
        return
      }
      if (result.added < names.length) {
        showToast(names.length === 1 ? `${names[0]} is already on the list` : 'Skipped items already on the list')
      }
    })
  }

  function toggle(row: Row) {
    start(async () => {
      change({ id: row.id, checked: !row.checked })
      const result = await toggleGroceryItemAction(row.id, !row.checked).catch(() => ({
        error: OFFLINE,
      }))
      if ('error' in result) showToast(result.error)
    })
  }

  const toBuy = rows.filter((r) => !r.checked)
  const bought = rows.filter((r) => r.checked)

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          add(text)
        }}
        className="flex gap-2"
      >
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => {
            // A one-line input would run pasted lines together, so add them here.
            const pasted = e.clipboardData.getData('text')
            if (!/[\r\n]/.test(pasted.trim())) return
            e.preventDefault()
            add(`${text}\n${pasted}`)
          }}
          enterKeyHint="enter"
          autoComplete="off"
          aria-label="Add to the shopping list"
          placeholder="Type an item, then Enter"
          className={inputCls}
        />
        <button
          type="submit"
          // Keep the keyboard up: tapping must not take focus from the input.
          onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          className="min-h-[46px] shrink-0 rounded-[12px] bg-terracotta-400 px-4 text-[15px] font-semibold text-cream-50 hover:bg-terracotta-500"
        >
          Add
        </button>
      </form>
      {error ? (
        <p role="alert" className="mt-2 text-[14px] text-[#A63D2F]">
          {error}
        </p>
      ) : null}

      {toBuy.length === 0 ? (
        <p className="py-3 text-[14px] text-[#8a7163]">
          {bought.length > 0 ? 'Everything is ticked off.' : 'Nothing to buy yet.'}
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-[#F2EBDF]">
          {toBuy.map((row) => (
            <ShoppingRow key={row.id} row={row} onToggle={() => toggle(row)} />
          ))}
        </ul>
      )}

      {bought.length > 0 ? (
        <details className="mt-2 border-t border-cream-300">
          <summary className="flex min-h-[44px] cursor-pointer items-center text-[14px] font-semibold text-sage-600">
            Bought ({bought.length})
          </summary>
          <ul className="divide-y divide-[#F2EBDF]">
            {bought.map((row) => (
              <ShoppingRow key={row.id} row={row} onToggle={() => toggle(row)} />
            ))}
          </ul>
          <ConfirmButton
            label="Clear bought items"
            confirmLabel="Tap again to clear"
            action={clearCheckedAction}
            done="Bought items cleared"
          />
        </details>
      ) : null}
    </div>
  )
}

function ShoppingRow({ row, onToggle }: { row: Row; onToggle: () => void }) {
  const amount = formatQty(row.qty, row.unit)
  return (
    <li className="flex items-center">
      <label className="flex min-h-[46px] min-w-0 flex-1 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={row.checked}
          disabled={row.adding}
          onChange={onToggle}
          className="size-5 shrink-0 accent-terracotta-400"
        />
        <span
          className={`min-w-0 text-[16px] break-words ${
            row.checked ? 'text-sage-400 line-through' : 'text-terracotta-900'
          } ${row.adding ? 'opacity-60' : ''}`}
        >
          {row.name}
          {amount ? <span className="text-[#8a7163]"> · {amount}</span> : null}
        </span>
      </label>
      {row.checked || row.adding ? null : (
        <EditSheet
          itemName={row.name}
          title="Edit item"
          action={updateGroceryItemAction.bind(null, row.id)}
          onDelete={deleteGroceryItemAction.bind(null, row.id)}
          deleteLabel="Remove from list"
        >
          <Field label="Item">
            <input name="name" type="text" required maxLength={120} defaultValue={row.name} className={inputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (optional)">
              <input name="qty" type="number" inputMode="decimal" step="0.001" min="0" defaultValue={row.qty ?? ''} className={inputCls} />
            </Field>
            <Field label="Unit (optional)">
              <input name="unit" type="text" maxLength={20} defaultValue={row.unit ?? ''} placeholder="kg, l…" className={inputCls} />
            </Field>
          </div>
        </EditSheet>
      )}
    </li>
  )
}
