// Pure helpers for the H1 register: owner checks, repeat-patient autofill and
// entry time display. No React/DB imports, so they can be unit-tested directly.
import { findSerialGaps, retentionUntil, daysLeft } from "./compliance";
import { localIsoDate } from "./local-date";

export interface H1Row {
  serial_no: string;
  supply_date: string;
  created_at?: string | null;
  batch_no: string | null;
  manufacturer?: string | null;
  prescriber_name: string;
  prescriber_reg_no: string | null;
  patient_name: string;
  patient_address: string;
  prescriber_address: string;
  brand_name: string;
  qty_supplied: number;
}

export interface OwnerIssue {
  id: "missing_batch" | "missing_reg_no" | "serial_gap" | "retention_soon" | "backdated";
  count: number;
  serials: string[];
}

/** Owner dashboard checks for one calendar year. */
export function ownerIssues(rows: H1Row[], year: number, retentionWarnDays = 30): OwnerIssue[] {
  const yearRows = rows.filter((r) => r.serial_no.startsWith(`H1-${year}-`));
  const serials = (list: H1Row[]) => list.map((r) => r.serial_no);

  const missingBatch = yearRows.filter((r) => !(r.batch_no ?? "").trim());
  const missingReg = yearRows.filter((r) => !(r.prescriber_reg_no ?? "").trim());
  // Entry date (created_at, local) later than the supply date = backdated entry.
  const backdated = yearRows.filter(
    (r) => !!r.created_at && localIsoDate(new Date(r.created_at)) > r.supply_date
  );
  const gaps = findSerialGaps(yearRows.map((r) => r.serial_no), year);
  const retention = rows.filter((r) => {
    const left = daysLeft(retentionUntil(r.supply_date, 3));
    return left >= 0 && left <= retentionWarnDays;
  });

  return [
    { id: "missing_batch", count: missingBatch.length, serials: serials(missingBatch) },
    { id: "missing_reg_no", count: missingReg.length, serials: serials(missingReg) },
    { id: "serial_gap", count: gaps.length, serials: gaps },
    { id: "backdated", count: backdated.length, serials: serials(backdated) },
    { id: "retention_soon", count: retention.length, serials: serials(retention) },
  ];
}

export interface PatientSuggestion {
  patient_name: string;
  patient_address: string;
  prescriber_name: string;
  prescriber_address: string;
  prescriber_reg_no: string | null;
  visits: number;
}

/**
 * Repeat-patient autofill. Matches patient name (case/space-insensitive),
 * returns the most recent details per patient, most visits first.
 */
export function patientSuggestions(rows: H1Row[], query: string, limit = 6): PatientSuggestion[] {
  const q = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (!q) return [];
  const byKey = new Map<string, PatientSuggestion & { latest: string }>();
  // rows arrive newest-first from the register query; keep first (latest) details.
  for (const r of rows) {
    const name = r.patient_name.trim();
    if (!name.toLowerCase().replace(/\s+/g, " ").includes(q)) continue;
    const key = `${name.toLowerCase()}|${r.patient_address.trim().toLowerCase()}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.visits += 1;
    } else {
      byKey.set(key, {
        patient_name: name,
        patient_address: r.patient_address,
        prescriber_name: r.prescriber_name,
        prescriber_address: r.prescriber_address,
        prescriber_reg_no: r.prescriber_reg_no,
        visits: 1,
        latest: r.supply_date,
      });
    }
  }
  return [...byKey.values()]
    .sort((a, b) => b.visits - a.visits || (a.latest < b.latest ? 1 : -1))
    .slice(0, limit)
    .map(({ visits, patient_name, patient_address, prescriber_name, prescriber_address, prescriber_reg_no }) => ({
      patient_name, patient_address, prescriber_name, prescriber_address, prescriber_reg_no, visits,
    }));
}

export interface DoctorSuggestion {
  prescriber_name: string;
  prescriber_reg_no: string;
  prescriber_address: string;
  count: number;
}

/**
 * Repeat-doctor autofill. Matches doctor name or registration number
 * (case/space-insensitive), returns the most recent clinic details per doctor,
 * most frequent first.
 */
export function doctorSuggestions(rows: H1Row[], query: string, limit = 6): DoctorSuggestion[] {
  const q = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (!q) return [];
  const byKey = new Map<string, DoctorSuggestion & { latest: string }>();
  for (const r of rows) {
    const name = r.prescriber_name.trim();
    const reg = (r.prescriber_reg_no ?? "").trim();
    if (!name) continue;
    const normName = name.toLowerCase().replace(/\s+/g, " ");
    const normReg = reg.toLowerCase().replace(/\s+/g, " ");
    if (!normName.includes(q) && !normReg.includes(q)) continue;
    const key = `${normName}|${normReg}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      byKey.set(key, {
        prescriber_name: name,
        prescriber_reg_no: reg,
        prescriber_address: r.prescriber_address,
        count: 1,
        latest: r.supply_date,
      });
    }
  }
  return [...byKey.values()]
    .sort((a, b) => b.count - a.count || (a.latest < b.latest ? 1 : -1))
    .slice(0, limit)
    .map(({ prescriber_name, prescriber_reg_no, prescriber_address, count }) => ({
      prescriber_name,
      prescriber_reg_no,
      prescriber_address,
      count,
    }));
}

/**
 * Most recently used manufacturer for a given medicine name/prefix.
 * Returns null when no past entry has a non-empty manufacturer.
 */
export function lastManufacturerForDrug(rows: H1Row[], drugQuery: string): string | null {
  const q = drugQuery.trim().toLowerCase().replace(/\s+/g, " ");
  if (!q) return null;
  for (const r of rows) {
    const mfr = (r.manufacturer ?? "").trim();
    if (!mfr) continue;
    const brand = r.brand_name.trim().toLowerCase().replace(/\s+/g, " ");
    if (brand === q || brand.includes(q)) return mfr;
  }
  return null;
}

/** "HH:MM" in local time from an ISO timestamp; "—" when missing/invalid. */
export function formatEntryTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/**
 * Owner policy: doctor registration number is mandatory on every H1 entry.
 * (Store policy, not a text quoted from the Rules — the official text does not
 * list a registration number.)
 */
export function prescriberRegError(value: string | null | undefined): string | null {
  return (value ?? "").trim() ? null : "Doctor reg. no. is required";
}
