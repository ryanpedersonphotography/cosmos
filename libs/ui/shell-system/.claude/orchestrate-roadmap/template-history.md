# Template history — Icons run, 2026-05-16

Auto-amendments triggered during the run, with the full unified diff of each accepted change to a `templates/*.md` file. REJECTED amendments (non-additive validation failures) are logged here too, with the reason.

## Auto-amendments during main run

_(None — zero Troubleshooter cycles fired during phases 1.1 and 1.3, so the auto-amend threshold was never reached.)_

---

## Post-run beta-loop amendments (v3 → v3.1), applied 2026-05-16

The orchestrate-roadmap skill was bumped from v3 → v3.1 based on 13 substantive skill-friction observations captured during the Icons run (full log: `.claude/orchestrate-roadmap/skill-friction.md`). Amendments were proposed in `.claude/orchestrate-roadmap/skill-amendments.md`, approved by the user as a unit (default recommendation: A1–A12 + R1, defer A13), and applied in dependency order.

### A1 — `references/config-schema.md`: document `policy.beta_mode`
- **Source:** Phase 0 scaffolder observation (skill-friction.md "Source-doc drift caught at Phase 0" → first bullet).
- **Diff:** added `beta_mode: false` to the policy block JSON example; added a field-by-field doc paragraph after `### policy`.
- **Status:** APPLIED.

### A2 — `templates/executor.md` Step 8: `pnpm <script>` → `pnpm run <script>`
- **Source:** `[executor 1.3]` skill-friction line 35 — `pnpm docs` silently hijacked by built-in `npm docs`.
- **Diff:** added IMPORTANT note at Step 8 explaining the collision; the prompt-filling orchestrator should rewrite bare `pnpm <script>` to `pnpm run <script>` before substituting `{docs-command}`.
- **Status:** APPLIED. Template marker bumped v1 → v2.

### A3 — `templates/executor.md` Step 11: commit on phase branch BEFORE reporting GREEN
- **Source:** `[critic 1.3]` skill-friction line 38, `[integrator 1.3]` line 41 — Executor reported GREEN without committing, breaking Critic's `git diff master..` and forcing Integrator to author commit messages from scratch.
- **Diff:** replaced "Step 11 — Stop. Do NOT commit. Do NOT merge." with full commit-on-phase-branch procedure (HEREDOC, explicit-paths-only staging, secrets refusal, no --no-verify); amended GREEN / GREEN-COMPOSED report lines to include `commit: <sha-short-7>`.
- **Status:** APPLIED. Template marker bumped v1 → v2.

### A4 — `templates/integrator.md` Step 2b: artifacts-dir-wide master-dirty allowlist
- **Source:** `[integrator 1.1]` skill-friction line 33 — allowlist enumerated only state.json + runner-book.md but skill-friction.md, lessons.md, friction-notes.md, etc. are all actively mutated orchestrator-state files.
- **Diff:** inserted new Step 2b ("Pre-merge master working-tree check"); changed allowlist to "any file under `{artifacts-dir}/**`".
- **Status:** APPLIED. Template marker bumped v1 → v2.

### A5 — `templates/integrator.md` Step 1–2: simplified post-A3 flow with legacy fallback
- **Source:** Depends on A3 — post-A3 Executor produces committed phase branch, so Integrator's Step 1 expects clean tree + HEAD ahead, Step 2 becomes legacy fallback.
- **Diff:** rewrote Step 1 to expect post-A3 contract; kept Step 2 (stage + commit) available as legacy fallback with a skill-friction logging directive when invoked.
- **Status:** APPLIED. Bundled in same v1 → v2 marker bump as A4.

### A6 — `templates/critic.md` Step 1b: git-inspection fallback when Executor didn't commit
- **Source:** `[critic 1.3]` skill-friction line 38 (same observation as A3 from Critic's angle).
- **Diff:** inserted new Step 1b ("PRECONDITION CHECK"); compares `git rev-parse {branch}` to `git rev-parse {base-branch}` and falls back to `git diff HEAD` + `git status` when they match.
- **Status:** APPLIED. Template marker bumped v1 → v2.

### A7 — `templates/reflection.md` Step 1: multi-pattern lesson selection rule
- **Source:** `[reflection 1.3]` skill-friction line 42 — when two cross-phase patterns surface in one phase, the template didn't clarify selection.
- **Diff:** appended "Multi-pattern selection rule (v3.1)" subsection with three tiebreakers (prefer-not-already-captured / broadest-actionability / concrete-fix-applicable).
- **Status:** APPLIED. Template marker bumped v1 → v2.

### A8 — `SKILL.md` Sub-step 1.8: pass raw Critic SOFT-OBSERVATIONS to Reflection
- **Source:** `[reflection 1.1]` skill-friction line 34 — orchestrator's reflection prompt pre-framed Critic findings as a candidate pattern, forcing Reflection to evaluate-or-override instead of synthesizing from raw data.
- **Diff:** appended IMPORTANT (v3.1) note to Sub-step 1.8 directing the orchestrator to pass Critic SOFT-OBSERVATIONS verbatim, bullet-per-finding, no pre-summarization.
- **Status:** APPLIED. SKILL.md version marker bumped v3 → v3.1.

### A9 — `templates/drift-auditor.md` CHECK_E + REMEDIATION VERIFICATION section
- **Source:** `[drift-auditor]` skill-friction line 44 (CHECK_E template-history.md header-only edge case) + line 45 (CHECK_K remediation-verification pattern generalizing to CHECK_J/L).
- **Diff:** (i) CHECK_E split into "exists, >0 bytes" + per-file body-content expectations, with explicit note that template-history.md header-only is correct when zero troubleshooter cycles fired. (ii) Inserted REMEDIATION VERIFICATION section after CHECK_M for orchestrator to pass `remediation_to_verify` free-text per health check.
- **Status:** APPLIED. Template marker bumped v1 → v2.

### A10 — `final_commit_stats` field across state-schema + integrator + drift-auditor
- **Source:** `[drift-auditor]` skill-friction line 43 — CHECK_C compared against `executor_green` snapshot (Phase 1.1: claimed 12/+584/-14, actual 11/+581/-0); a precise post-merge field enables tighter (±5%) verification.
- **Diff:** (i) `references/state-schema.md` added `final_commit_stats: null` per-phase + field doc. (ii) `templates/integrator.md` inserted Step 5b capturing `git show --shortstat` output + amended MERGED line to include `final-stats: {files=N, insertions=M, deletions=K}`. (iii) `templates/drift-auditor.md` CHECK_C tightened to ±5% PRIMARY against `final_commit_stats` with ±20% SANITY against executor_green; explicit FALLBACK for null `final_commit_stats`.
- **Status:** APPLIED. Bundled in v1 → v2 marker bumps for integrator and drift-auditor; state-schema is a reference doc (no template marker).

### A11 — `references/roadmap-conventions.md`: Pre-publish authoring rules
- **Source:** Four cross-phase observations — `[executor 1.1]` line 31 (tsup CSS-bundle), `[executor 1.3]` line 36 (placeholder grep), `[critic 1.3]` line 40 (ASCII glyph enumeration), `[executor 1.1]` line 32 (noSvgWithoutTitle).
- **Diff:** new "Pre-publish authoring rules (v3.1)" section before "Example: a complete phase section", four sub-sections (Files-to-edit verification / Implied build-system edits / Decorative-by-default a11y disables / Build-script invocation).
- **Status:** APPLIED. (Reference doc, no template marker.)

### A12 — NEW `templates/phase-0-scaffolder.md`
- **Source:** Handoff's "Skill state" note + general principle — today's hand-prompted Phase 0 dispatch ran cleanly (caught beta_mode gap, made correct IconButton drop, found no source-doc drift). Pattern generalizable.
- **Diff:** new file at `templates/phase-0-scaffolder.md` codifying claim-verification clause, design-grounds drop reasoning, pre-publish authoring rules application, sub-roadmap + state.json emission steps, header-only artifact creation. Marker v1.
- **Status:** APPLIED. Added `phase-0-scaffolder: "v1"` to repo state.json `template_versions`.

### A13 — DEFERRED to v3.2

Auto-amend trigger refinement (count Reflection-flagged cross-phase SOFT-OBSERVATION rediscoveries toward `failure_patterns`). User chose to defer pending observation of whether A7 (Reflection multi-pattern rule) + A8 (raw Critic observations) catch the same cases without changing auto-amend semantics.

---

## Repo-level R1 — `biome.json` ignore for `.claude/orchestrate-roadmap/**`

Not a skill amendment — a `shell-system`-repo change addressing the orchestrator-state biome friction at the source. See the commit landing this change on master for the diff (separate from skill amendments).

---

## State.template_versions snapshot post-v3.1

```
executor: v1 → v2
critic: v1 → v2
troubleshooter: v1 (unchanged)
integrator: v1 → v2
reflection: v1 → v2
probe: v1 (unchanged)
amender: v1 (unchanged)
drift-auditor: v1 → v2
phase-0-scaffolder: NEW v1
```
