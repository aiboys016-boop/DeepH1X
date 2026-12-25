"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  Building2,
  ClipboardCheck,
  Languages,
  PlusCircle,
  Printer,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/lib/i18n";

export default function GuidePage() {
  const { lang, setLang, t } = useLanguage();

  const steps = [
    { num: "1", title: t("gStep1Title"), desc: t("gStep1Desc"), href: "/settings", cta: t("navSettings"), icon: Building2, badge: "bg-slate-900 text-white" },
    { num: "2", title: t("gStep2Title"), desc: t("gStep2Desc"), href: "/entry", cta: t("navNewEntry"), icon: PlusCircle, badge: "bg-teal-600 text-white" },
    { num: "3", title: t("gStep3Title"), desc: t("gStep3Desc"), href: "/h1-register", cta: t("navRegister"), icon: BookOpenCheck, badge: "bg-amber-600 text-white" },
    { num: "4", title: t("gStep4Title"), desc: t("gStep4Desc"), href: "/xstock", cta: t("navXStock"), icon: Scale, badge: "bg-rose-600 text-white" },
    { num: "5", title: t("gStep5Title"), desc: t("gStep5Desc"), href: "/owner", cta: t("navOwner"), icon: ClipboardCheck, badge: "bg-violet-600 text-white" },
    { num: "6", title: t("gStep6Title"), desc: t("gStep6Desc"), href: "/print", cta: t("navPrint"), icon: Printer, badge: "bg-sky-600 text-white" },
  ];

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
      {/* Header with quick language switcher */}
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-xl border bg-card p-5 shadow-sm">
        <div className="max-w-2xl space-y-2">
          <Badge variant="secondary" className="gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            {t("guideBadge")}
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("guideTitle")}</h1>
          <p className="text-sm text-muted-foreground">{t("guideSubtitle")}</p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border bg-background p-1">
          <Languages className="ml-1.5 h-4 w-4 text-muted-foreground" />
          <button
            type="button"
            onClick={() => setLang("en")}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${lang === "en" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLang("hi")}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${lang === "hi" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
          >
            हिंदी
          </button>
        </div>
      </section>

      {/* Complete 6-step walkthrough covering every feature */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold tracking-tight">{t("gAllStepsTitle")}</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {steps.map((s) => (
            <div key={s.num} className="flex flex-col rounded-xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/40">
              <div className="flex items-center gap-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${s.badge}`}>
                  {s.num}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-semibold">
                    <s.icon className="h-4 w-4 text-muted-foreground" />
                    {s.title}
                  </p>
                </div>
              </div>
              <p className="mt-2.5 flex-1 text-xs leading-relaxed text-muted-foreground">{s.desc}</p>
              <Button asChild variant="outline" size="sm" className="mt-3 w-fit">
                <Link href={s.href}>
                  {s.cta}
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Simple H1 vs Schedule X difference */}
      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpenCheck className="h-5 w-5 text-teal-600" />
              {t("guideH1Title")}
            </CardTitle>
            <CardDescription>{t("guideH1Retention")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5 text-xs text-muted-foreground">
            <p>{t("guideH1Desc")}</p>
            <p className="text-foreground"><strong>{t("guideExamplesLabel")}:</strong> Alprazolam, Tramadol, Cefixime, Pregabalin</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Scale className="h-5 w-5 text-rose-600" />
              {t("guideXTitle")}
            </CardTitle>
            <CardDescription>{t("guideXRetention")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5 text-xs text-muted-foreground">
            <p>{t("guideXDesc")}</p>
            <p className="text-foreground"><strong>{t("guideExamplesLabel")}:</strong> Ketamine HCl, Methylphenidate, Amphetamine</p>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
