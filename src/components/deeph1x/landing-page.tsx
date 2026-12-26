"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  Printer,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const FEATURES = [
  {
    icon: BookOpenCheck,
    tone: "bg-teal-50 text-teal-700",
    title: "Schedule H1 Register (51 Drugs)",
    desc: "Auto-numbered sequential entries in Rule 65(3)(1)(a)–(g) order with 3-year retention tracking and gap alerts.",
  },
  {
    icon: Scale,
    tone: "bg-rose-50 text-rose-700",
    title: "Schedule X Stock Ledger (16 Drugs)",
    desc: "Tracks stock received and supplied per drug. Blocks negative stock, unapproved repeats, and missing written orders.",
  },
  {
    icon: Camera,
    tone: "bg-sky-50 text-sky-700",
    title: "Private Prescription Photos",
    desc: "Attach prescription photos directly to entries — stored privately with short-lived signed access links.",
  },
  {
    icon: Printer,
    tone: "bg-amber-50 text-amber-700",
    title: "A4 Landscape Print & PDF",
    desc: "Ruled, inspection-ready sheets with your pharmacy header, Drug Licence No., and pharmacist signature lines.",
  },
  {
    icon: ClipboardCheck,
    tone: "bg-violet-50 text-violet-700",
    title: "Owner Audit Check",
    desc: "Spots missing batch numbers, missing doctor reg. numbers, serial gaps, backdated rows, and expiring holds.",
  },
  {
    icon: Lock,
    tone: "bg-slate-100 text-slate-700",
    title: "Role-Based Access & Security",
    desc: "Separate permissions for Owner, Pharmacist, and Cashier — strict row-level isolation per pharmacy.",
  },
];

const STEPS = [
  {
    num: "1",
    title: "Set up your pharmacy",
    desc: "Create your account and add your store name, Drug Licence No., and address in Settings.",
  },
  {
    num: "2",
    title: "Record H1 & X entries",
    desc: "Auto-detects Schedule H1 or X drugs, assigns serial numbers, and attaches prescription photos.",
  },
  {
    num: "3",
    title: "Print & sign for inspection",
    desc: "Filter by date, save as A4 landscape PDF or print, and keep signed sheets ready.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top navigation */}
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight">
              Deep<em className="not-italic text-primary">H1X</em>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#how-it-works" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#pricing" className="transition-colors hover:text-foreground">Pricing</a>
          </nav>

          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/register">
                Start Free
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b bg-muted/30">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:px-6 md:py-20 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-5">
            <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs font-semibold">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Drugs &amp; Cosmetics Rules, 1945 · Rule 65
            </Badge>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              Schedule H1 &amp; X register,{" "}
              <span className="text-primary">built for Indian pharmacies.</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
              Replace handwritten register books with a clean, bilingual (English &amp; Hindi) compliance register that blocks critical Schedule X mistakes and prints inspection-ready A4 sheets.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Button asChild size="lg">
                <Link href="/register">
                  Create Free Account
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/login">Sign in to your store</Link>
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                English &amp; हिंदी
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                Mobile &amp; desktop ready
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                Free pilot plan
              </span>
            </div>
          </div>

          {/* Clean register preview visual */}
          <div className="overflow-hidden rounded-xl border bg-card shadow-lg">
            <div className="border-b-2 border-double border-slate-800 bg-white px-5 py-4 text-center text-slate-900">
              <p className="text-xs font-extrabold uppercase tracking-[0.14em]">
                Sample Preview · A4 Landscape
              </p>
              <p className="mt-1 text-sm font-bold">Separate Register of Sale — Schedule H1</p>
              <p className="text-[11px] text-slate-500">Rule 65(3)(1)(a)–(g) · 3-Year Retention</p>
            </div>
            <div className="overflow-x-auto bg-white p-4 text-[11px] text-slate-800">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-2 py-1.5 text-left font-bold">(a) Serial</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-left font-bold">(b) Date</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-left font-bold">(e) Drug &amp; Qty</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-left font-bold">(f) Batch</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-center font-bold">(g) Sign.</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 px-2 py-2 font-mono">0001</td>
                    <td className="border border-slate-300 px-2 py-2">25-12-2026</td>
                    <td className="border border-slate-300 px-2 py-2">Cefixime 200 · 10</td>
                    <td className="border border-slate-300 px-2 py-2 font-mono">CFX24A</td>
                    <td className="border border-slate-300 px-2 py-2 text-center text-slate-400">______</td>
                  </tr>
                  <tr className="bg-slate-50">
                    <td className="border border-slate-300 px-2 py-2 font-mono">0002</td>
                    <td className="border border-slate-300 px-2 py-2">25-12-2026</td>
                    <td className="border border-slate-300 px-2 py-2">Alprazolam 0.5 · 15</td>
                    <td className="border border-slate-300 px-2 py-2 font-mono">ALP91B</td>
                    <td className="border border-slate-300 px-2 py-2 text-center text-slate-400">______</td>
                  </tr>
                </tbody>
              </table>
              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-2.5 text-[10px] text-slate-500">
                <span>Sequential serials · Gap alerts enabled</span>
                <span className="font-semibold text-teal-700">Ready to print</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
            Everything needed for H1 &amp; X compliance
          </h2>
          <p className="mt-2 text-sm text-muted-foreground md:text-base">
            Designed to sit cleanly beside your existing billing software — fast at the counter, strict on the rules.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border bg-card p-5 shadow-sm">
              <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${f.tone}`}>
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-y bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">How it works</h2>
          <p className="mt-2 text-sm text-muted-foreground md:text-base">
            Three straightforward steps for any pharmacist or counter staff.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.num} className="rounded-xl border bg-card p-5 shadow-sm">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
                  {s.num}
                </span>
                <h3 className="mt-3 text-base font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing preview (subscriptions managed later by owner) */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Simple plans</h2>
          <p className="mt-2 text-sm text-muted-foreground md:text-base">
            Start free during the pilot. Paid plans and billing controls will launch later.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <div className="flex flex-col rounded-xl border-2 border-primary bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold">Pilot</h3>
              <Badge>Available now</Badge>
            </div>
            <p className="mt-3 text-3xl font-extrabold">₹0<span className="text-sm font-medium text-muted-foreground"> / month</span></p>
            <ul className="mt-5 flex-1 space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Schedule H1 register (51 drugs)</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Schedule X stock ledger (16 drugs)</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Instant A4 PDF &amp; print register</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Inspection Check &amp; EN / हिंदी mode</li>
            </ul>
            <Button asChild className="mt-6 w-full">
              <Link href="/register">Start Free</Link>
            </Button>
          </div>

          <div className="flex flex-col rounded-xl border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold">Pro Store</h3>
              <Badge variant="outline">Coming soon</Badge>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-muted-foreground">TBD</p>
            <ul className="mt-5 flex-1 space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-slate-400" /> Everything in Pilot</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-slate-400" /> Multi-counter real-time sync</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-slate-400" /> Extended photo archive &amp; backups</li>
            </ul>
            <Button variant="outline" className="mt-6 w-full" disabled>
              Coming soon
            </Button>
          </div>

          <div className="flex flex-col rounded-xl border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold">Multi-Store</h3>
              <Badge variant="outline">Coming soon</Badge>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-muted-foreground">TBD</p>
            <ul className="mt-5 flex-1 space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-slate-400" /> Multiple branches under one owner</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-slate-400" /> Staff role management across stores</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-slate-400" /> Priority onboarding &amp; support</li>
            </ul>
            <Button variant="outline" className="mt-6 w-full" disabled>
              Coming soon
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-muted/20">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground md:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <span className="font-bold text-foreground">DeepH1X</span>
            <span>· Rule 65 Compliance Register</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/login" className="hover:text-foreground">Sign in</Link>
            <Link href="/register" className="hover:text-foreground">Create account</Link>
            <Link href="/forgot-password" className="hover:text-foreground">Forgot password</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
