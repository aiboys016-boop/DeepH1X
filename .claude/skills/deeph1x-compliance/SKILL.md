---
name: deeph1x-compliance
description: Use when working on the DeepH1X app (Schedule H1 / Schedule X register for Indian pharmacies) — any change to the register forms, x_entries/h1_entries schema, print layout, retention, serial numbering, prescription photos, offline behaviour, or Hindi/English labels. Contains the rule-exact columns, enforced invariants, and the verification commands this repo expects.
license: Proprietary (DeepH1X)
compatibility: DeepH1X repo (Next.js 15 App Router, React 19, Tailwind 4, shadcn, PowerSync local SQLite, Supabase)
metadata:
  rules-basis: Drugs and Cosmetics Rules 1945, Rule 65 (as amended to Dec 2026)
  h1-count: "51 in force"
  x-count: "16 substances"
  updated: "2026-12-23"
---

# DeepH1X — Schedule H1 + X compliance rules for coding agents

DeepH1X is a **standalone, offline-first register** that a chemist keeps *beside* their billing software.
The product's only real currency is **rule-exactness** — an inspector reads the printed register and
compares it to the Act. Generic "nice form" code is a defect here. Every change must keep the
particulars, their order, and the retention logic intact.

## 1. Hard legal facts (do not re-derive, do not "improve")

**Schedule H1 register — Rule 65(3)(1)**, particulars in this exact order:

| # | Particular | Field |
|---|---|---|
| (a) | Serial number (also written on the prescription) | `serial_no` + `serial_stamped_on_rx` |
| (b) | Date of supply | `supply_date` |
| (c) | Name and address of the prescriber | `prescriber_name`, `prescriber_address`, `prescriber_reg_no` (optional) |
| (d) | Name and address of the patient | `patient_name`, `patient_address` |
| (e) | Name of the drug and quantity supplied | `brand_name`, `molecule`, `qty_supplied`, `unit` |
| (f) | Name of the manufacturer, batch no., expiry of potency | `manufacturer`, `batch_no`, `expiry_month` |
| (g) | Signature of the Registered Pharmacist | `pharmacist_id` (signature line on print) |

- Register is kept **separately** for 3 years — Rule 65(3)(h) → `retention_until = supply_date + 3 years`.
- H1 list: **51 substances in force** (Pregabalin included from 16 Nov 2026). Serial 52 (GSR 607(E)) is
  **notified but comes into force ~9 Jan 2027** — do not silently add it as active.

**Schedule X register — Rule 65(21)**, bound, serially page-numbered, separate page per drug,
ten particulars in this order: (i) date · (ii) quantity received + supplier name/address/licence no. ·
(iii) name of drug · (iv) quantity supplied · (v) manufacturer · (vi) batch/lot no. ·
(vii) patient/purchaser name & address · (viii) prescription reference no. · (ix) bill no. + date ·
(x) signature of the supervising person.

- **16 substances** in force (Ketamine HCl added by GSR 724(E), 2013). **Phentermine is NOT Schedule X** —
  it was removed from an early draft; never reintroduce it.
- X register retained ≥ 2 years (Rule 65(7)); duplicate prescription copy retained 2 years (Rule 65(9)(a));
  lock-and-key storage (Rule 65(12)).

**Two rules that must block a save, not just warn:**

1. **Rule 65(11) — dispense once.** A repeat supply is lawful only if the prescriber authorised it.
   `repeat_dispensed = 1` with `repeat_authorised = 0` → **reject** the entry.
2. **Rule 65(9)(b) — institutional supply.** Supply to an RMP / hospital / dispensary / nursing home
   only against a **signed written order**, preserved 2 years. `supply_type = 'written_order'` with an
   empty `written_order_ref` → **reject**.

## 2. Data model conventions

- Tables (local PowerSync mirror + Supabase): `pharmacies`, `pharmacy_members`, `profiles`,
  `drug_master`, `h1_entries`, `x_entries`, `prescriptions`, `audit_log`.
- Flags are **integers 0/1**, never booleans — the PowerSync SQLite mirror and the Postgres schema
  both store `integer`.
- Every clinical row carries `pharmacy_id` (tenancy) and `pharmacist_id` (accountability).
- Types live in `src/types/database-types.ts`; the PowerSync schema in `src/lib/powersync/schema.ts`
  must be updated in the **object-map** form (`new Schema({ h1_entries })`) — the array form breaks SSR
  with `table.copyWithName is not a function`.
- Schema changes need **both**: a Supabase migration under `supabase/migrations/`, and the local
  PowerSync schema + types. Never cloud-only.
- Serial numbers are continuous per pharmacy per year (`H1-YYYY-NNNN`). Gaps are **surfaced, never
  auto-fixed** — a correction is an audit event (`audit_log`), because inspectors treat a silent
  renumber as tampering.

## 3. Invariants that must hold in code

- `nextH1Serial(year)` = max existing + 1, never reused.
- `findSerialGaps(year)` drives the amber "Serial gap detected" banner on `/h1-register`.
- X ledger balance = received − supplied per drug; supplying more than closing stock is **blocked**
  with an explicit message (a negative X balance is itself a licence violation signal).
- Prescription photos are **private** (Supabase Storage bucket `prescriptions`, RLS on
  `is_pharmacy_member((storage.foldername(name))[1])`), opened via short-lived **signed URLs** only.
- Photo capture must never block or lose an entry: bytes are staged in **IndexedDB**
  (`src/lib/prescriptions/photo-store.ts`), the row is written with `photo_pending = 1`, upload is
  attempted immediately, and `PrescriptionSync` drains the queue on mount / `online` / 90s.
  Drains are **serialised through a promise chain** — never dropped by a boolean "running" guard.
  After an upload, `window.dispatchEvent(new CustomEvent("deeph1x:photos-uploaded"))` so mounted
  screens re-read their register state.
- Offline-first: the app must stay usable with `NEXT_PUBLIC_POWERSYNC_URL` empty (local mode with a
  seeded demo pharmacy). Never introduce a hard network dependency in the entry path.

## 4. UI and print

- Form sections follow the rule order, and the printed register repeats the same column order
  `(a) … (g)`. If a column moves in the form, it must move on print too.
- A4 landscape sheet (`min-w-[1020px]`, `#print-sheet` isolated in print CSS) with pharmacy header,
  licence number, page numbers and signature lines on every page.
- English + Hindi day 1: every user-facing label goes through `t()` from `src/lib/i18n.tsx`.
  Rule citations (`Rule 65(3)(1)(a)`), drug names and licence numbers stay in English — inspectors
  read those verbatim. Never hard-code a new English label inside JSX.
- Validation: required fields marked `*`, inline messages under the field, focus moves to the first
  invalid field, and the save button reflects a busy state. No dead buttons.

## 5. Verification before saying "done"

Run all of these from `/home/user/DeepH1X` (production server on port 3000):

```bash
npx tsc --noEmit && npm run build
python3 smoke_test.py            # 9 route/overflow checks
python3 test_fixes.py            # photo persistence, X flags, EN/HI toggle
python3 test_photo_queue.py      # offline photo queue: capture → reload → retry → auto-drain
python3 test_hindi_layout.py     # Devanagari layout, 390/768/1440
```

A change is only complete when every suite is green **and** the behaviour was verified by
interaction (Playwright), not by a screenshot. Report the pass counts honestly, including anything
that is still failing.

## 6. Do not

- Do not modify `/home/user/NexPharm` (separate project, on hold).
- Do not commit tokens, keys or `.env.local`; the Supabase publishable key is the only key that may
  appear in client code.
- Do not store prescriptions or patient data in localStorage.
- Do not auto-fix serial gaps, auto-delete registers before retention ends, or auto-save OCR output —
  OCR (Phase 2) may only *suggest*, a pharmacist must confirm.
- Do not rebuild the UI from scratch as a generic dashboard; the shell deliberately mirrors the
  reviewed v4 mockup (`/home/user/ScheduleH1X/mockup/ui-mockup.html`).
