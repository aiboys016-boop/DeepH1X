"use client";

import { localIsoDate } from "@/lib/local-date";
import { prescriberRegError } from "@/lib/register-checks";
import { can, type Role } from "@/lib/roles";
import { useCallback, useEffect, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { usePowerSync } from "@/lib/powersync/PowersyncProvider";
import {
  findSerialGaps,
  nextH1Serial,
  retentionUntil,
  SCHEDULE_LIST,
  xBalance,
} from "@/lib/compliance";
import type {
  DrugMasterTable,
  H1EntriesTable,
  PrescriptionsTable,
  XEntriesTable,
} from "@/types/database-types";
import { getSupabaseBrowserClient, isDirectSupabaseMode } from "@/lib/supabase/browser-client";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const nullableUuid = (v?: string | null): string | null => (v && UUID_RE.test(v) ? v : null);

function fallbackDrugMaster(): DrugMasterTable[] {
  return SCHEDULE_LIST.map((d, i) => ({
    id: `ref-${i + 1}`,
    name: d.molecule,
    schedule: d.schedule,
    list_version: d.listVersion,
    effective_from: d.effectiveFrom,
    is_active: 1,
  }));
}
import {
  deletePendingPhoto,
  getPendingPhoto,
  putPendingPhoto,
} from "@/lib/prescriptions/photo-store";

export interface NewH1Entry {
  supply_date: string;
  prescriber_name: string;
  prescriber_address: string;
  prescriber_reg_no?: string | null;
  patient_name: string;
  patient_address: string;
  drug_id?: string | null;
  brand_name: string;
  molecule?: string | null;
  qty_supplied: number;
  unit?: string | null;
  manufacturer: string;
  batch_no: string;
  expiry_month: string;
  bill_no?: string | null;
  pharmacist_id?: string | null;
  serial_stamped_on_rx?: number;
  prescription_id?: string | null;
}

export interface NewXEntry {
  drug_id?: string | null;
  drug_name: string;
  entry_type: "received" | "supplied";
  txn_date: string;
  qty_received?: number | null;
  supplier_name?: string | null;
  supplier_address?: string | null;
  supplier_licence_no?: string | null;
  qty_supplied?: number | null;
  manufacturer?: string | null;
  batch_no?: string | null;
  patient_name?: string | null;
  patient_address?: string | null;
  prescription_ref?: string | null;
  rx_duplicate_retained?: number | null;
  supply_type?: "retail" | "written_order" | null;
  written_order_ref?: string | null;
  written_order_retained?: number | null;
  repeat_dispensed?: number | null;
  repeat_authorised?: number | null;
  bill_no?: string | null;
  bill_date?: string | null;
  pharmacist_id?: string | null;
  prescription_id?: string | null;
}

/** Data access for H1 / X registers over the local PowerSync DB. */
export function useRegisters(pharmacyId: string | undefined, role?: Role) {
  const { db, isReady } = usePowerSync();
  const [h1Entries, setH1Entries] = useState<H1EntriesTable[]>([]);
  const [xEntries, setXEntries] = useState<XEntriesTable[]>([]);
  const [drugs, setDrugs] = useState<DrugMasterTable[]>([]);
  const [prescriptions, setPrescriptions] = useState<PrescriptionsTable[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!pharmacyId) return;
    const direct = isDirectSupabaseMode();
    if (!direct && !isReady) return;
    setLoading(true);
    try {
      if (direct) {
        const client = getSupabaseBrowserClient();
        const [h1Res, xRes, dmRes, pxRes] = await Promise.all([
          client
            .from("h1_entries")
            .select("*")
            .eq("pharmacy_id", pharmacyId)
            .order("serial_no", { ascending: false }),
          client
            .from("x_entries")
            .select("*")
            .eq("pharmacy_id", pharmacyId)
            .order("txn_date", { ascending: false }),
          client
            .from("drug_master")
            .select("*")
            .eq("is_active", 1)
            .order("name", { ascending: true }),
          client
            .from("prescriptions")
            .select("*")
            .eq("pharmacy_id", pharmacyId)
            .order("created_at", { ascending: false }),
        ]);
        if (h1Res.error) throw h1Res.error;
        if (xRes.error) throw xRes.error;
        if (pxRes.error) throw pxRes.error;
        setH1Entries((h1Res.data ?? []) as H1EntriesTable[]);
        setXEntries((xRes.data ?? []) as XEntriesTable[]);
        const cloudDrugs = (dmRes.data ?? []) as DrugMasterTable[];
        setDrugs(cloudDrugs.length > 0 ? cloudDrugs : fallbackDrugMaster());
        setPrescriptions((pxRes.data ?? []) as PrescriptionsTable[]);
        return;
      }

      const [h1, x, dm, px] = await Promise.all([
        db
          .selectFrom("h1_entries")
          .selectAll()
          .where("pharmacy_id", "=", pharmacyId)
          .orderBy("serial_no", "desc")
          .execute(),
        db
          .selectFrom("x_entries")
          .selectAll()
          .where("pharmacy_id", "=", pharmacyId)
          .orderBy("txn_date", "desc")
          .execute(),
        db
          .selectFrom("drug_master")
          .selectAll()
          .where("is_active", "=", 1)
          .orderBy("name", "asc")
          .execute(),
        db
          .selectFrom("prescriptions")
          .selectAll()
          .where("pharmacy_id", "=", pharmacyId)
          .orderBy("created_at", "desc")
          .execute(),
      ]);
      setH1Entries(h1);
      setXEntries(x);
      setDrugs(dm.length > 0 ? dm : fallbackDrugMaster());
      setPrescriptions(px);
    } catch (err) {
      console.error("Register refresh failed:", err);
    } finally {
      setLoading(false);
    }
  }, [db, isReady, pharmacyId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  /** Next gap-free H1 serial for the given year (Rule 65(3)(1)(a)). */
  const nextSerial = useCallback(
    (year: number) => nextH1Serial(h1Entries.map((e) => e.serial_no), year),
    [h1Entries]
  );

  const serialGaps = useCallback(
    (year: number) => findSerialGaps(h1Entries.map((e) => e.serial_no), year),
    [h1Entries]
  );

  /** X closing balance for one drug (derived: opening 0 + received − supplied). */
  const balanceFor = useCallback(
    (drugName: string) => {
      const rows = xEntries.filter((e) => e.drug_name === drugName);
      const received = rows.reduce((s, e) => s + (e.qty_received ?? 0), 0);
      const supplied = rows.reduce((s, e) => s + (e.qty_supplied ?? 0), 0);
      return { received, supplied, closing: xBalance(0, received, supplied) };
    },
    [xEntries]
  );

  const addH1Entry = useCallback(
    async (values: NewH1Entry): Promise<H1EntriesTable> => {
      if (!pharmacyId) throw new Error("No pharmacy selected");
      if (role !== undefined && !can(role, "register.write")) {
        throw new Error("Only a Registered Pharmacist or Owner can add H1 entries.");
      }
      // Validate prescriber reg. no. policy (currently optional; surfaced on Owner Inspection Check).
      const regError = prescriberRegError(values.prescriber_reg_no);
      if (regError) throw new Error(regError);
      if (!(values.batch_no ?? "").trim()) throw new Error("Batch number is required.");
      const year = new Date(values.supply_date + "T00:00:00").getFullYear();
      const serial_no = nextSerial(year);
      const row: H1EntriesTable = {
        id: uuidv4(),
        pharmacy_id: pharmacyId,
        serial_no,
        supply_date: values.supply_date,
        prescriber_name: values.prescriber_name,
        prescriber_address: values.prescriber_address,
        prescriber_reg_no: values.prescriber_reg_no ?? null,
        patient_name: values.patient_name,
        patient_address: values.patient_address,
        drug_id: nullableUuid(values.drug_id),
        brand_name: values.brand_name,
        molecule: values.molecule ?? null,
        qty_supplied: values.qty_supplied,
        unit: values.unit ?? null,
        manufacturer: values.manufacturer,
        batch_no: values.batch_no,
        expiry_month: values.expiry_month,
        bill_no: values.bill_no ?? null,
        pharmacist_id: nullableUuid(values.pharmacist_id),
        serial_stamped_on_rx: values.serial_stamped_on_rx ?? 1,
        prescription_id: nullableUuid(values.prescription_id),
        created_at: new Date().toISOString(),
      };
      const auditRow = {
        id: uuidv4(),
        pharmacy_id: pharmacyId,
        actor_id: nullableUuid(values.pharmacist_id),
        action: "h1_entry_saved",
        entity: "h1_entries",
        entity_id: row.id,
        details: `${serial_no} saved`,
        created_at: new Date().toISOString(),
      };
      if (isDirectSupabaseMode()) {
        const client = getSupabaseBrowserClient();
        const { error: h1Err } = await client.from("h1_entries").insert(row);
        if (h1Err) throw new Error(h1Err.message);
        const { error: auditErr } = await client.from("audit_log").insert(auditRow);
        if (auditErr) console.warn("Audit log write failed for H1 entry:", auditErr.message);
      } else {
        await db.insertInto("h1_entries").values(row).execute();
        await db.insertInto("audit_log").values(auditRow).execute();
      }
      await refresh();
      return row;
    },
    [db, pharmacyId, nextSerial, refresh, role]
  );

  const addXEntry = useCallback(
    async (values: NewXEntry): Promise<XEntriesTable> => {
      if (!pharmacyId) throw new Error("No pharmacy selected");
      if (role !== undefined && !can(role, "register.write")) {
        throw new Error("Only a Registered Pharmacist or Owner can record Schedule X stock.");
      }
      if (values.entry_type === "supplied") {
        const { closing } = balanceFor(values.drug_name);
        if ((values.qty_supplied ?? 0) > closing) {
          throw new Error(
            `Insufficient stock: only ${closing} available for ${values.drug_name}. Entry blocked.`
          );
        }
        // Rule 65(11): a prescription may not be dispensed more than once
        // unless the prescriber has authorised repeat dispensing.
        if (values.repeat_dispensed && !values.repeat_authorised) {
          throw new Error(
            "Rule 65(11): repeat dispensing blocked — prescriber authorization is required."
          );
        }
        // Rule 65(9)(b): supply to RMP / hospital / dispensary / nursing home
        // only against a signed written order, preserved for 2 years.
        if (values.supply_type === "written_order" && !values.written_order_ref?.trim()) {
          throw new Error(
            "Rule 65(9)(b): written order reference number is required."
          );
        }
      }
      const row: XEntriesTable = {
        id: uuidv4(),
        pharmacy_id: pharmacyId,
        drug_id: nullableUuid(values.drug_id),
        drug_name: values.drug_name,
        entry_type: values.entry_type,
        txn_date: values.txn_date,
        qty_received: values.qty_received ?? null,
        supplier_name: values.supplier_name ?? null,
        supplier_address: values.supplier_address ?? null,
        supplier_licence_no: values.supplier_licence_no ?? null,
        qty_supplied: values.qty_supplied ?? null,
        manufacturer: values.manufacturer ?? null,
        batch_no: values.batch_no ?? null,
        patient_name: values.patient_name ?? null,
        patient_address: values.patient_address ?? null,
        prescription_ref: values.prescription_ref ?? null,
        rx_duplicate_retained: values.rx_duplicate_retained ?? null,
        supply_type: values.supply_type ?? null,
        written_order_ref: values.written_order_ref ?? null,
        written_order_retained: values.written_order_retained ?? null,
        repeat_dispensed: values.repeat_dispensed ?? 0,
        repeat_authorised: values.repeat_authorised ?? 0,
        bill_no: values.bill_no ?? null,
        bill_date: values.bill_date ?? null,
        pharmacist_id: nullableUuid(values.pharmacist_id),
        prescription_id: nullableUuid(values.prescription_id),
        created_at: new Date().toISOString(),
      };
      const auditRow = {
        id: uuidv4(),
        pharmacy_id: pharmacyId,
        actor_id: nullableUuid(values.pharmacist_id),
        action: "x_entry_saved",
        entity: "x_entries",
        entity_id: row.id,
        details: `${values.drug_name} ${values.entry_type}`,
        created_at: new Date().toISOString(),
      };
      if (isDirectSupabaseMode()) {
        const client = getSupabaseBrowserClient();
        const { error: xErr } = await client.from("x_entries").insert(row);
        if (xErr) throw new Error(xErr.message);
        const { error: auditErr } = await client.from("audit_log").insert(auditRow);
        if (auditErr) console.warn("Audit log write failed for X entry:", auditErr.message);
      } else {
        await db.insertInto("x_entries").values(row).execute();
        await db.insertInto("audit_log").values(auditRow).execute();
      }
      await refresh();
      return row;
    },
    [db, pharmacyId, balanceFor, refresh, role]
  );

  /** H1 entries whose 3-year retention (Rule 65(3)(h)) ends within `withinDays`. */
  const retentionExpiring = useCallback(
    (withinDays = 30) => {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() + withinDays);
      return h1Entries.filter((e) => {
        const until = new Date(retentionUntil(e.supply_date, 3) + "T00:00:00");
        return until <= cutoff;
      });
    },
    [h1Entries]
  );

  /** Upload one staged photo and stamp the row. Shared by save + retry. */
  const uploadStagedPhoto = useCallback(
    async (id: string, path: string, blob: Blob, mime: string): Promise<boolean> => {
      try {
        const client = getSupabaseBrowserClient();
        const upload = client.storage
          .from("prescriptions")
          .upload(path, blob, { contentType: mime || "image/jpeg", upsert: true });
        type UploadResult = { error: { message: string } | null };
        const timeout = new Promise<UploadResult>((resolve) =>
          setTimeout(() => resolve({ error: { message: "timeout after 20s" } }), 20000)
        );
        const { error } = (await Promise.race([
          upload as unknown as Promise<UploadResult>,
          timeout,
        ])) as UploadResult;
        if (error) {
          console.warn("Prescription photo not uploaded yet:", error.message);
          return false;
        }
        if (isDirectSupabaseMode()) {
          const { error: updErr } = await client
            .from("prescriptions")
            .update({ storage_path: path, photo_pending: 0 })
            .eq("id", id);
          if (updErr) {
            console.warn("Prescription row not updated yet:", updErr.message);
            return false;
          }
        } else {
          await db
            .updateTable("prescriptions")
            .set({ storage_path: path, photo_pending: 0 })
            .where("id", "=", id)
            .execute();
        }
        await deletePendingPhoto(id);
        return true;
      } catch (err) {
        console.warn("Prescription photo not uploaded yet:", err);
        return false;
      }
    },
    [db]
  );

  /**
   * Save a prescription photo, offline-safe:
   *  1. the image bytes are staged in IndexedDB first (survives reload/restart);
   *  2. a `prescriptions` row is written with photo_pending = 1;
   *  3. upload is attempted immediately (capped at 20s); on success the row gets
   *     storage_path + photo_pending = 0 and the staged copy is dropped;
   *  4. on failure the staged copy stays queued and `retryPendingUploads()`
   *     drains it later (on reconnect / next app open).
   */
  const savePrescription = useCallback(
    async (file: File, uploadedBy?: string | null): Promise<{ id: string; uploaded: boolean; queued: boolean }> => {
      if (!pharmacyId) throw new Error("No pharmacy selected");
      const id = uuidv4();
      const safeName = file.name.replace(/[^\w.\-]+/g, "_");
      const path = `${pharmacyId}/${id}-${safeName}`;
      const mime = file.type || "image/jpeg";

      const queued = await putPendingPhoto({
        id,
        blob: file,
        file_name: file.name,
        mime_type: mime,
        pharmacy_id: pharmacyId,
        queued_at: new Date().toISOString(),
      });

      const rxRow = {
        id,
        pharmacy_id: pharmacyId,
        file_name: file.name,
        storage_path: null,
        size_kb: Math.round(file.size / 1024),
        mime_type: mime,
        photo_pending: 1,
        uploaded_by: nullableUuid(uploadedBy),
        retention_until: retentionUntil(localIsoDate(), 3),
        created_at: new Date().toISOString(),
      };
      if (isDirectSupabaseMode()) {
        const client = getSupabaseBrowserClient();
        const { error: pxErr } = await client.from("prescriptions").insert(rxRow);
        if (pxErr) console.warn("Prescription row deferred:", pxErr.message);
      } else {
        await db.insertInto("prescriptions").values(rxRow).execute();
      }

      const uploaded = await uploadStagedPhoto(id, path, file, mime);
      return { id, uploaded, queued };
    },
    [db, pharmacyId, uploadStagedPhoto]
  );

  /**
   * Drain the offline photo queue: every prescription row that is still
   * photo_pending with staged bytes gets another upload attempt.
   * Safe to call on mount, on `online`, and on a timer.
   */
  const retryPendingUploads = useCallback(async (): Promise<{ attempted: number; uploaded: number }> => {
    if (!pharmacyId) return { attempted: 0, uploaded: 0 };
    let rows: PrescriptionsTable[] = [];
    if (isDirectSupabaseMode()) {
      const client = getSupabaseBrowserClient();
      const { data } = await client
        .from("prescriptions")
        .select("*")
        .eq("pharmacy_id", pharmacyId)
        .eq("photo_pending", 1);
      rows = (data ?? []) as PrescriptionsTable[];
    } else {
      rows = await db
        .selectFrom("prescriptions")
        .selectAll()
        .where("pharmacy_id", "=", pharmacyId)
        .where("photo_pending", "=", 1)
        .execute();
    }

    let uploaded = 0;
    let attempted = 0;
    for (const row of rows) {
      const staged = await getPendingPhoto(row.id);
      if (!staged) continue; // bytes gone (other device / already done) — skip silently
      attempted += 1;
      const safeName = (row.file_name ?? staged.file_name).replace(/[^\w.\-]+/g, "_");
      const path = `${pharmacyId}/${row.id}-${safeName}`;
      const ok = await uploadStagedPhoto(row.id, path, staged.blob, row.mime_type ?? staged.mime_type);
      if (ok) uploaded += 1;
    }
    if (uploaded > 0) await refresh();
    return { attempted, uploaded };
  }, [db, pharmacyId, uploadStagedPhoto, refresh]);

  /** Fresh read of one prescription row (state may lag a background upload). */
  const getPrescription = useCallback(
    async (id: string): Promise<PrescriptionsTable | null> => {
      if (isDirectSupabaseMode()) {
        const client = getSupabaseBrowserClient();
        const { data } = await client
          .from("prescriptions")
          .select("*")
          .eq("id", id)
          .maybeSingle();
        return (data as PrescriptionsTable | null) ?? null;
      }
      const row = await db
        .selectFrom("prescriptions")
        .selectAll()
        .where("id", "=", id)
        .executeTakeFirst();
      return row ?? null;
    },
    [db]
  );

  /** Open a stored prescription photo via a 1-hour signed URL. */
  const openPrescription = useCallback(async (prescription: PrescriptionsTable): Promise<string | null> => {
    if (!prescription.storage_path) return null;
    const client = getSupabaseBrowserClient();
    const { data, error } = await client.storage
      .from("prescriptions")
      .createSignedUrl(prescription.storage_path, 3600);
    if (error) throw new Error(error.message);
    return data?.signedUrl ?? null;
  }, []);

  return {
    h1Entries,
    xEntries,
    drugs,
    prescriptions,
    loading,
    refresh,
    nextSerial,
    serialGaps,
    balanceFor,
    addH1Entry,
    addXEntry,
    savePrescription,
    retryPendingUploads,
    getPrescription,
    openPrescription,
    retentionExpiring,
  };
}
