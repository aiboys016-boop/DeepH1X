// Browser Supabase client backed by localStorage (NOT cookies).
//
// Why: @supabase/ssr's createBrowserClient persists the session in
// document.cookie. When NexPharm is embedded in a preview iframe
// (different origin / cross-site), modern browsers block third-party
// cookies — sign-in succeeds, but no cookie is stored, so the Next
// middleware saw "no session" and bounced the user back to /login.
// localStorage is origin-scoped and works in top-level windows AND
// iframes, so the session survives navigation either way.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient {
  if (browserClient) return browserClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  browserClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: "deeph1x-auth",
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
    },
  });
  return browserClient;
}
