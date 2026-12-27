"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, FileText, PackagePlus, PlusCircle, RotateCcw, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { localIsoDate } from "@/lib/local-date";
import { useLanguage } from "@/lib/i18n";
import {
  buildMedicineBooks,
  type H1PurchaseItem,
  type H1StockItem,
  type MedicineBook,
} from "@/hooks/useH1Stock";
import type { DrugMasterTable, H1EntriesTable } from "@/types/database-types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import UnitSelect from "@/components/deeph1x/unit-select";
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
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso || "—";
}

function shortUnit(unit: string): string {
  const u = (unit ?? "").trim().toLowerCase();
  if (!u) return "";
  if (u.startsWith("tabs")) return "tabs";
  if (u.startsWith("cream")) return "tube";
  if (u.startsWith("strip")) return "str";
  if (u.startsWith("bottle")) return "btl";
  if (u.startsWith("inject")) return "inj";
  return u;
}

interface Props {
  pharmacyId?: string | null;
  canWrite?: boolean;
  h1Entries: H1EntriesTable[];
  drugs?: DrugMasterTable[];
  purchases: H1PurchaseItem[];
  deletedPurchases?: H1PurchaseItem[];
  legacyOpening: H1StockItem[];
  onAddPurchase: (input: {
    drug_name: string;
    batch_no?: string;
    txn_date: string;
    qty_added: number;
    unit: string;
    bill_no?: string;
    note?: string;
  }) => void;
  onRemovePurchase: (id: string) => H1PurchaseItem | undefined;
  onRestorePurchase?: (id: string) => H1PurchaseItem | undefined;
  onActiveBookChange?: (book: MedicineBook | undefined) => void;
}

export default function H1MedicineBook({
  pharmacyId,
  canWrite = true,
  h1Entries,
  drugs = [],
  purchases,
  deletedPurchases = [],
  legacyOpening,
  onAddPurchase,
  onRemovePurchase,
  onRestorePurchase,
  onActiveBookChange,
}: Props) {
  const { t } = useLanguage();
  const router = useRouter();
  const books = useMemo(
    () => buildMedicineBooks(h1Entries, purchases, legacyOpening),
    [h1Entries, purchases, legacyOpening]
  );

  const drugListOptions = useMemo(() => {
    const names = new Set<string>();
    for (const b of books) names.add(b.drug_name);
    for (const d of drugs) {
      if (d.schedule === "H1" && d.name.trim()) names.add(d.name.trim());
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [books, drugs]);

  const [selectedKey, setSelectedKey] = useState<string>("");
  const [showPurchaseForm, setShowPurchaseForm] = useState(false);
  const [showNewMed, setShowNewMed] = useState(false);
  const [showTrash, setShowTrash] = useState(false);

  const handleDeleteWithUndo = (purchaseId: string) => {
    const removed = onRemovePurchase(purchaseId);
    if (!removed) return;
    toast(
      (tObj) => (
        <div className="flex items-center gap-3 text-sm">
          <span>
            Removed <strong>+{removed.qty_added} {removed.unit}</strong>
          </span>
          {onRestorePurchase && (
            <button
              type="button"
              className="rounded-md bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-700"
              onClick={() => {
                onRestorePurchase(removed.id);
                toast.dismiss(tObj.id);
                toast.success(`Restored +${removed.qty_added} ${removed.unit}`);
              }}
            >
              {t("sbUndo")}
            </button>
          )}
        </div>
      ),
      { duration: 6000 }
    );
  };

  const [pDrug, setPDrug] = useState("");
  const [pBatch, setPBatch] = useState("");
  const [pQty, setPQty] = useState("");
  const [pUnit, setPUnit] = useState("Strips");
  const [pDate, setPDate] = useState(() => localIsoDate());
  const [pBill, setPBill] = useState("");
  const [pNote, setPNote] = useState("");

  const batchListOptions = useMemo(() => {
    const target = pDrug.trim().toLowerCase();
    const batches = new Set<string>();
    for (const e of h1Entries) {
      const b = (e.batch_no ?? "").trim();
      if (!b) continue;
      if (!target || e.brand_name.trim().toLowerCase().includes(target)) batches.add(b);
    }
    for (const p of purchases) {
      const b = (p.batch_no ?? "").trim();
      if (!b) continue;
      if (!target || p.drug_name.trim().toLowerCase().includes(target)) batches.add(b);
    }
    return Array.from(batches).slice(0, 15);
  }, [h1Entries, purchases, pDrug]);

  const activeBook: MedicineBook | undefined = useMemo(() => {
    if (books.length === 0) return undefined;
    return books.find((b) => b.drug_key === selectedKey) ?? books[0];
  }, [books, selectedKey]);

  useEffect(() => {
    onActiveBookChange?.(activeBook);
  }, [activeBook, onActiveBookChange]);

  const monthLabel = new Date().toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });

  const openAddPurchase = (book?: MedicineBook, isNew = false) => {
    setShowNewMed(isNew);
    setPDrug(isNew ? "" : book?.drug_name ?? "");
    setPBatch(isNew ? "" : book?.last_batch ?? "");
    setPUnit(book?.unit || "Strips");
    setPQty("");
    setPDate(localIsoDate());
    setPBill("");
    setPNote("");
    setShowPurchaseForm(true);
  };

  const handleSavePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const drug = pDrug.trim();
    const qty = Number(pQty);
    if (!drug) {
      toast.error("Please enter a medicine name.");
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      toast.error("Please enter a purchase quantity greater than 0.");
      return;
    }
    onAddPurchase({
      drug_name: drug,
      batch_no: pBatch.trim(),
      txn_date: pDate || localIsoDate(),
      qty_added: qty,
      unit: pUnit,
      bill_no: pBill.trim(),
      note: pNote.trim(),
    });
    toast.success(`Added +${qty} ${pUnit} to ${drug}`);
    setSelectedKey(drug.toLowerCase());
    setShowPurchaseForm(false);
    setShowNewMed(false);
  };

  const goAddSale = (book?: MedicineBook) => {
    if (!book) {
      router.push("/entry");
      return;
    }
    const qs = new URLSearchParams();
    qs.set("drug", book.drug_name);
    if (book.last_batch) qs.set("batch", book.last_batch);
    if (book.last_manufacturer) qs.set("mfr", book.last_manufacturer);
    if (book.unit) qs.set("unit", book.unit);
    router.push(`/entry?${qs.toString()}`);
  };

  return (
    <div className="space-y-4">
      {/* Medicine Page Tabs — one dedicated page per medicine */}
      <div className="flex flex-wrap items-center gap-2">
        {books.map((book) => {
          const active = activeBook?.drug_key === book.drug_key;
          const low = book.has_stock_record && book.final_stock <= 10;
          const out = book.has_stock_record && book.final_stock <= 0;
          return (
            <button
              key={book.drug_key}
              type="button"
              onClick={() => {
                setSelectedKey(book.drug_key);
                setShowPurchaseForm(false);
              }}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-all ${
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-slate-300 bg-white text-slate-700 hover:border-teal-400 hover:bg-teal-50/40"
              }`}
            >
              <span>{book.drug_name}</span>
              {book.has_stock_record && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                    active
                      ? "bg-white/20 text-white"
                      : out
                        ? "bg-rose-100 text-rose-700"
                        : low
                          ? "bg-amber-100 text-amber-800"
                          : "bg-teal-50 text-teal-700"
                  }`}
                >
                  {book.final_stock}
                </span>
              )}
            </button>
          );
        })}

        {canWrite && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 rounded-full border-dashed border-teal-500 text-teal-700 hover:bg-teal-50"
            onClick={() => openAddPurchase(undefined, true)}
          >
            <PackagePlus className="mr-1.5 h-3.5 w-3.5" /> {t("sbNewMedicine")}
          </Button>
        )}
      </div>

      {/* Inline Purchase / Opening Stock Form */}
      {canWrite && showPurchaseForm && (
        <Card className="border-teal-300 bg-teal-50/40 p-4 shadow-xs">
          <form onSubmit={handleSavePurchase} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">
                {showNewMed
                  ? t("sbFormNewTitle")
                  : `${t("sbFormAddTitle")} ${pDrug || activeBook?.drug_name}`}
              </p>
              <button
                type="button"
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
                onClick={() => setShowPurchaseForm(false)}
              >
                {t("sbCancel")}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label htmlFor="mb-drug" className="text-xs">Medicine Name *</Label>
                <Input
                  id="mb-drug"
                  list="mb-drug-list"
                  className="mt-1 h-9 bg-white text-sm"
                  placeholder="Choose or type medicine"
                  value={pDrug}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPDrug(val);
                    const matched = books.find((b) => b.drug_key === val.trim().toLowerCase());
                    if (matched) {
                      if (!pBatch.trim() && matched.last_batch) setPBatch(matched.last_batch);
                      if (matched.unit) setPUnit(matched.unit);
                    }
                  }}
                  required
                />
                <datalist id="mb-drug-list">
                  {drugListOptions.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </div>
              <div>
                <Label htmlFor="mb-batch" className="text-xs">Batch No. (Optional)</Label>
                <Input
                  id="mb-batch"
                  list="mb-batch-list"
                  className="mt-1 h-9 bg-white font-mono text-sm"
                  placeholder="e.g. T250546U"
                  value={pBatch}
                  onChange={(e) => setPBatch(e.target.value)}
                />
                <datalist id="mb-batch-list">
                  {batchListOptions.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </div>
              <div>
                <Label htmlFor="mb-qty" className="text-xs">Purchase Qty *</Label>
                <Input
                  id="mb-qty"
                  type="number"
                  min={1}
                  className="mt-1 h-9 bg-white font-semibold text-sm"
                  placeholder="100"
                  value={pQty}
                  onChange={(e) => setPQty(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="mb-unit" className="text-xs">Unit</Label>
                <div className="mt-1">
                  <UnitSelect
                    id="mb-unit"
                    pharmacyId={pharmacyId}
                    value={pUnit}
                    onChange={setPUnit}
                    className="h-9 bg-white text-sm"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="mb-date" className="text-xs">Date</Label>
                <Input
                  id="mb-date"
                  type="date"
                  className="mt-1 h-9 bg-white text-sm"
                  value={pDate}
                  onChange={(e) => setPDate(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="mb-bill" className="text-xs">Bill / Other (Optional)</Label>
                <Input
                  id="mb-bill"
                  className="mt-1 h-9 bg-white text-sm"
                  placeholder="e.g. Inv-104"
                  value={pBill}
                  onChange={(e) => setPBill(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2 flex items-end gap-2">
                <div className="flex-1">
                  <Label htmlFor="mb-note" className="text-xs">Note (Optional)</Label>
                  <Input
                    id="mb-note"
                    className="mt-1 h-9 bg-white text-sm"
                    placeholder="e.g. Opening stock / Restock"
                    value={pNote}
                    onChange={(e) => setPNote(e.target.value)}
                  />
                </div>
                <Button type="submit" size="sm" className="h-9 shrink-0">
                  {t("sbSaveStock")}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      {/* Empty State */}
      {!activeBook && (
        <Card className="border-slate-300 bg-[#FFFDF7] p-10 text-center">
          <BookOpen className="mx-auto mb-3 h-10 w-10 text-teal-700/70" />
          <h3 className="text-base font-bold text-slate-900">{t("sbEmptyTitle")}</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {t("sbEmptyDesc")}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Button onClick={() => openAddPurchase(undefined, true)}>
              <PackagePlus className="mr-2 h-4 w-4" /> {t("sbStartPage")}
            </Button>
            <Button variant="outline" onClick={() => router.push("/entry")}>
              <PlusCircle className="mr-2 h-4 w-4" /> {t("sbAddSale")}
            </Button>
          </div>
        </Card>
      )}

      {/* Authentic Handwritten-Style Single Medicine Notebook Page */}
      {activeBook && (
        <Card className="gap-0 overflow-hidden border-slate-300 bg-[#FFFDF7] p-0 shadow-sm">
          {/* Clean, calm medicine header — 1 summary line + 1 Add Stock button */}
          <div className="border-b-2 border-slate-300 bg-[#FAF6EC] px-4 py-3.5 md:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                    {activeBook.drug_name}
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      router.push(`/print?type=book&drug=${encodeURIComponent(activeBook.drug_key)}`)
                    }
                    title={`${activeBook.drug_name} PDF`}
                    className="inline-flex items-center gap-1 rounded-md border border-teal-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-teal-800 hover:bg-teal-50"
                  >
                    <FileText className="h-3 w-3" /> PDF
                  </button>
                  <span className="font-mono text-[11px] text-slate-500">{monthLabel}</span>
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                  <span>
                    {t("sbIn")}: <strong className="font-mono text-slate-900">{activeBook.total_added}</strong>
                  </span>
                  <span>
                    {t("sbSold")}: <strong className="font-mono text-slate-900">{activeBook.total_sold}</strong>
                  </span>
                  <span>
                    {t("sbLeft")}:{" "}
                    <strong
                      className={`font-mono ${
                        !activeBook.has_stock_record
                          ? "text-slate-400"
                          : activeBook.final_stock <= 0
                            ? "text-rose-700"
                            : activeBook.final_stock <= 10
                              ? "text-amber-700"
                              : "text-teal-700"
                      }`}
                    >
                      {activeBook.has_stock_record ? `${activeBook.final_stock} ${activeBook.unit}` : "—"}
                    </strong>
                  </span>
                </p>
              </div>

              {canWrite && (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="bg-white"
                    onClick={() => openAddPurchase(activeBook, false)}
                  >
                    <PackagePlus className="mr-1.5 h-3.5 w-3.5" /> {t("sbAddStock")}
                  </Button>
                  <Button type="button" size="sm" onClick={() => goAddSale(activeBook)}>
                    <PlusCircle className="mr-1.5 h-3.5 w-3.5" /> {t("sbAddSale")}
                  </Button>
                </div>
              )}
            </div>

            {!activeBook.has_stock_record && (
              <p className="mt-2.5 text-xs text-amber-800">
                {t("sbOpeningHint")}{" "}
                {canWrite && (
                  <button
                    type="button"
                    className="font-semibold underline underline-offset-2 hover:text-amber-950"
                    onClick={() => openAddPurchase(activeBook, false)}
                  >
                    {t("sbAddNow")}
                  </button>
                )}
              </p>
            )}
          </div>

          {/* Mobile Ruled Slip Cards */}
          <div className="divide-y divide-sky-200/80 md:hidden">
            {activeBook.rows.map((row) => (
              <div
                key={row.key}
                className={`border-l-4 px-3.5 py-3 ${
                  row.kind === "purchase"
                    ? "border-l-emerald-600 bg-emerald-50/40"
                    : "border-l-rose-400/70 bg-[#FFFDF7]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500">
                      #{row.s_no} · {fmtINDate(row.date)}
                      {row.batch_no !== "—" ? ` · ${row.batch_no}` : ""}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-bold text-[#1B3A6B]">
                      {row.patient_name}
                    </p>
                    {row.doctor_name !== "—" && (
                      <p className="truncate text-xs text-slate-600">{row.doctor_name}</p>
                    )}
                  </div>
                  {canWrite && row.purchase_id && (
                    <button
                      type="button"
                      aria-label="Delete purchase entry"
                      onClick={() => handleDeleteWithUndo(row.purchase_id!)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-xs">
                  <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-700">
                    Old: <strong>{activeBook.has_stock_record ? row.old_qty : "—"}</strong>
                  </span>
                  {row.kind === "purchase" ? (
                    <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                      +{row.added_qty} {shortUnit(row.unit)}
                    </span>
                  ) : (
                    <span className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-900">
                      Sold: {row.sold_qty} {shortUnit(row.unit)}
                    </span>
                  )}
                  <span
                    className={`rounded px-2 py-0.5 font-bold ${
                      !activeBook.has_stock_record
                        ? "bg-slate-100 text-slate-600"
                        : row.final_qty <= 0
                          ? "bg-rose-100 text-rose-800"
                          : "bg-teal-100 text-teal-900"
                    }`}
                  >
                    New: {activeBook.has_stock_record ? row.final_qty : "—"}
                  </span>
                  {row.bill_or_other !== "—" && (
                    <span className="text-[11px] text-slate-500">· {row.bill_or_other}</span>
                  )}
                </div>
              </div>
            ))}

            {canWrite && (
              <button
                type="button"
                onClick={() => goAddSale(activeBook)}
                className="flex w-full items-center justify-center gap-2 bg-teal-50/40 px-4 py-3 text-sm font-semibold text-teal-800 hover:bg-teal-50"
              >
                <PlusCircle className="h-4 w-4" /> Add Sale
              </button>
            )}
          </div>

          {/* Desktop Authentic Ruled Notebook Table — Exact columns from physical register photo */}
          <div className="hidden overflow-x-auto md:block">
            <Table className="w-full table-fixed border-collapse text-xs">
              <TableHeader>
                <TableRow className="border-b-2 border-slate-700 bg-[#FAF6EC] hover:bg-[#FAF6EC]">
                  <TableHead className="w-[6%] border-r border-double border-r-rose-500/70 px-2 py-2.5 text-center font-bold text-slate-900">
                    {t("sbColSNo")}
                  </TableHead>
                  <TableHead className="w-[21%] border-r border-slate-300 px-2.5 py-2.5 font-bold text-slate-900">
                    {t("sbColPatientPurchase")}
                  </TableHead>
                  <TableHead className="w-[12%] border-r border-slate-300 px-2 py-2.5 font-bold text-slate-900">
                    {t("sbColBatch")}
                  </TableHead>
                  <TableHead className="w-[18%] border-r border-slate-300 px-2.5 py-2.5 font-bold text-slate-900">
                    {t("sbColDoctor")}
                  </TableHead>
                  <TableHead className="w-[10%] border-r border-slate-300 px-2 py-2.5 text-right font-bold text-slate-900">
                    {t("sbSold")}
                  </TableHead>
                  <TableHead className="w-[12%] border-r border-slate-300 px-2 py-2.5 text-right font-bold text-slate-900">
                    {t("sbColOldQty")}
                  </TableHead>
                  <TableHead className="w-[11%] border-r border-slate-300 px-2 py-2.5 text-right font-bold text-slate-900">
                    {t("sbColNewQty")}
                  </TableHead>
                  <TableHead className="w-[10%] px-2 py-2.5 font-bold text-slate-900">
                    {t("sbColBill")}
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {activeBook.rows.map((row) => (
                  <TableRow
                    key={row.key}
                    className={`border-b border-sky-200/80 ${
                      row.kind === "purchase"
                        ? "bg-emerald-50/45 hover:bg-emerald-50/70"
                        : "hover:bg-sky-50/35"
                    }`}
                  >
                    <TableCell className="border-r border-double border-r-rose-500/70 px-2 py-2.5 text-center font-mono font-semibold text-slate-700">
                      {row.s_no}
                    </TableCell>
                    <TableCell className="border-r border-slate-300/80 px-2.5 py-2.5 font-medium text-[#1B3A6B]">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate">{row.patient_name}</span>
                        {canWrite && row.purchase_id && (
                          <button
                            type="button"
                            aria-label="Delete purchase entry"
                            onClick={() => handleDeleteWithUndo(row.purchase_id!)}
                            className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      {row.date && (
                        <span className="block font-mono text-[10px] text-slate-500">
                          {fmtINDate(row.date)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="border-r border-slate-300/80 px-2 py-2.5 font-mono text-slate-800">
                      {row.batch_no}
                    </TableCell>
                    <TableCell className="border-r border-slate-300/80 px-2.5 py-2.5 text-[#1B3A6B]">
                      <span className="block truncate">{row.doctor_name}</span>
                    </TableCell>
                    <TableCell className="border-r border-slate-300/80 px-2 py-2.5 text-right font-mono font-semibold text-slate-900">
                      {row.kind === "sale" ? (
                        <>
                          {row.sold_qty}
                          <span className="ml-1 text-[10px] font-normal text-slate-500">{shortUnit(row.unit)}</span>
                        </>
                      ) : "—"}
                    </TableCell>
                    <TableCell className="border-r border-slate-300/80 px-2 py-2.5 text-right font-mono">
                      {row.kind === "purchase" ? (
                        <span className="font-bold text-emerald-700">
                          +{row.added_qty}
                          <span className="ml-1 text-[10px] font-normal text-slate-500">
                            {shortUnit(row.unit)} (was {row.old_qty})
                          </span>
                        </span>
                      ) : activeBook.has_stock_record ? (
                        <span className="text-slate-700">
                          {row.old_qty}
                          <span className="ml-1 text-[10px] font-normal text-slate-400">{shortUnit(row.unit)}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </TableCell>
                    <TableCell
                      className={`border-r border-slate-300/80 px-2 py-2.5 text-right font-mono font-bold ${
                        !activeBook.has_stock_record
                          ? "text-slate-400"
                          : row.final_qty <= 0
                            ? "text-rose-700"
                            : row.final_qty <= 10
                              ? "text-amber-700"
                              : "text-teal-800"
                      }`}
                    >
                      {activeBook.has_stock_record ? (
                        <>
                          {row.final_qty}
                          <span className="ml-1 text-[10px] font-normal text-slate-500">{shortUnit(row.unit)}</span>
                        </>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="px-2 py-2.5 font-mono text-slate-600">
                      <span className="block truncate">{row.bill_or_other}</span>
                    </TableCell>
                  </TableRow>
                ))}

                {/* Clickable blank notebook line right below last entry */}
                {canWrite && (
                  <TableRow
                    className="cursor-pointer border-b border-sky-200/80 bg-teal-50/25 hover:bg-teal-50/70"
                    onClick={() => goAddSale(activeBook)}
                  >
                    <TableCell className="border-r border-double border-r-rose-500/70 px-2 py-2.5 text-center font-mono text-slate-400">
                      {activeBook.rows.length + 1}
                    </TableCell>
                    <TableCell colSpan={7} className="px-2.5 py-2.5 text-xs font-semibold text-teal-800">
                      + Add next sale to {activeBook.drug_name} (auto-updates Final Stock)
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* Recently Deleted Stock Entries — 1-click Undo / Restore */}
      {canWrite && deletedPurchases.length > 0 && onRestorePurchase && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-slate-700">
              {t("sbDeletedTitle")} ({deletedPurchases.length})
            </span>
            <button
              type="button"
              className="font-semibold text-teal-700 hover:underline"
              onClick={() => setShowTrash((v) => !v)}
            >
              {showTrash ? t("sbHide") : t("sbRestore")}
            </button>
          </div>
          {showTrash && (
            <ul className="mt-2 divide-y divide-slate-200">
              {deletedPurchases.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-900">{item.drug_name}</span>
                    <span className="ml-2 font-mono text-slate-600">
                      +{item.qty_added} {item.unit}
                    </span>
                    <span className="ml-2 font-mono text-[11px] text-slate-500">
                      {fmtINDate(item.txn_date)}
                      {item.batch_no ? ` · ${item.batch_no}` : ""}
                    </span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 bg-white text-xs"
                    onClick={() => {
                      onRestorePurchase(item.id);
                      toast.success(`Restored +${item.qty_added} ${item.unit} to ${item.drug_name}`);
                    }}
                  >
                    <RotateCcw className="mr-1 h-3 w-3" /> {t("sbRestore")}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
