import { NextResponse } from 'next/server'
import { carCard, noKeyCard } from '@/lib/car/card-text'
import { findCarLink, markLinkUsed, sharedCar } from '@/lib/car/link'

/**
 * POST /api/car/card — the last saved reading as text, for a dashboard card that
 * can only send a JSON body: { "key": "car_…" }. Never contacts the car. A wrong
 * or switched-off key gets 200 with a "Not connected" card, because after an
 * error the glasses would keep showing the car's last figures.
 */

export const dynamic = 'force-dynamic'

const HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
  'Cache-Control': 'no-store',
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: HEADERS })
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null)
  const key = body && typeof body === 'object' && 'key' in body ? body.key : null
  const link = await findCarLink(key)
  if (link === 'error') return NextResponse.json({ error: 'Try again later' }, { status: 500, headers: HEADERS })
  if (!link) return NextResponse.json(noKeyCard(), { headers: HEADERS })
  await markLinkUsed(link)
  return NextResponse.json(carCard(sharedCar(link)), { headers: HEADERS })
}
