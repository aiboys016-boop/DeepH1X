"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Building2,
  Clock,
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
import { retentionUntil, daysLeft } from "@/lib/compliance";
import { localIsoDate } from "@/lib/local-date";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ConnectionStatusBadge from "@/components/deeph1x/connection-status-badge";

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
  const xDrugs = Array.from(new Set(registers.xEntries.map((e) => e.drug_name))).slice(0, 4);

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
    <main className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-6">
      {/* Calm greeting */}
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("dashTitle")}</h1>
          <ConnectionStatusBadge />
        </div>
        <p className="mt-1 text-sm text-muted-foreground md:text-base">
          {currentPharmacy?.name ?? "My Pharmacy"}
          {currentPharmacy?.license_number ? ` · ${currentPharmacy.license_number}` : ""}
        </p>
      </div>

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
                <Label htmlFor="qs-lic">{lang === "hi" ? "ड्रग लाइसेंस नं." : "Drug Licence No."}</Label>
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
      <div className="grid gap-3 sm:grid-cols-2">
        <Button asChild size="lg" className="h-16 justify-between px-5 text-base font-semibold shadow-sm">
          <Link href="/entry">
            <span className="flex items-center gap-3">
              <PlusCircle className="h-6 w-6" />
              {lang === "hi" ? "नई H1 बिक्री जोड़ें" : "Add H1 Sale"}
            </span>
            <ArrowRight className="h-5 w-5 opacity-80" />
          </Link>
        </Button>

        <Button
          asChild
          variant="outline"
          size="lg"
          className="h-16 justify-between px-5 text-base font-semibold shadow-sm"
        >
          <Link href="/print">
            <span className="flex items-center gap-3">
              <Printer className="h-6 w-6 text-primary" />
              {lang === "hi" ? "रजिस्टर प्रिंट / PDF" : "Print / Save PDF"}
            </span>
            <ArrowRight className="h-5 w-5 text-muted-foreground" />
          </Link>
        </Button>
      </div>

      {/* Single alert banner only when an issue actually exists */}
      {(gaps.length > 0 || expiring.length > 0) && (
        <Link
          href="/owner"
          className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 transition-colors hover:bg-amber-100/70"
        >
          <span className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              {gaps.length > 0 && (
                <strong>
                  {gaps.length}{" "}
                  {lang === "hi" ? "सीरियल नंबर छूटा हुआ" : "missing serial number(s)"}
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

      {/* Compact, quiet stats strip */}
      <div className="grid grid-cols-3 divide-x rounded-xl border bg-card shadow-sm">
        <Link href="/h1-register" className="p-4 text-center transition-colors hover:bg-muted/40">
          <p className="text-2xl font-extrabold tabular-nums">{todayCount}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{lang === "hi" ? "आज" : "Today"}</p>
        </Link>
        <Link href="/h1-register" className="p-4 text-center transition-colors hover:bg-muted/40">
          <p className="text-2xl font-extrabold tabular-nums">{monthCount}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {lang === "hi" ? "इस महीने" : "This month"}
          </p>
        </Link>
        <Link href="/xstock" className="p-4 text-center transition-colors hover:bg-muted/40">
          <p className="text-2xl font-extrabold tabular-nums">{registers.xEntries.length}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {lang === "hi" ? "X स्टॉक" : "X stock"}
          </p>
        </Link>
      </div>

      {/* Show clean secondary links if brand new; show live lists once data exists */}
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
          {registers.h1Entries.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="h-4 w-4 text-primary" /> {t("retentionTitle")}
                </CardTitle>
                <CardDescription>{t("retentionDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {registers.h1Entries.slice(0, 4).map((e) => {
                  const until = retentionUntil(e.supply_date, 3);
                  const left = daysLeft(until);
                  const pct = Math.min(100, Math.max(4, 100 - (left / 1095) * 100));
                  return (
                    <div key={e.id} className="grid grid-cols-[120px_1fr_80px] items-center gap-2 py-1 text-xs">
                      <span className="truncate font-mono">{e.serial_no}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-muted">
                        <span
                          className={`block h-full rounded-full ${left <= 30 ? "bg-red-600" : left <= 365 ? "bg-amber-500" : "bg-green-600"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="text-right text-muted-foreground">
                        {left <= 0 ? "✓" : `${left} ${t("daysLeft")}`}
                      </span>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {xDrugs.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Scale className="h-4 w-4 text-primary" /> {t("xClosingTitle")}
                </CardTitle>
                <CardDescription>{t("xClosingDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {xDrugs.map((d) => {
                  const { closing } = registers.balanceFor(d);
                  return (
                    <div key={d} className="flex items-center justify-between border-b border-dashed pb-2 text-sm last:border-0">
                      <span className="flex items-center gap-2">
                        <span className="font-medium">{d}</span>
                        <Badge variant="destructive" className="bg-rose-50 text-rose-700">X</Badge>
                      </span>
                      <span className={`font-bold tabular-nums ${closing <= 2 ? "text-destructive" : ""}`}>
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
