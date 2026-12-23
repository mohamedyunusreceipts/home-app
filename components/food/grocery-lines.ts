/**
 * Split typed or pasted text into grocery items: one per line, comma or
 * semicolon. A comma between two digits is a decimal ("1,5 kg mince"), and the
 * bullets, tick boxes and numbering that come with pasted notes are dropped.
 */
export function parseGroceryLines(raw: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  // Hide decimal commas rather than use a lookbehind, which older iPhones can't parse.
  for (const part of raw.replace(/(\d),(?=\d)/g, '$1\u0001').split(/[\r\n,;]+/)) {
    const name = part
      .replaceAll('\u0001', ',')
      .trim()
      .replace(/^(?:[-*•–]\s*)?(?:\[[ x]?\]\s*)?(?:\d+[.)]\s+)?/i, '')
      .trim()
      .slice(0, 120)
    const key = name.toLowerCase()
    if (name === '' || seen.has(key)) continue
    seen.add(key)
    out.push(name)
  }
  return out
}
