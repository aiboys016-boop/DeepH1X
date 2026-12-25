"use client";

import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  BookOpenCheck,
  Camera,
  CloudUpload,
  HardDrive,
  PlusCircle,
  Printer,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Wifi,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/lib/i18n";

export default function GuidePage() {
  const { t } = useLanguage();

  const steps = [
    {
      num: "1",
      title: t("guideS1Title"),
      desc: t("guideS1Desc"),
      href: "/entry",
      cta: t("guideS1Cta"),
      icon: PlusCircle,
      ring: "border-teal-200 bg-teal-50/50",
      iconBg: "bg-teal-600 text-white",
    },
    {
      num: "2",
      title: t("guideS2Title"),
      desc: t("guideS2Desc"),
      href: "/entry",
      cta: t("guideS2Cta"),
      icon: Camera,
      ring: "border-sky-200 bg-sky-50/50",
      iconBg: "bg-sky-600 text-white",
    },
    {
      num: "3",
      title: t("guideS3Title"),
      desc: t("guideS3Desc"),
      href: "/xstock",
      cta: t("guideS3Cta"),
      icon: Scale,
      ring: "border-rose-200 bg-rose-50/50",
      iconBg: "bg-rose-600 text-white",
    },
    {
      num: "4",
      title: t("guideS4Title"),
      desc: t("guideS4Desc"),
      href: "/print",
      cta: t("guideS4Cta"),
      icon: Printer,
      ring: "border-amber-200 bg-amber-50/50",
      iconBg: "bg-amber-600 text-white",
    },
  ];

  const blocks = [
    { title: t("guideBlk1Title"), desc: t("guideBlk1Desc"), rule: "Stock Guard" },
    { title: t("guideBlk2Title"), desc: t("guideBlk2Desc"), rule: "Rule 65(11)" },
    { title: t("guideBlk3Title"), desc: t("guideBlk3Desc"), rule: "Rule 65(9)(b)" },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
      {/* Hero */}
      <section className="rounded-xl border bg-card p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <Badge variant="secondary" className="mb-2 gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              {t("guideBadge")}
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
              {t("guideTitle")}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground md:text-base">
              {t("guideSubtitle")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/entry">
                <PlusCircle className="mr-2 h-4 w-4" />
                {t("navNewEntry")}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/print">
                <Printer className="mr-2 h-4 w-4" />
                {t("navPrint")}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Step-by-step arrow flowchart */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">{t("guideFlowTitle")}</h2>
        <div className="grid gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] lg:items-stretch">
          {steps.map((step, i) => (
            <div key={step.num} className="contents">
              <div className={`flex flex-col rounded-xl border p-4 shadow-sm ${step.ring}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${step.iconBg}`}>
                    <step.icon className="h-4 w-4" />
                  </span>
                  <span className="rounded-full border bg-background px-2.5 py-0.5 text-xs font-bold">
                    {t("guideStepLabel")} {step.num}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold leading-snug">{step.title}</h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted-foreground">
                  {step.desc}
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3 w-full bg-background">
                  <Link href={step.href}>
                    {step.cta}
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              {i < steps.length - 1 && (
                <div className="flex items-center justify-center py-1 text-muted-foreground lg:px-1">
                  <ArrowDown className="h-5 w-5 lg:hidden" aria-hidden />
                  <ArrowRight className="hidden h-5 w-5 lg:block" aria-hidden />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Schedule H1 vs Schedule X */}
      <section className="grid gap-4 md:grid-cols-2">
        <Card className="border-teal-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpenCheck className="h-5 w-5 text-teal-600" />
              {t("guideH1Title")}
            </CardTitle>
            <CardDescription>Rule 65(3)(1) · Rule 65(3)(h)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-muted-foreground">{t("guideH1Desc")}</p>
            <ul className="space-y-1.5 text-xs text-foreground">
              <li>• <strong>{t("guideRetentionLabel")}:</strong> {t("guideH1Retention")}</li>
              <li>• <strong>{t("guideExamplesLabel")}:</strong> Alprazolam, Tramadol, Cefixime, Levofloxacin, Pregabalin</li>
              <li>• <strong>{t("guideRuleLabel")}:</strong> {t("guideH1SerialRule")}</li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-rose-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Scale className="h-5 w-5 text-rose-600" />
              {t("guideXTitle")}
            </CardTitle>
            <CardDescription>Rule 65(21) · Rule 65(7) · Rule 65(12)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-muted-foreground">{t("guideXDesc")}</p>
            <ul className="space-y-1.5 text-xs text-foreground">
              <li>• <strong>{t("guideRetentionLabel")}:</strong> {t("guideXRetention")}</li>
              <li>• <strong>{t("guideExamplesLabel")}:</strong> Ketamine HCl, Methylphenidate, Amphetamine</li>
              <li>• <strong>{t("guideRuleLabel")}:</strong> {t("guideXStorageRule")}</li>
            </ul>
          </CardContent>
        </Card>
      </section>

      {/* Auto-block rules */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="h-5 w-5 text-amber-600" />
            {t("guideBlockTitle")}
          </CardTitle>
          <CardDescription>{t("guideBlockSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          {blocks.map((b) => (
            <div key={b.rule} className="rounded-lg border bg-muted/30 p-3">
              <Badge variant="outline" className="mb-2 border-red-300 bg-red-50 text-red-700">
                {b.rule}
              </Badge>
              <p className="text-sm font-semibold">{b.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{b.desc}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Visual offline-to-cloud flow + register column strip */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("guideOfflineTitle")}</CardTitle>
            <CardDescription>{t("guideOfflineSubtitle")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
              <div className="flex w-full items-center gap-2 rounded-lg border bg-background p-3 sm:w-auto sm:flex-1">
                <HardDrive className="h-5 w-5 shrink-0 text-teal-600" />
                <div className="text-xs">
                  <p className="font-semibold">{t("guideOff1Title")}</p>
                  <p className="text-muted-foreground">{t("guideOff1Desc")}</p>
                </div>
              </div>
              <ArrowDown className="h-4 w-4 text-muted-foreground sm:hidden" />
              <ArrowRight className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" />
              <div className="flex w-full items-center gap-2 rounded-lg border bg-background p-3 sm:w-auto sm:flex-1">
                <Wifi className="h-5 w-5 shrink-0 text-sky-600" />
                <div className="text-xs">
                  <p className="font-semibold">{t("guideOff2Title")}</p>
                  <p className="text-muted-foreground">{t("guideOff2Desc")}</p>
                </div>
              </div>
              <ArrowDown className="h-4 w-4 text-muted-foreground sm:hidden" />
              <ArrowRight className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" />
              <div className="flex w-full items-center gap-2 rounded-lg border bg-background p-3 sm:w-auto sm:flex-1">
                <CloudUpload className="h-5 w-5 shrink-0 text-emerald-600" />
                <div className="text-xs">
                  <p className="font-semibold">{t("guideOff3Title")}</p>
                  <p className="text-muted-foreground">{t("guideOff3Desc")}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("guidePrintMapTitle")}</CardTitle>
            <CardDescription>{t("guidePrintMapSubtitle")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5 text-center text-[11px] sm:grid-cols-4">
              {[
                "(a) Serial No.",
                "(b) Supply Date",
                "(c) Prescriber",
                "(d) Patient",
                "(e) Drug & Qty",
                "(f) Mfr / Batch",
                "(f) Expiry",
                "(g) Sign.",
              ].map((col) => (
                <div key={col} className="rounded border border-slate-300 bg-slate-50 px-2 py-2 font-medium text-slate-800">
                  {col}
                </div>
              ))}
            </div>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/print">
                <Printer className="mr-2 h-4 w-4" />
                {t("guideOpenPrint")}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
