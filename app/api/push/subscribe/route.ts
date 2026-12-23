import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { adminClient } from '@/lib/notifications/notify'

/**
 * POST /api/push/subscribe
 *
 * Auth-gated. Upserts the caller's Web Push subscription, keyed by `endpoint`
 * (unique). `user_id` is taken from the session — never from the request body.
 *
 * Body: a serialized PushSubscription, i.e.
 *   { endpoint: string, keys: { p256dh: string, auth: string } }
 */

export const runtime = 'nodejs'

interface SubscribeBody {
  endpoint?: unknown
  keys?: { p256dh?: unknown; auth?: unknown }
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  let body: SubscribeBody
  try {
    body = (await request.json()) as SubscribeBody
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const endpoint = body.endpoint
  const p256dh = body.keys?.p256dh
  const auth = body.keys?.auth
  if (
    typeof endpoint !== 'string' ||
    typeof p256dh !== 'string' ||
    typeof auth !== 'string'
  ) {
    return NextResponse.json(
      { error: 'Expected { endpoint, keys: { p256dh, auth } }' },
      { status: 400 },
    )
  }

  // Upsert by endpoint (unique). Uses the service role because the row may still
  // belong to whoever signed in on this device before, which RLS would block;
  // the owner always comes from the session.
  const { error } = await adminClient()
    .from('push_subscriptions')
    .upsert(
      {
        user_id: user.id,
        endpoint,
        p256dh,
        auth,
        device_label: deviceLabel(request.headers.get('user-agent') ?? ''),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'endpoint' },
    )

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true }, { status: 201 })
}

/** "Android phone", "iPhone", "Windows computer" — enough to recognise a device. */
function deviceLabel(ua: string): string {
  if (/iPhone/i.test(ua)) return 'iPhone'
  if (/iPad/i.test(ua)) return 'iPad'
  if (/Android/i.test(ua)) return /Mobile/i.test(ua) ? 'Android phone' : 'Android tablet'
  if (/Windows/i.test(ua)) return 'Windows computer'
  if (/Mac OS X/i.test(ua)) return 'Mac'
  return 'Other device'
}
