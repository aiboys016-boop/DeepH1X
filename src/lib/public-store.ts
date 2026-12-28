// Single source of truth for the Public Store Compliance Page & Counter QR Standee.
// Strictly handles public store disclosures & weekly medicine stock catalog (NO patient / Rx data).

import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/browser-client";

export type PublicStoreMode = "retail" | "hospital";

export interface PublicStockItem {
  id: string;
  brand_name: string;
  generic_name: string;
  manufacturer: string;
  pack_size: string;
  qty_available: number;
  mrp: number | null;
  ptr: number | null;
  ptc: number | null;
  in_stock: 0 | 1;
  updated_at: string;
}

export interface PublicStoreProfile {
  pharmacy_id: string;
  slug: string;
  enabled: boolean;
  mode: PublicStoreMode;
  store_name: string;
  license_number: string;
  license_holder_name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  pharmacist_name: string;
  pharmacist_reg_no: string;
  pharmacist_photo_url: string;
  stock_updated_at: string | null;
  items: PublicStockItem[];
}

export const PUBLIC_STORE_DEMO_SLUG = "shree-ganesh-demo";
const LOCAL_INDEX_KEY = "deeph1x-public-store-v1";
const DAY_MS = 24 * 60 * 60 * 1000;

export function slugifyStore(raw: string): string {
  return String(raw ?? "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

export function isValidPhotoUrl(raw: string): boolean {
  const s = raw.trim();
  if (!s) return true;
  if (/^https?:\/\/.+/i.test(s)) return true;
  // Allow only small compressed raster data URLs (never SVG) to prevent XSS and DB bloat.
  return /^data:image\/(webp|jpeg|png);base64,[a-z0-9+/=]+$/i.test(s) && s.length <= 45000;
}

/**
 * Center-crops and compresses any uploaded image to a 150x150 WebP/JPEG data URL (<25 KB).
 * Zero Supabase Storage bucket required; tiny payload safe for Postgres & instant QR load.
 */
export async function compressPharmacistPhoto(file: File): Promise<{ dataUrl: string; sizeKb: number }> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    throw new Error("Please select a JPG, PNG, or WebP photo.");
  }
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image file."));
      el.src = imgUrl;
    });
    const size = 150;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image compression unavailable.");
    const minSide = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - minSide) / 2;
    const sy = (img.naturalHeight - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

    let dataUrl = canvas.toDataURL("image/webp", 0.78);
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.78);
    }
    if (dataUrl.length > 36000) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.58);
    }
    if (dataUrl.length > 45000) {
      throw new Error("Photo could not be compressed under 30 KB.");
    }
    const approxBytes = Math.round(((dataUrl.split(",")[1]?.length ?? 0) * 3) / 4);
    return { dataUrl, sizeKb: Math.max(0.1, Math.round((approxBytes / 1024) * 10) / 10) };
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

export type StockFreshness = "fresh" | "due" | "overdue" | "none";

export function getStockFreshness(
  updatedAt: string | null | undefined,
  nowMs: number = Date.now()
): { status: StockFreshness; daysAgo: number | null } {
  if (!updatedAt) return { status: "none", daysAgo: null };
  const ts = Date.parse(updatedAt);
  if (!Number.isFinite(ts)) return { status: "none", daysAgo: null };
  const days = Math.max(0, Math.floor((nowMs - ts) / DAY_MS));
  if (days <= 4) return { status: "fresh", daysAgo: days };
  if (days <= 7) return { status: "due", daysAgo: days };
  return { status: "overdue", daysAgo: days };
}

export function calcMarginPct(ptr: number | null, ptc: number | null): number | null {
  if (ptr === null || ptc === null || ptr <= 0) return null;
  return Math.round(((ptc - ptr) / ptr) * 100);
}

export function formatInr(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  return `₹${val.toFixed(2)}`;
}

export function formatUpdatedDate(iso: string | null | undefined, lang: "en" | "hi"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(d);
  } catch {
    return iso.slice(0, 10);
  }
}

function parseNum(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[₹,\s]/g, "").trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else if (ch === "\t" && !inQuotes && !line.includes(",")) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function genId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `item-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Parses CSV or Excel-copied TSV lines:
 * Brand, Generic, Manufacturer, Pack, Qty, MRP, PTR, PTC
 */
export function parseStockCsv(raw: string): PublicStockItem[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const nowIso = new Date().toISOString();
  const parsed: PublicStockItem[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length === 0 || !cols[0]) continue;
    if (
      i === 0 &&
      /brand|medicine|drug|name/i.test(cols[0]) &&
      /generic|salt|qty|mrp|ptr|pack/i.test(cols.join(" "))
    ) {
      continue;
    }
    const qtyNum = Math.max(0, Math.round(parseNum(cols[4]) ?? 0));
    const mrp = parseNum(cols[5]);
    const ptr = parseNum(cols[6]);
    const ptc = parseNum(cols[7]) ?? mrp;
    parsed.push({
      id: genId(),
      brand_name: cols[0].slice(0, 120),
      generic_name: (cols[1] ?? "").slice(0, 120),
      manufacturer: (cols[2] ?? "").slice(0, 100),
      pack_size: (cols[3] ?? "").slice(0, 40),
      qty_available: qtyNum,
      mrp,
      ptr,
      ptc,
      in_stock: qtyNum > 0 ? 1 : 0,
      updated_at: nowIso,
    });
  }
  return parsed;
}

export const SAMPLE_STOCK_CSV = [
  "Brand,Generic,Manufacturer,Pack,Qty,MRP,PTR,PTC",
  "Augmentin 625 Duo,Amoxycillin + Clavulanic Acid,GSK,10 Tablets,48,204.50,146.00,198.00",
  "Pan-D Capsule,Pantoprazole + Domperidone,Alkem,15 Capsules,85,199.00,138.00,190.00",
  "Zifi 200,Cefixime 200mg,FDC,10 Tablets,60,108.00,76.00,102.00",
  "Dolo 650,Paracetamol 650mg,Micro Labs,15 Tablets,140,33.60,23.50,32.00",
  "Azithral 500,Azithromycin 500mg,Alembic,5 Tablets,36,119.50,84.00,115.00",
  "Telma 40,Telmisartan 40mg,Glenmark,15 Tablets,52,226.00,162.00,218.00",
].join("\n");

export function exportStockCsv(items: PublicStockItem[]): string {
  const esc = (v: string | number | null | undefined) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  const header = "Brand,Generic,Manufacturer,Pack,Qty,MRP,PTR,PTC";
  const rows = items.map((it) =>
    [
      it.brand_name,
      it.generic_name,
      it.manufacturer,
      it.pack_size,
      it.qty_available,
      it.mrp ?? "",
      it.ptr ?? "",
      it.ptc ?? "",
    ]
      .map(esc)
      .join(",")
  );
  return [header, ...rows].join("\n");
}

export function buildDemoPublicStore(slug: string = PUBLIC_STORE_DEMO_SLUG): PublicStoreProfile {
  const nowIso = new Date().toISOString();
  return {
    pharmacy_id: "demo-public-store",
    slug,
    enabled: true,
    mode: "hospital",
    store_name: "Shree Ganesh Medical & General Store",
    license_number: "UP-24B-1187 (Form 20/21)",
    license_holder_name: "Rajesh Gupta",
    address: "Cantonment Road, Near Ramganj Crossing",
    city: "Bareilly",
    state: "Uttar Pradesh",
    pincode: "243001",
    phone: "+91 94120 00000",
    pharmacist_name: "Rajesh Gupta, D.Pharm",
    pharmacist_reg_no: "UPPC-48219",
    pharmacist_photo_url: "",
    stock_updated_at: nowIso,
    items: parseStockCsv(SAMPLE_STOCK_CSV),
  };
}

function readLocalMap(): Record<string, PublicStoreProfile> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_INDEX_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, PublicStoreProfile>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalPublicStore(profile: PublicStoreProfile): void {
  if (typeof window === "undefined") return;
  const map = readLocalMap();
  const key = slugifyStore(profile.slug);
  if (!key) return;
  const next = { ...profile, slug: key };
  map[key] = next;
  map[`__id__:${profile.pharmacy_id}`] = next;
  try {
    window.localStorage.setItem(LOCAL_INDEX_KEY, JSON.stringify(map));
  } catch {
    /* storage unavailable */
  }
}

export function loadLocalPublicStoreByPharmacy(pharmacyId: string): PublicStoreProfile | null {
  const map = readLocalMap();
  return map[`__id__:${pharmacyId}`] ?? null;
}

export function loadLocalPublicStoreBySlug(slug: string): PublicStoreProfile | null {
  const key = slugifyStore(slug);
  const map = readLocalMap();
  const found = map[key];
  if (found && found.enabled) return found;
  if (key === PUBLIC_STORE_DEMO_SLUG) return buildDemoPublicStore(key);
  return null;
}

export function buildInitialProfile(pharmacy: {
  id: string;
  name?: string | null;
  license_number?: string | null;
  city?: string | null;
  state?: string | null;
  address?: string | null;
  pincode?: string | null;
  phone?: string | null;
} | null): PublicStoreProfile {
  const name = pharmacy?.name?.trim() || "Shree Ganesh Medical & General Store";
  const slug = slugifyStore(`${name} ${pharmacy?.city ?? ""}`) || PUBLIC_STORE_DEMO_SLUG;
  return {
    pharmacy_id: pharmacy?.id || "demo-public-store",
    slug,
    enabled: true,
    mode: "retail",
    store_name: name,
    license_number: pharmacy?.license_number?.trim() || "",
    license_holder_name: "",
    address: pharmacy?.address?.trim() || "",
    city: pharmacy?.city?.trim() || "",
    state: pharmacy?.state?.trim() || "Uttar Pradesh",
    pincode: pharmacy?.pincode?.trim() || "",
    phone: pharmacy?.phone?.trim() || "",
    pharmacist_name: "",
    pharmacist_reg_no: "",
    pharmacist_photo_url: "",
    stock_updated_at: new Date().toISOString(),
    items: [],
  };
}

export async function loadCloudPublicStoreByPharmacy(
  pharmacyId: string
): Promise<PublicStoreProfile | null> {
  if (!isSupabaseConfigured() || !pharmacyId) return null;
  const client = getSupabaseBrowserClient();
  const { data: ph, error: phErr } = await client
    .from("pharmacies")
    .select(
      "id, name, license_number, license_holder_name, address, city, state, pincode, phone, public_slug, public_enabled, public_mode, pharmacist_name, pharmacist_reg_no, pharmacist_photo_url, public_stock_updated_at"
    )
    .eq("id", pharmacyId)
    .maybeSingle();
  if (phErr || !ph) return null;

  const { data: stockRows } = await client
    .from("public_stock_items")
    .select("id, brand_name, generic_name, manufacturer, pack_size, qty_available, mrp, ptr, ptc, in_stock, updated_at")
    .eq("pharmacy_id", pharmacyId)
    .order("brand_name", { ascending: true });

  const defaultSlug = slugifyStore(`${ph.name ?? "pharmacy"} ${ph.city ?? ""}`) || PUBLIC_STORE_DEMO_SLUG;
  return {
    pharmacy_id: ph.id,
    slug: (ph.public_slug as string | null) || defaultSlug,
    enabled: Number(ph.public_enabled ?? 0) === 1,
    mode: ph.public_mode === "hospital" ? "hospital" : "retail",
    store_name: (ph.name as string | null) ?? "Medical Store",
    license_number: (ph.license_number as string | null) ?? "",
    license_holder_name: (ph.license_holder_name as string | null) ?? "",
    address: (ph.address as string | null) ?? "",
    city: (ph.city as string | null) ?? "",
    state: (ph.state as string | null) ?? "Uttar Pradesh",
    pincode: (ph.pincode as string | null) ?? "",
    phone: (ph.phone as string | null) ?? "",
    pharmacist_name: (ph.pharmacist_name as string | null) ?? "",
    pharmacist_reg_no: (ph.pharmacist_reg_no as string | null) ?? "",
    pharmacist_photo_url: (ph.pharmacist_photo_url as string | null) ?? "",
    stock_updated_at: (ph.public_stock_updated_at as string | null) ?? null,
    items: (stockRows ?? []).map((s) => ({
      id: String(s.id),
      brand_name: String(s.brand_name ?? ""),
      generic_name: String(s.generic_name ?? ""),
      manufacturer: String(s.manufacturer ?? ""),
      pack_size: String(s.pack_size ?? ""),
      qty_available: Number(s.qty_available ?? 0),
      mrp: s.mrp !== null && s.mrp !== undefined ? Number(s.mrp) : null,
      ptr: s.ptr !== null && s.ptr !== undefined ? Number(s.ptr) : null,
      ptc: s.ptc !== null && s.ptc !== undefined ? Number(s.ptc) : null,
      in_stock: Number(s.in_stock ?? 0) === 1 ? 1 : 0,
      updated_at: String(s.updated_at ?? new Date().toISOString()),
    })),
  };
}

export async function saveCloudPublicStore(
  profile: PublicStoreProfile,
  syncItems: boolean = true
): Promise<{ ok: boolean; mode: "cloud" | "local"; error?: string }> {
  saveLocalPublicStore(profile);
  if (!isSupabaseConfigured() || !profile.pharmacy_id || profile.pharmacy_id === "demo-public-store") {
    return { ok: true, mode: "local" };
  }
  const client = getSupabaseBrowserClient();
  const { error: upErr } = await client
    .from("pharmacies")
    .update({
      name: profile.store_name,
      license_number: profile.license_number || null,
      license_holder_name: profile.license_holder_name || null,
      address: profile.address || null,
      city: profile.city || null,
      state: profile.state || null,
      pincode: profile.pincode || null,
      phone: profile.phone || null,
      public_slug: profile.slug,
      public_enabled: profile.enabled ? 1 : 0,
      public_mode: profile.mode,
      pharmacist_name: profile.pharmacist_name || null,
      pharmacist_reg_no: profile.pharmacist_reg_no || null,
      pharmacist_photo_url: profile.pharmacist_photo_url || null,
      public_stock_updated_at: profile.stock_updated_at,
      updated_at: new Date().toISOString(),
    })
    .eq("id", profile.pharmacy_id);

  if (upErr) {
    if (/23505|unique|duplicate/i.test(upErr.message)) {
      return { ok: false, mode: "cloud", error: "That store link name (slug) is already taken. Choose another." };
    }
    return { ok: false, mode: "cloud", error: upErr.message };
  }

  if (syncItems) {
    const { error: delErr } = await client
      .from("public_stock_items")
      .delete()
      .eq("pharmacy_id", profile.pharmacy_id);
    if (delErr) {
      return { ok: false, mode: "cloud", error: delErr.message };
    }
    const nowIso = new Date().toISOString();
    const rows = profile.items.map((it) => ({
      pharmacy_id: profile.pharmacy_id,
      brand_name: it.brand_name,
      generic_name: it.generic_name || null,
      manufacturer: it.manufacturer || null,
      pack_size: it.pack_size || null,
      qty_available: Math.max(0, Math.round(it.qty_available)),
      mrp: it.mrp,
      ptr: it.ptr,
      ptc: it.ptc,
      in_stock: it.qty_available > 0 ? 1 : 0,
      updated_at: it.updated_at || nowIso,
    }));
    const chunkSize = 250;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const { error: insErr } = await client
        .from("public_stock_items")
        .insert(rows.slice(i, i + chunkSize));
      if (insErr) {
        return { ok: false, mode: "cloud", error: insErr.message };
      }
    }
  }
  return { ok: true, mode: "cloud" };
}
