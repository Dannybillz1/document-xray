-- ============================================================================
-- Document X-Ray — demo credit tick-down
-- ----------------------------------------------------------------------------
-- One successful answer = one credit. This function is the ONLY path that
-- decrements public.docxray_demo_credit, and it is invoked from the server
-- (service role) after an answer completes — never for failed or blocked
-- requests.
--
-- Guarantees:
--   * Atomic: the single-row UPDATE takes a row lock held to commit, so
--     concurrent answers serialize and can never race or double-decrement.
--   * Never negative: the UPDATE only fires while remaining > 0, and
--     GREATEST(..., 0) clamps as a second line of defence.
--   * Locked down: SECURITY DEFINER, executable by service_role only,
--     matching the style of docxray_increment_daily_usage.
--
-- Apply with:  psql "$DATABASE_URL" -f supabase/credit-consume.sql
-- or paste into the Supabase SQL editor.
-- ============================================================================

create or replace function public.docxray_consume_credit()
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  new_remaining numeric;
begin
  -- Atomic check-and-decrement in one statement (row lock held to commit).
  update public.docxray_demo_credit
     set remaining  = greatest(remaining - 1, 0),
         updated_at = now()
   where id = 1
     and remaining > 0
  returning remaining into new_remaining;

  if not found then
    -- Either the row is missing or the credit was already at zero; report
    -- the current value without ever going negative.
    select c.remaining
      into new_remaining
      from public.docxray_demo_credit c
     where c.id = 1;
  end if;

  return new_remaining;
end;
$$;

-- Only the server (service role) may consume credit.
revoke all on function public.docxray_consume_credit() from public;
revoke all on function public.docxray_consume_credit() from anon;
revoke all on function public.docxray_consume_credit() from authenticated;
grant execute on function public.docxray_consume_credit() to service_role;
