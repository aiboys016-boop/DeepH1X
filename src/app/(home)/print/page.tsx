"use client";

import { localIsoDate, monthStartIsoDate } from "@/lib/local-date";
import { useState } from "react";
import { Printer, Download } from "lucide-react";
import useAuth from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import { useRegisters } from "@/hooks/useRegisters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function PrintPage() {
  const { currentPharmacy } = useAuth();
  const { t } = useLanguage();
  const registers = useRegisters(currentPharmacy?.id);
  const [from, setFrom] = useState(() => monthStartIsoDate());
  const [to, setTo] = useState(() => localIsoDate());

  const rows = registers.h1Entries
    .filter((e) => (!from || e.supply_date >= from) && (!to || e.supply_date <= to))
    .sort((a, b) => a.serial_no.localeCompare(b.serial_no));

  return (
    <main className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">{t("printTitle")}</h1>
        <p className="mt-1 text-muted-foreground">
          Columns Rule 65(3)(1)(a)–(g) ke order mein. Har page par pharmacy header, licence no.
          aur signature lines.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Input type="date" className="w-auto" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input type="date" className="w-auto" value={to} onChange={(e) => setTo(e.target.value)} />
        <Badge variant="outline">A4 · Landscape · Locked</Badge>
        <Badge variant="secondary" className="text-green-700">✓ {rows.length} entries · {from} – {to}</Badge>
        <div className="flex-1" />
        <Button variant="outline" onClick={() => window.print()}>
          <Download className="mr-2 h-4 w-4" /> {t("saveAsPdf")}
        </Button>
        <Button onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" /> {t("printBtn")}
        </Button>
      </div>

      {/* Print sheet — only this prints (see @media print in globals.css) */}
      <div id="print-sheet" className="overflow-x-auto rounded-md border shadow-lg">
        <div className="min-w-[1020px] bg-white">
          <div className="border-b-[3px] border-double border-primary px-6 pb-4 pt-6 text-center">
            <h2 className="text-lg font-bold tracking-wide">
              {(currentPharmacy?.name ?? "PHARMACY").toUpperCase()}
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {currentPharmacy?.city ?? ""} · Drug Licence No.:{" "}
              <strong>{currentPharmacy?.license_number ?? "—"}</strong>
            </p>
            <span className="mt-3 inline-block rounded bg-primary px-4 py-1 text-xs font-extrabold uppercase tracking-widest text-primary-foreground">
              Separate Register of Sale — Schedule H1
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-6 py-2.5 text-[13px] text-muted-foreground">
            <span>
              Period: <strong className="text-foreground">{from} – {to}</strong>
            </span>
            <span>Page 1 of 1</span>
            <span>Rule 65(3)(1) · 65(3)(h)</span>
          </div>
          <Table className="min-w-0 text-[13px]">
            <TableHeader>
              <TableRow>
                <TableHead className="text-center">(a) S. No.</TableHead>
                <TableHead className="text-center">(b) Date</TableHead>
                <TableHead className="text-center">(c) Prescriber</TableHead>
                <TableHead className="text-center">(d) Patient</TableHead>
                <TableHead className="text-center">(e) Drug Name</TableHead>
                <TableHead className="text-center">(e) Qty</TableHead>
                <TableHead className="text-center">(f) Manufacturer</TableHead>
                <TableHead className="text-center">(f) Batch</TableHead>
                <TableHead className="text-center">(f) Expiry</TableHead>
                <TableHead className="text-center">(g) Sign.</TableHead>
                <TableHead className="text-center">Bill</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={11} className="text-center text-muted-foreground">
                    Is period mein koi entry nahi hai.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-center font-mono text-xs">{e.serial_no.replace(/^H1-\d{4}-/, "")}</TableCell>
                  <TableCell className="text-center">{e.supply_date}</TableCell>
                  <TableCell className="text-left">{e.prescriber_name}, {e.prescriber_address}</TableCell>
                  <TableCell className="text-left">{e.patient_name}, {e.patient_address}</TableCell>
                  <TableCell className="text-left">{e.brand_name}</TableCell>
                  <TableCell className="text-center tabular-nums">{e.qty_supplied}</TableCell>
                  <TableCell className="text-left">{e.manufacturer}</TableCell>
                  <TableCell className="text-center font-mono text-xs">{e.batch_no}</TableCell>
                  <TableCell className="text-center">{e.expiry_month}</TableCell>
                  <TableCell className="text-center">✍</TableCell>
                  <TableCell className="text-center font-mono text-xs">{e.bill_no ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex justify-between gap-5 px-6 pb-4 pt-10">
            {["Dispensing Pharmacist (Rule 65(3)(1)(g))", "Registered Pharmacist", "Owner / Proprietor"].map((label) => (
              <div key={label} className="w-[30%] border-t text-center text-xs text-muted-foreground">
                <span className="block pt-1.5">{label}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap justify-between gap-2 border-t px-6 py-3 text-[11px] text-muted-foreground">
            <span>
              DeepH1X digital record · Rule 65(3)(h): separate register, maintained for{" "}
              <strong>3 years</strong>, open for inspection.
            </span>
            <span>Page 1 / 1</span>
          </div>
        </div>
      </div>
    </main>
  );
}
