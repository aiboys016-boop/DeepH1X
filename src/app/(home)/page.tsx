"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Building2,
  PlusCircle,
  Printer,
  Scale,
} from "lucide-react";
import toast from "react-hot-toast";
import useAuth from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import { useRegisters } from "@/hooks/useRegisters";
import { usePowerSync } from "@/lib/powersync/PowersyncProvider";
import { getSupabaseBrowserClient, isDirectSupabaseMode } from "@/lib/supabase/browser-client";
import { localIsoDate } from "@/lib/local-date";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import TrialBanner from "@/components/deeph1x/trial-banner";

export default function DashboardPage() {
  const { currentPharmacy, role, loading: authLoading, refresh: refreshAuth } = useAuth();
  const { db } = usePowerSync();
  const { t, lang } = useLanguage();
  const registers = useRegisters(currentPharmacy?.id);

  const [storeName, setStoreName] = useState("");
  const [licenceNo, setLicenceNo] = useState("");
  const [savingStore, setSavingStore] = useState(false);

  useEffect(() => {
    if (currentPharmacy?.name) setStoreName(currentPharmacy.name);
    if (currentPharmacy?.license_number) setLicenceNo(currentPharmacy.license_number);
  }, [currentPharmacy?.name, currentPharmacy?.license_number]);

  const needsSetup =
    role === "owner" && Boolean(currentPharmacy?.id) && !currentPharmacy?.license_number?.trim();

  const saveQuickSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPharmacy?.id) return;
    if (!storeName.trim()) {
      toast.error(lang === "hi" ? "फार्मेसी का नाम लिखें।" : "Please enter your store name.");
      return;
    }
    setSavingStore(true);
    try {
      const payload = {
        name: storeName.trim(),
        license_number: licenceNo.trim() || null,
        updated_at: new Date().toISOString(),
      };
      if (isDirectSupabaseMode()) {
        const client = getSupabaseBrowserClient();
        const { error } = await client
          .from("pharmacies")
          .update(payload)
          .eq("id", currentPharmacy.id);
        if (error) throw new Error(error.message);
      } else {
        await db
          .updateTable("pharmacies")
          .set(payload)
          .where("id", "=", currentPharmacy.id)
          .execute();
      }
      await refreshAuth();
      toast.success(lang === "hi" ? "स्टोर सेव हो गया।" : "Store details saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save store details.");
    } finally {
      setSavingStore(false);
    }
  };

  const today = localIsoDate();
  const year = new Date().getFullYear();
  const monthPrefix = `${year}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;

  const todayCount = registers.h1Entries.filter((e) => e.supply_date === today).length;
  const monthCount = registers.h1Entries.filter((e) => e.supply_date.startsWith(monthPrefix)).length;
  const gaps = registers.serialGaps(year);
  const expiring = registers.retentionExpiring(30);
  const allXDrugs = Array.from(new Set(registers.xEntries.map((e) => e.drug_name)));
  const xDrugs = allXDrugs.slice(0, 4);
  const recentH1 = registers.h1Entries.slice(0, 4);

  if (authLoading || registers.loading) {
    return (
      <main className="flex min-h-[400px] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p>{t("dashLoading")}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
      {/* Calm greeting (status badge lives once in the top header) */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("dashTitle")}</h1>
        <p className="mt-1 text-sm text-muted-foreground md:text-base">
          {currentPharmacy?.name ?? "My Pharmacy"}
          {currentPharmacy?.license_number ? ` · ${currentPharmacy.license_number}` : ""}
        </p>
      </div>

      {/* 7-day free trial status + Plans drawer */}
      <TrialBanner pharmacy={currentPharmacy} />

      {/* 10-second first-run setup — disappears once licence number is saved */}
      {needsSetup && (
        <Card className="border-2 border-teal-200 bg-teal-50/40">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-5 w-5 text-teal-700" />
              {lang === "hi"
                ? "10 सेकंड में अपनी फार्मेसी सेट करें"
                : "Set up your store in 10 seconds"}
            </CardTitle>
            <CardDescription>
              {lang === "hi"
                ? "ये जानकारी आपके हर प्रिंट रजिस्टर पेज पर दिखेगी।"
                : "This appears on your printed A4 register header."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveQuickSetup} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <div className="space-y-1.5">
                <Label htmlFor="qs-name">{lang === "hi" ? "फार्मेसी का नाम" : "Store name"}</Label>
                <Input
                  id="qs-name"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="e.g. Shree Medical Store"
                  className="bg-background"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qs-lic">
                  {lang === "hi" ? "ड्रग लाइसेंस नं." : "Drug Licence No."}{" "}
                  <span className="text-[11px] font-normal text-muted-foreground">
                    ({lang === "hi" ? "वैकल्पिक" : "Optional"})
                  </span>
                </Label>
                <Input
                  id="qs-lic"
                  value={licenceNo}
                  onChange={(e) => setLicenceNo(e.target.value)}
                  placeholder="e.g. DL-20B-12345"
                  className="bg-background"
                />
              </div>
              <Button type="submit" disabled={savingStore}>
                {savingStore ? "…" : lang === "hi" ? "सेव करें" : "Save"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* 2 unmistakable primary actions */}
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Button
          asChild
          size="lg"
          className="h-[76px] justify-between rounded-2xl bg-gradient-to-br from-[#0F766E] to-[#0B5A55] px-5 text-base font-semibold text-white shadow-md shadow-teal-900/15 transition-all hover:-translate-y-0.5 hover:shadow-lg"
        >
          <Link href="/entry">
            <span className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                <PlusCircle className="h-5 w-5" />
              </span>
              <span className="text-left">
                <span className="block leading-tight">
                  {lang === "hi" ? "नई H1 बिक्री जोड़ें" : "Add H1 Sale"}
                </span>
                <span className="block text-[11px] font-normal text-teal-100/85">
                  {lang === "hi" ? "3 आसान स्टेप्स · तुरंत सीरियल" : "3 quick steps · instant serial"}
                </span>
              </span>
            </span>
            <ArrowRight className="h-5 w-5 opacity-85" />
          </Link>
        </Button>

        <Button
          asChild
          variant="outline"
          size="lg"
          className="h-[76px] justify-between rounded-2xl border-slate-200/90 bg-white px-5 text-base font-semibold shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-300 hover:bg-teal-50/40 hover:shadow-md"
        >
          <Link href="/print">
            <span className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Printer className="h-5 w-5" />
              </span>
              <span className="text-left">
                <span className="block leading-tight text-slate-900">
                  {lang === "hi" ? "रजिस्टर प्रिंट / PDF" : "Print / Save PDF"}
                </span>
                <span className="block text-[11px] font-normal text-muted-foreground">
                  {lang === "hi" ? "A4 लैंडस्केप H1 और X" : "A4 landscape H1 & X"}
                </span>
              </span>
            </span>
            <ArrowRight className="h-5 w-5 text-muted-foreground" />
          </Link>
        </Button>
      </div>

      {/* Single alert banner only when an issue actually exists */}
      {(gaps.length > 0 || expiring.length > 0) && (
        <Link
          href="/owner"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 transition-colors hover:bg-amber-100/70"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
            <span className="min-w-0 break-words">
              {gaps.length > 0 && (
                <strong>
                  {lang === "hi" ? "छूटा सीरियल: " : "Missing serial: "}
                  {gaps.slice(0, 3).join(", ")}
                  {gaps.length > 3 ? ` (+${gaps.length - 3})` : ""}
                </strong>
              )}
              {gaps.length > 0 && expiring.length > 0 ? " · " : ""}
              {expiring.length > 0 && (
                <span>
                  {expiring.length}{" "}
                  {lang === "hi" ? "रिकॉर्ड 3 वर्ष पूरे होने वाले" : "record(s) nearing 3-yr end"}
                </span>
              )}
            </span>
          </span>
          <span className="shrink-0 font-semibold underline">{t("qaOwner")} →</span>
        </Link>
      )}

      {/* Compact, honest 3-stat strip */}
      <div className="grid grid-cols-3 divide-x divide-slate-200/80 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <Link href="/h1-register" className="p-4 text-center transition-colors hover:bg-teal-50/40">
          <p className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">{todayCount}</p>
          <p className="mt-1 text-xs font-medium text-muted-foreground">{lang === "hi" ? "आज H1" : "H1 Today"}</p>
        </Link>
        <Link href="/h1-register" className="p-4 text-center transition-colors hover:bg-teal-50/40">
          <p className="text-3xl font-extrabold tracking-tight text-teal-700 tabular-nums">{monthCount}</p>
          <p className="mt-1 text-xs font-medium text-muted-foreground">
            {lang === "hi" ? "इस महीने H1" : "H1 This month"}
          </p>
        </Link>
        <Link href="/xstock" className="p-4 text-center transition-colors hover:bg-rose-50/40">
          <p className="text-3xl font-extrabold tracking-tight text-rose-700 tabular-nums">{allXDrugs.length}</p>
          <p className="mt-1 text-xs font-medium text-muted-foreground">
            {lang === "hi" ? "X दवाएँ" : "X Medicines"}
          </p>
        </Link>
      </div>

      {/* Show clean welcome card if brand new; show live activity once data exists */}
      {registers.h1Entries.length === 0 && registers.xEntries.length === 0 ? (
        <Card className="border-dashed bg-muted/20">
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <BookOpenCheck className="h-9 w-9 text-teal-600" />
            <div>
              <p className="font-semibold">
                {lang === "hi" ? "आपका रजिस्टर तैयार है" : "Your register is ready"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {lang === "hi"
                  ? "पहली शेड्यूल H1 बिक्री दर्ज करने के लिए ऊपर 'नई H1 बिक्री जोड़ें' पर क्लिक करें।"
                  : "Click 'Add H1 Sale' above to record your first medicine sale."}
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/guide">{t("navGuide")}</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {recentH1.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <BookOpenCheck className="h-4 w-4 text-primary" />
                  {lang === "hi" ? "हाल की H1 बिक्री" : "Recent H1 Sales"}
                </CardTitle>
                <CardDescription>
                  {lang === "hi"
                    ? "आपकी सबसे ताज़ा सेव हुई एंट्री।"
                    : "Your latest saved entries."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {recentH1.map((e) => (
                  <div key={e.id} className="flex items-start justify-between gap-3 border-b border-dashed pb-2.5 last:border-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{e.brand_name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {e.patient_name} · {e.qty_supplied} {e.unit}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-[11px] font-semibold text-foreground">{e.serial_no}</p>
                      <p className="text-[11px] text-muted-foreground">{e.supply_date}</p>
                    </div>
                  </div>
                ))}
                <Button asChild variant="outline" size="sm" className="mt-1">
                  <Link href="/h1-register">{t("dashViewRegister")} →</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {xDrugs.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Scale className="h-4 w-4 text-primary" />
                  {lang === "hi" ? "शेड्यूल X बचा स्टॉक" : "Schedule X Stock Left"}
                </CardTitle>
                <CardDescription>
                  {lang === "hi"
                    ? "आपकी अलमारी में अभी उपलब्ध मात्रा।"
                    : "Current units left in your locked cupboard."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {xDrugs.map((d) => {
                  const { closing } = registers.balanceFor(d);
                  return (
                    <div key={d} className="flex items-center justify-between gap-2 border-b border-dashed pb-2 text-sm last:border-0">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-medium">{d}</span>
                        <Badge variant="destructive" className="shrink-0 bg-rose-50 text-rose-700">X</Badge>
                      </span>
                      <span className={`shrink-0 font-bold tabular-nums ${closing <= 2 ? "text-destructive" : ""}`}>
                        {closing}
                      </span>
                    </div>
                  );
                })}
                <Button asChild variant="outline" size="sm" className="mt-1">
                  <Link href="/xstock">{t("dashOpenLedger")} →</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </main>
  );
}
