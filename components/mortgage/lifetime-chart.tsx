import { formatZarRounded } from '@/components/money/format'

/** Balance over the whole bond: your path (solid) against the original plan (dashed). */
export function LifetimeChart({
  points,
  nowMonth,
}: {
  points: { month: string; actual: number; plan: number }[]
  nowMonth: string | null
}) {
  if (points.length < 2) return null
  const W = 640
  const H = 220
  const L = 58
  const B = 24
  const max = Math.max(...points.map((p) => Math.max(p.actual, p.plan))) || 1
  const x = (i: number) => L + (i / (points.length - 1)) * (W - L - 10)
  const y = (v: number) => 10 + (1 - v / max) * (H - B - 10)
  const path = (key: 'actual' | 'plan') =>
    points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p[key]).toFixed(1)}`).join(' ')
  const ticks = [max, max / 2, 0]
  const years = [0, Math.floor((points.length - 1) / 2), points.length - 1]
  const nowIndex = nowMonth ? points.reduce((best, p, i) => (p.month <= nowMonth ? i : best), 0) : null

  return (
    <figure>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`Balance falls from ${formatZarRounded(points[0]!.actual)} to ${formatZarRounded(points.at(-1)!.actual)}`}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - 10} y1={y(t)} y2={y(t)} stroke="#EFE6D5" />
            <text x={L - 8} y={y(t) + 5} textAnchor="end" fontSize="15" fill="#8a7163">
              {t >= 1_000_000 ? `R${(t / 1_000_000).toFixed(1)}m` : `R${Math.round(t / 1000)}k`}
            </text>
          </g>
        ))}
        {years.map((i, n) => (
          <text key={i} x={x(i)} y={H - 4} textAnchor={n === 0 ? 'start' : n === 1 ? 'middle' : 'end'} fontSize="15" fill="#8a7163">
            {points[i]!.month.slice(0, 4)}
          </text>
        ))}
        <path d={path('plan')} fill="none" stroke="#B9A78B" strokeWidth="2.5" strokeDasharray="7 6" />
        <path d={path('actual')} fill="none" stroke="#C77B5C" strokeWidth="3.5" />
        {nowIndex != null ? (
          <circle cx={x(nowIndex)} cy={y(points[nowIndex]!.actual)} r="6" fill="#C77B5C" stroke="#FFFDF9" strokeWidth="2" />
        ) : null}
      </svg>
      <figcaption className="mt-1 flex gap-4 text-[12.5px] text-[#6B5547]">
        <span className="flex items-center gap-1.5">
          <span className="h-[3px] w-5 bg-[#C77B5C]" aria-hidden /> You
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-5 border-t-2 border-dashed border-[#B9A78B]" aria-hidden /> Original plan
        </span>
      </figcaption>
    </figure>
  )
}
