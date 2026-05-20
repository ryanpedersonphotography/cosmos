#!/usr/bin/env bash
set -euo pipefail

WORKSPACE="${1:?Usage: phase-4.sh <workspace-path>}"
cd "$WORKSPACE"

CHECKS_PASSED=0

# ─── Category A — Filesystem assertions ────────────────────────────────────

## CHECK_A1 — lib files exist
echo "## CHECK_A1 — lib files exist"
[[ -f "$WORKSPACE/libs/tool/notes-scratchpad/src/index.ts" ]] || { echo "## FAIL: CHECK_A1 — missing src/index.ts" >&2; exit 1; }
[[ -f "$WORKSPACE/libs/tool/notes-scratchpad/src/lib/types.ts" ]] || { echo "## FAIL: CHECK_A1 — missing src/lib/types.ts" >&2; exit 1; }
[[ -f "$WORKSPACE/libs/tool/notes-scratchpad/src/lib/notes-scratchpad-component.tsx" ]] || { echo "## FAIL: CHECK_A1 — missing component file" >&2; exit 1; }
[[ -f "$WORKSPACE/libs/tool/notes-scratchpad/src/lib/notes-scratchpad-descriptor.ts" ]] || { echo "## FAIL: CHECK_A1 — missing descriptor file" >&2; exit 1; }
[[ -f "$WORKSPACE/libs/tool/notes-scratchpad/src/lib/notes-scratchpad-descriptor.spec.ts" ]] || { echo "## FAIL: CHECK_A1 — missing descriptor spec" >&2; exit 1; }
[[ -f "$WORKSPACE/libs/tool/notes-scratchpad/project.json" ]] || { echo "## FAIL: CHECK_A1 — missing project.json" >&2; exit 1; }
echo "## CHECK_A1 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

## CHECK_A2 — barrel exports correct symbols
echo "## CHECK_A2 — barrel exports correct symbols"
grep -q 'notesScratchpadTool' "$WORKSPACE/libs/tool/notes-scratchpad/src/index.ts" || { echo "## FAIL: CHECK_A2 — barrel missing notesScratchpadTool export" >&2; exit 1; }
grep -q 'NotesScratchpadParams' "$WORKSPACE/libs/tool/notes-scratchpad/src/index.ts" || { echo "## FAIL: CHECK_A2 — barrel missing NotesScratchpadParams export" >&2; exit 1; }
echo "## CHECK_A2 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

# ─── Category B — Static analysis assertions ──────────────────────────────

## CHECK_B1 — nx build notes-scratchpad
echo "## CHECK_B1 — nx build notes-scratchpad"
npx nx build notes-scratchpad || { echo "## FAIL: CHECK_B1 — nx build notes-scratchpad failed" >&2; exit 1; }
echo "## CHECK_B1 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

## CHECK_B2 — nx test notes-scratchpad
echo "## CHECK_B2 — nx test notes-scratchpad"
npx nx test notes-scratchpad || { echo "## FAIL: CHECK_B2 — nx test notes-scratchpad failed" >&2; exit 1; }
echo "## CHECK_B2 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

## CHECK_B3 — nx lint notes-scratchpad
echo "## CHECK_B3 — nx lint notes-scratchpad"
npx nx lint notes-scratchpad || { echo "## FAIL: CHECK_B3 — nx lint notes-scratchpad failed" >&2; exit 1; }
echo "## CHECK_B3 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

## CHECK_B4 — nx build world-builder-edition (app still builds with new tool)
echo "## CHECK_B4 — nx build world-builder-edition"
npx nx build world-builder-edition || { echo "## FAIL: CHECK_B4 — app build failed" >&2; exit 1; }
echo "## CHECK_B4 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

## CHECK_B5 — descriptor id matches expected
echo "## CHECK_B5 — descriptor id is 'notes-scratchpad'"
grep -q "id: 'notes-scratchpad'" "$WORKSPACE/libs/tool/notes-scratchpad/src/lib/notes-scratchpad-descriptor.ts" || { echo "## FAIL: CHECK_B5 — descriptor id mismatch" >&2; exit 1; }
echo "## CHECK_B5 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

# ─── Category C — Runtime assertions (playwright) ────────────────────────

## CHECK_C1 — app serves + playwright smoke
echo "## CHECK_C1 — app serves + playwright smoke"
npx nx serve world-builder-edition --port=4200 &
SERVE_PID=$!
trap "kill $SERVE_PID 2>/dev/null || true" EXIT
npx wait-on http://localhost:4200 -t 30000 || { echo "## FAIL: CHECK_C1 — serve didn't come up" >&2; exit 1; }
npx playwright test --config=apps/world-builder-edition/playwright.smoke.config.ts || { echo "## FAIL: CHECK_C1 — playwright smoke failed" >&2; exit 1; }
kill $SERVE_PID 2>/dev/null || true
trap - EXIT
echo "## CHECK_C1 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

# ─── Category D — Tag + module-boundary assertions ────────────────────────

## CHECK_D1 — tag presence
echo "## CHECK_D1 — tag presence"
grep -q '"type:tool"' "$WORKSPACE/libs/tool/notes-scratchpad/project.json" || { echo "## FAIL: CHECK_D1 — type:tool tag missing" >&2; exit 1; }
grep -q '"scope:notes-scratchpad"' "$WORKSPACE/libs/tool/notes-scratchpad/project.json" || { echo "## FAIL: CHECK_D1 — scope tag missing" >&2; exit 1; }
echo "## CHECK_D1 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

## CHECK_D2 — no cross-tool imports
echo "## CHECK_D2 — no cross-tool imports"
if grep -rE "from ['\"]@cosmos/tool-" "$WORKSPACE/libs/tool/notes-scratchpad/src/" | grep -v 'notes-scratchpad' ; then
  echo "## FAIL: CHECK_D2 — cross-tool import found" >&2
  exit 1
fi
echo "## CHECK_D2 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

# ─── Category E — Persistence assertions ──────────────────────────────────

## CHECK_E1 — storage key includes instanceId
echo "## CHECK_E1 — storage key includes instanceId"
grep -q 'instanceId' "$WORKSPACE/libs/tool/notes-scratchpad/src/lib/notes-scratchpad-component.tsx" || { echo "## FAIL: CHECK_E1 — storage key missing instanceId" >&2; exit 1; }
grep -q 'cosmos\.tool\.notes-scratchpad\.' "$WORKSPACE/libs/tool/notes-scratchpad/src/lib/notes-scratchpad-component.tsx" || { echo "## FAIL: CHECK_E1 — storage key pattern wrong" >&2; exit 1; }
echo "## CHECK_E1 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

# ─── Final ─────────────────────────────────────────────────────────────────

echo "## SMOKE-PASS: phase-4 ($CHECKS_PASSED checks passed)"
