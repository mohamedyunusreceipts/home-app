import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendPushToUser } from '@/lib/notifications/push'

/** POST /api/push/test — send a test notification to the caller's own devices. */

export const runtime = 'nodejs'

export async function POST() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

  const result = await sendPushToUser(
    supabase,
    user.id,
    {
      title: 'It works!',
      body: 'Notifications are reaching this phone.',
      link: '/settings',
      tag: `test-${Date.now()}`,
    },
    { ttl: 120 },
  )
  return NextResponse.json(result)
}
