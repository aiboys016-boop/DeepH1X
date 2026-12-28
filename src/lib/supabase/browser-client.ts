// Browser Supabase client backed by localStorage (NOT cookies).
//
// Why: @supabase/ssr's createBrowserClient persists the session in
// document.cookie. When NexPharm is embedded in a preview iframe
// (different origin / cross-site), modern browsers block third-party
// cookies — sign-in succeeds, but no cookie is stored, so the Next
// middleware saw "no session" and bounced the user back to /login.
// localStorage is origin-scoped and works in top-level windows AND
// iframes, so the session survives navigation either way.
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { DEMO_USER_ID } from "@/lib/powersync/seed";

const AUTH_STORAGE_KEY = "deeph1x-auth";
const DEMO_LOGIN_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true";

let browserClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const validProto = /^https:\/\//.test(url) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(url);
  return validProto && anonKey.length > 0;
}

export function hasPowerSyncServer(): boolean {
  const syncUrl = process.env.NEXT_PUBLIC_POWERSYNC_URL ?? "";
  const validProto = /^https:\/\//.test(syncUrl) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(syncUrl);
  return validProto && !syncUrl.includes("YOUR_");
}

export function isDirectSupabaseMode(): boolean {
  return isSupabaseConfigured() && !hasPowerSyncServer();
}

function readLocalSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (!parsed?.user?.id) return null;
    if (parsed.expires_at && parsed.expires_at < Math.floor(Date.now() / 1000)) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeLocalSession(session: Session | null): void {
  if (typeof window === "undefined") return;
  if (!session) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

function createOfflineStubClient(): SupabaseClient {
  const notConfiguredError = new Error(
    "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local (or use Demo login for local offline mode)."
  );

  const auth = {
    getSession: async () => ({
      data: { session: readLocalSession() },
      error: null,
    }),
    signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
      const demoEmail = process.env.NEXT_PUBLIC_DEMO_EMAIL || "demo@deeph1x.local";
      const demoPass = process.env.NEXT_PUBLIC_DEMO_PASSWORD || "offline-local-demo";
      if (DEMO_LOGIN_ENABLED && email === demoEmail && password === demoPass) {
        const nowSec = Math.floor(Date.now() / 1000);
        const session = {
          access_token: "local-offline-demo-token",
          refresh_token: "local-offline-demo-refresh",
          token_type: "bearer",
          expires_in: 86400,
          expires_at: nowSec + 86400,
          user: {
            id: DEMO_USER_ID,
            aud: "authenticated",
            role: "authenticated",
            email: demoEmail,
            user_metadata: { full_name: "Rajesh Gupta" },
            app_metadata: { provider: "local-offline" },
            created_at: new Date().toISOString(),
          },
        } as unknown as Session;
        writeLocalSession(session);
        return { data: { user: session.user, session }, error: null };
      }
      return { data: { user: null, session: null }, error: notConfiguredError };
    },
    signUp: async () => ({ data: { user: null, session: null }, error: notConfiguredError }),
    signInWithOAuth: async () => ({ data: { provider: "google", url: "" }, error: notConfiguredError }),
    resend: async () => ({ data: null, error: notConfiguredError }),
    resetPasswordForEmail: async () => ({ data: null, error: notConfiguredError }),
    updateUser: async () => ({ data: { user: null }, error: notConfiguredError }),
    signOut: async () => {
      writeLocalSession(null);
      return { error: null };
    },
    onAuthStateChange: () => ({
      data: { subscription: { unsubscribe: () => {} } },
    }),
  };

  const storageBucket = () => ({
    upload: async () => ({ data: null, error: notConfiguredError }),
    createSignedUrl: async () => ({ data: null, error: notConfiguredError }),
    remove: async () => ({ data: null, error: notConfiguredError }),
  });

  const dbTable = () => ({
    upsert: async () => ({ data: null, error: notConfiguredError }),
    insert: async () => ({ data: null, error: notConfiguredError }),
    update: () => ({ eq: async () => ({ data: null, error: notConfiguredError }) }),
    delete: () => ({ eq: async () => ({ data: null, error: notConfiguredError }) }),
    select: () => ({
      eq: async () => ({ data: null, error: notConfiguredError }),
      maybeSingle: async () => ({ data: null, error: notConfiguredError }),
    }),
  });

  return {
    auth,
    storage: { from: storageBucket },
    from: dbTable,
  } as unknown as SupabaseClient;
}

export function getSupabaseBrowserClient(): SupabaseClient {
  if (browserClient) return browserClient;

  if (!isSupabaseConfigured()) {
    browserClient = createOfflineStubClient();
    return browserClient;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  browserClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: AUTH_STORAGE_KEY,
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
    },
  });
  return browserClient;
}
