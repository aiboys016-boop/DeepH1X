"use client";

import { localIsoDate } from "@/lib/local-date";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import useAuth from "@/hooks/use-auth";
import { useRegisters, type NewH1Entry } from "@/hooks/useRegisters";
import { buildMedicineBooks, useH1Stock } from "@/hooks/useH1Stock";
import { useLanguage } from "@/lib/i18n";
import { detectSchedule, retentionUntil } from "@/lib/compliance";
import { doctorSuggestions, lastManufacturerForDrug, patientSuggestions, prescriberRegError } from "@/lib/register-checks";
import { can } from "@/lib/roles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import UnitSelect from "@/components/deeph1x/unit-select";
import QuickDateChips from "@/components/deeph1x/quick-date-chips";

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
  "prescriber_name",
  "patient_name",
  "manufacturer", "batch_no", "expiry_month",
];

const FIELD_INPUT_ID: Partial<Record<keyof FormState, string>> = {
  brand_name: "brand",
  qty_supplied: "qty",
  supply_date: "date",
  manufacturer: "mfr",
  batch_no: "batch",
  expiry_month: "expiry-mm",
  prescriber_name: "prescriber",
  prescriber_address: "paddr",
  prescriber_reg_no: "regno",
  patient_name: "patient",
  patient_address: "pataddr",
};

function draftStorageKey(pharmacyId?: string | null) {
  return `deeph1x-entry-draft-${pharmacyId || "default"}`;
}

function isDraftMeaningful(f: FormState): boolean {
  return Boolean(
    f.brand_name.trim() ||
    f.qty_supplied.trim() ||
    f.bill_no.trim() ||
    f.prescriber_name.trim() ||
    f.prescriber_address.trim() ||
    f.prescriber_reg_no.trim() ||
    f.patient_name.trim() ||
    f.patient_address.trim() ||
    f.manufacturer.trim() ||
    f.batch_no.trim() ||
    f.expiry_month.trim()
  );
}

export default function EntryPage() {
  const router = useRouter();
  const { currentPharmacy, currentUser, role, loading: authLoading } = useAuth();
  const canWrite = can(role, "register.write");
  const isReadOnly = !authLoading && !canWrite;
  const { t } = useLanguage();
  const registers = useRegisters(currentPharmacy?.id, role);
  const h1Stock = useH1Stock(currentPharmacy?.id);
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showDrugMenu, setShowDrugMenu] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stamped, setStamped] = useState(true);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const draftKey = draftStorageKey(currentPharmacy?.id);

  const clearDraft = () => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.removeItem(draftKey);
    } catch {
      /* ignore storage errors */
    }
    setDraftRestored(false);
  };

  // Prefill from H1 Medicine Book URL params OR restore unsaved draft from sessionStorage.
  // Uses sessionStorage so patient details auto-clear when the tab closes and on logout.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const drug = params.get("drug") ?? "";
    const batch = params.get("batch") ?? "";
    const mfr = params.get("mfr") ?? "";
    const unit = params.get("unit") ?? "";
    if (drug || batch || mfr || unit) {
      setForm((prev) => ({
        ...prev,
        brand_name: prev.brand_name || drug,
        batch_no: prev.batch_no || batch,
        manufacturer: prev.manufacturer || mfr,
        unit: unit || prev.unit,
      }));
      setDraftHydrated(true);
      return;
    }
    try {
      const raw = window.sessionStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          form?: Partial<FormState>;
          stamped?: unknown;
          step?: unknown;
        };
        if (parsed && parsed.form && typeof parsed.form === "object") {
          const merged: FormState = { ...initialForm, ...parsed.form };
          if (isDraftMeaningful(merged)) {
            setForm(merged);
            if (typeof parsed.stamped === "boolean") setStamped(parsed.stamped);
            if (parsed.step === 1 || parsed.step === 2 || parsed.step === 3) setStep(parsed.step);
            setDraftRestored(true);
          }
        }
      }
    } catch {
      /* ignore malformed draft */
    }
    setDraftHydrated(true);
  }, [draftKey]);

  // Debounced auto-save draft while typing so accidental reloads do not lose work.
  useEffect(() => {
    if (!draftHydrated || typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      try {
        if (isDraftMeaningful(form)) {
          window.sessionStorage.setItem(draftKey, JSON.stringify({ form, stamped, step }));
        } else {
          window.sessionStorage.removeItem(draftKey);
        }
      } catch {
        /* ignore quota errors */
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [draftHydrated, draftKey, form, stamped, step]);

  const detected = useMemo(() => detectSchedule(form.brand_name), [form.brand_name]);
  const matchedStockSummary = useMemo(() => {
    const key = form.brand_name.trim().toLowerCase();
    if (!key) return null;
    const book = buildMedicineBooks(registers.h1Entries, h1Stock.purchases, h1Stock.items).find(
      (b) => b.drug_key === key
    );
    if (!book || !book.has_stock_record) return null;
    return {
      opening_qty: book.total_added,
      sold_qty: book.total_sold,
      remaining_qty: book.final_stock,
      unit: book.unit,
    };
  }, [h1Stock.items, h1Stock.purchases, form.brand_name, registers.h1Entries]);
  const parsedYear = form.supply_date ? new Date(form.supply_date + "T00:00:00").getFullYear() : NaN;
  const year = Number.isFinite(parsedYear) ? parsedYear : new Date().getFullYear();
  const nextSerial = registers.nextSerial(year);
  const doctorHits = useMemo(() => {
    const exact = registers.h1Entries.some(
      (e) =>
        e.prescriber_name.trim().toLowerCase() === form.prescriber_name.trim().toLowerCase() &&
        (e.prescriber_reg_no ?? "").trim().toLowerCase() === form.prescriber_reg_no.trim().toLowerCase() &&
        e.prescriber_address.trim().toLowerCase() === form.prescriber_address.trim().toLowerCase()
    );
    return exact && form.prescriber_name.trim() ? [] : doctorSuggestions(registers.h1Entries, form.prescriber_name);
  }, [form.prescriber_name, form.prescriber_reg_no, form.prescriber_address, registers.h1Entries]);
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

  const mfrOptions = useMemo(() => {
    const seen = new Set<string>();
    for (const e of registers.h1Entries) {
      const m = (e.manufacturer ?? "").trim();
      if (m) seen.add(m);
    }
    return Array.from(seen).slice(0, 20);
  }, [registers.h1Entries]);

  const batchOptions = useMemo(() => {
    const target = form.brand_name.trim().toLowerCase();
    const seen = new Set<string>();
    for (const e of registers.h1Entries) {
      const b = (e.batch_no ?? "").trim();
      if (!b) continue;
      if (!target || e.brand_name.trim().toLowerCase().includes(target)) seen.add(b);
    }
    for (const p of h1Stock.purchases) {
      const b = (p.batch_no ?? "").trim();
      if (!b) continue;
      if (!target || p.drug_name.trim().toLowerCase().includes(target)) seen.add(b);
    }
    return Array.from(seen).slice(0, 20);
  }, [registers.h1Entries, h1Stock.purchases, form.brand_name]);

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
    2: ["prescriber_name", "prescriber_address", "patient_name", "patient_address"],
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
    if (keys.includes("expiry_month") && form.expiry_month && !/^\d{4}-\d{2}$/.test(form.expiry_month)) {
      next.expiry_month = "Select both month and year";
    }
    if (keys.includes("qty_supplied") && form.qty_supplied) {
      const qNum = Number(form.qty_supplied);
      if (!Number.isFinite(qNum) || qNum <= 0 || !Number.isInteger(qNum)) {
        next.qty_supplied = "Enter a whole number greater than 0";
      }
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

  const focusFirstInvalid = (errs: Partial<Record<keyof FormState, string>>, orderedKeys: Array<keyof FormState>) => {
    const firstKey = orderedKeys.find((k) => errs[k]);
    const id = firstKey ? FIELD_INPUT_ID[firstKey] : undefined;
    if (!id) return;
    window.setTimeout(() => {
      document.getElementById(id)?.focus();
    }, 50);
  };

  const validate = () => {
    const errs = validateFields(REQUIRED);
    if (Object.keys(errs).length > 0) {
      const hasStep1 = STEP_FIELDS[1].some((k) => errs[k]);
      const targetStep = hasStep1 ? 1 : 2;
      setStep(targetStep);
      focusFirstInvalid(errs, STEP_FIELDS[targetStep]);
      return false;
    }
    return true;
  };

  const goNext = () => {
    if (step === 1) {
      const errs = validateFields(STEP_FIELDS[1]);
      if (Object.keys(errs).length > 0) {
        toast.error("Please fill all medicine details first.");
        focusFirstInvalid(errs, STEP_FIELDS[1]);
        return;
      }
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (step === 2) {
      const errs = validateFields(STEP_FIELDS[2]);
      if (Object.keys(errs).length > 0) {
        toast.error("Please fill doctor and patient details.");
        focusFirstInvalid(errs, STEP_FIELDS[2]);
        return;
      }
      setStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const save = async (mode: "close" | "same_drug" | "same_rx") => {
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
        prescription_id: null,
      };
      const saved = await registers.addH1Entry(values);
      clearDraft();
      toast.success(`Entry saved — Serial ${saved.serial_no}`);
      if (mode === "same_rx") {
        // Keep doctor, patient, date and bill for the next medicine on the same prescription.
        setForm((prev) => ({
          ...initialForm,
          supply_date: prev.supply_date,
          bill_no: prev.bill_no,
          prescriber_name: prev.prescriber_name,
          prescriber_address: prev.prescriber_address,
          prescriber_reg_no: prev.prescriber_reg_no,
          patient_name: prev.patient_name,
          patient_address: prev.patient_address,
        }));
        setStep(1);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (mode === "same_drug") {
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

  return (
    <main className="mx-auto w-full max-w-4xl p-4 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("entryTitle")}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{t("entrySubtitle")}</p>
        </div>
        <Badge variant="outline" className="border-slate-300 bg-[#FFFDF7] px-2.5 py-1 font-mono text-xs font-bold text-[#1B3A6B]">
          (a) {nextSerial}
        </Badge>
      </div>

      {/* 3-Step progress tabs */}
      <div className="mb-5 grid grid-cols-3 gap-2">
        {[
          { n: 1 as const, label: t("entryStep1") },
          { n: 2 as const, label: t("entryStep2") },
          { n: 3 as const, label: t("entryStep3") },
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

      {draftRestored && (
        <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-300 bg-teal-50 px-3.5 py-2.5 text-sm text-teal-900">
          <span>{t("entryDraftRestored")}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 border-teal-400 bg-white text-xs text-teal-900 hover:bg-teal-100"
            onClick={() => {
              clearDraft();
              setForm({ ...initialForm, supply_date: localIsoDate() });
              setErrors({});
              setStamped(true);
              setStep(1);
            }}
          >
            {t("entryDiscardDraft")}
          </Button>
        </div>
      )}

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
          <Card className="border-slate-300/90 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">(e) · (b)</span>
                {t("lblDrug")} &amp; {t("lblQty")}
              </CardTitle>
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
                  onFocus={() => setShowDrugMenu(true)}
                  onBlur={() => setTimeout(() => setShowDrugMenu(false), 150)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setShowDrugMenu(false);
                  }}
                  onChange={(e) => {
                    setShowDrugMenu(true);
                    set("brand_name")(e);
                  }}
                  autoComplete="off"
                />
                {showDrugMenu && suggestions.length > 0 && form.brand_name.trim() && (
                  <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-56 overflow-y-auto rounded-lg border bg-popover shadow-lg">
                    {suggestions.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-muted"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          const rememberedMfr = lastManufacturerForDrug(registers.h1Entries, d.name);
                          setForm((f) => ({
                            ...f,
                            brand_name: d.name,
                            manufacturer: f.manufacturer.trim() ? f.manufacturer : (rememberedMfr ?? f.manufacturer),
                          }));
                          setErrors((er) => ({
                            ...er,
                            brand_name: undefined,
                            ...(rememberedMfr ? { manufacturer: undefined } : {}),
                          }));
                          setShowDrugMenu(false);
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
                  <div className="mt-1.5">
                    <UnitSelect
                      id="unit"
                      pharmacyId={currentPharmacy?.id}
                      canManage={canWrite}
                      value={form.unit}
                      onChange={(next) => setForm((f) => ({ ...f, unit: next }))}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="date">{t("lblDate")} <span className="text-destructive">*</span></Label>
                  <Input id="date" type="date" className={`mt-1.5 ${errors.supply_date ? "border-destructive" : ""}`} value={form.supply_date} onChange={set("supply_date")} />
                  <QuickDateChips value={form.supply_date} onChange={(d) => setForm((f) => ({ ...f, supply_date: d }))} />
                  {fieldError("supply_date")}
                </div>
                <div>
                  <Label htmlFor="bill">{t("lblBill")}</Label>
                  <Input id="bill" className="mt-1.5" placeholder="B-4821" value={form.bill_no} onChange={set("bill_no")} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-300/90 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">(f)</span>
                {t("lblManufacturer")}, {t("lblBatch")} &amp; {t("lblExpiry")}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="mfr">{t("lblManufacturer")} <span className="text-destructive">*</span></Label>
                <Input id="mfr" list="entry-mfr-list" className={`mt-1.5 ${errors.manufacturer ? "border-destructive" : ""}`} placeholder="e.g. Cipla, Sun Pharma" value={form.manufacturer} onChange={set("manufacturer")} />
                <datalist id="entry-mfr-list">
                  {mfrOptions.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
                {fieldError("manufacturer")}
              </div>
              <div>
                <Label htmlFor="batch">{t("lblBatch")} <span className="text-destructive">*</span></Label>
                <Input id="batch" list="entry-batch-list" className={`mt-1.5 font-mono ${errors.batch_no ? "border-destructive" : ""}`} placeholder="e.g. CP26-08" value={form.batch_no} onChange={set("batch_no")} />
                <datalist id="entry-batch-list">
                  {batchOptions.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
                {fieldError("batch_no")}
              </div>
              <div>
                <Label htmlFor="expiry-mm">{t("lblExpiry")} <span className="text-destructive">*</span></Label>
                {(() => {
                  const [expY = "", expM = ""] = (form.expiry_month || "").split("-");
                  const baseYear = new Date().getFullYear();
                  const years = Array.from({ length: 11 }, (_, i) => String(baseYear + i));
                  const months = [
                    { v: "01", l: "01 · Jan" }, { v: "02", l: "02 · Feb" }, { v: "03", l: "03 · Mar" },
                    { v: "04", l: "04 · Apr" }, { v: "05", l: "05 · May" }, { v: "06", l: "06 · Jun" },
                    { v: "07", l: "07 · Jul" }, { v: "08", l: "08 · Aug" }, { v: "09", l: "09 · Sep" },
                    { v: "10", l: "10 · Oct" }, { v: "11", l: "11 · Nov" }, { v: "12", l: "12 · Dec" },
                  ];
                  const updateExp = (nextY: string, nextM: string) => {
                    setForm((f) => ({ ...f, expiry_month: nextY && nextM ? `${nextY}-${nextM}` : nextY ? `${nextY}-` : nextM ? `-${nextM}` : "" }));
                    setErrors((er) => ({ ...er, expiry_month: undefined }));
                  };
                  return (
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      <select
                        id="expiry-mm"
                        aria-label="Expiry month"
                        className={`h-10 w-full rounded-md border bg-background px-2 text-sm ${errors.expiry_month ? "border-destructive" : ""}`}
                        value={expM}
                        onChange={(e) => updateExp(expY, e.target.value)}
                      >
                        <option value="">Month</option>
                        {months.map((m) => (
                          <option key={m.v} value={m.v}>{m.l}</option>
                        ))}
                      </select>
                      <select
                        id="expiry-yy"
                        aria-label="Expiry year"
                        className={`h-10 w-full rounded-md border bg-background px-2 text-sm ${errors.expiry_month ? "border-destructive" : ""}`}
                        value={expY}
                        onChange={(e) => updateExp(e.target.value, expM)}
                      >
                        <option value="">Year</option>
                        {years.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  );
                })()}
                {fieldError("expiry_month")}
              </div>
              {matchedStockSummary && (
                <div className="sm:col-span-3">
                  {(() => {
                    const saleQty = Number(form.qty_supplied) || 0;
                    const afterSale = matchedStockSummary.remaining_qty - saleQty;
                    const isLow = afterSale < 0;
                    return (
                      <div
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                          isLow
                            ? "border-rose-300 bg-rose-50 text-rose-800"
                            : "border-teal-200 bg-teal-50/70 text-teal-900"
                        }`}
                      >
                        <span>
                          Opening <strong>{matchedStockSummary.opening_qty}</strong> · Sold{" "}
                          <strong>{matchedStockSummary.sold_qty}</strong> · Available{" "}
                          <strong>{matchedStockSummary.remaining_qty} {matchedStockSummary.unit}</strong>
                        </span>
                        {saleQty > 0 && (
                          <span className="font-bold">
                            After this sale: {afterSale} {matchedStockSummary.unit}
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* STEP 2 — Doctor & Patient */}
        <div className={step === 2 ? "space-y-4" : "hidden"}>
          <Card className="border-slate-300/90 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">(c)</span>
                {t("doctorCardTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="prescriber">{t("lblPrescriberName")} <span className="text-destructive">*</span></Label>
                <Input id="prescriber" className={`mt-1.5 ${errors.prescriber_name ? "border-destructive" : ""}`} placeholder="e.g. Dr. A. Sharma" value={form.prescriber_name} onChange={set("prescriber_name")} autoComplete="off" />
                {fieldError("prescriber_name")}
                {doctorHits.length > 0 && (
                  <div className="mt-2 overflow-hidden rounded-lg border bg-muted/30">
                    <p className="px-3 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t("prevDoctorsHint")}</p>
                    {doctorHits.map((doc) => (
                      <button
                        key={`${doc.prescriber_name}|${doc.prescriber_reg_no}`}
                        type="button"
                        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted"
                        onClick={() => {
                          setForm((f) => ({
                            ...f,
                            prescriber_name: doc.prescriber_name,
                            prescriber_reg_no: doc.prescriber_reg_no,
                            prescriber_address: doc.prescriber_address,
                          }));
                          setErrors((er) => ({
                            ...er,
                            prescriber_name: undefined,
                            prescriber_reg_no: undefined,
                            prescriber_address: undefined,
                          }));
                        }}
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{doc.prescriber_name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {doc.prescriber_reg_no || "No reg. no."} · {doc.prescriber_address}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">{doc.count}x</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="regno">
                  {t("lblPrescriberReg")}{" "}
                  <span className="text-[11px] font-normal text-muted-foreground">(Optional)</span>
                </Label>
                <Input id="regno" className={`mt-1.5 ${errors.prescriber_reg_no ? "border-destructive" : ""}`} placeholder="UPMC-45231 (optional)" value={form.prescriber_reg_no} onChange={set("prescriber_reg_no")} />
                {fieldError("prescriber_reg_no")}
              </div>
              <div>
                <Label htmlFor="paddr">
                  {t("lblPrescriberAddress")}{" "}
                  <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input id="paddr" className="mt-1.5" placeholder="e.g. City Clinic, Bareilly (optional)" value={form.prescriber_address} onChange={set("prescriber_address")} />
                {!form.prescriber_address.trim() && (
                  <p className="mt-1 text-[11px] text-amber-700">
                    Rule 65(3)(1)(c): Prescriber address is recommended for Drug Inspector prints.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-300/90 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">(d)</span>
                {t("patientCardTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="patient">{t("lblPatientName")} <span className="text-destructive">*</span></Label>
                <Input id="patient" className={`mt-1.5 ${errors.patient_name ? "border-destructive" : ""}`} placeholder="e.g. Amit Verma" value={form.patient_name} onChange={set("patient_name")} autoComplete="off" />
                {fieldError("patient_name")}
                {patientHits.length > 0 && (
                  <div className="mt-2 overflow-hidden rounded-lg border bg-muted/30">
                    <p className="px-3 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t("prevPatientsHint")}</p>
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
                <Label htmlFor="pataddr">
                  {t("lblPatientAddress")}{" "}
                  <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input id="pataddr" className="mt-1.5" placeholder="e.g. 15 Civil Lines, Bareilly (optional)" value={form.patient_address} onChange={set("patient_address")} />
                {!form.patient_address.trim() && (
                  <p className="mt-1 text-[11px] text-amber-700">
                    Rule 65(3)(1)(d): Patient address is recommended for Drug Inspector prints.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* STEP 3 — Review & Save */}
        <div className={step === 3 ? "space-y-4" : "hidden"}>
          <Card className="border-slate-300/90 bg-[#FFFDF7] shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                <CheckCircle2 className="h-5 w-5 text-teal-700" /> {t("readyToSave")}
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">(g)</span>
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
                <span className="font-mono text-xs">{retentionUntil(form.supply_date || localIsoDate(), 3)}</span>
              </div>
              <label className="mt-2 flex cursor-pointer items-start gap-3 rounded-lg border bg-white p-3">
                <input type="checkbox" checked={stamped} onChange={(e) => setStamped(e.target.checked)} className="mt-0.5 h-5 w-5 accent-teal-700" />
                <span>
                  <span className="block text-sm font-semibold">{t("serialStamped")}</span>
                  <span className="block text-xs text-muted-foreground">{t("serialStampedNote")}</span>
                </span>
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
                <p className="text-xs text-muted-foreground">
                  Pharmacist: <strong>{currentUser?.full_name ?? "Pharmacist"}</strong> · {t("signatureNote")}
                </p>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  disabled={saving || isReadOnly}
                  onClick={() => save("same_drug")}
                >
                  {t("saveAndNextPatient")}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Step navigation / Save bar (inline so it never covers Step 3 summary) */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3 shadow-sm">
        <div className="flex gap-2">
          {step === 1 ? (
            <Button variant="outline" onClick={() => router.push("/h1-register")}>{t("cancel")}</Button>
          ) : (
            <Button variant="outline" onClick={() => setStep((s) => (s === 3 ? 2 : 1))}>{t("backBtn")}</Button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {step < 3 ? (
            <Button onClick={goNext} className="px-6">{t("nextBtn")}</Button>
          ) : (
            <>
              <Button variant="secondary" disabled={saving || isReadOnly} onClick={() => save("same_rx")}>
                {t("saveAndSameRx")}
              </Button>
              <Button disabled={saving || isReadOnly} onClick={() => save("close")} className="px-6">
                {saving ? "…" : t("saveEntry")}
              </Button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
