# RUN-COMPLETE — shell-system disclosure-primitives orchestrate-roadmap

**Status:** ALL 3 PHASES COMPLETED AND VERIFIED.
**Run date:** 2026-05-17
**Drift audit:** CLEAN — 13/13 passed.
**Master HEAD:** `24f0b67`
**Skill version exercised:** v3.2 (first real run after the v3.2 beta amendments landed in the prior e2e-harness-extraction session).
**Prior run:** e2e-harness-extraction — its RUN-COMPLETE.md is preserved in git history before this overwrite; full artifacts under `.claude/orchestrate-roadmap/e2e-harness-run-archive/`.

---

## Shipped commits (on master, NOT pushed)

| Phase | Title | Commit | Files | +/– |
|---|---|---|---|---|
| 0 (scaffold) | Phase 0 scaffold — Disclosure / Reveal Behavior Primitives | `9e855ea` | 8 | +545 / −11 |
| 1.1 | useDisclosure headless hook | `fbb97d5` | 7 | +496 / −0 |
| — | Document phase 1.1 reflection | `a334e83` | 3 | +54 / −24 |
| 1.2 | Reveal component + mount policy | `e020a2d` | 11 | +780 / −4 |
| — | Document phase 1.2 reflection | `e7e5280` | 3 | +38 / −10 |
| 1.3 | ShellRegionToggle + starter-workspace wiring | `0bfe39b` | 10 | +565 / −6 |
| — | Document phase 1.3 reflection | `24f0b67` | 3 | +43 / −10 |

Pre-scaffold archive: `fd805e0` (rename of 9 e2e-harness-extraction artifacts into `e2e-harness-run-archive/`).

---

## What shipped

**3 new public exports in `src/index.ts`:**
- `useDisclosure({ id?, open?, defaultOpen?, onOpenChange? }) → { open, show, hide, toggle, getTriggerProps, getContentProps }` — headless hook mirroring the project's controlled/uncontrolled convention (per Shell's `collapsed`/`defaultCollapsed`/`onCollapsedChange` shape; callback fires in both modes).
- `<Reveal open mountPolicy="lazy"|"always"|"unmount">` — wrapper consuming existing `--shell-dur-fast` + `--shell-ease` motion tokens; `useSyncExternalStore`-driven `prefers-reduced-motion`; consumer `style` prop wins over Reveal's transition keys.
- `<ShellRegionToggle region label icon? collapsedIcon? onClick?>` — declarative binding composing `PanelAction` + ambient `useShell()` + state-dependent default chevron; covers all 5 region keys.

**3 new e2e-app routes** (under `tests/e2e-app/src/routes/`): `disclosure-hook.tsx`, `reveal-mount-policy.tsx`, `region-toggle.tsx`. Wired into the route registry. Playwright specs land alongside.

**1 minimal consumer demo edit:** `examples/starter-workspace/src/App.tsx` gains ONE `<ShellRegionToggle>` button in a panel header (12-line diff; no redesign).

**Tokens:** NONE added. Reveal reuses existing `--shell-dur-fast` / `--shell-ease`. `tokens/foundation.json` and `src/tokens/**` untouched (per user decision 2; verified by drift audit CHECK_4 + CHECK_I).

---

## Run quality metrics

| Metric | Value |
|---|---|
| Phases requiring Troubleshooter | 0 / 3 |
| Critic re-checks | 0 (every phase passed first try) |
| Critic invocations | 3 (one per phase) |
| Gemini fallback consults | 0 |
| Stall watchdog alerts | 0 |
| Auto-amends triggered | 0 (no template-issue failure patterns recorded) |
| Net src LOC added | ~1841 across the 3 phase merges (496 + 780 + 565) |
| Net test LOC added | included in the 1841; vitest + Playwright across all 3 routes |
| `pnpm ready` green on master | YES (450/450 unit + 62 e2e-app + 5 starter-workspace at audit time) |
| Public-API additions | 3 value exports + 8 type exports |

---

## Drift audit summary

13/13 checks PASS:
- Commit existence + messages + trailers all verified.
- `final_commit_stats` matched `git show --shortstat` exactly (0% drift on all 3 phases — A10 amendment payoff).
- No orphan branches (all 9 phase/* branches across this + prior runs are ancestors of master).
- Artifact files all present + non-empty; `template-history.md` correctly header-only since zero troubleshooter cycles fired (CHECK_E v3.1 body-content rule).
- Template versions match state.json: executor/critic/integrator/reflection/drift-auditor/phase-0-scaffolder v2; troubleshooter/probe/amender v1.
- `biome.json` still ignores both `.claude/orchestrate-roadmap/**` and `.claude/worktrees/**` (R2 amendment intact across this run).
- Repo health on master: typecheck OK, lint OK with zero warnings, 450/450 tests passing.
- `docs/roadmap-disclosure.md` has all 3 phase sections + the Decomposition-rationale subsection documenting the 2 drift strips.

Full report: `.claude/orchestrate-roadmap/drift-audit.md`.

---

## v3.2 first-real-run validation

This was the first orchestrate-roadmap run after the v3.2 beta amendments landed in the e2e-harness-extraction session. All v3.2 amendments fired cleanly:

- **A14 (phase-0-scaffolder v2 bundle)** — all 6 sub-changes worked first try:
  - A14(a) composite candidate scope language — clean (single source per the dispatch).
  - A14(b) `reflection: null` pre-init in state.json — verified by Reflection's update path (each phase's `reflection` field flipped from `null` to populated cleanly; no `undefined`-key errors).
  - A14(c) idempotent gemini-consult.sh + gemini-consults/ — both pre-existed from the prior run; scaffolder correctly skipped the copy. Logged as a successful idempotency observation, not friction.
  - A14(d) "skip if N/A" pre-publish rule prefixes — Disclosure correctly skipped the deletion-phase, ASCII-glyph, and decorative-a11y rules (none apply).
  - A14(e) human-readable summary in Step 10 — present.
  - A14(f) Step 0a biome pre-flight — reported OK (R2 still landed); skill-friction logged the OK signal.
- **A15 (deletion-phase artifacts rule)** — N/A for Disclosure; correctly skipped.
- **A16 (state-schema reflection field)** — pre-initialized at scaffold time; Reflection updates worked.
- **R2 (biome.json worktree-ignore)** — verified intact by CHECK_K (lint zero-warnings under heap-bumped Node).

Plus the executor/critic/integrator/reflection/drift-auditor v2 templates all exercised in a real run for the first time. No template-issue classifications fired (3/3 phases were `non-issue`), so no auto-amends triggered.

---

## Friction-notes highlights (cross-phase value)

Three lessons captured in `.claude/orchestrate-roadmap/friction-notes.md` for downstream runs (IDE-Style Behaviors, MCP Server, etc.):

1. **Prop-bundler handler arity** (Phase 1.1) — when a headless hook bundles a DOM handler that wraps a zero-arg internal action, type the prop as `() => void` rather than the widest-event signature. Makes consumer call-sites honest.
2. **Consumer `style` wins over component-managed inline styles** (Phase 1.2) — when a component sets its own inline styles AND accepts a `style` prop, make the merge precedence explicit in spec + tests. Reveal merges consumer-last; document this pattern in the public-api doc.
3. **Spec ambiguity → JSDoc resolution** (Phase 1.3) — when a roadmap spec is genuinely ambiguous between two reasonable prop-shape behaviors, the Executor's choice + JSDoc-of-the-trade-off is the right escape hatch. Don't freeze to ask the user; don't escalate to spec-amendment unless the ambiguity is load-bearing.

---

## Decisions awaiting user (post-run beta loop)

The post-run beta loop reads `.claude/orchestrate-roadmap/skill-friction.md` and proposes v3.2 → v3.3 amendments. **None of the soft observations from this run rise to the auto-amend threshold (3 confirmed `template-issue` failure-pattern hits) — there were zero template-issue classifications.** Suggested amendments to evaluate before the next run:

1. **A13 (deferred from v3.1 + v3.2)** — auto-amend rule-change for cross-phase rediscoveries. Still no signal; **defer again** unless a future run produces 3+ template-issue patterns.
2. **A17 candidate (consumer-style-precedence convention)** — promote Phase 1.2's friction-note into a `references/roadmap-conventions.md` line so future Phase 0 scaffolders surface "style-prop precedence" automatically when a primitive accepts both `style` AND manages inline styles. **Recommended.**
3. **A18 candidate (JSDoc spec-ambiguity escape hatch)** — add a one-line guidance to `templates/executor.md` and `templates/critic.md`: ambiguous spec clauses can be resolved by Executor + JSDoc-documentation; Critic should treat as SOFT-OBSERVATION (not CONCERN) absent a contract-break. **Recommended.**
4. **A19 candidate (state.json artifact-commit cadence)** — orchestrator commits artifact updates (state.json + friction-notes + lessons.md) between phases via Sub-step 1.0. This worked but adds 3 extra commits per run. Consider whether to batch the artifact commits at end-of-run instead (trade-off: late-run resume-from-state.json becomes less helpful). **Defer to next-run feedback.**

These are CANDIDATES, not auto-amends. The user reviews + approves via the post-run beta loop before any template-file edit happens.

---

## Recovery commands

If the user wants to inspect the work:

```bash
cd /Users/ryanpederson/Cosmos/shell-system

# Master state
git log --oneline master ^master~10

# What landed in src
git diff master~7 -- src/disclosure/ src/index.ts

# Run the gates locally
pnpm ready

# Open the consumer demo
pnpm --filter starter-workspace dev
# then visit http://localhost:5173 — the new region-toggle button is in the example's panel header

# Open the harness
pnpm --filter e2e-app dev
# then visit http://localhost:5173/disclosure-hook , /reveal-mount-policy , /region-toggle

# Worktrees preserved for traceability (clean up when ready)
git worktree list
git worktree remove .claude/worktrees/phase-1.1-use-disclosure
git worktree remove .claude/worktrees/phase-1.2-reveal-mount-policy
git worktree remove .claude/worktrees/phase-1.3-shell-region-toggle
```

To push to origin (NOT done by the orchestrator):
```bash
git push origin master
```

---

## What was NOT done

- **No push to origin.** Master is 8 commits ahead of `origin/master`. User decides when to push.
- **No worktree cleanup.** All 3 phase worktrees + branches preserved in `.claude/worktrees/` and `git branch -v` per Integrator Step 6.
- **No skill amendment application.** The 2 recommended candidates (A17 consumer-style, A18 JSDoc ambiguity) are documented in this report but NOT yet applied to the skill templates. That's the post-run beta loop's job — requires user approval per project workflow.
- **No follow-up roadmap candidate decision.** Next candidate (IDE-Style Behaviors at `docs/roadmap-interaction-primitives.md:697+` vs MCP Server vs something else) is out of scope for this run.
- **Reveal motion-token additions.** None — explicitly REUSED existing tokens per user decision 2. If a future Disclosure-adjacent primitive needs slower/faster motion than the existing 0.12s / 0.18s, that's a separate Phase 0 design call.
- **Esc-to-close in `useDisclosure`.** Spec hedged with "(when applicable)"; implementation forbids window-level listeners. Consumers wire their own `onKeyDown` via `getContentProps`. If a future consumer wants Esc baked in, that's a separate primitive (e.g., `<Modal>` or `<Popover>`) — out of scope for the hook.

---

## Status snapshot

```
origin/master:                d7d5ab1 (8 behind master; orchestrator did not push)
master:                       24f0b67 (clean working tree post-audit)
phases completed:             3 / 3 (1.1, 1.2, 1.3)
phases needs_attention:       0
phases blocked:               0
troubleshooter cycles total:  0
gemini consults total:        0
auto-amends total:            0
drift audit:                  CLEAN (13/13)
beta_mode:                    true (still on; the v3.2 → v3.3 beta loop is the next session's work)
skill version exercised:      v3.2 (first real run of the v3.2 amendments)
phase branches preserved:     phase/1.1-use-disclosure, phase/1.2-reveal-mount-policy, phase/1.3-shell-region-toggle
phase worktrees preserved:    .claude/worktrees/{phase-1.1-use-disclosure, phase-1.2-reveal-mount-policy, phase-1.3-shell-region-toggle}
artifacts dir:                .claude/orchestrate-roadmap/ — state.json + drift-audit.md + lessons.md + friction-notes.md + skill-friction.md + template-history.md (header-only) + runner-book.md
prior runs preserved:         .claude/orchestrate-roadmap/{icons-run-archive, e2e-harness-run-archive}
next candidates queued:       IDE-Style Behaviors (docs/roadmap-interaction-primitives.md:697+); MCP Server; not yet decided
```
