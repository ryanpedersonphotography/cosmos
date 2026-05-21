# Runner book — orchestrate-roadmap e2e-harness-extraction run

**Skill version:** v3.1 (orchestrate-roadmap)
**Template versions:** executor v2, critic v2, troubleshooter v1, integrator v2, reflection v2, probe v1, amender v1, drift-auditor v2, phase-0-scaffolder v1
**Beta mode:** yes (skill-friction capture active for the duration of the run; this is the first real exercise of templates/phase-0-scaffolder.md v1 and the v3.1 amendments A3/A6/A7/A10)
**Date:** 2026-05-17
**Roadmap doc:** `/Users/ryanpederson/Cosmos/shell-system/docs/roadmap-e2e-harness.md`
**Config:** `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/config.json`
**State:** `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/state.json`
**Parent / candidate scope:** `/Users/ryanpederson/Cosmos/shell-system/.claude/orchestrate-roadmap/e2e-extraction-audit.md`
**Operating handoff:** `/Users/ryanpederson/Cosmos/shell-system/handoff.md`

---

## Top-level checklist — 2026 best-practice instruments

- [ ] Stall watchdog armed (`policy.stall_watchdog_enabled: true`, threshold 25 min, poll 5 min)
- [ ] Drift audit configured (Step 2.1 runs `templates/drift-auditor.md` v2 as final sub-agent)
- [ ] Gemini fallback wired (`policy.gemini_consult_before_unfixable: true`; helper at `.claude/orchestrate-roadmap/gemini-consult.sh`; `which gemini` resolves)
- [ ] Bypass-permissions confirm in place (sub-agents dispatched with `mode: "bypassPermissions"` per skill convention)
- [ ] Unmissable final report enabled (`RUN-COMPLETE.md` or `issues.md` + chat banner prefixed `=== ORCHESTRATOR FINAL REPORT ===`)
- [ ] Beta-mode skill-friction capture active (`.claude/orchestrate-roadmap/skill-friction.md` initialized with Phase 0 findings + A12 first-use observations; sub-agents instructed to append friction observations)
- [ ] v3.1 amendment first-use watchlist: A3 (Executor commits before GREEN), A6 (Critic git-inspection fallback if A3 fails), A7 (Reflection multi-pattern selection), A10 (Integrator captures final_commit_stats; Drift-Auditor CHECK_C tightens to ±5%), A12 (templates/phase-0-scaffolder.md — first real use, completed at Phase 0)

---

## Per-sub-phase × per-stage checkboxes

DAG order: **1.1 → 1.2 → 1.3** (sequential; 1.2 may recursive-decompose into 1.2.x under `max_recursion_depth: 1`).

### Phase 1.1 — Harness scaffold + composition smoke

| Stage | Status | Notes |
|-------|--------|-------|
| Probe (none declared) | n/a | |
| Executor | [ ] | Watch: A3 commit-before-GREEN. New workspace `tests/e2e-app/` + 9 routes + 1 spec. LOC target ~250–400 src-LOC; > 500 = re-decompose. |
| Critic | [ ] | A6 git-inspection fallback should not trigger if A3 holds. |
| Troubleshooter (conditional) | n/a | |
| Integrator | [ ] | A10: capture `final_commit_stats` via `git show --shortstat`; MERGED line includes final-stats. |
| Reflection | [ ] | A7: multi-pattern selection. Likely classification `template-issue` or `repo-state` depending on what surfaced. |

### Phase 1.2 — Migrate 11 specs into harness routes

Unblocked when: 1.1 status `completed`.

| Stage | Status | Notes |
|-------|--------|-------|
| Probe (none declared) | n/a | |
| Executor | [ ] | Recursive decomposition allowed (max depth 1). If split, each 1.2.x carries its own row. Spec assertions BYTE-IDENTICAL (config non-negotiable #6) — load-bearing. |
| Critic | [ ] | Watch for "improved an assertion" violations. |
| Troubleshooter (conditional) | [ ] | If a spec migration uncovers a missing primitive: friction-note + inline workaround OR defer; do NOT author new primitive. |
| Integrator | [ ] | If decomposed into 1.2.x, each gets its own Integrator pass. |
| Reflection | [ ] | |

### Phase 1.3 — Capture demo issues + delete the three demos

Unblocked when: 1.2 status `completed`.

| Stage | Status | Notes |
|-------|--------|-------|
| Probe (none declared) | n/a | |
| Executor | [ ] | docs/demo-issues-for-rebuild.md FIRST (commit/stage before any `rm -rf`). Then delete + grep-rewrite. Confirm `git grep -E "ide-demo\|story-workspace\|db-explorer"` returns only allowlisted historical matches at end. |
| Critic | [ ] | Verify rebuild punch-list has at minimum the 4 user-flagged gestures; verify pruning is repo-wide. |
| Troubleshooter (conditional) | [ ] | |
| Integrator | [ ] | Final phase — sets up clean state for next candidate. |
| Reflection | [ ] | |

---

## Final-report gate

- [ ] All sub-phases in `{completed, needs_attention, blocked}` — no `pending` left
- [ ] Drift audit dispatched + status captured (CLEAN expected per A9/A10 tightened checks)
- [ ] Stall watchdog stopped (`TaskStop <watchdog-id>` on background Monitor)
- [ ] `RUN-COMPLETE.md` written (all completed + CLEAN path) OR `issues.md` (any unresolved)
- [ ] Chat message emitted with `=== ORCHESTRATOR FINAL REPORT ===` prefix
- [ ] No `git push` performed; no branches deleted (post-run cleanup is user-directed)
- [ ] Beta-loop trigger: read `.claude/orchestrate-roadmap/skill-friction.md`; propose `skill-amendments.md` for v3.1 → v3.2 if there are confirmed observations (especially around A12 first-use)
