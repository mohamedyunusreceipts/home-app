-- Push reliability: record what happened on each device so problems are visible,
-- per-user reminder choices, and a dedupe log for scheduled reminders.

alter table public.push_subscriptions
  add column device_label text,
  add column last_success_at timestamptz,   -- accepted by Google/Apple
  add column last_received_at timestamptz,  -- confirmed by the phone itself
  add column last_failure_at timestamptz,
  add column last_error text,
  add column updated_at timestamptz not null default now();

create table public.notification_prefs (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  salaah boolean not null default true,
  mba boolean not null default true,
  money boolean not null default true,
  partner boolean not null default true,    -- nudges and notes from each other
  updated_at timestamptz not null default now()
);
alter table public.notification_prefs enable row level security;
create policy notification_prefs_own_row on public.notification_prefs
  for all using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Written only by the service role (cron). RLS on with no policy = no user access.
create table public.reminder_log (
  user_id uuid not null references public.profiles(id) on delete cascade,
  reminder_key text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, reminder_key)
);
alter table public.reminder_log enable row level security;

-- Prayer alerts used to pile up in the bell (5 a day, never read). They are now
-- push-only; clear the backlog so the badge means something again.
update public.notifications set read_at = now() where kind = 'salaah' and read_at is null;
