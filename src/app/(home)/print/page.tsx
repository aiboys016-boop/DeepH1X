"use client";

import { localIsoDate, monthStartIsoDate } from "@/lib/local-date";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  Minus,
  Plus,
  Printer,
  SlidersHorizontal,
  X,
} from "lucide-react";
import useAuth from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import { useRegisters } from "@/hooks/useRegisters";
import { buildMedicineBooks, useH1Stock } from "@/hooks/useH1Stock";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";

type PrintType = "h1" | "x" | "book";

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

const DEFAULT_TITLES: Record<PrintType, string> = {
  h1: "Schedule H1 — Separate Register of Sale",
  x: "Schedule X — Stock & Sale Register",
  book: "Medicine Stock & Sale Register",
};

export default function PrintPage() {
  const { currentPharmacy, role } = useAuth();
  const isOwner = role === "owner";
  const { t, lang } = useLanguage();
  const registers = useRegisters(currentPharmacy?.id);
  const h1Stock = useH1Stock(currentPharmacy?.id);

  const [registerType, setRegisterType] = useState<PrintType>("book");
  const canCustomizePdf = registerType === "book" || isOwner;
  const [selectedBookKey, setSelectedBookKey] = useState("");
  const [from, setFrom] = useState(() => monthStartIsoDate());
  const [to, setTo] = useState(() => localIsoDate());
  const [pdfViewOpen, setPdfViewOpen] = useState(false);
  const [pdfZoom, setPdfZoom] = useState(100);
  const [showCustomize, setShowCustomize] = useState(false);

  // Editable PDF header & structure options (customizable by store owner)
  const [customStoreName, setCustomStoreName] = useState("");
  const [customLicense, setCustomLicense] = useState("");
  const [customCity, setCustomCity] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [customRetentionText, setCustomRetentionText] = useState("");
  const [showRuleCitations, setShowRuleCitations] = useState(true);
  const [showRetentionNote, setShowRetentionNote] = useState(true);
  const [showSignatures, setShowSignatures] = useState(true);
  const [showBlankRows, setShowBlankRows] = useState(true);

  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const param = qs.get("type");
    if (param === "x" || param === "book" || param === "h1") setRegisterType(param);
    const drug = qs.get("drug");
    if (drug) setSelectedBookKey(drug.trim().toLowerCase().replace(/\s+/g, " "));
  }, []);

  useEffect(() => {
    if (!pdfViewOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPdfViewOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pdfViewOpen]);

  const rows = useMemo(
    () =>
      registers.h1Entries
        .filter((e) => (!from || e.supply_date >= from) && (!to || e.supply_date <= to))
        .sort((a, b) => a.serial_no.localeCompare(b.serial_no)),
    [registers.h1Entries, from, to]
  );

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
        const next =
          r.entry_type === "received"
            ? prev + (r.qty_received ?? 0)
            : prev - (r.qty_supplied ?? 0);
        runningByDrug.set(r.drug_name, next);
        return { row: r, balance: next };
      })
      .filter(({ row: r }) => (!from || r.txn_date >= from) && (!to || r.txn_date <= to));
  }, [registers.xEntries, from, to]);

  const medicineBooks = useMemo(
    () => buildMedicineBooks(registers.h1Entries, h1Stock.purchases, h1Stock.items),
    [registers.h1Entries, h1Stock.purchases, h1Stock.items]
  );

  const activeBook = useMemo(() => {
    if (medicineBooks.length === 0) return undefined;
    return medicineBooks.find((b) => b.drug_key === selectedBookKey) ?? medicineBooks[0];
  }, [medicineBooks, selectedBookKey]);

  const activeCount =
    registerType === "h1"
      ? rows.length
      : registerType === "x"
        ? xLedger.length
        : (activeBook?.rows.length ?? 0);

  const blankPrintRows =
    showBlankRows && registerType === "h1" && rows.length > 0 && rows.length < 8
      ? Math.min(3, 8 - rows.length)
      : 0;

  const todayIso = localIsoDate();
  const isThisMonth = from === monthStartIsoDate() && to === todayIso;
  const isLast30 = from === daysAgoIso(30) && to === todayIso;
  const isAll = !from && !to;

  const resolvedStoreName = (
    (canCustomizePdf ? customStoreName.trim() : "") ||
    currentPharmacy?.name ||
    "PHARMACY"
  ).toUpperCase();
  const resolvedLicense = (canCustomizePdf ? customLicense.trim() : "") || currentPharmacy?.license_number || "";
  const resolvedCity = (canCustomizePdf ? customCity.trim() : "") || currentPharmacy?.city || "";
  const resolvedTitle =
    (canCustomizePdf ? customTitle.trim() : "") ||
    (registerType === "book" && activeBook
      ? `${activeBook.drug_name} — Stock & Sale Register`
      : DEFAULT_TITLES[registerType]);

  const defaultRetention =
    registerType === "h1"
      ? "Preserved for 3 years from date of last entry (Rule 65(3)(h))."
      : registerType === "x"
        ? "Register & duplicate prescriptions preserved for 2 years (Rule 65(7) & 65(9)(a))."
        : "Pharmacy stock & sale record.";

  const resolvedRetention = (canCustomizePdf ? customRetentionText.trim() : "") || defaultRetention;
  const effRuleCitations = registerType === "book" ? showRuleCitations : canCustomizePdf ? showRuleCitations : true;
  const effRetentionNote = registerType === "book" ? showRetentionNote : canCustomizePdf ? showRetentionNote : true;
  const effSignatures = registerType === "book" ? false : canCustomizePdf ? showSignatures : true;

  const pdfFileName =
    registerType === "h1"
      ? "Schedule-H1-Register.pdf"
      : registerType === "x"
        ? "Schedule-X-Register.pdf"
        : `${(activeBook?.drug_name || "Medicine").replace(/\s+/g, "-")}-Stock-Book.pdf`;

  const runPrint = (asPdf: boolean) => {
    const prevTitle = document.title;
    if (asPdf) {
      const slug = resolvedStoreName.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");
      document.title = `${slug}-${pdfFileName.replace(/\.pdf$/i, "")}-${from || "start"}-to-${to || "today"}`;
    }
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  };

  return (
    <main className="mx-auto w-full max-w-[1400px] space-y-4 p-4 md:p-6">
      {/* Header + 3-tab register switcher */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between print:hidden">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("printTitle")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {registerType === "h1"
              ? t("printSubtitle")
              : registerType === "x"
                ? t("printXSubtitle")
                : "Clean A4 stock & sale register per medicine (Old Qty → Sold → Final Stock)."}
          </p>
        </div>

        <div className="grid w-full grid-cols-3 rounded-lg border bg-card p-1 sm:inline-flex sm:w-auto sm:shrink-0">
          {(
            [
              { id: "book", label: t("sbTabBook") },
              { id: "h1", label: t("printTabH1") },
              { id: "x", label: t("printTabX") },
            ] as Array<{ id: PrintType; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRegisterType(tab.id)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm ${
                registerType === tab.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive filter & action toolbar */}
      <div className="space-y-3 rounded-xl border bg-card p-4 shadow-xs print:hidden">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
          {/* Date filters or medicine selector */}
          <div className="flex flex-wrap items-end gap-2.5">
            {registerType === "book" ? (
              <div className="w-full space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  {t("sbTabBook")} — 1 PDF per medicine (no mix-up)
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {medicineBooks.length === 0 && (
                    <span className="text-xs text-muted-foreground">No medicines yet</span>
                  )}
                  {medicineBooks.map((b) => {
                    const active = activeBook?.drug_key === b.drug_key;
                    return (
                      <button
                        key={b.drug_key}
                        type="button"
                        onClick={() => setSelectedBookKey(b.drug_key)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? "border-primary bg-primary text-primary-foreground shadow-xs"
                            : "border-slate-300 bg-background text-foreground hover:border-teal-400"
                        }`}
                      >
                        <span>{b.drug_name}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                            active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {b.rows.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <Label htmlFor="print-from" className="text-xs text-muted-foreground">
                    {t("regFrom")}
                  </Label>
                  <Input
                    id="print-from"
                    type="date"
                    className="h-9 w-[150px]"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="print-to" className="text-xs text-muted-foreground">
                    {t("regTo")}
                  </Label>
                  <Input
                    id="print-to"
                    type="date"
                    className="h-9 w-[150px]"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <Button
                    type="button"
                    variant={isThisMonth ? "secondary" : "ghost"}
                    size="sm"
                    className={`h-9 ${isThisMonth ? "border border-primary/30 font-semibold text-primary" : ""}`}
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
                    className={`h-9 ${isLast30 ? "border border-primary/30 font-semibold text-primary" : ""}`}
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
                    className={`h-9 ${isAll ? "border border-primary/30 font-semibold text-primary" : ""}`}
                    onClick={() => {
                      setFrom("");
                      setTo("");
                    }}
                  >
                    {t("printAll")}
                  </Button>
                </div>
              </>
            )}
          </div>

          {/* Right-side actions */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="font-mono text-xs text-emerald-800">
              {activeCount} {t("printEntriesLabel")}
            </Badge>
            {canCustomizePdf && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-9"
                onClick={() => setShowCustomize((v) => !v)}
              >
                <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
                Customize PDF
                {showCustomize ? (
                  <ChevronUp className="ml-1 h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="ml-1 h-3.5 w-3.5" />
                )}
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9"
              onClick={() => {
                setPdfZoom(window.innerWidth < 640 ? 32 : 95);
                setPdfViewOpen(true);
              }}
            >
              <Eye className="mr-1.5 h-3.5 w-3.5" />
              {lang === "hi" ? "PDF प्रीव्यू" : "View as PDF"}
            </Button>
            <Button type="button" size="sm" variant="outline" className="h-9" onClick={() => runPrint(true)}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> {t("saveAsPdf")}
            </Button>
            <Button type="button" size="sm" className="h-9" onClick={() => runPrint(false)}>
              <Printer className="mr-1.5 h-3.5 w-3.5" /> {t("printBtn")}
            </Button>
          </div>
        </div>

        {/* Collapsible PDF Customization Drawer */}
        {canCustomizePdf && showCustomize && (
          <div className="space-y-3 border-t pt-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor="cust-title" className="text-xs">PDF Title</Label>
                <Input
                  id="cust-title"
                  className="h-9 text-sm"
                  placeholder={DEFAULT_TITLES[registerType]}
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cust-store" className="text-xs">Store Name</Label>
                <Input
                  id="cust-store"
                  className="h-9 text-sm"
                  placeholder={currentPharmacy?.name ?? "My Pharmacy"}
                  value={customStoreName}
                  onChange={(e) => setCustomStoreName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cust-lic" className="text-xs">Drug Licence No. (Optional)</Label>
                <Input
                  id="cust-lic"
                  className="h-9 text-sm"
                  placeholder={currentPharmacy?.license_number ?? "Leave blank to hide"}
                  value={customLicense}
                  onChange={(e) => setCustomLicense(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cust-city" className="text-xs">City / Address (Optional)</Label>
                <Input
                  id="cust-city"
                  className="h-9 text-sm"
                  placeholder={currentPharmacy?.city ?? "e.g. Jaipur, Rajasthan"}
                  value={customCity}
                  onChange={(e) => setCustomCity(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 lg:grid-cols-[1.5fr_auto] lg:items-end">
              <div className="space-y-1">
                <Label htmlFor="cust-ret" className="text-xs">
                  Retention / Footer Note (Editable — e.g. change or replace &ldquo;3 years&rdquo;)
                </Label>
                <Input
                  id="cust-ret"
                  className="h-9 text-sm"
                  placeholder={defaultRetention}
                  value={customRetentionText}
                  onChange={(e) => setCustomRetentionText(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-1 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={showRuleCitations}
                    onChange={(e) => setShowRuleCitations(e.target.checked)}
                  />
                  Rule 65 labels
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={showRetentionNote}
                    onChange={(e) => setShowRetentionNote(e.target.checked)}
                  />
                  Retention note
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={showSignatures}
                    onChange={(e) => setShowSignatures(e.target.checked)}
                  />
                  Signature footer
                </label>
                {registerType === "h1" && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={showBlankRows}
                      onChange={(e) => setShowBlankRows(e.target.checked)}
                    />
                    Blank lines
                  </label>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Clean White Mobile Slip Preview (screen only) */}
      <div className="space-y-2.5 md:hidden print:hidden">
        {registerType === "h1" && rows.length === 0 && (
          <div className="rounded-lg border bg-white p-6 text-center text-sm text-slate-500">
            {t("printNoEntries")}
          </div>
        )}
        {registerType === "h1" &&
          rows.map((e) => (
            <article key={e.id} className="overflow-hidden rounded-lg border border-slate-300 bg-white">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2">
                <div>
                  <p className="font-mono text-xs font-bold text-slate-900">{e.serial_no}</p>
                  <p className="text-sm font-semibold text-slate-900">{e.brand_name}</p>
                </div>
                <Badge variant="outline" className="font-mono tabular-nums">
                  {e.qty_supplied} {e.unit}
                </Badge>
              </div>
              <dl className="divide-y divide-slate-100 text-xs">
                <div className="flex justify-between gap-2 px-3.5 py-1.5">
                  <dt className="text-slate-500">Date</dt>
                  <dd className="font-mono text-slate-900">{fmtINDate(e.supply_date)}</dd>
                </div>
                <div className="px-3.5 py-1.5">
                  <dt className="text-slate-500">Doctor</dt>
                  <dd className="font-medium text-slate-900">
                    {e.prescriber_name}
                    {e.prescriber_reg_no ? ` · ${e.prescriber_reg_no}` : ""}
                  </dd>
                </div>
                <div className="px-3.5 py-1.5">
                  <dt className="text-slate-500">Patient</dt>
                  <dd className="font-medium text-slate-900">{e.patient_name}</dd>
                </div>
                <div className="flex justify-between gap-2 px-3.5 py-1.5">
                  <dt className="text-slate-500">Batch / Exp</dt>
                  <dd className="font-mono text-slate-800">
                    {e.batch_no} · {fmtExpiry(e.expiry_month)}
                  </dd>
                </div>
              </dl>
            </article>
          ))}

        {registerType === "x" &&
          xLedger.map(({ row: r, balance }) => (
            <article key={r.id} className="overflow-hidden rounded-lg border border-slate-300 bg-white">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2">
                <div>
                  <p className="font-mono text-xs text-slate-500">{fmtINDate(r.txn_date)}</p>
                  <p className="text-sm font-semibold text-slate-900">{r.drug_name}</p>
                </div>
                <Badge variant={r.entry_type === "received" ? "default" : "destructive"} className="font-mono">
                  {r.entry_type === "received" ? `+${r.qty_received ?? 0}` : `−${r.qty_supplied ?? 0}`}
                </Badge>
              </div>
              <div className="flex justify-between px-3.5 py-2 text-xs">
                <span className="text-slate-500">Running Balance</span>
                <strong className="font-mono text-slate-900">{balance}</strong>
              </div>
            </article>
          ))}

        {registerType === "book" && activeBook &&
          activeBook.rows.map((r) => (
            <article key={r.key} className="rounded-lg border border-slate-300 bg-white p-3 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-slate-900">
                  #{r.s_no} · {r.patient_name}
                </strong>
                <span className="font-mono text-slate-500">{fmtINDate(r.date)}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2 font-mono">
                <span>Old: <strong>{r.old_qty}</strong></span>
                <span>{r.kind === "purchase" ? `+${r.added_qty}` : `Sold: ${r.sold_qty}`}</span>
                <span className="font-bold text-slate-900">Final: {r.final_qty}</span>
              </div>
            </article>
          ))}
      </div>

      {/* Crisp Pure-White A4 Landscape PDF Document */}
      <div
        className={
          pdfViewOpen
            ? "fixed inset-0 z-50 flex flex-col bg-slate-200 print:static print:block print:bg-white"
            : "contents"
        }
      >
        {pdfViewOpen && (
          <div className="flex flex-col gap-2 border-b border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-4 print:hidden">
            <div className="flex min-w-0 items-center gap-2.5">
              <Eye className="h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{pdfFileName}</p>
                <p className="text-[11px] text-slate-500">
                  A4 Landscape · Pure White Print Format · {activeCount} {t("printEntriesLabel")}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close PDF view"
                onClick={() => setPdfViewOpen(false)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border text-slate-700 hover:bg-slate-100 sm:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-md border bg-slate-50 p-0.5">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setPdfZoom((z) => Math.max(25, z - 15))}
                  className="rounded px-2 py-1 text-slate-700 hover:bg-white"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[44px] text-center font-mono text-xs">{pdfZoom}%</span>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setPdfZoom((z) => Math.min(140, z + 15))}
                  className="rounded px-2 py-1 text-slate-700 hover:bg-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={() => runPrint(true)}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> {t("saveAsPdf")}
              </Button>
              <Button type="button" size="sm" className="h-8 text-xs" onClick={() => runPrint(false)}>
                <Printer className="mr-1.5 h-3.5 w-3.5" /> Print
              </Button>
              <button
                type="button"
                aria-label="Close PDF view"
                onClick={() => setPdfViewOpen(false)}
                className="hidden h-8 w-8 items-center justify-center rounded-md border text-slate-700 hover:bg-slate-100 sm:inline-flex"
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
                ? "mx-auto block w-full max-w-[1120px] overflow-x-auto bg-white shadow-xl ring-1 ring-slate-300 print:max-w-none print:shadow-none print:ring-0"
                : "hidden overflow-x-auto rounded-lg border border-slate-300 bg-white shadow-sm md:block print:block print:rounded-none print:border-0 print:shadow-none"
            }
          >
            <div className="min-w-[980px] bg-white p-7 text-slate-900 print:p-3">
              {/* Crisp Document Header (pure white, sharp black border) */}
              <div className="border-b-2 border-slate-900 pb-3.5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-extrabold tracking-wide text-slate-950">
                      {resolvedStoreName}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {resolvedCity}
                      {resolvedCity && resolvedLicense ? "  |  " : ""}
                      {resolvedLicense ? `D.L. No.: ${resolvedLicense}` : ""}
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-slate-600">
                    <p className="font-mono font-semibold text-slate-900">
                      Date: {fmtINDate(todayIso)}
                    </p>
                    {effRuleCitations && registerType !== "book" && (
                      <p className="mt-0.5">
                        {registerType === "h1" ? "Rule 65(3)(1) · 65(3)(h)" : "Rule 65(21) · 65(7)"}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-300 pt-2">
                  <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-slate-950">
                    {resolvedTitle}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {registerType !== "book" && (
                      <>
                        Period:{" "}
                        <strong className="font-mono text-slate-900">
                          {from ? fmtINDate(from) : "Start"} – {to ? fmtINDate(to) : "Today"}
                        </strong>
                        {"  ·  "}
                      </>
                    )}
                    Rows: <strong className="font-mono text-slate-900">{activeCount}</strong>
                  </p>
                </div>
              </div>

              {/* Table Body by Register Type */}
              {registerType === "h1" && (
                <table className="mt-4 w-full border-collapse text-[11.5px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-950">
                      <th className="border border-slate-400 px-2 py-2 text-center font-bold">
                        {effRuleCitations ? "(a) " : ""}S. No.
                      </th>
                      <th className="border border-slate-400 px-2 py-2 text-center font-bold">
                        {effRuleCitations ? "(b) " : ""}Date
                      </th>
                      <th className="border border-slate-400 px-2 py-2 text-left font-bold">
                        {effRuleCitations ? "(c) " : ""}Prescriber Name, Address &amp; Reg. No.
                      </th>
                      <th className="border border-slate-400 px-2 py-2 text-left font-bold">
                        {effRuleCitations ? "(d) " : ""}Patient Name &amp; Address
                      </th>
                      <th className="border border-slate-400 px-2 py-2 text-left font-bold">
                        {effRuleCitations ? "(e) " : ""}Drug Name
                      </th>
                      <th className="border border-slate-400 px-2 py-2 text-center font-bold">
                        {effRuleCitations ? "(e) " : ""}Qty
                      </th>
                      <th className="border border-slate-400 px-2 py-2 text-left font-bold">
                        {effRuleCitations ? "(f) " : ""}Manufacturer
                      </th>
                      <th className="border border-slate-400 px-2 py-2 text-center font-bold">
                        {effRuleCitations ? "(f) " : ""}Batch
                      </th>
                      <th className="border border-slate-400 px-2 py-2 text-center font-bold">
                        {effRuleCitations ? "(f) " : ""}Expiry
                      </th>
                      <th className="border border-slate-400 px-2 py-2 text-center font-bold">
                        {effRuleCitations ? "(g) " : ""}Sign.
                      </th>
                      <th className="border border-slate-400 px-2 py-2 text-center font-bold">
                        Bill No.
                      </th>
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
                      <tr key={e.id} className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}>
                        <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px] font-bold">
                          {e.serial_no.replace(/^H1-\d{4}-/, "")}
                        </td>
                        <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px] whitespace-nowrap">
                          {fmtINDate(e.supply_date)}
                        </td>
                        <td className="border border-slate-400 px-2 py-2 text-left align-top">
                          <span className="font-semibold text-slate-950">{e.prescriber_name}</span>
                          {e.prescriber_reg_no && (
                            <span className="block font-mono text-[10px] text-slate-600">
                              Reg: {e.prescriber_reg_no}
                            </span>
                          )}
                          <span className="block text-[10.5px] text-slate-600">{e.prescriber_address}</span>
                        </td>
                        <td className="border border-slate-400 px-2 py-2 text-left align-top">
                          <span className="font-semibold text-slate-950">{e.patient_name}</span>
                          <span className="block text-[10.5px] text-slate-600">{e.patient_address}</span>
                        </td>
                        <td className="border border-slate-400 px-2 py-2 text-left align-top font-semibold">
                          {e.brand_name}
                        </td>
                        <td className="border border-slate-400 px-2 py-2 text-center font-mono font-semibold">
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
                          <span className="inline-block h-6 w-14 border-b border-dotted border-slate-400" />
                        </td>
                        <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px]">
                          {e.bill_no ?? "—"}
                        </td>
                      </tr>
                    ))}
                    {Array.from({ length: blankPrintRows }).map((_, i) => (
                      <tr key={`bp-${i}`} className="h-9 bg-white">
                        {Array.from({ length: 11 }).map((__, j) => (
                          <td key={j} className="border border-slate-400 px-2 py-2" />
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {registerType === "x" && (
                <table className="mt-4 w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-950">
                      <th className="border border-slate-400 px-1.5 py-2 text-center font-bold">{effRuleCitations ? "(i) " : ""}Date</th>
                      <th className="border border-slate-400 px-1.5 py-2 text-left font-bold">{effRuleCitations ? "(ii) " : ""}Qty Recd. &amp; Supplier</th>
                      <th className="border border-slate-400 px-1.5 py-2 text-left font-bold">{effRuleCitations ? "(iii) " : ""}Drug Name</th>
                      <th className="border border-slate-400 px-1.5 py-2 text-center font-bold">{effRuleCitations ? "(iv) " : ""}Qty Supp.</th>
                      <th className="border border-slate-400 px-1.5 py-2 text-left font-bold">{effRuleCitations ? "(v) " : ""}Manufacturer</th>
                      <th className="border border-slate-400 px-1.5 py-2 text-center font-bold">{effRuleCitations ? "(vi) " : ""}Batch / Lot</th>
                      <th className="border border-slate-400 px-1.5 py-2 text-left font-bold">{effRuleCitations ? "(vii) " : ""}Patient / Purchaser</th>
                      <th className="border border-slate-400 px-1.5 py-2 text-center font-bold">{effRuleCitations ? "(viii) " : ""}Rx / Order Ref.</th>
                      <th className="border border-slate-400 px-1.5 py-2 text-center font-bold">{effRuleCitations ? "(ix) " : ""}Bill No. &amp; Date</th>
                      <th className="border border-slate-400 px-1.5 py-2 text-center font-bold">{effRuleCitations ? "(x) " : ""}Sign.</th>
                      <th className="border border-slate-400 px-1.5 py-2 text-center font-bold text-slate-600">Bal. (ref)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {xLedger.length === 0 && (
                      <tr>
                        <td colSpan={11} className="border border-slate-400 px-3 py-8 text-center text-slate-500">
                          {t("printXNoEntries")}
                        </td>
                      </tr>
                    )}
                    {xLedger.map(({ row: r, balance }, idx) => (
                      <tr key={r.id} className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}>
                        <td className="border border-slate-400 px-1.5 py-2 text-center font-mono text-[10.5px] whitespace-nowrap">
                          {fmtINDate(r.txn_date)}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-2 text-left align-top">
                          {r.entry_type === "received" ? (
                            <>
                              <span className="font-mono font-bold">+{r.qty_received ?? 0}</span>
                              {r.supplier_name && (
                                <span className="block text-[10.5px] font-medium text-slate-900">
                                  {r.supplier_name}
                                </span>
                              )}
                              {r.supplier_address && (
                                <span className="block text-[10px] text-slate-600">
                                  {r.supplier_address}
                                </span>
                              )}
                              {r.supplier_licence_no && (
                                <span className="block font-mono text-[10px] text-slate-600">
                                  Lic: {r.supplier_licence_no}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="block text-center text-slate-400">—</span>
                          )}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-2 text-left align-top font-semibold">
                          {r.drug_name}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-2 text-center font-mono">
                          {r.entry_type === "supplied" ? (r.qty_supplied ?? 0) : "—"}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-2 text-left align-top">
                          {r.manufacturer ?? "—"}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-2 text-center font-mono text-[10.5px]">
                          {r.batch_no ?? "—"}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-2 text-left align-top">
                          {r.entry_type === "supplied" ? (
                            <>
                              <span className="font-medium">{r.patient_name ?? "—"}</span>
                              {r.patient_address && (
                                <span className="block text-[10px] text-slate-600">
                                  {r.patient_address}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="block text-center text-slate-400">—</span>
                          )}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-2 text-center font-mono text-[10.5px]">
                          {r.supply_type === "written_order"
                            ? (r.written_order_ref ?? "WO")
                            : (r.prescription_ref ?? "—")}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-2 text-center font-mono text-[10.5px] whitespace-nowrap">
                          {r.bill_no ?? "—"}
                          {r.bill_date && (
                            <span className="block text-[10px] text-slate-600">
                              {fmtINDate(r.bill_date)}
                            </span>
                          )}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-2 text-center">
                          <span className="inline-block h-6 w-12 border-b border-dotted border-slate-400" />
                        </td>
                        <td className="border border-slate-400 px-1.5 py-2 text-center font-mono font-bold text-slate-700">
                          {balance}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {registerType === "book" && (
                <table className="mt-4 w-full border-collapse text-[11.5px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-950">
                      <th className="w-[6%] border border-slate-400 px-2 py-2 text-center font-bold">S. No</th>
                      <th className="w-[10%] border border-slate-400 px-2 py-2 text-center font-bold">Date</th>
                      <th className="w-[21%] border border-slate-400 px-2 py-2 text-left font-bold">Patient / Purchase</th>
                      <th className="w-[12%] border border-slate-400 px-2 py-2 text-center font-bold">Batch No</th>
                      <th className="w-[17%] border border-slate-400 px-2 py-2 text-left font-bold">Doctor Name</th>
                      <th className="w-[8%] border border-slate-400 px-2 py-2 text-right font-bold">Sold</th>
                      <th className="w-[10%] border border-slate-400 px-2 py-2 text-right font-bold">Old Qty</th>
                      <th className="w-[8%] border border-slate-400 px-2 py-2 text-right font-bold">New Qty</th>
                      <th className="w-[8%] border border-slate-400 px-2 py-2 text-center font-bold">Bill</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(!activeBook || activeBook.rows.length === 0) && (
                      <tr>
                        <td colSpan={9} className="border border-slate-400 px-3 py-8 text-center text-slate-500">
                          No entries for this medicine yet.
                        </td>
                      </tr>
                    )}
                    {activeBook?.rows.map((r, idx) => (
                      <tr key={r.key} className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}>
                        <td className="border border-slate-400 px-2 py-2 text-center font-mono">{r.s_no}</td>
                        <td className="border border-slate-400 px-2 py-2 text-center font-mono whitespace-nowrap">
                          {fmtINDate(r.date)}
                        </td>
                        <td className="border border-slate-400 px-2 py-2 text-left font-medium">{r.patient_name}</td>
                        <td className="border border-slate-400 px-2 py-2 text-center font-mono">{r.batch_no}</td>
                        <td className="border border-slate-400 px-2 py-2 text-left">{r.doctor_name}</td>
                        <td className="border border-slate-400 px-2 py-2 text-right font-mono">
                          {r.kind === "sale" ? r.sold_qty : "—"}
                        </td>
                        <td className="border border-slate-400 px-2 py-2 text-right font-mono">
                          {r.kind === "purchase"
                            ? `+${r.added_qty} (${r.old_qty})`
                            : activeBook?.has_stock_record
                              ? r.old_qty
                              : "—"}
                        </td>
                        <td className="border border-slate-400 px-2 py-2 text-right font-mono font-bold">
                          {activeBook?.has_stock_record ? r.final_qty : "—"}
                        </td>
                        <td className="border border-slate-400 px-2 py-2 text-center font-mono">
                          {r.bill_or_other}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {effSignatures && (
                <div className="mt-10 grid grid-cols-3 gap-8">
                  {[
                    registerType === "h1"
                      ? effRuleCitations
                        ? "Dispensing Pharmacist (Rule 65(3)(1)(g))"
                        : "Dispensing Pharmacist"
                      : registerType === "x"
                        ? effRuleCitations
                          ? "Dispensing Pharmacist (Rule 65(21)(x))"
                          : "Dispensing Pharmacist"
                        : "Checked By",
                    "Registered Pharmacist",
                    "Owner / Proprietor",
                  ].map((label) => (
                    <div
                      key={label}
                      className="border-t border-slate-800 pt-1.5 text-center text-[11px] font-medium text-slate-700"
                    >
                      {label}
                    </div>
                  ))}
                </div>
              )}

              {effRetentionNote && (
                <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-slate-300 pt-2 text-[10px] text-slate-500">
                  <span>{resolvedRetention}</span>
                  <span className="font-mono">Generated: {localIsoDate()}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
