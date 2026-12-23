// Calendar dates in the household's timezone. `new Date().toISOString()` is UTC,
// which is still "yesterday" between midnight and 02:00 in South Africa.

export const HOME_TZ = 'Africa/Johannesburg'

const fmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: HOME_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Today (or `date`) as YYYY-MM-DD in South Africa. */
export function todayKey(date: Date = new Date()): string {
  return fmt.format(date)
}
