"use client";

import { useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { Button } from "@/components/ui/button";

interface GoogleAuthButtonProps {
  label?: string;
  dividerLabel?: string;
  onError?: (message: string | null) => void;
}

function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Instagram|FBAN|FBAV|WhatsApp|Line\/|wv\)/i.test(navigator.userAgent);
}

export default function GoogleAuthButton({
  label = "Continue with Google",
  dividerLabel = "or continue with email",
  onError,
}: GoogleAuthButtonProps) {
  const [busy, setBusy] = useState(false);

  const handleGoogle = async () => {
    onError?.(null);
    if (isInAppBrowser()) {
      onError?.(
        "Google login may be blocked inside this app browser. Tap ⋮ → Open in Chrome, or use Email & Password below."
      );
      return;
    }
    setBusy(true);
    try {
      const client = getSupabaseBrowserClient();
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/` : undefined;
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        if (/provider is not enabled|unsupported provider/i.test(error.message)) {
          onError?.(
            "Google Sign-In is not enabled in Supabase Auth yet. Please use Email & Password below."
          );
        } else {
          onError?.(error.message || "Could not start Google Sign-In.");
        }
        setBusy(false);
      }
    } catch (err) {
      onError?.(err instanceof Error ? err.message : "Could not start Google Sign-In.");
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Button
        type="button"
        variant="outline"
        className="w-full justify-center gap-2.5 border-slate-300 bg-white font-semibold text-slate-900 hover:bg-slate-50"
        disabled={busy}
        onClick={handleGoogle}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        <span>{busy ? "Redirecting to Google…" : label}</span>
      </Button>

      <div className="relative flex items-center justify-center">
        <div className="w-full border-t border-border" />
        <span className="shrink-0 bg-card px-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {dividerLabel}
        </span>
        <div className="w-full border-t border-border" />
      </div>
    </div>
  );
}
