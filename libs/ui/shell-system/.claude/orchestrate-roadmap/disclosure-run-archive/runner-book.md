# Runner book — orchestrate-roadmap disclosure-primitives run

**Skill version:** v3.2 (orchestrate-roadmap)
**Template versions:** executor v2, critic v2, troubleshooter v1, integrator v2, reflection v2, probe v1, amender v1, drift-auditor v2, phase-0-scaffolder v2
**Beta mode:** yes (skill-friction capture active; this is the first real run on v3.2 amendments A14, A15, A16, R2)
**Date:** 2026-05-17
**Roadmap doc:** `/Users/ryanpederson/Cosmos/shell-system/docs/roadmap-disclosure.md`
**Config:** `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/config.json`
**State:** `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/state.json`
**Parent / candidate scope:** `/Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md` lines 675-695

---

## Top-level checklist — 2026 best-practice instruments

- [ ] Stall watchdog armed (`policy.stall_watchdog_enabled: true`, threshold 25 min, poll 5 min)
- [ ] Drift audit configured (final sub-agent runs `templates/drift-auditor.md` v2)
- [ ] Gemini fallback wired (`policy.gemini_consult_before_unfixable: true`; helper at `.claude/orchestrate-roadmap/gemini-consult.sh` confirmed executable; `gemini-consults/` exists)
- [ ] Bypass-permissions confirm in place (sub-agents dispatched with `mode: "bypassPermissions"`)
- [ ] Unmissable final report enabled (`RUN-COMPLETE.md` or `issues.md` + chat banner prefixed `=== ORCHESTRATOR FINAL REPORT ===`)
- [ ] Beta-mode skill-friction capture active (`.claude/orchestrate-roadmap/skill-friction.md` initialized with Phase 0 findings)
- [ ] v3.2 amendment first-use watchlist: A14 (composite scope, pre-init reflection, idempotent gemini-consult, skip-if-N/A, human-readable Step 10 summary, NEW Step 0a biome-ignore pre-flight), A15 (deletion-phase artifacts — N/A here), A16 (decorative-by-default a11y — N/A here), R2 (biome.json worktree-root ignore — VERIFIED OK)

---

## Per-sub-phase × per-stage checkboxes

DAG order: **1.1 → 1.2 → 1.3** (sequential).

### Phase 1.1 — `useDisclosure` headless hook

| Stage | Status | Notes |
|-------|--------|-------|
| Probe | [ ] | `useshell-controlled-uncontrolled-shape`, `versioned-storage-options-shape` |
| Executor | [ ] | Watch A3 (commit-before-GREEN). New dir `src/disclosure/`, hook + types + barrel; vitest covers controlled+uncontrolled+a11y prop bundlers. |
| Critic | [ ] | CHECK_ADR_BASELINE unchanged (no registry boundary). CHECK_1 allowlist: `src/disclosure/**`, `tests/use-disclosure.test.tsx`, `src/index.ts`. |
| Troubleshooter (conditional) | n/a | |
| Integrator | [ ] | A10: capture `final_commit_stats`. |
| Reflection | [ ] | A7: multi-pattern selection. |

### Phase 1.2 — `Reveal` component + mount policy

Unblocked when: 1.1 status `completed`.

| Stage | Status | Notes |
|-------|--------|-------|
| Probe | [ ] | `shell-motion-tokens`, `jsdom-var-resolution` |
| Executor | [ ] | REUSES motion tokens (`--shell-dur-fast`, `--shell-ease`). NO new tokens. NO `pnpm tokens`. Two e2e-app routes registered. |
| Critic | [ ] | Verify no edits to `src/tokens/**` or `tokens/foundation.json`. Verify CSS-text invariant approach (not `getComputedStyle` in jsdom). |
| Troubleshooter (conditional) | [ ] | |
| Integrator | [ ] | |
| Reflection | [ ] | |

### Phase 1.3 — `ShellRegionToggle` + starter-workspace wiring

Unblocked when: 1.2 status `completed`.

| Stage | Status | Notes |
|-------|--------|-------|
| Probe | [ ] | `panel-action-prop-shape`, `icons-import-convention` |
| Executor | [ ] | Compose ambient `useShell()` + `PanelAction` shape + default chevron icon. ONE button added to `examples/starter-workspace/src/App.tsx` (minimal). Register `/region-toggle` route. |
| Critic | [ ] | Verify `src/shell/shell.tsx` internals untouched. Verify starter-workspace edit is minimal (one button). |
| Troubleshooter (conditional) | [ ] | |
| Integrator | [ ] | Final phase — sets up clean state for next candidate. |
| Reflection | [ ] | |

---

## Final-report gate

- [ ] All sub-phases in `{completed, needs_attention, blocked}` — no `pending` left
- [ ] Drift audit dispatched + status captured (CLEAN expected)
- [ ] Stall watchdog stopped (`TaskStop <watchdog-id>` on background Monitor)
- [ ] `RUN-COMPLETE.md` written (all completed + CLEAN path) OR `issues.md` (any unresolved)
- [ ] Chat message emitted with `=== ORCHESTRATOR FINAL REPORT ===` prefix
- [ ] No `git push` performed; no branches deleted (post-run cleanup is user-directed)
- [ ] Beta-loop trigger: read `.claude/orchestrate-roadmap/skill-friction.md`; propose `skill-amendments.md` for v3.2 → v3.3 if confirmed observations
