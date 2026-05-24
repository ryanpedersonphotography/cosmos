#!/usr/bin/env bash
set -euo pipefail

WORKSPACE="${1:?Usage: phase-6.sh <workspace-path>}"
cd "$WORKSPACE"

CHECKS_PASSED=0

# ─── Category A — Filesystem assertions ────────────────────────────────────

## CHECK_A1 — third tool lib files exist
echo "## CHECK_A1 — third tool lib files exist"
[[ -f "$WORKSPACE/libs/tool/markdown-preview/src/index.ts" ]] || { echo "## FAIL: CHECK_A1 — missing src/index.ts" >&2; exit 1; }
[[ -f "$WORKSPACE/libs/tool/markdown-preview/src/lib/types.ts" ]] || { echo "## FAIL: CHECK_A1 — missing src/lib/types.ts" >&2; exit 1; }
[[ -f "$WORKSPACE/libs/tool/markdown-preview/src/lib/markdown-preview-component.tsx" ]] || { echo "## FAIL: CHECK_A1 — missing component file" >&2; exit 1; }
[[ -f "$WORKSPACE/libs/tool/markdown-preview/src/lib/markdown-preview-descriptor.ts" ]] || { echo "## FAIL: CHECK_A1 — missing descriptor file" >&2; exit 1; }
[[ -f "$WORKSPACE/libs/tool/markdown-preview/src/lib/markdown-preview-descriptor.spec.ts" ]] || { echo "## FAIL: CHECK_A1 — missing descriptor spec" >&2; exit 1; }
[[ -f "$WORKSPACE/libs/tool/markdown-preview/project.json" ]] || { echo "## FAIL: CHECK_A1 — missing project.json" >&2; exit 1; }
echo "## CHECK_A1 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

## CHECK_A2 — all three tools in app tools.ts
echo "## CHECK_A2 — all three tools in app tools.ts"
TOOLS_TS="$WORKSPACE/apps/world-builder-edition/src/app/tools.ts"
grep -q 'notesScratchpadTool' "$TOOLS_TS" || { echo "## FAIL: CHECK_A2 — notesScratchpadTool missing from tools.ts" >&2; exit 1; }
grep -q 'nodeMapTool' "$TOOLS_TS" || { echo "## FAIL: CHECK_A2 — nodeMapTool missing from tools.ts" >&2; exit 1; }
grep -q 'markdownPreviewTool' "$TOOLS_TS" || { echo "## FAIL: CHECK_A2 — markdownPreviewTool missing from tools.ts" >&2; exit 1; }
grep -q '@cosmos/tool-markdown-preview' "$TOOLS_TS" || { echo "## FAIL: CHECK_A2 — @cosmos/tool-markdown-preview import missing" >&2; exit 1; }
echo "## CHECK_A2 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

## CHECK_A3 — react-markdown in package.json
echo "## CHECK_A3 — react-markdown in package.json"
grep -q 'react-markdown' "$WORKSPACE/package.json" || { echo "## FAIL: CHECK_A3 — react-markdown not in package.json" >&2; exit 1; }
echo "## CHECK_A3 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

## CHECK_A4 — barrel exports correct symbols
echo "## CHECK_A4 — barrel exports correct symbols"
grep -q 'markdownPreviewTool' "$WORKSPACE/libs/tool/markdown-preview/src/index.ts" || { echo "## FAIL: CHECK_A4 — barrel missing markdownPreviewTool export" >&2; exit 1; }
grep -q 'MarkdownPreviewParams' "$WORKSPACE/libs/tool/markdown-preview/src/index.ts" || { echo "## FAIL: CHECK_A4 — barrel missing MarkdownPreviewParams export" >&2; exit 1; }
echo "## CHECK_A4 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

# ─── Category B — Static analysis assertions ──────────────────────────────

## CHECK_B1 — nx run-many -t lint,test,build fully green
echo "## CHECK_B1 — nx run-many -t lint,test,build"
npx nx run-many -t lint,test,build || { echo "## FAIL: CHECK_B1 — nx run-many failed" >&2; exit 1; }
echo "## CHECK_B1 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

## CHECK_B2 — descriptor id matches expected
echo "## CHECK_B2 — descriptor id is 'markdown-preview'"
grep -q "id: 'markdown-preview'" "$WORKSPACE/libs/tool/markdown-preview/src/lib/markdown-preview-descriptor.ts" || { echo "## FAIL: CHECK_B2 — descriptor id mismatch" >&2; exit 1; }
echo "## CHECK_B2 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

# ─── Category C — Runtime assertions (playwright) ────────────────────────

## CHECK_C1 — app serves + playwright Phase 6 smoke
echo "## CHECK_C1 — app serves + playwright Phase 6 smoke"
npx nx serve world-builder-edition --port=4200 &
SERVE_PID=$!
trap "kill $SERVE_PID 2>/dev/null || true" EXIT
npx wait-on http://localhost:4200 -t 30000 || { echo "## FAIL: CHECK_C1 — serve didn't come up" >&2; exit 1; }
npx playwright test --config=apps/world-builder-edition/playwright.smoke.config.ts --grep "Phase 6" || { echo "## FAIL: CHECK_C1 — playwright smoke failed" >&2; exit 1; }
kill $SERVE_PID 2>/dev/null || true
trap - EXIT
echo "## CHECK_C1 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

# ─── Category D — Tag + module-boundary assertions ────────────────────────

## CHECK_D1 — tag presence
echo "## CHECK_D1 — tag presence for markdown-preview"
grep -q '"type:tool"' "$WORKSPACE/libs/tool/markdown-preview/project.json" || { echo "## FAIL: CHECK_D1 — type:tool tag missing" >&2; exit 1; }
grep -q '"scope:markdown-preview"' "$WORKSPACE/libs/tool/markdown-preview/project.json" || { echo "## FAIL: CHECK_D1 — scope tag missing" >&2; exit 1; }
echo "## CHECK_D1 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

## CHECK_D2 — no cross-tool imports in any tool lib
echo "## CHECK_D2 — no cross-tool imports"
for TOOL_DIR in notes-scratchpad node-map markdown-preview; do
  TOOL_NAME="$TOOL_DIR"
  if grep -rE "from ['\"]@cosmos/tool-" "$WORKSPACE/libs/tool/$TOOL_DIR/src/" | grep -v "$TOOL_NAME" ; then
    echo "## FAIL: CHECK_D2 — cross-tool import found in $TOOL_DIR" >&2
    exit 1
  fi
done
echo "## CHECK_D2 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

# ─── Category E — Persistence assertions ──────────────────────────────────

## CHECK_E1 — storage key includes instanceId for all tools
echo "## CHECK_E1 — storage key includes instanceId for all tools"
for TOOL_DIR in notes-scratchpad node-map markdown-preview; do
  COMP_FILE=$(find "$WORKSPACE/libs/tool/$TOOL_DIR/src/lib" -name "*-component.tsx" | head -1)
  grep -q 'instanceId' "$COMP_FILE" || { echo "## FAIL: CHECK_E1 — instanceId missing in $TOOL_DIR component" >&2; exit 1; }
  grep -q "cosmos\.tool\.$TOOL_DIR\." "$COMP_FILE" || { echo "## FAIL: CHECK_E1 — storage key pattern wrong for $TOOL_DIR" >&2; exit 1; }
done
echo "## CHECK_E1 — PASS"
CHECKS_PASSED=$((CHECKS_PASSED + 1))

# ─── Final ─────────────────────────────────────────────────────────────────

echo "## SMOKE-PASS: phase-6 ($CHECKS_PASSED checks passed)"
