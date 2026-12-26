// Unit checks for the sync-error classifier and the local-date helper.
const assert = require("node:assert/strict");
const path = require("node:path");
const dir = process.argv[2];
const { isFatalSyncError } = require(path.join(dir, "lib", "powersync", "sync-errors.js"));
const { localIsoDate, monthStartIsoDate } = require(path.join(dir, "lib", "local-date.js"));
const compliance = require(path.join(dir, "lib", "compliance.js"));
const rc = require(path.join(dir, "lib", "register-checks.js"));
const roles = require(path.join(dir, "lib", "roles.js"));
const email = require(path.join(dir, "lib", "email.js"));

let passed = 0;
function t(name, fn) { fn(); passed++; console.log("PASS", name); }

// --- sync error classification ---
t("RLS denial (42501) is fatal -> queue not blocked", () => assert.equal(isFatalSyncError("42501"), true));
t("unique violation (23505) is fatal", () => assert.equal(isFatalSyncError("23505"), true));
t("bad data (22P02) is fatal", () => assert.equal(isFatalSyncError("22P02"), true));
t("PostgREST PGRST116 is fatal", () => assert.equal(isFatalSyncError("PGRST116"), true));
t("network error (no code) is retried, not fatal", () => assert.equal(isFatalSyncError(undefined), false));
t("5xx-style code is retried", () => assert.equal(isFatalSyncError("XX000"), false));
t("non-string code is not fatal", () => assert.equal(isFatalSyncError(42501), false));

// --- local date (IST) ---
// 00:30 IST on 24 Dec is still 23 Dec in UTC. The entry must stamp 24 Dec.
t("local date is 24 Dec at 00:30 IST (not UTC 23 Dec)", () => {
  const d = new Date(2026, 11, 24, 0, 30); // local time (TZ=Asia/Kolkata)
  assert.equal(localIsoDate(d), "2026-12-24");
  assert.equal(d.toISOString().slice(0, 10), "2026-12-23"); // the old, buggy value
});
t("local date pads single digits", () => assert.equal(localIsoDate(new Date(2026, 0, 5, 12)), "2026-01-05"));
t("month start is first of local month", () => assert.equal(monthStartIsoDate(new Date(2026, 11, 24)), "2026-12-01"));

// --- retention date (Rule 65(3)(h), 3 years) ---
t("retention date keeps the same calendar day in IST (was off by one)", () => {
  assert.equal(compliance.retentionUntil("2026-12-24", 3), "2029-12-24");
});
t("retention date on leap day rolls to 1 Mar (keeps records longer = safe side)", () => {
  assert.equal(compliance.retentionUntil("2028-02-29", 3), "2031-03-01");
});

// --- owner checks ---
const base = { prescriber_address: "A", brand_name: "Cefixime 200", qty_supplied: 1, patient_address: "P", prescriber_name: "Dr X", patient_name: "Test One" };
const rows = [
  { ...base, serial_no: "H1-2026-0001", supply_date: "2026-12-01", created_at: "2026-12-01T10:00:00+05:30", batch_no: "B1", prescriber_reg_no: "R1" },
  { ...base, serial_no: "H1-2026-0003", supply_date: "2026-12-03", created_at: "2026-12-03T10:00:00+05:30", batch_no: "", prescriber_reg_no: null },
  { ...base, serial_no: "H1-2026-0004", supply_date: "2026-12-02", created_at: "2026-12-10T10:00:00+05:30", batch_no: "B2", prescriber_reg_no: "R2" },
];
t("owner: finds missing batch", () => {
  const i = rc.ownerIssues(rows, 2026).find((x) => x.id === "missing_batch");
  assert.deepEqual(i.serials, ["H1-2026-0003"]);
});
t("owner: finds missing doctor reg no", () => {
  const i = rc.ownerIssues(rows, 2026).find((x) => x.id === "missing_reg_no");
  assert.deepEqual(i.serials, ["H1-2026-0003"]);
});
t("owner: finds serial gap 0002", () => {
  const i = rc.ownerIssues(rows, 2026).find((x) => x.id === "serial_gap");
  assert.deepEqual(i.serials, ["H1-2026-0002"]);
});
t("owner: finds backdated entry (entered 8 days after supply)", () => {
  const i = rc.ownerIssues(rows, 2026).find((x) => x.id === "backdated");
  assert.deepEqual(i.serials, ["H1-2026-0004"]);
});
t("owner: other year is ignored for year-scoped checks", () => {
  const i = rc.ownerIssues(rows, 2025).find((x) => x.id === "missing_batch");
  assert.equal(i.count, 0);
});
t("owner: retention warning fires for an entry whose 3 years end in 10 days", () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 3);
  d.setDate(d.getDate() + 10);
  const near = { ...base, serial_no: "H1-2023-0001", supply_date: localIsoDate(d), created_at: null, batch_no: "B", prescriber_reg_no: "R" };
  const far = { ...near, serial_no: "H1-2023-0002", supply_date: localIsoDate(new Date(Date.now() - 200 * 86400000)) };
  const i = rc.ownerIssues([near, far], 2023).find((x) => x.id === "retention_soon");
  assert.deepEqual(i.serials, ["H1-2023-0001"]);
});

// --- repeat patient autofill ---
t("autofill: empty query gives no suggestions", () => assert.deepEqual(rc.patientSuggestions(rows, "  "), []));
t("autofill: matches case-insensitively and counts visits", () => {
  // all 3 fixture rows are the same patient+address, plus one more = 4 visits
  const s = rc.patientSuggestions([...rows, { ...rows[0] }], "test");
  assert.equal(s.length, 1);
  assert.equal(s[0].visits, rows.length + 1);
  assert.equal(s[0].patient_name, "Test One");
});
t("autofill: different address = different patient", () => {
  const s = rc.patientSuggestions([...rows, { ...rows[0], patient_address: "Other" }], "Test");
  assert.equal(s.length, 2);
});

// --- entry time and reg no ---
t("entry time shows HH:MM in local time (IST)", () => {
  assert.equal(rc.formatEntryTime(new Date(2026, 11, 24, 9, 5).toISOString()), "09:05");
});
t("entry time is dash when missing or invalid", () => {
  assert.equal(rc.formatEntryTime(null), "—");
  assert.equal(rc.formatEntryTime("not a date"), "—");
});
t("prescriber reg no is required (blank and spaces rejected)", () => {
  assert.ok(rc.prescriberRegError("") !== null);
  assert.ok(rc.prescriberRegError("   ") !== null);
  assert.equal(rc.prescriberRegError(" UPMC-1 "), null);
});
t("doctorSuggestions: matches name or reg no, dedupes, sorts by frequency", () => {
  const sample = [
    { serial_no: "H1-2026-0001", supply_date: "2026-12-20", batch_no: "B1", manufacturer: "Cipla", prescriber_name: "Dr. A. Sharma", prescriber_reg_no: "UPMC-11", prescriber_address: "Clinic A", patient_name: "P1", patient_address: "Addr 1", brand_name: "Alprazolam 0.5", qty_supplied: 10 },
    { serial_no: "H1-2026-0002", supply_date: "2026-12-21", batch_no: "B2", manufacturer: "Sun Pharma", prescriber_name: "Dr. B. Verma", prescriber_reg_no: "DMC-22", prescriber_address: "Clinic B", patient_name: "P2", patient_address: "Addr 2", brand_name: "Cefixime 200", qty_supplied: 5 },
    { serial_no: "H1-2026-0003", supply_date: "2026-12-22", batch_no: "B3", manufacturer: "Abbott", prescriber_name: "Dr. A. Sharma", prescriber_reg_no: "UPMC-11", prescriber_address: "Clinic A", patient_name: "P3", patient_address: "Addr 3", brand_name: "Alprazolam 0.5", qty_supplied: 10 },
  ];
  assert.equal(rc.doctorSuggestions(sample, "").length, 0);
  const byName = rc.doctorSuggestions(sample, "sharma");
  assert.equal(byName.length, 1);
  assert.equal(byName[0].count, 2);
  assert.equal(byName[0].prescriber_reg_no, "UPMC-11");
  const byReg = rc.doctorSuggestions(sample, "dmc-22");
  assert.equal(byReg.length, 1);
  assert.equal(byReg[0].prescriber_name, "Dr. B. Verma");
});
t("lastManufacturerForDrug: returns latest non-empty manufacturer or null", () => {
  const sample = [
    { serial_no: "H1-2026-0002", supply_date: "2026-12-22", batch_no: "B2", manufacturer: "", prescriber_name: "Dr. A", prescriber_reg_no: "R1", prescriber_address: "C", patient_name: "P", patient_address: "A", brand_name: "Alprazolam 0.5", qty_supplied: 10 },
    { serial_no: "H1-2026-0001", supply_date: "2026-12-21", batch_no: "B1", manufacturer: "Sun Pharma", prescriber_name: "Dr. A", prescriber_reg_no: "R1", prescriber_address: "C", patient_name: "P", patient_address: "A", brand_name: "Alprazolam 0.5", qty_supplied: 10 },
  ];
  assert.equal(rc.lastManufacturerForDrug(sample, "alprazolam"), "Sun Pharma");
  assert.equal(rc.lastManufacturerForDrug(sample, "tramadol"), null);
});

// --- schedule detection (wrong schedule = wrong register = legal risk) ---
t("Ketamine HCl is detected as Schedule X (abbreviation)", () => {
  assert.equal(compliance.detectSchedule("Ketamine HCl 50 mg/ml")?.schedule, "X");
});
t("Ketamine Hydrochloride full name is Schedule X", () => {
  assert.equal(compliance.detectSchedule("Ketamine Hydrochloride Injection")?.schedule, "X");
});
t("detection is case and spacing tolerant", () => {
  assert.equal(compliance.detectSchedule("  KETAMINE   hcl  ")?.schedule, "X");
});
t("alprazolam is Schedule H1 (not X)", () => {
  assert.equal(compliance.detectSchedule("Alprazolam 0.5 mg Tablet")?.schedule, "H1");
});
t("Phentermine is not Schedule X", () => {
  const r = compliance.detectSchedule("Phentermine 37.5 mg");
  assert.notEqual(r?.schedule, "X");
});
t("unknown drug is not detected", () => {
  assert.equal(compliance.detectSchedule("Paracetamol 500 mg"), null);
});

// --- roles (who may do what) ---
t("owner can view owner check and write register", () => {
  assert.equal(roles.can("owner", "owner.view"), true);
  assert.equal(roles.can("owner", "register.write"), true);
});
t("pharmacist can write register but cannot open owner check", () => {
  assert.equal(roles.can("pharmacist", "register.write"), true);
  assert.equal(roles.can("pharmacist", "owner.view"), false);
});
t("cashier is view/print only", () => {
  assert.equal(roles.can("cashier", "view"), true);
  assert.equal(roles.can("cashier", "print"), true);
  assert.equal(roles.can("cashier", "register.write"), false);
  assert.equal(roles.can("cashier", "owner.view"), false);
});
t("no role / unknown role denies everything", () => {
  assert.equal(roles.can(null, "view"), false);
  assert.equal(roles.can(undefined, "view"), false);
  assert.equal(roles.can("none", "view"), false);
});
t("pharmacy owner_id user is owner even with a pharmacist membership row", () => {
  assert.equal(roles.resolveRole({ isPharmacyOwner: true, membershipRole: "pharmacist", membershipActive: 1 }), "owner");
});
t("membership role is used when not the owner", () => {
  assert.equal(roles.resolveRole({ isPharmacyOwner: false, membershipRole: "cashier", membershipActive: 1 }), "cashier");
  assert.equal(roles.resolveRole({ isPharmacyOwner: false, membershipRole: "pharmacist", membershipActive: 1 }), "pharmacist");
});
t("inactive membership denies access (deny by default)", () => {
  assert.equal(roles.resolveRole({ isPharmacyOwner: false, membershipRole: "pharmacist", membershipActive: 0 }), "none");
});
t("no membership row denies access", () => {
  assert.equal(roles.resolveRole({ isPharmacyOwner: false, membershipRole: null, membershipActive: null }), "none");
});
t("unknown role string is denied", () => {
  assert.equal(roles.resolveRole({ isPharmacyOwner: false, membershipRole: "admin", membershipActive: 1 }), "none");
});

// --- email validation & typo suggestions ---
t("email: valid address passes", () => {
  assert.equal(email.emailProblem("owner@pharmacy.in"), null);
  assert.equal(email.emailProblem("  Owner@Pharmacy.IN "), null);
});
t("email: blank and malformed addresses rejected", () => {
  assert.ok(email.emailProblem("") !== null);
  assert.ok(email.emailProblem("not-an-email") !== null);
  assert.ok(email.emailProblem("a..b@gmail.com") !== null);
  assert.ok(email.emailProblem("user@domain") !== null);
});
t("email: suggests common domain typo", () => {
  assert.equal(email.emailTypoSuggestion("user@gmial.com"), "user@gmail.com");
  assert.equal(email.emailTypoSuggestion("user@redifmail.com"), "user@rediffmail.com");
  assert.equal(email.emailTypoSuggestion("user@gmail.com"), null);
});

console.log(`\n${passed} unit checks passed`);
