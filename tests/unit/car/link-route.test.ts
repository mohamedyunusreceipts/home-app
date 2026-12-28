import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { carCard } from '@/lib/car/card-text'
import { hashLinkKey, newLinkKey } from '@/lib/car/link-key'

const key = newLinkKey()
const car = { name: 'Car', reading: null, read_at: null, tried_at: '2027-01-10T12:00:00Z', paused: false, location_on: true, car_locations: { latitude: 1, longitude: 2, located_at: 'x' } }
let withLocation = false
let down = false
vi.mock('@/lib/notifications/notify', () => ({
  adminClient: () => ({
    from: () => ({
      select: () => ({ eq: (_: string, hash: string) => ({ maybeSingle: async () => ({ data: hash === hashLinkKey(key) ? { id: 'l', with_location: withLocation, cars: car } : null, error: down ? { message: 'down' } : null }) }) }),
      update: () => ({ eq: async () => ({}) }),
    }),
  }),
}))
import { GET, POST } from '@/app/api/car/route'
import { POST as CARD } from '@/app/api/car/card/route'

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

describe('car card for the glasses', () => {
  const card = (body: string) => CARD(new Request('https://home.example/api/car/card', { method: 'POST', body }))
  beforeEach(() => {
    sync.mockReset()
    vi.stubGlobal('fetch', sync)
    down = false
  })

  it('gives text without the location, and never contacts the car', async () => {
    withLocation = true
    car.car_locations.latitude = -12.345
    const res = await card(JSON.stringify({ key }))
    const text = await res.text()
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(JSON.parse(text)).toMatchObject({ head: 'Car', card1: 'Not read yet' })
    expect(text).not.toContain('12.345')
    expect(sync).not.toHaveBeenCalled()
  })
  it.each([JSON.stringify({ key: newLinkKey() }), JSON.stringify({ key: 5 }), '{}', 'null', 'not json', ''])(
    'answers 200 with "Not connected" for a bad key: %s',
    async (body) => {
      const res = await card(body)
      expect(res.status).toBe(200)
      expect(await res.json()).toMatchObject({ head: 'My Car', card1: 'Not connected' })
    },
  )
  it('answers 500 when Home itself has trouble', async () => {
    down = true
    expect((await card(JSON.stringify({ key }))).status).toBe(500)
  })
  it('adds the air line only when the car sends those values', () => {
    const open4 = (reading: object) => carCard({ name: 'Car', reading }).open4
    expect(open4({ inside_temp: null, outside_temp: 31, aircon_on: true, aircon_temp: 21 })).toBe('Inside -   Outside 31°C   Aircon on at 21°C')
    expect(open4({ inside_temp: 24 })).toBe('')
  })
})
