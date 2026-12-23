import webpush, { WebPushError } from 'web-push'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Web Push delivery via the `web-push` library.
 *
 * VAPID config is read from the environment AT CALL TIME (not at module load),
 * so the same module works in tests that set keys per-suite and in serverless
 * cold starts where env is injected late:
 *   - VAPID_PUBLIC_KEY
 *   - VAPID_PRIVATE_KEY
 *   - VAPID_SUBJECT      (e.g. "mailto:you@example.com")
 *
 * CLIENT NOTE: to subscribe in the browser you also need the public key on the
 * client. Expose it as `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and read it client-side
 * via `process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY`. It must equal VAPID_PUBLIC_KEY.
 *
 * Behaviour when unconfigured: `sendPushToUser` is a NO-OP and logs a warning
 * (it does not throw). This keeps notification creation working in dev/CI where
 * push is not set up — the in-app notification still lands; only the push fan-out
 * is skipped.
 */

export interface PushPayload {
  title: string
  body?: string
  link?: string
  /** Optional notification tag for client-side de-duplication. */
  tag?: string
}

export interface PushOptions {
  /** Seconds the push service may hold the message while a phone is offline. */
  ttl?: number
}

/** A day: long enough for a phone that was off, short enough not to be stale. */
const DEFAULT_TTL = 24 * 60 * 60

interface SubscriptionRow {
  id: string
  endpoint: string
  p256dh: string
  auth: string
}

interface VapidConfig {
  publicKey: string
  privateKey: string
  subject: string
}

/** Read + validate VAPID config from env. Returns null if not fully configured. */
function readVapidConfig(): VapidConfig | null {
  const publicKey = process.env.VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  const subject = process.env.VAPID_SUBJECT
  if (!publicKey || !privateKey || !subject) return null
  return { publicKey, privateKey, subject }
}

export interface SendPushResult {
  /** Total subscriptions attempted. */
  attempted: number
  /** Successfully delivered. */
  sent: number
  /** Endpoints pruned because the push service reported them gone (404/410). */
  pruned: number
  /** True when VAPID was not configured and the whole call was skipped. */
  skipped: boolean
  /** One reason per device that could not be reached. */
  errors: string[]
}

/**
 * Send `payload` to every push subscription belonging to `userId`, pruning any
 * subscription the push service reports as gone (HTTP 404 / 410).
 *
 * `supabase` must be authorised to read/delete the target user's
 * `push_subscriptions` rows (the user's own session, or a service-role client
 * for server-side fan-out).
 */
export async function sendPushToUser(
  supabase: SupabaseClient,
  userId: string,
  payload: PushPayload,
  options: PushOptions = {},
): Promise<SendPushResult> {
  const vapid = readVapidConfig()
  if (!vapid) {
    console.warn(
      '[push] VAPID not configured (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT); skipping push send.',
    )
    return { attempted: 0, sent: 0, pruned: 0, skipped: true, errors: ['Push is not configured.'] }
  }

  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey)

  const { data: subscriptions, error } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('user_id', userId)
    .returns<SubscriptionRow[]>()

  if (error) {
    throw new Error(`sendPushToUser: failed to load subscriptions: ${error.message}`)
  }

  const subs = subscriptions ?? []
  const serialized = JSON.stringify(payload)
  const deadIds: string[] = []
  const errors: string[] = []
  let sent = 0

  // urgency 'high' matters: at the default, Android batches messages while the
  // phone is asleep and delivers them minutes to hours late.
  const sendOptions = { urgency: 'high' as const, TTL: options.ttl ?? DEFAULT_TTL, timeout: 10_000 }

  await Promise.all(
    subs.map(async (sub) => {
      const target = { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }
      let failure: unknown = null
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          await webpush.sendNotification(target, serialized, sendOptions)
          failure = null
          break
        } catch (err) {
          failure = err
          if (!isTransient(err)) break
        }
      }

      const now = new Date().toISOString()
      if (failure === null) {
        sent += 1
        await supabase
          .from('push_subscriptions')
          .update({ last_success_at: now, last_error: null })
          .eq('id', sub.id)
        return
      }
      // 404 / 410 → subscription is permanently gone; prune it.
      const status = failure instanceof WebPushError ? failure.statusCode : null
      if (status === 404 || status === 410) {
        deadIds.push(sub.id)
        errors.push('This device is no longer registered.')
        return
      }
      const reason = status
        ? `Push service replied ${status}`
        : failure instanceof Error
          ? failure.message
          : String(failure)
      errors.push(reason)
      console.warn(`[push] send failed for subscription ${sub.id}: ${reason}`)
      await supabase
        .from('push_subscriptions')
        .update({ last_failure_at: now, last_error: reason.slice(0, 300) })
        .eq('id', sub.id)
    }),
  )

  if (deadIds.length > 0) {
    const { error: delError } = await supabase
      .from('push_subscriptions')
      .delete()
      .in('id', deadIds)
    if (delError) {
      console.warn(`[push] failed to prune dead subscriptions: ${delError.message}`)
    }
  }

  return {
    attempted: subs.length,
    sent,
    pruned: deadIds.length,
    skipped: false,
    errors,
  }
}

/** Worth one more try: network trouble, rate limiting, or a push-service outage. */
function isTransient(err: unknown): boolean {
  if (!(err instanceof WebPushError)) return true
  return err.statusCode === 429 || err.statusCode >= 500
}
