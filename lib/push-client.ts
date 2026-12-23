// Browser side of Web Push: is it possible here, is it on, and keeping the
// server's copy of this device's subscription correct.

export type PushStatus =
  | 'on'
  | 'off'
  | 'blocked' // the person said no in the browser or phone settings
  | 'needs-install' // iPhone/iPad: only works from the Home Screen app
  | 'unsupported'

const OFF_KEY = 'home:push-off'

function flag(): boolean {
  try {
    return window.localStorage.getItem(OFF_KEY) === '1'
  } catch {
    return false
  }
}

function setFlag(off: boolean) {
  try {
    if (off) window.localStorage.setItem(OFF_KEY, '1')
    else window.localStorage.removeItem(OFF_KEY)
  } catch {
    // Private mode: worst case we offer to turn push on again.
  }
}

export function isIos(): boolean {
  const ua = navigator.userAgent
  return /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)
}

function supported(): boolean {
  return 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window
}

/** base64url VAPID key → the bytes pushManager wants. */
function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4))
    .replace(/-/g, '+')
    .replace(/_/g, '/')
  const raw = window.atob(base64)
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

function sameKey(sub: PushSubscription, key: Uint8Array): boolean {
  const have = sub.options?.applicationServerKey
  if (!have) return true // not exposed by this browser; assume it matches
  const bytes = new Uint8Array(have)
  return bytes.length === key.length && bytes.every((b, i) => b === key[i])
}

/** Make sure this device has a valid subscription and the server knows about it. */
async function ensureSubscribed(): Promise<void> {
  const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  if (!vapid) throw new Error('Push is not set up on the server.')
  const key = keyBytes(vapid)
  const reg = await navigator.serviceWorker.ready
  let sub = await reg.pushManager.getSubscription()
  if (sub && !sameKey(sub, key)) {
    await sub.unsubscribe()
    sub = null
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  const res = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sub.toJSON()),
  })
  if (!res.ok) throw new Error(`The server could not save this device (${res.status}).`)
}

/**
 * Work out the state and repair it on the way. Permission is only ever granted
 * through our own switch, so "granted, not switched off" means it should be on —
 * even if the browser has quietly dropped the subscription since.
 */
export async function syncPush(): Promise<PushStatus> {
  if (!supported()) return isIos() ? 'needs-install' : 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  if (Notification.permission !== 'granted' || flag()) return 'off'
  await ensureSubscribed()
  return 'on'
}

/** Must be called from a tap: browsers only show the permission prompt then. */
export async function turnPushOn(): Promise<PushStatus> {
  if (!supported()) return isIos() ? 'needs-install' : 'unsupported'
  const permission = await Notification.requestPermission()
  if (permission === 'denied') return 'blocked'
  if (permission !== 'granted') return 'off'
  setFlag(false)
  await ensureSubscribed()
  return 'on'
}

export async function turnPushOff(): Promise<PushStatus> {
  setFlag(true)
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.getSubscription()
  if (sub) {
    await fetch('/api/push/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: sub.endpoint }),
    })
    await sub.unsubscribe()
  }
  return 'off'
}
