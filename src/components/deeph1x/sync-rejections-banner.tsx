"use client";

import { useSyncExternalStore } from "react";
import { AlertTriangle } from "lucide-react";
import {
  clearRejections,
  readRejections,
  subscribeRejections,
  type SyncRejection,
} from "@/lib/powersync/sync-rejections";

const EMPTY: SyncRejection[] = [];
const TABLE_LABEL: Record<string, string> = {
  h1_entries: "Schedule H1 entry",
  x_entries: "Schedule X entry",
  prescriptions: "Prescription record",
  pharmacy_members: "Membership",
};

export default function SyncRejectionsBanner() {
  // Server snapshot must be stable: an empty constant during SSR, the real list on the client.
  const list = useSyncExternalStore(subscribeRejections, readRejections, () => EMPTY);

  if (list.length === 0) return null;

  const counts = list.reduce<Record<string, number>>((acc, r) => {
    acc[r.table] = (acc[r.table] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div role="alert" data-testid="sync-rejections" className="mx-4 mt-3 flex flex-wrap items-start gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">
        <p className="font-semibold">
          Server ne {list.length} entry reject ki — ye save nahi hui. Please dobara entry karein.
        </p>
        <ul className="mt-1 list-disc pl-5 text-xs">
          {Object.entries(counts).map(([table, n]) => (
            <li key={table}>
              {TABLE_LABEL[table] ?? table}: {n}
            </li>
          ))}
        </ul>
        <p className="mt-1 text-xs">
          Reason code: {Array.from(new Set(list.map((r) => r.code))).join(", ")} (Rule 65 / stock check). Ye entry register mein nahi hai.
        </p>
      </div>
      <button
        type="button"
        onClick={() => clearRejections()}
        className="rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-medium hover:bg-red-100"
      >
        Samajh gaya
      </button>
    </div>
  );
}
