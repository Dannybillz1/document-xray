-- Document X-Ray: demo credit + global daily counter.
-- Tables are docxray_-prefixed so they can share a project with other tools.
-- Run this in the Supabase SQL editor (or via supabase db push).

create table if not exists public.docxray_demo_credit (
  id integer primary key,
  remaining numeric not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.docxray_demo_credit (id, remaining)
values (1, 100)
on conflict (id) do nothing;

alter table public.docxray_demo_credit enable row level security;

-- Anyone may read the credit balance (drives the UI meter); nobody may write
-- through the API — updates happen manually in the dashboard.
drop policy if exists "docxray_credit_public_read" on public.docxray_demo_credit;
create policy "docxray_credit_public_read"
  on public.docxray_demo_credit for select
  using (true);

create table if not exists public.docxray_usage_counters (
  day date primary key,
  count integer not null default 0
);

-- No policies: RLS on with no policy = no API access. Only the
-- security-definer RPC below (called with the service role key) touches it.
alter table public.docxray_usage_counters enable row level security;

-- Atomic check-and-increment against the daily ceiling.
-- Returns true when the request fits the budget, false when the cap is hit.
create or replace function public.docxray_increment_daily_usage(ceiling integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  insert into docxray_usage_counters as c (day, count)
  values (current_date, 1)
  on conflict (day) do update
    set count = c.count + 1
    where c.count < ceiling
  returning count into new_count;

  return new_count is not null;
end;
$$;

-- Only the service role may execute the counter RPC.
revoke execute on function public.docxray_increment_daily_usage(integer) from public, anon, authenticated;
grant execute on function public.docxray_increment_daily_usage(integer) to service_role;
