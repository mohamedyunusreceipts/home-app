import { describe, expect, it } from 'vitest'
import { ago, airRows, chargingText, isStale, km, needsAttention, percent, type CarReading } from '@/lib/car/reading'
import { hashLinkKey, newLinkKey } from '@/lib/car/link-key'

const reading = (over: Partial<CarReading> = {}): CarReading => ({
  battery: 60, fuel: 50, range_km: 500, electric_range_km: 0, fuel_range_km: 500, odometer_km: 7000,
  power: 'off', charging: null, charge_minutes_left: null, charge_kw: null, locked: true,
  open_doors: [], open_windows: null, tyres: { front_left: 240, front_right: 240, rear_left: 240, rear_right: 240, unit: 'kpa' },
  warnings: [], inside_temp: null, electric_use: null, electric_use_unit: null, fuel_use: null, fuel_use_unit: null, ...over,
})

describe('car reading', () => {
  const now = new Date('2027-01-10T12:00:00Z')

  it('shows zero as zero and missing as a dash', () => {
    expect(km(0)).toBe('0 km')
    expect(km(7000)).toBe('7 000 km')
    expect(km(null)).toBe('–')
    expect(percent(null)).toBe('–')
  })

  it('says how old a reading is, and when it is too old', () => {
    expect(ago('2027-01-10T11:59:30Z', now)).toBe('just now')
    expect(ago('2027-01-10T11:20:00Z', now)).toBe('40 minutes ago')
    expect(ago('2027-01-10T11:00:00Z', now)).toBe('1 hour ago')
    expect(isStale('2027-01-10T10:00:00Z', now)).toBe(false)
    expect(isStale('2027-01-10T09:00:00Z', now)).toBe(true)
    expect(isStale(null, now)).toBe(true)
  })

  it('only flags an unlocked or open car once it is parked', () => {
    const open = { locked: false, open_doors: ['boot'] }
    expect(needsAttention(reading(open))).toEqual(['Unlocked', 'Open: boot'])
    expect(needsAttention(reading({ ...open, power: 'on' }))).toEqual([])
    expect(needsAttention(reading({ power: 'on', warnings: ['ABS brakes'] }))).toEqual(['Warning light: ABS brakes'])
    expect(needsAttention(reading({ locked: null }))).toEqual([])
  })

  it('shows air and aircon only when the car reports them', () => {
    expect(airRows(reading())).toEqual([])
    expect(airRows(reading({ outside_temp: -0.6, inside_pm25: 12, aircon_on: true, aircon_temp: 21.5 }))).toEqual([
      ['Outside temperature', '-1 °C'],
      ['Air quality inside', 'PM2.5: 12'],
      ['Aircon', 'On, set to 22 °C'],
    ])
    expect(airRows(reading({ aircon_on: false, aircon_temp: 22 }))).toEqual([['Aircon', 'Off']])
  })

  it('describes charging', () => {
    expect(chargingText(reading({ charging: 'charging', charge_minutes_left: 95 }))).toBe('Charging, full in 1 h 35 min')
    expect(chargingText(reading({ charging: 'charging' }))).toBe('Charging')
    expect(chargingText(reading())).toBeNull()
  })

  it('makes link keys the link accepts, and stores only a hash', () => {
    const key = newLinkKey()
    expect(key).toMatch(/^car_[\w-]{43}$/)
    expect(hashLinkKey(key)).not.toContain(key)
    expect(newLinkKey()).not.toBe(key)
  })
})
