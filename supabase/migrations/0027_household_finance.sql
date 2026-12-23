-- Household finance, aligned with the couple's bond + household-cost workbook:
-- how shared costs are split, the recurring household costs, bond rate changes,
-- once-off purchase costs, and which months have been settled between partners.
--
-- 'a' / 'b' below always means household_finance.partner_a_user_id and the other
-- member. Every table is household-scoped with the standard tenant-isolation RLS.

create table public.household_finance (
  household_id uuid primary key references public.households(id) on delete cascade,
  partner_a_user_id uuid not null references public.profiles(id) on delete cascade,
  income_a numeric(12,2) check (income_a >= 0),
  income_b numeric(12,2) check (income_b >= 0),
  split_method text not null default 'fixed' check (split_method in ('fixed', 'income_ratio')),
  fixed_pct_a numeric(6,3) not null default 50 check (fixed_pct_a between 0 and 100),
  ownership_pct_a numeric(6,3) not null default 50 check (ownership_pct_a between 0 and 100),
  default_annual_increase numeric(6,3) not null default 5,
  settle_from date,                 -- first month of the monthly settle-up
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.household_costs (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  category text not null,
  name text not null,
  amount numeric(12,2) not null check (amount >= 0),
  frequency text not null default 'monthly'
    check (frequency in ('weekly', 'monthly', 'quarterly', 'biannually', 'annually')),
  split text not null default 'rule' check (split in ('a', 'b', 'rule', 'equal', 'custom')),
  custom_pct_a numeric(6,3) check (custom_pct_a between 0 and 100),
  paid_from text not null default 'joint' check (paid_from in ('a', 'b', 'joint')),
  debit_day int check (debit_day between 1 and 31),
  method text,
  provider text,
  essential boolean not null default true,
  annual_increase numeric(6,3),     -- null = household_finance default
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index household_costs_household_idx on public.household_costs(household_id);

-- A month's settle-up, marked as paid. The amount is a snapshot, so editing a
-- cost later never rewrites a month that has already been squared up.
create table public.monthly_settlements (
  household_id uuid not null references public.households(id) on delete cascade,
  month date not null,
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount >= 0),
  created_at timestamptz not null default now(),
  primary key (household_id, month)
);

alter table public.mortgages
  add column property_name text,
  add column purchase_price numeric(14,2),
  add column admin_fee numeric(10,2) not null default 0,
  add column start_prime_rate numeric(6,3),
  add column extra_mode text not null default 'instalment_fixed'
    check (extra_mode in ('term_fixed', 'instalment_fixed')),
  add column access_rule text not null default 'extras_less_interest'
    check (access_rule in ('extras_less_interest', 'extras_only', 'bank_share')),
  add column recurring_extra_a numeric(12,2) not null default 0 check (recurring_extra_a >= 0),
  add column recurring_extra_b numeric(12,2) not null default 0 check (recurring_extra_b >= 0),
  add column paid_from text not null default 'joint' check (paid_from in ('a', 'b', 'joint'));

-- `rate` is the new PRIME rate for a prime-linked bond, else the bond's own rate.
create table public.mortgage_rate_changes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  mortgage_id uuid not null references public.mortgages(id) on delete cascade,
  effective_on date not null,
  rate numeric(6,3) not null check (rate > 0 and rate < 50),
  note text,
  created_at timestamptz not null default now(),
  unique (mortgage_id, effective_on)
);

create table public.purchase_costs (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  occurred_on date,
  name text not null,
  kind text not null default 'cost' check (kind in ('cost', 'credit')),
  amount numeric(14,2) not null check (amount >= 0),
  pct_a numeric(6,3) check (pct_a between 0 and 100),  -- null = ownership split
  into_bond boolean not null default false,            -- credits only
  note text,
  created_at timestamptz not null default now()
);
create index purchase_costs_household_idx on public.purchase_costs(household_id);

alter table public.household_finance      enable row level security;
alter table public.household_costs        enable row level security;
alter table public.monthly_settlements    enable row level security;
alter table public.mortgage_rate_changes  enable row level security;
alter table public.purchase_costs         enable row level security;

create policy household_finance_tenant_isolation on public.household_finance
  for all using (household_id in (select public.current_user_household_ids()))
  with check (household_id in (select public.current_user_household_ids()));
create policy household_costs_tenant_isolation on public.household_costs
  for all using (household_id in (select public.current_user_household_ids()))
  with check (household_id in (select public.current_user_household_ids()));
create policy monthly_settlements_tenant_isolation on public.monthly_settlements
  for all using (household_id in (select public.current_user_household_ids()))
  with check (household_id in (select public.current_user_household_ids()));
create policy mortgage_rate_changes_tenant_isolation on public.mortgage_rate_changes
  for all using (household_id in (select public.current_user_household_ids()))
  with check (household_id in (select public.current_user_household_ids()));
create policy purchase_costs_tenant_isolation on public.purchase_costs
  for all using (household_id in (select public.current_user_household_ids()))
  with check (household_id in (select public.current_user_household_ids()));
