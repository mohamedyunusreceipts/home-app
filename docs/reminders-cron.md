# Scheduled jobs

Everything timed runs from Supabase `pg_cron`, which calls the app over HTTPS
with the shared `CRON_SECRET`.

| Job | Route | Schedule | Does |
|---|---|---|---|
| `salaah-push` | `/api/cron/salaah` | every minute | Prayer alerts (push only, expire after 30 min) |
| `reminders` | `/api/cron/reminders` | every 15 min | MBA deadlines and lectures, partner reminders, monthly settle-up |
| `settlement-reminders` | `/api/cron/settlements` | every 15 min | Repayment-plan instalments due (08:00 to 22:00) |
| `mba-calendar-sync` | `/api/cron/mba` | hourly | Refresh calendar feeds older than 6 hours |

Each reminder goes out once: `reminder_log` and `salaah_notify_log` hold unique
keys. A prayer alert no device accepted releases its key, so the next minute
tries again.

## Add the jobs

Run once in the hosted SQL editor. It copies the secret from the existing
`salaah-push` job, so nothing needs pasting.

```sql
select cron.schedule(j.name, j.schedule, replace(s.command, '/api/cron/salaah', j.path))
from cron.job s,
     (values
       ('reminders',            '*/15 * * * *', '/api/cron/reminders'),
       ('settlement-reminders', '*/15 * * * *', '/api/cron/settlements'),
       ('mba-calendar-sync',    '7 * * * *',    '/api/cron/mba')
     ) as j(name, schedule, path)
where s.jobname = 'salaah-push';
```

## Is it working?

```sql
select jobname, schedule, active from cron.job;
select status_code, count(*), max(created) from net._http_response group by 1;
select device_label, last_success_at, last_received_at, last_error from push_subscriptions;
```

`last_success_at` is Google or Apple accepting the message; `last_received_at` is
the phone confirming it arrived. A gap between them means the phone is holding
messages back (battery saver, Focus) rather than a fault in the app.
