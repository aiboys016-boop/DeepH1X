-- Draft migration (NOT applied to live Supabase yet):
-- UP FSDA Circular FSDA/OC/2026-27/3208 public store disclosure page + weekly medicine stock list.
-- Strictly keeps private h1_entries, x_entries, prescriptions, and audit_log locked behind member RLS.

alter table public.pharmacies
  add column if not exists public_slug text,
  add column if not exists public_enabled integer default 0,
  add column if not exists public_mode text default 'retail',
  add column if not exists license_holder_name text,
  add column if not exists pharmacist_name text,
  add column if not exists pharmacist_reg_no text,
  add column if not exists pharmacist_photo_url text,
  add column if not exists public_stock_updated_at timestamptz;

alter table public.pharmacies
  drop constraint if exists pharmacies_public_mode_check;

alter table public.pharmacies
  add constraint pharmacies_public_mode_check check (public_mode in ('retail', 'hospital'));

create unique index if not exists pharmacies_public_slug_uniq
  on public.pharmacies (lower(public_slug))
  where public_slug is not null and btrim(public_slug) <> '';

create table if not exists public.public_stock_items (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  brand_name text not null,
  generic_name text,
  manufacturer text,
  pack_size text,
  qty_available integer not null default 0,
  mrp numeric(10, 2),
  ptr numeric(10, 2),
  ptc numeric(10, 2),
  in_stock integer not null default 1,
  updated_at timestamptz not null default now()
);

create index if not exists public_stock_items_pharmacy_idx
  on public.public_stock_items (pharmacy_id);

alter table public.public_stock_items enable row level security;

drop policy if exists "Members manage public stock items" on public.public_stock_items;
create policy "Members manage public stock items"
  on public.public_stock_items
  for all
  to authenticated
  using (public.is_pharmacy_member(pharmacy_id))
  with check (public.is_pharmacy_member(pharmacy_id));

-- Safe public read-only RPC: exposes ONLY statutory public disclosure fields for enabled stores.
-- Never exposes email, owner_id, gst_number, subscription details, H1/X registers, or patient data.
create or replace function public.get_public_store(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_store record;
  v_items jsonb;
begin
  select
    id,
    name,
    license_number,
    license_holder_name,
    address,
    city,
    state,
    pincode,
    phone,
    public_slug,
    public_mode,
    pharmacist_name,
    pharmacist_reg_no,
    pharmacist_photo_url,
    public_stock_updated_at
  into v_store
  from public.pharmacies
  where lower(public_slug) = lower(btrim(coalesce(p_slug, '')))
    and coalesce(public_enabled, 0) = 1
    and coalesce(is_active, 1) = 1
  limit 1;

  if not found then
    return null;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'brand_name', s.brand_name,
        'generic_name', s.generic_name,
        'manufacturer', s.manufacturer,
        'pack_size', s.pack_size,
        'qty_available', s.qty_available,
        'mrp', s.mrp,
        'ptr', s.ptr,
        'ptc', s.ptc,
        'in_stock', s.in_stock,
        'updated_at', s.updated_at
      )
      order by lower(s.brand_name) asc
    ),
    '[]'::jsonb
  )
  into v_items
  from public.public_stock_items s
  where s.pharmacy_id = v_store.id;

  return jsonb_build_object(
    'store', jsonb_build_object(
      'pharmacy_id', v_store.id,
      'slug', v_store.public_slug,
      'mode', coalesce(v_store.public_mode, 'retail'),
      'store_name', coalesce(v_store.name, 'Medical Store'),
      'license_number', v_store.license_number,
      'license_holder_name', v_store.license_holder_name,
      'address', v_store.address,
      'city', v_store.city,
      'state', v_store.state,
      'pincode', v_store.pincode,
      'phone', v_store.phone,
      'pharmacist_name', v_store.pharmacist_name,
      'pharmacist_reg_no', v_store.pharmacist_reg_no,
      'pharmacist_photo_url', v_store.pharmacist_photo_url,
      'stock_updated_at', v_store.public_stock_updated_at
    ),
    'items', v_items
  );
end;
$$;

revoke all on function public.get_public_store(text) from public;
grant execute on function public.get_public_store(text) to anon, authenticated;
