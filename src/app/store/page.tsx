"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  calcMarginPct,
  formatInr,
  formatUpdatedDate,
  getStockFreshness,
  isValidPhotoUrl,
  loadLocalPublicStoreBySlug,
  slugifyStore,
  type PublicStockItem,
  type PublicStoreProfile,
} from "@/lib/public-store";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/browser-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Lang = "en" | "hi";

const COPY = {
  en: {
    verifiedTitle: "Public Pharmacy Disclosure",
    verifiedSub: "Mandatory licence, pharmacist & weekly medicine stock disclosure",
    loading: "Loading pharmacy details…",
    notFoundTitle: "Pharmacy page not found",
    notFoundDesc:
      "This public store page is either disabled or the link is incorrect. Please check the QR code on the billing counter.",
    backHome: "Go to DeepH1X",
    licenceLabel: "Drug Licence No.",
    holderLabel: "Licence Holder",
    phoneLabel: "Contact",
    pharmacistTitle: "Registered Pharmacist",
    regNoLabel: "Registration No.",
    stockTitle: "Weekly Medicine Stock List",
    stockSearch: "Search medicine or generic…",
    stockUpdated: "Stock updated",
    today: "today",
    dayAgo: "day ago",
    daysAgo: "days ago",
    dueSoon: "Weekly update due soon",
    overdue: "Weekly update overdue (>7 days)",
    notUpdated: "Not updated yet",
    noStock: "No medicines listed yet.",
    noMatch: "No matching medicines found.",
    colBrand: "Brand & Generic",
    colMfg: "Manufacturer",
    colPack: "Pack",
    colQty: "Qty",
    colMrp: "MRP",
    colPtr: "PTR",
    colPtc: "PTC",
    colMargin: "Diff.",
    outStock: "Out",
    hospitalBadge: "Hospital Pharmacy · PTR / PTC Disclosure",
    retailBadge: "Retail Medical Store",
    itemsShown: "items shown",
    footerNote:
      "Public compliance profile powered by DeepH1X. Private Schedule H1 / X registers and patient records are strictly confidential and never shown here.",
  },
  hi: {
    verifiedTitle: "सार्वजनिक फ़ार्मेसी विवरण",
    verifiedSub: "लाइसेंस, पंजीकृत फ़ार्मासिस्ट और साप्ताहिक दवा स्टॉक की सार्वजनिक जानकारी",
    loading: "फ़ार्मेसी जानकारी लोड हो रही है…",
    notFoundTitle: "फ़ार्मेसी पेज नहीं मिला",
    notFoundDesc:
      "यह सार्वजनिक स्टोर पेज बंद है या लिंक गलत है। कृपया बिलिंग काउंटर पर लगे QR कोड की जाँच करें।",
    backHome: "DeepH1X होम",
    licenceLabel: "ड्रग लाइसेंस नं.",
    holderLabel: "लाइसेंस धारक",
    phoneLabel: "संपर्क",
    pharmacistTitle: "पंजीकृत फ़ार्मासिस्ट",
    regNoLabel: "रजिस्ट्रेशन नं.",
    stockTitle: "साप्ताहिक दवा स्टॉक सूची",
    stockSearch: "दवा, जेनेरिक या कंपनी खोजें…",
    stockUpdated: "स्टॉक अपडेट",
    today: "आज",
    dayAgo: "दिन पहले",
    daysAgo: "दिन पहले",
    dueSoon: "साप्ताहिक अपडेट जल्द करें",
    overdue: "साप्ताहिक अपडेट बाकी (>7 दिन)",
    notUpdated: "अभी अपडेट नहीं हुआ",
    noStock: "अभी कोई दवा सूचीबद्ध नहीं है।",
    noMatch: "खोज से मेल खाने वाली दवा नहीं मिली।",
    colBrand: "दवा का नाम व जेनेरिक",
    colMfg: "कंपनी",
    colPack: "पैक",
    colQty: "स्टॉक",
    colMrp: "MRP",
    colPtr: "PTR",
    colPtc: "PTC",
    colMargin: "अंतर",
    outStock: "खत्म",
    hospitalBadge: "हॉस्पिटल फ़ार्मेसी · PTR / PTC विवरण",
    retailBadge: "रिटेल मेडिकल स्टोर",
    itemsShown: "दवाएँ",
    footerNote:
      "DeepH1X द्वारा संचालित सार्वजनिक अनुपालन पेज। निजी अनुसूची H1/X रजिस्टर और मरीज़ों का डेटा पूरी तरह गोपनीय रहता है और यहाँ कभी नहीं दिखता।",
  },
} as const;

function readSlugFromWindow(): string {
  if (typeof window === "undefined") return "";
  const params = new URLSearchParams(window.location.search);
  const querySlug = params.get("s") ?? params.get("slug") ?? "";
  if (querySlug.trim()) return slugifyStore(querySlug);
  const match = window.location.pathname.match(/^\/store\/([^/]+)\/?$/);
  if (match?.[1]) {
    try {
      return slugifyStore(decodeURIComponent(match[1]));
    } catch {
      return slugifyStore(match[1]);
    }
  }
  return "";
}

export default function PublicStorePage() {
  const [slug, setSlug] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>("en");
  const [profile, setProfile] = useState<PublicStoreProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 50;
  const c = COPY[lang];

  useEffect(() => {
    setSlug(readSlugFromWindow());
  }, []);

  useEffect(() => {
    if (slug === null) return;
    if (!slug) {
      setProfile(null);
      setLoading(false);
      return;
    }
    const activeSlug = slug;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        if (isSupabaseConfigured()) {
          const client = getSupabaseBrowserClient();
          const { data, error } = await client.rpc("get_public_store", { p_slug: activeSlug });
          if (!cancelled && !error && data && data.store) {
            const st = data.store as Record<string, string | null>;
            const items = Array.isArray(data.items)
              ? (data.items as PublicStockItem[])
              : [];
            setProfile({
              pharmacy_id: st.pharmacy_id ?? "",
              slug: st.slug ?? activeSlug,
              enabled: true,
              mode: st.mode === "hospital" ? "hospital" : "retail",
              store_name: st.store_name ?? "Medical Store",
              license_number: st.license_number ?? "",
              license_holder_name: st.license_holder_name ?? "",
              address: st.address ?? "",
              city: st.city ?? "",
              state: st.state ?? "",
              pincode: st.pincode ?? "",
              phone: st.phone ?? "",
              pharmacist_name: st.pharmacist_name ?? "",
              pharmacist_reg_no: st.pharmacist_reg_no ?? "",
              pharmacist_photo_url: st.pharmacist_photo_url ?? "",
              stock_updated_at: st.stock_updated_at ?? null,
              items,
            });
            setLoading(false);
            return;
          }
        }
      } catch {
        /* fall back cleanly to local preview/demo store */
      }
      if (!cancelled) {
        setProfile(loadLocalPublicStoreBySlug(activeSlug));
        setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const filteredItems = useMemo(() => {
    const items = profile?.items ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) =>
      `${it.brand_name} ${it.generic_name} ${it.manufacturer}`
        .toLowerCase()
        .includes(q)
    );
  }, [profile?.items, search]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pagedItems = filteredItems.slice(pageStart, pageStart + PAGE_SIZE);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
        <div className="h-9 w-9 animate-spin rounded-full border-3 border-primary border-t-transparent" />
        <p className="text-sm">{c.loading}</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-md rounded-2xl border bg-card p-6 text-center shadow-sm">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="mt-3 text-lg font-bold">{c.notFoundTitle}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{c.notFoundDesc}</p>
          <Button asChild className="mt-5">
            <Link href="/">{c.backHome}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const isHospital = profile.mode === "hospital";
  const freshness = getStockFreshness(profile.stock_updated_at);
  const addressFull = [profile.address, profile.city, profile.state, profile.pincode]
    .filter(Boolean)
    .join(", ");
  const hasPhoto = Boolean(
    profile.pharmacist_photo_url && isValidPhotoUrl(profile.pharmacist_photo_url)
  );
  const initials = (profile.pharmacist_name || profile.license_holder_name || "RX")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  const freshnessBadge = (() => {
    if (freshness.status === "none") {
      return {
        cls: "border-slate-200 bg-slate-100 text-slate-700",
        text: c.notUpdated,
        icon: Clock,
      };
    }
    const ageLabel =
      freshness.daysAgo === 0
        ? c.today
        : `${freshness.daysAgo} ${freshness.daysAgo === 1 ? c.dayAgo : c.daysAgo}`;
    if (freshness.status === "fresh") {
      return {
        cls: "border-emerald-200 bg-emerald-50 text-emerald-800",
        text: `${c.stockUpdated}: ${ageLabel}`,
        icon: CheckCircle2,
      };
    }
    if (freshness.status === "due") {
      return {
        cls: "border-amber-200 bg-amber-50 text-amber-900",
        text: `${c.stockUpdated}: ${ageLabel} · ${c.dueSoon}`,
        icon: Clock,
      };
    }
    return {
      cls: "border-rose-200 bg-rose-50 text-rose-800",
      text: `${c.stockUpdated}: ${ageLabel} · ${c.overdue}`,
      icon: AlertTriangle,
    };
  })();

  const FreshIcon = freshnessBadge.icon;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight">{c.verifiedTitle}</p>
              <p className="hidden truncate text-[11px] text-muted-foreground sm:block">
                {c.verifiedSub}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center rounded-lg border bg-muted/40 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                lang === "en" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("hi")}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                lang === "hi" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 pb-14">
        <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="bg-gradient-to-br from-[#0F766E] to-[#0B5A55] px-5 py-6 text-white sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-white/15 text-white hover:bg-white/20">
                {isHospital ? c.hospitalBadge : c.retailBadge}
              </Badge>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${freshnessBadge.cls}`}
              >
                <FreshIcon className="h-3 w-3" />
                {freshnessBadge.text}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {profile.store_name}
            </h1>
            {addressFull && (
              <p className="mt-1.5 flex items-start gap-1.5 text-sm text-teal-50/90">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{addressFull}</span>
              </p>
            )}
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3 sm:p-6">
            <div className="rounded-xl border bg-muted/20 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                {c.licenceLabel}
              </p>
              <p className="mt-1.5 font-mono text-base font-bold">
                {profile.license_number || "—"}
              </p>
              {profile.license_holder_name && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {c.holderLabel}:{" "}
                  <strong className="text-foreground">{profile.license_holder_name}</strong>
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 rounded-xl border bg-muted/20 p-4">
              {hasPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.pharmacist_photo_url}
                  alt={profile.pharmacist_name || "Registered Pharmacist"}
                  className="h-14 w-14 shrink-0 rounded-full border object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-teal-100 text-base font-bold text-teal-800">
                  {initials || "RX"}
                </div>
              )}
              <div className="min-w-0">
                <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <UserCheck className="h-3.5 w-3.5 text-primary" />
                  {c.pharmacistTitle}
                </p>
                <p className="mt-0.5 truncate text-sm font-bold">
                  {profile.pharmacist_name || "—"}
                </p>
                <p className="font-mono text-xs text-muted-foreground">
                  {c.regNoLabel}: <span className="whitespace-nowrap">{profile.pharmacist_reg_no || "—"}</span>
                </p>
              </div>
            </div>

            <div className="rounded-xl border bg-muted/20 p-4 sm:col-span-2 lg:col-span-1">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <Phone className="h-3.5 w-3.5 text-primary" />
                {c.phoneLabel}
              </p>
              {profile.phone ? (
                <a
                  href={`tel:${profile.phone.replace(/\s+/g, "")}`}
                  className="mt-1.5 block font-mono text-base font-bold text-primary hover:underline"
                >
                  {profile.phone}
                </a>
              ) : (
                <p className="mt-1.5 font-mono text-base font-bold">—</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                {c.stockUpdated}: {formatUpdatedDate(profile.stock_updated_at, lang)}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight">{c.stockTitle}</h2>
              <p className="text-xs text-muted-foreground">
                {filteredItems.length} {c.itemsShown} · {formatUpdatedDate(profile.stock_updated_at, lang)}
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={c.stockSearch}
                className="pl-9"
              />
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-muted/50 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="min-w-[160px] px-3.5 py-2.5">{c.colBrand}</th>
                  {isHospital && <th className="px-3 py-2.5">{c.colMfg}</th>}
                  <th className="px-3 py-2.5">{c.colPack}</th>
                  <th className="px-3 py-2.5 text-right">{c.colQty}</th>
                  <th className="px-3 py-2.5 text-right">{c.colMrp}</th>
                  {isHospital && (
                    <>
                      <th className="px-3 py-2.5 text-right">{c.colPtr}</th>
                      <th className="px-3 py-2.5 text-right">{c.colPtc}</th>
                      <th className="px-3 py-2.5 text-right">{c.colMargin}</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isHospital ? 8 : 4}
                      className="px-4 py-8 text-center text-sm text-muted-foreground"
                    >
                      {profile.items.length === 0 ? c.noStock : c.noMatch}
                    </td>
                  </tr>
                ) : (
                  pagedItems.map((it) => {
                    const margin = calcMarginPct(it.ptr, it.ptc);
                    return (
                      <tr key={it.id} className="hover:bg-muted/20">
                        <td className="px-3.5 py-2.5">
                          <div className="font-semibold text-foreground">{it.brand_name}</div>
                          {it.generic_name && (
                            <div className="text-xs text-muted-foreground">{it.generic_name}</div>
                          )}
                        </td>
                        {isHospital && (
                          <td className="px-3 py-2.5 text-xs text-muted-foreground">
                            {it.manufacturer || "—"}
                          </td>
                        )}
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground">
                          {it.pack_size || "—"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${
                              it.qty_available > 0
                                ? "bg-emerald-50 text-emerald-800"
                                : "bg-rose-50 text-rose-800"
                            }`}
                          >
                            {it.qty_available > 0 ? `${it.qty_available}` : c.outStock}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs font-semibold">
                          {formatInr(it.mrp)}
                        </td>
                        {isHospital && (
                          <>
                            <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs text-muted-foreground">
                              {formatInr(it.ptr)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs font-semibold text-primary">
                              {formatInr(it.ptc)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs text-muted-foreground">
                              {margin !== null ? `${margin}%` : "—"}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                {lang === "hi"
                  ? `${filteredItems.length} में से ${pageStart + 1}–${Math.min(pageStart + PAGE_SIZE, filteredItems.length)} दिखा रहे हैं`
                  : `Showing ${pageStart + 1}–${Math.min(pageStart + PAGE_SIZE, filteredItems.length)} of ${filteredItems.length}`}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  {lang === "hi" ? "पिछला" : "Prev"}
                </Button>
                <span className="font-mono font-semibold text-foreground">
                  {safePage} / {totalPages}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  {lang === "hi" ? "अगला" : "Next"}
                </Button>
              </div>
            </div>
          )}
        </section>

        <footer className="text-center text-xs leading-relaxed text-muted-foreground">
          {c.footerNote}
        </footer>
      </main>
    </div>
  );
}
