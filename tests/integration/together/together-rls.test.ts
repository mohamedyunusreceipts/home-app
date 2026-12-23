import { beforeEach, describe, expect, it } from 'vitest'
import { authedClient, createTestUser, resetDatabase } from '@/tests/helpers/supabase'

/** Tables from 0027 (household finance), 0028 (push prefs) and 0030 (nudges, notes). */
describe('RLS — shared finance, reminders and notes', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  async function household(name: string) {
    const user = await createTestUser()
    const client = await authedClient(user.email, user.password)
    const { data, error } = await client.rpc('create_household', { p_name: name })
    if (error) throw new Error(error.message)
    return { user, client, id: data as string }
  }

  async function join(owner: Awaited<ReturnType<typeof household>>) {
    const user = await createTestUser()
    const client = await authedClient(user.email, user.password)
    const { data: token, error } = await owner.client.rpc('generate_invite')
    if (error) throw new Error(error.message)
    const { error: joinError } = await client.rpc('accept_invite', { p_token: token as string })
    if (joinError) throw new Error(joinError.message)
    return { user, client }
  }

  it('partners share costs, settings and nudges; another household sees none of it', async () => {
    const a = await household('A')
    const partner = await join(a)
    const outsider = await household('B')

    const inserts = [
      a.client.from('household_finance').insert({ household_id: a.id, partner_a_user_id: a.user.id, income_a: 100, income_b: 50 }),
      a.client.from('household_costs').insert({ household_id: a.id, category: 'Utilities', name: 'Water', amount: 100 }),
      a.client.from('purchase_costs').insert({ household_id: a.id, name: 'Deposit', amount: 10 }),
      a.client.from('nudges').insert({ household_id: a.id, from_user_id: a.user.id, to_user_id: partner.user.id, body: 'Tape', start_on: '2027-01-01' }),
    ]
    for (const r of await Promise.all(inserts)) expect(r.error).toBeNull()

    for (const table of ['household_finance', 'household_costs', 'purchase_costs', 'nudges']) {
      expect((await partner.client.from(table).select('household_id')).data, table).toHaveLength(1)
      expect((await outsider.client.from(table).select('household_id')).data, table).toEqual([])
    }
    const spoof = await outsider.client.from('household_costs').insert({ household_id: a.id, category: 'x', name: 'x', amount: 1 })
    expect(spoof.error).not.toBeNull()
  })

  it('both can read a note, but only its author can change or delete it', async () => {
    const a = await household('A')
    const partner = await join(a)
    const { data: note, error } = await a.client
      .from('love_notes')
      .insert({ household_id: a.id, from_user_id: a.user.id, body: 'Hello', written_on: '2027-01-01' })
      .select('id')
      .single()
    expect(error).toBeNull()

    expect((await partner.client.from('love_notes').select('body')).data).toEqual([{ body: 'Hello' }])
    expect((await partner.client.from('love_notes').update({ body: 'Edited' }).eq('id', note!.id).select('id')).data).toEqual([])
    expect((await partner.client.from('love_notes').delete().eq('id', note!.id).select('id')).data).toEqual([])
    const forged = await partner.client
      .from('love_notes')
      .insert({ household_id: a.id, from_user_id: a.user.id, body: 'Forged', written_on: '2027-01-01' })
    expect(forged.error).not.toBeNull()
  })

  it('notification choices are private and the reminder log is closed to users', async () => {
    const a = await household('A')
    const partner = await join(a)
    expect((await a.client.from('notification_prefs').insert({ user_id: a.user.id, salaah: false })).error).toBeNull()
    expect((await partner.client.from('notification_prefs').select('user_id')).data).toEqual([])
    const log = await a.client.from('reminder_log').insert({ user_id: a.user.id, reminder_key: 'x' })
    expect(log.error).not.toBeNull()
  })
})
