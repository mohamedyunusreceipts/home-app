import { type NextRequest, NextResponse } from 'next/server'
import { adminClient } from '@/lib/notifications/notify'
import { hashLinkKey } from '@/lib/car/link-key'
import { isStale, type CarReading } from '@/lib/car/reading'

/**
 * The latest car reading for a private link, e.g. smart glasses. Send the key as
 * "Authorization: Bearer car_…".
 *   GET  returns what was last saved and never contacts the car.
 *   POST reads the car first, at most once every few minutes (a refresh button).
 * Neither can control the car. Any site may call it, because the key (not a
 * cookie) is what grants access.
 */

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const REFRESH_GAP_MS = 5 * 60_000 // keep in step with api/car-sync.py

const HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization',
  'Access-Control-Max-Age': '86400',
  'Cache-Control': 'no-store',
}

const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: HEADERS })

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: HEADERS })
}

interface LinkRow {
  id: string
  with_location: boolean
  cars: {
    name: string
    reading: CarReading | null
    read_at: string | null
    tried_at: string | null
    paused: boolean
    location_on: boolean
    car_locations: { latitude: number; longitude: number; located_at: string } | null
  }
}

/** The link this request's key belongs to, or the error to send back. */
async function findLink(request: NextRequest): Promise<LinkRow | NextResponse> {
  const key = /^Bearer (car_[\w-]{43})$/.exec(request.headers.get('authorization') ?? '')?.[1]
  if (!key) return reply({ error: 'Unauthorized' }, 401)
  const { data: link, error } = await adminClient()
    .from('car_links')
    .select('id, with_location, cars ( name, reading, read_at, tried_at, paused, location_on, car_locations ( latitude, longitude, located_at ) )')
    .eq('key_hash', hashLinkKey(key))
    .maybeSingle<LinkRow>()
  if (error) {
    console.error('[car] link lookup failed:', error.message)
    return reply({ error: 'Try again later' }, 500)
  }
  return link ?? reply({ error: 'Unauthorized' }, 401)
}

const body = ({ cars: car, with_location }: LinkRow) => ({
  name: car.name,
  read_at: car.read_at,
  stale: isStale(car.read_at),
  reading: car.reading,
  location: with_location && car.location_on ? car.car_locations : null,
})

const markUsed = (link: LinkRow) =>
  adminClient().from('car_links').update({ last_used_at: new Date().toISOString() }).eq('id', link.id)

export async function GET(request: NextRequest) {
  const link = await findLink(request)
  if (link instanceof NextResponse) return link
  await markUsed(link)
  return reply(body(link))
}

export async function POST(request: NextRequest) {
  const link = await findLink(request)
  if (link instanceof NextResponse) return link
  await markUsed(link)

  const result = link.cars.paused ? 'paused' : await readCarNow()
  const latest = await findLink(request)
  if (latest instanceof NextResponse) return latest
  const tried = latest.cars.tried_at
  return reply({
    ...body(latest),
    refresh: latest.cars.paused ? 'paused' : result,
    next_refresh_at: tried ? new Date(Date.parse(tried) + REFRESH_GAP_MS).toISOString() : null,
  })
}

async function readCarNow(): Promise<'done' | 'too_soon' | 'failed'> {
  // The address comes from Vercel, never the request, because the secret goes with it.
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const secret = process.env.CRON_SECRET
  if (!host || !secret) return 'failed'
  try {
    const res = await fetch(`https://${host}/api/car-sync`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}`, 'X-Car-Refresh': '1' },
      cache: 'no-store',
      signal: AbortSignal.timeout(50_000),
    })
    if (!res.ok) return 'failed'
    const { checked, ok } = (await res.json()) as { checked: boolean; ok?: boolean }
    return checked ? (ok ? 'done' : 'failed') : 'too_soon'
  } catch (err) {
    console.error('[car] refresh failed:', err instanceof Error ? err.name : 'unknown')
    return 'failed'
  }
}
