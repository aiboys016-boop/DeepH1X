// Unit checks for the sync-error classifier and the local-date helper.
const assert = require("node:assert/strict");
const path = require("node:path");
const dir = process.argv[2];
const { isFatalSyncError } = require(path.join(dir, "lib", "powersync", "sync-errors.js"));
const { localIsoDate, monthStartIsoDate } = require(path.join(dir, "lib", "local-date.js"));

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

console.log(`\n${passed} unit checks passed`);
