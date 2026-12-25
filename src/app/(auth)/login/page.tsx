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

// Demo login is OFF unless explicitly enabled at build time. Never enable it in
// production: the demo credentials are shipped in the client bundle.
const DEMO_LOGIN_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signIn = async (e?: React.FormEvent, useDemo = false) => {
    e?.preventDefault();
    if (useDemo && !DEMO_LOGIN_ENABLED) return;
    setBusy(true);
    setError(null);
    const client = getSupabaseBrowserClient();
    const { error } = await client.auth.signInWithPassword({
      email: useDemo ? "demo@deeph1x.com" : email,
      password: useDemo ? "DeepH1X@123" : password,
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.replace("/");
  };

  return (
    <Card>
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-xl">Sign in to DeepH1X</CardTitle>
        <CardDescription>
          Schedule H1 + X compliance register — offline-first at the counter.
        </CardDescription>
      </CardHeader>
      <CardContent>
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
            <Label htmlFor="password">Password</Label>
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
          {error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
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
