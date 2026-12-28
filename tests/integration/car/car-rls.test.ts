import { beforeEach, describe, expect, it } from 'vitest'
import { NextRequest } from 'next/server'
import { authedClient, createTestUser, resetDatabase, serviceClient } from '@/tests/helpers/supabase'
import { GET } from '@/app/api/car/route'
import { hashLinkKey, newLinkKey } from '@/lib/car/link-key'

/** 0032: a car belongs to one household, and its location to one person. */
describe('car', () => {
  const admin = serviceClient()
  beforeEach(async () => {
    await resetDatabase()
  })

  async function person() {
    const user = await createTestUser()
    return { user, client: await authedClient(user.email, user.password) }
  }

  async function setup() {
    const owner = await person()
    const partner = await person()
    const stranger = await person()
    const { data: household, error } = await owner.client.rpc('create_household', { p_name: 'Test' })
    if (error) throw new Error(error.message)
    const { data: member } = await admin.from('household_members').select('household_id').eq('user_id', owner.user.id).single()
    const householdId = member?.household_id ?? household
    const joined = await admin.from('household_members').insert({ household_id: householdId, user_id: partner.user.id, role: 'partner' })
    if (joined.error) throw new Error(joined.error.message)
    const { data: car, error: e } = await admin
      .from('cars')
      .insert({ household_id: householdId, owner_id: owner.user.id, name: 'Car', reading: { battery: 50 }, read_at: new Date().toISOString(), location_on: true })
      .select('id')
      .single()
    if (e) throw new Error(e.message)
    await admin.from('car_locations').insert({ car_id: car!.id, owner_id: owner.user.id, latitude: 1, longitude: 2, located_at: new Date().toISOString() })
    await admin.from('car_sessions').insert({ car_id: car!.id, session: { sign_token: 'x' } })
    return { owner, partner, stranger, carId: car!.id as string, householdId }
  }

  it('shows the car to the household, but its location only to the owner', async () => {
    const { owner, partner, stranger } = await setup()
    const count = async (who: typeof owner, table: string) => (await who.client.from(table).select('*')).data?.length ?? 0
    expect([await count(owner, 'cars'), await count(partner, 'cars'), await count(stranger, 'cars')]).toEqual([1, 1, 0])
    expect([await count(owner, 'car_locations'), await count(partner, 'car_locations')]).toEqual([1, 0])
    expect(await count(owner, 'car_sessions')).toBe(0)
  })

  it('lets nobody add a car, fake a reading or switch location on for someone else', async () => {
    const { owner, partner, stranger, carId, householdId } = await setup()
    expect((await stranger.client.from('cars').insert({ household_id: householdId, owner_id: stranger.user.id, name: 'x' })).error).not.toBeNull()
    expect((await owner.client.from('cars').update({ reading: { battery: 1 } }).eq('id', carId)).error).not.toBeNull()
    expect((await partner.client.from('cars').update({ location_on: false }).eq('id', carId).select('id')).data).toEqual([])
    expect((await owner.client.from('cars').update({ location_on: false }).eq('id', carId).select('id')).data).toHaveLength(1)
    const link = { car_id: carId, owner_id: partner.user.id, label: 'x', key_hash: 'x' }
    expect((await partner.client.from('car_links').insert(link)).error).not.toBeNull()
  })

  it('answers a link with its key only, and gives location only when the link allows it', async () => {
    const { owner, carId } = await setup()
    const ask = (key?: string) =>
      GET(new NextRequest('http://localhost/api/car', { headers: key ? { authorization: `Bearer ${key}` } : {} }))
    const make = async (withLocation: boolean) => {
      const key = newLinkKey()
      const { error } = await owner.client
        .from('car_links')
        .insert({ car_id: carId, owner_id: owner.user.id, label: 'Glasses', key_hash: hashLinkKey(key), with_location: withLocation })
      if (error) throw new Error(error.message)
      return key
    }
    expect((await ask()).status).toBe(401)
    expect((await ask(newLinkKey())).status).toBe(401)
    const plain = await make(false)
    const body = await (await ask(plain)).json()
    expect(body.reading.battery).toBe(50)
    expect(body.location).toBeNull()
    expect((await (await ask(await make(true))).json()).location).toMatchObject({ latitude: 1, longitude: 2 })
    await owner.client.from('car_links').delete().eq('key_hash', hashLinkKey(plain))
    expect((await ask(plain)).status).toBe(401)
  })
})
