'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { inputCls } from '@/components/money/ui'
import { ConfirmButton } from '@/components/home/action-sheets'
import { addCatalogueItem, removeCatalogueItem, type CatalogueKind } from './actions'

export type CatalogueItem = { id: string; name: string }

export function CatalogueSection({
  kind,
  title,
  placeholder,
  items,
}: {
  kind: CatalogueKind
  title: string
  placeholder: string
  items: CatalogueItem[]
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function add(form: HTMLFormElement) {
    const name = String(new FormData(form).get('name') ?? '')
    setPending(true)
    setError(null)
    const result = await addCatalogueItem(kind, name).catch(() => ({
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
    <section className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-serif text-xl text-terracotta-700">{title}</h2>
        <span className="text-sm text-sage-500">
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-sage-700">Nothing here yet. Add your first below.</p>
      ) : (
        <ul className="divide-y divide-sage-100">
          {items.map((item) => (
            <li key={item.id} className="flex min-h-[46px] items-center gap-2">
              <span className="min-w-0 flex-1 text-base break-words text-sage-900">{item.name}</span>
              <ConfirmButton
                label="Remove"
                ariaLabel={`Remove ${item.name}`}
                action={() => removeCatalogueItem(item.id)}
                done={`${item.name} removed`}
              />
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          add(e.currentTarget)
        }}
        className="flex gap-2 pt-2"
      >
        <input
          type="text"
          name="name"
          required
          placeholder={placeholder}
          className={inputCls}
          disabled={pending}
        />
        <Button type="submit" disabled={pending} className="h-[46px] px-4">
          Add
        </Button>
      </form>

      {error && (
        <p className="text-sm text-terracotta-700" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
