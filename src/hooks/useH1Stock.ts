"use client";

import { useCallback, useEffect, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import toast from "react-hot-toast";
import type { H1EntriesTable } from "@/types/database-types";
import { getSupabaseBrowserClient, isDirectSupabaseMode } from "@/lib/supabase/browser-client";
import { csvCell } from "@/lib/csv";

export interface H1StockItem {
  id: string;
  drug_name: string;
  batch_no: string;
  opening_qty: number;
  unit: string;
  updated_at: string;
}

export interface H1PurchaseItem {
  id: string;
  drug_name: string;
  batch_no: string;
  txn_date: string;
  qty_added: number;
  unit: string;
  bill_no: string;
  note: string;
  created_at: string;
}

export interface H1StockSummary extends H1StockItem {
  sold_qty: number;
  remaining_qty: number;
}

export interface MedicineBookRow {
  key: string;
  kind: "purchase" | "sale";
  s_no: number;
  date: string;
  sortKey: string;
  drug_name: string;
  patient_name: string;
  batch_no: string;
  doctor_name: string;
  sold_qty: number;
  added_qty: number;
  old_qty: number;
  final_qty: number;
  unit: string;
  bill_or_other: string;
  purchase_id?: string;
}

export interface MedicineBook {
  drug_key: string;
  drug_name: string;
  unit: string;
  last_batch: string;
  last_manufacturer: string;
  total_added: number;
  total_sold: number;
  final_stock: number;
  has_stock_record: boolean;
  rows: MedicineBookRow[];
}

function stockKey(pharmacyId: string) {
  return `deeph1x-h1-stock-${pharmacyId}`;
}

function purchaseKey(pharmacyId: string) {
  return `deeph1x-h1-purchases-${pharmacyId}`;
}

function deletedPurchaseKey(pharmacyId: string) {
  return `deeph1x-h1-purchases-trash-${pharmacyId}`;
}

export function normDrug(s?: string | null) {
  return (s ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function matchH1Stock(
  items: H1StockItem[],
  drugName: string,
  batchNo: string
): H1StockItem | undefined {
  const b = normDrug(batchNo);
  const d = normDrug(drugName);
  if (!b && !d) return undefined;
  return items.find((item) => {
    const ib = normDrug(item.batch_no);
    const id = normDrug(item.drug_name);
    if (b && ib && ib === b && (!d || !id || id === d || id.includes(d) || d.includes(id))) {
      return true;
    }
    return Boolean(d && !b && !ib && id === d);
  });
}

export function computeH1Stock(
  items: H1StockItem[],
  h1Entries: H1EntriesTable[]
): H1StockSummary[] {
  return items.map((item) => {
    const ib = normDrug(item.batch_no);
    const id = normDrug(item.drug_name);
    const sold_qty = h1Entries.reduce((sum, entry) => {
      const eb = normDrug(entry.batch_no);
      const ed = normDrug(entry.brand_name);
      const em = normDrug(entry.molecule);
      const batchMatch = ib ? eb === ib : true;
      const drugMatch = id
        ? ed === id || em === id || ed.includes(id) || id.includes(ed) || (em && (em.includes(id) || id.includes(em)))
        : true;
      return batchMatch && drugMatch ? sum + (Number(entry.qty_supplied) || 0) : sum;
    }, 0);
    return {
      ...item,
      sold_qty,
      remaining_qty: item.opening_qty - sold_qty,
    };
  });
}

/**
 * Groups all H1 sales and purchases/opening stock into one notebook page per medicine.
 * Running math per medicine page (matches physical Indian pharmacy register):
 *   purchase (+100): old = 0, final = 100
 *   sale (10):       old = 100, final = 90
 *   sale (10):       old = 90, final = 80
 *   restock (+50):   old = 80, final = 130
 */
export function buildMedicineBooks(
  h1Entries: H1EntriesTable[],
  purchases: H1PurchaseItem[],
  legacyOpening: H1StockItem[]
): MedicineBook[] {
  // Normalize purchases including any legacy opening stock items so nothing disappears.
  const allPurchases: H1PurchaseItem[] = [
    ...purchases,
    ...legacyOpening.map((l) => ({
      id: `legacy-${l.id}`,
      drug_name: l.drug_name,
      batch_no: l.batch_no,
      txn_date: "0000-01-01",
      qty_added: l.opening_qty,
      unit: l.unit,
      bill_no: "",
      note: "Opening stock",
      created_at: l.updated_at || "0000-01-01T00:00:00.000Z",
    })),
  ];

  // Collect unique medicine keys (display name preserved from first seen).
  const displayNames = new Map<string, string>();
  const registerKey = (name?: string | null) => {
    const clean = (name ?? "").trim();
    if (!clean) return "";
    const k = normDrug(clean);
    if (!displayNames.has(k)) displayNames.set(k, clean);
    return k;
  };

  for (const p of allPurchases) registerKey(p.drug_name);
  for (const e of h1Entries) registerKey(e.brand_name || e.molecule);

  const books: MedicineBook[] = [];

  for (const [drug_key, drug_name] of displayNames.entries()) {
    const medPurchases = allPurchases.filter((p) => normDrug(p.drug_name) === drug_key);
    const medSales = h1Entries.filter(
      (e) => normDrug(e.brand_name || e.molecule) === drug_key
    );

    type RawEvent =
      | { kind: "purchase"; date: string; sortKey: string; item: H1PurchaseItem }
      | { kind: "sale"; date: string; sortKey: string; item: H1EntriesTable };

    const events: RawEvent[] = [
      ...medPurchases.map((item) => ({
        kind: "purchase" as const,
        date: item.txn_date === "0000-01-01" ? "" : item.txn_date,
        // Purchases on the same date run BEFORE sales so opening stock feeds sales cleanly.
        sortKey: `${item.txn_date}|0|${item.created_at ?? ""}`,
        item,
      })),
      ...medSales.map((item) => ({
        kind: "sale" as const,
        date: item.supply_date,
        sortKey: `${item.supply_date}|1|${item.created_at ?? ""}|${item.serial_no ?? ""}`,
        item,
      })),
    ].sort((a, b) => a.sortKey.localeCompare(b.sortKey));

    let running = 0;
    let total_added = 0;
    let total_sold = 0;
    let last_batch = "";
    let last_manufacturer = "";
    let unit = medPurchases[0]?.unit || medSales[0]?.unit || "Strips";

    const rows: MedicineBookRow[] = events.map((ev, idx) => {
      const old_qty = running;
      if (ev.kind === "purchase") {
        const added = Number(ev.item.qty_added) || 0;
        running += added;
        total_added += added;
        if (ev.item.batch_no) last_batch = ev.item.batch_no;
        if (ev.item.unit) unit = ev.item.unit;
        return {
          key: `p-${ev.item.id}`,
          kind: "purchase",
          s_no: idx + 1,
          date: ev.date,
          sortKey: ev.sortKey,
          drug_name: ev.item.drug_name,
          patient_name: ev.item.note ? `Purchase — ${ev.item.note}` : "Stock Purchased / Opening",
          batch_no: ev.item.batch_no || "—",
          doctor_name: "—",
          sold_qty: 0,
          added_qty: added,
          old_qty,
          final_qty: running,
          unit: ev.item.unit || unit,
          bill_or_other: ev.item.bill_no || ev.item.note || "—",
          purchase_id: ev.item.id.startsWith("legacy-") ? undefined : ev.item.id,
        };
      }
      const sold = Number(ev.item.qty_supplied) || 0;
      running -= sold;
      total_sold += sold;
      if (ev.item.batch_no) last_batch = ev.item.batch_no;
      if (ev.item.manufacturer) last_manufacturer = ev.item.manufacturer;
      if (ev.item.unit) unit = ev.item.unit;
      return {
        key: `s-${ev.item.id}`,
        kind: "sale",
        s_no: idx + 1,
        date: ev.date,
        sortKey: ev.sortKey,
        drug_name: ev.item.brand_name,
        patient_name: ev.item.patient_name,
        batch_no: ev.item.batch_no,
        doctor_name: ev.item.prescriber_name,
        sold_qty: sold,
        added_qty: 0,
        old_qty,
        final_qty: running,
        unit: ev.item.unit || unit,
        bill_or_other: ev.item.bill_no || "—",
      };
    });

    books.push({
      drug_key,
      drug_name,
      unit,
      last_batch,
      last_manufacturer,
      total_added,
      total_sold,
      final_stock: running,
      has_stock_record: medPurchases.length > 0,
      rows,
    });
  }

  return books.sort((a, b) => a.drug_name.localeCompare(b.drug_name));
}

export function useH1Stock(pharmacyId?: string | null) {
  const [items, setItems] = useState<H1StockItem[]>([]);
  const [purchases, setPurchases] = useState<H1PurchaseItem[]>([]);
  const [deletedPurchases, setDeletedPurchases] = useState<H1PurchaseItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!pharmacyId || typeof window === "undefined") {
      setItems([]);
      setPurchases([]);
      setDeletedPurchases([]);
      setLoaded(true);
      return;
    }
    try {
      const rawStock = window.localStorage.getItem(stockKey(pharmacyId));
      const parsedStock = rawStock ? (JSON.parse(rawStock) as unknown) : [];
      setItems(Array.isArray(parsedStock) ? (parsedStock as H1StockItem[]) : []);

      const rawPurch = window.localStorage.getItem(purchaseKey(pharmacyId));
      const parsedPurch = rawPurch ? (JSON.parse(rawPurch) as unknown) : [];
      setPurchases(Array.isArray(parsedPurch) ? (parsedPurch as H1PurchaseItem[]) : []);

      const rawTrash = window.localStorage.getItem(deletedPurchaseKey(pharmacyId));
      const parsedTrash = rawTrash ? (JSON.parse(rawTrash) as unknown) : [];
      setDeletedPurchases(Array.isArray(parsedTrash) ? (parsedTrash as H1PurchaseItem[]) : []);
    } catch {
      setItems([]);
      setPurchases([]);
      setDeletedPurchases([]);
    } finally {
      setLoaded(true);
    }

    if (!isDirectSupabaseMode()) return;
    let cancelled = false;
    const client = getSupabaseBrowserClient();
    client
      .from("h1_stock_purchases")
      .select("id, drug_name, batch_no, txn_date, qty_added, unit, bill_no, note, created_at")
      .eq("pharmacy_id", pharmacyId)
      .order("txn_date", { ascending: true })
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (cancelled || error || !Array.isArray(data)) return;
        const rows: H1PurchaseItem[] = data.map((r) => ({
          id: String(r.id),
          drug_name: String(r.drug_name ?? ""),
          batch_no: String(r.batch_no ?? ""),
          txn_date: String(r.txn_date ?? ""),
          qty_added: Number(r.qty_added) || 0,
          unit: String(r.unit ?? "Strips"),
          bill_no: String(r.bill_no ?? ""),
          note: String(r.note ?? ""),
          created_at: String(r.created_at ?? ""),
        }));
        setPurchases(rows);
        try {
          window.localStorage.setItem(purchaseKey(pharmacyId), JSON.stringify(rows));
        } catch {
          /* ignore quota */
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pharmacyId]);

  const persistStock = useCallback(
    (next: H1StockItem[]) => {
      setItems(next);
      if (pharmacyId && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(stockKey(pharmacyId), JSON.stringify(next));
        } catch {
          // Ignore storage quota failures silently
        }
      }
    },
    [pharmacyId]
  );

  const persistPurchases = useCallback(
    (next: H1PurchaseItem[]) => {
      setPurchases(next);
      if (pharmacyId && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(purchaseKey(pharmacyId), JSON.stringify(next));
        } catch {
          // Ignore storage quota failures silently
        }
      }
    },
    [pharmacyId]
  );

  const persistTrash = useCallback(
    (next: H1PurchaseItem[]) => {
      const capped = next.slice(0, 30);
      setDeletedPurchases(capped);
      if (pharmacyId && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(deletedPurchaseKey(pharmacyId), JSON.stringify(capped));
        } catch {
          // Ignore storage quota failures silently
        }
      }
    },
    [pharmacyId]
  );

  const upsertStock = useCallback(
    (input: { drug_name: string; batch_no: string; opening_qty: number; unit: string }) => {
      const drug_name = input.drug_name.trim();
      const batch_no = input.batch_no.trim();
      const opening_qty = Math.max(0, Number(input.opening_qty) || 0);
      const unit = input.unit.trim() || "Strips";
      const now = new Date().toISOString();
      const existing = items.find(
        (i) => normDrug(i.drug_name) === normDrug(drug_name) && normDrug(i.batch_no) === normDrug(batch_no)
      );
      const next = existing
        ? items.map((i) =>
            i.id === existing.id ? { ...i, drug_name, batch_no, opening_qty, unit, updated_at: now } : i
          )
        : [{ id: uuidv4(), drug_name, batch_no, opening_qty, unit, updated_at: now }, ...items];
      persistStock(next);
    },
    [items, persistStock]
  );

  const removeStock = useCallback(
    (id: string) => {
      persistStock(items.filter((i) => i.id !== id));
    },
    [items, persistStock]
  );

  const addPurchase = useCallback(
    (input: {
      drug_name: string;
      batch_no?: string;
      txn_date: string;
      qty_added: number;
      unit: string;
      bill_no?: string;
      note?: string;
    }) => {
      const row: H1PurchaseItem = {
        id: uuidv4(),
        drug_name: input.drug_name.trim(),
        batch_no: (input.batch_no ?? "").trim(),
        txn_date: input.txn_date,
        qty_added: Math.max(0, Number.isFinite(Number(input.qty_added)) ? Number(input.qty_added) : 0),
        unit: input.unit.trim() || "Strips",
        bill_no: (input.bill_no ?? "").trim(),
        note: (input.note ?? "").trim(),
        created_at: new Date().toISOString(),
      };
      persistPurchases([...purchases, row]);
      if (isDirectSupabaseMode() && pharmacyId && row.qty_added > 0) {
        const client = getSupabaseBrowserClient();
        void client
          .from("h1_stock_purchases")
          .insert({
            id: row.id,
            pharmacy_id: pharmacyId,
            drug_name: row.drug_name,
            batch_no: row.batch_no,
            txn_date: row.txn_date,
            qty_added: row.qty_added,
            unit: row.unit,
            bill_no: row.bill_no,
            note: row.note,
            created_at: row.created_at,
          })
          .then(({ error }) => {
            if (error) toast.error(`Cloud sync failed: ${error.message}`);
          });
      }
      return row;
    },
    [purchases, persistPurchases, pharmacyId]
  );

  const removePurchase = useCallback(
    (id: string): H1PurchaseItem | undefined => {
      const target = purchases.find((p) => p.id === id);
      if (!target) return undefined;
      persistPurchases(purchases.filter((p) => p.id !== id));
      persistTrash([target, ...deletedPurchases.filter((p) => p.id !== id)]);
      if (isDirectSupabaseMode() && pharmacyId) {
        const client = getSupabaseBrowserClient();
        void client
          .from("h1_stock_purchases")
          .delete()
          .eq("id", id)
          .eq("pharmacy_id", pharmacyId)
          .then(({ error }) => {
            if (error) toast.error(`Cloud delete failed: ${error.message}`);
          });
      }
      return target;
    },
    [purchases, deletedPurchases, persistPurchases, persistTrash, pharmacyId]
  );

  const restorePurchase = useCallback(
    (id: string): H1PurchaseItem | undefined => {
      const target = deletedPurchases.find((p) => p.id === id);
      if (!target) return undefined;
      persistTrash(deletedPurchases.filter((p) => p.id !== id));
      persistPurchases([...purchases.filter((p) => p.id !== id), target]);
      if (isDirectSupabaseMode() && pharmacyId && target.qty_added > 0) {
        const client = getSupabaseBrowserClient();
        void client
          .from("h1_stock_purchases")
          .upsert({
            id: target.id,
            pharmacy_id: pharmacyId,
            drug_name: target.drug_name,
            batch_no: target.batch_no,
            txn_date: target.txn_date,
            qty_added: target.qty_added,
            unit: target.unit,
            bill_no: target.bill_no,
            note: target.note,
            created_at: target.created_at,
          })
          .then(({ error }) => {
            if (error) toast.error(`Cloud restore failed: ${error.message}`);
          });
      }
      return target;
    },
    [purchases, deletedPurchases, persistPurchases, persistTrash, pharmacyId]
  );

  const clearDeletedPurchases = useCallback(() => {
    persistTrash([]);
  }, [persistTrash]);

  return {
    items,
    purchases,
    deletedPurchases,
    loaded,
    upsertStock,
    removeStock,
    addPurchase,
    removePurchase,
    restorePurchase,
    clearDeletedPurchases,
  };
}

export function exportMedicineBookCsv(book: MedicineBook) {
  const header = [
    "S. No",
    "Date",
    "Patient / Purchase",
    "Batch No",
    "Doctor Name",
    "Sold Qty",
    "Purchase (+)",
    "Old Qty",
    "New Qty (Final Stock)",
    "Unit",
    "Bill / Other",
  ];
  const rows = book.rows.map((r) => [
    r.s_no,
    r.date,
    r.patient_name,
    r.batch_no,
    r.doctor_name,
    r.kind === "sale" ? r.sold_qty : "",
    r.kind === "purchase" ? r.added_qty : "",
    book.has_stock_record ? r.old_qty : "",
    book.has_stock_record ? r.final_qty : "",
    r.unit,
    r.bill_or_other,
  ]);
  const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const slug = book.drug_name.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "Medicine";
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug}-Stock-Book.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
