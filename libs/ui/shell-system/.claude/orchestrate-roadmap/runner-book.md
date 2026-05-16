# Runner book — orchestrate-roadmap Icons run

**Skill version:** v3 (orchestrate-roadmap)
**Template versions:** executor v1, critic v1, troubleshooter v1, integrator v1, reflection v1, probe v1, amender v1, drift-auditor v1
**Beta mode:** yes (skill-friction capture active for the duration of the run)
**Date:** 2026-05-16
**Roadmap doc:** `/Users/ryanpederson/Cosmos/shell-system/docs/roadmap-icons-primitives.md`
**Config:** `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/config.json`
**State:** `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/state.json`

---

## Top-level checklist — 2026 best-practice instruments

- [x] Stall watchdog armed (`policy.stall_watchdog_enabled: true`, threshold 25 min, poll 5 min) — Monitor task bc3ey50rs
- [x] Drift audit configured (Step 2.1 runs `templates/drift-auditor.md` as final sub-agent)
- [x] Gemini fallback wired (`policy.gemini_consult_before_unfixable: true`; helper at `.claude/orchestrate-roadmap/gemini-consult.sh`; `which gemini` resolves at /opt/homebrew/bin/gemini)
- [x] Bypass-permissions confirm in place (sub-agents dispatched with `mode: "bypassPermissions"` per skill convention)
- [x] Unmissable final report enabled (`RUN-COMPLETE.md` or `issues.md` + chat banner prefixed `=== ORCHESTRATOR FINAL REPORT ===`)
- [x] Beta-mode skill-friction capture active (`.claude/orchestrate-roadmap/skill-friction.md` initialized; sub-agents instructed to append friction observations)

---

## Per-sub-phase × per-stage checkboxes

DAG order: **1.1 → 1.3**. (Phase 1.2 `IconButton` was decomposed and dropped at Phase 0; see `docs/roadmap-icons-primitives.md` "Decomposition rationale".)

### Phase 1.1 — Icon primitives + tests

| Stage | Status | Notes |
|-------|--------|-------|
| Probe (n/a — no probes declared) | n/a | |
| Executor | [x] GREEN | 12 files / +584/-14; 8 spec + 2 auto-regen + 2 out-of-spec justified (tsup.config.ts CSS-bundle wiring; .claude/orchestrate-roadmap/config.json Phase 0 biome whitespace); 1 justified biome-ignore on IconShell |
| Critic | [x] PASS 8/8 | tsup + config.json whitespace flagged as SOFT-OBSERVATIONS not CONCERNs; all token vars resolve; baselines unchanged |
| Troubleshooter (conditional) | n/a | Not invoked — Critic passed |
| Integrator | [x] MERGED | commit 3e9f4aa; ff-only merge; no rebase needed |
| Reflection | [x] LOGGED | template-issue / `new-primitive-css-not-in-bundle-manifest`; friction-note + skill-friction added |

### Phase 1.3 — Example-app migration + e2e smoke

Blocked on: 1.1.

| Stage | Status | Notes |
|-------|--------|-------|
| Probe (n/a — no probes declared) | n/a | |
| Executor | [ ] | |
| Critic | [ ] | |
| Troubleshooter (conditional) | [ ] | Only if Critic FAIL or Executor FAILED |
| Integrator | [ ] | ff-only merge with rebase fallback |
| Reflection | [ ] | Appends to `lessons.md`; classification logged |

---

## Final-report gate

- [ ] All sub-phases in `{completed, needs_attention, blocked}` — no `pending` left
- [ ] Drift audit dispatched + status captured (CLEAN or DRIFT-DETECTED)
- [ ] Stall watchdog stopped (`TaskStop` on the background Monitor)
- [ ] `RUN-COMPLETE.md` (all completed + CLEAN) OR `issues.md` (anything partial/blocked) written
- [ ] Chat message emitted with `=== ORCHESTRATOR FINAL REPORT ===` prefix
- [ ] No `git push` performed; no branches deleted
