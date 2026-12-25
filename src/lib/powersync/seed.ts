// Local offline seed — runs once, only when the local PowerSync DB is empty.
// Same demo pharmacy/user IDs as supabase/seed_demo.sql.
import type { Kysely } from "kysely";
import type { DeepH1XDatabase } from "@/types/database-types";
import { SCHEDULE_LIST } from "@/lib/compliance";

export const DEMO_PHARMACY_ID = "11111111-2222-4333-8444-555555555555";
export const DEMO_USER_ID = "8157fd75-2d18-439c-b937-5845d8665ff3";

const now = () => new Date().toISOString();
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export async function seedLocalDemoData(db: Kysely<DeepH1XDatabase>) {
  try {
    const existing = await db
      .selectFrom("drug_master")
      .select(db.fn.count("id").as("count"))
      .executeTakeFirst();
    if (Number(existing?.count ?? 0) > 0) return;

    const pharmacyId = DEMO_PHARMACY_ID;
    await db.insertInto("pharmacies").values({
      id: pharmacyId,
      name: "Shree Ganesh Medical & General Store",
      license_number: "UP-24B-1187",
      address: "Cantonment Road, Near Ramganj",
      city: "Bareilly",
      state: "Uttar Pradesh",
      pincode: "243001",
      phone: "+91 94120 00000",
      email: "demo@shreeganeshmedical.in",
      gst_number: "09AAKCS1234F1Z5",
      owner_id: DEMO_USER_ID,
      subscription_plan: "pilot",
      subscription_expires_at: null,
      is_active: 1,
      logo_url: null,
      created_at: now(),
      updated_at: now(),
    }).execute();

    await db.insertInto("profiles").values({
      id: DEMO_USER_ID,
      full_name: "Rajesh Gupta",
      email: "demo@deeph1x.com",
      avatar_url: null,
      default_pharmacy_id: pharmacyId,
      created_at: now(),
      updated_at: now(),
    }).execute();

    await db.insertInto("pharmacy_members").values({
      id: id(1),
      pharmacy_id: pharmacyId,
      user_id: DEMO_USER_ID,
      role: "pharmacist",
      is_active: 1,
      invited_by: DEMO_USER_ID,
      joined_at: now(),
    }).execute();

    // Drug master — all 51 H1 + 16 X substances, versioned by gazette.
    for (let i = 0; i < SCHEDULE_LIST.length; i++) {
      const e = SCHEDULE_LIST[i];
      await db.insertInto("drug_master").values({
        id: id(100 + i),
        name: e.molecule,
        schedule: e.schedule,
        list_version: e.listVersion,
        effective_from: e.effectiveFrom,
        is_active: 1,
      }).execute();
    }

    await db.insertInto("suppliers").values([
      { id: id(200), pharmacy_id: pharmacyId, name: "Medline Distributors", address: "Shop 4, MG Road, Bareilly, UP", licence_no: "UP-24-B-2241", phone: "+91 94120 11111", created_at: now() },
      { id: id(201), pharmacy_id: pharmacyId, name: "Shree Pharma Depot", address: "Civil Lines, Bareilly, UP", licence_no: "UP-24-B-3018", phone: "+91 94120 22222", created_at: now() },
    ]).execute();

    await db.insertInto("prescribers").values([
      { id: id(300), pharmacy_id: pharmacyId, name: "Dr. S. K. Gupta", address: "Gupta Clinic, Main Market, Bareilly", reg_no: "UPMC-45231", created_at: now() },
      { id: id(301), pharmacy_id: pharmacyId, name: "Dr. A. Khan", address: "City Hospital, Bareilly", reg_no: "UPMC-39802", created_at: now() },
      { id: id(302), pharmacy_id: pharmacyId, name: "Dr. R. S. Yadav", address: "Yadav Clinic, Bareilly", reg_no: "UPMC-51077", created_at: now() },
    ]).execute();

    const pregabalinId = id(100 + SCHEDULE_LIST.findIndex((e) => e.molecule === "Pregabalin"));
    const alprazolamId = id(100 + SCHEDULE_LIST.findIndex((e) => e.molecule === "Alprazolam"));
    const tramadolId = id(100 + SCHEDULE_LIST.findIndex((e) => e.molecule === "Tramadol"));
    const oseltamivirId = id(100 + SCHEDULE_LIST.findIndex((e) => e.molecule === "Oseltamivir"));

    // H1 sample entries — serial 1038 deliberately missing (gap demo).
    const h1Rows = [
      { serial: "H1-2026-1037", date: "2026-12-21", prescriber: "Dr. N. Singh", pAddr: "Singh Clinic, Bareilly", patient: "Priya Sharma", patAddr: "Subhash Nagar, Bareilly", drug_id: oseltamivirId, brand: "Oseltamivir 75 mg Capsule", molecule: "Oseltamivir", qty: 10, unit: "Caps", mfr: "GSK", batch: "OS-3302", expiry: "2028-02", bill: "B-4809" },
      { serial: "H1-2026-1039", date: "2026-12-22", prescriber: "Dr. R. S. Yadav", pAddr: "Yadav Clinic, Bareilly", patient: "Mohd. Faiz Khan", patAddr: "Bajpatti, Bareilly", drug_id: tramadolId, brand: "Tramadol 50 mg Capsule", molecule: "Tramadol", qty: 20, unit: "Caps", mfr: "Mankind Pharma", batch: "TR-8821", expiry: "2027-05", bill: "B-4812" },
      { serial: "H1-2026-1040", date: "2026-12-22", prescriber: "Dr. A. Khan", pAddr: "City Hospital, Bareilly", patient: "Sunita Devi", patAddr: "Prem Nagar, Bareilly", drug_id: alprazolamId, brand: "Alprazolam 0.5 mg Tablet", molecule: "Alprazolam", qty: 28, unit: "Tabs", mfr: "Sun Pharma", batch: "AL-1190", expiry: "2028-01", bill: "B-4818" },
      { serial: "H1-2026-1041", date: "2026-12-23", prescriber: "Dr. S. K. Gupta", pAddr: "Gupta Clinic, Main Market, Bareilly", patient: "Ramesh Chandra Verma", patAddr: "H-14, Cantonment Road, Bareilly, UP 243001", drug_id: pregabalinId, brand: "Pregabalin 75 mg Capsule", molecule: "Pregabalin", qty: 30, unit: "Caps", mfr: "Cipla Ltd.", batch: "PG-2609-A", expiry: "2027-08", bill: "B-4821" },
    ];
    for (let i = 0; i < h1Rows.length; i++) {
      const r = h1Rows[i];
      await db.insertInto("h1_entries").values({
        id: id(400 + i),
        pharmacy_id: pharmacyId,
        serial_no: r.serial,
        supply_date: r.date,
        prescriber_name: r.prescriber,
        prescriber_address: r.pAddr,
        prescriber_reg_no: null,
        patient_name: r.patient,
        patient_address: r.patAddr,
        drug_id: r.drug_id,
        brand_name: r.brand,
        molecule: r.molecule,
        qty_supplied: r.qty,
        unit: r.unit,
        manufacturer: r.mfr,
        batch_no: r.batch,
        expiry_month: r.expiry,
        bill_no: r.bill,
        pharmacist_id: DEMO_USER_ID,
        serial_stamped_on_rx: 1,
        prescription_id: null,
        created_at: now(),
      }).execute();
    }

    const ketamineId = id(100 + SCHEDULE_LIST.findIndex((e) => e.molecule === "Ketamine Hydrochloride"));
    const methylId = id(100 + SCHEDULE_LIST.findIndex((e) => e.molecule === "Methylphenidate"));

    // Schedule X ledger — Ketamine pages X-KET-011..014, Methylphenidate low.
    const xRows = [
      { drug_id: ketamineId, drug_name: "Ketamine HCl 50 mg/ml", type: "received", date: "2026-12-20", qty_received: 20, supplier: "Medline Distributors", sAddr: "Shop 4, MG Road, Bareilly, UP", sLic: "UP-24-B-2241", mfr: "Zydus Cadila", batch: "KT-4402", bill: "INV-762", bill_date: "2026-12-20" },
      { drug_id: ketamineId, drug_name: "Ketamine HCl 50 mg/ml", type: "supplied", date: "2026-12-21", qty_supplied: 10, patient: "Rahul Verma", patAddr: "Civil Lines, Bareilly", rxRef: "Rx-2287", mfr: "Zydus Cadila", batch: "KT-4402", bill: "B-4790", bill_date: "2026-12-21" },
      { drug_id: ketamineId, drug_name: "Ketamine HCl 50 mg/ml", type: "received", date: "2026-12-22", qty_received: 20, supplier: "Medline Distributors", sAddr: "Shop 4, MG Road, Bareilly, UP", sLic: "UP-24-B-2241", mfr: "Zydus Cadila", batch: "KT-4410", bill: "INV-771", bill_date: "2026-12-22" },
      { drug_id: ketamineId, drug_name: "Ketamine HCl 50 mg/ml", type: "supplied", date: "2026-12-23", qty_supplied: 5, patient: "Anita Desai", patAddr: "MG Road, Bareilly", rxRef: "Rx-2291", mfr: "Zydus Cadila", batch: "KT-4410", bill: "B-4819", bill_date: "2026-12-23" },
      { drug_id: methylId, drug_name: "Methylphenidate 10 mg", type: "received", date: "2026-12-15", qty_received: 60, supplier: "Shree Pharma Depot", sAddr: "Civil Lines, Bareilly, UP", sLic: "UP-24-B-3018", mfr: "Sun Pharma", batch: "MP-2210", bill: "INV-640", bill_date: "2026-12-15" },
      { drug_id: methylId, drug_name: "Methylphenidate 10 mg", type: "supplied", date: "2026-12-23", qty_supplied: 58, patient: "Vikram Singh", patAddr: "Prem Nagar, Bareilly", rxRef: "Rx-2289", mfr: "Sun Pharma", batch: "MP-2210", bill: "B-4815", bill_date: "2026-12-23" },
    ];
    for (let i = 0; i < xRows.length; i++) {
      // Demo rows mix receipt and supply shapes, so no single type fits; this is
      // dev seed data only and the insert below is the real validation.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const r = xRows[i] as any;
      await db.insertInto("x_entries").values({
        id: id(500 + i),
        pharmacy_id: pharmacyId,
        drug_id: r.drug_id,
        drug_name: r.drug_name,
        entry_type: r.type,
        txn_date: r.date,
        qty_received: r.qty_received ?? null,
        supplier_name: r.supplier ?? null,
        supplier_address: r.sAddr ?? null,
        supplier_licence_no: r.sLic ?? null,
        qty_supplied: r.qty_supplied ?? null,
        manufacturer: r.mfr ?? null,
        batch_no: r.batch ?? null,
        patient_name: r.patient ?? null,
        patient_address: r.patAddr ?? null,
        prescription_ref: r.rxRef ?? null,
        rx_duplicate_retained: r.type === "supplied" ? 1 : null,
        supply_type: r.type === "supplied" ? "retail" : null,
        written_order_ref: null,
        written_order_retained: null,
        repeat_dispensed: 0,
        repeat_authorised: 0,
        bill_no: r.bill ?? null,
        bill_date: r.bill_date ?? null,
        pharmacist_id: DEMO_USER_ID,
        prescription_id: null,
        created_at: now(),
      }).execute();
    }

    await db.insertInto("audit_log").values([
      { id: id(600), pharmacy_id: pharmacyId, actor_id: DEMO_USER_ID, action: "h1_entry_saved", entity: "h1_entries", entity_id: id(403), details: "H1-2026-1041 saved", created_at: now() },
      { id: id(601), pharmacy_id: pharmacyId, actor_id: DEMO_USER_ID, action: "x_entry_saved", entity: "x_entries", entity_id: id(503), details: "Ketamine 20 vials received", created_at: now() },
    ]).execute();
  } catch (err) {
    console.warn("⚠️ Local seed failed:", err);
  }
}
