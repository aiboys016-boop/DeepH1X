"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { emailProblem, emailTypoSuggestion, normalizeEmail } from "@/lib/email";
import { passwordProblem } from "@/lib/password";
import GoogleAuthButton from "@/components/deeph1x/google-auth-button";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resendMsg, setResendMsg] = useState<string | null>(null);

  const suggestion = emailTypoSuggestion(email);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = normalizeEmail(email);
    const emailErr = emailProblem(cleanedEmail);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    const pwError = passwordProblem(password);
    if (pwError) {
      setError(pwError);
      return;
    }
    setBusy(true);
    setError(null);
    const client = getSupabaseBrowserClient();
    const emailRedirectTo =
      typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;
    const { data, error: signUpErr } = await client.auth.signUp({
      email: cleanedEmail,
      password,
      options: { data: { full_name: name.trim() }, emailRedirectTo },
    });
    setBusy(false);
    if (signUpErr) {
      // Anti-enumeration: existing accounts fall through to the exact same confirmation screen.
      if (/already\s+registered|already\s+exists/i.test(signUpErr.message)) {
        setPendingEmail(cleanedEmail);
        return;
      }
      if (/rate limit|too many/i.test(signUpErr.message)) {
        setError("Too many attempts. Please wait a minute and try again.");
      } else if (/failed to fetch|network/i.test(signUpErr.message)) {
        setError("Unable to reach server. Check your internet connection and try again.");
      } else {
        setError("Unable to create account right now. Please check your details and try again.");
      }
      return;
    }
    // Supabase returns an empty identities array when the account already exists.
    // Route to the exact same confirmation screen to prevent email enumeration.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setPendingEmail(cleanedEmail);
      return;
    }
    if (!data.session) {
      setPendingEmail(cleanedEmail);
      return;
    }
    router.replace("/");
  };

  const resend = async () => {
    if (!pendingEmail) return;
    setBusy(true);
    setResendMsg(null);
    setError(null);
    const client = getSupabaseBrowserClient();
    const emailRedirectTo =
      typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;
    const { error: resendErr } = await client.auth.resend({
      type: "signup",
      email: pendingEmail,
      options: { emailRedirectTo },
    });
    setBusy(false);
    if (resendErr && /rate limit|too many/i.test(resendErr.message)) {
      setError("Too many attempts. Please wait a minute and try again.");
      return;
    }
    setResendMsg("If an unconfirmed account exists for this email, we sent a confirmation link. Please check your inbox and spam folder.");
  };

  if (pendingEmail) {
    return (
      <Card>
        <CardHeader className="space-y-1.5 text-center">
          <div className="mx-auto mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-teal-700">
            <MailCheck className="h-5 w-5" />
          </div>
          <CardTitle className="text-xl">Check your email</CardTitle>
          <CardDescription>
            If <strong>{pendingEmail}</strong> can be registered, we sent a confirmation link. Already have an account? Sign in or reset your password.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {resendMsg && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {resendMsg}
            </p>
          )}
          {error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}
          <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={resend}>
            {busy ? "Sending…" : "Resend verification email"}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button asChild variant="outline">
              <Link href="/forgot-password">Forgot password?</Link>
            </Button>
            <Button asChild>
              <Link href="/login">Go to sign in</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-xl">Create pharmacy account</CardTitle>
        <CardDescription>
          Register your store to start a 7-day free trial of the H1 + X register. No card required.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <GoogleAuthButton label="Start 7-day trial with Google" onError={setError} />
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Full name</Label>
            <Input id="name" placeholder="Rajesh Gupta" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="you@pharmacy.in" value={email} onChange={(e) => setEmail(e.target.value)} required />
            {suggestion && (
              <p className="text-xs text-amber-700">
                Did you mean{" "}
                <button
                  type="button"
                  className="font-semibold underline underline-offset-2"
                  onClick={() => setEmail(suggestion)}
                >
                  {suggestion}
                </button>
                ?
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete="new-password" placeholder="Min. 8 characters, letters + numbers" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            <p className="text-xs text-muted-foreground">At least 8 characters, including one letter and one number.</p>
          </div>
          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              <p>{error}</p>
            </div>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Creating…" : "Create account"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Already registered?{" "}
          <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
