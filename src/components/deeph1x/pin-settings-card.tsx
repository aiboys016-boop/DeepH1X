"use client";

import { useEffect, useState } from "react";
import { Cloud, KeyRound, Lock, ShieldCheck, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import {
  PIN_CHANGED_EVENT,
  disablePinCloudAndLocal,
  isValidPinFormat,
  loadPinPrefFromCloudOnce,
  lockPinSession,
  savePinToCloudAndLocal,
  verifyPinHash,
  type LocalPinRecord,
} from "@/lib/app-pin";
import { useLanguage } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PinSettingsCardProps {
  userId?: string | null;
}

export default function PinSettingsCard({ userId }: PinSettingsCardProps) {
  const { lang } = useLanguage();
  const [record, setRecord] = useState<LocalPinRecord | null>(null);
  const [mode, setMode] = useState<"idle" | "set" | "disable">("idle");
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    loadPinPrefFromCloudOnce(userId).then((rec) => {
      if (active) setRecord(rec);
    });
    const onChanged = () => {
      if (!active) return;
      loadPinPrefFromCloudOnce(userId).then((rec) => {
        if (active) setRecord(rec);
      });
    };
    window.addEventListener(PIN_CHANGED_EVENT, onChanged);
    return () => {
      active = false;
      window.removeEventListener(PIN_CHANGED_EVENT, onChanged);
    };
  }, [userId]);

  const resetInputs = () => {
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setMode("idle");
  };

  const handleDigits = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setter(e.target.value.replace(/\D/g, "").slice(0, 4));
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (!isValidPinFormat(newPin)) {
      toast.error(lang === "hi" ? "4 अंकों का PIN लिखें।" : "Enter a 4-digit PIN.");
      return;
    }
    if (newPin !== confirmPin) {
      toast.error(lang === "hi" ? "दोनों PIN मेल नहीं खाते।" : "PINs do not match.");
      return;
    }
    setBusy(true);
    try {
      const { cloudSynced, record: saved } = await savePinToCloudAndLocal(userId, newPin);
      setRecord(saved);
      resetInputs();
      toast.success(
        cloudSynced
          ? lang === "hi"
            ? "PIN सेव और क्लाउड सिंक हो गया।"
            : "PIN saved and synced to cloud."
          : lang === "hi"
            ? "PIN इस डिवाइस पर सेव हो गया (ऑनलाइन होने पर सिंक करें)।"
            : "PIN saved on this device."
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save PIN.");
    } finally {
      setBusy(false);
    }
  };

  const handleDisablePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setBusy(true);
    try {
      if (record?.enabled && record.hash && currentPin.length > 0) {
        const ok = await verifyPinHash(currentPin, record.hash);
        if (!ok) {
          toast.error(lang === "hi" ? "मौजूदा PIN गलत है।" : "Current PIN is incorrect.");
          setBusy(false);
          return;
        }
      }
      await disablePinCloudAndLocal(userId);
      setRecord({
        enabled: false,
        hash: null,
        updatedAt: new Date().toISOString(),
        syncedAt: new Date().toISOString(),
        failedAttempts: 0,
        lockedUntil: null,
      });
      resetInputs();
      toast.success(lang === "hi" ? "Quick PIN बंद कर दिया गया।" : "Quick Lock PIN disabled.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not disable PIN.");
    } finally {
      setBusy(false);
    }
  };

  if (!userId) return null;
  const enabled = Boolean(record?.enabled);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-5 w-5 text-primary" />
            {lang === "hi" ? "Quick Lock PIN (4-Digit)" : "Quick Lock PIN (4-Digit)"}
          </CardTitle>
          {enabled && (
            <Badge variant="outline" className="gap-1 border-teal-300 bg-teal-50 text-teal-800">
              {record?.syncedAt ? (
                <>
                  <Cloud className="h-3 w-3" />
                  {lang === "hi" ? "क्लाउड सिंक" : "Active · Synced"}
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3 w-3" />
                  {lang === "hi" ? "इस डिवाइस पर चालू" : "Active · Local"}
                </>
              )}
            </Badge>
          )}
        </div>
        <CardDescription>
          {lang === "hi"
            ? "काउंटर पर रोज़ email/password के बिना 4 अंकों के PIN से instant unlock करें। PIN का salted hash आपके अकाउंट में सिंक रहता है ताकि नए फोन पर भी मिले (0 extra login calls)।"
            : "Unlock instantly with a 4-digit PIN instead of typing your email and password. Only a salted PBKDF2 hash is synced to your account so it follows you to a new phone with zero extra login calls."}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {mode === "idle" && (
          <div className="flex flex-wrap gap-2">
            {!enabled ? (
              <Button type="button" onClick={() => setMode("set")}>
                <KeyRound className="mr-2 h-4 w-4" />
                {lang === "hi" ? "4-Digit PIN सेट करें" : "Set 4-Digit PIN"}
              </Button>
            ) : (
              <>
                <Button type="button" onClick={() => lockPinSession(userId)}>
                  <Lock className="mr-2 h-4 w-4" />
                  {lang === "hi" ? "अभी लॉक करें" : "Lock Now"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setMode("set")}>
                  {lang === "hi" ? "PIN बदलें" : "Change PIN"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setMode("disable")}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {lang === "hi" ? "PIN हटाएँ" : "Disable PIN"}
                </Button>
              </>
            )}
          </div>
        )}

        {mode === "set" && (
          <form onSubmit={handleSavePin} className="space-y-3 rounded-lg border bg-muted/30 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pin-new">
                  {lang === "hi" ? "नया 4-Digit PIN" : "New 4-digit PIN"}
                </Label>
                <Input
                  id="pin-new"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoComplete="new-password"
                  placeholder="••••"
                  value={newPin}
                  onChange={handleDigits(setNewPin)}
                  className="font-mono tracking-[0.4em]"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pin-confirm">
                  {lang === "hi" ? "PIN दोबारा डालें" : "Confirm PIN"}
                </Label>
                <Input
                  id="pin-confirm"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoComplete="new-password"
                  placeholder="••••"
                  value={confirmPin}
                  onChange={handleDigits(setConfirmPin)}
                  className="font-mono tracking-[0.4em]"
                  required
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy || newPin.length !== 4 || confirmPin.length !== 4}>
                {busy
                  ? lang === "hi"
                    ? "सेव हो रहा है…"
                    : "Saving…"
                  : lang === "hi"
                    ? "PIN सेव करें"
                    : "Save PIN"}
              </Button>
              <Button type="button" variant="ghost" onClick={resetInputs} disabled={busy}>
                {lang === "hi" ? "रद्द करें" : "Cancel"}
              </Button>
            </div>
          </form>
        )}

        {mode === "disable" && (
          <form onSubmit={handleDisablePin} className="space-y-3 rounded-lg border bg-muted/30 p-4">
            <div className="space-y-1.5">
              <Label htmlFor="pin-current">
                {lang === "hi"
                  ? "मौजूदा PIN डालें (या पहले से लॉग-इन हैं तो खाली छोड़ सकते हैं)"
                  : "Current PIN (optional since you are signed in)"}
              </Label>
              <Input
                id="pin-current"
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="off"
                placeholder="••••"
                value={currentPin}
                onChange={handleDigits(setCurrentPin)}
                className="max-w-[160px] font-mono tracking-[0.4em]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="destructive" disabled={busy}>
                {busy
                  ? lang === "hi"
                    ? "हट रहा है…"
                    : "Disabling…"
                  : lang === "hi"
                    ? "PIN बंद करें"
                    : "Disable PIN"}
              </Button>
              <Button type="button" variant="ghost" onClick={resetInputs} disabled={busy}>
                {lang === "hi" ? "रद्द करें" : "Cancel"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
