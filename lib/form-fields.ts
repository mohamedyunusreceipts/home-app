// Small FormData readers shared by server actions.

export function textField(fd: FormData, key: string): string {
  return String(fd.get(key) ?? '').trim()
}

/** A non-negative number, or null when blank/invalid. Tolerates "R 1 234,50". */
export function amountField(fd: FormData, key: string): number | null {
  const n = parseAmount(textField(fd, key))
  return n != null && n >= 0 ? n : null
}

/** Like amountField but allows a minus sign (e.g. a margin below prime). */
export function signedField(fd: FormData, key: string): number | null {
  return parseAmount(textField(fd, key))
}

export function parseAmount(raw: string): number | null {
  let s = raw.replace(/[R\s\u00a0\u202f]/gi, '')
  if (!s) return null
  // A lone comma is a decimal comma ("1234,50") unless it groups thousands ("1,234").
  if (s.includes(',') && !s.includes('.') && !/^-?\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(',', '.')
  s = s.replace(/,/g, '')
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/** 0–100, null when blank, 'invalid' when out of range. */
export function pctField(fd: FormData, key: string): number | null | 'invalid' {
  const raw = textField(fd, key)
  if (!raw) return null
  const n = parseAmount(raw.replace('%', ''))
  return n == null || n < 0 || n > 100 ? 'invalid' : n
}

/** YYYY-MM-DD, or null. */
export function dateField(fd: FormData, key: string): string | null {
  const raw = textField(fd, key)
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(Date.parse(raw)) ? raw : null
}
