-- RLS regression test: Schedule H1 / X registers are append-only; photos not deletable.
-- Run against a Supabase project (SQL editor or execute_query). It inserts probe rows
-- as the table owner, checks an authenticated member's rights, then ALWAYS rolls back
-- by raising. Final message starts with PASS or FAIL.
--   demo member: 8157fd75-2d18-439c-b937-5845d8665ff3 (pharmacy 11111111-2222-4333-8444-555555555555)
do $$
declare
  p uuid := '11111111-2222-4333-8444-555555555555';
  u uuid := '8157fd75-2d18-439c-b937-5845d8665ff3';
  n int;
  fails text := '';
begin
  insert into h1_entries (id,pharmacy_id,serial_no,supply_date,prescriber_name,prescriber_address,
    patient_name,patient_address,brand_name,qty_supplied,manufacturer,batch_no,expiry_month)
  values ('aaaaaaaa-0000-4000-8000-00000000f001', p, 'RLS-TEST-H1', '2026-12-23', 'Dr', 'A',
    'Pt', 'A', 'Brand', 1, 'Mfr', 'B1', '2027-01');
  insert into x_entries (id,pharmacy_id,drug_name,entry_type,txn_date)
  values ('aaaaaaaa-0000-4000-8000-00000000f002', p, 'RLS-TEST-X', 'received', '2026-12-23');

  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  set local role authenticated;

  update h1_entries set patient_name = 'TAMPERED' where serial_no = 'RLS-TEST-H1';
  get diagnostics n = row_count;
  if n <> 0 then fails := fails || ' h1_update_allowed(' || n || ')'; end if;

  delete from h1_entries where serial_no = 'RLS-TEST-H1';
  get diagnostics n = row_count;
  if n <> 0 then fails := fails || ' h1_delete_allowed(' || n || ')'; end if;

  delete from x_entries where drug_name = 'RLS-TEST-X';
  get diagnostics n = row_count;
  if n <> 0 then fails := fails || ' x_delete_allowed(' || n || ')'; end if;

  delete from prescriptions where pharmacy_id = p;
  get diagnostics n = row_count;
  if n <> 0 then fails := fails || ' rx_delete_allowed(' || n || ')'; end if;

  reset role;
  if fails = '' then
    raise exception 'PASS register append-only; H1/X update+delete blocked; rx delete blocked (rolled back)';
  else
    raise exception 'FAIL%', fails;
  end if;
end $$;
