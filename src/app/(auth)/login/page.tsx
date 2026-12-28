"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { emailProblem, normalizeEmail } from "@/lib/email";
import GoogleAuthButton from "@/components/deeph1x/google-auth-button";

// Demo login is OFF unless explicitly enabled at build time (local offline preview only).
// Credentials are never hardcoded in source or compiled into production bundles.
const DEMO_LOGIN_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true";
const DEMO_EMAIL = process.env.NEXT_PUBLIC_DEMO_EMAIL || "demo@deeph1x.local";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [canResendEmail, setCanResendEmail] = useState<string | null>(null);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signIn = async (e?: React.FormEvent, useDemo = false) => {
    e?.preventDefault();
    if (useDemo && !DEMO_LOGIN_ENABLED) return;
    const cleanedEmail = useDemo ? DEMO_EMAIL : normalizeEmail(email);
    if (!useDemo) {
      const emailErr = emailProblem(cleanedEmail);
      if (emailErr) {
        setError(emailErr);
        return;
      }
    }
    setBusy(true);
    setError(null);
    setCanResendEmail(null);
    setResendMsg(null);
    const client = getSupabaseBrowserClient();
    const { error } = await client.auth.signInWithPassword({
      email: cleanedEmail,
      password: useDemo ? (process.env.NEXT_PUBLIC_DEMO_PASSWORD || "offline-local-demo") : password,
    });
    setBusy(false);
    if (error) {
      if (/rate limit|too many/i.test(error.message)) {
        setError("Too many attempts. Please wait a minute and try again.");
      } else if (/failed to fetch|network/i.test(error.message)) {
        setError("Unable to reach server. Check your internet connection and try again.");
      } else {
        // Unified anti-enumeration message: never reveal whether the email exists or is unconfirmed.
        if (!useDemo) setCanResendEmail(cleanedEmail);
        setError("Invalid email or password. If you just signed up, confirm your email or reset your password.");
      }
      return;
    }
    router.replace("/");
  };

  const resendConfirmation = async () => {
    if (!canResendEmail) return;
    setBusy(true);
    setResendMsg(null);
    setError(null);
    const client = getSupabaseBrowserClient();
    const emailRedirectTo =
      typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;
    const { error: resendErr } = await client.auth.resend({
      type: "signup",
      email: canResendEmail,
      options: { emailRedirectTo },
    });
    setBusy(false);
    if (resendErr && /rate limit|too many/i.test(resendErr.message)) {
      setError("Too many attempts. Please wait a minute and try again.");
      return;
    }
    setResendMsg("If an unconfirmed account exists for this email, we sent a confirmation link. Please check your inbox and spam folder.");
  };

  return (
    <Card>
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-xl">Sign in to DeepH1X</CardTitle>
        <CardDescription>
          Schedule H1 + X compliance register — offline-first at the counter.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <GoogleAuthButton label="Continue with Google" onError={setError} />
        <form onSubmit={(e) => signIn(e)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@pharmacy.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {resendMsg && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {resendMsg}
            </p>
          )}
          {error && (
            <div className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              <p>{error}</p>
              {canResendEmail && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={resendConfirmation}
                  className="text-xs font-semibold underline underline-offset-2"
                >
                  Resend confirmation email
                </button>
              )}
            </div>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
        {DEMO_LOGIN_ENABLED && (
          <Button
            variant="secondary"
            className="mt-3 w-full"
            disabled={busy}
            onClick={() => signIn(undefined, true)}
          >
            <ShieldCheck className="mr-2 h-4 w-4" />
            Login as Demo Pharmacist
          </Button>
        )}
        <p className="mt-4 text-center text-sm text-muted-foreground">
          New pharmacy?{" "}
          <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">
            Create account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
