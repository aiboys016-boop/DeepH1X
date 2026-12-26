"use client";

import { localIsoDate } from "@/lib/local-date";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Camera, CheckCircle2, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import useAuth from "@/hooks/use-auth";
import { useRegisters, type NewH1Entry } from "@/hooks/useRegisters";
import { useLanguage } from "@/lib/i18n";
import { detectSchedule, retentionUntil } from "@/lib/compliance";
import { patientSuggestions, prescriberRegError } from "@/lib/register-checks";
import { can } from "@/lib/roles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface FormState {
  brand_name: string;
  qty_supplied: string;
  unit: string;
  supply_date: string;
  bill_no: string;
  prescriber_name: string;
  prescriber_address: string;
  prescriber_reg_no: string;
  patient_name: string;
  patient_address: string;
  manufacturer: string;
  batch_no: string;
  expiry_month: string;
}

const initialForm: FormState = {
  brand_name: "",
  qty_supplied: "",
  unit: "Tabs / Capsules",
  supply_date: localIsoDate(),
  bill_no: "",
  prescriber_name: "",
  prescriber_address: "",
  prescriber_reg_no: "",
  patient_name: "",
  patient_address: "",
  manufacturer: "",
  batch_no: "",
  expiry_month: "",
};

const REQUIRED: Array<keyof FormState> = [
  "brand_name", "qty_supplied", "supply_date",
  "prescriber_name", "prescriber_address", "prescriber_reg_no",
  "patient_name", "patient_address",
  "manufacturer", "batch_no", "expiry_month",
];

export default function EntryPage() {
  const router = useRouter();
  const { currentPharmacy, currentUser, role, loading: authLoading } = useAuth();
  const canWrite = can(role, "register.write");
  const isReadOnly = !authLoading && !canWrite;
  const { t } = useLanguage();
  const registers = useRegisters(currentPharmacy?.id, role);
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState<{ name: string; sizeKb: number } | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [stamped, setStamped] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);

  const detected = useMemo(() => detectSchedule(form.brand_name), [form.brand_name]);
  const year = new Date(form.supply_date + "T00:00:00").getFullYear();
  const nextSerial = registers.nextSerial(year);
  const patientHits = useMemo(() => {
    const exact = registers.h1Entries.some(
      (e) => e.patient_name.trim().toLowerCase() === form.patient_name.trim().toLowerCase() &&
        e.patient_address.trim().toLowerCase() === form.patient_address.trim().toLowerCase()
    );
    return exact && form.patient_name.trim() ? [] : patientSuggestions(registers.h1Entries, form.patient_name);
  }, [form.patient_name, form.patient_address, registers.h1Entries]);
  const suggestions = useMemo(() => {
    const q = form.brand_name.trim().toLowerCase();
    if (!q) return [];
    return registers.drugs
      .filter((d) => d.name.toLowerCase().includes(q))
      .slice(0, 6);
  }, [form.brand_name, registers.drugs]);

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const fieldError = (key: keyof FormState) => (
    <p className={`mt-1 text-xs font-medium text-destructive ${errors[key] ? "" : "hidden"}`}>
      {errors[key] ?? ""}
    </p>
  );

  const STEP_FIELDS: Record<1 | 2, Array<keyof FormState>> = {
    1: ["brand_name", "qty_supplied", "supply_date", "manufacturer", "batch_no", "expiry_month"],
    2: ["prescriber_name", "prescriber_address", "prescriber_reg_no", "patient_name", "patient_address"],
  };

  const validateFields = (keys: Array<keyof FormState>) => {
    const next: Partial<Record<keyof FormState, string>> = {};
    for (const key of keys) {
      const value = String(form[key] ?? "").trim();
      if (!value) next[key] = "Required";
    }
    if (keys.includes("prescriber_reg_no")) {
      const regError = prescriberRegError(form.prescriber_reg_no);
      if (regError) next.prescriber_reg_no = regError;
    }
    if (keys.includes("qty_supplied") && form.qty_supplied && Number(form.qty_supplied) <= 0) {
      next.qty_supplied = "Quantity must be greater than 0";
    }
    if (keys.includes("brand_name") && detected?.schedule === "X") {
      next.brand_name = "This is a Schedule X drug — record it in Schedule X Stock (Rule 65(21)).";
    }
    setErrors((prev) => {
      const updated = { ...prev };
      for (const k of keys) updated[k] = next[k];
      return updated;
    });
    return next;
  };

  const validate = () => {
    const errs = validateFields(REQUIRED);
    if (Object.keys(errs).length > 0) {
      const hasStep1 = STEP_FIELDS[1].some((k) => errs[k]);
      setStep(hasStep1 ? 1 : 2);
      return false;
    }
    return true;
  };

  const goNext = () => {
    if (step === 1) {
      const errs = validateFields(STEP_FIELDS[1]);
      if (Object.keys(errs).length > 0) {
        toast.error("Please fill all medicine details first.");
        return;
      }
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (step === 2) {
      const errs = validateFields(STEP_FIELDS[2]);
      if (Object.keys(errs).length > 0) {
        toast.error("Please fill doctor and patient details.");
        return;
      }
      setStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const save = async (andNew: boolean) => {
    if (!canWrite) {
      toast.error("Your role does not allow adding H1 entries.");
      return;
    }
    if (!validate()) {
      toast.error("Please fill all required fields.");
      return;
    }
    setSaving(true);
    try {
      // Save prescription photo metadata first and upload image in the background.
      let prescriptionId: string | null = null;
      if (photoFile) {
        try {
          const savedPhoto = await registers.savePrescription(photoFile, currentUser?.id ?? null);
          prescriptionId = savedPhoto.id;
          if (!savedPhoto.uploaded) {
            toast(
              savedPhoto.queued
                ? "Photo queued safely on this device — it will upload when online."
                : "Photo upload is pending — the entry is saved safely.",
              { icon: "📴", duration: 6000 }
            );
          }
        } catch (err) {
          console.warn("Prescription metadata save failed:", err);
          toast("Photo could not be attached — entry saved without photo.", { icon: "⚠️" });
        }
      }
      const values: NewH1Entry = {
        supply_date: form.supply_date,
        prescriber_name: form.prescriber_name,
        prescriber_address: form.prescriber_address,
        prescriber_reg_no: form.prescriber_reg_no || null,
        patient_name: form.patient_name,
        patient_address: form.patient_address,
        drug_id: detected ? registers.drugs.find((d) => d.name === detected.molecule)?.id ?? null : null,
        brand_name: form.brand_name,
        molecule: detected?.molecule ?? null,
        qty_supplied: Number(form.qty_supplied),
        unit: form.unit,
        manufacturer: form.manufacturer,
        batch_no: form.batch_no,
        expiry_month: form.expiry_month,
        bill_no: form.bill_no || null,
        pharmacist_id: currentUser?.id ?? null,
        serial_stamped_on_rx: stamped ? 1 : 0,
        prescription_id: prescriptionId,
      };
      const saved = await registers.addH1Entry(values);
      toast.success(`Entry saved — Serial ${saved.serial_no}`);
      if (andNew) {
        // Keep batch-level fields: the next sale is usually the same drug/batch.
        // Clear the per-patient and per-prescription fields.
        setForm((prev) => ({
          ...initialForm,
          brand_name: prev.brand_name,
          unit: prev.unit,
          supply_date: prev.supply_date,
          bill_no: prev.bill_no,
          manufacturer: prev.manufacturer,
          batch_no: prev.batch_no,
          expiry_month: prev.expiry_month,
        }));
        setPhoto(null);
        setPhotoFile(null);
        setStep(2);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        router.push("/h1-register");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const onPhoto = (file?: File) => {
    if (!file) return;
    setPhoto({ name: file.name, sizeKb: Math.round(file.size / 1024) });
    setPhotoFile(file);
  };

  return (
    <main className="mx-auto w-full max-w-3xl p-4 md:p-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("entryTitle")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("entrySubtitle")}</p>
        </div>
        <Badge variant="secondary" className="font-mono text-xs">
          {nextSerial}
        </Badge>
      </div>

      {/* 3-Step progress tabs */}
      <div className="mb-5 grid grid-cols-3 gap-2">
        {[
          { n: 1 as const, label: "1. Medicine" },
          { n: 2 as const, label: "2. Doctor & Patient" },
          { n: 3 as const, label: "3. Photo & Save" },
        ].map((s) => (
          <button
            key={s.n}
            type="button"
            onClick={() => setStep(s.n)}
            className={`rounded-lg border px-2 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
              step === s.n
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : step > s.n
                  ? "border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100/70"
                  : "bg-card text-muted-foreground hover:bg-muted/50"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {isReadOnly && (
        <div role="status" className="mb-5 flex items-start gap-3 rounded-lg border border-amber-300 border-l-4 border-l-amber-600 bg-amber-50 p-3.5 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>View only.</strong> Only a Registered Pharmacist or Owner can add H1 entries.
          </p>
        </div>
      )}

      <div className="min-w-0 space-y-4">
        {/* STEP 1 — Medicine, Batch & Expiry */}
        <div className={step === 1 ? "space-y-4" : "hidden"}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("lblDrug")} &amp; {t("lblQty")}</CardTitle>
              <CardDescription>{t("entryDrugHint")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Label htmlFor="brand">{t("lblDrug")} <span className="text-destructive">*</span></Label>
                <Input
                  id="brand"
                  className={`mt-1.5 ${errors.brand_name ? "border-destructive" : ""}`}
                  placeholder="e.g. Cefixime, Alprazolam, Pregabalin…"
                  value={form.brand_name}
                  onChange={set("brand_name")}
                  autoComplete="off"
                />
                {suggestions.length > 0 && form.brand_name.trim() && (
                  <div className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-lg border bg-popover shadow-lg">
                    {suggestions.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-muted"
                        onClick={() => {
                          setForm((f) => ({ ...f, brand_name: `${d.name} ` }));
                          setErrors((er) => ({ ...er, brand_name: undefined }));
                        }}
                      >
                        <span className="flex-1">
                          <span className="block font-semibold">{d.name}</span>
                          <span className="block text-xs text-muted-foreground">{d.list_version}</span>
                        </span>
                        <Badge variant={d.schedule === "H1" ? "default" : "destructive"}>{d.schedule}</Badge>
                      </button>
                    ))}
                  </div>
                )}
                {detected && (
                  <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-dashed bg-muted/40 px-3 py-2.5 text-sm">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-teal-700" />
                    <span className="flex-1">
                      <strong>Schedule {detected.schedule}</strong> — {detected.molecule}
                    </span>
                    <Badge variant={detected.schedule === "H1" ? "default" : "destructive"}>{detected.schedule}</Badge>
                  </div>
                )}
                {detected?.schedule === "X" && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2.5 text-sm text-red-900">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span className="flex-1">
                      <strong>Schedule X medicine</strong> — record this in Schedule X Stock instead.
                    </span>
                    <Button type="button" size="sm" variant="outline" onClick={() => router.push("/xstock")}>
                      Open X Stock
                    </Button>
                  </div>
                )}
                {fieldError("brand_name")}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="qty">{t("lblQty")} <span className="text-destructive">*</span></Label>
                  <Input id="qty" type="number" min={1} className={`mt-1.5 ${errors.qty_supplied ? "border-destructive" : ""}`} value={form.qty_supplied} onChange={set("qty_supplied")} />
                  {fieldError("qty_supplied")}
                </div>
                <div>
                  <Label htmlFor="unit">{t("lblUnit")}</Label>
                  <select id="unit" className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm" value={form.unit} onChange={set("unit")}>
                    <option>Tabs / Capsules</option>
                    <option>Strips</option>
                    <option>Bottles</option>
                    <option>Vials</option>
                    <option>ml</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="date">{t("lblDate")} <span className="text-destructive">*</span></Label>
                  <Input id="date" type="date" className={`mt-1.5 ${errors.supply_date ? "border-destructive" : ""}`} value={form.supply_date} onChange={set("supply_date")} />
                  {fieldError("supply_date")}
                </div>
                <div>
                  <Label htmlFor="bill">{t("lblBill")}</Label>
                  <Input id="bill" className="mt-1.5" placeholder="B-4821" value={form.bill_no} onChange={set("bill_no")} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("lblManufacturer")}, {t("lblBatch")} &amp; {t("lblExpiry")}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="mfr">{t("lblManufacturer")} <span className="text-destructive">*</span></Label>
                <Input id="mfr" className={`mt-1.5 ${errors.manufacturer ? "border-destructive" : ""}`} value={form.manufacturer} onChange={set("manufacturer")} />
                {fieldError("manufacturer")}
              </div>
              <div>
                <Label htmlFor="batch">{t("lblBatch")} <span className="text-destructive">*</span></Label>
                <Input id="batch" className={`mt-1.5 ${errors.batch_no ? "border-destructive" : ""}`} value={form.batch_no} onChange={set("batch_no")} />
                {fieldError("batch_no")}
              </div>
              <div>
                <Label htmlFor="expiry">{t("lblExpiry")} <span className="text-destructive">*</span></Label>
                <Input id="expiry" type="month" className={`mt-1.5 ${errors.expiry_month ? "border-destructive" : ""}`} value={form.expiry_month} onChange={set("expiry_month")} />
                {fieldError("expiry_month")}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* STEP 2 — Doctor & Patient */}
        <div className={step === 2 ? "space-y-4" : "hidden"}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Doctor (Prescriber)</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="prescriber">{t("lblPrescriberName")} <span className="text-destructive">*</span></Label>
                <Input id="prescriber" className={`mt-1.5 ${errors.prescriber_name ? "border-destructive" : ""}`} value={form.prescriber_name} onChange={set("prescriber_name")} />
                {fieldError("prescriber_name")}
              </div>
              <div>
                <Label htmlFor="regno">{t("lblPrescriberReg")} <span className="text-destructive">*</span></Label>
                <Input id="regno" className={`mt-1.5 ${errors.prescriber_reg_no ? "border-destructive" : ""}`} placeholder="UPMC-45231" value={form.prescriber_reg_no} onChange={set("prescriber_reg_no")} />
                {fieldError("prescriber_reg_no")}
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="paddr">{t("lblPrescriberAddress")} <span className="text-destructive">*</span></Label>
                <Input id="paddr" className={`mt-1.5 ${errors.prescriber_address ? "border-destructive" : ""}`} value={form.prescriber_address} onChange={set("prescriber_address")} />
                {fieldError("prescriber_address")}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Patient</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="patient">{t("lblPatientName")} <span className="text-destructive">*</span></Label>
                <Input id="patient" className={`mt-1.5 ${errors.patient_name ? "border-destructive" : ""}`} value={form.patient_name} onChange={set("patient_name")} autoComplete="off" />
                {fieldError("patient_name")}
                {patientHits.length > 0 && (
                  <div className="mt-2 overflow-hidden rounded-lg border bg-muted/30">
                    <p className="px-3 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Previous patients — tap to fill</p>
                    {patientHits.map((p) => (
                      <button
                        key={`${p.patient_name}|${p.patient_address}`}
                        type="button"
                        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted"
                        onClick={() => {
                          setForm((f) => ({
                            ...f,
                            patient_name: p.patient_name,
                            patient_address: p.patient_address,
                            prescriber_name: p.prescriber_name,
                            prescriber_address: p.prescriber_address,
                            prescriber_reg_no: p.prescriber_reg_no ?? "",
                          }));
                          setErrors((er) => ({ ...er, patient_name: undefined, patient_address: undefined, prescriber_name: undefined, prescriber_address: undefined, prescriber_reg_no: undefined }));
                        }}
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{p.patient_name}</span>
                          <span className="block truncate text-xs text-muted-foreground">{p.patient_address} · {p.prescriber_name}</span>
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">{p.visits}x</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="pataddr">{t("lblPatientAddress")} <span className="text-destructive">*</span></Label>
                <Input id="pataddr" className={`mt-1.5 ${errors.patient_address ? "border-destructive" : ""}`} value={form.patient_address} onChange={set("patient_address")} />
                {fieldError("patient_address")}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* STEP 3 — Photo & Save */}
        <div className={step === 3 ? "space-y-4" : "hidden"}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Camera className="h-5 w-5 text-teal-700" /> {t("rxPhotoTitle")}
              </CardTitle>
              <CardDescription>{t("rxPhotoDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => onPhoto(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={`flex w-full flex-col items-center rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors ${
                  photo ? "border-green-500 bg-green-50" : "border-muted-foreground/30 bg-muted/20 hover:border-teal-600 hover:bg-teal-50"
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Camera className="h-6 w-6" />
                </span>
                {photo ? (
                  <>
                    <span className="mt-3 font-semibold">{photo.name}</span>
                    <span className="text-xs text-muted-foreground">{photo.sizeKb} KB · {t("photoRetake")}</span>
                  </>
                ) : (
                  <>
                    <span className="mt-3 font-semibold">{t("photoPickHint")}</span>
                    <span className="text-xs text-muted-foreground">{t("photoMetaHint")}</span>
                  </>
                )}
              </button>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border bg-muted/20 p-3.5">
                <input type="checkbox" checked={stamped} onChange={(e) => setStamped(e.target.checked)} className="mt-0.5 h-5 w-5 accent-teal-700" />
                <span>
                  <span className="block text-sm font-semibold">{t("serialStamped")}</span>
                  <span className="block text-xs text-muted-foreground">{t("serialStampedNote")}</span>
                </span>
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <CheckCircle2 className="h-5 w-5 text-teal-700" /> Ready to Save
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Serial No.</span>
                <span className="font-mono font-bold text-teal-700">{nextSerial}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Medicine</span>
                <span className="font-medium">{form.brand_name || "—"} ({form.qty_supplied || 0})</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Batch / Expiry</span>
                <span className="font-mono text-xs">{form.batch_no || "—"} · {form.expiry_month || "—"}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Doctor</span>
                <span className="font-medium">{form.prescriber_name || "—"}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Patient</span>
                <span className="font-medium">{form.patient_name || "—"}</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t pt-2">
                <span className="text-muted-foreground">Retain until</span>
                <span className="font-mono text-xs">{retentionUntil(form.supply_date || "2026-12-23", 3)}</span>
              </div>
              <p className="pt-1 text-xs text-muted-foreground">
                Pharmacist: <strong>{currentUser?.full_name ?? "Pharmacist"}</strong> · {t("signatureNote")}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Step navigation / Save bar */}
      <div className="sticky bottom-14 z-30 mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white/95 p-3 shadow-md backdrop-blur md:bottom-4">
        <div className="flex gap-2">
          {step === 1 ? (
            <Button variant="outline" onClick={() => router.push("/h1-register")}>{t("cancel")}</Button>
          ) : (
            <Button variant="outline" onClick={() => setStep((s) => (s === 3 ? 2 : 1))}>← Back</Button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {step < 3 ? (
            <Button onClick={goNext} className="px-6">Next →</Button>
          ) : (
            <>
              <Button variant="secondary" disabled={saving || isReadOnly} onClick={() => save(true)}>
                {t("saveAndNew")}
              </Button>
              <Button disabled={saving || isReadOnly} onClick={() => save(false)} className="px-6">
                {saving ? "…" : t("saveEntry")}
              </Button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
