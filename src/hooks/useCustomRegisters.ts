"use client";

import { useCallback, useEffect, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import toast from "react-hot-toast";
import { localIsoDate } from "@/lib/local-date";
import { csvCell } from "@/lib/csv";
import { getSupabaseBrowserClient, isDirectSupabaseMode } from "@/lib/supabase/browser-client";

export type CustomColumnType = "text" | "number" | "date";

export interface CustomRegisterColumn {
  id: string;
  label: string;
  type?: CustomColumnType;
}

export interface CustomRegisterEntry {
  id: string;
  serial: number;
  date: string;
  values: Record<string, string>;
  created_at: string;
}

export interface CustomRegister {
  id: string;
  name: string;
  description: string;
  columns: CustomRegisterColumn[];
  entries: CustomRegisterEntry[];
  created_at: string;
}

export interface RegisterTemplate {
  key: string;
  name: string;
  nameHi: string;
  description: string;
  descriptionHi: string;
  columns: string[];
}

export const REGISTER_TEMPLATES: RegisterTemplate[] = [
  {
    key: "expiry",
    name: "Expiry & Return Book",
    nameHi: "एक्सपायरी और रिटर्न बुक",
    description: "Track near-expiry medicines and distributor returns.",
    descriptionHi: "एक्सपायर होने वाली दवाएँ और डिस्ट्रीब्यूटर रिटर्न।",
    columns: ["Medicine Name", "Batch No.", "Expiry (MM/YYYY)", "Qty", "Distributor", "Status"],
  },
  {
    key: "fridge",
    name: "Fridge / Cold Chain Log",
    nameHi: "फ़्रिज / कोल्ड चेन लॉग",
    description: "Daily 2°C–8°C refrigerator checks for insulin & vaccines.",
    descriptionHi: "इंसुलिन और वैक्सीन के लिए रोज़ाना फ़्रिज तापमान।",
    columns: ["Time", "Temp (°C)", "Checked By", "Power Status", "Remarks"],
  },
  {
    key: "general",
    name: "General Store Log",
    nameHi: "जनरल स्टोर रजिस्टर",
    description: "Any daily notes, patient requests, or stock orders.",
    descriptionHi: "दवा ऑर्डर, मरीज़ की माँग या अन्य रोज़ाना नोट्स।",
    columns: ["Item / Subject", "Person / Party", "Qty / Amount", "Phone", "Remarks"],
  },
];

function storageKey(pharmacyId?: string) {
  return `deeph1x-custom-registers-${pharmacyId || "default"}`;
}

function trashKey(pharmacyId?: string) {
  return `deeph1x-custom-registers-trash-${pharmacyId || "default"}`;
}

export interface DeletedCustomEntry {
  registerId: string;
  entry: CustomRegisterEntry;
}

function safeLoadTrash(key: string): DeletedCustomEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DeletedCustomEntry[]) : [];
  } catch {
    return [];
  }
}

function safeLoad(key: string): CustomRegister[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CustomRegister[]) : [];
  } catch {
    return [];
  }
}

export function useCustomRegisters(pharmacyId?: string) {
  const key = storageKey(pharmacyId);
  const tKey = trashKey(pharmacyId);
  const [registers, setRegisters] = useState<CustomRegister[]>([]);
  const [deletedEntries, setDeletedEntries] = useState<DeletedCustomEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setRegisters(safeLoad(key));
    setDeletedEntries(safeLoadTrash(tKey));
    setLoaded(true);
    if (!isDirectSupabaseMode() || !pharmacyId) return;
    let cancelled = false;
    const client = getSupabaseBrowserClient();
    Promise.all([
      client
        .from("custom_registers")
        .select("id, name, description, columns, created_at")
        .eq("pharmacy_id", pharmacyId)
        .order("created_at", { ascending: false }),
      client
        .from("custom_register_entries")
        .select("id, register_id, serial, entry_date, values, created_at")
        .eq("pharmacy_id", pharmacyId)
        .order("serial", { ascending: false }),
    ]).then(([regRes, entRes]) => {
      if (cancelled || regRes.error || entRes.error || !Array.isArray(regRes.data)) return;
      const entriesByReg = new Map<string, CustomRegisterEntry[]>();
      for (const e of entRes.data ?? []) {
        const rid = String(e.register_id);
        const list = entriesByReg.get(rid) ?? [];
        list.push({
          id: String(e.id),
          serial: Number(e.serial) || 1,
          date: String(e.entry_date ?? ""),
          values: (e.values && typeof e.values === "object" ? e.values : {}) as Record<string, string>,
          created_at: String(e.created_at ?? ""),
        });
        entriesByReg.set(rid, list);
      }
      const books: CustomRegister[] = regRes.data.map((r) => ({
        id: String(r.id),
        name: String(r.name ?? ""),
        description: String(r.description ?? ""),
        columns: Array.isArray(r.columns) ? (r.columns as CustomRegisterColumn[]) : [],
        entries: entriesByReg.get(String(r.id)) ?? [],
        created_at: String(r.created_at ?? ""),
      }));
      setRegisters(books);
      try {
        window.localStorage.setItem(key, JSON.stringify(books));
      } catch {
        /* ignore */
      }
    });
    return () => {
      cancelled = true;
    };
  }, [key, tKey, pharmacyId]);

  const persist = useCallback(
    (next: CustomRegister[]) => {
      setRegisters(next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* localStorage full or unavailable */
      }
    },
    [key]
  );

  const persistTrash = useCallback(
    (next: DeletedCustomEntry[]) => {
      const capped = next.slice(0, 30);
      setDeletedEntries(capped);
      try {
        window.localStorage.setItem(tKey, JSON.stringify(capped));
      } catch {
        /* localStorage full or unavailable */
      }
    },
    [tKey]
  );

  const createRegister = useCallback(
    (name: string, description: string, columnLabels: string[]): CustomRegister => {
      const cleanCols = columnLabels
        .map((label) => label.trim())
        .filter(Boolean)
        .slice(0, 20)
        .map((label) => ({
          id: uuidv4(),
          label,
          type: /qty|amount|count|stock|price|rate|total|temp/i.test(label)
            ? ("number" as CustomColumnType)
            : /date/i.test(label)
              ? ("date" as CustomColumnType)
              : ("text" as CustomColumnType),
        }));
      const book: CustomRegister = {
        id: uuidv4(),
        name: name.trim(),
        description: description.trim(),
        columns: cleanCols.length > 0 ? cleanCols : [{ id: uuidv4(), label: "Details" }],
        entries: [],
        created_at: new Date().toISOString(),
      };
      persist([book, ...registers]);
      if (isDirectSupabaseMode() && pharmacyId) {
        const client = getSupabaseBrowserClient();
        void client
          .from("custom_registers")
          .insert({
            id: book.id,
            pharmacy_id: pharmacyId,
            name: book.name,
            description: book.description,
            columns: book.columns,
            created_at: book.created_at,
          })
          .then(({ error }) => {
            if (error) toast.error(`Cloud save failed: ${error.message}`);
          });
      }
      return book;
    },
    [persist, registers, pharmacyId]
  );

  const deleteRegister = useCallback(
    (registerId: string) => {
      persist(registers.filter((r) => r.id !== registerId));
      if (isDirectSupabaseMode() && pharmacyId) {
        const client = getSupabaseBrowserClient();
        void client
          .from("custom_registers")
          .delete()
          .eq("id", registerId)
          .eq("pharmacy_id", pharmacyId);
      }
    },
    [persist, registers, pharmacyId]
  );

  const addEntry = useCallback(
    (registerId: string, date: string, values: Record<string, string>) => {
      let created: CustomRegisterEntry | null = null;
      const next = registers.map((book) => {
        if (book.id !== registerId) return book;
        const maxSerial = book.entries.reduce((m, e) => Math.max(m, e.serial), 0);
        const entry: CustomRegisterEntry = {
          id: uuidv4(),
          serial: maxSerial + 1,
          date: date || localIsoDate(),
          values,
          created_at: new Date().toISOString(),
        };
        created = entry;
        return { ...book, entries: [entry, ...book.entries] };
      });
      persist(next);
      if (created && isDirectSupabaseMode() && pharmacyId) {
        const e: CustomRegisterEntry = created;
        const client = getSupabaseBrowserClient();
        void client
          .from("custom_register_entries")
          .insert({
            id: e.id,
            register_id: registerId,
            pharmacy_id: pharmacyId,
            serial: e.serial,
            entry_date: e.date,
            values: e.values,
            created_at: e.created_at,
          })
          .then(({ error }) => {
            if (error) toast.error(`Entry cloud sync failed: ${error.message}`);
          });
      }
    },
    [persist, registers, pharmacyId]
  );

  const updateEntry = useCallback(
    (registerId: string, entryId: string, date: string, values: Record<string, string>) => {
      const next = registers.map((book) =>
        book.id === registerId
          ? {
              ...book,
              entries: book.entries.map((e) =>
                e.id === entryId ? { ...e, date: date || e.date, values } : e
              ),
            }
          : book
      );
      persist(next);
      if (isDirectSupabaseMode() && pharmacyId) {
        const client = getSupabaseBrowserClient();
        void client
          .from("custom_register_entries")
          .update({ entry_date: date || localIsoDate(), values })
          .eq("id", entryId)
          .eq("pharmacy_id", pharmacyId);
      }
    },
    [persist, registers, pharmacyId]
  );

  const deleteEntry = useCallback(
    (registerId: string, entryId: string): CustomRegisterEntry | undefined => {
      const book = registers.find((b) => b.id === registerId);
      const removed = book?.entries.find((e) => e.id === entryId);
      if (!removed) return undefined;
      const next = registers.map((b) =>
        b.id === registerId
          ? { ...b, entries: b.entries.filter((e) => e.id !== entryId) }
          : b
      );
      persist(next);
      persistTrash([{ registerId, entry: removed }, ...deletedEntries.filter((d) => d.entry.id !== entryId)]);
      if (isDirectSupabaseMode() && pharmacyId) {
        const client = getSupabaseBrowserClient();
        void client
          .from("custom_register_entries")
          .delete()
          .eq("id", entryId)
          .eq("pharmacy_id", pharmacyId);
      }
      return removed;
    },
    [persist, persistTrash, registers, deletedEntries, pharmacyId]
  );

  const restoreEntry = useCallback(
    (entryId: string): CustomRegisterEntry | undefined => {
      const hit = deletedEntries.find((d) => d.entry.id === entryId);
      if (!hit) return undefined;
      persistTrash(deletedEntries.filter((d) => d.entry.id !== entryId));
      const next = registers.map((b) =>
        b.id === hit.registerId
          ? {
              ...b,
              entries: [...b.entries.filter((e) => e.id !== entryId), hit.entry].sort((a, b) => a.serial - b.serial),
            }
          : b
      );
      persist(next);
      if (isDirectSupabaseMode() && pharmacyId) {
        const client = getSupabaseBrowserClient();
        void client.from("custom_register_entries").upsert({
          id: hit.entry.id,
          register_id: hit.registerId,
          pharmacy_id: pharmacyId,
          serial: hit.entry.serial,
          entry_date: hit.entry.date,
          values: hit.entry.values,
          created_at: hit.entry.created_at,
        });
      }
      return hit.entry;
    },
    [persist, persistTrash, registers, deletedEntries, pharmacyId]
  );

  const addColumn = useCallback(
    (registerId: string, label: string, type: CustomColumnType = "text") => {
      const clean = label.trim();
      if (!clean) return;
      let nextCols: CustomRegisterColumn[] | null = null;
      const next = registers.map((book) => {
        if (book.id !== registerId || book.columns.length >= 20) return book;
        nextCols = [...book.columns, { id: uuidv4(), label: clean, type }];
        return { ...book, columns: nextCols };
      });
      persist(next);
      if (nextCols && isDirectSupabaseMode() && pharmacyId) {
        const client = getSupabaseBrowserClient();
        void client
          .from("custom_registers")
          .update({ columns: nextCols, updated_at: new Date().toISOString() })
          .eq("id", registerId)
          .eq("pharmacy_id", pharmacyId);
      }
    },
    [persist, registers, pharmacyId]
  );

  const updateColumn = useCallback(
    (registerId: string, columnId: string, label: string, type: CustomColumnType) => {
      const clean = label.trim();
      if (!clean) return;
      let nextCols: CustomRegisterColumn[] | null = null;
      const next = registers.map((book) => {
        if (book.id !== registerId) return book;
        nextCols = book.columns.map((c) =>
          c.id === columnId ? { ...c, label: clean, type } : c
        );
        return { ...book, columns: nextCols };
      });
      persist(next);
      if (nextCols && isDirectSupabaseMode() && pharmacyId) {
        const client = getSupabaseBrowserClient();
        void client
          .from("custom_registers")
          .update({ columns: nextCols, updated_at: new Date().toISOString() })
          .eq("id", registerId)
          .eq("pharmacy_id", pharmacyId);
      }
    },
    [persist, registers, pharmacyId]
  );

  const removeColumn = useCallback(
    (registerId: string, columnId: string) => {
      let nextCols: CustomRegisterColumn[] | null = null;
      const next = registers.map((book) => {
        if (book.id !== registerId || book.columns.length <= 1) return book;
        nextCols = book.columns.filter((c) => c.id !== columnId);
        return { ...book, columns: nextCols };
      });
      persist(next);
      if (nextCols && isDirectSupabaseMode() && pharmacyId) {
        const client = getSupabaseBrowserClient();
        void client
          .from("custom_registers")
          .update({ columns: nextCols, updated_at: new Date().toISOString() })
          .eq("id", registerId)
          .eq("pharmacy_id", pharmacyId);
      }
    },
    [persist, registers, pharmacyId]
  );

  return {
    registers,
    deletedEntries,
    loaded,
    createRegister,
    deleteRegister,
    addEntry,
    updateEntry,
    deleteEntry,
    restoreEntry,
    addColumn,
    updateColumn,
    removeColumn,
  };
}

export function columnSum(book: CustomRegister, colId: string): number {
  return book.entries.reduce((sum, e) => {
    const val = Number(e.values[colId]);
    return Number.isFinite(val) ? sum + val : sum;
  }, 0);
}

export function exportCustomRegisterCsv(book: CustomRegister) {
  const header = ["S. No.", "Date", ...book.columns.map((c) => c.label)];
  const rows = [...book.entries]
    .sort((a, b) => a.serial - b.serial)
    .map((e) => [e.serial, e.date, ...book.columns.map((c) => (Object.hasOwn(e.values, c.id) ? e.values[c.id] : ""))]);
  const hasNum = book.columns.some((c) => c.type === "number");
  const totalRow = hasNum
    ? ["", "TOTAL", ...book.columns.map((c) => (c.type === "number" ? columnSum(book, c.id) : ""))]
    : null;
  const csv = "\uFEFF" + [header, ...rows, ...(totalRow ? [totalRow] : [])].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const slug = book.name.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "Custom-Register";
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
