'use server'

import geomagnetism from 'geomagnetism'
import { requireHousehold } from '@/lib/auth/redirects'

/**
 * Magnetic declination (degrees, east positive) at a place today, from the World
 * Magnetic Model. Phone compasses point to MAGNETIC north; add this to get true
 * north. It is about -27° in Cape Town, so skipping it would be badly wrong.
 */
export async function magneticDeclination(lat: number, lng: number): Promise<number | null> {
  await requireHousehold()
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return null
  return geomagnetism.model(new Date()).point([lat, lng]).decl
}
