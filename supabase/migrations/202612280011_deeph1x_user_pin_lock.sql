-- Per-user cloud-synced Quick Lock PIN preference (stores salted PBKDF2 hash ONLY, never plaintext).
CREATE TABLE IF NOT EXISTS public.user_security_prefs (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  pin_hash text,
  pin_enabled boolean NOT NULL DEFAULT false,
  pin_updated_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_security_prefs_hash_required CHECK (pin_enabled = false OR pin_hash IS NOT NULL)
);

ALTER TABLE public.user_security_prefs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.user_security_prefs FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_security_prefs TO authenticated;

DROP POLICY IF EXISTS user_security_prefs_select_own ON public.user_security_prefs;
CREATE POLICY user_security_prefs_select_own
  ON public.user_security_prefs
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS user_security_prefs_insert_own ON public.user_security_prefs;
CREATE POLICY user_security_prefs_insert_own
  ON public.user_security_prefs
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS user_security_prefs_update_own ON public.user_security_prefs;
CREATE POLICY user_security_prefs_update_own
  ON public.user_security_prefs
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS user_security_prefs_delete_own ON public.user_security_prefs;
CREATE POLICY user_security_prefs_delete_own
  ON public.user_security_prefs
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
