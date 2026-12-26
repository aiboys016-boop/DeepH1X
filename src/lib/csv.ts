/**
 * Escapes a single CSV cell safely for Excel/LibreOffice Calc.
 * Prefixes a leading single quote to strings beginning with formula trigger
 * characters (=, +, -, @, tab, CR) to prevent CSV formula injection (OWASP).
 * Numeric values (e.g. negative column totals) remain plain numbers.
 */
export function csvCell(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) {
    return `"${value}"`;
  }
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}
