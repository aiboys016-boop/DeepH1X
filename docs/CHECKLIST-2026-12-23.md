# Defect audit + final checklist — 23 Dec 2026

Scope: DeepH1X (fixed) and NexPharm (audited only, **not modified** — it is on hold).

## 1. DeepH1X — defects found and fixed

| # | Sev | Defect | Evidence | Fix | Status |
|---|---|---|---|---|---|
| 1 | Critical (compliance) | Schedule H1 / X register rows could be **UPDATED and DELETED** by any pharmacy member. A statutory register must be append-only. | RLS policy `members crud h1/x` = FOR ALL. Live probe as authenticated member inside a rolled-back transaction: `h1_update=1 h1_delete=1`. | Migration `202612230003_deeph1x_register_immutability.sql`: H1 and X are SELECT + INSERT only. | **Fixed, verified live** (update 0 rows, delete 0 rows, insert still works) |
| 2 | High (compliance) | Prescription record and stored photo could be **deleted before the 3-year retention window**. | `members crud prescriptions` FOR ALL; storage policy `members delete prescription photos`. | Prescriptions: SELECT + INSERT + UPDATE only (UPDATE needed for `photo_pending` / `storage_path`). Storage DELETE policy dropped. | **Fixed, verified live** (rx delete 0 rows) |
| 3 | High (availability) | One rejected write (RLS denial, unique violation) was **retried forever** and blocked every later upload. Cause: the thrown error had no SQLSTATE `code`, so the fatal-code check never matched. | `SupabaseConnector.uploadData` wrapped `result.error` in a plain `Error`. | Error keeps `code`; fatal codes are discarded and a `deeph1x:sync-rejected` event is dispatched (the drop is never silent). Classifier moved to `src/lib/powersync/sync-errors.ts`. | **Fixed, unit-tested** (end-to-end sync not triggered live) |
| 4 | High | Fatal-code regex was digits-only, so SQLSTATEs with a letter (e.g. `22P02`) were not classified as fatal. | Unit test `bad data (22P02) is fatal` failed before the fix. | Pattern changed to `[0-9A-Z]{3}`. | **Fixed** |
| 5 | High (security) | 5 high + 2 moderate npm advisories: `postcss` (bundled by Next) and `sharp`. | `pnpm audit` before: 2 moderate, 5 high. | `pnpm.overrides`: `postcss >=8.5.23`, `sharp >=0.35.5`. | **Fixed — audit now 0 vulnerabilities** |
| 6 | Medium | Date bugs: `toISOString()` (UTC) stamped the wrong day for IST between 00:00 and 05:30; register, print and X-stock had hardcoded date ranges (1–23 Dec). | Test run on 24 Dec failed: register filtered out today's entries. | `src/lib/local-date.ts` (`localIsoDate`, `monthStartIsoDate`) used in entry, X-stock, retention, register and print. | **Fixed** (unit-tested in IST) |
| 7 | Medium | Lint: 110 errors in `src` (`any` types, unused vars) and 3,739 problems from vendored `public/@powersync`. | `pnpm run lint` before: exit 1. | Typed `any`s, removed unused code, `<a href="/">` changed to `<Link>`, vendor folder ignored in ESLint. One justified `eslint-disable` in dev seed data. | **Fixed — lint 0 problems** |
| 8 | Low | Stale `package-lock.json` next to `pnpm-lock.yaml` (Amplify could pick the wrong package manager). | File listing. | Deleted. | **Fixed** |
| 9 | Low | Tests depended on a `title` attribute that changes with language. | Photo-button test timed out. | Stable `data-testid="rx-photo"` and language-independent `aria-label`. | **Fixed** (also helps screen readers) |

## 2. DeepH1X — test results (current build)

| Check | Result |
|---|---|
| `tsc --noEmit` | exit 0 |
| `pnpm run lint` | 0 problems |
| `pnpm audit` | 0 vulnerabilities |
| `pnpm run build` | compiled, shared JS 103 kB |
| `pnpm run test:unit` (sync classifier + IST dates) | 10/10 |
| Live RLS `supabase/tests/rls_register_immutability.sql` | PASS (rolled back, no probe rows left: h1=0, x=0, rx=0) |
| `smoke_test.py` | 9/9 |
| `test_fixes.py` | ALL PASS |
| `test_photo_queue.py` | ALL PASS |
| `test_hindi_layout.py` | ALL PASS |

## 2b. Round 2 — production gaps closed in code

| Item | Change | Verified |
|---|---|---|
| Demo login with hardcoded password in client bundle | Button and sign-in gated by `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` (default off). `.env.example` has it `false`. | Button shows only when flag is `true` (local tests) |
| X-stock overdraw across offline devices | Migration `202612230004_deeph1x_xstock_server_guard.sql`: BEFORE INSERT trigger, advisory lock per pharmacy+drug, raises SQLSTATE 23514. Applied live. | Live probe: exact balance OK, overdraw blocked (`GUARD=XBLOCKED`) |
| Rejected sync writes invisible | Connector persists drops to `localStorage` (`sync-rejections.ts`). Red banner `sync-rejections-banner.tsx` in the app shell, dismissible. | `test_sync_rejections.py` 6/6 (inject, persist across reload, acknowledge) |
| Bug found in my own banner: React #185 infinite loop | `useSyncExternalStore` snapshot cached by raw string. | Caught by the browser test, fixed, re-verified |

## 3. DeepH1X — remaining items (need your input or access)

Items 3.1 and 3.2 from the earlier list are closed (see 2b). What is still open:

1. **The register exists only on the device.** PowerSync URL is empty (local mode), so the live Supabase `h1_entries` / `x_entries` tables have 0 rows. Rule 65 needs a 3-year retention record, so server sync (PowerSync instance) must be set up before go-live.
2. **Demo user exists on the live project.** `demo@deeph1x.com` still exists in Supabase Auth with a known password. It must be disabled or deleted before real pharmacies sign up.
3. **Test photos in the live bucket.** The `prescriptions` bucket has 49 photos from test runs. Members can no longer delete them (intended), so clean them up from the Supabase Dashboard or with the service role.
4. **Amplify deploy not done.** No AWS credentials here. `amplify.yml` now uses pnpm; the pnpm store cache path is intentionally not set (not verified for Amplify's image).

## 3b. Round 3 — status after your go-ahead

**DeepH1X live actions done:**
- Demo user `demo@deeph1x.com` banned until 2100 (reversible: `banned_until = null`).
- Test photos: 55 in `prescriptions` bucket. SQL delete is blocked by `protect_objects_delete` (good), so removal needs the Storage API with the service role key. Not done (see blockers).

**NexPharm (changed now, NOT applied to live DB):**
- Migration `NexPharm/supabase/migrations/202612230002_nexpharm_tenant_rls.sql`: membership-scoped RLS on all 12 tables, anon access reduced to `lookup_pharmacy(uuid)` RPC (id, name, license_number), no delete on shared medicine catalog.
- `use-auth.ts`: pharmacy lookups moved to the RPC.
- Dependencies: `next` 15.5.9 → 15.5.31, `kysely` override 0.28.21, `postcss` override ≥8.5.23. `npm audit --omit=dev`: 0.
- Real bugs fixed while checking tsc: (a) new medicine's id was never generated, so the `pharmacy_medicines` link saved `medicine_id` undefined; (b) `useSupplier` returned `undefined` as the new supplier id. Both now generate the id.
- `tsc --noEmit` 0 errors (was 3). `next build` OK, shared JS 103 kB.
- **Not verified live:** the project `mgnmfvtksxhsgptptekf` is INACTIVE and its host does not resolve. The connected account gets 403 on restore, so the migration could not be applied or tested. Apply it from the Dashboard, then run the migration and login.
- **Open:** ESLint still reports 116 `no-explicit-any` errors across 37 files and 93 unused-variable warnings. These need a file-by-file cleanup and were not done in this pass.

## 4. NexPharm — audit (round 1 findings; see 3b for what changed)

| # | Sev | Finding | Evidence |
|---|---|---|---|
| N1 | **Critical (security)** | Every table has `for all to authenticated using (true) with check (true)`. Any logged-in user, from any pharmacy, can read and write all data (multi-tenant leak). | `supabase/migrations/202612230001_nexpharm_schema.sql` line ~204 |
| N2 | **High (security)** | `anon` role can SELECT all `pharmacies` rows. | `pharmacies_anon_select … to anon using (true)` |
| N3 | High (deps) | `next` critical advisory (fix: 15.5.31). `kysely` 0.28.16 (fix: 0.28.21). `lodash`, `lodash-es`, `nanoid`, `ws`, `es-toolkit`, `source-map-js` high. `sharp`, `postcss` high via `next`. | `npm audit --omit=dev`: 1 critical, 9 high, 2 moderate |
| N4 | Medium | Same install weight issue (746 MB node_modules, npm). Not pruned or moved to pnpm. | Measured earlier |
| N5 | Medium | Not linted or tested in this pass. | — |

**Recommended NexPharm fix (needs your approval):** copy DeepH1X's membership-scoped policies, remove the `anon` pharmacies policy, upgrade `next` to 15.5.31 and `kysely` to 0.28.21, then run `npm audit` and the test suites again.

## 5. Blockers that need you (cannot be done from here)

1. **PowerSync instance** for server sync. Without it the register is device-only (Rule 65 retention not met). Create the instance in PowerSync Cloud, connect it to Supabase, and send me the instance URL. I will then write the sync rules and test end to end.
2. **Amplify deploy.** Needs AWS access. Use `amplify.yml` in the Amplify console (ap-south-1), with the env vars listed in section 5.
3. **NexPharm restore.** Restore project `mgnmfvtksxhsgptptekf` in the Dashboard, then run migration `202612230002` in the SQL editor and test login.
4. **Test photo cleanup.** Dashboard → Storage → `prescriptions` → delete the 55 test files. Or send me the service role key for this session and I will delete them through the API.
5. **NexPharm lint cleanup** (116 `any`, 93 unused vars). Say "haan" and I will do it file by file.

## 5b. Deploy checklist (DeepH1X)

- [ ] Commit `pnpm-lock.yaml` and `package.json` (with `packageManager`, `pnpm.onlyBuiltDependencies`, `pnpm.overrides`). Do not commit `package-lock.json`.
- [ ] Apply migrations `202612230001`, `202612230002`, `202612230003` in order (003 is already applied to project `dnovayqxgahdkdgdmdny`).
- [ ] Set Amplify env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_POWERSYNC_URL`, `NEXT_TELEMETRY_DISABLED=1`. The service-role key must never be a `NEXT_PUBLIC_*` variable.
- [x] Demo auth user banned on live project. [ ] Keep `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` unset in Amplify.
- [ ] Apply migration `202612230004` (already applied to `dnovayqxgahdkdgdmdny`).
- [ ] Set up PowerSync instance and sync rules (blocker, see 3.1).
- [ ] Re-run `pnpm audit`, `pnpm run lint`, `pnpm run test:unit`, and the live RLS SQL test after every change.
