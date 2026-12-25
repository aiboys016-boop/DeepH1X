-- DeepH1X schema — Schedule H1 + Schedule X compliance registers (Rule 65).
-- Cloud source of truth; local PowerSync DB mirrors these tables offline-first.

create table if not exists public.pharmacies (
  id uuid primary key default gen_random_uuid(),
  name text,
  license_number text,
  address text,
  city text,
  state text,
  pincode text,
  phone text,
  email text,
  gst_number text,
  owner_id uuid references auth.users(id),
  subscription_plan text default 'free',
  subscription_expires_at timestamptz,
  is_active integer default 1,
  logo_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  avatar_url text,
  default_pharmacy_id uuid references public.pharmacies(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.pharmacy_members (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'cashier' check (role in ('owner','pharmacist','cashier')),
  is_active integer default 1,
  invited_by uuid references auth.users(id),
  joined_at timestamptz default now(),
  unique (pharmacy_id, user_id)
);

-- Versioned, gazette-driven drug lists (51 H1 + 16 X as of Dec 2026).
create table if not exists public.drug_master (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  schedule text not null check (schedule in ('H1','X')),
  list_version text,
  effective_from date,
  is_active integer default 1
);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  name text not null,
  address text,
  licence_no text,
  phone text,
  created_at timestamptz default now()
);

create table if not exists public.prescribers (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  name text not null,
  address text,
  reg_no text,
  created_at timestamptz default now()
);

-- Rule 65(3)(1)(a)-(g) + Rule 65(3)(h). Retain 3 years.
create table if not exists public.h1_entries (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  serial_no text not null,
  supply_date date not null,
  prescriber_name text not null,
  prescriber_address text not null,
  prescriber_reg_no text,
  patient_name text not null,
  patient_address text not null,
  drug_id uuid references public.drug_master(id),
  brand_name text not null,
  molecule text,
  qty_supplied integer not null check (qty_supplied > 0),
  unit text,
  manufacturer text not null,
  batch_no text not null,
  expiry_month text not null,
  bill_no text,
  pharmacist_id uuid references auth.users(id),
  serial_stamped_on_rx integer default 1,
  prescription_id uuid,
  created_at timestamptz default now(),
  unique (pharmacy_id, serial_no)
);

-- Rule 65(21)(b)(i)-(x). Bound register; retain >= 2 years (Rule 65(7)).
create table if not exists public.x_entries (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  drug_id uuid references public.drug_master(id),
  drug_name text not null,
  entry_type text not null check (entry_type in ('received','supplied')),
  txn_date date not null,
  qty_received integer,
  supplier_name text,
  supplier_address text,
  supplier_licence_no text,
  qty_supplied integer,
  manufacturer text,
  batch_no text,
  patient_name text,
  patient_address text,
  prescription_ref text,
  rx_duplicate_retained integer,
  bill_no text,
  bill_date date,
  pharmacist_id uuid references auth.users(id),
  prescription_id uuid,
  created_at timestamptz default now()
);

create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  file_name text,
  storage_path text,
  size_kb integer,
  uploaded_by uuid references auth.users(id),
  retention_until date,
  created_at timestamptz default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  actor_id uuid references auth.users(id),
  action text not null,
  entity text not null,
  entity_id uuid,
  details text,
  created_at timestamptz default now()
);

create index if not exists idx_h1_pharmacy_date on public.h1_entries (pharmacy_id, supply_date desc);
create index if not exists idx_x_pharmacy_drug on public.x_entries (pharmacy_id, drug_name);
create index if not exists idx_members_user on public.pharmacy_members (user_id);
create index if not exists idx_drug_schedule on public.drug_master (schedule);

-- Row Level Security: users see only pharmacies they are members of.
alter table public.pharmacies enable row level security;
alter table public.profiles enable row level security;
alter table public.pharmacy_members enable row level security;
alter table public.drug_master enable row level security;
alter table public.suppliers enable row level security;
alter table public.prescribers enable row level security;
alter table public.h1_entries enable row level security;
alter table public.x_entries enable row level security;
alter table public.prescriptions enable row level security;
alter table public.audit_log enable row level security;

create or replace function public.is_pharmacy_member(p_id uuid)
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.pharmacy_members m
    where m.pharmacy_id = p_id and m.user_id = auth.uid() and m.is_active = 1
  );
$$;

create policy "members read pharmacies" on public.pharmacies
  for select using (public.is_pharmacy_member(id) or owner_id = auth.uid());
create policy "owner writes pharmacies" on public.pharmacies
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "own profile" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy "members read memberships" on public.pharmacy_members
  for select using (public.is_pharmacy_member(pharmacy_id) or user_id = auth.uid());
create policy "owners manage memberships" on public.pharmacy_members
  for all using (exists (select 1 from public.pharmacies p where p.id = pharmacy_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.pharmacies p where p.id = pharmacy_id and p.owner_id = auth.uid()));

create policy "drug list readable" on public.drug_master for select using (true);

create policy "members crud suppliers" on public.suppliers
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));
create policy "members crud prescribers" on public.prescribers
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));
create policy "members crud h1" on public.h1_entries
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));
create policy "members crud x" on public.x_entries
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));
create policy "members crud prescriptions" on public.prescriptions
  for all using (public.is_pharmacy_member(pharmacy_id)) with check (public.is_pharmacy_member(pharmacy_id));
create policy "members read audit" on public.audit_log
  for select using (public.is_pharmacy_member(pharmacy_id));
create policy "members write audit" on public.audit_log
  for insert with check (public.is_pharmacy_member(pharmacy_id));
