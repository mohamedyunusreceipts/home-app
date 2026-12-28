import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateKeyPairSync, randomUUID, sign, type KeyObject } from 'node:crypto'
import { createServerClient } from '@supabase/ssr'

/** The session is checked here, not by the auth server, so forgeries must fail. */
const kid = randomUUID()
const real = generateKeyPairSync('ec', { namedCurve: 'P-256' })
const forged = generateKeyPairSync('ec', { namedCurve: 'P-256' })
let cookie: { name: string; value: string }[] = []
const asked: string[] = []

const answer = async (input: RequestInfo | URL) => {
  const url = String(input instanceof Request ? input.url : input)
  asked.push(new URL(url).pathname)
  return url.includes('jwks.json')
    ? Response.json({ keys: [{ ...real.publicKey.export({ format: 'jwk' }), kid, alg: 'ES256', use: 'sig', key_ops: ['verify'] }] })
    : Response.json({ code: 'refused', message: 'refused' }, { status: 401 })
}
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () =>
    createServerClient('https://abc.supabase.co', 'anon', {
      global: { fetch: answer as typeof fetch },
      cookies: { getAll: () => cookie, setAll: () => {} },
    }),
}))

const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url')
function signIn(key: KeyObject, expiresIn = 3600) {
  const exp = Math.floor(Date.now() / 1000) + expiresIn
  const head = `${b64({ alg: 'ES256', kid, typ: 'JWT' })}.${b64({ sub: 'user-1', email: 'a@b.c', exp, role: 'authenticated' })}`
  const token = `${head}.${sign('sha256', Buffer.from(head), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`
  const session = { access_token: token, refresh_token: 'r', expires_at: exp, expires_in: expiresIn, token_type: 'bearer', user: { id: 'someone-else' } }
  cookie = [{ name: 'sb-abc-auth-token', value: `base64-${b64(session)}` }]
}

describe('getCurrentUser', () => {
  beforeEach(() => {
    cookie = []
    asked.length = 0
  })
  const current = async () => (await import('@/lib/auth/current-user')).getCurrentUser()

  it('accepts a properly signed session without asking the auth server', async () => {
    signIn(real.privateKey)
    expect(await current()).toEqual({ id: 'user-1', email: 'a@b.c' })
    expect(asked.filter((p) => !p.includes('jwks'))).toEqual([])
  })
  it('refuses a forged session', async () => {
    signIn(forged.privateKey)
    expect(await current()).toBeNull()
  })
  it('refuses an expired session that cannot be renewed', async () => {
    signIn(real.privateKey, -60)
    expect(await current()).toBeNull()
  })
  it('returns null when signed out', async () => {
    expect(await current()).toBeNull()
  })
})
