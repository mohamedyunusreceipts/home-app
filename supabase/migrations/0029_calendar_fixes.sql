-- Calendar view fixes. No table or data changes.

-- 1. Birthdays: make_date() raised for 29 Feb birthdays in a non-leap year, which
--    failed every query on v_calendar_all. Adding whole years to the date of birth
--    clamps to 28 Feb instead.
create or replace view public.v_calendar_birthdays
  with (security_invoker = on) as
  select
    ct.household_id,
    'birthdays'::text                   as source,
    ct.id                               as source_id,
    ct.name || '''s birthday'          as title,
    next_bday::timestamptz              as "start",
    next_bday::timestamptz              as "end",
    true                                as all_day,
    'birthdays'::text                   as category,
    '/calendar/birthdays'::text         as link
  from public.contacts ct
  cross join lateral (
    select
      extract(year from current_date)::int - extract(year from ct.dob)::int as years
  ) y
  cross join lateral (
    -- This year's birthday; if it has already passed, next year's.
    select case
      when (ct.dob + make_interval(years => y.years))::date >= current_date
      then (ct.dob + make_interval(years => y.years))::date
      else (ct.dob + make_interval(years => y.years + 1))::date
    end as next_bday
  ) b
  where ct.deleted_at is null
    and ct.dob is not null;

-- 2. Manual all-day events: calendar_events stores the LAST day (inclusive), but
--    every reader of v_calendar_all treats an all-day "end" as exclusive (as the
--    trips view already does), so the last day went missing. Convert here; the
--    stored rows keep their meaning.
create or replace view public.v_calendar_all
  with (security_invoker = on) as
  select household_id, source, source_id, title, "start", "end", all_day, category, link
    from public.v_calendar_bills
  union all
  select household_id, source, source_id, title, "start", "end", all_day, category, link
    from public.v_calendar_chores
  union all
  select household_id, source, source_id, title, "start", "end", all_day, category, link
    from public.v_calendar_meals
  union all
  select household_id, source, source_id, title, "start", "end", all_day, category, link
    from public.v_calendar_trips
  union all
  select household_id, source, source_id, title, "start", "end", all_day, category, link
    from public.v_calendar_birthdays
  union all
  select household_id, source, source_id, title, "start", "end", all_day, category, link
    from public.v_calendar_maintenance
  union all
  select
    e.household_id,
    'manual'::text                      as source,
    e.id                                as source_id,
    e.title,
    e."start",
    case
      when e.all_day then coalesce(e."end", e."start") + interval '1 day'
      else coalesce(e."end", e."start")
    end                                 as "end",
    e.all_day,
    'manual'::text                      as category,
    ('/calendar?event=' || e.id::text)::text as link
  from public.calendar_events e
  where e.deleted_at is null;
