'use client'

import { useState } from 'react'
import { AddButton, Field, FormSheet, inputCls } from '@/components/money/ui'
import { dateLabel } from '@/lib/month-label'
import { deleteNote, saveNote } from './actions'

export interface Note {
  id: string
  mine: boolean
  from: string
  title: string | null
  body: string
  date: string
}

export function NotesClient({
  notes,
  memory,
  today,
  startOpen,
}: {
  notes: Note[]
  memory: Note | null
  today: string
  startOpen: boolean
}) {
  const [open, setOpen] = useState<Note | 'new' | null>(startOpen ? 'new' : null)
  const editing = open && open !== 'new' ? open : null

  return (
    <>
      <AddButton onClick={() => setOpen('new')}>Write a note or poem</AddButton>
      {memory ? (
        <section className="rounded-[20px] bg-[#C77B5C] p-[18px] text-cream-50">
          <p className="text-[13px] font-semibold">On this day in {memory.date.slice(0, 4)}</p>
          <NoteText note={memory} light />
        </section>
      ) : null}
      {notes.length === 0 ? (
        <p className="rounded-[20px] border border-dashed border-cream-300 px-5 py-10 text-center text-[15px] text-[#6B5547]">
          Nothing here yet. Write the first one, and it will be here with today&apos;s date whenever you want
          to look back.
        </p>
      ) : (
        <ul className="space-y-3">
          {notes.map((n) => (
            <li key={n.id} className={`rounded-[20px] border p-[18px] ${n.mine ? 'border-[#DCE7DC] bg-[#F5F8F5]' : 'border-terracotta-100 bg-[#FDF6F2]'}`}>
              <NoteText note={n} />
              {n.mine ? (
                <button type="button" onClick={() => setOpen(n)} className="-mb-2 min-h-[44px] pr-4 text-[13.5px] font-semibold text-sage-600">
                  Edit
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {open ? (
        <FormSheet
          title={editing ? 'Edit note' : 'New note'}
          onClose={() => setOpen(null)}
          action={saveNote}
          onDelete={editing ? () => deleteNote(editing.id) : undefined}
        >
          <input type="hidden" name="id" value={editing?.id ?? ''} />
          <Field label="Title (optional)">
            <input name="title" maxLength={120} className={inputCls} defaultValue={editing?.title ?? ''} />
          </Field>
          <Field label="Your note">
            <textarea name="body" required rows={9} maxLength={10000} className={`${inputCls} leading-relaxed`} defaultValue={editing?.body ?? ''} />
          </Field>
          <Field label="Date">
            <input type="date" name="written_on" className={inputCls} defaultValue={editing?.date ?? today} />
          </Field>
        </FormSheet>
      ) : null}
    </>
  )
}

function NoteText({ note, light }: { note: Note; light?: boolean }) {
  return (
    <>
      {note.title ? <h2 className={`font-serif text-[19px] font-semibold ${light ? '' : 'text-terracotta-900'}`}>{note.title}</h2> : null}
      <p className={`mt-1 font-serif text-[16.5px] leading-relaxed break-words whitespace-pre-wrap ${light ? '' : 'text-[#4A372D]'}`}>{note.body}</p>
      <p className={`mt-3 text-[13px] ${light ? 'text-cream-50/90' : 'text-[#8a7163]'}`}>
        {note.from} · {dateLabel(note.date)}
      </p>
    </>
  )
}
