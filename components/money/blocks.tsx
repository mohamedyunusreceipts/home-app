// Server-safe display blocks for the Money and Bond screens.

import Link from 'next/link'
import type { ReactNode } from 'react'

export function Panel({
  title,
  aside,
  children,
}: {
  title?: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-[20px] border border-cream-300 bg-cream-50 p-[18px]">
      {title ? (
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-[17px] font-semibold text-terracotta-900">{title}</h2>
          {aside ? <span className="shrink-0 text-[13px] text-[#8a7163]">{aside}</span> : null}
        </div>
      ) : null}
      {children}
    </section>
  )
}

export function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-[16px] border border-cream-300 bg-cream-50 px-4 py-3.5">
      <p className="text-[12px] font-medium text-[#8a7163]">{label}</p>
      <p className="mt-1 font-serif text-[clamp(17px,5vw,21px)] leading-tight font-semibold break-words text-terracotta-900 tabular-nums">
        {value}
      </p>
      {note ? <p className="mt-0.5 text-[12px] text-[#8a7163]">{note}</p> : null}
    </div>
  )
}

/** Label with one figure per partner (and an optional total). */
export function PairTable({
  a,
  b,
  rows,
  showTotal = true,
}: {
  a: string
  b: string
  rows: { label: string; a: string; b: string; total?: string; strong?: boolean }[]
  showTotal?: boolean
}) {
  const cell = 'py-2 pl-2 text-right tabular-nums'
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full text-[13px] text-[#6B5547]">
        <thead>
          <tr className="text-[12px] font-semibold text-terracotta-900">
            <th className="sr-only">Item</th>
            <th className={cell}>{a}</th>
            <th className={cell}>{b}</th>
            {showTotal ? <th className={cell}>Total</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.label}
              className={`border-t border-[#F2EBDF] ${r.strong ? 'font-semibold text-terracotta-900' : ''}`}
            >
              <th scope="row" className="py-2 text-left font-[inherit]">
                {r.label}
              </th>
              <td className={cell}>{r.a}</td>
              <td className={cell}>{r.b}</td>
              {showTotal ? <td className={cell}>{r.total ?? ''}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Two-colour share bar with names and percentages. */
export function ShareBar({ a, b, shareA }: { a: string; b: string; shareA: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, shareA)) * 100)
  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-[#95B695]">
        <div className="h-full border-r-2 border-cream-50 bg-[#C77B5C]" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-[13px] font-semibold">
        <span className="text-terracotta-600">
          {a} {pct}%
        </span>
        <span className="text-sage-600">
          {b} {100 - pct}%
        </span>
      </div>
    </div>
  )
}

export function LinkRow({ href, label, note }: { href: string; label: string; note?: string }) {
  return (
    <Link
      href={href}
      prefetch
      className="flex min-h-[56px] items-center justify-between gap-4 rounded-[16px] border border-cream-300 bg-cream-50 px-[18px] py-3 hover:bg-cream-100"
    >
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold text-terracotta-900">{label}</span>
        {note ? <span className="block text-[13px] text-[#8a7163]">{note}</span> : null}
      </span>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C8B79C" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
        <path d="M9 18l6-6-6-6" />
      </svg>
    </Link>
  )
}

export function Banner({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-[14px] border border-[#EFDDB0] bg-[#FBF3DF] px-4 py-3 text-[13.5px] text-[#6F4E0E]">
      {children}
    </p>
  )
}

export function Page({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen px-[18px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-2xl space-y-3">{children}</div>
    </main>
  )
}
