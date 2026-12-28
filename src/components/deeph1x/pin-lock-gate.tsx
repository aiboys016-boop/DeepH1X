"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Delete, LogOut, ShieldCheck } from "lucide-react";
import {
  PIN_CHANGED_EVENT,
  PIN_LENGTH,
  PIN_LOCK_EVENT,
  PIN_MAX_ATTEMPTS,
  clearLocalPin,
  clearPinFailures,
  isPinSessionUnlocked,
  loadPinPrefFromCloudOnce,
  markPinSessionUnlocked,
  readLocalPin,
  recordFailedPinAttempt,
  verifyPinHash,
} from "@/lib/app-pin";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { useLanguage } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

interface PinLockGateProps {
  userId: string;
  userEmail: string;
  userName?: string | null;
  children: React.ReactNode;
}

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export default function PinLockGate({
  userId,
  userEmail,
  userName,
  children,
}: PinLockGateProps) {
  const { lang } = useLanguage();
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "locked" | "unlocked">("checking");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);

  const evaluateLockState = useCallback(async () => {
    if (!userId) {
      setStatus("unlocked");
      return;
    }
    if (isPinSessionUnlocked(userId)) {
      setStatus("unlocked");
      return;
    }
    const local = await loadPinPrefFromCloudOnce(userId);
    if (!local.enabled || !local.hash) {
      setStatus("unlocked");
      return;
    }
    const remaining = local.lockedUntil ? Math.ceil((local.lockedUntil - Date.now()) / 1000) : 0;
    setCooldownSec(remaining > 0 ? remaining : 0);
    setPin("");
    setError(null);
    setStatus("locked");
  }, [userId]);

  useEffect(() => {
    evaluateLockState();
  }, [evaluateLockState]);

  useEffect(() => {
    const onLock = () => {
      setPin("");
      setError(null);
      setStatus("locked");
    };
    const onChanged = () => {
      const latest = readLocalPin(userId);
      if (!latest.enabled || isPinSessionUnlocked(userId)) {
        setStatus("unlocked");
      }
    };
    window.addEventListener(PIN_LOCK_EVENT, onLock);
    window.addEventListener(PIN_CHANGED_EVENT, onChanged);
    return () => {
      window.removeEventListener(PIN_LOCK_EVENT, onLock);
      window.removeEventListener(PIN_CHANGED_EVENT, onChanged);
    };
  }, [userId]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  const attemptUnlock = useCallback(
    async (candidate: string) => {
      if (verifying || cooldownSec > 0 || candidate.length !== PIN_LENGTH) return;
      const local = readLocalPin(userId);
      if (local.lockedUntil && local.lockedUntil > Date.now()) {
        setCooldownSec(Math.ceil((local.lockedUntil - Date.now()) / 1000));
        setPin("");
        return;
      }
      setVerifying(true);
      setError(null);
      try {
        const ok = await verifyPinHash(candidate, local.hash);
        if (ok) {
          clearPinFailures(userId);
          markPinSessionUnlocked(userId);
          setPin("");
          setStatus("unlocked");
        } else {
          const next = recordFailedPinAttempt(userId);
          setPin("");
          if (next.lockedUntil && next.lockedUntil > Date.now()) {
            const secs = Math.ceil((next.lockedUntil - Date.now()) / 1000);
            setCooldownSec(secs);
            setError(
              lang === "hi"
                ? `बहुत गलत प्रयास। ${secs} सेकंड बाद कोशिश करें।`
                : `Too many wrong attempts. Try again in ${secs}s.`
            );
          } else {
            const left = Math.max(1, PIN_MAX_ATTEMPTS - next.failedAttempts);
            setError(
              lang === "hi"
                ? `गलत PIN। ${left} प्रयास बाकी।`
                : `Wrong PIN. ${left} attempt${left === 1 ? "" : "s"} left.`
            );
          }
        }
      } catch (err) {
        setPin("");
        setError(err instanceof Error ? err.message : "Could not verify PIN.");
      } finally {
        setVerifying(false);
      }
    },
    [cooldownSec, lang, userId, verifying]
  );

  const pushDigit = useCallback(
    (digit: string) => {
      if (verifying || cooldownSec > 0) return;
      setPin((prev) => {
        if (prev.length >= PIN_LENGTH) return prev;
        const next = prev + digit;
        if (next.length === PIN_LENGTH) {
          window.setTimeout(() => void attemptUnlock(next), 60);
        }
        return next;
      });
    },
    [attemptUnlock, cooldownSec, verifying]
  );

  const popDigit = useCallback(() => {
    if (verifying) return;
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  }, [verifying]);

  useEffect(() => {
    if (status !== "locked") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        pushDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        popDigit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [popDigit, pushDigit, status]);

  const handleForgotPin = async () => {
    clearLocalPin(userId);
    const client = getSupabaseBrowserClient();
    await client.auth.signOut().catch(() => {});
    router.replace("/login");
  };

  if (status === "checking") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
        <div className="h-9 w-9 animate-spin rounded-full border-3 border-primary border-t-transparent" />
        <p className="text-sm font-medium tracking-tight text-foreground">DeepH1X</p>
      </div>
    );
  }

  if (status === "unlocked") {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-xs rounded-2xl border bg-card p-6 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold tracking-tight">
          {lang === "hi" ? "PIN से अनलॉक करें" : "Unlock DeepH1X"}
        </h1>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {userName || userEmail}
        </p>

        <div
          className="mt-6 flex items-center justify-center gap-4"
          role="status"
          aria-label={`${pin.length} of ${PIN_LENGTH} digits entered`}
        >
          {Array.from({ length: PIN_LENGTH }).map((_, i) => (
            <span
              key={i}
              className={`h-3.5 w-3.5 rounded-full border-2 transition-all ${
                i < pin.length
                  ? "scale-110 border-primary bg-primary"
                  : "border-muted-foreground/40 bg-transparent"
              }`}
            />
          ))}
        </div>

        <div className="mt-3 min-h-[20px]">
          {error ? (
            <p className="text-xs font-medium text-destructive">{error}</p>
          ) : cooldownSec > 0 ? (
            <p className="text-xs font-medium text-amber-600">
              {lang === "hi"
                ? `${cooldownSec} सेकंड प्रतीक्षा करें…`
                : `Locked · wait ${cooldownSec}s…`}
            </p>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              {lang === "hi" ? "4 अंकों का PIN डालें" : "Enter your 4-digit PIN"}
            </p>
          )}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {DIGITS.map((d) => (
            <button
              key={d}
              type="button"
              disabled={verifying || cooldownSec > 0}
              onClick={() => pushDigit(d)}
              className="flex h-13 items-center justify-center rounded-xl border bg-background text-lg font-semibold text-foreground transition-colors hover:bg-muted active:scale-95 disabled:opacity-40"
            >
              {d}
            </button>
          ))}
          <div />
          <button
            type="button"
            disabled={verifying || cooldownSec > 0}
            onClick={() => pushDigit("0")}
            className="flex h-13 items-center justify-center rounded-xl border bg-background text-lg font-semibold text-foreground transition-colors hover:bg-muted active:scale-95 disabled:opacity-40"
          >
            0
          </button>
          <button
            type="button"
            disabled={verifying || pin.length === 0}
            onClick={popDigit}
            aria-label="Backspace"
            className="flex h-13 items-center justify-center rounded-xl border bg-background text-muted-foreground transition-colors hover:bg-muted active:scale-95 disabled:opacity-40"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleForgotPin}
          className="mt-5 w-full text-xs text-muted-foreground hover:text-foreground"
        >
          <LogOut className="mr-1.5 h-3.5 w-3.5" />
          {lang === "hi"
            ? "PIN भूल गए? Email / Google से लॉगिन करें"
            : "Forgot PIN? Sign in with Email / Google"}
        </Button>
      </div>
    </div>
  );
}
