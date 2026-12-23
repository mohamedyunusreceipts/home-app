// Month-by-month bond ledger for a couple sharing an access bond.
//
// Pure and unrounded (round only for display), mirroring the household workbook:
// interest = opening balance x annual rate / 12, extras count in the month they
// fall in, and anything dated before the first instalment counts in month 1.
// 'a' and 'b' are the two partners.

export type ExtraMode = 'term_fixed' | 'instalment_fixed'
export type AccessRule = 'extras_less_interest' | 'extras_only' | 'bank_share'

/** Money moved on a date; positive = into the bond, negative = withdrawn. */
export interface LedgerExtra {
  date: string // YYYY-MM-DD
  a: number
  b: number
}

export interface LedgerInput {
  principal: number
  /** First instalment month, YYYY-MM-DD (any day; the 1st is used). */
  startDate: string
  termMonths: number
  /** Annual % at the start, e.g. 8.75. */
  startRate: number
  /** Later rates (annual %, already including any margin). */
  rateChanges: { effectiveOn: string; annualRate: number }[]
  adminFee: number
  /** Partner A's share of the normal instalment, 0..1. */
  shareA: number
  extraMode: ExtraMode
  accessRule: AccessRule
  recurringExtraA: number
  recurringExtraB: number
  extras: LedgerExtra[]
}

export interface Pair {
  a: number
  b: number
}

export interface LedgerMonth {
  index: number // 1-based
  month: string // YYYY-MM-01
  rate: number
  opening: number
  interest: number
  /** Normal instalment, excluding the bank fee. */
  instalment: number
  fee: number
  normal: Pair // instalment + fee, per partner
  extras: Pair
  closing: number
  scheduledInstalment: number
  scheduledInterest: number
  scheduledClosing: number
  /** Original schedule less actual balance: what the bank lets you redraw. */
  redraw: number
  cumNormal: Pair
  cumExtras: Pair
  cumInterest: number
  cumFees: number
  cumPaid: number
}

const CENT = 0.01

/** Standard annuity instalment; 0% is handled. */
export function annuity(balance: number, annualRate: number, months: number): number {
  const r = annualRate / 1200
  if (r === 0) return balance / months
  return (balance * r) / (1 - Math.pow(1 + r, -months))
}

/** Add n months to a YYYY-MM-DD date, returning the 1st of that month. */
export function addMonths(date: string, n: number): string {
  const [y, m] = date.split('-').map(Number) as [number, number]
  const total = y * 12 + (m - 1) + n
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}-01`
}

/** Whole months from one date's month to another's. */
export function monthsBetween(from: string, to: string): number {
  const [y1, m1] = from.split('-').map(Number) as [number, number]
  const [y2, m2] = to.split('-').map(Number) as [number, number]
  return (y2 - y1) * 12 + (m2 - m1)
}

function rateFor(month: string, input: LedgerInput): number {
  let rate = input.startRate
  let latest = ''
  for (const c of input.rateChanges) {
    if (c.effectiveOn <= month && c.effectiveOn > latest) {
      latest = c.effectiveOn
      rate = c.annualRate
    }
  }
  return rate
}

export function buildLedger(input: LedgerInput): LedgerMonth[] {
  const start = addMonths(input.startDate, 0)
  const rows: LedgerMonth[] = []
  let balance = input.principal
  let scheduled = input.principal
  const cumNormal: Pair = { a: 0, b: 0 }
  const cumExtras: Pair = { a: 0, b: 0 }
  let cumInterest = 0
  let cumFees = 0
  let cumPaid = 0

  for (let i = 1; i <= input.termMonths; i++) {
    const month = addMonths(start, i - 1)
    const nextMonth = addMonths(start, i)
    const left = input.termMonths - i + 1
    const rate = rateFor(month, input)
    const last = i === input.termMonths

    const scheduledInterest = (scheduled * rate) / 1200
    const scheduledInstalment =
      scheduled < CENT ? 0 : last ? scheduled + scheduledInterest : annuity(scheduled, rate, left)

    const live = balance >= CENT
    const interest = live ? (balance * rate) / 1200 : 0
    let instalment = 0
    if (live) {
      const target = last
        ? balance + interest
        : input.extraMode === 'instalment_fixed'
          ? scheduledInstalment
          : annuity(balance, rate, left)
      instalment = Math.min(target, balance + interest)
    }
    const fee = live ? input.adminFee : 0

    const extras: Pair = {
      a: live ? input.recurringExtraA : 0,
      b: live ? input.recurringExtraB : 0,
    }
    for (const e of input.extras) {
      const inMonth = e.date < nextMonth && (i === 1 || e.date >= month)
      if (inMonth) {
        extras.a += e.a
        extras.b += e.b
      }
    }

    const normal: Pair = { a: (instalment + fee) * input.shareA, b: 0 }
    normal.b = instalment + fee - normal.a
    const opening = balance
    balance = Math.max(0, balance + interest - instalment - extras.a - extras.b)
    scheduled = Math.max(0, scheduled + scheduledInterest - scheduledInstalment)

    cumNormal.a += normal.a
    cumNormal.b += normal.b
    cumExtras.a += extras.a
    cumExtras.b += extras.b
    cumInterest += interest
    cumFees += fee
    cumPaid += instalment + fee + extras.a + extras.b

    rows.push({
      index: i,
      month,
      rate,
      opening,
      interest,
      instalment,
      fee,
      normal,
      extras,
      closing: balance,
      scheduledInstalment,
      scheduledInterest,
      scheduledClosing: scheduled,
      redraw: Math.max(0, scheduled - balance),
      cumNormal: { ...cumNormal },
      cumExtras: { ...cumExtras },
      cumInterest,
      cumFees,
      cumPaid,
    })
  }
  return rows
}

/** Interest and fees as a share of all money paid in so far (0..1). */
export function interestShare(row: LedgerMonth): number {
  return row.cumPaid > 0 ? (row.cumInterest + row.cumFees) / row.cumPaid : 0
}

/** What each partner can take out, never more than the bank has available. */
export function accessible(row: LedgerMonth, rule: AccessRule): Pair {
  const a = Math.max(0, row.cumExtras.a)
  const b = Math.max(0, row.cumExtras.b)
  const cap = (n: number) => Math.min(row.redraw, n)
  if (rule === 'extras_only') return { a: cap(a), b: cap(b) }
  if (rule === 'bank_share') {
    if (a + b === 0) return { a: 0, b: 0 }
    return { a: (row.redraw * a) / (a + b), b: (row.redraw * b) / (a + b) }
  }
  const keep = 1 - interestShare(row)
  return { a: cap(a * keep), b: cap(b * keep) }
}

export interface Milestone {
  label: string
  month: string | null
  reached: boolean
}

export interface BondSummary {
  /** Has the first instalment month arrived? */
  started: boolean
  /** The ledger month being reported (month 1 until the bond starts). */
  now: LedgerMonth
  paidOffMonth: string | null
  totalInterest: number
  interestSaved: number
  milestones: Milestone[]
}

/** Summarise the ledger as at `today` (YYYY-MM-DD). */
export function summarise(rows: LedgerMonth[], principal: number, today: string): BondSummary {
  const first = rows[0]!
  const offset = monthsBetween(first.month, today)
  const now = rows[Math.min(rows.length - 1, Math.max(0, offset))]!
  const started = today >= first.month
  const monthBelow = (limit: number) => rows.find((r) => r.closing <= limit + CENT / 2)?.month ?? null
  const mk = (label: string, limit: number): Milestone => {
    const month = monthBelow(limit)
    return { label, month, reached: started && month !== null && month <= now.month }
  }
  return {
    started,
    now,
    paidOffMonth: monthBelow(0),
    totalInterest: rows.reduce((s, r) => s + r.interest, 0),
    interestSaved: rows.reduce((s, r) => s + r.scheduledInterest - r.interest, 0),
    milestones: [
      mk('Below 75% owed', principal * 0.75),
      mk('Below 50% owed', principal * 0.5),
      mk('Below 25% owed', principal * 0.25),
      mk('Paid off', 0),
    ],
  }
}
