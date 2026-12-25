#!/usr/bin/env bash
# Compiles the pure TS helpers to a temp dir and runs Node assertions against them.
# Usage: bash tests/unit/run-unit.sh   (from the project root)
set -euo pipefail
OUT=$(mktemp -d)
pnpm exec tsc src/lib/powersync/sync-errors.ts src/lib/local-date.ts src/lib/compliance.ts src/lib/register-checks.ts src/lib/roles.ts src/lib/email.ts --rootDir src \
  --outDir "$OUT" --module commonjs --target es2020 --skipLibCheck >/dev/null
TZ=Asia/Kolkata node tests/unit/unit.cjs "$OUT"
rm -rf "$OUT"
