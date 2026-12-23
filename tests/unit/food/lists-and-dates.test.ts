import { describe, it, expect } from 'vitest'
import { daysUntil } from '@/components/food/format'
import { withoutAlreadyListed } from '@/components/food/grocery-gen'
import { parseGroceryLines } from '@/components/food/grocery-lines'
import { isDate, mondayOf, startOfWeek, weekDates } from '@/components/food/types'

describe('parseGroceryLines', () => {
  it('splits on lines, commas and semicolons', () => {
    expect(parseGroceryLines('milk, bread\neggs;rice\r\n\n')).toEqual(['milk', 'bread', 'eggs', 'rice'])
    expect(parseGroceryLines('milk,2 breads,coke 2,rice')).toEqual(['milk', '2 breads', 'coke 2', 'rice'])
  })

  it('keeps decimal commas and amounts', () => {
    expect(parseGroceryLines('1,5 kg mince, 2 milk')).toEqual(['1,5 kg mince', '2 milk'])
    expect(parseGroceryLines('1.5 kg mince')).toEqual(['1.5 kg mince'])
  })

  it('drops bullets, tick boxes, numbering and repeats', () => {
    expect(parseGroceryLines('- [ ] Milk\n• Bread\n1. Eggs\nmilk')).toEqual(['Milk', 'Bread', 'Eggs'])
  })
})

describe('withoutAlreadyListed', () => {
  it('skips lines already waiting to be bought, matching name and unit', () => {
    const lines = [
      { name: 'Rice', qty: 1, unit: 'kg' },
      { name: 'Onion', qty: 2, unit: null },
    ]
    expect(withoutAlreadyListed(lines, [{ name: ' rice ', unit: 'KG' }])).toEqual([lines[1]])
    expect(withoutAlreadyListed(lines, [{ name: 'Rice', unit: 'g' }])).toEqual(lines)
    expect(withoutAlreadyListed(lines, lines)).toEqual([])
  })
})

describe('week and day maths in South African time', () => {
  // 00:30 on Monday 29 June in Johannesburg, still Sunday in UTC.
  const earlyMonday = new Date('2026-06-28T22:30:00Z')

  it('starts the new week at local midnight', () => {
    expect(startOfWeek(earlyMonday)).toBe('2026-06-29')
    expect(startOfWeek(new Date('2026-06-28T21:30:00Z'))).toBe('2026-06-22')
  })

  it('counts days from the local date', () => {
    expect(daysUntil('2026-06-29', earlyMonday)).toBe(0)
    expect(daysUntil('2026-06-28', earlyMonday)).toBe(-1)
  })

  it('handles any day of the week and month ends', () => {
    expect(mondayOf('2026-06-28')).toBe('2026-06-22')
    expect(weekDates('2026-06-29')[6]).toBe('2026-07-05')
  })

  it('rejects dates that do not exist', () => {
    expect(isDate('2026-06-30')).toBe(true)
    expect(isDate('2026-02-31')).toBe(false)
    expect(isDate('next week')).toBe(false)
  })
})
