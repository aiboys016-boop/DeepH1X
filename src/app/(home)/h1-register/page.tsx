"use client";

import { useMemo, useState } from "react";
import { localIsoDate, monthStartIsoDate } from "@/lib/local-date";
import { useRouter } from "next/navigation";
import { AlertTriangle, BookOpen, ChevronDown, ChevronUp, LayoutGrid, Package, PenLine, PlusCircle, Printer, SlidersHorizontal, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import useAuth from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import { useRegisters } from "@/hooks/useRegisters";
import { computeH1Stock, useH1Stock } from "@/hooks/useH1Stock";
import H1MedicineBook from "@/components/deeph1x/h1-medicine-book";
import UnitSelect from "@/components/deeph1x/unit-select";
import { formatEntryTime } from "@/lib/register-checks";
import { csvCell } from "@/lib/csv";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function fmtINDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function fmtExpiry(ym: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(ym ?? "");
  return m ? `${m[2]}/${m[1]}` : ym;
}

export default function RegisterPage() {
  const router = useRouter();
  const { currentPharmacy } = useAuth();
  const { t } = useLanguage();
  const registers = useRegisters(currentPharmacy?.id);
  const [from, setFrom] = useState(() => monthStartIsoDate());
  const [to, setTo] = useState(() => localIsoDate());
  const [drug, setDrug] = useState("All drugs");
  const [query, setQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [mobileView, setMobileView] = useState<"cards" | "notebook">("cards");
  const [viewMode, setViewMode] = useState<"book" | "legal">("book");
  const h1Stock = useH1Stock(currentPharmacy?.id);
  const [showStock, setShowStock] = useState(false);
  const [stockDrug, setStockDrug] = useState("");
  const [stockBatch, setStockBatch] = useState("");
  const [stockQty, setStockQty] = useState("");
  const [stockUnit, setStockUnit] = useState("Strips");
  const stockSummary = useMemo(
    () => computeH1Stock(h1Stock.items, registers.h1Entries),
    [h1Stock.items, registers.h1Entries]
  );

  const handleSaveStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockDrug.trim() && !stockBatch.trim()) {
      toast.error("Enter a medicine name or batch number.");
      return;
    }
    const qty = Number(stockQty);
    if (!Number.isFinite(qty) || qty < 0) {
      toast.error("Enter a valid opening stock quantity.");
      return;
    }
    h1Stock.upsertStock({
      drug_name: stockDrug,
      batch_no: stockBatch,
      opening_qty: qty,
      unit: stockUnit,
    });
    toast.success("Opening stock saved — sales will auto-deduct.");
    setStockDrug("");
    setStockBatch("");
    setStockQty("");
  };

  const year = new Date().getFullYear();
  const currentMonthLabel = new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const gaps = registers.serialGaps(year);
  const nextSerialNo = registers.nextSerial(year);

  function exportCSV() {
    const header = ["(a) Serial", "(b) Date", "(c) Prescriber", "(c) Prescriber Address", "(d) Patient", "(d) Patient Address", "(e) Drug", "(e) Qty", "(e) Unit", "(f) Manufacturer", "(f) Batch", "(f) Expiry", "(g) Pharmacist", "Bill No."];
    const rows = filtered.map((e) => [
      e.serial_no, e.supply_date, e.prescriber_name, e.prescriber_address,
      e.patient_name, e.patient_address, e.brand_name, e.qty_supplied, e.unit ?? "",
      e.manufacturer, e.batch_no, e.expiry_month, "", e.bill_no ?? "",
    ]);
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `Schedule-H1-Register_${from}_to_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return registers.h1Entries.filter((e) => {
      if (from && e.supply_date < from) return false;
      if (to && e.supply_date > to) return false;
      if (drug !== "All drugs" && e.molecule !== drug) return false;
      if (q && !`${e.patient_name} ${e.prescriber_name} ${e.prescriber_reg_no ?? ""} ${e.brand_name} ${e.molecule ?? ""} ${e.bill_no ?? ""} ${e.batch_no} ${e.serial_no}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [registers.h1Entries, from, to, drug, query]);

  const blankRows = filtered.length > 0 && filtered.length < 6 ? Math.min(2, 6 - filtered.length) : 0;

  const drugOptions = useMemo(
    () => ["All drugs", ...Array.from(new Set(registers.h1Entries.map((e) => e.molecule).filter(Boolean)))],
    [registers.h1Entries]
  );

  return (
    <main className="mx-auto w-full max-w-[1400px] p-4 md:p-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("regTitle")}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
            {t("regSubtitle")}
            <Badge variant="outline">Rule 65(3)(1)</Badge>
          </p>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
          <Button className="col-span-2 w-full sm:order-3 sm:w-auto" onClick={() => router.push("/entry")}>
            <PlusCircle className="mr-2 h-4 w-4" /> {t("navNewEntry")}
          </Button>
          <Button variant="outline" className="w-full sm:order-1 sm:w-auto" onClick={exportCSV}>
            {t("exportCSV")}
          </Button>
          <Button variant="outline" className="w-full sm:order-2 sm:w-auto" onClick={() => router.push("/print")}>
            <Printer className="mr-2 h-4 w-4" /> {t("printRegister")}
          </Button>
        </div>
      </div>

      {gaps.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50 p-3.5 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <p className="min-w-[200px] flex-1">
            <strong>Missing serial number(s): {gaps.join(", ")}.</strong> Document the reason in your audit log before inspection.
          </p>
          <button type="button" className="shrink-0 font-semibold underline" onClick={() => router.push("/owner")}>
            Inspection Check →
          </button>
        </div>
      )}

      {/* 2-Mode Switch: Daily Per-Medicine Stock Book vs Legal Rule 65 Register */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex w-full overflow-hidden rounded-xl border border-slate-300 bg-white p-1 shadow-xs sm:w-auto">
            <button
              type="button"
              onClick={() => setViewMode("book")}
              className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:flex-none sm:px-4 sm:text-sm ${
                viewMode === "book"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Stock Book
            </button>
            <button
              type="button"
              onClick={() => setViewMode("legal")}
              className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:flex-none sm:px-4 sm:text-sm ${
                viewMode === "legal"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Legal (Rule 65)
            </button>
        </div>
        <p className="text-xs text-muted-foreground">
          {viewMode === "book"
            ? "One page per medicine · Auto Old Qty → Final Stock"
            : "Inspector format · Rule 65(3)(1) columns (a)–(g) & Sign."}
        </p>
      </div>

      {viewMode === "book" ? (
        <H1MedicineBook
          pharmacyId={currentPharmacy?.id}
          h1Entries={registers.h1Entries}
          drugs={registers.drugs}
          purchases={h1Stock.purchases}
          legacyOpening={h1Stock.items}
          onAddPurchase={h1Stock.addPurchase}
          onRemovePurchase={h1Stock.removePurchase}
        />
      ) : (
        <>
          {/* Optional H1 Batch Stock Helper (does NOT alter legal Rule 65(3)(1) columns) */}
      <Card className="mb-5 overflow-hidden border-teal-200/80 bg-white py-0 shadow-xs print:hidden">
        <button
          type="button"
          onClick={() => setShowStock((v) => !v)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-teal-50/40"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Package className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                H1 Stock Tracker{" "}
                <span className="text-[11px] font-normal text-muted-foreground">(Optional · Auto-deducts sales)</span>
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {stockSummary.length === 0
                  ? "Set opening stock (e.g. 1000) to see remaining stock after each H1 sale."
                  : `${stockSummary.length} batch(es) tracked · auto-updates from H1 entries`}
              </p>
            </div>
          </div>
          {showStock ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
        </button>

        {showStock && (
          <div className="space-y-4 border-t bg-slate-50/50 p-4">
            <form onSubmit={handleSaveStock} className="grid gap-3 sm:grid-cols-[1.5fr_1fr_1fr_1fr_auto] sm:items-end">
              <div>
                <Label htmlFor="h1-stk-drug" className="text-xs">Medicine</Label>
                <Input
                  id="h1-stk-drug"
                  className="mt-1 h-9 bg-background text-sm"
                  placeholder="e.g. Cefixime"
                  value={stockDrug}
                  onChange={(e) => setStockDrug(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="h1-stk-batch" className="text-xs">Batch No.</Label>
                <Input
                  id="h1-stk-batch"
                  className="mt-1 h-9 bg-background font-mono text-sm"
                  placeholder="e.g. B-4821"
                  value={stockBatch}
                  onChange={(e) => setStockBatch(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="h1-stk-qty" className="text-xs">Opening Stock</Label>
                <Input
                  id="h1-stk-qty"
                  type="number"
                  min={0}
                  className="mt-1 h-9 bg-background text-sm"
                  placeholder="1000"
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="h1-stk-unit" className="text-xs">Unit</Label>
                <div className="mt-1">
                  <UnitSelect
                    id="h1-stk-unit"
                    pharmacyId={currentPharmacy?.id}
                    value={stockUnit}
                    onChange={setStockUnit}
                    className="h-9 text-sm"
                  />
                </div>
              </div>
              <Button type="submit" size="sm" className="h-9">
                Save Stock
              </Button>
            </form>

            {stockSummary.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {stockSummary.map((s) => {
                  const low = s.remaining_qty <= 0;
                  return (
                    <div
                      key={s.id}
                      className={`flex items-start justify-between gap-2 rounded-lg border bg-white p-3 ${
                        low ? "border-rose-300 bg-rose-50/40" : "border-slate-200"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {s.drug_name || "Any H1 medicine"}
                          {s.batch_no ? (
                            <span className="ml-1.5 font-mono text-xs font-normal text-muted-foreground">
                              {s.batch_no}
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Opening <strong className="text-foreground">{s.opening_qty}</strong> · Sold{" "}
                          <strong className="text-foreground">{s.sold_qty}</strong>
                        </p>
                        <p className={`mt-0.5 text-sm font-bold ${low ? "text-rose-700" : "text-teal-700"}`}>
                          Stock Left: {s.remaining_qty} {s.unit}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove stock tracker"
                        onClick={() => h1Stock.removeStock(s.id)}
                        className="rounded p-1 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              Saved on this device for quick stock tracking. Legal printed Rule 65(3)(1) register columns stay unchanged.
            </p>
          </div>
        )}
      </Card>

      <Card className="gap-0 overflow-hidden border-slate-400/80 bg-[#FFFDF7] p-0 shadow-md">
        {/* Authentic physical Schedule H1 register book cover/page header */}
        <div className="border-b-[3px] border-double border-slate-700 bg-gradient-to-b from-slate-50 to-[#FAF6EC] px-4 py-3 text-center md:px-6 md:py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-teal-700" />
              Rule 65(3)(h) · Digital H1 Book
            </span>
            <span className="font-mono">{currentMonthLabel}</span>
          </div>
          <h2 className="mt-1.5 text-sm font-extrabold uppercase tracking-[0.12em] text-slate-900 md:text-base">
            Schedule H1 — Separate Register of Sale
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-600 md:text-xs">
            <strong className="text-slate-900">{currentPharmacy?.name ?? "My Pharmacy"}</strong>
            {currentPharmacy?.license_number ? ` · D.L. No.: ${currentPharmacy.license_number}` : ""}
            {" · "}
            <span className="text-rose-800">Retain 3 Years · No Erasures</span>
          </p>
        </div>

        <div className="border-b border-slate-200 bg-white/80 p-3.5 pb-2 md:p-4 md:pb-0">
          {/* Mobile: Search + View toggle (Cards | Notebook) + compact collapsible Date/Drug filters */}
          <div className="mb-2 flex items-center gap-2 md:hidden">
            <div className="min-w-0 flex-1">
              <Label htmlFor="q-mobile" className="sr-only">{t("regSearch")}</Label>
              <Input
                id="q-mobile"
                className="h-9 bg-background text-sm"
                placeholder="Search medicine, patient, bill…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="inline-flex shrink-0 overflow-hidden rounded-md border bg-background p-0.5">
              <button
                type="button"
                aria-label="Card view"
                onClick={() => setMobileView("cards")}
                className={`flex h-8 w-8 items-center justify-center rounded-sm transition-colors ${
                  mobileView === "cards" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Notebook view"
                onClick={() => setMobileView("notebook")}
                className={`flex h-8 w-8 items-center justify-center rounded-sm transition-colors ${
                  mobileView === "notebook" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
              </button>
            </div>
            <Button
              type="button"
              variant={showFilters ? "secondary" : "outline"}
              size="icon"
              className="h-9 w-9 shrink-0"
              aria-label="Toggle filters"
              onClick={() => setShowFilters((v) => !v)}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
          </div>
          {showFilters && (
            <div className="mb-3 space-y-2.5 rounded-lg border bg-muted/20 p-3 md:hidden">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="min-w-0">
                  <Label htmlFor="from-m" className="text-xs">{t("regFrom")}</Label>
                  <Input id="from-m" type="date" className="mt-1 px-2 text-xs" value={from} onChange={(e) => setFrom(e.target.value)} />
                </div>
                <div className="min-w-0">
                  <Label htmlFor="to-m" className="text-xs">{t("regTo")}</Label>
                  <Input id="to-m" type="date" className="mt-1 px-2 text-xs" value={to} onChange={(e) => setTo(e.target.value)} />
                </div>
              </div>
              <div>
                <Label htmlFor="drug-m" className="text-xs">{t("regDrug")}</Label>
                <select id="drug-m" className="mt-1 h-9 w-full rounded-md border bg-background px-2.5 text-sm" value={drug} onChange={(e) => setDrug(e.target.value)}>
                  {drugOptions.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Desktop: Full filter row */}
          <div className="mb-5 hidden flex-wrap items-end gap-3 md:flex">
            <div className="min-w-[140px] flex-1">
              <Label htmlFor="from">{t("regFrom")}</Label>
              <Input id="from" type="date" className="mt-1.5" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="min-w-[140px] flex-1">
              <Label htmlFor="to">{t("regTo")}</Label>
              <Input id="to" type="date" className="mt-1.5" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <div className="min-w-[140px] flex-1">
              <Label htmlFor="drug">{t("regDrug")}</Label>
              <select id="drug" className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm" value={drug} onChange={(e) => setDrug(e.target.value)}>
                {drugOptions.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="min-w-[200px] flex-[1.8]">
              <Label htmlFor="q">{t("regSearch")}</Label>
              <Input id="q" className="mt-1.5" placeholder="Patient, doctor, medicine, bill, batch, serial…" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </div>
        </div>

        {/* Mobile: Ruled Notebook Cards view OR real swipeable Register Book table */}
        {mobileView === "cards" ? (
          <div className="space-y-2.5 p-3.5 md:hidden">
            {filtered.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">{t("regNoResults")}</p>
            )}
            {filtered.map((e) => (
                <div
                  key={e.id}
                  className="overflow-hidden rounded-md border border-slate-300 border-l-[3px] border-l-rose-400/80 bg-[#FFFDF8] text-sm shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-3 py-1.5">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate font-mono text-[11px] font-bold text-slate-900">{e.serial_no}</span>
                      <Badge variant="secondary" className="shrink-0 px-1.5 py-0 text-[10px] text-green-700">{t("regSynced")}</Badge>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-slate-600 tabular-nums">
                      {fmtINDate(e.supply_date)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-slate-200 px-3 py-2">
                    <p className="min-w-0 break-words font-semibold leading-snug text-slate-900">{e.brand_name}</p>
                    <span className="shrink-0 font-mono text-xs font-bold text-teal-800 tabular-nums">
                      ×{e.qty_supplied}
                    </span>
                  </div>
                  <dl className="divide-y divide-slate-200/70 text-xs">
                    <div className="grid grid-cols-[62px_1fr] gap-2 px-3 py-1.5">
                      <dt className="text-slate-500">Patient</dt>
                      <dd className="min-w-0 break-words font-medium text-slate-900">{e.patient_name}</dd>
                    </div>
                    <div className="grid grid-cols-[62px_1fr] gap-2 px-3 py-1.5">
                      <dt className="text-slate-500">Doctor</dt>
                      <dd className="min-w-0 break-words text-slate-800">
                        {e.prescriber_name}
                        {e.prescriber_reg_no ? <span className="text-slate-500"> ({e.prescriber_reg_no})</span> : null}
                      </dd>
                    </div>
                    <div className="grid grid-cols-[62px_1fr] gap-2 px-3 py-1.5">
                      <dt className="text-slate-500">Batch</dt>
                      <dd className="min-w-0 break-words font-mono text-[11px] text-slate-800">
                        {e.batch_no} · Exp {fmtExpiry(e.expiry_month)}
                      </dd>
                    </div>
                    {e.bill_no && (
                      <div className="grid grid-cols-[62px_1fr] gap-2 px-3 py-1.5">
                        <dt className="text-slate-500">Bill</dt>
                        <dd className="font-mono text-[11px] text-slate-800">{e.bill_no}</dd>
                      </div>
                    )}
                  </dl>
                </div>
            ))}
          </div>
        ) : (
          <div className="p-3 md:hidden">
            <p className="mb-2 text-[11px] text-slate-500">Swipe left/right to read all register columns →</p>
            <div className="overflow-x-auto rounded-md border border-slate-300 bg-[#FFFDF8]">
              <table className="w-full min-w-[760px] border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-800">
                    <th className="sticky left-0 z-10 border-b-2 border-r border-slate-400 border-l-[4px] border-double border-l-rose-400 bg-[#F3EFE4] px-2 py-2 text-left font-bold">(a) S. No.</th>
                    <th className="border-b-2 border-r border-slate-300 px-2 py-2 text-left font-bold">(b) Date</th>
                    <th className="border-b-2 border-r border-slate-300 px-2 py-2 text-left font-bold">(c) Doctor</th>
                    <th className="border-b-2 border-r border-slate-300 px-2 py-2 text-left font-bold">(d) Patient</th>
                    <th className="border-b-2 border-r border-slate-300 px-2 py-2 text-left font-bold">(e) Medicine · Qty</th>
                    <th className="border-b-2 border-r border-slate-300 px-2 py-2 text-left font-bold">(f) Mfr · Batch · Exp</th>
                    <th className="border-b-2 border-slate-300 px-2 py-2 text-center font-bold">Bill</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">{t("regNoResults")}</td>
                    </tr>
                  )}
                  {filtered.map((e, idx) => {
                    const rowBg = idx % 2 === 1 ? "bg-[#F8F6EF]" : "bg-[#FFFDF7]";
                    return (
                      <tr key={e.id} className={rowBg}>
                        <td className={`sticky left-0 z-10 border-b border-r border-slate-300 border-l-[4px] border-double border-l-rose-400 px-2 py-2 font-mono font-bold text-[#1B3A6B] whitespace-nowrap ${rowBg}`}>
                          {e.serial_no.replace(/^H1-\d{4}-/, "")}
                        </td>
                        <td className="border-b border-r border-slate-300 px-2 py-2 whitespace-nowrap font-mono text-slate-800">{fmtINDate(e.supply_date)}</td>
                        <td className="border-b border-r border-slate-300 px-2 py-2 align-top text-slate-800">
                          <span className="font-medium">{e.prescriber_name}</span>
                          {e.prescriber_reg_no && <span className="block font-mono text-[10px] text-slate-500">{e.prescriber_reg_no}</span>}
                        </td>
                        <td className="border-b border-r border-slate-300 px-2 py-2 align-top text-slate-800">
                          <span className="font-medium">{e.patient_name}</span>
                          <span className="block text-[10px] text-slate-500">{e.patient_address}</span>
                        </td>
                        <td className="border-b border-r border-slate-300 px-2 py-2 align-top text-slate-900">
                          <span className="font-medium">{e.brand_name}</span>
                          <span className="block text-[10px] text-slate-500">Qty {e.qty_supplied} · {e.unit}</span>
                        </td>
                        <td className="border-b border-r border-slate-300 px-2 py-2 align-top text-slate-800">
                          {e.manufacturer}
                          <span className="block font-mono text-[10px] text-slate-500">{e.batch_no} · Exp {fmtExpiry(e.expiry_month)}</span>
                        </td>
                        <td className="border-b border-slate-300 px-2 py-2 text-center align-top">
                          <span className="block font-mono text-[10px] text-slate-600">{e.bill_no ?? "—"}</span>
                        </td>
                      </tr>
                    );
                  })}
                  {/* Next blank ruled line waiting for sale entry */}
                  <tr className="cursor-pointer bg-teal-50/35 hover:bg-teal-50/75" onClick={() => router.push("/entry")}>
                    <td className="sticky left-0 z-10 border-b border-r border-slate-300 border-l-[4px] border-double border-l-rose-400 bg-teal-50/35 px-2 py-2.5 font-mono text-[10px] font-semibold text-slate-500 whitespace-nowrap">
                      {nextSerialNo.replace(/^H1-\d{4}-/, "")}
                    </td>
                    <td colSpan={6} className="border-b border-slate-300 px-2 py-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-teal-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                        + Add next entry ({nextSerialNo})
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="hidden overflow-x-auto md:block">
          <Table className="w-full table-fixed border-collapse text-xs">
            <TableHeader>
              <TableRow className="border-b-2 border-slate-400 bg-[#F3EFE4] hover:bg-[#F3EFE4]">
                <TableHead className="w-[126px] whitespace-normal border-r border-l-[4px] border-double border-r-slate-300 border-l-rose-400 px-3 font-bold text-slate-800">(a) S. No.</TableHead>
                <TableHead className="w-[100px] whitespace-normal border-r border-slate-300 px-2 font-bold text-slate-800">(b) Date · Time</TableHead>
                <TableHead className="whitespace-normal border-r border-slate-300 px-2 font-bold text-slate-800">(c) Prescriber / Doctor</TableHead>
                <TableHead className="whitespace-normal border-r border-slate-300 px-2 font-bold text-slate-800">(d) Patient</TableHead>
                <TableHead className="whitespace-normal border-r border-slate-300 px-2 font-bold text-slate-800">(e) Medicine · Qty</TableHead>
                <TableHead className="w-[156px] whitespace-normal border-r border-slate-300 px-2 font-bold text-slate-800">(f) Mfr · Batch · Exp</TableHead>
                <TableHead className="w-[54px] whitespace-normal px-2 text-center font-bold text-slate-800">(g) Sign.</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="border-l-[4px] border-double border-l-rose-400 py-10 text-center text-sm text-muted-foreground">
                    {t("regNoResults")}
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((e, idx) => (
                  <TableRow
                    key={e.id}
                    className={`border-b border-slate-300/90 transition-colors hover:bg-teal-50/40 ${
                      idx % 2 === 1 ? "bg-[#F8F6EF]" : "bg-[#FFFDF7]"
                    }`}
                  >
                    <TableCell className="whitespace-normal border-r border-l-[4px] border-double border-r-slate-300/90 border-l-rose-400 px-3 align-top">
                      <span className="block font-mono text-[10px] text-slate-500">
                        {e.serial_no.replace(/-\d+$/, "")}-
                      </span>
                      <span className="block font-mono text-sm font-extrabold leading-tight text-[#1B3A6B]">
                        {e.serial_no.replace(/^H1-\d{4}-/, "")}
                      </span>
                      <span className="mt-0.5 block text-[10px] font-medium text-emerald-700">
                        ● {t("regSynced")}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-normal border-r border-slate-300/90 px-2 align-top">
                      <span className="block whitespace-nowrap font-mono text-[11px] font-medium text-slate-900">
                        {fmtINDate(e.supply_date)}
                      </span>
                      <span className="block font-mono text-[10px] text-slate-500">{formatEntryTime(e.created_at)}</span>
                    </TableCell>
                    <TableCell className="whitespace-normal break-words border-r border-slate-300/90 px-2 align-top">
                      <span className="block font-medium text-[#1B3A6B]">{e.prescriber_name}</span>
                      {e.prescriber_reg_no && (
                        <span className="block font-mono text-[10px] text-slate-600">Reg: {e.prescriber_reg_no}</span>
                      )}
                      <span className="block text-[11px] text-slate-600">{e.prescriber_address}</span>
                    </TableCell>
                    <TableCell className="whitespace-normal break-words border-r border-slate-300/90 px-2 align-top">
                      <span className="block font-medium text-[#1B3A6B]">{e.patient_name}</span>
                      <span className="block text-[11px] text-slate-600">{e.patient_address}</span>
                    </TableCell>
                    <TableCell className="whitespace-normal break-words border-r border-slate-300/90 px-2 align-top">
                      <span className="block font-semibold text-slate-900">{e.brand_name}</span>
                      <span className="block text-[11px] text-slate-700">
                        Qty <strong>{e.qty_supplied}</strong> · {e.unit}
                      </span>
                      {e.bill_no && (
                        <span className="mt-0.5 block font-mono text-[10px] text-slate-500">Bill: {e.bill_no}</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-normal break-words border-r border-slate-300/90 px-2 align-top">
                      <span className="block font-medium text-slate-900">{e.manufacturer}</span>
                      <span className="block font-mono text-[10px] text-slate-600">
                        B: {e.batch_no}
                      </span>
                      <span className="block font-mono text-[10px] text-slate-600">
                        Exp: {fmtExpiry(e.expiry_month)}
                      </span>
                    </TableCell>
                    <TableCell className="px-2 text-center align-top">
                      <span
                        title="Signed on printed register (Rule 65(3)(1)(g))"
                        className="mx-auto inline-flex h-7 w-7 items-center justify-center rounded-md border border-dashed border-slate-300 bg-white/70 text-slate-500"
                      >
                        <PenLine className="h-3.5 w-3.5" />
                      </span>
                    </TableCell>
                  </TableRow>
              ))}
              {/* Blank ruled lines mimicking a real open Schedule H1 register book */}
              {Array.from({ length: blankRows }).map((_, i) => (
                <TableRow
                  key={`blank-${i}`}
                  onClick={i === 0 ? () => router.push("/entry") : undefined}
                  className={`h-11 border-b border-slate-300/80 ${
                    i === 0 ? "cursor-pointer bg-teal-50/35 hover:bg-teal-50/75" : "bg-[#FFFDF7]/60"
                  }`}
                >
                  <TableCell className="border-r border-l-[4px] border-double border-r-slate-300/80 border-l-rose-400 px-3 font-mono text-[11px] text-slate-500">
                    {i === 0 ? nextSerialNo.replace(/^H1-\d{4}-/, "") : "—"}
                  </TableCell>
                  <TableCell className="border-r border-slate-300/80 px-2" />
                  <TableCell colSpan={4} className="border-r border-slate-300/80 px-2">
                    {i === 0 ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300 bg-white px-2.5 py-1 text-xs font-semibold text-teal-800 shadow-xs">
                        <PlusCircle className="h-3.5 w-3.5" />
                        Add next entry ({nextSerialNo})
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="px-2" />
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-slate-400/80 bg-[#F3EFE4] px-4 py-2.5 text-[11px] font-medium text-slate-700">
          <span>
            {t("regShowing")} <strong>{filtered.length}</strong> {t("regOf")} {registers.h1Entries.length} {t("regEntries")}
          </span>
          <span className="text-slate-600">
            Rule 65(3)(h): Maintain at time of supply · Preserve 3 yrs from last entry
          </span>
        </div>
      </Card>
        </>
      )}
    </main>
  );
}
