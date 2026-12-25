"use client";

import { localIsoDate, monthStartIsoDate } from "@/lib/local-date";
import { useState } from "react";
import { Printer, Download, Info } from "lucide-react";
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

export default function PrintPage() {
  const { currentPharmacy } = useAuth();
  const { t } = useLanguage();
  const registers = useRegisters(currentPharmacy?.id);
  const [from, setFrom] = useState(() => monthStartIsoDate());
  const [to, setTo] = useState(() => localIsoDate());

  const rows = registers.h1Entries
    .filter((e) => (!from || e.supply_date >= from) && (!to || e.supply_date <= to))
    .sort((a, b) => a.serial_no.localeCompare(b.serial_no));

  const runPrint = (asPdf: boolean) => {
    const prevTitle = document.title;
    if (asPdf) {
      const slug = (currentPharmacy?.name ?? "DeepH1X").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");
      document.title = `${slug}-H1-Register-${from || "start"}-to-${to || "today"}`;
    }
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  };

  return (
    <main className="p-4 md:p-6">
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("printTitle")}</h1>
        <p className="mt-1 text-sm text-muted-foreground md:text-base">{t("printSubtitle")}</p>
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
              variant="ghost"
              size="sm"
              onClick={() => {
                setFrom(monthStartIsoDate());
                setTo(localIsoDate());
              }}
            >
              {t("printThisMonth")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setFrom(daysAgoIso(30));
                setTo(localIsoDate());
              }}
            >
              {t("printLast30")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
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
              {rows.length} {t("printEntriesLabel")}
            </Badge>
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
        {rows.length === 0 && (
          <div className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
            {t("printNoEntries")}
          </div>
        )}
        {rows.map((e) => (
          <article key={e.id} className="rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2 border-b pb-2">
              <div>
                <p className="font-mono text-xs font-bold text-primary">{e.serial_no}</p>
                <p className="text-base font-semibold">{e.brand_name}</p>
              </div>
              <Badge variant="outline" className="tabular-nums">
                {e.qty_supplied} {e.unit}
              </Badge>
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">(b) Date</dt>
                <dd className="font-medium">{e.supply_date}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">(c) Prescriber</dt>
                <dd className="font-medium">
                  {e.prescriber_name}
                  {e.prescriber_reg_no ? ` · Reg: ${e.prescriber_reg_no}` : ""}
                  {e.prescriber_address ? ` — ${e.prescriber_address}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">(d) Patient</dt>
                <dd className="font-medium">
                  {e.patient_name}
                  {e.patient_address ? ` — ${e.patient_address}` : ""}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">(f) Mfr / Batch / Exp</dt>
                <dd className="text-right font-mono">
                  {e.manufacturer} · {e.batch_no} · {e.expiry_month}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t pt-2">
                <dt className="text-muted-foreground">Bill No.</dt>
                <dd className="font-mono">{e.bill_no ?? "—"}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      {/* Authoritative A4 landscape print sheet — always prints cleanly */}
      <div
        id="print-sheet"
        className="hidden overflow-x-auto rounded-lg border border-slate-300 bg-white shadow-md md:block print:block"
      >
        <div className="min-w-[1020px] bg-white p-5 text-slate-900">
          <div className="border-b-[3px] border-double border-slate-800 pb-4 text-center">
            <h2 className="text-xl font-extrabold tracking-wide text-slate-900">
              {(currentPharmacy?.name ?? "PHARMACY").toUpperCase()}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {currentPharmacy?.city ? `${currentPharmacy.city} · ` : ""}
              Drug Licence No.:{" "}
              <strong className="text-slate-900">{currentPharmacy?.license_number ?? "—"}</strong>
            </p>
            <div className="mt-3 inline-block border border-slate-800 bg-slate-900 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white">
              Schedule H1 — Separate Register of Sale
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 py-2.5 text-xs text-slate-600">
            <span>
              Period:{" "}
              <strong className="text-slate-900">
                {from || "Start"} — {to || "Today"}
              </strong>
            </span>
            <span>
              Total entries: <strong className="text-slate-900">{rows.length}</strong>
            </span>
            <span>Rule 65(3)(1)(a)–(g) · Rule 65(3)(h)</span>
          </div>

          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-slate-100 text-slate-900">
                <th className="border border-slate-400 px-2 py-2 text-center font-bold">(a) S. No.</th>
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
                <tr key={e.id} className={idx % 2 === 1 ? "bg-slate-50/60" : "bg-white"}>
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px] font-semibold">
                    {e.serial_no.replace(/^H1-\d{4}-/, "")}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center whitespace-nowrap">
                    {e.supply_date}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-left align-top">
                    <span className="font-medium">{e.prescriber_name}</span>
                    {e.prescriber_reg_no && (
                      <span className="block text-[10px] text-slate-600">Reg: {e.prescriber_reg_no}</span>
                    )}
                    <span className="block text-[11px] text-slate-600">{e.prescriber_address}</span>
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-left align-top">
                    <span className="font-medium">{e.patient_name}</span>
                    <span className="block text-[11px] text-slate-600">{e.patient_address}</span>
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-left align-top font-medium">
                    {e.brand_name}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center tabular-nums">
                    {e.qty_supplied}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-left align-top">
                    {e.manufacturer}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px]">
                    {e.batch_no}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center whitespace-nowrap">
                    {e.expiry_month}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center">
                    <span className="inline-block h-6 w-16 border-b border-dashed border-slate-400" />
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px]">
                    {e.bill_no ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-10 grid grid-cols-3 gap-8">
            {[
              "Dispensing Pharmacist (Rule 65(3)(1)(g))",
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
              DeepH1X digital record · Rule 65(3)(h): separate register, retained for{" "}
              <strong className="text-slate-700">3 years</strong>, open for inspection.
            </span>
            <span>Generated: {localIsoDate()}</span>
          </div>
        </div>
      </div>
    </main>
  );
}
