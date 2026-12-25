"use client";

import Link from "next/link";
import {
  AlertTriangle,
  BookOpenCheck,
  Clock,
  Eye,
  PlusCircle,
  Printer,
  Scale,
} from "lucide-react";
import useAuth from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import { useRegisters } from "@/hooks/useRegisters";
import { retentionUntil, daysLeft } from "@/lib/compliance";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ConnectionStatusBadge from "@/components/deeph1x/connection-status-badge";

function KpiCard({
  value,
  label,
  icon,
  tone,
  href,
  cta,
}: {
  value: string;
  label: string;
  icon: React.ReactNode;
  tone: "teal" | "amber" | "rose" | "red";
  href: string;
  cta: string;
}) {
  const tones: Record<string, string> = {
    teal: "border-teal-600 text-teal-600 bg-teal-100 text-teal-800",
    amber: "border-amber-600 text-amber-600 bg-amber-100 text-amber-800",
    rose: "border-rose-600 text-rose-600 bg-rose-100 text-rose-800",
    red: "border-red-600 text-red-600 bg-red-100 text-red-800",
  };
  const [border, iconColor, footBg, footFg] = tones[tone].split(" ");
  return (
    <div className={`flex min-h-[168px] flex-col overflow-hidden rounded-xl border-2 ${border} bg-card shadow-sm`}>
      <div className="flex flex-1 flex-col items-center justify-center gap-1 px-4 py-5">
        <span className={iconColor}>{icon}</span>
        <p className="text-[22px] font-extrabold tracking-tight">{value}</p>
        <p className="text-center text-sm text-muted-foreground">{label}</p>
      </div>
      <Link
        href={href}
        className={`flex items-center justify-center gap-1 px-3 py-2.5 text-sm font-semibold ${footBg} ${footFg}`}
      >
        {cta} <span aria-hidden>›</span>
      </Link>
    </div>
  );
}

export default function DashboardPage() {
  const { currentPharmacy, loading: authLoading } = useAuth();
  const { t, lang } = useLanguage();
  const registers = useRegisters(currentPharmacy?.id);

  const year = new Date().getFullYear();
  const gaps = registers.serialGaps(year);
  const thisMonth = registers.h1Entries.filter((e) =>
    e.supply_date.startsWith(`${year}-${String(new Date().getMonth() + 1).padStart(2, "0")}`)
  ).length;
  const expiring = registers.retentionExpiring(30);

  const xDrugs = Array.from(new Set(registers.xEntries.map((e) => e.drug_name))).slice(0, 4);
  const quickActions = [
    { title: t("qaNewEntry"), desc: t("qaNewEntryDesc"), href: "/entry", icon: PlusCircle, bg: "bg-teal-50 text-teal-700" },
    { title: t("qaX"), desc: t("qaXDesc"), href: "/xstock", icon: Scale, bg: "bg-rose-50 text-rose-700" },
    { title: t("qaPrint"), desc: t("qaPrintDesc"), href: "/print", icon: Printer, bg: "bg-amber-50 text-amber-700" },
    { title: t("qaOwner"), desc: t("qaOwnerDesc"), href: "/owner", icon: AlertTriangle, bg: "bg-red-50 text-red-700" },
    { title: t("qaGap"), desc: t("qaGapDesc"), href: "/h1-register", icon: Eye, bg: "bg-green-50 text-green-700" },
  ];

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
    <main className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">{t("dashTitle")}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
          {t("dashWelcome")} {currentPharmacy?.name ?? "your pharmacy"}
          <ConnectionStatusBadge />
        </p>
      </div>

      {/* Clear 3-step guide so first-time staff immediately know the workflow */}
      <section className="mb-6 rounded-xl border bg-card p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          {t("dashFlowTitle")}
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            { title: t("dashStep1Title"), desc: t("dashStep1Desc"), href: "/entry", icon: PlusCircle, accent: "bg-teal-50 text-teal-700" },
            { title: t("dashStep2Title"), desc: t("dashStep2Desc"), href: "/xstock", icon: Scale, accent: "bg-rose-50 text-rose-700" },
            { title: t("dashStep3Title"), desc: t("dashStep3Desc"), href: "/print", icon: Printer, accent: "bg-amber-50 text-amber-700" },
          ].map((step) => (
            <Link
              key={step.href}
              href={step.href}
              className="flex items-start gap-3 rounded-lg border bg-background p-3 transition-colors hover:border-primary/50 hover:bg-muted/40"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${step.accent}`}>
                <step.icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{step.title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{step.desc}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid max-[1024px]:grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard value={String(thisMonth)} label={`${t("dashH1Entries")} · ${new Date().toLocaleString(lang === "hi" ? "hi" : "en", { month: "short" })} ${year}`} icon={<BookOpenCheck className="h-7 w-7" />} tone="teal" href="/h1-register" cta={t("dashViewRegister")} />
        <KpiCard value={String(gaps.length)} label={gaps.length ? `${t("dashSerialGap")} — ${gaps[0]}` : t("dashNoGaps")} icon={<AlertTriangle className="h-7 w-7" />} tone="amber" href="/entry" cta={t("dashVerifyNow")} />
        <KpiCard value={String(registers.xEntries.length)} label={t("dashXEntries")} icon={<Scale className="h-7 w-7" />} tone="rose" href="/xstock" cta={t("dashOpenLedger")} />
        <KpiCard value={String(expiring.length)} label={t("dashRetention")} icon={<Clock className="h-7 w-7" />} tone="red" href="/h1-register" cta={t("dashReviewRetention")} />
      </div>

      <h2 className="mb-4 mt-8 text-xl font-semibold">{t("dashQuickActions")}</h2>
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {quickActions.map((a) => (
          <Link
            key={a.title}
            href={a.href}
            className="flex items-start gap-3 rounded-xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
          >
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${a.bg}`}>
              <a.icon className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-semibold">{a.title}</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">{a.desc}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" /> {t("retentionTitle")}
            </CardTitle>
            <CardDescription>
              {t("retentionDesc")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {registers.h1Entries.slice(0, 4).map((e) => {
              const until = retentionUntil(e.supply_date, 3);
              const left = daysLeft(until);
              const pct = Math.min(100, Math.max(4, 100 - (left / 1095) * 100));
              return (
                <div key={e.id} className="grid grid-cols-[150px_1fr_110px] items-center gap-3 py-1.5 text-sm">
                  <span className="truncate">{e.serial_no}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <span className={`block h-full rounded-full ${left <= 30 ? "bg-red-600" : left <= 365 ? "bg-amber-500" : "bg-green-600"}`} style={{ width: `${pct}%` }} />
                  </span>
                  <span className="text-right text-muted-foreground">
                    {left <= 0 ? "✓" : `${left} ${t("daysLeft")}`}
                  </span>
                </div>
              );
            })}
            {registers.h1Entries.length === 0 && (
              <p className="text-sm text-muted-foreground">{t("dashEmptyH1")}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-primary" /> {t("xClosingTitle")}
            </CardTitle>
            <CardDescription>{t("xClosingDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {xDrugs.map((d) => {
              const { closing } = registers.balanceFor(d);
              return (
                <div key={d} className="flex items-center justify-between border-b border-dashed pb-2 last:border-0">
                  <span className="flex items-center gap-2">
                    <span className="font-semibold">{d}</span>
                    <Badge variant="destructive" className="bg-rose-50 text-rose-700">X</Badge>
                  </span>
                  <span className={`font-bold tabular-nums ${closing <= 2 ? "text-destructive" : ""}`}>
                    {closing}
                  </span>
                </div>
              );
            })}
            {xDrugs.length === 0 && (
              <p className="text-sm text-muted-foreground">{t("dashEmptyX")}</p>
            )}
            <Button asChild variant="outline" className="mt-2">
              <Link href="/xstock">{t("dashOpenLedger")} →</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
