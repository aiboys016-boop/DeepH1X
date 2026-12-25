-- ============================================================================
-- DeepH1X — patch 002
-- 1. Schedule X: Rule 65(11) repeat-dispensing + Rule 65(9)(b) written-order
--    capture columns on x_entries (were missing from patch 001).
-- 2. Prescription photo persistence: private Supabase Storage bucket
--    `prescriptions` + member-scoped policies + photo_pending flag so an
--    offline capture is still traceable until the file reaches Storage.
-- ============================================================================

-- 1. x_entries — Rule 65(11) / 65(9)(b) ------------------------------------
alter table public.x_entries
  add column if not exists supply_type text,           -- 'retail' | 'written_order'
  add column if not exists written_order_ref text,     -- Rule 65(9)(b) order reference
  add column if not exists written_order_retained integer default 0,
  add column if not exists repeat_dispensed integer default 0,   -- Rule 65(11)
  add column if not exists repeat_authorised integer default 0;  -- Rule 65(11)

comment on column public.x_entries.supply_type is
  'retail = supplied against prescription Rule 65(9)(a); written_order = Rule 65(9)(b) institution supply';
comment on column public.x_entries.repeat_dispensed is
  'Rule 65(11): 1 when this supply is a repeat, which is only lawful when repeat_authorised = 1';

-- 2. prescriptions — offline capture traceability --------------------------
alter table public.prescriptions
  add column if not exists photo_pending integer default 0,
  add column if not exists mime_type text,
  add column if not exists file_size_bytes bigint;

comment on column public.prescriptions.photo_pending is
  '1 when the image was captured offline and is not yet in Storage (storage_path null)';

-- 3. Storage bucket (private) ---------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'prescriptions',
  'prescriptions',
  false,
  10485760, -- 10 MB, matches the UI hint
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Path convention: {pharmacy_id}/{prescription_uuid}-{filename}
-- so the first folder segment is the tenancy check.
drop policy if exists "members upload prescription photos" on storage.objects;
create policy "members upload prescription photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'prescriptions'
    and public.is_pharmacy_member(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "members read prescription photos" on storage.objects;
create policy "members read prescription photos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'prescriptions'
    and public.is_pharmacy_member(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "members delete prescription photos" on storage.objects;
create policy "members delete prescription photos" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'prescriptions'
    and public.is_pharmacy_member(((storage.foldername(name))[1])::uuid)
  );
