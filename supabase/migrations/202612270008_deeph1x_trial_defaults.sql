-- Draft migration (NOT applied yet): start new signups on an explicit 7-day free trial.
-- Existing accounts with subscription_plan = 'free' and NULL expiry continue working via created_at + 7 days in UI.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_pharmacy_id uuid;
  v_name text;
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1), 'My Pharmacy');

  insert into public.pharmacies (name, email, owner_id, subscription_plan, subscription_expires_at, is_active)
  values (v_name || '''s Pharmacy', new.email, new.id, 'trial', now() + interval '7 days', 1)
  returning id into v_pharmacy_id;

  insert into public.profiles (id, full_name, email, default_pharmacy_id)
  values (new.id, v_name, new.email, v_pharmacy_id)
  on conflict (id) do update
    set full_name = coalesce(public.profiles.full_name, excluded.full_name),
        email = coalesce(public.profiles.email, excluded.email),
        default_pharmacy_id = coalesce(public.profiles.default_pharmacy_id, excluded.default_pharmacy_id);

  insert into public.pharmacy_members (pharmacy_id, user_id, role, is_active, invited_by)
  values (v_pharmacy_id, new.id, 'owner', 1, new.id)
  on conflict (pharmacy_id, user_id) do nothing;

  return new;
end;
$$;
