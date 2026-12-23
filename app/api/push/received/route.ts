import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/**
 * POST /api/push/received { endpoint } — the service worker's receipt that a
 * push actually arrived, so "sent" and "delivered" can be told apart. RLS limits
 * it to the caller's own devices.
 */

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const { endpoint } = (await request.json().catch(() => ({}))) as { endpoint?: unknown }
  if (typeof endpoint !== 'string') return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  await supabase
    .from('push_subscriptions')
    .update({ last_received_at: new Date().toISOString() })
    .eq('endpoint', endpoint)
    .eq('user_id', user.id)
  return new NextResponse(null, { status: 204 })
}
