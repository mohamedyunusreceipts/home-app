'use client'

import { useState, useTransition, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardTitle } from '@/components/ui/card'
import { inputCls } from '@/components/money/ui'
import { useShell } from '@/components/shell/shell-context'
import { addSharedListItemAction, setSharedListItemAction } from '@/app/(app)/home/actions'
import type { SharedListItem } from '@/components/home/map'

/** One shared list: tap an item to tick it, type at the bottom to add more. */
export function SharedListCard({
  id,
  name,
  items,
  edit,
}: {
  id: string
  name: string
  items: SharedListItem[]
  /** The list's edit control. */
  edit: ReactNode
}) {
  const router = useRouter()
  const { showToast } = useShell()
  const [isPending, startTransition] = useTransition()
  const [text, setText] = useState('')

  function run(action: () => ReturnType<typeof addSharedListItemAction>, onOk?: () => void) {
    startTransition(async () => {
      const result = await action().catch(() => ({
        error: 'That didn’t save. Check your connection.',
      }))
      if ('error' in result) showToast(result.error)
      else onOk?.()
      router.refresh()
    })
  }

  return (
    <Card>
      {/* Not CardHeader: it is a size container, which would trap the edit sheet. */}
      <div className="flex items-center justify-between gap-3 px-4">
        <CardTitle className="min-w-0 font-serif break-words text-terracotta-700">{name}</CardTitle>
        {edit}
      </div>
      <CardContent className="space-y-2">
        {items.length === 0 ? (
          <p className="text-sage-600">This list is empty.</p>
        ) : (
          <ul>
            {items.map((item, index) => (
              <li key={index}>
                <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-base text-sage-800">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => {
                      const checked = e.target.checked
                      run(() => setSharedListItemAction(id, index, item.text, checked))
                    }}
                    disabled={isPending}
                    className="size-5 shrink-0 accent-terracotta-400"
                  />
                  <span
                    className={`min-w-0 break-words ${item.checked ? 'text-sage-400 line-through' : ''}`}
                  >
                    {item.text}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            run(() => addSharedListItemAction(id, text), () => setText(''))
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
            maxLength={200}
            aria-label={`Add an item to ${name}`}
            placeholder="Add an item"
            className={inputCls}
          />
          <Button type="submit" disabled={isPending} className="h-[46px] px-4">
            Add
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
