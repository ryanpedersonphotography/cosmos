# Skill amendments — orchestrate-roadmap v3 → v3.1

**Source run:** Icons (2026-05-16) — first execution of the generalized `orchestrate-roadmap` skill in beta mode.
**Friction log:** `.claude/orchestrate-roadmap/skill-friction.md` (13 substantive observations from Executor / Critic / Integrator / Reflection / Drift-Auditor across both phases).
**Approval model:** review the table below, then approve as a unit or call out specific items to defer/drop. On approval, I apply the changes, bump `state.template_versions` and template markers from `v1 → v2` (per amended file), and append a record to `template-history.md`.

---

## Summary table

| ID | File | Change | Risk | Approve? |
|----|------|--------|------|----------|
| **A1** | `references/config-schema.md` | Document `policy.beta_mode` flag | none | [x] APPLIED |
| **A2** | `templates/executor.md` Step 8 | `pnpm <script>` → `pnpm run <script>` (avoids `pnpm docs` being hijacked by built-in `npm docs`) | none | [x] APPLIED |
| **A3** | `templates/executor.md` Steps 11–12 | Add `git add` + `git commit` on phase branch BEFORE reporting GREEN | LOW — changes contract with Integrator | [x] APPLIED |
| **A4** | `templates/integrator.md` allowlist | Extend master-dirty allowlist from `state.json + runner-book.md` to all `.claude/orchestrate-roadmap/**` | none | [x] APPLIED |
| **A5** | `templates/integrator.md` Step 1–2 | Simplify "expect commits already on phase branch; ff-merge only" (depends on A3) | LOW — keeps legacy fallback for first run after amendment | [x] APPLIED |
| **A6** | `templates/critic.md` Step 3 | Note: assume committed branch (`git diff master..`); fallback to `git diff HEAD` + `git status` if uncommitted | none | [x] APPLIED |
| **A7** | `templates/reflection.md` Step 1 | Clarify multi-pattern lesson selection rule: "one lesson per phase; prefer the most cross-phase-actionable NEW pattern; if dominant pattern is already extensively captured in friction-notes.md, log a complementary lesson" | none | [x] APPLIED |
| **A8** | `SKILL.md` Sub-step 1.8 + reflection dispatch convention | Orchestrator should pass raw Critic SOFT-OBSERVATIONS verbatim, never pre-summarize into candidate patterns | none | [x] APPLIED |
| **A9** | `templates/drift-auditor.md` CHECK_E + CHECK_J/K/L | Note `template-history.md` header-only correctness when zero troubleshooter cycles; add `remediation_to_verify` free-text hook to generalize CHECK_K's "verify orchestrator's between-merge-and-audit remediation took" pattern across all three health checks | none | [x] APPLIED |
| **A10** | `references/state-schema.md` + `templates/integrator.md` + `templates/drift-auditor.md` CHECK_C | Record `final_commit_stats: {files, insertions, deletions}` per phase after Integrator merges; tighten CHECK_C tolerance from ±20% to ±5% against the field, keep ±20% loose tolerance against `executor_green` snapshot as backstop | LOW — adds one new state field; harmless if missing | [x] APPLIED |
| **A11** | `references/roadmap-conventions.md` | Add "Pre-publish authoring rules": (a) grep-verify Files-to-edit lists against current repo structure before publishing; (b) enumerate ASCII glyph affordances (`"+"`, `"x"`) in migration mapping tables, not just Unicode/emoji; (c) build's CSS-bundle manifest (e.g., `tsup.config.ts` `PRIMITIVE_CSS`) is an implied edit for any new-primitive phase; (d) decorative-by-default SVG primitives may justifiably use single inline `biome-ignore lint/a11y/noSvgWithoutTitle` on the shared shell component | none | [x] APPLIED |
| **A12** | NEW `templates/phase-0-scaffolder.md` | Codify today's Phase 0 dispatch shape: claim-verification clause (grep-verify tool/host/framework references), drift-fix patterns, design-grounds drop reasoning, sub-roadmap emission with grep-verified Files-to-edit lists | LOW — new file; nothing existing breaks if not used | [x] APPLIED |
| **A13** | `SKILL.md` auto-amend rule | DISCUSSION ONLY — current auto-amend counts only Troubleshooter cycles toward `failure_patterns`. The biome friction had 3 independent Critic/Executor SOFT-OBSERVATIONS without any Troubleshooter cycle, yet clearly hit "auto-amend threshold criteria" in spirit. Proposal: also count Reflection-flagged cross-phase SOFT-OBSERVATION rediscoveries (perhaps at a higher threshold, e.g., 4 instead of 3, to avoid over-firing). Needs your design call before drafting a concrete diff. | MEDIUM — behavior change | [ ] DEFER |
| **R1** | REPO-LEVEL — `biome.json` | Add `.claude/orchestrate-roadmap/**` to `files.includes` exclude list. NOT a skill change — a `shell-system`-repo change. Eliminates the orchestrator-state biome friction at the source (won't help other projects unless they make the same change). | none | [x] APPLIED |

---

## Application order

If you approve the bundle, I apply in this dependency order:

1. A1, A4, A6, A7, A9, A11 — pure additions / clarifications (zero blast radius)
2. A2 — one-line script-invocation fix
3. A3 — Executor commits before GREEN (load-bearing change)
4. A5 — Integrator simplifies (depends on A3 landed)
5. A8 — SKILL.md orchestrator dispatch convention
6. A10 — `final_commit_stats` field + audit tightening
7. A12 — new `phase-0-scaffolder.md` template
8. R1 — repo-level biome.json edit (separate commit on master)

A13 is held for your decision before drafting.

After application: bump `state.template_versions` for amended templates (`executor v1 → v2`, `integrator v1 → v2`, `critic v1 → v2`, `reflection v1 → v2`, `drift-auditor v1 → v2`), bump the `<!-- … template v… -->` markers in each amended template file, and append a `template-history.md` record per amendment with a unified diff and the source observation.

---

## Per-amendment detail

### A1 — Document `policy.beta_mode` in `references/config-schema.md`

**Why:** Phase 0 scaffolder noted: "`config.policy.beta_mode` is not documented in `references/config-schema.md`. The Icons run config.json sets `policy.beta_mode: true` per the scaffolder's instructions, but the config schema reference does not list `beta_mode` as a recognized policy flag." (skill-friction.md line 13)

**How:** Add to the `policy` block (line ~31 of config-schema.md) and the field-by-field section (line ~127):

```diff
   "policy": {
+    "beta_mode": false,
     "auto_merge": true,
     ...
   }
```

And in the field-by-field section, after the `policy` description, add:

> **`policy.beta_mode`** (boolean, default `false`). When `true`, sub-agents (Executor, Critic, Integrator, Reflection, Drift-Auditor, Probe) are instructed in their dispatch prompts to append observations about skill ambiguities/gaps to `<artifacts_dir>/skill-friction.md` using format `- [<sub-agent> <phase-id>] <observation> — Suggested fix: <proposal>`. The orchestrator surfaces these in the final report under "Beta-mode skill-friction highlights". Use during first runs of the skill against a new project, or when validating skill changes. Off by default.

---

### A2 — `pnpm <script>` → `pnpm run <script>` in Executor Step 8

**Why:** Executor 1.3 lost time when `pnpm docs` was silently hijacked by `npm docs` (built-in command that opens documentation in a browser, exits 0 without running the project's `node scripts/build-docs.mjs`). `pnpm run docs` always uses the package.json script. (skill-friction.md line 35)

**How:** In `templates/executor.md` Step 8 (and any other Step that runs a project-defined script via `pnpm <name>`):

```diff
 Step 8 — Regenerate docs (if applicable).
-  Run inside the worktree: {docs-command}
+  Run inside the worktree: pnpm run {docs-script}
   (Skip this step ONLY if the project config explicitly omits a docs command — check {project-config-path} `commands.docs`.)
+  IMPORTANT: use `pnpm run <script>` (not bare `pnpm <script>`) — bare invocation can collide with built-in pnpm/npm commands (e.g., `pnpm docs` is hijacked by `npm docs` and silently no-ops).
```

The orchestrator's prompt-filling logic adjusts to strip the `pnpm ` prefix from `commands.docs` and pass just the script name as `{docs-script}` — OR keeps `{docs-command}` as the full string and the template just uses it verbatim. (I'll pick the cleaner option when applying; user-visible behavior identical either way.)

Same fix at Step 9 (`{ready-command}`) and any other Step that runs `pnpm <script>` invocations.

---

### A3 — Executor commits on phase branch BEFORE reporting GREEN

**Why:** Three observations converge on this (skill-friction lines 38, 41, plus Critic-1.3's git inspection breaking). When the Executor reports GREEN without committing, (i) the Critic's `git diff master..` returns empty because the phase branch HEAD is still at master, (ii) the Integrator has to derive the commit message from scratch by reading the diff + roadmap, (iii) the contract "Executor produces a green phase branch, Integrator merges it" is broken — Integrator effectively becomes the committer.

**How:** Replace the current Step 11 + Step 12 in `templates/executor.md`:

```diff
-Step 11 — Stop. Do NOT commit. Do NOT merge.
-  Leave the worktree in clean-modified state. Integrator handles commit + merge.
+Step 11 — Commit on the phase branch (do NOT merge).
+  Stage with explicit paths from `git -C {worktree-path} status` — NOT `git add -A` or `git add .`.
+  REFUSE to stage files matching: .env*, *credentials*, *.pem, *.key, secret*, *.tfvars.
+  Commit (HEREDOC):
+    git -C {worktree-path} commit -m "$(cat <<'EOF'
+    {phase-title}
+
+    {phase-id} of the {project-name} roadmap. <one-line summary derived from the diff>.
+
+    {commit-trailer}
+    EOF
+    )"
+  If a pre-commit hook fails: do NOT use --no-verify. Report FAILED with `step: 11` and the hook's error.
+  Do NOT merge. The Integrator handles ff-merge into {base-branch}.
+
+Step 12 — Beta-mode skill-friction append (only when `policy.beta_mode: true`).
+  ...
```

(Step 12 in current template stays; just renumber.)

**Risk:** LOW. Existing Integrator template already handles both "commits exist" and "uncommitted changes" paths (Step 1 says: "If nothing to commit AND branch is already ahead of `{base-branch}`, skip to Step 3"). So A3 alone doesn't break the Integrator. A5 simplifies the Integrator AFTER A3 lands.

---

### A4 — Integrator master-dirty allowlist → all `.claude/orchestrate-roadmap/**`

**Why:** Integrator-1.1's friction (skill-friction.md line 33): the allowlist enumerated only `state.json` + `runner-book.md`, but `skill-friction.md`, `lessons.md`, `friction-notes.md`, `template-history.md` are all actively mutated by orchestrator + sub-agents. A strict reading would HALT a clean ff-eligible merge. The orchestrator already deviated from the template's literal allowlist by passing an expanded list in the Phase 1.3 Integrator prompt; codify it.

**How:** `templates/integrator.md` Step 3 (Pre-merge master working-tree check), replace the allowlist enumeration with:

```diff
-  Allowed dirty files: ONLY `.claude/orchestrate-roadmap/state.json` and/or `.claude/orchestrate-roadmap/runner-book.md`. Anything else dirty on master → HALT, report MERGE-FAILED with reason "unexpected dirty file on master: <path>".
+  Allowed dirty files: ANY file under `{artifacts_dir}/**` (the orchestrator owns this entire directory). Anything dirty OUTSIDE `{artifacts_dir}/**` → HALT, report MERGE-FAILED with reason "unexpected dirty file on master: <path>".
```

---

### A5 — Integrator Step 1–2 simplification

**Why:** With A3 in place, the Executor delivers a committed phase branch. Integrator's Step 1–2 ("if uncommitted changes, stage + commit") become a fallback for runs where the Executor template hasn't been amended yet. Cleaner contract; less re-deriving of commit messages.

**How:** `templates/integrator.md` Step 1:

```diff
 Step 1 — Confirm worktree state.
   Run: git -C {worktree-path} status
-  Expect branch {branch}, modified/new files. If nothing to commit AND branch is already ahead of {base-branch}, skip to Step 3.
+  Expect branch {branch}, clean working tree, HEAD ahead of {base-branch} by ≥ 1 commit. Skip to Step 3.
+  LEGACY FALLBACK (pre-A3 Executor template): if uncommitted changes are present, run Step 2 (stage + commit) — but log a `[integrator legacy]` skill-friction observation noting the Executor template needs amendment.
```

Step 2 (the commit logic) stays available as the fallback path.

**Risk:** LOW. Both paths supported; mid-amendment-period runs won't break.

---

### A6 — Critic Step 3 git-inspection note

**Why:** Critic-1.3's friction (skill-friction.md line 38) — the template assumes `git diff master..` works, but it silently returns nothing when the phase branch HEAD is still at master (Executor didn't commit). Add an explicit fallback note.

**How:** `templates/critic.md` Step 3, near the git-inspection commands:

```diff
+  PRECONDITION CHECK: the Executor template (post-A3 amendment) commits on the phase branch before reporting GREEN. If `git -C {worktree-path} rev-parse {branch}` returns the same SHA as `git -C {repo-path} rev-parse {base-branch}`, the Executor did NOT commit — fall back to `git -C {worktree-path} diff HEAD` and inspect untracked files via `git -C {worktree-path} status`. Surface this as a CONCERN under CHECK_1's notes; the orchestrator will route to the legacy Integrator path (Step 2 fallback).
```

---

### A7 — Reflection multi-pattern lesson selection rule

**Why:** Reflection-1.3 (skill-friction.md line 42) — surfaced two cross-phase patterns (biome-on-state, derivative-spec-stale) and had to pick. The template said "synthesize ONE lesson" but didn't clarify selection rules when multiple patterns are valid.

**How:** `templates/reflection.md` Step 1:

```diff
 Step 1 — Synthesize ONE lesson.
 The lesson should be useful for FUTURE agents on FUTURE phases. Not a status report. Examples:
   ...
+
+ Multi-pattern selection rule (v3.1): if this phase surfaced multiple template-issue or phase-issue patterns, choose ONE per these tiebreakers:
+   1. PREFER the pattern not already extensively captured in friction-notes.md or skill-friction.md (lessons.md is a chronological narrative — re-stating an already-captured dominant pattern adds less value than logging a complementary one).
+   2. PREFER the pattern with the broadest cross-phase actionability (a pattern likely to recur in 3+ future phases > a pattern specific to one phase shape).
+   3. PREFER the pattern with a concrete fix the next Executor can apply, over the pattern needing skill-maintainer attention (the latter goes into skill-friction.md instead).
+ The dominant-but-already-captured pattern STILL gets recorded — append a skill-friction observation noting the rediscovery count.
```

---

### A8 — SKILL.md: orchestrator passes raw Critic SOFT-OBSERVATIONS to Reflection

**Why:** Reflection-1.1 (skill-friction.md line 34) — the orchestrator's reflection dispatch pre-framed Critic findings as "biome auto-formats out-of-scope files" pattern, but the actual findings were three distinct things (CSS-bundle wiring, pre-existing committed-file formatting, a11y rule conflict). Reflection had to ignore the framing.

**How:** `SKILL.md` Sub-step 1.8:

```diff
 #### Sub-step 1.8 — Reflection
 
 Read `templates/reflection.md`. Construct the outcomes summary (executor result, troubleshooter cycles, critic concerns, diff stat). Dispatch foreground.
+
+IMPORTANT (v3.1): pass Critic SOFT-OBSERVATIONS and CONCERNS VERBATIM in the outcomes summary. Do NOT pre-summarize multiple observations into a single candidate pattern — Reflection's job is to classify and synthesize; pre-framing forces Reflection to evaluate-or-override your framing instead of starting from raw data. Bullet each Critic finding on its own line with the file/disable/token name it cited.
```

---

### A9 — Drift-auditor refinements

**Why:** Drift-auditor's three observations (skill-friction.md lines 43–45).

**How:** Two edits in `templates/drift-auditor.md`:

(i) CHECK_E:

```diff
 CHECK_E (ARTIFACT FILES PRESENT AND NON-EMPTY):
   - {state-path}
   - {lessons-path}
   - {friction-notes-path}
   - {template-history-path}
-  Each file: exists, >0 bytes, first 50 lines have meaningful content (not just headers).
+  Each file: exists, >0 bytes.
+  Body-content expectation:
+    - {lessons-path}, {friction-notes-path}: first 50 lines have meaningful content (not just headers).
+    - {template-history-path}: header-only is CORRECT when state.json shows zero `troubleshooter_cycles` across all phases (no amendment-eligible events fired). Non-empty body required only when state.json log contains an `event: template_amended` entry.
```

(ii) After CHECK_M, add a generalization note for CHECK_J/K/L:

```diff
+ REMEDIATION VERIFICATION (v3.1):
+ For each health check (CHECK_J typecheck, CHECK_K lint, CHECK_L test), the orchestrator MAY pass a `remediation_to_verify` free-text field in the dispatch prompt declaring an issue it knows it fixed between final-phase merge and audit dispatch (e.g., "ran `pnpm biome format --write .claude/orchestrate-roadmap/` to clear pre-existing biome violations"). When such a field is present for a given check, the auditor must (a) confirm the issue is no longer reproducible on master HEAD, (b) note the remediation in the audit report. Failure to confirm = DRIFT (the orchestrator believed it fixed an issue but didn't).
```

---

### A10 — `final_commit_stats` field

**Why:** Drift-auditor (skill-friction.md line 43) — CHECK_C compared against `executor_green` log snapshot (Phase 1.1: claimed 12/+584/-14 but actual commit was 11/+581/-0). Within ±20% tolerance, but a `final_commit_stats` field would allow ±5% precision.

**How:** Three edits.

(i) `references/state-schema.md` — add to per-phase structure:

```diff
   "merged_at": null,
+  "final_commit_stats": null,
   "troubleshooter_cycles": 0,
```

with field doc:
> **`phases.<id>.final_commit_stats`** (object or null). Set by the orchestrator after the Integrator merges. Shape: `{files: <int>, insertions: <int>, deletions: <int>}`. Captured via `git show --shortstat <commit-sha>`. Used by the Drift-Auditor's CHECK_C for precise (±5%) diff-stat verification.

(ii) `templates/integrator.md` — add Step 6.5 (or extend Step 6):

```diff
 Step 6 — Capture the new {base-branch} HEAD.
   Run: git -C {repo-path} rev-parse --short HEAD
+
+Step 6b — Capture final commit stats (v3.1).
+  Run: git -C {repo-path} show --shortstat <merge-commit-sha> | tail -1
+  Parse into `{files: <N>, insertions: <N>, deletions: <N>}` and include it in the MERGED report line for the orchestrator to write into `state.phases.<id>.final_commit_stats`.
```

And amend the MERGED line format:

```diff
-  MERGED — {phase-id}, commit: <sha-short-7>, branch: {branch}
+  MERGED — {phase-id}, commit: <sha-short-7>, branch: {branch}, final-stats: {files=N, insertions=N, deletions=N}
```

(iii) `templates/drift-auditor.md` CHECK_C — tighten:

```diff
 CHECK_C (DIFF CONTENT MATCHES CLAIMED SCOPE):
   For each phase commit, run: git -C {repo-path} show --stat <sha> | tail -5
-  Verify the file count + insertion count roughly matches state.json notes (±20%). Spot-check 1-2 file diffs per phase to confirm spec scope.
+  PRIMARY: verify file count + insertion count + deletion count match state.json `phases.<id>.final_commit_stats` exactly (±5% tolerance).
+  SECONDARY (sanity backstop): verify within ±20% of the `executor_green` log entry's claimed stats.
+  Spot-check 1-2 file diffs per phase to confirm spec scope.
+  If `final_commit_stats` is null (pre-A10 run or Integrator didn't capture it), fall back to executor_green ±20% with a note.
```

---

### A11 — Roadmap-conventions pre-publish authoring rules

**Why:** Four cross-phase observations (Executor-1.1 on tsup CSS, Executor-1.3 on placeholder grep, Critic-1.3 on ASCII glyphs, Executor-1.1 on noSvgWithoutTitle).

**How:** Add a new section to `references/roadmap-conventions.md` after "Spec self-consistency" (line ~85):

```markdown
## Pre-publish authoring rules (v3.1)

Before publishing a roadmap doc (or a Phase 0 sub-roadmap derivative of a prior shipped roadmap), run this checklist:

### Files-to-edit verification
- For every emoji/Unicode/ASCII glyph placeholder named in a migration mapping table, run `grep -rn '<placeholder>' <example-app>/src` (or equivalent) and list the FILES THAT ACTUALLY CONTAIN IT, not the file the placeholder *used to* live in. Multi-file refactors between roadmap drafts are a common source of spec-staleness.
- Enumerate ASCII-glyph affordances (`"+"`, `"x"`, `"="`) in addition to Unicode/emoji. A deterministic pre-spec query for shell-system-like projects: `grep -rE 'icon=("[^"]+"|<span aria-hidden)' examples/`.

### Implied build-system edits
- Any phase introducing a new primitive directory with co-located CSS MUST list the project's build CSS-bundle manifest (e.g., `tsup.config.ts` `PRIMITIVE_CSS`, Vite's `cssCodeSplit` config, Webpack's MiniCssExtractPlugin entry) as a Files-to-edit row. Without that edit the primitive's classnames are unreachable from consumers despite passing unit tests.

### Decorative-by-default a11y disables
- Phases shipping decorative-by-default SVG primitives (icon libraries) may use a single inline `biome-ignore lint/a11y/noSvgWithoutTitle` on the shared shell component (e.g., `IconShell`) with a one-line justification — not per-icon ignores, not forced `aria-label`, not a config override. The Critic is expected to clear this disable once it sees the justification.

### Build-script invocation
- When the phase spec references project-defined scripts in implementation guidance (e.g., "regenerate docs with `pnpm docs`"), use `pnpm run <script>` explicitly to avoid collisions with built-in pnpm/npm commands.
```

---

### A12 — NEW `templates/phase-0-scaffolder.md`

**Why:** Today's Phase 0 dispatch (hand-prompted from `gleaming-dancing-ember.md`) worked: caught the beta_mode schema gap, caught the IconButton premature-abstraction, caught no source-doc drift. Pattern is generalizable for future candidates (Disclosure, IDE-Style, MCP Server). Handoff explicitly called this out as a templatize-if-it-runs-cleanly candidate.

**How:** New file. Skeleton:

```markdown
<!-- phase-0-scaffolder template v1 — emit a sub-roadmap derivative of a parent roadmap candidate -->

# Phase 0 Scaffolder template

```
You are the PHASE 0 SCAFFOLDER for the {project-name} {candidate-name} candidate, derived from the parent roadmap at {parent-roadmap-path}.

This is autonomous work. DO NOT use /plan. DO NOT enter plan mode.

Your job: emit a sub-roadmap markdown doc at {sub-roadmap-output-path} that the main orchestrate-roadmap loop can execute. Plus a pre-initialized state.json at {state-output-path} and the artifact-dir scaffolding under {artifacts-dir}.

CLAIM-VERIFICATION CLAUSE (LOAD-BEARING):
For every tool / host / framework / file path / package / convention referenced in the candidate scope of {parent-roadmap-path}, you MUST grep/Read to confirm it exists in this repo on this branch before propagating it to the emitted sub-roadmap. Sibling-project contamination is a known risk. If you find a reference that does NOT exist (e.g., the parent roadmap mentions a Storybook entry but this repo has no .storybook/), STRIP it from the emitted sub-roadmap AND log the finding in {skill-friction-path} under "Source-doc drift caught at Phase 0".

DESIGN-GROUNDS DROP REASONING:
If a sub-phase in the parent's candidate scope describes a primitive or affordance that the repo ALREADY HAS in equivalent form (e.g., the parent says "ship IconButton" but `src/<existing>` is already a polymorphic button-with-icon composition), evaluate whether shipping the sub-phase would be PREMATURE ABSTRACTION per AGENTS.md (narrow primitives — one usage is one primitive). If so:
  - Drop the sub-phase from the emitted sub-roadmap.
  - Document the drop under a "Decomposition rationale" section in the emitted doc, citing the existing primitive's file + the absence of a second consumer.
  - Preserve numbering gaps (e.g., 1.1 → 1.3 instead of renumbering to 1.1 → 1.2) so future readers see the original mental model.

STEPS:
1. Read {parent-roadmap-path}'s candidate scope section.
2. Run the claim-verification grep sweep. Log findings to {skill-friction-path}.
3. Apply design-grounds drops if applicable. Document each drop.
4. Emit the sub-roadmap to {sub-roadmap-output-path} following references/roadmap-conventions.md (including the new pre-publish authoring rules).
5. Emit a pre-initialized state.json at {state-output-path}.
6. Create header-only artifact files: friction-notes.md, lessons.md, template-history.md, skill-friction.md, runner-book.md.
7. Copy gemini-consult.sh from examples/.
8. Report.

Report exactly ONE line at the very end:
  PHASE-0-COMPLETE — sub-phases: <N>, dropped: <M>, drift-findings: <K>, state-path: {state-output-path}, sub-roadmap-path: {sub-roadmap-output-path}
```
```

Length: roughly the size of the Critic template. Codifies the dispatch shape that worked today.

---

### A13 — DISCUSSION ONLY — Auto-amend trigger refinement

**Why:** Reflection-1.3 (skill-friction.md line 42) noted that the biome-on-orchestrator-state pattern was independently observed 3 times this run (Phase 1.1 critic, Phase 1.3 executor, Phase 1.3 critic) but never triggered a Troubleshooter cycle (because each Executor/Critic correctly scoped it out as pre-existing/environmental). Per current `SKILL.md` rules, `failure_patterns` only increments when a Reflection classifies with `template-issue` AND troubleshooter was invoked. So the auto-amend mechanism never fired on a pattern that clearly hit "3+ independent observations" criteria.

**Proposal (needs your design call before drafting a diff):**
- Option A: also count SOFT-OBSERVATION rediscoveries flagged by Reflection as "cross-phase recurring" (Reflection adds a `recurring_observation: true` flag in its output line). Threshold stays at 3.
- Option B: raise auto-amend threshold for SOFT-OBSERVATION patterns to 4 (to avoid over-firing); Troubleshooter-classified patterns stay at 3.
- Option C: keep current rule. Trust the beta loop to surface these instead.

I lean Option A but defer to your judgment. **Mark [ ] DEFER if you'd rather hold this for v3.2.**

---

### R1 — REPO-LEVEL — `biome.json` ignore for orchestrator state

**NOT a skill amendment** — a `shell-system` repo change that eliminates the orchestrator-state biome friction at the source. Other projects using the skill won't benefit unless they make the same change in their biome config.

**Why:** The orchestrator owns `.claude/orchestrate-roadmap/**` and mutates state files programmatically with the `Edit` tool, which doesn't run biome. Adding the directory to biome's ignore list means biome simply doesn't touch those files. Cleaner than auto-running biome format after every state mutation; cleaner than per-Executor "scope it out" boilerplate.

**How:** Add to `biome.json` (location TBD; I'll find it during application):

```diff
 {
   "files": {
+    "includes": ["**", "!.claude/orchestrate-roadmap/**"]
   },
   ...
 }
```

(Exact syntax depends on the biome.json schema version in this repo — I'll match the current shape.)

**Risk:** Zero. The directory is orchestrator-owned, not consumed by application code or tests.

---

## How I'll apply (if approved)

1. Confirm approval (you mark `[x]` on amendments to take; `[ ]` to defer or drop; the table at the top is the primary checklist).
2. For each approved amendment: edit the skill file in `~/.claude/skills/orchestrate-roadmap/`, bump the template-version marker (`v1` → `v2`), update `state.template_versions` in this repo's state.json.
3. Append a `template-history.md` entry per amendment with: amendment ID, target file, unified diff, source observation cite, ISO timestamp.
4. Apply R1 (if approved) as a separate commit on master — not bundled with skill changes.
5. Commit: ONE commit for skill changes (across the skill dir), ONE commit for R1 (in this repo), each with `Co-Authored-By: Claude Opus 4.7 (1M context)` trailer.
6. Report back: list of amendments landed, commits, any deferred items.

If you want any amendments rephrased / split / dropped before approval, call them out — easier to revise the doc than the diffs.
