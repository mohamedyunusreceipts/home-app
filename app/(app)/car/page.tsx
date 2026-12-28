import { ScreenHeader } from '@/components/shell/screen-header'
import { Banner, Page, Panel, Tile } from '@/components/money/blocks'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { ago, chargingText, isStale, km, needsAttention, percent, type CarReading } from '@/lib/car/reading'
import { CarSettings, TryAgain } from './car-settings'

interface CarRow {
  id: string
  owner_id: string
  name: string
  reading: CarReading | null
  read_at: string | null
  problem: string | null
  paused: boolean
  location_on: boolean
}

export default async function CarPage() {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const { data: car, error } = await supabase
    .from('cars')
    .select('id, owner_id, name, reading, read_at, problem, paused, location_on')
    .eq('household_id', householdId)
    .maybeSingle<CarRow>()
  if (error) throw new Error(error.message)

  if (!car) {
    return (
      <Page>
        <ScreenHeader title="Car" />
        <Panel title="No car connected">
          <p className="text-[14.5px] text-[#6B5547]">A car has to be connected by whoever runs this app.</p>
        </Panel>
      </Page>
    )
  }

  const mine = car.owner_id === user.id
  const [{ data: place }, { data: links }] = mine
    ? await Promise.all([
        supabase.from('car_locations').select('latitude, longitude, located_at').eq('car_id', car.id).maybeSingle(),
        supabase.from('car_links').select('id, label, with_location, last_used_at').eq('car_id', car.id).order('created_at'),
      ])
    : [{ data: null }, { data: null }]
  const r = car.reading

  return (
    <Page>
      <ScreenHeader title={car.name} />
      {car.paused ? (
        <Banner>
          {car.problem ?? 'Checks are paused.'} Checks have stopped so the account isn’t locked.
          {mine ? <TryAgain carId={car.id} /> : null}
        </Banner>
      ) : car.problem ? (
        <Banner>{car.problem} It will try again within the hour.</Banner>
      ) : null}

      {r && car.read_at ? (
        <Reading r={r} readAt={car.read_at} />
      ) : (
        <Panel title="Waiting for the first reading">
          <p className="text-[14.5px] text-[#6B5547]">The car is checked about once an hour.</p>
        </Panel>
      )}

      {mine && car.location_on ? (
        <Panel title="Where it is" aside={place ? ago(place.located_at) : undefined}>
          {place ? (
            <a
              href={`https://www.google.com/maps?q=${place.latitude},${place.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-[46px] items-center justify-center rounded-full bg-terracotta-400 text-[15px] font-semibold text-cream-50 hover:bg-terracotta-500"
            >
              Open in Google Maps
            </a>
          ) : (
            <p className="text-[14.5px] text-[#6B5547]">It will show after the next check, within the hour.</p>
          )}
        </Panel>
      ) : null}

      {mine ? (
        <CarSettings
          carId={car.id}
          locationOn={car.location_on}
          links={(links ?? []).map((l) => ({
            id: l.id as string,
            label: l.label as string,
            withLocation: l.with_location as boolean,
            used: l.last_used_at ? `Last used ${ago(l.last_used_at as string)}` : 'Not used yet',
          }))}
        />
      ) : null}
    </Page>
  )
}

function Reading({ r, readAt }: { r: CarReading; readAt: string }) {
  const attention = needsAttention(r)
  const { unit, ...tyres } = r.tyres
  const pressure = (n: number | null) => (n === null ? '–' : `${n} ${unit === 'kpa' ? 'kPa' : (unit ?? '')}`.trim())
  const rows: [string, string | null][] = [
    ['Charging', chargingText(r)],
    ['Doors', r.locked === null ? null : r.locked ? 'Locked' : 'Unlocked'],
    ['Windows', r.open_windows === null ? null : r.open_windows.length ? `Open: ${r.open_windows.join(', ')}` : 'Closed'],
    ['Odometer', r.odometer_km === null ? null : km(r.odometer_km)],
    ['Inside temperature', r.inside_temp === null ? null : `${Math.round(r.inside_temp)} °C`],
    ['Average electricity use', r.electric_use === null ? null : `${r.electric_use} ${r.electric_use_unit ?? ''}`.trim()],
    ['Average fuel use', r.fuel_use === null ? null : `${r.fuel_use} ${r.fuel_use_unit ?? ''}`.trim()],
  ]
  return (
    <>
      <p className={`px-1 text-[13.5px] ${isStale(readAt) ? 'font-semibold text-[#8A5A0B]' : 'text-[#6B5547]'}`}>
        Read {ago(readAt)}
        {r.power ? `, car switched ${r.power}` : ''}
      </p>
      {attention.length ? <Banner>{attention.join('. ')}.</Banner> : null}
      <div className="grid grid-cols-2 gap-3">
        <Tile label="Battery" value={percent(r.battery)} note={r.electric_range_km === null ? undefined : `${km(r.electric_range_km)} electric`} />
        <Tile label="Fuel" value={percent(r.fuel)} note={r.fuel_range_km === null ? undefined : `${km(r.fuel_range_km)} on fuel`} />
      </div>
      <Panel title="Details">
        <dl>
          {rows
            .filter(([, value]) => value !== null)
            .map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 border-t border-[#F2EBDF] py-2.5 text-[14.5px] first:border-0 first:pt-0">
                <dt className="text-[#6B5547]">{label}</dt>
                <dd className="text-right font-semibold text-terracotta-900">{value}</dd>
              </div>
            ))}
        </dl>
      </Panel>
      <Panel title="Tyres">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
          {(
            [
              ['Front left', tyres.front_left],
              ['Front right', tyres.front_right],
              ['Rear left', tyres.rear_left],
              ['Rear right', tyres.rear_right],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-[13px] text-[#8a7163]">{label}</dt>
              <dd className="text-[16px] font-semibold text-terracotta-900 tabular-nums">{pressure(value)}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </>
  )
}
