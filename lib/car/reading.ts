// The shape api/car-sync.py saves, and how it reads on screen.

export interface CarReading {
  battery: number | null
  fuel: number | null
  range_km: number | null
  electric_range_km: number | null
  fuel_range_km: number | null
  odometer_km: number | null
  power: 'on' | 'off' | null
  charging: 'not_charging' | 'charging' | 'waiting_for_schedule' | 'connected' | null
  charge_minutes_left: number | null
  charge_kw: number | null
  locked: boolean | null
  open_doors: string[] | null
  open_windows: string[] | null
  tyres: {
    front_left: number | null
    front_right: number | null
    rear_left: number | null
    rear_right: number | null
    unit: string | null
  }
  warnings: string[]
  inside_temp: number | null
  // Not in readings saved before these were added.
  outside_temp?: number | null
  inside_pm25?: number | null // fine dust in the air
  outside_pm25?: number | null
  aircon_on?: boolean | null
  aircon_temp?: number | null // what it is set to
  electric_use: number | null
  electric_use_unit: string | null
  fuel_use: number | null
  fuel_use_unit: string | null
}

const HOUR = 3_600_000

/** Checks run hourly, so two missed ones means the numbers are getting old. */
export function isStale(readAt: string | null, now = new Date()): boolean {
  return !readAt || now.getTime() - new Date(readAt).getTime() > 2.5 * HOUR
}

export function ago(iso: string, now = new Date()): string {
  const minutes = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60_000))
  if (minutes < 2) return 'just now'
  if (minutes < 60) return `${minutes} minutes ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  const days = Math.round(hours / 24)
  return days === 1 ? 'yesterday' : `${days} days ago`
}

const number = (n: number) => Math.round(n).toLocaleString('en-ZA').replace(/[\u00a0,]/g, ' ')
export const km = (n: number | null) => (n === null ? '–' : `${number(n)} km`)
export const percent = (n: number | null) => (n === null ? '–' : `${number(n)}%`)

export function chargingText(r: CarReading): string | null {
  switch (r.charging) {
    case 'charging': {
      const left = r.charge_minutes_left
      if (!left) return 'Charging'
      const h = Math.floor(left / 60)
      const m = left % 60
      return `Charging, full in ${[h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ')}`
    }
    case 'connected':
      return 'Plugged in, not charging'
    case 'waiting_for_schedule':
      return 'Plugged in, waiting to start'
    case 'not_charging':
      return 'Not charging'
    default:
      return null
  }
}

const degrees = (n: number | null | undefined) => (n == null ? null : `${Math.round(n)} °C`)

/** Temperatures, air quality and aircon as label and value; only what the car reported. */
export function airRows(r: CarReading): [string, string][] {
  const set = degrees(r.aircon_temp)
  const rows: [string, string | null][] = [
    ['Inside temperature', degrees(r.inside_temp)],
    ['Outside temperature', degrees(r.outside_temp)],
    ['Air quality inside', r.inside_pm25 == null ? null : `PM2.5: ${Math.round(r.inside_pm25)}`],
    ['Air quality outside', r.outside_pm25 == null ? null : `PM2.5: ${Math.round(r.outside_pm25)}`],
    ['Aircon', r.aircon_on == null ? null : !r.aircon_on ? 'Off' : set ? `On, set to ${set}` : 'On'],
  ]
  return rows.filter((row): row is [string, string] => row[1] !== null)
}

/** Anything worth walking back to the car for. */
export function needsAttention(r: CarReading): string[] {
  const list: string[] = []
  // Doors and locks only matter once the car is off; while driving they change.
  if (r.power !== 'on') {
    if (r.locked === false) list.push('Unlocked')
    for (const part of [...(r.open_doors ?? []), ...(r.open_windows ?? [])]) list.push(`Open: ${part}`)
  }
  for (const w of r.warnings) list.push(`Warning light: ${w}`)
  return list
}
