-- The household car, read about once an hour by api/car-sync.py (read-only).
-- Rows in cars are added by an administrator, because the BYD sign-in belongs
-- to this one deployment: nobody can attach that car to their own household.

create table public.cars (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null unique references public.households(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  reading jsonb,                               -- latest reading only, no history
  read_at timestamptz,
  tried_at timestamptz,
  problem text,
  paused boolean not null default false,       -- set when BYD refuses the sign-in
  location_on boolean not null default false,
  created_at timestamptz not null default now()
);

-- Latest position only. The owner sees it; their partner does not.
create table public.car_locations (
  car_id uuid primary key references public.cars(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  located_at timestamptz not null
);

-- BYD sign-in tokens, so the hourly check doesn't sign in every time.
-- No policies: only the server can read this.
create table public.car_sessions (
  car_id uuid primary key references public.cars(id) on delete cascade,
  session jsonb not null,
  created_at timestamptz not null default now()
);

-- Private read-only links (for example for smart glasses). Only a hash is kept.
create table public.car_links (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references public.cars(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  label text not null check (length(label) between 1 and 40),
  key_hash text not null unique,
  with_location boolean not null default false,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.cars enable row level security;
alter table public.car_locations enable row level security;
alter table public.car_sessions enable row level security;
alter table public.car_links enable row level security;

revoke all on public.cars, public.car_locations, public.car_sessions, public.car_links from anon, authenticated;
grant select, update (location_on, paused) on public.cars to authenticated;
grant select, delete on public.car_locations to authenticated;
grant select, insert, delete on public.car_links to authenticated;

create policy cars_read on public.cars
  for select using (household_id in (select public.current_user_household_ids()));
create policy cars_owner_update on public.cars
  for update using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy car_locations_owner on public.car_locations
  for all using (owner_id = (select auth.uid()));
create policy car_links_owner on public.car_links
  for all using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and car_id in (select id from public.cars where owner_id = (select auth.uid()))
  );
