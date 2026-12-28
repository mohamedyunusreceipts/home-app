import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { ago, chargingText, km, needsAttention, percent, type CarReading } from '@/lib/car/reading'

/** The car at a glance on Today. Nothing shows if no car is connected. */
export async function CarCard({ householdId }: { householdId: string }) {
  const supabase = await createClient()
  const { data: car } = await supabase
    .from('cars')
    .select('name, reading, read_at')
    .eq('household_id', householdId)
    .maybeSingle<{ name: string; reading: CarReading | null; read_at: string | null }>()
  if (!car?.reading || !car.read_at) return null
  const r = car.reading
  const attention = needsAttention(r)

  return (
    <Link href="/car" className="mt-4 block rounded-[18px] border border-cream-300 bg-cream-50 px-4 py-3.5 hover:bg-cream-100">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-semibold text-sage-600">{car.name}</span>
        <span className="shrink-0 text-[12.5px] text-[#8a7163]">{ago(car.read_at)}</span>
      </span>
      <span className="mt-1 block text-[15.5px] font-semibold text-terracotta-900">
        Battery {percent(r.battery)} · Fuel {percent(r.fuel)} · {km(r.range_km)}
      </span>
      {r.charging === 'charging' ? <span className="mt-1 block text-[13.5px] text-[#6B5547]">{chargingText(r)}</span> : null}
      {attention.length ? (
        <span className="mt-1 block text-[13.5px] font-semibold text-[#8A5A0B]">{attention.join('. ')}</span>
      ) : null}
    </Link>
  )
}
