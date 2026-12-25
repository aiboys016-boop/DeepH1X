-- 202612230004 — Server-side Schedule X stock guard.
--
-- The client already blocks an over-dispense, but two offline devices can each
-- dispense the last units and both sync. This trigger makes the server the
-- final authority: a 'supplied' row may not push the drug's closing balance
-- below zero.
--
-- It raises SQLSTATE 23514 (check_violation). The sync connector treats class 23
-- as fatal, so the row is dropped and deeph1x:sync-rejected is dispatched; the UI
-- must show that drop to the pharmacist (it is never silent).
--
-- Concurrency: an advisory transaction lock per (pharmacy, drug) serialises
-- concurrent inserts so two transactions cannot both read the same balance.

create or replace function public.x_entries_stock_guard()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  closing integer;
begin
  if new.entry_type <> 'supplied' then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(new.pharmacy_id::text || '|' || new.drug_name, 0));

  select coalesce(sum(qty_received), 0) - coalesce(sum(qty_supplied), 0)
    into closing
    from public.x_entries
   where pharmacy_id = new.pharmacy_id
     and drug_name = new.drug_name;

  if closing - coalesce(new.qty_supplied, 0) < 0 then
    raise exception 'Insufficient X stock for %: closing % , requested % (Rule 65)',
      new.drug_name, closing, new.qty_supplied
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists x_entries_stock_guard on public.x_entries;
create trigger x_entries_stock_guard
  before insert on public.x_entries
  for each row execute function public.x_entries_stock_guard();
