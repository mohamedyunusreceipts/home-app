// Send a notification to anyone in the household (server only).
//
// A signed-in user's own database client can't see a partner's devices or write
// to their inbox, so this uses the service role. Callers must already have
// checked that the recipient belongs to the caller's household.

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from '@/lib/env'
import { createNotification } from './index'
import { sendPushToUser, type SendPushResult } from './push'

export type NotifyTopic = 'salaah' | 'mba' | 'money' | 'partner'

export function adminClient(): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

/** Has this person switched the topic off? Defaults to on. */
export async function wantsTopic(
  admin: SupabaseClient,
  userId: string,
  topic: NotifyTopic,
): Promise<boolean> {
  const { data } = await admin
    .from('notification_prefs')
    .select('salaah, mba, money, partner')
    .eq('user_id', userId)
    .maybeSingle<Record<NotifyTopic, boolean>>()
  return data?.[topic] !== false
}

/**
 * Put a notification in someone's inbox and push it to their devices. The inbox
 * copy is written first, so a missed push can always be found in the app.
 */
export async function notifyUser(
  admin: SupabaseClient,
  input: {
    householdId: string
    userId: string
    topic: NotifyTopic
    title: string
    body: string
    link: string
    tag: string
    ttl?: number
  },
): Promise<SendPushResult | null> {
  if (!(await wantsTopic(admin, input.userId, input.topic))) return null
  await createNotification(admin, {
    householdId: input.householdId,
    userId: input.userId,
    kind: input.topic,
    title: input.title,
    body: input.body,
    link: input.link,
  })
  return sendPushToUser(
    admin,
    input.userId,
    { title: input.title, body: input.body, link: input.link, tag: input.tag },
    { ttl: input.ttl },
  )
}
