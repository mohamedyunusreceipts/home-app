import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { hashLinkKey, newLinkKey } from '@/lib/car/link-key'

const key = newLinkKey()
const car = { name: 'Car', reading: null, read_at: null, tried_at: '2027-01-10T12:00:00Z', paused: false, location_on: true, car_locations: { latitude: 1, longitude: 2, located_at: 'x' } }
let withLocation = false
vi.mock('@/lib/notifications/notify', () => ({
  adminClient: () => ({
    from: () => ({
      select: () => ({ eq: (_: string, hash: string) => ({ maybeSingle: async () => ({ data: hash === hashLinkKey(key) ? { id: 'l', with_location: withLocation, cars: car } : null, error: null }) }) }),
      update: () => ({ eq: async () => ({}) }),
    }),
  }),
}))
import { GET, POST } from '@/app/api/car/route'

const ask = (k = key) => new NextRequest('https://evil.example/api/car', { method: 'POST', headers: { authorization: `Bearer ${k}` } })
const sync = vi.fn()

describe('car link', () => {
  beforeEach(() => {
    sync.mockReset()
    vi.stubGlobal('fetch', sync)
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'home.example')
    vi.stubEnv('CRON_SECRET', 's')
    car.paused = false
    withLocation = false
  })

  it('refuses a wrong key without contacting the car', async () => {
    expect((await POST(ask(newLinkKey()))).status).toBe(401)
    expect(sync).not.toHaveBeenCalled()
  })
  it('never contacts the car on GET, and hides location unless the link allows it', async () => {
    expect((await (await GET(ask())).json()).location).toBeNull()
    withLocation = true
    expect((await (await GET(ask())).json()).location).toMatchObject({ latitude: 1 })
    expect(sync).not.toHaveBeenCalled()
  })
  it.each([
    [{ checked: true, ok: true }, 'done'],
    [{ checked: false }, 'too_soon'],
    [{ checked: true, ok: false }, 'failed'],
  ])('refreshes: %o is %s', async (answer, refresh) => {
    sync.mockResolvedValue(Response.json(answer))
    expect(await (await POST(ask())).json()).toMatchObject({ refresh, next_refresh_at: '2027-01-10T12:05:00.000Z' })
    expect(sync.mock.calls[0]?.[0]).toBe('https://home.example/api/car-sync') // the secret only goes home
  })
  it('does not ask while checks are paused, and survives a failure', async () => {
    sync.mockRejectedValue(new Error('down'))
    expect((await (await POST(ask())).json()).refresh).toBe('failed')
    sync.mockReset()
    car.paused = true
    expect((await (await POST(ask())).json()).refresh).toBe('paused')
    expect(sync).not.toHaveBeenCalled()
  })
})
