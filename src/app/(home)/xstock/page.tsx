"use client";

import { localIsoDate } from "@/lib/local-date";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, PlusCircle, Printer } from "lucide-react";
import { can } from "@/lib/roles";
import toast from "react-hot-toast";
import useAuth from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import { useRegisters, type NewXEntry } from "@/hooks/useRegisters";
import UnitSelect from "@/components/deeph1x/unit-select";
import QuickDateChips from "@/components/deeph1x/quick-date-chips";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface XForm {
  txn_date: string;
  drug_name: string;
  manufacturer: string;
  qty_received: string;
  supplier_name: string;
  supplier_address: string;
  supplier_licence_no: string;
  qty_supplied: string;
  patient_name: string;
  patient_address: string;
  prescription_ref: string;
  written_order_ref: string;
  batch_no: string;
  bill_no: string;
  bill_date: string;
}

const initialForm: XForm = {
  txn_date: localIsoDate(),
  drug_name: "",
  manufacturer: "",
  qty_received: "",
  supplier_name: "",
  supplier_address: "",
  supplier_licence_no: "",
  qty_supplied: "",
  patient_name: "",
  patient_address: "",
  prescription_ref: "",
  written_order_ref: "",
  batch_no: "",
  bill_no: "",
  bill_date: localIsoDate(),
};

export default function XStockPage() {
  const router = useRouter();
  const { currentPharmacy, currentUser, role, loading: authLoading } = useAuth();
  const canWrite = can(role, "register.write");
  const isReadOnly = !authLoading && !canWrite;
  const { t } = useLanguage();
  const registers = useRegisters(currentPharmacy?.id, role);
  const [xUnit, setXUnit] = useState("Tabs / Capsules");
  const [selectedDrug, setSelectedDrug] = useState<string>("");
  const [type, setType] = useState<"received" | "supplied">("received");
  const [supplyType, setSupplyType] = useState<"retail" | "written_order">("retail");
  const [rxDuplicateRetained, setRxDuplicateRetained] = useState(true);
  const [repeatDispensed, setRepeatDispensed] = useState(false);
  const [repeatAuthorised, setRepeatAuthorised] = useState(false);
  const [writtenOrderRetained, setWrittenOrderRetained] = useState(true);
  const [form, setForm] = useState<XForm>(initialForm);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const drugNames = useMemo(
    () => Array.from(new Set(registers.xEntries.map((e) => e.drug_name))),
    [registers.xEntries]
  );
  const xDrugOptions = useMemo(
    () =>
      Array.from(
        new Set([
          ...drugNames,
          ...registers.drugs.filter((d) => d.schedule === "X").map((d) => d.name),
        ])
      ).sort(),
    [drugNames, registers.drugs]
  );
  const activeDrug = drugNames.includes(selectedDrug) ? selectedDrug : (drugNames[0] ?? "");
  const rows = useMemo(
    () => (activeDrug ? registers.xEntries.filter((e) => e.drug_name === activeDrug) : []),
    [registers.xEntries, activeDrug]
  );
  const balance = activeDrug
    ? registers.balanceFor(activeDrug)
    : { opening: 0, received: 0, supplied: 0, closing: 0 };

  // Running balance in chronological order.
  const ledger = useMemo(() => {
    let running = 0;
    return [...rows].reverse().map((r) => {
      if (r.entry_type === "received") running += r.qty_received ?? 0;
      else running -= r.qty_supplied ?? 0;
      return { row: r, balance: running };
    });
  }, [rows]);

  const set = (key: keyof XForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async () => {
    const cleanDrug = form.drug_name.trim();
    if (!cleanDrug) {
      toast.error("Please enter or choose a Schedule X medicine name.");
      return;
    }
    setSaving(true);
    try {
      const values: NewXEntry = {
        drug_name: cleanDrug,
        entry_type: type,
        txn_date: form.txn_date,
        manufacturer: form.manufacturer || null,
        batch_no: form.batch_no || null,
        bill_no: form.bill_no || null,
        bill_date: form.bill_date || null,
        pharmacist_id: currentUser?.id ?? null,
        ...(type === "received"
          ? {
              qty_received: Number(form.qty_received) || 0,
              supplier_name: form.supplier_name || null,
              supplier_address: form.supplier_address || null,
              supplier_licence_no: form.supplier_licence_no || null,
            }
          : {
              qty_supplied: Number(form.qty_supplied) || 0,
              patient_name: form.patient_name || null,
              patient_address: form.patient_address || null,
              prescription_ref: supplyType === "retail" ? form.prescription_ref || null : null,
              rx_duplicate_retained: supplyType === "retail" ? (rxDuplicateRetained ? 1 : 0) : null,
              supply_type: supplyType,
              written_order_ref: supplyType === "written_order" ? form.written_order_ref || null : null,
              written_order_retained: supplyType === "written_order" ? (writtenOrderRetained ? 1 : 0) : null,
              repeat_dispensed: supplyType === "retail" ? (repeatDispensed ? 1 : 0) : 0,
              repeat_authorised: supplyType === "retail" ? (repeatAuthorised ? 1 : 0) : 0,
            }),
      };
      await registers.addXEntry(values);
      toast.success(`Schedule X entry recorded — ${cleanDrug}`);
      setSelectedDrug(cleanDrug);
      setForm(initialForm);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="p-4 md:p-6">
      {isReadOnly && (
        <div role="status" className="mb-6 flex items-start gap-3 rounded-lg border border-amber-300 border-l-4 border-l-amber-600 bg-amber-50 p-3.5 text-sm text-amber-900">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <p><strong>View only.</strong> Only a Registered Pharmacist or Owner can record Schedule X stock.</p>
        </div>
      )}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("xTitle")}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
            {t("xSubtitle")}
            <Badge variant="outline">Rule 65(21)</Badge>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push("/print?type=x")}>
            <Printer className="mr-2 h-4 w-4" /> {t("xPrintPages")}
          </Button>
          <Button
            onClick={() => {
              setShowForm(true);
              setTimeout(() => document.getElementById("xEntryForm")?.scrollIntoView({ behavior: "smooth" }), 50);
            }}
          >
            <PlusCircle className="mr-2 h-4 w-4" /> {t("xAddEntry")}
          </Button>
        </div>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-lg border border-green-200 border-l-4 border-l-green-600 bg-green-50 p-3.5 text-sm text-green-900">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
        <p>
          <strong>Lock &amp; key storage (Rule 65(12)):</strong> Store Schedule X medicines in a locked cupboard and keep duplicate prescriptions for 2 years.
        </p>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {drugNames.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setSelectedDrug(d)}
            className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${
              activeDrug === d ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-muted-foreground/40"
            }`}
          >
            {d} <Badge variant={activeDrug === d ? "secondary" : "destructive"}>X</Badge>
            <span className="font-mono text-xs">{registers.balanceFor(d).closing}</span>
          </button>
        ))}
        {drugNames.length === 0 && (
          <p className="text-sm text-muted-foreground">{t("xNoEntries")}</p>
        )}
      </div>

      <div className="mb-4 flex overflow-hidden rounded-lg border bg-card">
        {[
          [t("xOpening"), "0"],
          [t("xReceived"), String(balance.received)],
          [t("xSupplied"), String(balance.supplied)],
        ].map(([label, value]) => (
          <div key={label} className="flex-1 border-r px-4 py-3 last:border-r-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
            <p className="text-xl font-extrabold tabular-nums">{value}</p>
          </div>
        ))}
        <div className="flex-1 bg-primary px-4 py-3 text-primary-foreground">
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">{t("xClosing")}</p>
          <p className="text-xl font-extrabold tabular-nums">{balance.closing}</p>
        </div>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <Table className="min-w-[780px]">
            <TableHeader>
              <TableRow>
                <TableHead>Date <span className="text-[10px] font-normal text-muted-foreground">(i)</span></TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Batch / Lot <span className="text-[10px] font-normal text-muted-foreground">(vi)</span></TableHead>
                <TableHead>Supplier / Patient <span className="text-[10px] font-normal text-muted-foreground">(ii/vii)</span></TableHead>
                <TableHead>Rx Ref. <span className="text-[10px] font-normal text-muted-foreground">(viii)</span></TableHead>
                <TableHead>Bill <span className="text-[10px] font-normal text-muted-foreground">(ix)</span></TableHead>
                <TableHead>Rx Copy</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledger.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="py-8 text-center text-muted-foreground">
                    {activeDrug ? "No entries for this medicine yet." : "Add your first Schedule X entry below."}
                  </TableCell>
                </TableRow>
              )}
              {ledger.map(({ row: r, balance: bal }) => (
                <TableRow key={r.id}>
                  <TableCell>{r.txn_date}</TableCell>
                  <TableCell>
                    <Badge variant={r.entry_type === "received" ? "default" : "destructive"}>
                      {r.entry_type === "received" ? "Received" : "Supplied"}
                    </Badge>
                    {r.supply_type === "written_order" && (
                      <Badge variant="outline" className="ml-1" title="Rule 65(9)(b)">Written Order</Badge>
                    )}
                    {r.repeat_dispensed === 1 && (
                      <Badge variant="secondary" className="ml-1" title="Rule 65(11)">Repeat</Badge>
                    )}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {r.entry_type === "received" ? `+${r.qty_received ?? 0}` : `−${r.qty_supplied ?? 0}`}
                  </TableCell>
                  <TableCell className="font-bold tabular-nums">{bal}</TableCell>
                  <TableCell className="font-mono text-xs">{r.batch_no ?? "—"}</TableCell>
                  <TableCell>
                    {r.entry_type === "received" ? (
                      <>
                        {r.supplier_name}
                        <span className="block text-xs text-muted-foreground">{r.supplier_licence_no ?? ""}</span>
                      </>
                    ) : (
                      <>
                        {r.patient_name}
                        <span className="block text-xs text-muted-foreground">{r.patient_address ?? ""}</span>
                      </>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{r.prescription_ref ?? "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{r.bill_no ?? "—"}</TableCell>
                  <TableCell>
                    {r.entry_type === "supplied" ? (
                      <Badge variant="secondary" className="text-green-700">Retained 2 yrs</Badge>
                    ) : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {(showForm || drugNames.length === 0) && (
      <Card id="xEntryForm" className="mt-4">
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle className="flex flex-wrap items-center gap-2">
                <PlusCircle className="h-5 w-5 text-primary" />
                {t("xFormTitle")} <Badge variant="outline">Rule 65(21)(b)</Badge>
              </CardTitle>
              <CardDescription className="mt-1">
                Record purchases under Received and sales under Supplied. Selling more than available stock is blocked automatically.
              </CardDescription>
            </div>
            {drugNames.length > 0 && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowForm(false)}>
                Hide
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex w-full overflow-hidden rounded-lg border sm:max-w-md">
            <button
              type="button"
              onClick={() => setType("received")}
              className={`flex-1 px-4 py-2.5 text-sm font-semibold ${type === "received" ? "bg-primary text-primary-foreground" : "bg-background"}`}
            >
              {t("xReceivedBtn")}
            </button>
            <button
              type="button"
              onClick={() => setType("supplied")}
              className={`flex-1 border-l px-4 py-2.5 text-sm font-semibold ${type === "supplied" ? "bg-primary text-primary-foreground" : "bg-background"}`}
            >
              {t("xSuppliedBtn")}
            </button>
          </div>

          <div>
            <p className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
              1. Medicine &amp; Date
              <span className="text-[11px] font-normal text-muted-foreground">Rule 65(21) (i), (iii)</span>
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label htmlFor="xDate">{t("xDate")} <span className="text-destructive">*</span></Label>
                <Input id="xDate" type="date" className="mt-1.5" value={form.txn_date} onChange={set("txn_date")} />
                <QuickDateChips value={form.txn_date} onChange={(d) => setForm((f) => ({ ...f, txn_date: d }))} />
              </div>
              <div>
                <Label htmlFor="xDrug">{t("xDrugName")} <span className="text-destructive">*</span></Label>
                <Input
                  id="xDrug"
                  list="xDrugList"
                  className="mt-1.5"
                  placeholder="Choose or type Schedule X drug"
                  value={form.drug_name}
                  onChange={(e) => {
                    const val = e.target.value;
                    const match = registers.xEntries.find(
                      (r) => r.drug_name.trim().toLowerCase() === val.trim().toLowerCase() && (r.manufacturer ?? "").trim()
                    );
                    setForm((f) => ({
                      ...f,
                      drug_name: val,
                      manufacturer: f.manufacturer.trim() ? f.manufacturer : (match?.manufacturer ?? f.manufacturer),
                    }));
                  }}
                />
                <datalist id="xDrugList">
                  {xDrugOptions.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </div>
              <div>
                <Label htmlFor="xMfr">{t("lblManufacturer")} <span className="text-destructive">*</span></Label>
                <Input id="xMfr" className="mt-1.5" placeholder="e.g. Sun Pharma" value={form.manufacturer} onChange={set("manufacturer")} />
              </div>
              <div>
                <Label htmlFor="xUnit">Unit (Custom)</Label>
                <div className="mt-1.5">
                  <UnitSelect
                    id="xUnit"
                    pharmacyId={currentPharmacy?.id}
                    value={xUnit}
                    onChange={setXUnit}
                  />
                </div>
              </div>
            </div>
          </div>

          {type === "received" && (
            <div>
              <p className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
                2. Purchase Details (Supplier)
                <span className="text-[11px] font-normal text-muted-foreground">Rule 65(21) (ii)</span>
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="xQtyRec">{t("xQtyRec")} <span className="text-destructive">*</span></Label>
                  <Input id="xQtyRec" type="number" min={1} className="mt-1.5" value={form.qty_received} onChange={set("qty_received")} />
                </div>
                <div>
                  <Label htmlFor="xSup">
                    {t("xSupplierName")}{" "}
                    <span className="text-[11px] font-normal text-muted-foreground">(Optional)</span>
                  </Label>
                  <Input id="xSup" className="mt-1.5" value={form.supplier_name} onChange={set("supplier_name")} />
                </div>
                <div>
                  <Label htmlFor="xSupLic">
                    {t("xSupplierLic")}{" "}
                    <span className="text-[11px] font-normal text-muted-foreground">(Optional)</span>
                  </Label>
                  <Input id="xSupLic" className="mt-1.5" value={form.supplier_licence_no} onChange={set("supplier_licence_no")} />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="xSupAddr">
                    {t("xSupplierAddr")}{" "}
                    <span className="text-[11px] font-normal text-muted-foreground">(Optional)</span>
                  </Label>
                  <Input id="xSupAddr" className="mt-1.5" value={form.supplier_address} onChange={set("supplier_address")} />
                </div>
              </div>
            </div>
          )}

          {type === "supplied" && (
            <div>
              <p className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
                2. Sale Details (Patient &amp; Rx)
                <span className="text-[11px] font-normal text-muted-foreground">Rule 65(21) (iv), (vii), (viii)</span>
              </p>
              <div className="mb-4 grid w-full gap-2 sm:max-w-xl sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setSupplyType("retail")}
                  className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    supplyType === "retail" ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-muted-foreground/40"
                  }`}
                >
                  <span className="block text-sm font-semibold">{t("xRetail")}</span>
                  <span className={`block text-[11px] ${supplyType === "retail" ? "opacity-80" : "text-muted-foreground"}`}>
                    Patient prescription · duplicate 2 yrs
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSupplyType("written_order")}
                  className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    supplyType === "written_order" ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-muted-foreground/40"
                  }`}
                >
                  <span className="block text-sm font-semibold">{t("xWrittenOrder")}</span>
                  <span className={`block text-[11px] ${supplyType === "written_order" ? "opacity-80" : "text-muted-foreground"}`}>
                    RMP · hospital · nursing home order
                  </span>
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="xQtySup">Quantity Supplied <span className="text-destructive">*</span></Label>
                  <Input id="xQtySup" type="number" min={1} className="mt-1.5" value={form.qty_supplied} onChange={set("qty_supplied")} />
                </div>
                <div>
                  <Label htmlFor="xPatient">
                    {supplyType === "retail" ? "Patient / Purchaser Name" : "Institution / Purchaser Name"} <span className="text-destructive">*</span>
                  </Label>
                  <Input id="xPatient" className="mt-1.5" value={form.patient_name} onChange={set("patient_name")} />
                </div>
                {supplyType === "retail" ? (
                  <div>
                    <Label htmlFor="xRx">Prescription Reference No. <span className="text-destructive">*</span></Label>
                    <Input id="xRx" className="mt-1.5" placeholder="Rx-2291" value={form.prescription_ref} onChange={set("prescription_ref")} />
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="xWoRef">Written Order Reference <span className="text-destructive">*</span></Label>
                    <Input id="xWoRef" className="mt-1.5" placeholder="WO-2026-118" value={form.written_order_ref} onChange={set("written_order_ref")} />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <Label htmlFor="xPatAddr">Patient / Purchaser Address <span className="text-destructive">*</span></Label>
                  <Input id="xPatAddr" className="mt-1.5" value={form.patient_address} onChange={set("patient_address")} />
                </div>
              </div>
              {supplyType === "retail" ? (
                <>
                  <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-lg border bg-muted/20 p-3.5">
                    <input type="checkbox" checked={rxDuplicateRetained} onChange={(e) => setRxDuplicateRetained(e.target.checked)} className="mt-0.5 h-5 w-5 accent-teal-700" />
                    <span>
                      <span className="block text-sm font-semibold">Duplicate prescription copy retained (2 years)</span>
                      <span className="block text-xs text-muted-foreground">Rule 65(9)(a)</span>
                    </span>
                  </label>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border bg-muted/20 px-3.5 py-3">
                      <input type="checkbox" checked={repeatDispensed} onChange={(e) => setRepeatDispensed(e.target.checked)} className="h-5 w-5 accent-teal-700" />
                      <span className="text-sm font-semibold">Repeat dispensing <span className="font-normal text-muted-foreground">(Rule 65(11))</span></span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border bg-muted/20 px-3.5 py-3">
                      <input type="checkbox" checked={repeatAuthorised} onChange={(e) => setRepeatAuthorised(e.target.checked)} className="h-5 w-5 accent-teal-700" />
                      <span className="text-sm font-semibold">Authorized by doctor</span>
                    </label>
                  </div>
                  {repeatDispensed && !repeatAuthorised && (
                    <p className="mt-2 text-sm font-medium text-destructive">
                      Repeat dispensing requires doctor authorization — saving is blocked without it.
                    </p>
                  )}
                </>
              ) : (
                <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-lg border bg-muted/20 p-3.5">
                  <input type="checkbox" checked={writtenOrderRetained} onChange={(e) => setWrittenOrderRetained(e.target.checked)} className="mt-0.5 h-5 w-5 accent-teal-700" />
                  <span>
                    <span className="block text-sm font-semibold">Signed written order retained (2 years)</span>
                    <span className="block text-xs text-muted-foreground">Rule 65(9)(b): required for hospital, clinic, or RMP supply.</span>
                  </span>
                </label>
              )}
            </div>
          )}

          <div>
            <p className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
              3. Batch &amp; Bill
              <span className="text-[11px] font-normal text-muted-foreground">Rule 65(21) (vi), (ix), (x)</span>
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="xBatch">{t("xBatch")} <span className="text-destructive">*</span></Label>
                <Input id="xBatch" className="mt-1.5" value={form.batch_no} onChange={set("batch_no")} />
              </div>
              <div>
                <Label htmlFor="xBill">{t("xBill")} <span className="text-destructive">*</span></Label>
                <Input id="xBill" className="mt-1.5" value={form.bill_no} onChange={set("bill_no")} />
              </div>
              <div>
                <Label htmlFor="xBillDate">{t("xBillDate")} <span className="text-destructive">*</span></Label>
                <Input id="xBillDate" type="date" className="mt-1.5" value={form.bill_date} onChange={set("bill_date")} />
                <QuickDateChips value={form.bill_date} onChange={(d) => setForm((f) => ({ ...f, bill_date: d }))} />
              </div>
            </div>
          </div>

          <Button disabled={saving || isReadOnly} onClick={save} className="sm:max-w-xs">
            {saving ? t("xRecording") : t("xRecordEntry")}
          </Button>
        </CardContent>
      </Card>
      )}
    </main>
  );
}
