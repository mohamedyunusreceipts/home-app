import { type NextRequest, NextResponse } from 'next/server'
import { findCarLink, markLinkUsed, sharedCar, type CarLink } from '@/lib/car/link'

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

/** The link this request's key belongs to, or the error to send back. */
async function findLink(request: NextRequest): Promise<CarLink | NextResponse> {
  const link = await findCarLink(/^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1])
  if (link === 'error') return reply({ error: 'Try again later' }, 500)
  return link ?? reply({ error: 'Unauthorized' }, 401)
}

export async function GET(request: NextRequest) {
  const link = await findLink(request)
  if (link instanceof NextResponse) return link
  await markLinkUsed(link)
  return reply(sharedCar(link))
}

export async function POST(request: NextRequest) {
  const link = await findLink(request)
  if (link instanceof NextResponse) return link
  await markLinkUsed(link)

  const result = link.cars.paused ? 'paused' : await readCarNow()
  const latest = await findLink(request)
  if (latest instanceof NextResponse) return latest
  const tried = latest.cars.tried_at
  return reply({
    ...sharedCar(latest),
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
