"use client";

import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getSupabaseBrowserClient, isDirectSupabaseMode } from "@/lib/supabase/browser-client";

export const DEFAULT_UNITS: string[] = [
  "Tabs / Capsules",
  "Strips",
  "Drops",
  "Dropper",
  "Syrup",
  "Bottles",
  "Vials",
  "Injection",
  "Cream / Ointment",
  "Gel",
  "Inhaler",
  "Sachet",
  "Pcs",
  "Box",
  "ml",
];

const UNITS_STORAGE_KEY = "deeph1x-custom-units-v1";
const UNITS_EVENT = "deeph1x-units-updated";

function loadUnits(): string[] {
  if (typeof window === "undefined") return DEFAULT_UNITS;
  try {
    const raw =
      window.localStorage.getItem(UNITS_STORAGE_KEY) ??
      window.localStorage.getItem("deeph1x-custom-units-default");
    if (!raw) return DEFAULT_UNITS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return DEFAULT_UNITS;
    const clean = parsed
      .map((u) => String(u ?? "").trim())
      .filter(Boolean);
    return clean.length > 0 ? clean : DEFAULT_UNITS;
  } catch {
    return DEFAULT_UNITS;
  }
}

export function useCustomUnits(pharmacyId?: string | null) {
  const [units, setUnits] = useState<string[]>(DEFAULT_UNITS);

  useEffect(() => {
    const sync = () => setUnits(loadUnits());
    sync();
    window.addEventListener(UNITS_EVENT, sync);
    let cancelled = false;
    if (isDirectSupabaseMode() && pharmacyId) {
      const client = getSupabaseBrowserClient();
      client
        .from("pharmacy_units")
        .select("units")
        .eq("pharmacy_id", pharmacyId)
        .maybeSingle()
        .then(({ data, error }) => {
          if (cancelled || error || !data || !Array.isArray(data.units)) return;
          const clean = data.units.map((u: unknown) => String(u ?? "").trim()).filter(Boolean);
          if (clean.length === 0) return;
          setUnits(clean);
          try {
            window.localStorage.setItem(UNITS_STORAGE_KEY, JSON.stringify(clean));
          } catch {
            /* ignore */
          }
        });
    }
    return () => {
      cancelled = true;
      window.removeEventListener(UNITS_EVENT, sync);
    };
  }, [pharmacyId]);

  const persist = useCallback(
    (next: string[]) => {
      setUnits(next);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(UNITS_STORAGE_KEY, JSON.stringify(next));
          window.dispatchEvent(new Event(UNITS_EVENT));
        } catch {
          /* ignore storage quota failures */
        }
      }
      if (isDirectSupabaseMode() && pharmacyId) {
        const client = getSupabaseBrowserClient();
        void client
          .from("pharmacy_units")
          .upsert({
            pharmacy_id: pharmacyId,
            units: next,
            updated_at: new Date().toISOString(),
          })
          .then(({ error }) => {
            if (error) toast.error(`Could not sync units: ${error.message}`);
          });
      }
    },
    [pharmacyId]
  );

  const addUnit = useCallback(
    (rawName: string): string | null => {
      const name = rawName.trim();
      if (!name) return null;
      const existing = units.find((u) => u.toLowerCase() === name.toLowerCase());
      if (existing) return existing;
      persist([...units, name]);
      return name;
    },
    [units, persist]
  );

  const renameUnit = useCallback(
    (oldName: string, rawNext: string): string | null => {
      const next = rawNext.trim();
      if (!next) return null;
      const updated = units.map((u) => (u === oldName ? next : u));
      const seen = new Set<string>();
      const deduped = updated.filter((u) => {
        const k = u.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      persist(deduped);
      return next;
    },
    [units, persist]
  );

  const removeUnit = useCallback(
    (name: string) => {
      const remaining = units.filter((u) => u !== name);
      if (remaining.length === 0) return;
      persist(remaining);
    },
    [units, persist]
  );

  const resetUnits = useCallback(() => {
    persist(DEFAULT_UNITS);
  }, [persist]);

  return { units, addUnit, renameUnit, removeUnit, resetUnits };
}
