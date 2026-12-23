-- Two small things for each other:
--   nudges     — "please bring home tape": one person writes it, the other is
--                reminded on a schedule until they mark it done.
--   love_notes — notes and poems to look back on, kept with their date.
-- Both are household-scoped, so either partner can see them.

create table public.nudges (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(body) between 1 and 300),
  every_days int not null default 1 check (every_days between 1 and 30),
  remind_hour int not null default 17 check (remind_hour between 6 and 21), -- South African time
  start_on date not null,
  last_sent_on date,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index nudges_household_idx on public.nudges(household_id, done_at);
create index nudges_open_idx on public.nudges(start_on) where done_at is null;

create table public.love_notes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  title text check (length(title) <= 120),
  body text not null check (length(body) between 1 and 10000),
  written_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index love_notes_household_idx on public.love_notes(household_id, written_on desc);

alter table public.nudges enable row level security;
alter table public.love_notes enable row level security;

create policy nudges_tenant_isolation on public.nudges
  for all using (household_id in (select public.current_user_household_ids()))
  with check (household_id in (select public.current_user_household_ids()));

-- Everyone in the household reads notes; only the author writes or changes them.
create policy love_notes_read on public.love_notes
  for select using (household_id in (select public.current_user_household_ids()));
create policy love_notes_insert on public.love_notes
  for insert with check (
    from_user_id = (select auth.uid())
    and household_id in (select public.current_user_household_ids())
  );
create policy love_notes_update on public.love_notes
  for update using (from_user_id = (select auth.uid()))
  with check (
    from_user_id = (select auth.uid())
    and household_id in (select public.current_user_household_ids())
  );
create policy love_notes_delete on public.love_notes
  for delete using (from_user_id = (select auth.uid()));
