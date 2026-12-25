import { localIsoDate } from "./local-date";
// Compliance reference data — Drugs & Cosmetics Rules, 1945 (Rule 65).
// Lists are versioned by gazette notification and effective date, never
// hard-coded into UI logic. Verified 23 Dec 2026 (Indian Kanoon / CDSCO / PIB).
//
// Schedule H1: 51 in force (46 in 2014 + Oxytocin, Tapentadol,
// Oseltamivir, Zanamivir, Pregabalin). Serial 52 (oral >12% alcohol >30ml
// packs) notified, in force ~9 Jan 2027. Draft 53-56 not in force.
// Schedule X: 16 substances (Ketamine HCl added 2013).

export interface ScheduleEntry {
  molecule: string;
  schedule: "H1" | "X";
  listVersion: string;
  effectiveFrom: string; // YYYY-MM-DD
}

const H1_ORIGINAL: Array<[string, string]> = [
  ["Alprazolam", "2014-03-01"], ["Balofloxacin", "2014-03-01"],
  ["Buprenorphine", "2014-03-01"], ["Capreomycin", "2014-03-01"],
  ["Cefdinir", "2014-03-01"], ["Cefditoren", "2014-03-01"],
  ["Cefepime", "2014-03-01"], ["Cefetamet", "2014-03-01"],
  ["Cefixime", "2014-03-01"], ["Cefoperazone", "2014-03-01"],
  ["Cefotaxime", "2014-03-01"], ["Cefpirome", "2014-03-01"],
  ["Cefpodoxime", "2014-03-01"], ["Ceftazidime", "2014-03-01"],
  ["Ceftibuten", "2014-03-01"], ["Ceftizoxime", "2014-03-01"],
  ["Ceftriaxone", "2014-03-01"], ["Chlordiazepoxide", "2014-03-01"],
  ["Clofazimine", "2014-03-01"], ["Codeine", "2014-03-01"],
  ["Cycloserine", "2014-03-01"], ["Diazepam", "2014-03-01"],
  ["Diphenoxylate", "2014-03-01"], ["Doripenem", "2014-03-01"],
  ["Ertapenem", "2014-03-01"], ["Ethambutol Hydrochloride", "2014-03-01"],
  ["Ethionamide", "2014-03-01"], ["Faropenem", "2014-03-01"],
  ["Gemifloxacin", "2014-03-01"], ["Imipenem", "2014-03-01"],
  ["Isoniazid", "2014-03-01"], ["Levofloxacin", "2014-03-01"],
  ["Meropenem", "2014-03-01"], ["Midazolam", "2014-03-01"],
  ["Moxifloxacin", "2014-03-01"], ["Nitrazepam", "2014-03-01"],
  ["Pentazocine", "2014-03-01"], ["Prulifloxacin", "2014-03-01"],
  ["Pyrazinamide", "2014-03-01"], ["Rifabutin", "2014-03-01"],
  ["Rifampicin", "2014-03-01"], ["Sodium Para-aminosalicylate", "2014-03-01"],
  ["Sparfloxacin", "2014-03-01"], ["Thiacetazone", "2014-03-01"],
  ["Tramadol", "2014-03-01"], ["Zolpidem", "2014-03-01"],
];

export const SCHEDULE_LIST: ScheduleEntry[] = [
  ...H1_ORIGINAL.map(([molecule, effectiveFrom]) => ({
    molecule, schedule: "H1" as const,
    listVersion: "GSR 588(E) 2013", effectiveFrom,
  })),
  { molecule: "Oxytocin", schedule: "H1", listVersion: "GSR 795(E) 2018", effectiveFrom: "2018-09-01" },
  { molecule: "Tapentadol", schedule: "H1", listVersion: "GSR 258(E) 2021", effectiveFrom: "2021-11-01" },
  { molecule: "Oseltamivir", schedule: "H1", listVersion: "GSR 95(E) 2024", effectiveFrom: "2024-02-05" },
  { molecule: "Zanamivir", schedule: "H1", listVersion: "GSR 95(E) 2024", effectiveFrom: "2024-02-05" },
  { molecule: "Pregabalin", schedule: "H1", listVersion: "GSR 377(E) 2026", effectiveFrom: "2026-11-16" },
  // Schedule X — 16 substances (Drugs Rules, 1945, Schedule X).
  { molecule: "Amobarbital", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Amphetamine", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Barbital", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Cyclobarbital", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Dexamphetamine", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Ethchlorvynol", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Glutethimide", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Ketamine Hydrochloride", schedule: "X", listVersion: "GSR 724(E) 2013", effectiveFrom: "2013-11-07" },
  { molecule: "Meprobamate", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Methamphetamine", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Methylphenidate", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Methylphenobarbital", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Pentobarbital", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Phencyclidine", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Phenmetrazine", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
  { molecule: "Secobarbital", schedule: "X", listVersion: "Schedule X", effectiveFrom: "1945-12-21" },
];

/** Detect schedule by molecule substring (brand names contain the molecule). */
export function normalizeForSchedule(input: string): string {
  return input
    .toLowerCase()
    .replace(/\bhcl\b/g, "hydrochloride")
    .replace(/\bhydrochlorid\b/g, "hydrochloride")
    .replace(/\bsulfate\b/g, "sulphate")
    .replace(/\s+/g, " ")
    .trim();
}

export function detectSchedule(input: string): ScheduleEntry | null {
  const q = normalizeForSchedule(input);
  if (!q) return null;
  // Longest molecule match first so "Ketamine Hydrochloride" beats "Ketamine".
  const sorted = [...SCHEDULE_LIST].sort(
    (a, b) => b.molecule.length - a.molecule.length
  );
  for (const entry of sorted) {
    if (q.includes(normalizeForSchedule(entry.molecule))) return entry;
  }
  return null;
}

export function h1Count(): number {
  return SCHEDULE_LIST.filter((e) => e.schedule === "H1").length;
}

export function xCount(): number {
  return SCHEDULE_LIST.filter((e) => e.schedule === "X").length;
}

/** Retention end dates (Rule 65(3)(h): H1 3 years; Rule 65(7): X register ≥2 years;
 *  Rule 65(9)(a): X prescription copy 2 years). */
export const RETENTION_YEARS = { H1: 3, X_REGISTER: 2, X_RX_COPY: 2 } as const;

export function retentionUntil(fromISO: string, years: number): string {
  // Format with local calendar parts. toISOString() is UTC: for IST (UTC+5:30)
  // local midnight is the previous day in UTC, which shifted the date by one day.
  const d = new Date(fromISO + "T00:00:00");
  d.setFullYear(d.getFullYear() + years);
  return localIsoDate(d);
}

export function daysLeft(untilISO: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((new Date(untilISO + "T00:00:00").getTime() - today.getTime()) / 86400000);
}

/** H1 serials are "H1-YYYY-NNNN". Next = max numeric suffix + 1 (gap-free). */
export function nextH1Serial(existing: string[], year: number): string {
  const prefix = `H1-${year}-`;
  let max = 0;
  for (const s of existing) {
    if (s.startsWith(prefix)) {
      const n = parseInt(s.slice(prefix.length), 10);
      if (!Number.isNaN(n) && n > max) max = n;
    }
  }
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

/** Find serial gaps in a sorted H1 serial list (e.g. 1038 missing). */
export function findSerialGaps(serials: string[], year: number): string[] {
  const prefix = `H1-${year}-`;
  const nums = serials
    .filter((s) => s.startsWith(prefix))
    .map((s) => parseInt(s.slice(prefix.length), 10))
    .filter((n) => !Number.isNaN(n))
    .sort((a, b) => a - b);
  const gaps: string[] = [];
  for (let i = 1; i < nums.length; i++) {
    for (let n = nums[i - 1] + 1; n < nums[i]; n++) {
      gaps.push(`${prefix}${String(n).padStart(4, "0")}`);
    }
  }
  return gaps;
}

/** X closing balance = opening + received − supplied (derived view, not law). */
export function xBalance(opening: number, received: number, supplied: number): number {
  return opening + received - supplied;
}
