import { daysUntil } from './format'

/**
 * Focus Timeline expiry pill — a two-line "N / days" badge used by the Vault
 * "Coming up" list. Amber (terracotta-600 on terracotta-50/100 ring) when the
 * date is near (≤~30 days); sage otherwise. Past dates read "Expired" (or
 * `pastLabel`) in red. Renders nothing when there is no date.
 *
 * Per handoff §8: amber #974F38 on #FBF2EE / #F4DDD2 ring when ≤~30 days,
 * sage #5F8160 on #F1F5F1 / #DCE7DC ring otherwise.
 */
export function ExpiryBadge({
  date,
  pastLabel = 'Expired',
}: {
  date: string | null | undefined
  pastLabel?: string
}) {
  const days = daysUntil(date)
  if (days == null) return null

  const overdue = days < 0
  const palette = overdue
    ? { fg: '#A63D2F', bg: '#FBE7E2', ring: '#E5B5AB' }
    : days <= 30
    ? { fg: '#974F38', bg: '#FBF2EE', ring: '#F4DDD2' }
    : { fg: '#5F8160', bg: '#F1F5F1', ring: '#DCE7DC' }

  // Past dates collapse to a single label; otherwise show the day count.
  const top = overdue ? pastLabel : days === 0 ? 'today' : String(days)
  const bottom = overdue ? '' : days === 0 ? '' : days === 1 ? 'day' : 'days'

  return (
    <span
      className="inline-flex shrink-0 flex-col items-center justify-center rounded-full px-2.5 py-1 text-center leading-none"
      style={{
        color: palette.fg,
        background: palette.bg,
        border: `1px solid ${palette.ring}`,
        minWidth: 46,
      }}
    >
      <span className="text-[13px] font-semibold">{top}</span>
      {bottom && <span className="text-[10px] font-medium">{bottom}</span>}
    </span>
  )
}
