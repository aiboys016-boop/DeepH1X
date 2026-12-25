-- Auto-provision profile, starter pharmacy, and owner membership on signup.
-- Prevents newly registered Supabase Auth users from landing with role = 'none'.
-- Apply in Supabase SQL Editor or via migration tool when ready.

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

  insert into public.pharmacies (name, email, owner_id, subscription_plan, is_active)
  values (v_name || '''s Pharmacy', new.email, new.id, 'free', 1)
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
