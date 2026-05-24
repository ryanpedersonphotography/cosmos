# Memory suggestions from the overnight build

These are candidate memory entries the user might want to save for future sessions.

---

## 1. Project memory: Cosmos NX monorepo exists and is at Phase 6 stopping point

The `cosmos/` NX monorepo at `/Users/ryanpederson/Cosmos/cosmos/` is live with 1 app (world-builder-edition), 1 UI lib (shell-system vendored), and 3 tool libs (notes-scratchpad, node-map, markdown-preview). All tools persist per-instance state. The operating contract is in `cosmos/AGENTS.md`. Future phases (7+) are deferred in `cosmos-monorepo-execution-plan.md` Appendix D.

---

## 2. Feedback memory: shell-system API diverges from spec examples

`defineTool` uses `label` + `Component` properties (not `title` + `render`). `useVersionedStorage` takes `(key, fallback, {currentVersion, migrate})` (not `{key, version, default}`). `instanceId` is injected via app.tsx `onPick` handler, not via a `panel` context object. Always read the vendored source at `libs/ui/shell-system/src/` rather than trusting spec pseudocode.

---

## 3. Feedback memory: dockview multi-instance requires explicit positioning

`addDockPanel` without a `position` arg places panels as inactive tabs in the same group. Only the active tab renders in DOM. Multi-instance tests (and UX) require `position: { referencePanel, direction: 'right' }` to place panels in separate split panes. Already wired in world-builder-edition app.tsx.

---

## 4. Reference memory: orchestrate-cosmos harness state + artifacts

Harness state: `/Users/ryanpederson/Cosmos/cosmos/.claude/orchestrate-cosmos/state.json`
Friction notes: `/Users/ryanpederson/Cosmos/cosmos/.claude/orchestrate-cosmos/friction-notes.md`
Lessons: `/Users/ryanpederson/Cosmos/cosmos/.claude/orchestrate-cosmos/lessons.md`
Morning report: `/Users/ryanpederson/Cosmos/cosmos/.claude/orchestrate-cosmos/morning-report.md`
Smoke tests: `/Users/ryanpederson/Cosmos/cosmos/.claude/orchestrate-cosmos/smoke-tests/phase-{0-6}.sh`
