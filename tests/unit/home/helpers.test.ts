import { describe, it, expect } from 'vitest'
import { describeDue } from '@/components/home/format'
import { locateItem, mergeListItems, parseLines } from '@/components/home/list-items'
import { isFinished } from '@/components/home/map'
import { parseRecurrence } from '@/components/home/recurrence'
import { normaliseUrl } from '@/components/home/url'
import { buildRrule } from '@/lib/rrule'

describe('describeDue', () => {
  it('uses the South African date just after midnight', () => {
    const halfPastMidnight = new Date('2026-06-25T22:30:00Z') // 00:30 on the 26th
    expect(describeDue('2026-06-25', halfPastMidnight)).toBe('Overdue')
    expect(describeDue('2026-06-26', halfPastMidnight)).toBe('Due today')
    expect(describeDue('2026-06-27', halfPastMidnight)).toBe('Due tomorrow')
    expect(describeDue(null, halfPastMidnight)).toBe('No due date')
  })
})

describe('parseRecurrence', () => {
  it('reads back what the builder writes', () => {
    const rule = buildRrule({ freq: 'weekly', interval: 2, weekdays: ['MO', 'TH'] })
    expect(parseRecurrence(rule)).toEqual({ freq: 'weekly', interval: 2, weekdays: ['MO', 'TH'] })
  })

  it("is 'doesn't repeat' when there is no rule", () => {
    expect(parseRecurrence(null)).toEqual({ freq: '', interval: 1, weekdays: [] })
  })
})

describe('shared list items', () => {
  const items = [
    { text: 'Charcoal', checked: true },
    { text: 'Salads', checked: false },
  ]

  it('keeps ticks on unchanged lines and adds new ones unticked', () => {
    expect(mergeListItems(items, parseLines(' Salads \n\nIce\nCharcoal'))).toEqual([
      { text: 'Salads', checked: false },
      { text: 'Ice', checked: false },
      { text: 'Charcoal', checked: true },
    ])
  })

  it('finds an item that has moved, and reports one that has gone', () => {
    expect(locateItem(items, 1, 'Salads')).toBe(1)
    expect(locateItem(items, 0, 'Salads')).toBe(1)
    expect(locateItem(items, 0, 'Ice')).toBe(-1)
  })
})

describe('isFinished', () => {
  it('is only true for a one-off that has been done', () => {
    const done = '2026-06-26T08:00:00Z'
    expect(isFinished({ recurrence_rrule: null, next_due: null, last_done_at: done })).toBe(true)
    expect(isFinished({ recurrence_rrule: null, next_due: null, last_done_at: null })).toBe(false)
    expect(isFinished({ recurrence_rrule: null, next_due: '2026-07-01', last_done_at: done })).toBe(false)
  })
})

describe('normaliseUrl', () => {
  it('adds https and rejects anything that is not a web link', () => {
    expect(normaliseUrl('example.com/a')).toBe('https://example.com/a')
    expect(normaliseUrl('http://example.com/')).toBe('http://example.com/')
    expect(normaliseUrl('javascript:alert(1)')).toBeNull()
    expect(normaliseUrl('  ')).toBeNull()
  })
})
