import { adminClient } from '@/lib/notifications/notify'
import { hashLinkKey } from '@/lib/car/link-key'
import { isStale, type CarReading } from '@/lib/car/reading'

/** A private link and the car it opens. Server-only. */
export interface CarLink {
  id: string
  with_location: boolean
  cars: {
    name: string
    reading: CarReading | null
    read_at: string | null
    tried_at: string | null
    paused: boolean
    location_on: boolean
    car_locations: { latitude: number; longitude: number; located_at: string } | null
  }
}

/** The link this key opens, null when there is none, or 'error' when the lookup failed. */
export async function findCarLink(key: unknown): Promise<CarLink | null | 'error'> {
  if (typeof key !== 'string' || !/^car_[\w-]{43}$/.test(key)) return null
  const { data, error } = await adminClient()
    .from('car_links')
    .select('id, with_location, cars ( name, reading, read_at, tried_at, paused, location_on, car_locations ( latitude, longitude, located_at ) )')
    .eq('key_hash', hashLinkKey(key))
    .maybeSingle<CarLink>()
  if (error) {
    console.error('[car] link lookup failed:', error.message)
    return 'error'
  }
  return data
}

/** What a link shares: the last saved reading, and the location only if both switches are on. */
export const sharedCar = ({ cars: car, with_location }: CarLink) => ({
  name: car.name,
  read_at: car.read_at,
  stale: isStale(car.read_at),
  reading: car.reading,
  location: with_location && car.location_on ? car.car_locations : null,
})

export const markLinkUsed = (link: CarLink) =>
  adminClient().from('car_links').update({ last_used_at: new Date().toISOString() }).eq('id', link.id)
