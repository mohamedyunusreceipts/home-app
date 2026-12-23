'use client'

import { Field, inputCls } from '@/components/money/ui'
import type { HomeProjectRow, SharedListRow, ShoppingLinkRow } from '@/components/home/map'

export function ProjectFields({ row }: { row?: HomeProjectRow }) {
  return (
    <>
      <Field label="Project name">
        <input
          name="name"
          type="text"
          required
          maxLength={120}
          defaultValue={row?.name}
          placeholder="e.g. Repaint the spare room"
          className={inputCls}
        />
      </Field>
      <Field label="Status">
        <select name="status" defaultValue={row?.status ?? 'idea'} className={inputCls}>
          <option value="idea">Idea</option>
          <option value="planning">Planning</option>
          <option value="in_progress">In progress</option>
          <option value="done">Done</option>
        </select>
      </Field>
      <Field label="Budget in rand (optional)">
        <input
          name="budget"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          defaultValue={row?.budget ?? ''}
          placeholder="e.g. 8000"
          className={inputCls}
        />
      </Field>
      <Field label="Notes (optional)">
        <textarea
          name="notes_md"
          rows={3}
          defaultValue={row?.notes_md ?? ''}
          placeholder="Plans, materials, who is doing what…"
          className={inputCls}
        />
      </Field>
    </>
  )
}

export function SharedListFields({ row }: { row?: SharedListRow }) {
  const items = row?.items ?? []
  return (
    <>
      <Field label="List name">
        <input
          name="name"
          type="text"
          required
          maxLength={120}
          defaultValue={row?.name}
          placeholder="e.g. Braai weekend"
          className={inputCls}
        />
      </Field>
      <Field label="Items" hint="One per line.">
        <textarea
          name="items"
          rows={Math.min(12, Math.max(4, items.length + 1))}
          defaultValue={items.map((i) => i.text).join('\n')}
          placeholder={'Charcoal\nFirelighters\nSalads'}
          className={inputCls}
        />
      </Field>
    </>
  )
}

export function ShoppingLinkFields({ row }: { row?: ShoppingLinkRow }) {
  return (
    <>
      <Field label="Label">
        <input
          name="label"
          type="text"
          required
          maxLength={120}
          defaultValue={row?.label}
          placeholder="e.g. Robot vacuum"
          className={inputCls}
        />
      </Field>
      <Field label="Link">
        <input
          name="url"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          required
          defaultValue={row?.url}
          placeholder="https://…"
          className={inputCls}
        />
      </Field>
      <Field label="Category (optional)">
        <input
          name="category"
          type="text"
          maxLength={60}
          defaultValue={row?.category ?? ''}
          placeholder="e.g. Appliances"
          className={inputCls}
        />
      </Field>
      <Field label="Notes (optional)">
        <input
          name="notes"
          type="text"
          maxLength={200}
          defaultValue={row?.notes ?? ''}
          placeholder="Why this one, price, etc."
          className={inputCls}
        />
      </Field>
    </>
  )
}
