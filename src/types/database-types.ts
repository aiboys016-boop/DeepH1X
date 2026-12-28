// DeepH1X local (PowerSync) + cloud (Supabase) database types.
// Mirror of supabase/migrations/202612230001_deeph1x_schema.sql.
// Rule 65 fields are named exactly as in the Drugs & Cosmetics Rules, 1945.

export interface PharmaciesTable {
  id: string;
  name: string | null;
  license_number: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  phone: string | null;
  email: string | null;
  gst_number: string | null;
  owner_id: string | null;
  subscription_plan: string | null;
  subscription_expires_at: string | null;
  is_active: number | null;
  logo_url: string | null;
  public_slug?: string | null;
  public_enabled?: number | null;
  public_mode?: string | null;
  license_holder_name?: string | null;
  pharmacist_name?: string | null;
  pharmacist_reg_no?: string | null;
  pharmacist_photo_url?: string | null;
  public_stock_updated_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfilesTable {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  default_pharmacy_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface PharmacyMembersTable {
  id: string;
  pharmacy_id: string;
  user_id: string;
  role: string; // owner | pharmacist | cashier
  is_active: number | null;
  invited_by: string | null;
  joined_at: string;
}

export interface DrugMasterTable {
  id: string;
  name: string; // molecule name, e.g. "Pregabalin"
  schedule: string; // H1 | X
  list_version: string | null; // e.g. "GSR 377(E) 2026"
  effective_from: string | null; // YYYY-MM-DD
  is_active: number | null;
}

export interface SuppliersTable {
  id: string;
  pharmacy_id: string;
  name: string;
  address: string | null;
  licence_no: string | null;
  phone: string | null;
  created_at: string;
}

export interface PrescribersTable {
  id: string;
  pharmacy_id: string;
  name: string;
  address: string | null;
  reg_no: string | null;
  created_at: string;
}

// Rule 65(3)(1)(a)-(g) + Rule 65(3)(h) — separate H1 register, 3 years.
export interface H1EntriesTable {
  id: string;
  pharmacy_id: string;
  serial_no: string; // "H1-2026-1042" — gap-free per pharmacy
  supply_date: string; // Rule 65(3)(1)(b)
  prescriber_name: string; // (c)
  prescriber_address: string; // (c)
  prescriber_reg_no: string | null;
  patient_name: string; // (d)
  patient_address: string; // (d)
  drug_id: string | null;
  brand_name: string; // (e)
  molecule: string | null; // (e)
  qty_supplied: number; // (e)
  unit: string | null;
  manufacturer: string; // (f)
  batch_no: string; // (f)
  expiry_month: string; // (f) YYYY-MM
  bill_no: string | null; // practice — reconciliation
  pharmacist_id: string | null; // (g) supervising Registered Pharmacist
  serial_stamped_on_rx: number | null;
  prescription_id: string | null;
  created_at: string;
}

// Rule 65(21)(b)(i)-(x) — bound, serially page-numbered, per-drug pages.
export interface XEntriesTable {
  id: string;
  pharmacy_id: string;
  drug_id: string | null;
  drug_name: string;
  entry_type: string; // received | supplied
  txn_date: string; // (i)
  qty_received: number | null; // (ii)
  supplier_name: string | null; // (ii)
  supplier_address: string | null; // (ii)
  supplier_licence_no: string | null; // (ii)
  qty_supplied: number | null; // (iv)
  manufacturer: string | null; // (v)
  batch_no: string | null; // (vi)
  patient_name: string | null; // (vii)
  patient_address: string | null; // (vii)
  prescription_ref: string | null; // (viii)
  rx_duplicate_retained: number | null; // Rule 65(9)(a)
  supply_type: string | null; // retail | written_order (Rule 65(9)(b))
  written_order_ref: string | null; // Rule 65(9)(b) signed written order
  written_order_retained: number | null; // Rule 65(9)(b) — 2 years
  repeat_dispensed: number | null; // Rule 65(11) — repeat dispensing
  repeat_authorised: number | null; // Rule 65(11) — prescriber authorised repeat
  bill_no: string | null; // (ix)
  bill_date: string | null; // (ix)
  pharmacist_id: string | null; // (x) supervising person
  prescription_id: string | null;
  created_at: string;
}

export interface PrescriptionsTable {
  id: string;
  pharmacy_id: string;
  file_name: string | null;
  storage_path: string | null;
  size_kb: number | null;
  mime_type: string | null;
  photo_pending: number | null;
  uploaded_by: string | null;
  retention_until: string | null;
  created_at: string;
}

export interface PublicStockItemsTable {
  id: string;
  pharmacy_id: string;
  brand_name: string;
  generic_name: string | null;
  manufacturer: string | null;
  pack_size: string | null;
  qty_available: number;
  mrp: number | null;
  ptr: number | null;
  ptc: number | null;
  in_stock: number;
  updated_at: string;
}

export interface AuditLogTable {
  id: string;
  pharmacy_id: string;
  actor_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  details: string | null;
  created_at: string;
}

export interface DeepH1XDatabase {
  pharmacies: PharmaciesTable;
  profiles: ProfilesTable;
  pharmacy_members: PharmacyMembersTable;
  drug_master: DrugMasterTable;
  suppliers: SuppliersTable;
  prescribers: PrescribersTable;
  h1_entries: H1EntriesTable;
  x_entries: XEntriesTable;
  prescriptions: PrescriptionsTable;
  public_stock_items: PublicStockItemsTable;
  audit_log: AuditLogTable;
}
