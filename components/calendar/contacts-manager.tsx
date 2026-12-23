'use client'

import { useState } from 'react'
import { AddButton, Field, FormSheet, inputCls } from '@/components/money/ui'
import { saveContactAction, deleteContactAction } from '@/app/(app)/calendar/actions'
import { ConfirmButton, fields } from './action-ui'
import type { ContactRow } from './types'

const dobFmt = new Intl.DateTimeFormat('en-ZA', {
  day: '2-digit',
  month: 'short',
  timeZone: 'Africa/Johannesburg',
})

function formatDob(iso: string | null): string {
  if (!iso) return 'No birthday set'
  const d = new Date(`${iso}T00:00:00+02:00`)
  if (Number.isNaN(d.getTime())) return 'No birthday set'
  return dobFmt.format(d)
}

export function ContactsManager({ contacts }: { contacts: ContactRow[] }) {
  const [editing, setEditing] = useState<ContactRow | 'new' | null>(null)
  const contact = editing === 'new' ? null : editing

  return (
    <div className="space-y-4">
      {contacts.length === 0 ? (
        <p className="text-sage-600">No contacts yet. Add your first below.</p>
      ) : (
        <ul className="divide-y divide-sage-100">
          {contacts.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="break-words font-medium text-sage-900">{c.name}</p>
                <p className="text-sm text-sage-600">
                  {formatDob(c.dob)}
                  {c.relationship ? ` · ${c.relationship}` : ''}
                </p>
                {c.gift_ideas_text && (
                  <p className="mt-0.5 text-xs text-sage-500">Gift ideas: {c.gift_ideas_text}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  onClick={() => setEditing(c)}
                  aria-label={`Edit ${c.name}`}
                  className="min-h-[44px] rounded-full px-3 text-[13px] font-semibold text-[#5F8160]"
                >
                  Edit
                </button>
                <ConfirmButton
                  action={() => deleteContactAction(fields({ id: c.id }))}
                  ariaLabel={`Delete ${c.name}`}
                  confirmLabel="Tap again"
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <AddButton onClick={() => setEditing('new')}>Add a person</AddButton>

      {editing && (
        // Keyed by contact so the fields always belong to the person being edited.
        <FormSheet
          key={contact?.id ?? 'new'}
          title={contact ? `Edit ${contact.name}` : 'Add a person'}
          action={saveContactAction}
          onClose={() => setEditing(null)}
        >
          {contact && <input type="hidden" name="id" value={contact.id} />}
          <Field label="Name">
            <input
              name="name"
              type="text"
              required
              defaultValue={contact?.name ?? ''}
              className={inputCls}
            />
          </Field>
          <Field label="Date of birth">
            <input name="dob" type="date" defaultValue={contact?.dob ?? ''} className={inputCls} />
          </Field>
          <Field label="Relationship (optional)">
            <input
              name="relationship"
              type="text"
              defaultValue={contact?.relationship ?? ''}
              placeholder="e.g. Mum, friend"
              className={inputCls}
            />
          </Field>
          <Field label="Gift ideas (optional)">
            <input
              name="gift_ideas_text"
              type="text"
              defaultValue={contact?.gift_ideas_text ?? ''}
              className={inputCls}
            />
          </Field>
        </FormSheet>
      )}
    </div>
  )
}
