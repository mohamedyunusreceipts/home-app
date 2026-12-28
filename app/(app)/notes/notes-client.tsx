'use client'

import { useCallback, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { AddButton, Field, FormSheet, inputCls } from '@/components/money/ui'
import { Sheet } from '@/components/shell/sheet'
import { dateLabel } from '@/lib/month-label'
import { noteTitle } from '@/lib/note-title'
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
  const [form, setForm] = useState<Note | 'new' | null>(startOpen ? 'new' : null)
  const editing = form && form !== 'new' ? form : null

  // The open note lives in the address, so the phone's Back button closes it and
  // a notification can open it. No server trip: the notes are already here.
  const openId = useSearchParams().get('note')
  const reading = notes.find((n) => n.id === openId) ?? null
  const pushed = useRef(false)
  const read = (n: Note) => {
    window.history.pushState(null, '', `/notes?note=${n.id}`)
    pushed.current = true
  }
  const close = useCallback(() => {
    if (pushed.current) window.history.back()
    else window.history.replaceState(null, '', '/notes')
    pushed.current = false
  }, [])

  return (
    <>
      <AddButton onClick={() => setForm('new')}>Write a note or poem</AddButton>
      {memory ? (
        <button
          type="button"
          onClick={() => read(memory)}
          className="block w-full rounded-[20px] bg-[#C77B5C] p-[18px] text-left text-cream-50"
        >
          <span className="block text-[13px] font-semibold">On this day in {memory.date.slice(0, 4)}</span>
          <span className="mt-1 block font-serif text-[19px] font-semibold break-words">{noteTitle(memory)}</span>
        </button>
      ) : null}
      {notes.length === 0 ? (
        <p className="rounded-[20px] border border-dashed border-cream-300 px-5 py-10 text-center text-[15px] text-[#6B5547]">
          Nothing here yet. Write the first one, and it will be here with today&apos;s date whenever you want
          to look back.
        </p>
      ) : (
        <ul className="overflow-hidden rounded-[20px] border border-cream-300 bg-cream-50">
          {notes.map((n) => (
            <li key={n.id} className="border-t border-[#F2EBDF] first:border-0">
              <button
                type="button"
                onClick={() => read(n)}
                className="flex min-h-[64px] w-full items-center justify-between gap-3 px-[18px] py-3 text-left hover:bg-cream-100"
              >
                <span className="min-w-0">
                  <span className="block truncate font-serif text-[17px] font-semibold text-terracotta-900">{noteTitle(n)}</span>
                  <span className="block text-[13px] text-[#8a7163]">
                    <span className={`font-semibold ${n.mine ? 'text-sage-600' : 'text-terracotta-600'}`}>{n.from}</span>
                    {' · '}
                    {dateLabel(n.date)}
                  </span>
                </span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C8B79C" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      {reading && !form ? (
        <Sheet title={noteTitle(reading)} subtitle={`${reading.from} · ${dateLabel(reading.date)}`} onClose={close}>
          <p className="font-serif text-[17px] leading-relaxed break-words whitespace-pre-wrap text-[#4A372D]">{reading.body}</p>
          <div className="mt-5 flex gap-3">
            {reading.mine ? (
              <button
                type="button"
                onClick={() => setForm(reading)}
                className="min-h-[46px] flex-1 rounded-full border border-cream-400 text-[15px] font-semibold text-sage-600"
              >
                Edit
              </button>
            ) : null}
            <button
              type="button"
              onClick={close}
              className="min-h-[46px] flex-1 rounded-full bg-terracotta-400 text-[15px] font-semibold text-cream-50 hover:bg-terracotta-500"
            >
              Close
            </button>
          </div>
        </Sheet>
      ) : null}
      {form ? (
        <FormSheet
          title={editing ? 'Edit note' : 'New note'}
          onClose={() => setForm(null)}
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
