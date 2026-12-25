-- 202612230003 — Register immutability (Rule 65) + retention protection
--
-- Defect found in audit (23 Dec 2026, verified live with an authenticated
-- member role inside a rolled-back transaction):
--   * "members crud h1" / "members crud x" were FOR ALL, so a member could
--     UPDATE or DELETE a Schedule H1 / X register row. A statutory register
--     must be append-only: a correction is a new entry, never an edit.
--   * "members crud prescriptions" allowed DELETE of the prescription record,
--     and "members delete prescription photos" allowed deleting the stored
--     image — both before the 3-year retention window (retention_until).
--
-- Fix: h1_entries / x_entries become SELECT + INSERT only; prescriptions
-- become SELECT + INSERT + UPDATE (UPDATE is needed for photo_pending /
-- storage_path); no DELETE policy on prescriptions or storage.objects.
-- With RLS on and no matching policy, UPDATE/DELETE is denied by default.

-- ---------- h1_entries: append-only ----------
drop policy if exists "members crud h1" on public.h1_entries;

create policy "members read h1" on public.h1_entries
  for select to authenticated
  using (public.is_pharmacy_member(pharmacy_id));

create policy "members insert h1" on public.h1_entries
  for insert to authenticated
  with check (public.is_pharmacy_member(pharmacy_id));

-- ---------- x_entries: append-only ----------
drop policy if exists "members crud x" on public.x_entries;

create policy "members read x" on public.x_entries
  for select to authenticated
  using (public.is_pharmacy_member(pharmacy_id));

create policy "members insert x" on public.x_entries
  for insert to authenticated
  with check (public.is_pharmacy_member(pharmacy_id));

-- ---------- prescriptions: no delete before retention ----------
drop policy if exists "members crud prescriptions" on public.prescriptions;

create policy "members read prescriptions" on public.prescriptions
  for select to authenticated
  using (public.is_pharmacy_member(pharmacy_id));

create policy "members insert prescriptions" on public.prescriptions
  for insert to authenticated
  with check (public.is_pharmacy_member(pharmacy_id));

create policy "members update prescriptions" on public.prescriptions
  for update to authenticated
  using (public.is_pharmacy_member(pharmacy_id))
  with check (public.is_pharmacy_member(pharmacy_id));

-- ---------- storage: photos cannot be deleted by members ----------
drop policy if exists "members delete prescription photos" on storage.objects;
