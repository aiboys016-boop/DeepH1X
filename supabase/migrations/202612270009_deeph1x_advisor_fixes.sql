-- DeepH1X security advisor fixes:
-- 1. Enable RLS (default-deny) on public.restore_err so PostgREST cannot expose restore log SQL/errors.
-- 2. Revoke direct EXECUTE on trigger function public.x_entries_stock_guard() from public/anon/authenticated.
--    Postgres triggers continue firing x_entries_stock_guard() normally on x_entries writes.

alter table if exists public.restore_err enable row level security;

revoke execute on function public.x_entries_stock_guard() from public, anon, authenticated;
