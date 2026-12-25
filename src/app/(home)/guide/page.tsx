"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  Building2,
  ClipboardCheck,
  Languages,
  Lock,
  PlusCircle,
  Printer,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/lib/i18n";

export default function GuidePage() {
  const { lang, setLang, t } = useLanguage();

  const h1Steps = [
    { num: "1", title: t("gStep1Title"), desc: t("gStep1Desc"), href: "/settings", cta: t("navSettings"), icon: Building2 },
    { num: "2", title: t("gStep2Title"), desc: t("gStep2Desc"), href: "/entry", cta: t("navNewEntry"), icon: PlusCircle },
    { num: "3", title: t("gStep3Title"), desc: t("gStep3Desc"), href: "/h1-register", cta: t("navRegister"), icon: BookOpenCheck },
    { num: "4", title: t("gStep6Title"), desc: t("gStep6Desc"), href: "/print", cta: t("navPrint"), icon: Printer },
  ];

  const xSteps = [
    { num: "1", title: t("gxStep1Title"), desc: t("gxStep1Desc"), icon: Scale },
    { num: "2", title: t("gxStep2Title"), desc: t("gxStep2Desc"), icon: Scale },
    { num: "3", title: t("gxStep3Title"), desc: t("gxStep3Desc"), icon: Lock },
  ];

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
      {/* Header + EN/HI switcher */}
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

      {/* PART 1 — SCHEDULE H1 (MAIN) */}
      <section className="space-y-4 rounded-xl border-2 border-teal-200 bg-teal-50/30 p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Badge className="mb-1.5 bg-teal-700 hover:bg-teal-700">Schedule H1</Badge>
            <h2 className="text-lg font-bold tracking-tight md:text-xl">{t("guideH1Section")}</h2>
            <p className="mt-1 text-xs text-muted-foreground md:text-sm">{t("guideH1Sub")}</p>
            <p className="mt-1 text-xs text-slate-600">
              <strong>{t("guideExamplesLabel")}:</strong> Alprazolam, Tramadol, Cefixime, Levofloxacin, Pregabalin
            </p>
          </div>
          <Button asChild size="sm" variant="outline" className="bg-white">
            <Link href="/owner">
              <ClipboardCheck className="mr-1.5 h-4 w-4" />
              {t("guideCheckOwner")}
            </Link>
          </Button>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {h1Steps.map((s) => (
            <div key={s.num} className="flex flex-col rounded-xl border bg-card p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-sm font-bold text-white">
                  {s.num}
                </span>
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <s.icon className="h-4 w-4 text-teal-700" />
                  {s.title}
                </p>
              </div>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-muted-foreground">{s.desc}</p>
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

      {/* PART 2 — SCHEDULE X (SEPARATE STOCK LEDGER) */}
      <section className="space-y-4 rounded-xl border-2 border-rose-200 bg-rose-50/30 p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Badge className="mb-1.5 bg-rose-700 hover:bg-rose-700">Schedule X</Badge>
            <h2 className="text-lg font-bold tracking-tight md:text-xl">{t("guideXSection")}</h2>
            <p className="mt-1 text-xs text-muted-foreground md:text-sm">{t("guideXSub")}</p>
            <p className="mt-1 text-xs text-slate-600">
              <strong>{t("guideExamplesLabel")}:</strong> Ketamine HCl, Methylphenidate, Amphetamine
            </p>
          </div>
          <Button asChild size="sm" className="bg-rose-700 hover:bg-rose-800">
            <Link href="/xstock">
              {t("guideOpenX")}
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {xSteps.map((s) => (
            <div key={s.num} className="rounded-xl border bg-card p-4 shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-700 text-sm font-bold text-white">
                  {s.num}
                </span>
                <p className="text-sm font-semibold">{s.title}</p>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
