-- DeepH1X cloud sync tables for H1 Stock Book, Excel Custom Registers, and Custom Units
-- Strict RLS: members read, owner/pharmacist write (cashier strictly read-only).

create table if not exists public.h1_stock_purchases (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  drug_name text not null check (length(trim(drug_name)) > 0),
  batch_no text not null default '',
  txn_date date not null default current_date,
  qty_added numeric not null check (qty_added > 0),
  unit text not null default 'Strips',
  bill_no text not null default '',
  note text not null default '',
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create index if not exists idx_h1_stock_purchases_pharmacy
  on public.h1_stock_purchases (pharmacy_id, txn_date desc);

alter table public.h1_stock_purchases enable row level security;

drop policy if exists "members read h1 stock purchases" on public.h1_stock_purchases;
create policy "members read h1 stock purchases" on public.h1_stock_purchases
  for select to authenticated
  using (public.is_pharmacy_member(pharmacy_id));

drop policy if exists "writers insert h1 stock purchases" on public.h1_stock_purchases;
create policy "writers insert h1 stock purchases" on public.h1_stock_purchases
  for insert to authenticated
  with check (
    public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist'])
    and (created_by is null or created_by = auth.uid())
  );

drop policy if exists "writers delete h1 stock purchases" on public.h1_stock_purchases;
create policy "writers delete h1 stock purchases" on public.h1_stock_purchases
  for delete to authenticated
  using (public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist']));

create table if not exists public.custom_registers (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  description text not null default '',
  columns jsonb not null default '[]'::jsonb,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_custom_registers_pharmacy
  on public.custom_registers (pharmacy_id, created_at desc);

alter table public.custom_registers enable row level security;

drop policy if exists "members read custom registers" on public.custom_registers;
create policy "members read custom registers" on public.custom_registers
  for select to authenticated
  using (public.is_pharmacy_member(pharmacy_id));

drop policy if exists "writers insert custom registers" on public.custom_registers;
create policy "writers insert custom registers" on public.custom_registers
  for insert to authenticated
  with check (
    public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist'])
    and (created_by is null or created_by = auth.uid())
  );

drop policy if exists "writers update custom registers" on public.custom_registers;
create policy "writers update custom registers" on public.custom_registers
  for update to authenticated
  using (public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist']))
  with check (public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist']));

drop policy if exists "writers delete custom registers" on public.custom_registers;
create policy "writers delete custom registers" on public.custom_registers
  for delete to authenticated
  using (public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist']));

create table if not exists public.custom_register_entries (
  id uuid primary key default gen_random_uuid(),
  register_id uuid not null references public.custom_registers(id) on delete cascade,
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  serial integer not null check (serial > 0),
  entry_date date not null default current_date,
  values jsonb not null default '{}'::jsonb,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create index if not exists idx_custom_reg_entries_reg
  on public.custom_register_entries (register_id, serial);

alter table public.custom_register_entries enable row level security;

drop policy if exists "members read custom register entries" on public.custom_register_entries;
create policy "members read custom register entries" on public.custom_register_entries
  for select to authenticated
  using (public.is_pharmacy_member(pharmacy_id));

drop policy if exists "writers insert custom register entries" on public.custom_register_entries;
create policy "writers insert custom register entries" on public.custom_register_entries
  for insert to authenticated
  with check (
    public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist'])
    and (created_by is null or created_by = auth.uid())
    and exists (
      select 1 from public.custom_registers r
      where r.id = register_id and r.pharmacy_id = custom_register_entries.pharmacy_id
    )
  );

drop policy if exists "writers update custom register entries" on public.custom_register_entries;
create policy "writers update custom register entries" on public.custom_register_entries
  for update to authenticated
  using (public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist']))
  with check (public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist']));

drop policy if exists "writers delete custom register entries" on public.custom_register_entries;
create policy "writers delete custom register entries" on public.custom_register_entries
  for delete to authenticated
  using (public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist']));

create table if not exists public.pharmacy_units (
  pharmacy_id uuid primary key references public.pharmacies(id) on delete cascade,
  units jsonb not null default '[]'::jsonb,
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now()
);

alter table public.pharmacy_units enable row level security;

drop policy if exists "members read pharmacy units" on public.pharmacy_units;
create policy "members read pharmacy units" on public.pharmacy_units
  for select to authenticated
  using (public.is_pharmacy_member(pharmacy_id));

drop policy if exists "writers upsert pharmacy units" on public.pharmacy_units;
create policy "writers upsert pharmacy units" on public.pharmacy_units
  for insert to authenticated
  with check (public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist']));

drop policy if exists "writers update pharmacy units" on public.pharmacy_units;
create policy "writers update pharmacy units" on public.pharmacy_units
  for update to authenticated
  using (public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist']))
  with check (public.has_pharmacy_role(pharmacy_id, array['owner', 'pharmacist']));
