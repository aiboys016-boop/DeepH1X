"use client";

import { localIsoDate, monthStartIsoDate } from "@/lib/local-date";
import { useEffect, useMemo, useState } from "react";
import { Printer, Download, Eye, Info, Minus, Plus, X } from "lucide-react";
import useAuth from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import { useRegisters } from "@/hooks/useRegisters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return localIsoDate(d);
}

function fmtINDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function fmtExpiry(ym: string | null | undefined): string {
  if (!ym) return "—";
  const m = /^(\d{4})-(\d{2})/.exec(ym);
  return m ? `${m[2]}/${m[1]}` : ym;
}

export default function PrintPage() {
  const { currentPharmacy } = useAuth();
  const { t, lang } = useLanguage();
  const registers = useRegisters(currentPharmacy?.id);
  const [registerType, setRegisterType] = useState<"h1" | "x">("h1");
  const [from, setFrom] = useState(() => monthStartIsoDate());
  const [to, setTo] = useState(() => localIsoDate());
  const [pdfViewOpen, setPdfViewOpen] = useState(false);
  const [pdfZoom, setPdfZoom] = useState(100);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("type");
    if (param === "x") setRegisterType("x");
  }, []);

  useEffect(() => {
    if (!pdfViewOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPdfViewOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pdfViewOpen]);

  const rows = registers.h1Entries
    .filter((e) => (!from || e.supply_date >= from) && (!to || e.supply_date <= to))
    .sort((a, b) => a.serial_no.localeCompare(b.serial_no));

  const xLedger = useMemo(() => {
    const sorted = [...registers.xEntries].sort((a, b) =>
      a.txn_date === b.txn_date
        ? (a.created_at ?? "").localeCompare(b.created_at ?? "")
        : a.txn_date.localeCompare(b.txn_date)
    );
    const runningByDrug = new Map<string, number>();
    return sorted
      .map((r) => {
        const prev = runningByDrug.get(r.drug_name) ?? 0;
        const next = r.entry_type === "received" ? prev + (r.qty_received ?? 0) : prev - (r.qty_supplied ?? 0);
        runningByDrug.set(r.drug_name, next);
        return { row: r, balance: next };
      })
      .filter(({ row: r }) => (!from || r.txn_date >= from) && (!to || r.txn_date <= to));
  }, [registers.xEntries, from, to]);

  const activeCount = registerType === "h1" ? rows.length : xLedger.length;
  const blankPrintRows = registerType === "h1" && rows.length > 0 && rows.length < 8 ? Math.min(3, 8 - rows.length) : 0;
  const todayIso = localIsoDate();
  const isThisMonth = from === monthStartIsoDate() && to === todayIso;
  const isLast30 = from === daysAgoIso(30) && to === todayIso;
  const isAll = !from && !to;
  const pharmacyAddressLine = currentPharmacy?.city ?? "";

  const runPrint = (asPdf: boolean) => {
    const prevTitle = document.title;
    if (asPdf) {
      const slug = (currentPharmacy?.name ?? "DeepH1X").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");
      const label = registerType === "h1" ? "H1-Register" : "X-Register";
      document.title = `${slug}-${label}-${from || "start"}-to-${to || "today"}`;
    }
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  };

  return (
    <main className="p-4 md:p-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("printTitle")}</h1>
          <p className="mt-1 text-sm text-muted-foreground md:text-base">
            {registerType === "h1" ? t("printSubtitle") : t("printXSubtitle")}
          </p>
        </div>
        <div className="inline-flex overflow-hidden rounded-lg border bg-card p-1 print:hidden">
          <button
            type="button"
            onClick={() => setRegisterType("h1")}
            className={`rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              registerType === "h1" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {t("printTabH1")}
          </button>
          <button
            type="button"
            onClick={() => setRegisterType("x")}
            className={`rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              registerType === "x" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {t("printTabX")}
          </button>
        </div>
      </div>

      {/* Clean, obvious filter & action bar */}
      <div className="mb-4 rounded-xl border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="print-from" className="text-xs text-muted-foreground">{t("regFrom")}</Label>
            <Input
              id="print-from"
              type="date"
              className="w-auto"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="print-to" className="text-xs text-muted-foreground">{t("regTo")}</Label>
            <Input
              id="print-to"
              type="date"
              className="w-auto"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
            <Button
              type="button"
              variant={isThisMonth ? "secondary" : "ghost"}
              size="sm"
              className={isThisMonth ? "border border-primary/30 font-semibold text-primary" : ""}
              onClick={() => {
                setFrom(monthStartIsoDate());
                setTo(todayIso);
              }}
            >
              {t("printThisMonth")}
            </Button>
            <Button
              type="button"
              variant={isLast30 ? "secondary" : "ghost"}
              size="sm"
              className={isLast30 ? "border border-primary/30 font-semibold text-primary" : ""}
              onClick={() => {
                setFrom(daysAgoIso(30));
                setTo(todayIso);
              }}
            >
              {t("printLast30")}
            </Button>
            <Button
              type="button"
              variant={isAll ? "secondary" : "ghost"}
              size="sm"
              className={isAll ? "border border-primary/30 font-semibold text-primary" : ""}
              onClick={() => {
                setFrom("");
                setTo("");
              }}
            >
              {t("printAll")}
            </Button>
          </div>

          <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
            <Badge variant="secondary" className="text-emerald-800">
              {activeCount} {t("printEntriesLabel")}
            </Badge>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPdfZoom(window.innerWidth < 640 ? 32 : 100);
                setPdfViewOpen(true);
              }}
            >
              <Eye className="mr-2 h-4 w-4" /> {lang === "hi" ? "PDF प्रीव्यू" : "View as PDF"}
            </Button>
            <Button type="button" variant="outline" onClick={() => runPrint(true)}>
              <Download className="mr-2 h-4 w-4" /> {t("saveAsPdf")}
            </Button>
            <Button type="button" onClick={() => runPrint(false)}>
              <Printer className="mr-2 h-4 w-4" /> {t("printBtn")}
            </Button>
          </div>
        </div>
        <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{t("printPdfTip")}</span>
        </p>
      </div>

      {/* Mobile-friendly card preview (screen only) */}
      <div className="mb-4 space-y-3 md:hidden print:hidden">
        <p className="rounded-lg border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          {t("printMobileNote")}
        </p>
        {registerType === "h1" ? (
          <>
            {rows.length === 0 && (
              <div className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
                {t("printNoEntries")}
              </div>
            )}
            {rows.map((e) => (
              <article key={e.id} className="overflow-hidden rounded-md border border-slate-300 border-l-[4px] border-double border-l-rose-400 bg-[#FFFDF7] shadow-xs">
                <div className="flex items-start justify-between gap-2 border-b border-slate-200 bg-[#F3EFE4]/70 px-3.5 py-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#1B3A6B]">{e.serial_no}</p>
                    <p className="text-sm font-semibold text-slate-900">{e.brand_name}</p>
                  </div>
                  <Badge variant="outline" className="bg-white font-mono tabular-nums">
                    {e.qty_supplied} {e.unit}
                  </Badge>
                </div>
                <dl className="divide-y divide-slate-200/70 text-xs">
                  <div className="flex justify-between gap-2 px-3.5 py-1.5">
                    <dt className="text-slate-500">(b) Date</dt>
                    <dd className="font-mono font-medium text-slate-900">{fmtINDate(e.supply_date)}</dd>
                  </div>
                  <div className="px-3.5 py-1.5">
                    <dt className="text-slate-500">(c) Prescriber</dt>
                    <dd className="font-medium text-[#1B3A6B]">
                      {e.prescriber_name}
                      {e.prescriber_reg_no ? <span className="font-mono text-[11px] text-slate-600"> · {e.prescriber_reg_no}</span> : ""}
                      {e.prescriber_address ? <span className="block text-[11px] font-normal text-slate-600">{e.prescriber_address}</span> : ""}
                    </dd>
                  </div>
                  <div className="px-3.5 py-1.5">
                    <dt className="text-slate-500">(d) Patient</dt>
                    <dd className="font-medium text-[#1B3A6B]">
                      {e.patient_name}
                      {e.patient_address ? <span className="block text-[11px] font-normal text-slate-600">{e.patient_address}</span> : ""}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 px-3.5 py-1.5">
                    <dt className="text-slate-500">(f) Mfr / Batch / Exp</dt>
                    <dd className="text-right font-mono text-[11px] text-slate-800">
                      {e.manufacturer} · {e.batch_no} · {fmtExpiry(e.expiry_month)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 px-3.5 py-1.5">
                    <dt className="text-slate-500">Bill No.</dt>
                    <dd className="font-mono text-slate-800">{e.bill_no ?? "—"}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </>
        ) : (
          <>
            {xLedger.length === 0 && (
              <div className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
                {t("printXNoEntries")}
              </div>
            )}
            {xLedger.map(({ row: r, balance }) => (
              <article key={r.id} className="overflow-hidden rounded-md border border-slate-300 border-l-[4px] border-double border-l-rose-400 bg-[#FFFDF7] shadow-xs">
                <div className="flex items-start justify-between gap-2 border-b border-slate-200 bg-[#F3EFE4]/70 px-3.5 py-2">
                  <div>
                    <p className="font-mono text-xs font-medium text-slate-600">{fmtINDate(r.txn_date)}</p>
                    <p className="text-sm font-semibold text-slate-900">{r.drug_name}</p>
                  </div>
                  <Badge variant={r.entry_type === "received" ? "default" : "destructive"} className="font-mono tabular-nums">
                    {r.entry_type === "received" ? `+${r.qty_received ?? 0}` : `−${r.qty_supplied ?? 0}`}
                  </Badge>
                </div>
                <dl className="divide-y divide-slate-200/70 text-xs">
                  <div className="flex justify-between gap-2 px-3.5 py-1.5">
                    <dt className="text-slate-500">Running Balance</dt>
                    <dd className="font-bold tabular-nums text-slate-900">{balance}</dd>
                  </div>
                  <div className="flex justify-between gap-2 px-3.5 py-1.5">
                    <dt className="text-slate-500">Batch / Bill</dt>
                    <dd className="font-mono text-slate-800">{r.batch_no ?? "—"} · {r.bill_no ?? "—"}</dd>
                  </div>
                  <div className="px-3.5 py-1.5">
                    <dt className="text-slate-500">{r.entry_type === "received" ? "Supplier" : "Patient / Purchaser"}</dt>
                    <dd className="font-medium text-[#1B3A6B]">{r.entry_type === "received" ? r.supplier_name : r.patient_name}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </>
        )}
      </div>

      {/* Authoritative A4 landscape print sheet — opens full-screen when View as PDF is active */}
      <div
        className={
          pdfViewOpen
            ? "fixed inset-0 z-50 flex flex-col bg-slate-800/95 backdrop-blur-xs print:static print:block print:bg-white"
            : "contents"
        }
      >
        {pdfViewOpen && (
          <div className="flex flex-col gap-2 border-b border-slate-700 bg-slate-900 px-3 py-2 text-white shadow-md sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-2.5 print:hidden">
            <div className="flex min-w-0 items-center gap-2.5">
              <Eye className="h-4 w-4 shrink-0 text-teal-400" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {registerType === "h1" ? "Schedule-H1-Register.pdf" : "Schedule-X-Register.pdf"}
                </p>
                <p className="text-[11px] text-slate-400">
                  A4 Landscape · {activeCount} {t("printEntriesLabel")}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close PDF view"
                onClick={() => setPdfViewOpen(false)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 sm:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 p-0.5">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setPdfZoom((z) => Math.max(25, z - 15))}
                  className="rounded px-2 py-1 text-slate-200 hover:bg-slate-700"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[44px] text-center font-mono text-xs">{pdfZoom}%</span>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setPdfZoom((z) => Math.min(140, z + 15))}
                  className="rounded px-2 py-1 text-slate-200 hover:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="h-8 text-xs"
                onClick={() => runPrint(true)}
              >
                <Download className="mr-1.5 h-3.5 w-3.5" /> {t("saveAsPdf")}
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-8 text-xs"
                onClick={() => runPrint(false)}
              >
                <Printer className="mr-1.5 h-3.5 w-3.5" /> Print
              </Button>
              <button
                type="button"
                aria-label="Close PDF view"
                onClick={() => setPdfViewOpen(false)}
                className="hidden h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 sm:inline-flex"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div
          className={
            pdfViewOpen
              ? "flex-1 overflow-auto p-4 md:p-8 print:overflow-visible print:p-0"
              : "contents"
          }
        >
          <div
            id="print-sheet"
            style={pdfViewOpen && pdfZoom !== 100 ? { zoom: `${pdfZoom}%` } : undefined}
            className={
              pdfViewOpen
                ? "mx-auto block w-full max-w-[1120px] overflow-x-auto rounded-sm border border-slate-400 bg-white shadow-2xl print:max-w-none print:rounded-none print:border-0 print:shadow-none"
                : "hidden overflow-x-auto rounded-lg border border-slate-400 bg-[#FFFDF7] shadow-md md:block print:block print:rounded-none print:border-0 print:bg-white print:shadow-none"
            }
          >
        <div className="min-w-[1020px] bg-[#FFFDF7] p-6 text-slate-900 print:bg-white print:p-3">
          <div className="border-b-[3px] border-double border-slate-800 pb-4 text-center">
            <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-600">
              <span>{registerType === "h1" ? "Rule 65(3)(h) · 3-Year Record" : "Rule 65(21) & 65(7) · 2-Year Record"}</span>
              <span className="font-mono">Printed: {fmtINDate(todayIso)}</span>
            </div>
            <h2 className="text-xl font-extrabold tracking-wide text-slate-900">
              {(currentPharmacy?.name ?? "PHARMACY").toUpperCase()}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {pharmacyAddressLine ? `${pharmacyAddressLine} · ` : ""}
              Drug Licence No.:{" "}
              <strong className="text-slate-900">{currentPharmacy?.license_number ?? "—"}</strong>
            </p>
            <div className="mt-3 inline-block border border-slate-800 bg-slate-900 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white">
              {registerType === "h1"
                ? "Schedule H1 — Separate Register of Sale"
                : "Schedule X — Stock & Sale Register"}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs text-slate-600">
            <span>
              Period:{" "}
              <strong className="font-mono text-slate-900">
                {from ? fmtINDate(from) : "Start"} — {to ? fmtINDate(to) : "Today"}
              </strong>
            </span>
            <span>
              Total entries: <strong className="text-slate-900">{activeCount}</strong>
            </span>
            <span className="font-medium text-slate-700">
              {registerType === "h1"
                ? "Rule 65(3)(1)(a)–(g) · No Erasures / Whitener"
                : "Rule 65(21)(i)–(x) · Lock & Key Storage"}
            </span>
          </div>

          {registerType === "h1" ? (
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F3EFE4] text-slate-900 print:bg-slate-100">
                <th className="border border-slate-400 border-l-[4px] border-double border-l-rose-400 px-2 py-2 text-center font-bold print:border-l print:border-l-slate-600">(a) S. No.</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(b) Date</th>
                <th className="border border-slate-400 px-2 py-2 text-left font-bold">(c) Prescriber Name, Address &amp; Reg. No.</th>
                <th className="border border-slate-400 px-2 py-2 text-left font-bold">(d) Patient Name &amp; Address</th>
                <th className="border border-slate-400 px-2 py-2 text-left font-bold">(e) Drug Name</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(e) Qty</th>
                <th className="border border-slate-400 px-2 py-2 text-left font-bold">(f) Manufacturer</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(f) Batch</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(f) Expiry</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(g) Sign.</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">Bill No.</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={11} className="border border-slate-400 px-3 py-8 text-center text-slate-500">
                    {t("printNoEntries")}
                  </td>
                </tr>
              )}
              {rows.map((e, idx) => (
                <tr key={e.id} className={idx % 2 === 1 ? "bg-[#F8F6EF] print:bg-slate-50/60" : "bg-[#FFFDF7] print:bg-white"}>
                  <td className="border border-slate-400 border-l-[4px] border-double border-l-rose-400 px-2 py-2 text-center font-mono text-[11px] font-bold text-[#1B3A6B] print:border-l print:border-l-slate-600 print:text-slate-900">
                    {e.serial_no.replace(/^H1-\d{4}-/, "")}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px] whitespace-nowrap">
                    {fmtINDate(e.supply_date)}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-left align-top">
                    <span className="font-medium text-[#1B3A6B] print:text-slate-900">{e.prescriber_name}</span>
                    {e.prescriber_reg_no && (
                      <span className="block font-mono text-[10px] text-slate-600">Reg: {e.prescriber_reg_no}</span>
                    )}
                    <span className="block text-[11px] text-slate-600">{e.prescriber_address}</span>
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-left align-top">
                    <span className="font-medium text-[#1B3A6B] print:text-slate-900">{e.patient_name}</span>
                    <span className="block text-[11px] text-slate-600">{e.patient_address}</span>
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-left align-top font-semibold">
                    {e.brand_name}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-medium tabular-nums">
                    {e.qty_supplied}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-left align-top">
                    {e.manufacturer}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px]">
                    {e.batch_no}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px] whitespace-nowrap">
                    {fmtExpiry(e.expiry_month)}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center">
                    <span className="inline-block h-6 w-16 border-b border-dashed border-slate-400" />
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px]">
                    {e.bill_no ?? "—"}
                  </td>
                </tr>
              ))}
              {Array.from({ length: blankPrintRows }).map((_, i) => (
                <tr key={`bp-${i}`} className="h-9 bg-[#FFFDF7] print:bg-white">
                  <td className="border border-slate-400 border-l-[4px] border-double border-l-rose-400 px-2 py-2 print:border-l print:border-l-slate-600" />
                  {Array.from({ length: 10 }).map((__, j) => (
                    <td key={j} className="border border-slate-400 px-2 py-2" />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          ) : (
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F3EFE4] text-slate-900 print:bg-slate-100">
                <th className="border border-slate-400 border-l-[4px] border-double border-l-rose-400 px-2 py-2 text-center font-bold print:border-l print:border-l-slate-600">(i) Date</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(ii) Recd.</th>
                <th className="border border-slate-400 px-2 py-2 text-left font-bold">(iii) Drug &amp; Manufacturer</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(iv) Supp.</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(v) Balance</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(vi) Batch / Lot</th>
                <th className="border border-slate-400 px-2 py-2 text-left font-bold">(ii)/(vii) Supplier / Patient</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(viii) Rx / Order Ref.</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(ix) Bill No. &amp; Date</th>
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(x) Sign.</th>
              </tr>
            </thead>
            <tbody>
              {xLedger.length === 0 && (
                <tr>
                  <td colSpan={10} className="border border-slate-400 px-3 py-8 text-center text-slate-500">
                    {t("printXNoEntries")}
                  </td>
                </tr>
              )}
              {xLedger.map(({ row: r, balance }, idx) => (
                <tr key={r.id} className={idx % 2 === 1 ? "bg-[#F8F6EF] print:bg-slate-50/60" : "bg-[#FFFDF7] print:bg-white"}>
                  <td className="border border-slate-400 border-l-[4px] border-double border-l-rose-400 px-2 py-2 text-center font-mono text-[11px] whitespace-nowrap print:border-l print:border-l-slate-600">{fmtINDate(r.txn_date)}</td>
                  <td className="border border-slate-400 px-2 py-2 text-center tabular-nums">
                    {r.entry_type === "received" ? (r.qty_received ?? 0) : "—"}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-left align-top">
                    <span className="font-semibold">{r.drug_name}</span>
                    {r.manufacturer && <span className="block text-[10px] text-slate-600">{r.manufacturer}</span>}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center tabular-nums">
                    {r.entry_type === "supplied" ? (r.qty_supplied ?? 0) : "—"}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-bold tabular-nums text-[#1B3A6B] print:text-slate-900">{balance}</td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px]">{r.batch_no ?? "—"}</td>
                  <td className="border border-slate-400 px-2 py-2 text-left align-top">
                    {r.entry_type === "received" ? (
                      <>
                        <span className="font-medium text-[#1B3A6B] print:text-slate-900">{r.supplier_name ?? "—"}</span>
                        {r.supplier_licence_no && <span className="block font-mono text-[10px] text-slate-600">Lic: {r.supplier_licence_no}</span>}
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-[#1B3A6B] print:text-slate-900">{r.patient_name ?? "—"}</span>
                        {r.patient_address && <span className="block text-[10px] text-slate-600">{r.patient_address}</span>}
                      </>
                    )}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px]">
                    {r.supply_type === "written_order" ? (r.written_order_ref ?? "WO") : (r.prescription_ref ?? "—")}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px] whitespace-nowrap">
                    {r.bill_no ?? "—"}
                    {r.bill_date && <span className="block text-[10px] text-slate-600">{fmtINDate(r.bill_date)}</span>}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center">
                    <span className="inline-block h-6 w-14 border-b border-dashed border-slate-400" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}

          <div className="mt-10 grid grid-cols-3 gap-8">
            {[
              registerType === "h1" ? "Dispensing Pharmacist (Rule 65(3)(1)(g))" : "Dispensing Pharmacist (Rule 65(21)(x))",
              "Registered Pharmacist",
              "Owner / Proprietor",
            ].map((label) => (
              <div key={label} className="border-t border-slate-700 pt-1.5 text-center text-[11px] text-slate-700">
                {label}
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-slate-300 pt-2.5 text-[10px] text-slate-500">
            <span>
              {registerType === "h1" ? (
                <>DeepH1X digital record · Rule 65(3)(h): separate register, retained for <strong className="text-slate-700">3 years</strong>, open for inspection.</>
              ) : (
                <>DeepH1X digital record · Rule 65(7) &amp; 65(9)(a): Schedule X register &amp; duplicate Rx retained for <strong className="text-slate-700">2 years</strong>.</>
              )}
            </span>
            <span>Generated: {localIsoDate()}</span>
          </div>
        </div>
          </div>
        </div>
      </div>
    </main>
  );
}
