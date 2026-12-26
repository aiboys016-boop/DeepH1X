"use client";

import { useCallback, useEffect, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { localIsoDate } from "@/lib/local-date";

export interface CustomRegisterColumn {
  id: string;
  label: string;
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
  const [registers, setRegisters] = useState<CustomRegister[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setRegisters(safeLoad(key));
    setLoaded(true);
  }, [key]);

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

  const createRegister = useCallback(
    (name: string, description: string, columnLabels: string[]): CustomRegister => {
      const cleanCols = columnLabels
        .map((label) => label.trim())
        .filter(Boolean)
        .slice(0, 8)
        .map((label) => ({ id: uuidv4(), label }));
      const book: CustomRegister = {
        id: uuidv4(),
        name: name.trim(),
        description: description.trim(),
        columns: cleanCols.length > 0 ? cleanCols : [{ id: uuidv4(), label: "Details" }],
        entries: [],
        created_at: new Date().toISOString(),
      };
      persist([book, ...registers]);
      return book;
    },
    [persist, registers]
  );

  const deleteRegister = useCallback(
    (registerId: string) => {
      persist(registers.filter((r) => r.id !== registerId));
    },
    [persist, registers]
  );

  const addEntry = useCallback(
    (registerId: string, date: string, values: Record<string, string>) => {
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
        return { ...book, entries: [entry, ...book.entries] };
      });
      persist(next);
    },
    [persist, registers]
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
    },
    [persist, registers]
  );

  const deleteEntry = useCallback(
    (registerId: string, entryId: string) => {
      const next = registers.map((book) =>
        book.id === registerId
          ? { ...book, entries: book.entries.filter((e) => e.id !== entryId) }
          : book
      );
      persist(next);
    },
    [persist, registers]
  );

  return { registers, loaded, createRegister, deleteRegister, addEntry, updateEntry, deleteEntry };
}

export function exportCustomRegisterCsv(book: CustomRegister) {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = ["S. No.", "Date", ...book.columns.map((c) => c.label)];
  const rows = [...book.entries]
    .sort((a, b) => a.serial - b.serial)
    .map((e) => [e.serial, e.date, ...book.columns.map((c) => e.values[c.id] ?? "")]);
  const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
  const slug = book.name.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "Custom-Register";
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
