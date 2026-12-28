"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  Cloud,
  Download,
  ExternalLink,
  Globe,
  Plus,
  QrCode,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import useAuth from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import {
  buildInitialProfile,
  compressPharmacistPhoto,
  exportStockCsv,
  formatInr,
  formatUpdatedDate,
  getStockFreshness,
  isValidPhotoUrl,
  loadCloudPublicStoreByPharmacy,
  loadLocalPublicStoreByPharmacy,
  parseStockCsv,
  PUBLIC_STORE_DEMO_SLUG,
  SAMPLE_STOCK_CSV,
  saveCloudPublicStore,
  slugifyStore,
  type PublicStockItem,
  type PublicStoreMode,
  type PublicStoreProfile,
} from "@/lib/public-store";
import { isSupabaseConfigured } from "@/lib/supabase/browser-client";
import QrStandee from "@/components/deeph1x/qr-standee";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function PublicPageManager() {
  const { currentPharmacy, loading } = useAuth();
  const { t, lang } = useLanguage();

  const [profile, setProfile] = useState<PublicStoreProfile>(() => buildInitialProfile(null));
  const [origin, setOrigin] = useState("https://deep-h1-x.vercel.app");
  const [csvPaste, setCsvPaste] = useState("");
  const [saving, setSaving] = useState(false);
  const [syncMode, setSyncMode] = useState<"cloud" | "local">("local");
  const [photoSizeKb, setPhotoSizeKb] = useState<number | null>(null);
  const [compressingPhoto, setCompressingPhoto] = useState(false);

  const [brand, setBrand] = useState("");
  const [generic, setGeneric] = useState("");
  const [mfg, setMfg] = useState("");
  const [pack, setPack] = useState("");
  const [qty, setQty] = useState("");
  const [mrp, setMrp] = useState("");
  const [ptr, setPtr] = useState("");
  const [ptc, setPtc] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!currentPharmacy?.id) return;
    const pharmacyId = currentPharmacy.id;
    async function hydrate() {
      const localSaved = loadLocalPublicStoreByPharmacy(pharmacyId);
      if (isSupabaseConfigured()) {
        const cloudSaved = await loadCloudPublicStoreByPharmacy(pharmacyId);
        if (!cancelled && cloudSaved) {
          setProfile(cloudSaved);
          setSyncMode("cloud");
          return;
        }
      }
      if (!cancelled) {
        if (localSaved) {
          setProfile(localSaved);
        } else {
          setProfile(
            buildInitialProfile({
              id: pharmacyId,
              name: currentPharmacy?.name,
              license_number: currentPharmacy?.license_number,
              city: currentPharmacy?.city,
            })
          );
        }
        setSyncMode(isSupabaseConfigured() ? "cloud" : "local");
      }
    }
    hydrate();
    return () => {
      cancelled = true;
    };
  }, [currentPharmacy?.id, currentPharmacy?.name, currentPharmacy?.license_number, currentPharmacy?.city]);

  const updateField = <K extends keyof PublicStoreProfile>(key: K, value: PublicStoreProfile[K]) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  const normalizedSlug = slugifyStore(profile.slug) || PUBLIC_STORE_DEMO_SLUG;
  const publicUrl = `${origin}/store/${normalizedSlug}`;
  const freshness = getStockFreshness(profile.stock_updated_at);

  const saveAll = async (nextProfile?: PublicStoreProfile, syncItems: boolean = true) => {
    const target = nextProfile ?? profile;
    if (!isValidPhotoUrl(target.pharmacist_photo_url)) {
      toast.error(t("pubPhotoUrlInvalid"));
      return;
    }
    const clean: PublicStoreProfile = {
      ...target,
      slug: slugifyStore(target.slug) || PUBLIC_STORE_DEMO_SLUG,
      store_name: target.store_name.trim() || "Medical Store",
    };
    setSaving(true);
    try {
      const res = await saveCloudPublicStore(clean, syncItems);
      setProfile(clean);
      setSyncMode(res.mode);
      if (!res.ok) {
        toast.error(res.error || "Could not sync to cloud. Saved locally.");
      } else {
        toast.success(
          res.mode === "cloud"
            ? (lang === "hi" ? "क्लाउड में सेव हो गया।" : "Saved live to cloud.")
            : t("pubSavedToast")
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setCompressingPhoto(true);
    try {
      const { dataUrl, sizeKb } = await compressPharmacistPhoto(file);
      setPhotoSizeKb(sizeKb);
      updateField("pharmacist_photo_url", dataUrl);
      toast.success(
        lang === "hi"
          ? `फ़ोटो तैयार (${sizeKb} KB) — Save Changes दबाएँ।`
          : `Photo compressed (${sizeKb} KB) — click Save Changes.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not process photo.");
    } finally {
      setCompressingPhoto(false);
    }
  };

  const handleImportCsvText = (raw: string) => {
    const parsed = parseStockCsv(raw);
    if (parsed.length === 0) {
      toast.error(t("pubCsvEmpty"));
      return;
    }
    const updated: PublicStoreProfile = {
      ...profile,
      items: parsed,
      stock_updated_at: new Date().toISOString(),
    };
    void saveAll(updated, true);
    setCsvPaste("");
    toast.success(`${parsed.length} ${t("pubCsvImported")}`);
  };

  const handleCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => handleImportCsvText(String(reader.result ?? ""));
    reader.readAsText(file);
    e.target.value = "";
  };

  const loadSampleStock = () => handleImportCsvText(SAMPLE_STOCK_CSV);

  const downloadCsv = () => {
    const csv = exportStockCsv(profile.items);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${normalizedSlug}-stock.csv`;
    a.click();
  };

  const addSingleItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim()) return;
    const q = Math.max(0, Math.round(Number(qty || 0)));
    const m = mrp ? Number(mrp) : null;
    const pr = ptr ? Number(ptr) : null;
    const pc = ptc ? Number(ptc) : m;
    const item: PublicStockItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      brand_name: brand.trim(),
      generic_name: generic.trim(),
      manufacturer: mfg.trim(),
      pack_size: pack.trim(),
      qty_available: Number.isFinite(q) ? q : 0,
      mrp: m !== null && Number.isFinite(m) ? m : null,
      ptr: pr !== null && Number.isFinite(pr) ? pr : null,
      ptc: pc !== null && Number.isFinite(pc) ? pc : null,
      in_stock: q > 0 ? 1 : 0,
      updated_at: new Date().toISOString(),
    };
    void saveAll({
      ...profile,
      items: [item, ...profile.items],
      stock_updated_at: new Date().toISOString(),
    }, true);
    setBrand(""); setGeneric(""); setMfg(""); setPack("");
    setQty(""); setMrp(""); setPtr(""); setPtc("");
  };

  const removeItem = (id: string) => {
    void saveAll({
      ...profile,
      items: profile.items.filter((it) => it.id !== id),
      stock_updated_at: new Date().toISOString(),
    }, true);
  };

  const markStockVerified = () => {
    void saveAll({ ...profile, stock_updated_at: new Date().toISOString() }, false);
  };

  if (loading) {
    return (
      <main className="flex min-h-[360px] items-center justify-center text-muted-foreground">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-primary border-t-transparent" />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("pubTitle")}</h1>
            <Badge variant={profile.enabled ? "default" : "outline"}>
              {profile.enabled ? t("pubStatusOn") : t("pubStatusOff")}
            </Badge>
            <Badge variant="outline" className="gap-1 text-xs font-medium">
              <Cloud className="h-3 w-3 text-teal-600" />
              {syncMode === "cloud" ? (lang === "hi" ? "क्लाउड सिंक" : "Cloud Sync") : (lang === "hi" ? "लोकल" : "Local Preview")}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{t("pubSubtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/store/${normalizedSlug}`} target="_blank">
              <ExternalLink className="mr-1.5 h-4 w-4" />
              {t("pubOpenLive")}
            </Link>
          </Button>
          <Button size="sm" onClick={() => void saveAll(undefined, true)} disabled={saving}>
            {saving ? "…" : t("pubSaveBtn")}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6 print:hidden">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Globe className="h-4 w-4 text-primary" />
                {t("pubLinkCardTitle")}
              </CardTitle>
              <CardDescription>{t("pubLinkCardDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/20 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold">{t("pubEnableLabel")}</p>
                  <p className="text-xs text-muted-foreground">{t("pubEnableNote")}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={profile.enabled ? "default" : "outline"}
                  onClick={() => updateField("enabled", !profile.enabled)}
                >
                  {profile.enabled ? t("pubStatusOn") : t("pubStatusOff")}
                </Button>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pub-slug">{t("pubSlugLabel")}</Label>
                <div className="flex items-center gap-1.5">
                  <span className="hidden rounded-md border bg-muted px-2.5 py-2 font-mono text-xs text-muted-foreground sm:inline-block">
                    /store/
                  </span>
                  <Input
                    id="pub-slug"
                    value={profile.slug}
                    onChange={(e) => updateField("slug", e.target.value)}
                    placeholder="shree-ganesh-bareilly"
                    className="font-mono text-sm"
                  />
                </div>
                <p className="break-all text-xs text-muted-foreground">
                  {t("pubPreviewUrl")}: <span className="font-mono text-primary">{publicUrl}</span>
                </p>
              </div>

              <div className="space-y-1.5">
                <Label>{t("pubModeLabel")}</Label>
                <div className="grid grid-cols-2 gap-2">
                  {(["retail", "hospital"] as PublicStoreMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updateField("mode", m)}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${
                        profile.mode === m
                          ? "border-2 border-primary bg-teal-50/60 text-foreground"
                          : "bg-card text-muted-foreground hover:bg-muted/30"
                      }`}
                    >
                      <span className="block text-sm font-bold text-foreground">
                        {m === "retail" ? t("pubModeRetail") : t("pubModeHospital")}
                      </span>
                      <span className="mt-0.5 block">
                        {m === "retail" ? t("pubModeRetailDesc") : t("pubModeHospitalDesc")}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{t("pubDetailsTitle")}</CardTitle>
              <CardDescription>{t("pubDetailsDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-name">{t("pubStoreName")}</Label>
                <Input id="p-name" value={profile.store_name} onChange={(e) => updateField("store_name", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-lic">{t("pubLicNo")}</Label>
                <Input id="p-lic" value={profile.license_number} onChange={(e) => updateField("license_number", e.target.value)} placeholder="UP-24B-1187 (Form 20/21)" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-holder">{t("pubHolderName")}</Label>
                <Input id="p-holder" value={profile.license_holder_name} onChange={(e) => updateField("license_holder_name", e.target.value)} placeholder="Proprietor name" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-pharma">{t("pubPharmaName")}</Label>
                <Input id="p-pharma" value={profile.pharmacist_name} onChange={(e) => updateField("pharmacist_name", e.target.value)} placeholder="e.g. Rajesh Gupta, D.Pharm" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-reg">{t("pubPharmaReg")}</Label>
                <Input id="p-reg" value={profile.pharmacist_reg_no} onChange={(e) => updateField("pharmacist_reg_no", e.target.value)} placeholder="e.g. UPPC-48219" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="p-photo-file">
                  {lang === "hi" ? "फ़ार्मासिस्ट फ़ोटो (150×150 · <25 KB)" : "Pharmacist Photograph (auto-compressed 150×150, <25 KB)"}
                </Label>
                <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/20 p-3">
                  {profile.pharmacist_photo_url && isValidPhotoUrl(profile.pharmacist_photo_url) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.pharmacist_photo_url}
                      alt="Pharmacist preview"
                      className="h-14 w-14 shrink-0 rounded-full border bg-white object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-800">
                      <Camera className="h-5 w-5" />
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border bg-background px-3 text-xs font-semibold hover:bg-accent">
                      <Upload className="h-3.5 w-3.5" />
                      {compressingPhoto
                        ? (lang === "hi" ? "कंप्रेस हो रहा…" : "Compressing…")
                        : (lang === "hi" ? "फ़ोटो चुनें" : "Upload Photo")}
                      <input
                        id="p-photo-file"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={handlePhotoUpload}
                      />
                    </label>
                    {profile.pharmacist_photo_url && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 text-xs text-destructive"
                        onClick={() => {
                          setPhotoSizeKb(null);
                          updateField("pharmacist_photo_url", "");
                        }}
                      >
                        <X className="mr-1 h-3.5 w-3.5" />
                        {lang === "hi" ? "हटाएं" : "Remove"}
                      </Button>
                    )}
                    {photoSizeKb !== null && (
                      <span className="font-mono text-[11px] text-emerald-700">
                        {photoSizeKb} KB
                      </span>
                    )}
                  </div>
                </div>
                <Input
                  id="p-photo"
                  value={profile.pharmacist_photo_url.startsWith("data:") ? "" : profile.pharmacist_photo_url}
                  onChange={(e) => updateField("pharmacist_photo_url", e.target.value)}
                  placeholder={lang === "hi" ? "या वैकल्पिक https:// फ़ोटो लिंक पेस्ट करें" : "Or paste an optional https:// photo link"}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-addr">{t("pubAddress")}</Label>
                <Input id="p-addr" value={profile.address} onChange={(e) => updateField("address", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-city">{t("pubCity")}</Label>
                <Input id="p-city" value={profile.city} onChange={(e) => updateField("city", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-state">{t("pubState")}</Label>
                <Input id="p-state" value={profile.state} onChange={(e) => updateField("state", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-pin">{t("pubPincode")}</Label>
                <Input id="p-pin" value={profile.pincode} onChange={(e) => updateField("pincode", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-phone">{t("pubPhone")}</Label>
                <Input id="p-phone" value={profile.phone} onChange={(e) => updateField("phone", e.target.value)} />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader className="pb-3 print:hidden">
            <CardTitle className="flex items-center gap-2 text-base">
              <QrCode className="h-4 w-4 text-primary" />
              {t("pubQrTitle")}
            </CardTitle>
            <CardDescription>{t("pubQrDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <QrStandee profile={{ ...profile, slug: normalizedSlug }} publicUrl={publicUrl} />
          </CardContent>
        </Card>
      </div>

      <Card className="print:hidden">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">{t("pubStockTitle")}</CardTitle>
            <CardDescription className="mt-1 flex flex-wrap items-center gap-2">
              <span>
                {profile.items.length} {t("pubItemsCount")} · {formatUpdatedDate(profile.stock_updated_at, lang)}
              </span>
              {freshness.status === "fresh" && (
                <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  {t("pubFresh")}
                </Badge>
              )}
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={markStockVerified}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              {t("pubMarkVerified")}
            </Button>
            <Button variant="outline" size="sm" onClick={loadSampleStock}>
              {t("pubLoadSample")}
            </Button>
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border bg-background px-3 text-xs font-medium hover:bg-accent">
              <Upload className="h-3.5 w-3.5" />
              {t("pubImportCsv")}
              <input type="file" accept=".csv,.tsv,.txt" className="hidden" onChange={handleCsvFile} />
            </label>
            <Button variant="outline" size="sm" onClick={downloadCsv} disabled={profile.items.length === 0}>
              <Download className="mr-1.5 h-3.5 w-3.5" />
              {t("pubExportCsv")}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2 rounded-xl border bg-muted/20 p-4">
            <Label htmlFor="csv-paste" className="text-xs font-semibold">{t("pubBulkLabel")}</Label>
            <textarea
              id="csv-paste"
              value={csvPaste}
              onChange={(e) => setCsvPaste(e.target.value)}
              rows={3}
              placeholder="Brand,Generic,Manufacturer,Pack,Qty,MRP,PTR,PTC"
              className="w-full rounded-lg border bg-background p-2.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <Button size="sm" variant="secondary" onClick={() => handleImportCsvText(csvPaste)} disabled={!csvPaste.trim()}>
              {t("pubReplaceFromPaste")}
            </Button>
          </div>

          <form onSubmit={addSingleItem} className="grid gap-2.5 sm:grid-cols-4 lg:grid-cols-5 lg:items-end">
            <Input placeholder="Brand *" value={brand} onChange={(e) => setBrand(e.target.value)} required className="sm:col-span-2" />
            <Input placeholder="Generic / Salt" value={generic} onChange={(e) => setGeneric(e.target.value)} className="sm:col-span-2 lg:col-span-2" />
            <Input placeholder="Company / Mfg" value={mfg} onChange={(e) => setMfg(e.target.value)} />
            <Input placeholder="Pack (e.g. 10 Tabs)" value={pack} onChange={(e) => setPack(e.target.value)} />
            <Input placeholder="Qty" type="number" min="0" value={qty} onChange={(e) => setQty(e.target.value)} />
            <Input placeholder="MRP (₹)" type="number" step="0.01" min="0" value={mrp} onChange={(e) => setMrp(e.target.value)} />
            <Input placeholder="PTR (₹)" type="number" step="0.01" min="0" value={ptr} onChange={(e) => setPtr(e.target.value)} />
            <div className="flex gap-2">
              <Input placeholder="PTC (₹)" type="number" step="0.01" min="0" value={ptc} onChange={(e) => setPtc(e.target.value)} />
              <Button type="submit" size="sm" className="h-9 shrink-0 gap-1 px-3">
                <Plus className="h-4 w-4" />
                {t("pubAddRow")}
              </Button>
            </div>
          </form>

          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-muted/50 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Brand / Generic</th>
                  <th className="px-3 py-2">Company</th>
                  <th className="px-3 py-2">Pack</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">MRP</th>
                  <th className="px-3 py-2 text-right">PTR</th>
                  <th className="px-3 py-2 text-right">PTC</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {profile.items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                      {t("pubNoItemsHint")}
                    </td>
                  </tr>
                ) : (
                  profile.items.map((it) => (
                    <tr key={it.id} className="hover:bg-muted/20">
                      <td className="px-3 py-2">
                        <span className="block font-semibold text-foreground">{it.brand_name}</span>
                        <span className="text-[11px] text-muted-foreground">{it.generic_name}</span>
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">{it.manufacturer || "—"}</td>
                      <td className="px-3 py-2 text-muted-foreground">{it.pack_size || "—"}</td>
                      <td className="px-3 py-2 text-right font-mono">{it.qty_available}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatInr(it.mrp)}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatInr(it.ptr)}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatInr(it.ptc)}</td>
                      <td className="px-3 py-2 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:bg-destructive/10"
                          onClick={() => removeItem(it.id)}
                          aria-label={`Remove ${it.brand_name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {syncMode === "cloud"
              ? (lang === "hi"
                  ? "क्लाउड मोड: सेव करते ही आपके QR लिंक पर किसी भी फ़ोन से लाइव विवरण दिखेगा। मरीज़ या H1/X डेटा कभी सार्वजनिक नहीं होता।"
                  : "Cloud sync active: saved changes appear live on every customer phone that scans your QR. Patient & H1/X records stay private.")
              : t("pubLocalNote")}
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
