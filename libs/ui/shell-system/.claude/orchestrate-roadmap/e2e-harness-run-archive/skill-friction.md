# Skill friction log — orchestrate-roadmap e2e-harness-extraction run

**Run:** e2e-harness-extraction (`docs/roadmap-e2e-harness.md`)
**Skill version:** v3.1 (templates: executor v2, critic v2, integrator v2, reflection v2, drift-auditor v2, phase-0-scaffolder v1; troubleshooter v1, probe v1, amender v1)
**Beta mode:** ON (per `config.json` `policy.beta_mode: true`)

Captures observations about the SKILL / TEMPLATES / ORCHESTRATOR itself — not in-run execution friction (that goes in `friction-notes.md`). Sub-agents append observations here when something about their own template's contract felt unclear, ambiguous, missing, or pushed them toward a workaround. Feeds the post-run beta loop (v3.1 → v3.2 amendments).

## Sections

1. **Source-doc drift caught at Phase 0** — drift findings from the Phase 0 Scaffolder's claim-verification sweep. Each entry: contaminated reference, source location (audit / handoff line), repo-side verification command, whether it was stripped from the emitted sub-roadmap.
2. **Template A12 first-use observations** — this run is the FIRST real use of `templates/phase-0-scaffolder.md`. Observations about the template's contract feeding A12-amendment proposals for v3.2.
3. **Per-stage observations** — Executor / Critic / Troubleshooter / Integrator / Reflection / Drift-Auditor friction logged inline as the run progresses.

## Format

```
## #<N> [stage:phase] <title>
**Observed:** <one-paragraph description>
**Template contract issue (if any):** <which line of which template's contract was unclear/missing>
**Workaround applied:** <what the sub-agent did instead>
**Proposed amendment direction:** <what v3.2 should change, if anything>
```

---

## Source-doc drift caught at Phase 0

**Sweep date:** 2026-05-17 at master `eac635c`
**Sources verified:** `e2e-extraction-audit.md` (parent / candidate scope) + `handoff.md` (operating handoff) + `config.json` (already updated for run)

### Findings

#### #SDD-1 [phase:0] starter-workspace LOC bar discrepancy

**Observed:** Handoff `handoff.md:96` claims `examples/starter-workspace` is "247 LOC". Audit `e2e-extraction-audit.md:73` repeats "247 LOC". Measured at master `eac635c`:
- `find examples/starter-workspace -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.css" -o -name "*.html" \) -not -path "*/node_modules/*" -not -path "*/dist/*" -not -path "*/test-results/*" | xargs wc -l` reports `344 total` (incl. `index.html`, `vite.config.ts`, `playwright.config.ts`, `e2e/smoke.spec.ts`)
- Source files only (`src/**.{ts,tsx,css}`): **252 LOC**
- Strictest "App + tools + main" subset: **220 LOC**

**Source location:** `handoff.md:96`, `e2e-extraction-audit.md:73`
**Verification command:** `find examples/starter-workspace -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.css" -o -name "*.html" \) -not -path "*/node_modules/*" -not -path "*/dist/*" -not -path "*/test-results/*" | xargs wc -l`
**Disposition:** Not a contamination — the LOC bar is approximate. Sub-roadmap references "~250–400 src-LOC bar" with the **hard re-decomposition trigger at > 500 src-LOC** preserved. No stripping; soft observation only.

### Verified-present (no drift)

All library-feature claims in the audit verified at master `eac635c`:
- `src/dock-surface/dock-surface.tsx` exports `replaceDockPanel` — VERIFIED
- `src/panel/panel-context-menu.tsx`, `src/panel/panel-context-menu-default.tsx` — VERIFIED
- `src/persistence/use-versioned-storage.ts`, `src/persistence/use-local-storage-layout.ts` — VERIFIED (note: hook file is `use-local-storage-layout.ts` not `use-story-layout.ts`; `use-story-layout.ts` lives in `examples/story-workspace/src/` as a consumer-side wrapper — audit's "useStoryLayout" reference is to the demo wrapper, which is correct context for the migrator port)
- `src/tool-catalog/create-tool-registry.ts`, `compose-registries.ts`, `tool-host.tsx` — VERIFIED
- `src/icons/icons.tsx`, `src/icons/icons.css` — VERIFIED
- 5 style CSS files at `src/tokens/styles/{voyager,nautilus,meadow,observatory,lantern}.css` — VERIFIED
- 4 theme CSS files at `src/tokens/themes/{default,ocean}-{dark,light}.css` — VERIFIED
- Six Shell regions in `src/shell/shell.{tsx,css}` — VERIFIED
- Root `package.json` exports all 5 style CSS bundles + 4 theme CSS bundles — VERIFIED

All demo-side wiring claims verified:
- ide-demo toolbar buttons (`Update editor params`, `Replace welcome with outline`, `Set style`, `Set theme`, `Set mode`, `Add tool`, `✦ Brainstorm`) — VERIFIED in `examples/ide-demo/src/App.tsx`
- story-workspace testids (`story-switcher`, `story-list-panel`, etc.) + custom event `story-workspace:tool-action` — VERIFIED in `examples/story-workspace/src/`
- v1→v2 migrator at `examples/story-workspace/src/use-story-layout.ts` — VERIFIED

All 14 spec files exist; LOC counts in the audit match within ±1 byte.

`pnpm-workspace.yaml` currently has `packages: [".", "examples/*"]` — VERIFIED. Phase 1.1 will extend with `tests/*`.

Root `package.json` `ready` invokes `pnpm --filter ide-demo e2e && pnpm --filter starter-workspace e2e` — VERIFIED. Phase 1.1 inserts `pnpm --filter e2e-app e2e`; Phase 1.3 removes the ide-demo invocation.

---

## Template A12 first-use observations

`templates/phase-0-scaffolder.md` v1 was authored as A12 in the Icons-run beta loop but was NEVER exercised against a real candidate. This run is its first real use. Observations from the Phase 0 Scaffolder pass below; each observation considers whether the template's contract held generically or whether it leaked details specific to the icons-run mental model.

### #TPA12-1 [phase:0-scaffolder] CLAIM-VERIFICATION CLAUSE scope is well-defined but expensive when "candidate scope" is a multi-source aggregation

**Observed:** The template says to verify "every tool / host / framework / file path / package / convention referenced in the candidate scope of {parent-roadmap-path}." For this run, the candidate scope is an aggregation: the audit doc + the operating handoff + the user's locked decisions in the dispatch prompt + the project config. Each source had its own claims to verify; the template implicitly assumed a single document. The sweep was tractable (~10 grep calls) but the template wording "of {parent-roadmap-path}" understates the work when the parent stand-in is composite.

**Template contract issue:** Step 1 says "Read {parent-roadmap-path}'s candidate scope section." When the candidate scope is intentionally distributed across multiple docs (here: audit + handoff + dispatch prompt), the verification target is multi-source. The template offers no language for that case.

**Workaround applied:** Verified claims from all three sources, logged source location per finding above.

**Proposed amendment direction:** In v3.2, the template could acknowledge composite candidate scope (e.g., "If the candidate scope is distributed across multiple docs — audit + handoff + dispatch prompt — verify against ALL of them and log source per drift finding."). Soft amendment; low priority.

### #TPA12-2 [phase:0-scaffolder] Step 6 state.json shape — `final_commit_stats: null` and `reflection: <object>` field added in v3.1 are not in the template's shape sketch

**Observed:** `templates/phase-0-scaffolder.md` Step 6 lists the per-phase state.json fields: `status, title, section_heading, branch, worktree, deps, probes, summary, notes, commit, started_at, merged_at, final_commit_stats, troubleshooter_cycles, critic_invocations, probe_finding`. This matches `references/state-schema.md` (v3) and the Icons run's archived state.json. Good. BUT the icons-archive state.json has additional fields populated post-merge — `reflection: { classification, root_cause_key, friction_note_added, skill_friction_added }` — which are NOT listed in Step 6 of the template OR in the schema doc's per-phase example.

**Template contract issue:** Step 6 enumerates initialization fields; if Reflection later adds `phases.<id>.reflection`, the scaffolder doesn't know to declare it as a nullable field at init time. Not blocking — leaving it absent and letting Reflection populate it works — but the state schema reference is under-specified.

**Workaround applied:** Omitted `reflection` from pre-init shape; matches Step 6's enumeration exactly.

**Proposed amendment direction:** Either (a) update `references/state-schema.md` to enumerate post-phase fields with explicit "populated by Reflection" notes, or (b) instruct Phase 0 Scaffolder to pre-init `reflection: null` so downstream agents have a stable key to update. Either is fine; consistency matters more than the choice.

### #TPA12-3 [phase:0-scaffolder] Steps 8 + 9 (gemini-consult.sh copy + gemini-consults/ dir) — the dispatch prompt overrode these as "already in place"

**Observed:** The dispatch prompt explicitly told this Phase 0 Scaffolder to skip Steps 8 + 9 because `gemini-consult.sh` and `gemini-consults/` already exist from the prior run. That worked — the artifacts ARE in place — but it's a manual override of the template's contract. A future Phase 0 Scaffolder dispatched against a candidate in a repo that already has these artifacts from a prior run would NEED to be told this, or it would attempt to re-copy and either no-op or clobber an executable bit (unlikely but possible).

**Template contract issue:** Steps 8 + 9 are unconditionally prescriptive. They should be idempotent: "if {artifacts-dir}/gemini-consult.sh exists and is executable, skip; else copy from {gemini-consult-script-source}." Same for the dir.

**Workaround applied:** Skipped per dispatch instruction; verified both artifacts exist (`ls -la` confirmed executable bit).

**Proposed amendment direction:** Amend Steps 8 + 9 to be idempotent. Minor but correct.

### #TPA12-4 [phase:0-scaffolder] PRE-PUBLISH AUTHORING RULES list is generic but the "new primitive" rule didn't apply to this run

**Observed:** Step 4 / PRE-PUBLISH AUTHORING RULES lists "Implied build-system edits — new-primitive phases must list the build's CSS-bundle manifest as a Files-to-edit row." That rule was load-bearing for the Icons run (A11) but irrelevant here — extraction ships NO new primitives. The template wording is "new-primitive phases" so the conditional is clear, but a Phase 0 Scaffolder less attentive might still apply it. The template could explicitly say "skip if no new primitive is shipped this run."

**Template contract issue:** Minor wording. The conditional in the rule already filters correctly; the rule isn't actively harmful when skipped. Soft.

**Workaround applied:** Skipped the rule because no new primitive ships in this run; documented in the sub-roadmap's "Decomposition rationale" that the file `tsup.config.ts` is intentionally on the "NOT to touch" list for that reason.

**Proposed amendment direction:** Low priority. Could add an explicit "skip if N/A" prefix to each rule in the PRE-PUBLISH AUTHORING RULES list.

### #BIOME-WT-1 [post-run:drift-audit] biome scans into preserved worktrees from master cwd; root biome.json should auto-ignore `.claude/worktrees/**`

**Observed:** Post-run drift audit (CHECK_K lint) failed on master HEAD because biome from master's cwd recursively discovers nested `biome.json` files inside `.claude/worktrees/phase-*/` and rejects them with a "nested config" error. This is a real failure in `NODE_OPTIONS=--max-old-space-size=8192 pnpm lint` but ONLY when worktrees are preserved on disk. The root biome.json was previously amended (R1, commit 20ea637) to ignore `.claude/orchestrate-roadmap/**` but `.claude/worktrees/**` was not similarly added. The orchestrator's run convention (preserve worktrees + branches at end-of-run for traceability) puts these checked-out trees on disk, where master-cwd biome finds them.

**Template / skill contract issue:** Two-part. (a) The orchestrator preserves worktrees by policy ("Worktree stays preserved for traceability — do NOT delete the branch or worktree." — integrator.md Step 6), but the skill never amends biome to handle this side-effect. (b) The drift-auditor's CHECK_K runs `pnpm lint` on master without accounting for the orchestrator's own artifacts. Either the skill should bundle a one-time biome.json amendment (like R1 was for orchestrate-roadmap/) OR the scaffolder should add `.claude/worktrees/**` to biome ignores at Phase 0.

**Workaround applied:** Surfaced in RUN-COMPLETE.md caveats with the user-facing fix (`pnpm biome ...` to amend, or `git worktree remove .claude/worktrees/phase-*` to clean up). Drift audit was not re-run after the lockfile remediation because the biome issue is meta-orchestrator, not shipped-code.

**Proposed amendment direction (R2 for v3.2):** Add `.claude/worktrees/**` to root biome.json `files.includes` exclusion as a one-time R-class amendment (mirrors R1's pattern for orchestrate-roadmap/). Apply via the phase-0-scaffolder when worktree_root is created OR via a one-shot pre-flight check in Step 0 that inspects biome.json and emits a SOFT-OBSERVATION if `.claude/worktrees/**` is not already ignored.

### #LOCK-WT-1 [phase:1.3] deletion phases should refresh the lockfile

**Observed:** Phase 1.3 deleted three example workspaces but the spec's Files-to-edit list did not enumerate `pnpm-lock.yaml`. The drift audit caught 102 stale entries in `pnpm-lock.yaml` after merge. Remediated post-run at commit 0b00bcd with a one-shot `pnpm install` + commit. This is the SAME class of friction as #1.3's tests/ Reflection lesson ("pre-grep tests/ for hard-coded paths to deleted workspaces") — both reflect a gap in deletion-phase spec authoring.

**Template / skill contract issue:** The roadmap-conventions.md "Pre-publish authoring rules" doesn't include "for deletion phases, enumerate generated artifacts (lockfiles, generated docs, snapshots) that reference the deleted workspaces." This is generalizable across any future deletion-phase work in any project.

**Workaround applied:** Post-run one-shot remediation (0b00bcd). Documented in RUN-COMPLETE.md.

**Proposed amendment direction (A13-or-later for v3.2):** Add to `references/roadmap-conventions.md` PRE-PUBLISH AUTHORING RULES: "For deletion phases (any phase that removes a workspace, package, or module directory), explicitly enumerate generated artifacts (lockfiles, generated docs, snapshots, manifests) in Files-to-edit. Grep the repo for paths to the deletion target FIRST; anything not in src/** that contains the path should be in the spec's Files-to-edit list or explicitly out-of-scope."

### #TPA12-5 [phase:0-scaffolder] Final-emission report format is precise but the "5-bullet summary" wrapper around it is dispatch-prompt-specific, not template-specific

**Observed:** Template Step 10 demands one final line: `PHASE-0-COMPLETE — sub-phases: <N>, dropped: <M>, drift-findings: <K>, state-path: ..., sub-roadmap-path: ...`. The dispatch prompt additionally asks for a "5-bullet summary" preceding that line. Both are reasonable, but the 5-bullet summary is not in the template — so a future Phase 0 Scaffolder relying only on the template won't produce it. If the orchestrator (or a user reviewing scaffold output) wants that summary, it should be in the template.

**Template contract issue:** Step 10 specifies only the machine-parseable line. Human-readable context is added by dispatch-prompt convention.

**Workaround applied:** Producing both per the dispatch prompt.

**Proposed amendment direction:** Add to Step 10: "Plus a brief (3–5 bullet) human-readable summary preceding the machine-parseable final line, covering: sub-phase titles, design-grounds drops with rationale, drift findings, any template-friction observations logged this run, any unresolved claim-verification concerns." Useful default; the dispatch prompt can override.
