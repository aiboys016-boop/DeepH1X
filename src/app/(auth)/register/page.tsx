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

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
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
    setAlreadyRegistered(false);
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
      if (/already\s+registered|already\s+exists/i.test(signUpErr.message)) {
        setAlreadyRegistered(true);
        setError("This email is already registered. Please sign in or reset your password.");
      } else {
        setError(signUpErr.message);
      }
      return;
    }
    // Supabase returns an empty identities array instead of an error when
    // email confirmation is enabled and the account already exists.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setAlreadyRegistered(true);
      setError("This email is already registered. Please sign in or reset your password.");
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
    if (resendErr) {
      setError(resendErr.message);
      return;
    }
    setResendMsg("Verification email sent again. Please check your inbox and spam folder.");
  };

  if (pendingEmail) {
    return (
      <Card>
        <CardHeader className="space-y-1.5 text-center">
          <div className="mx-auto mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-teal-700">
            <MailCheck className="h-5 w-5" />
          </div>
          <CardTitle className="text-xl">Verify your email</CardTitle>
          <CardDescription>
            We sent a confirmation link to <strong>{pendingEmail}</strong>. Click it before signing in.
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
          <Button asChild className="w-full">
            <Link href="/login">Go to sign in</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-xl">Create pharmacy account</CardTitle>
        <CardDescription>
          Register your store to start the H1 + X register. Pilot plan included.
        </CardDescription>
      </CardHeader>
      <CardContent>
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
            <div className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              <p>{error}</p>
              {alreadyRegistered && (
                <div className="flex flex-wrap gap-3 text-xs font-semibold">
                  <Link href="/login" className="underline underline-offset-2">
                    Sign in instead
                  </Link>
                  <Link href="/forgot-password" className="underline underline-offset-2">
                    Forgot password?
                  </Link>
                </div>
              )}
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
