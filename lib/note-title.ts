/** A note's title, or its first line when it was saved without one. */
export function noteTitle(note: { title: string | null; body: string }): string {
  if (note.title) return note.title
  const line = note.body.split('\n').map((l) => l.trim()).find(Boolean) ?? 'Untitled'
  return line.length > 60 ? `${line.slice(0, 60).trimEnd()}…` : line
}
