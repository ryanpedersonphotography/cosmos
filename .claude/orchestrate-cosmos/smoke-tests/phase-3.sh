#!/usr/bin/env bash
set -euo pipefail

WORKSPACE="${1:?Usage: phase-3.sh <workspace-path>}"
cd "$WORKSPACE"
PASS_COUNT=0

# ─── Category A — Filesystem assertions ──────────────────────────────────────

## CHECK_A1 — app main.tsx exists
echo "## CHECK_A1 — app main.tsx exists"
[[ -f "$WORKSPACE/apps/world-builder-edition/src/main.tsx" ]] || { echo "## FAIL: CHECK_A1 — missing apps/world-builder-edition/src/main.tsx" >&2; exit 1; }
echo "## CHECK_A1 — PASS"
PASS_COUNT=$((PASS_COUNT + 1))

## CHECK_A2 — app/tools.ts exists with createToolRegistry
echo "## CHECK_A2 — app/tools.ts exists with createToolRegistry([])"
[[ -f "$WORKSPACE/apps/world-builder-edition/src/app/tools.ts" ]] || { echo "## FAIL: CHECK_A2 — missing apps/world-builder-edition/src/app/tools.ts" >&2; exit 1; }
grep -q 'createToolRegistry' "$WORKSPACE/apps/world-builder-edition/src/app/tools.ts" || { echo "## FAIL: CHECK_A2 — tools.ts does not contain createToolRegistry" >&2; exit 1; }
echo "## CHECK_A2 — PASS"
PASS_COUNT=$((PASS_COUNT + 1))

## CHECK_A3 — app/app.tsx imports tools + DockSurface + AddToolMenu
echo "## CHECK_A3 — app/app.tsx imports tools + DockSurface + AddToolMenu"
APP_FILE="$WORKSPACE/apps/world-builder-edition/src/app/app.tsx"
[[ -f "$APP_FILE" ]] || { echo "## FAIL: CHECK_A3 — missing app.tsx" >&2; exit 1; }
grep -q 'DockSurface' "$APP_FILE" || { echo "## FAIL: CHECK_A3 — app.tsx does not import DockSurface" >&2; exit 1; }
grep -q 'AddToolMenu' "$APP_FILE" || { echo "## FAIL: CHECK_A3 — app.tsx does not import AddToolMenu" >&2; exit 1; }
grep -q "from './tools'" "$APP_FILE" || { echo "## FAIL: CHECK_A3 — app.tsx does not import from ./tools" >&2; exit 1; }
echo "## CHECK_A3 — PASS"
PASS_COUNT=$((PASS_COUNT + 1))

# ─── Category B — Static analysis assertions ─────────────────────────────────

## CHECK_B1 — nx lint world-builder-edition passes
echo "## CHECK_B1 — nx lint world-builder-edition"
npx nx lint world-builder-edition || { echo "## FAIL: CHECK_B1 — nx lint world-builder-edition failed" >&2; exit 1; }
echo "## CHECK_B1 — PASS"
PASS_COUNT=$((PASS_COUNT + 1))

## CHECK_B2 — nx build world-builder-edition succeeds
echo "## CHECK_B2 — nx build world-builder-edition"
npx nx build world-builder-edition || { echo "## FAIL: CHECK_B2 — nx build world-builder-edition failed" >&2; exit 1; }
echo "## CHECK_B2 — PASS"
PASS_COUNT=$((PASS_COUNT + 1))

# ─── Category C — Runtime assertions (headless playwright) ───────────────────

## CHECK_C1 — app serves + playwright smoke tests pass
echo "## CHECK_C1 — app serves + playwright smoke tests"
npx nx serve world-builder-edition --port=4200 &
SERVE_PID=$!
trap "kill $SERVE_PID 2>/dev/null || true; wait $SERVE_PID 2>/dev/null || true" EXIT
npx wait-on http://localhost:4200 -t 30000 || { echo "## FAIL: CHECK_C1 — serve didn't come up within 30s" >&2; exit 1; }
cd "$WORKSPACE/apps/world-builder-edition"
npx playwright test --config=playwright.smoke.config.ts || { echo "## FAIL: CHECK_C1 — playwright smoke tests failed" >&2; exit 1; }
cd "$WORKSPACE"
kill $SERVE_PID 2>/dev/null || true
wait $SERVE_PID 2>/dev/null || true
trap - EXIT
echo "## CHECK_C1 — PASS"
PASS_COUNT=$((PASS_COUNT + 1))

# ─── Category D — Tag assertions ─────────────────────────────────────────────

## CHECK_D1 — app tagged type:app + scope:world-builder
echo "## CHECK_D1 — app tagged type:app + scope:world-builder"
grep -q '"type:app"' "$WORKSPACE/apps/world-builder-edition/project.json" || { echo "## FAIL: CHECK_D1 — type:app tag missing" >&2; exit 1; }
grep -q '"scope:world-builder"' "$WORKSPACE/apps/world-builder-edition/project.json" || { echo "## FAIL: CHECK_D1 — scope:world-builder tag missing" >&2; exit 1; }
echo "## CHECK_D1 — PASS"
PASS_COUNT=$((PASS_COUNT + 1))

# ─── Final ────────────────────────────────────────────────────────────────────

echo "## SMOKE-PASS: phase-3 ($PASS_COUNT checks passed)"
