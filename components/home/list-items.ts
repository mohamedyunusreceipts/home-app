import type { SharedListItem } from '@/components/home/map'

/** One item per non-blank line. */
export function parseLines(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
}

/** Items for the edited lines, keeping ticks on lines whose text didn't change. */
export function mergeListItems(existing: SharedListItem[], lines: string[]): SharedListItem[] {
  const pool = [...existing]
  return lines.map((text) => {
    const i = pool.findIndex((item) => item.text === text)
    const kept = i === -1 ? undefined : pool.splice(i, 1)[0]
    return kept ?? { text, checked: false }
  })
}

/**
 * Where a tapped item is now. The list may have changed on the other phone since
 * this one loaded, so the text is checked before trusting the index. -1 if gone.
 */
export function locateItem(items: SharedListItem[], index: number, text: string): number {
  return items[index]?.text === text ? index : items.findIndex((item) => item.text === text)
}
