import { expect, it } from 'vitest'
import { noteTitle } from '@/lib/note-title'

it('uses the title, else the first line, shortened', () => {
  expect(noteTitle({ title: 'Ours', body: 'x' })).toBe('Ours')
  expect(noteTitle({ title: null, body: '\n  Hello you \nmore' })).toBe('Hello you')
  expect(noteTitle({ title: null, body: 'a'.repeat(80) })).toBe(`${'a'.repeat(60)}…`)
})
