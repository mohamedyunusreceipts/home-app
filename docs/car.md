# Car

`api/car-sync.py` reads one BYD car about once an hour through the community
library [pyBYD](https://github.com/jkaberg/pyBYD) and saves the latest reading.
It is unofficial, so it can stop working. It is read-only: no control PIN is
used and no control call is made. If BYD refuses the sign-in it stops after one
try, until the owner presses "Try again" on `/car`.

## Set up

1. Apply migration `0032_car.sql`.
2. In Vercel, add `BYD_USERNAME` and `BYD_PASSWORD` for a **second** BYD account
   that the car is shared with. BYD allows one sign-in per account.
3. Add the car (service role only, so nobody can claim it for their household):
   `insert into cars (household_id, owner_id, name) values (…);`
4. Schedule it in the hosted SQL editor. This reuses the existing secret:

```sql
select cron.schedule('car-sync', '23 * * * *',
  replace(command, '/api/cron/salaah', '/api/car-sync'))
from cron.job where jobname = 'salaah-push';
```

## Links for other devices

Make a link on `/car`, then call:

```
GET /api/car
Authorization: Bearer car_…
```

It returns `{ name, read_at, stale, reading, location }`. `reading` is described
in `lib/car/reading.ts`. `location` is null unless both the car's location switch
and the link's own location option are on. Switching a link off ends its access.

`POST /api/car` with the same key reads the car now (up to a minute), then
returns the same body plus `refresh` (`done`, `too_soon`, `failed` or `paused`)
and `next_refresh_at`. The car is read at most once every 5 minutes.

`POST /api/car/card` with `{"key": "car_…"}` as the body returns the same figures
as ready text for a glasses dashboard card (`lib/car/card-text.ts`, copied from the
glasses app). It never contacts the car. A wrong or switched-off key still gets
200, with a "Not connected" card, because the glasses keep the last card after an
error.
