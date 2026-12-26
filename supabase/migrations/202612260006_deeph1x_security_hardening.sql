-- DeepH1X security hardening migration (C1, C2, H1, H2, M3)
-- 1. Lock search_path on is_pharmacy_member() and restrict EXECUTE
create or replace function public.is_pharmacy_member(p_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.pharmacy_members m
    where m.pharmacy_id = p_id
      and m.user_id = auth.uid()
      and m.is_active = 1
  )
  or exists (
    select 1
    from public.pharmacies p
    where p.id = p_id
      and p.owner_id = auth.uid()
  );
$$;

revoke execute on function public.is_pharmacy_member(uuid) from public, anon;
grant execute on function public.is_pharmacy_member(uuid) to authenticated;

-- 2. Role-aware helper (owner or active member with allowed role)
create or replace function public.has_pharmacy_role(p_id uuid, allowed text[])
returns boolean
language sql
security definer
stable
set search_path = public, pg_temp
as $$
  select (
    'owner' = any(allowed)
    and exists (
      select 1 from public.pharmacies p
      where p.id = p_id and p.owner_id = auth.uid()
    )
  )
  or exists (
    select 1 from public.pharmacy_members m
    where m.pharmacy_id = p_id
      and m.user_id = auth.uid()
      and m.is_active = 1
      and m.role = any(allowed)
  );
$$;

revoke execute on function public.has_pharmacy_role(uuid, text[]) from public, anon;
grant execute on function public.has_pharmacy_role(uuid, text[]) to authenticated;

-- 3. C1: DB-level RBAC — cashier is strictly read-only on statutory tables
drop policy if exists "members insert h1" on public.h1_entries;
create policy "members insert h1" on public.h1_entries
  for insert to authenticated
  with check (
    public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist'])
    and (pharmacist_id is null or pharmacist_id = auth.uid())
  );

drop policy if exists "members insert x" on public.x_entries;
create policy "members insert x" on public.x_entries
  for insert to authenticated
  with check (
    public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist'])
    and (pharmacist_id is null or pharmacist_id = auth.uid())
  );

drop policy if exists "members insert prescriptions" on public.prescriptions;
create policy "members insert prescriptions" on public.prescriptions
  for insert to authenticated
  with check (
    public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist'])
    and (uploaded_by is null or uploaded_by = auth.uid())
  );

drop policy if exists "members update prescriptions" on public.prescriptions;
create policy "members update prescriptions" on public.prescriptions
  for update to authenticated
  using (public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist']))
  with check (public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist']));

drop policy if exists "members write audit" on public.audit_log;
create policy "members write audit" on public.audit_log
  for insert to authenticated
  with check (
    public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist'])
    and (actor_id is null or actor_id = auth.uid())
  );

-- 4. C2: x_entries quantity & entry_type integrity + normalized stock guard
alter table public.x_entries
  drop constraint if exists x_entries_qty_by_type_chk;

alter table public.x_entries
  add constraint x_entries_qty_by_type_chk check (
    (entry_type = 'received' and qty_received is not null and qty_received > 0 and qty_supplied is null)
    or
    (entry_type = 'supplied' and qty_supplied is not null and qty_supplied > 0 and qty_received is null)
  );

-- H2: Server-side Rule 65(11) & Rule 65(9)(b) checks
alter table public.x_entries
  drop constraint if exists x_entries_rule65_11_repeat_chk;
alter table public.x_entries
  add constraint x_entries_rule65_11_repeat_chk check (
    coalesce(repeat_dispensed, 0) = 0 or coalesce(repeat_authorised, 0) = 1
  ) not valid;

alter table public.x_entries
  drop constraint if exists x_entries_rule65_9b_written_order_chk;
alter table public.x_entries
  add constraint x_entries_rule65_9b_written_order_chk check (
    supply_type is distinct from 'written_order' or length(trim(coalesce(written_order_ref, ''))) > 0
  ) not valid;

create or replace function public.x_entries_stock_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_norm_drug text;
  v_available integer;
begin
  if new.entry_type <> 'supplied' then
    return new;
  end if;

  v_norm_drug := lower(regexp_replace(trim(coalesce(new.drug_name, '')), '\s+', ' ', 'g'));

  perform pg_advisory_xact_lock(
    hashtextextended(new.pharmacy_id::text || '|' || v_norm_drug, 0)
  );

  select coalesce(sum(coalesce(qty_received, 0) - coalesce(qty_supplied, 0)), 0)
    into v_available
  from public.x_entries
  where pharmacy_id = new.pharmacy_id
    and lower(regexp_replace(trim(coalesce(drug_name, '')), '\s+', ' ', 'g')) = v_norm_drug;

  if coalesce(new.qty_supplied, 0) > v_available then
    raise exception 'Insufficient Schedule X stock: only % available for %.', v_available, new.drug_name
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_x_entries_stock_guard on public.x_entries;
create trigger trg_x_entries_stock_guard
  before insert on public.x_entries
  for each row execute function public.x_entries_stock_guard();

-- 5. H1: Block authenticated clients from self-upgrading billing/ownership fields
-- Uses auth.role() (not current_user, which is the function owner in SECURITY DEFINER).
create or replace function public.pharmacies_protect_billing_cols()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' then
    if new.subscription_plan is distinct from old.subscription_plan
       or new.subscription_expires_at is distinct from old.subscription_expires_at
       or new.is_active is distinct from old.is_active
       or new.owner_id is distinct from old.owner_id then
      raise exception 'Billing and ownership fields cannot be modified from the client.'
        using errcode = 'insufficient_privilege';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_pharmacies_protect_billing on public.pharmacies;
create trigger trg_pharmacies_protect_billing
  before update on public.pharmacies
  for each row execute function public.pharmacies_protect_billing_cols();

-- 6. H2: Lock prescriptions metadata after initial upload
create or replace function public.prescriptions_lock_metadata()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if old.storage_path is not null or coalesce(old.photo_pending, 0) = 0 then
    raise exception 'Uploaded prescription records are immutable.'
      using errcode = 'insufficient_privilege';
  end if;

  if new.id is distinct from old.id
     or new.pharmacy_id is distinct from old.pharmacy_id
     or new.file_name is distinct from old.file_name
     or new.mime_type is distinct from old.mime_type
     or new.retention_until is distinct from old.retention_until
     or new.uploaded_by is distinct from old.uploaded_by
     or new.created_at is distinct from old.created_at then
    raise exception 'Prescription metadata cannot be modified.'
      using errcode = 'insufficient_privilege';
  end if;

  if new.storage_path is not null
     and position(old.pharmacy_id::text || '/' in new.storage_path) <> 1 then
    raise exception 'Invalid prescription storage path prefix.'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prescriptions_lock_metadata on public.prescriptions;
create trigger trg_prescriptions_lock_metadata
  before update on public.prescriptions
  for each row execute function public.prescriptions_lock_metadata();
