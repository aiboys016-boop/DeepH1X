"use client";

import { useEffect, useMemo, useState } from "react";
import { localIsoDate, monthStartIsoDate } from "@/lib/local-date";
import { useRouter } from "next/navigation";
import { AlertTriangle, FileText, Printer, RefreshCw, Upload } from "lucide-react";
import toast from "react-hot-toast";
import useAuth from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import { useRegisters } from "@/hooks/useRegisters";
import { formatEntryTime } from "@/lib/register-checks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function RegisterPage() {
  const router = useRouter();
  const { currentPharmacy } = useAuth();
  const { t } = useLanguage();
  const registers = useRegisters(currentPharmacy?.id);
  const [from, setFrom] = useState(() => monthStartIsoDate());
  const [to, setTo] = useState(() => localIsoDate());
  const [drug, setDrug] = useState("All drugs");
  const [query, setQuery] = useState("");

  const viewRxPhoto = async (entry: { prescription_id: string | null; serial_no: string }) => {
    if (!entry.prescription_id) {
      toast("Is entry par koi prescription photo attach nahi hai.", { icon: "ℹ️" });
      return;
    }
    // The image uploads in the background, so the row can still be "pending"
    // for a few seconds right after saving — poll briefly before reporting.
    let record = registers.prescriptions.find((p) => p.id === entry.prescription_id) ?? null;
    for (let attempt = 0; attempt < 6; attempt++) {
      if (record?.storage_path) break;
      record = await registers.getPrescription(entry.prescription_id);
      if (record?.storage_path) break;
      await new Promise((r) => setTimeout(r, 1200));
    }
    if (!record) {
      toast("Photo record nahi mila — page refresh karke dobara try karein.", { icon: "⚠️" });
      return;
    }
    if (!record.storage_path) {
      toast(
        `Photo upload pending hai (${record.file_name ?? "photo"}). Internet aane par register se dobara khol lein.`,
        { icon: "📴" }
      );
      return;
    }
    try {
      const url = await registers.openPrescription(record);
      if (url) window.open(url, "_blank", "noopener");
      else toast("Photo khol nahi saki.", { icon: "⚠️" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Photo load failed");
    }
  };

  const year = new Date().getFullYear();
  const gaps = registers.serialGaps(year);

  function exportCSV() {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["(a) Serial", "(b) Date", "(c) Prescriber", "(c) Prescriber Address", "(d) Patient", "(d) Patient Address", "(e) Drug", "(e) Qty", "(e) Unit", "(f) Manufacturer", "(f) Batch", "(f) Expiry", "(g) Pharmacist", "Bill No."];
    const rows = filtered.map((e) => [
      e.serial_no, e.supply_date, e.prescriber_name, e.prescriber_address,
      e.patient_name, e.patient_address, e.brand_name, e.qty_supplied, e.unit ?? "",
      e.manufacturer, e.batch_no, e.expiry_month, "", e.bill_no ?? "",
    ]);
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `Schedule-H1-Register_${from}_to_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return registers.h1Entries.filter((e) => {
      if (from && e.supply_date < from) return false;
      if (to && e.supply_date > to) return false;
      if (drug !== "All drugs" && e.molecule !== drug) return false;
      if (q && !`${e.patient_name} ${e.prescriber_name} ${e.batch_no} ${e.serial_no}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [registers.h1Entries, from, to, drug, query]);

  const drugOptions = useMemo(
    () => ["All drugs", ...Array.from(new Set(registers.h1Entries.map((e) => e.molecule).filter(Boolean)))],
    [registers.h1Entries]
  );

  // The background syncer uploads photos from its own store instance — re-read
  // the register whenever it reports progress, and when the tab regains focus.
  useEffect(() => {
    const onUploaded = () => void registers.refresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") void registers.refresh();
    };
    window.addEventListener("deeph1x:photos-uploaded", onUploaded);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("deeph1x:photos-uploaded", onUploaded);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registers.refresh]);

  const pendingPhotos = registers.prescriptions.filter((p) => (p.photo_pending ?? 0) === 1 && !p.storage_path);
  const rxByEntry = new Map(registers.prescriptions.map((p) => [p.id, p]));
  const [retrying, setRetrying] = useState(false);

  const retryPhotos = async () => {
    setRetrying(true);
    try {
      const { attempted, uploaded } = await registers.retryPendingUploads();
      if (attempted === 0) {
        toast("Cloud par bhejne ke liye koi photo local queue mein nahi hai.", { icon: "ℹ️" });
      } else if (uploaded === 0) {
        toast.error("Upload nahi hua — internet check karke dobara try karein.");
      } else {
        toast.success(
          uploaded === 1 ? "1 photo upload ho gayi." : `${uploaded} photos upload ho gayin.`
        );
      }
    } finally {
      setRetrying(false);
    }
  };

  return (
    <main className="p-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("regTitle")}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
            {t("regSubtitle")}
            <Badge variant="outline">Rule 65(3)(1)</Badge>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCSV}>{t("exportCSV")}</Button>
          <Button onClick={() => router.push("/print")}>
            <Printer className="mr-2 h-4 w-4" /> {t("printRegister")}
          </Button>
        </div>
      </div>

      {pendingPhotos.length > 0 && (
        <div className="mb-6 flex flex-wrap items-start gap-3 rounded-lg border border-sky-200 border-l-4 border-l-sky-500 bg-sky-50 p-3.5 text-sm text-sky-900">
          <Upload className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="min-w-0 flex-1">
            <strong>
              {pendingPhotos.length} prescription photo{pendingPhotos.length === 1 ? "" : "s"} local
              queue mein hain.
            </strong>{" "}
            Entry save hai — image cloud par upload hone baaki hai. Internet aane par automatic
            retry hoti hai, ya abhi manually try karein.
          </p>
          <Button size="sm" variant="outline" disabled={retrying} onClick={retryPhotos}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`} />
            {retrying ? "Retrying…" : "Retry now"}
          </Button>
        </div>
      )}

      {gaps.length > 0 && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50 p-3.5 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="flex-1">
            <strong>Serial gap mila — {gaps.join(", ")}.</strong> Matlab in serial numbers ki entry nahi hai.
            Inspector se pehle pata karein ki kya hua. Hum yeh khud theek nahi karte — kaaran audit mein likhein.
          </p>
          <button type="button" className="font-semibold underline" onClick={() => router.push("/owner")}>
            Owner check kholen →
          </button>
        </div>
      )}

      <Card className="overflow-hidden p-0">
        <div className="p-5 pb-0">
          <div className="mb-5 flex flex-wrap items-end gap-3">
            <div className="min-w-[140px] flex-1">
              <Label htmlFor="from">{t("regFrom")}</Label>
              <Input id="from" type="date" className="mt-1.5" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="min-w-[140px] flex-1">
              <Label htmlFor="to">{t("regTo")}</Label>
              <Input id="to" type="date" className="mt-1.5" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <div className="min-w-[140px] flex-1">
              <Label htmlFor="drug">{t("regDrug")}</Label>
              <select id="drug" className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm" value={drug} onChange={(e) => setDrug(e.target.value)}>
                {drugOptions.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="min-w-[180px] flex-[1.6]">
              <Label htmlFor="q">{t("regSearch")}</Label>
              <Input id="q" className="mt-1.5" placeholder="Patient, doctor, batch, serial…" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </div>
        </div>

        {/* Mobile: one card per entry (table is unreadable on a phone) */}
        <div className="space-y-3 p-4 md:hidden">
          {filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">Is filter mein koi entry nahi mili.</p>
          )}
          {filtered.map((e) => {
            const rx = e.prescription_id ? rxByEntry.get(e.prescription_id) : undefined;
            const pending = rx ? (rx.photo_pending ?? 0) === 1 && !rx.storage_path : false;
            return (
              <div key={e.id} className="rounded-lg border bg-background p-3.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold">{e.serial_no}</span>
                  <span className="text-xs text-muted-foreground">
                    {e.supply_date} · <span className="font-mono">{formatEntryTime(e.created_at)}</span>
                  </span>
                </div>
                <p className="mt-2 font-semibold">{e.brand_name}</p>
                <p className="text-xs text-muted-foreground">Qty {e.qty_supplied} · {e.unit}</p>
                <dl className="mt-2 grid grid-cols-[88px_1fr] gap-x-2 gap-y-1 text-xs">
                  <dt className="text-muted-foreground">Patient</dt>
                  <dd className="break-words">{e.patient_name}</dd>
                  <dt className="text-muted-foreground">Doctor</dt>
                  <dd className="break-words">{e.prescriber_name}{e.prescriber_reg_no ? ` (${e.prescriber_reg_no})` : ""}</dd>
                  <dt className="text-muted-foreground">Batch</dt>
                  <dd className="break-words">{e.batch_no} · exp {e.expiry_month}</dd>
                  <dt className="text-muted-foreground">Bill</dt>
                  <dd className="font-mono">{e.bill_no ?? "—"}</dd>
                </dl>
                <div className="mt-3 flex items-center justify-between gap-2">
                  {pending ? (
                    <Badge variant="outline" className="border-sky-300 text-sky-700">Photo pending</Badge>
                  ) : (
                    <Badge variant="secondary" className="text-green-700">{t("regSynced")}</Badge>
                  )}
                  {rx && (
                    <Button type="button" size="sm" variant="outline" onClick={() => viewRxPhoto(e)} aria-label="View prescription photo">
                      <FileText className="mr-1.5 h-4 w-4" /> Rx photo
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <Table className="min-w-[860px]">
            <TableHeader>
              <TableRow>
                <TableHead>(a) Serial</TableHead>
                <TableHead>(b) Date · Entry time</TableHead>
                <TableHead>(c) Prescriber</TableHead>
                <TableHead>(d) Patient</TableHead>
                <TableHead>(e) Drug · Qty</TableHead>
                <TableHead>(f) Manufacturer · Batch · Expiry</TableHead>
                <TableHead>(g) Sign.</TableHead>
                <TableHead>Bill</TableHead>
                <TableHead>Rx Photo</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={10} className="py-10 text-center text-muted-foreground">
                    Is filter mein koi entry nahi mili.
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="font-mono text-xs font-semibold">{e.serial_no}</TableCell>
                  <TableCell>
                    {e.supply_date}
                    <span className="block font-mono text-[11px] text-muted-foreground">{formatEntryTime(e.created_at)}</span>
                  </TableCell>
                  <TableCell>
                    {e.prescriber_name}
                    <span className="block text-xs text-muted-foreground">{e.prescriber_address}</span>
                  </TableCell>
                  <TableCell>
                    {e.patient_name}
                    <span className="block text-xs text-muted-foreground">{e.patient_address}</span>
                  </TableCell>
                  <TableCell>
                    {e.brand_name}
                    <span className="block text-xs text-muted-foreground">Qty {e.qty_supplied} · {e.unit}</span>
                  </TableCell>
                  <TableCell>
                    {e.manufacturer}
                    <span className="block text-xs text-muted-foreground">{e.batch_no} · exp {e.expiry_month}</span>
                  </TableCell>
                  <TableCell>✍</TableCell>
                  <TableCell className="font-mono text-xs">{e.bill_no ?? "—"}</TableCell>
                  <TableCell>
                    {(() => {
                      const rx = e.prescription_id ? rxByEntry.get(e.prescription_id) : undefined;
                      const pending = rx ? (rx.photo_pending ?? 0) === 1 && !rx.storage_path : false;
                      return (
                        <button
                          type="button"
                          data-testid="rx-photo"
                          aria-label={
                            !rx
                              ? "No prescription photo attached"
                              : pending
                                ? "Prescription photo upload pending"
                                : "View prescription photo"
                          }
                          title={
                            !rx
                              ? "Koi prescription photo attach nahi hai"
                              : pending
                                ? "Photo local queue mein — upload pending"
                                : "View prescription photo"
                          }
                          onClick={() => viewRxPhoto(e)}
                          className={`relative flex h-8 w-8 items-center justify-center rounded-md border hover:border-primary hover:text-primary ${
                            !rx ? "bg-muted/40 text-muted-foreground/50" : pending ? "border-sky-300 bg-sky-50 text-sky-700" : "bg-muted/40"
                          }`}
                        >
                          <FileText className="h-4 w-4" />
                          {pending && (
                            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-white bg-sky-500" />
                          )}
                        </button>
                      );
                    })()}
                  </TableCell>
                  <TableCell>
                    {(() => {
                      const rx = e.prescription_id ? rxByEntry.get(e.prescription_id) : undefined;
                      const pending = rx ? (rx.photo_pending ?? 0) === 1 && !rx.storage_path : false;
                      if (!rx) return <Badge variant="secondary" className="text-green-700">{t("regSynced")}</Badge>;
                      if (pending) return <Badge variant="outline" className="border-sky-300 text-sky-700">Photo pending</Badge>;
                      return <Badge variant="secondary" className="text-green-700">{t("regSynced")}</Badge>;
                    })()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          <span>{t("regShowing")} {filtered.length} {t("regOf")} {registers.h1Entries.length} {t("regEntries")}</span>
          <span>December 2026</span>
        </div>
      </Card>
    </main>
  );
}
