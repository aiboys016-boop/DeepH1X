// lib/powersync/schema.ts — DeepH1X local schema (mirrors Supabase migration).
import { column, Schema, Table } from "@powersync/web";

const pharmacies = new Table(
  {
    name: column.text,
    license_number: column.text,
    address: column.text,
    city: column.text,
    state: column.text,
    pincode: column.text,
    phone: column.text,
    email: column.text,
    gst_number: column.text,
    owner_id: column.text,
    subscription_plan: column.text,
    subscription_expires_at: column.text,
    is_active: column.integer,
    logo_url: column.text,
    public_slug: column.text,
    public_enabled: column.integer,
    public_mode: column.text,
    license_holder_name: column.text,
    pharmacist_name: column.text,
    pharmacist_reg_no: column.text,
    pharmacist_photo_url: column.text,
    public_stock_updated_at: column.text,
    created_at: column.text,
    updated_at: column.text,
  },
  { indexes: { owner_idx: ["owner_id"], active_idx: ["is_active"] } }
);

const profiles = new Table({
  full_name: column.text,
  email: column.text,
  avatar_url: column.text,
  default_pharmacy_id: column.text,
  created_at: column.text,
  updated_at: column.text,
});

const pharmacy_members = new Table(
  {
    pharmacy_id: column.text,
    user_id: column.text,
    role: column.text,
    is_active: column.integer,
    invited_by: column.text,
    joined_at: column.text,
  },
  { indexes: { pharmacy_idx: ["pharmacy_id"], user_idx: ["user_id"] } }
);

const drug_master = new Table(
  {
    name: column.text,
    schedule: column.text,
    list_version: column.text,
    effective_from: column.text,
    is_active: column.integer,
  },
  { indexes: { schedule_idx: ["schedule"], name_idx: ["name"] } }
);

const suppliers = new Table(
  {
    pharmacy_id: column.text,
    name: column.text,
    address: column.text,
    licence_no: column.text,
    phone: column.text,
    created_at: column.text,
  },
  { indexes: { pharmacy_idx: ["pharmacy_id"] } }
);

const prescribers = new Table(
  {
    pharmacy_id: column.text,
    name: column.text,
    address: column.text,
    reg_no: column.text,
    created_at: column.text,
  },
  { indexes: { pharmacy_idx: ["pharmacy_id"] } }
);

// Rule 65(3)(1)(a)-(g) + 65(3)(h)
const h1_entries = new Table(
  {
    pharmacy_id: column.text,
    serial_no: column.text,
    supply_date: column.text,
    prescriber_name: column.text,
    prescriber_address: column.text,
    prescriber_reg_no: column.text,
    patient_name: column.text,
    patient_address: column.text,
    drug_id: column.text,
    brand_name: column.text,
    molecule: column.text,
    qty_supplied: column.integer,
    unit: column.text,
    manufacturer: column.text,
    batch_no: column.text,
    expiry_month: column.text,
    bill_no: column.text,
    pharmacist_id: column.text,
    serial_stamped_on_rx: column.integer,
    prescription_id: column.text,
    created_at: column.text,
  },
  {
    indexes: {
      pharmacy_serial: ["pharmacy_id", "serial_no"],
      pharmacy_date: ["pharmacy_id", "supply_date"],
    },
  }
);

// Rule 65(21)(b)(i)-(x)
const x_entries = new Table(
  {
    pharmacy_id: column.text,
    drug_id: column.text,
    drug_name: column.text,
    entry_type: column.text,
    txn_date: column.text,
    qty_received: column.integer,
    supplier_name: column.text,
    supplier_address: column.text,
    supplier_licence_no: column.text,
    qty_supplied: column.integer,
    manufacturer: column.text,
    batch_no: column.text,
    patient_name: column.text,
    patient_address: column.text,
    prescription_ref: column.text,
    rx_duplicate_retained: column.integer,
    supply_type: column.text,
    written_order_ref: column.text,
    written_order_retained: column.integer,
    repeat_dispensed: column.integer,
    repeat_authorised: column.integer,
    bill_no: column.text,
    bill_date: column.text,
    pharmacist_id: column.text,
    prescription_id: column.text,
    created_at: column.text,
  },
  {
    indexes: {
      pharmacy_drug: ["pharmacy_id", "drug_name"],
      pharmacy_date: ["pharmacy_id", "txn_date"],
    },
  }
);

const prescriptions = new Table(
  {
    pharmacy_id: column.text,
    file_name: column.text,
    storage_path: column.text,
    size_kb: column.integer,
    mime_type: column.text,
    photo_pending: column.integer,
    uploaded_by: column.text,
    retention_until: column.text,
    created_at: column.text,
  },
  { indexes: { pharmacy_idx: ["pharmacy_id"] } }
);

const public_stock_items = new Table(
  {
    pharmacy_id: column.text,
    brand_name: column.text,
    generic_name: column.text,
    manufacturer: column.text,
    pack_size: column.text,
    qty_available: column.integer,
    mrp: column.real,
    ptr: column.real,
    ptc: column.real,
    in_stock: column.integer,
    updated_at: column.text,
  },
  { indexes: { pharmacy_idx: ["pharmacy_id"] } }
);

const audit_log = new Table(
  {
    pharmacy_id: column.text,
    actor_id: column.text,
    action: column.text,
    entity: column.text,
    entity_id: column.text,
    details: column.text,
    created_at: column.text,
  },
  { indexes: { pharmacy_idx: ["pharmacy_id"] } }
);

export const AppSchema = new Schema({
  pharmacies,
  profiles,
  pharmacy_members,
  drug_master,
  suppliers,
  prescribers,
  h1_entries,
  x_entries,
  prescriptions,
  public_stock_items,
  audit_log,
});
