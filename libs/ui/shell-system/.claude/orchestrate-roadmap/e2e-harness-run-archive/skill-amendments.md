# Skill amendments — orchestrate-roadmap v3.1 → v3.2

**Source run:** e2e-harness-extraction (2026-05-17) — first real exercise of `templates/phase-0-scaffolder.md` v1 (A12) and the v3.1 amendments A3/A6/A7/A10.
**Friction log:** `.claude/orchestrate-roadmap/skill-friction.md` (8 substantive observations: 5 × A12 first-use + 1 soft drift + 1 biome-worktree + 1 deletion-phase lockfile).
**Approval model:** review the table below, then approve as a unit OR call out specific items to defer/drop. On approval, I apply the changes, bump `state.template_versions` and template markers from `v1 → v2` (per amended file), and append a record to `template-history.md`.

---

## Summary table

| ID | File | Change | Risk | Approve? |
|----|------|--------|------|----------|
| **A14** | `templates/phase-0-scaffolder.md` v1 → v2 | Bundle 5 edits: (a) acknowledge composite candidate scope in Step 1, (b) pre-init `reflection: null` in Step 6 state.json shape, (c) make Steps 8+9 idempotent (skip if gemini-consult.sh + dir already correct), (d) prefix each PRE-PUBLISH AUTHORING RULE with "skip if N/A" conditional, (e) require human-readable 3–5 bullet summary in Step 10 final emission. Plus (f) NEW Step 0a: pre-flight check that `biome.json` ignores `{worktree-root}/**` and emit SOFT-OBSERVATION if not. | LOW — additive; no contract removed | [x] APPLIED |
| **A15** | `references/roadmap-conventions.md` PRE-PUBLISH AUTHORING RULES | Add deletion-phase rule: "For deletion phases, explicitly enumerate generated artifacts (lockfiles, generated docs, snapshots, manifests) in Files-to-edit. Grep the repo for paths to the deletion target FIRST; anything not in `src/**` that contains the path should be in the spec's Files-to-edit list or explicitly out-of-scope." | none | [x] APPLIED |
| **A16** | `references/state-schema.md` | Document the `phases.<id>.reflection` object that Reflection populates post-merge: `{ classification: "template-issue"\|"phase-issue"\|"flake"\|"non-issue", root_cause_key: string, friction_note_added: boolean, skill_friction_added: boolean }`. Paired with A14(b) which pre-inits the field at scaffold time. | none | [x] APPLIED |
| **R2** | REPO-LEVEL — `shell-system` `biome.json` | Add `.claude/worktrees/**` to `files.includes` exclude list. NOT a skill change — a `shell-system`-repo change (mirrors R1's pattern for `.claude/orchestrate-roadmap/**`). Eliminates the meta-orchestrator biome friction at the source. Other projects making the same change would benefit too — captured as a generalized expectation via A14(f). | none | [x] APPLIED |
| **A13** | `SKILL.md` auto-amend rule | DEFERRED from v3.1 — "also count Reflection-flagged SOFT-OBSERVATION rediscoveries toward auto-amend threshold." This run hit 1 Troubleshooter cycle + 3 Critic SOFT-OBSERVATIONS in Phase 1.1 alone, but none of the SOFT-OBSERVATIONS REDISCOVERED across phases — so A13 wouldn't have fired even if amended. Insufficient signal to design a concrete diff yet. Defer to v3.3 review with another run's data. | MEDIUM — behavior change | [ ] DEFERRED per user 2026-05-17 |

---

## Application order

If you approve the bundle, I apply in this dependency order:

1. **A15** — pure addition to `references/roadmap-conventions.md` (zero blast radius)
2. **A16** — pure addition to `references/state-schema.md` (zero blast radius)
3. **A14** — bundled `templates/phase-0-scaffolder.md` v1 → v2 amendment (depends on A16 for the `reflection: null` pre-init)
4. **R2** — repo-level `biome.json` edit (separate commit on `shell-system` master; not a skill change)

A13 is held unless you say otherwise.

After application:
- Bump `<!-- phase-0-scaffolder template v1 -->` → `v2` in the template file.
- Bump `state.template_versions.phase-0-scaffolder` from `v1` to `v2` (in the orchestrator's reference docs; THIS run's state.json stays as-is since the v1 record is the historical truth of what ran).
- Append per-amendment records to `.claude/orchestrate-roadmap/template-history.md` (NOT `icons-run-archive/template-history.md` — that's frozen).
- R2 lands as a separate `shell-system` repo commit; not tracked in `template-history.md`.

---

## Per-amendment detail

### A14 — `templates/phase-0-scaffolder.md` v1 → v2 (bundles 6 sub-changes)

The template was authored as A12 in the Icons-run beta loop but never exercised against a real candidate. This run is its first real use. All 5 sub-observations were minor (no blocking workarounds needed) but consolidating into v2 captures the lessons before the next phase-0 dispatch.

**Sub-change (a) — Step 1: acknowledge composite candidate scope** (from #TPA12-1)

Current Step 1 says "Read {parent-roadmap-path}'s candidate scope section." This run's scope was multi-source (audit + handoff + dispatch prompt). Add:

```diff
 Step 1. Read {parent-roadmap-path}'s candidate scope section.
+  If the candidate scope is distributed across multiple docs (e.g., audit + handoff + dispatch prompt), verify against ALL of them and log source per drift finding under the CLAIM-VERIFICATION CLAUSE. The "parent" stand-in can be composite — treat the dispatch prompt as authoritative if it names the candidate scope sources explicitly.
```

**Sub-change (b) — Step 6: pre-init `reflection: null`** (from #TPA12-2)

Current Step 6 enumerates per-phase state.json fields but omits `reflection` (populated post-merge by Reflection agent). Add to the enumerated field list:

```diff
   - phases: one entry per emitted sub-phase with status: "pending", title, section_heading, branch (slug from title), worktree (artifact-dir-relative path), deps (from sub-phase dependencies you identify), probes (if any), summary, notes: null, commit: null, started_at: null, merged_at: null, final_commit_stats: null, troubleshooter_cycles: 0, critic_invocations: 0, probe_finding: null
+      reflection: null  (populated post-merge by the Reflection agent — see references/state-schema.md)
```

Paired with **A16** documenting the field shape in `references/state-schema.md`.

**Sub-change (c) — Steps 8 + 9: idempotent** (from #TPA12-3)

Current Steps 8+9 unconditionally `cp gemini-consult.sh` + `mkdir gemini-consults/`. This run's dispatch had to override them ("already in place") because the Icons run already created them. Make idempotent:

```diff
-8. Copy {gemini-consult-script-source} to {artifacts-dir}/gemini-consult.sh and make executable.
+8. If {artifacts-dir}/gemini-consult.sh exists AND is executable, skip. Otherwise copy {gemini-consult-script-source} to {artifacts-dir}/gemini-consult.sh and `chmod +x` it.

-9. Create empty {artifacts-dir}/gemini-consults/ dir.
+9. `mkdir -p {artifacts-dir}/gemini-consults/` (no-op if it already exists).
```

**Sub-change (d) — Step 4 / PRE-PUBLISH AUTHORING RULES: "skip if N/A" prefix** (from #TPA12-4)

The "new-primitive build-system" rule was load-bearing for the Icons run but N/A for the extraction run. The conditional is already implicit but make it explicit per-rule:

```diff
 PRE-PUBLISH AUTHORING RULES (from references/roadmap-conventions.md "Pre-publish authoring rules"):
 Apply these BEFORE emitting the sub-roadmap:
-- **Files-to-edit verification**: for every emoji/Unicode/ASCII glyph placeholder, grep the example-app trees for actual location. Don't trust the parent roadmap's file paths — they may be stale.
-- **Implied build-system edits**: new-primitive phases must list the build's CSS-bundle manifest (tsup.config.ts / Vite cssCodeSplit / etc.) as a Files-to-edit row.
-- **Decorative-by-default a11y**: SVG primitives get a single justified `biome-ignore` (or lint equivalent) on the shared shell component.
-- **Build-script invocation**: implementation guidance referencing `pnpm <script>` should be `pnpm run <script>` to avoid built-in collisions.
-- **ASCII glyph enumeration**: migration mapping tables include ASCII affordances (`"+"`, `"x"`), not just Unicode/emoji.
+- **Files-to-edit verification** (apply ALWAYS): for every emoji/Unicode/ASCII glyph placeholder, grep the example-app trees for actual location. Don't trust the parent roadmap's file paths — they may be stale.
+- **Implied build-system edits** (apply ONLY IF the candidate ships a new primitive): new-primitive phases must list the build's CSS-bundle manifest (tsup.config.ts / Vite cssCodeSplit / etc.) as a Files-to-edit row. Skip for refactor / extraction / deletion candidates.
+- **Decorative-by-default a11y** (apply ONLY IF the candidate adds new SVG primitives): SVG primitives get a single justified `biome-ignore` (or lint equivalent) on the shared shell component. Skip for non-icon candidates.
+- **Build-script invocation** (apply ALWAYS): implementation guidance referencing `pnpm <script>` should be `pnpm run <script>` to avoid built-in collisions.
+- **ASCII glyph enumeration** (apply ONLY IF the candidate involves glyph migrations): migration mapping tables include ASCII affordances (`"+"`, `"x"`), not just Unicode/emoji. Skip for non-glyph candidates.
```

**Sub-change (e) — Step 10: human-readable summary requirement** (from #TPA12-5)

Current Step 10 specifies only the machine-parseable final line. The dispatch prompt added a "5-bullet summary" by convention. Promote to the template so future dispatches don't have to re-specify:

```diff
 Report exactly ONE line at the very end:
   PHASE-0-COMPLETE — sub-phases: <N>, dropped: <M>, drift-findings: <K>, state-path: {state-output-path}, sub-roadmap-path: {sub-roadmap-output-path}
+
+Plus a brief (3–5 bullet) human-readable summary preceding the machine-parseable final line, covering:
+- the sub-phase titles with one-sentence summaries
+- any drift findings (or "none")
+- any design-grounds drops (or "none")
+- any template-friction observations logged this run (cite #IDs from skill-friction.md)
+- any unresolved claim-verification concerns (or "none — all verified")
+
+The dispatch prompt MAY override the summary's bullets when it has more specific needs.
```

**Sub-change (f) — NEW Step 0a: pre-flight biome.json check** (from #BIOME-WT-1 part b)

Before any emission, the scaffolder checks that the repo's lint config ignores the worktree root. This catches projects where R-class repo-level fixes haven't been applied:

```diff
+0a. Pre-flight: verify lint config ignores the worktree root.
+  IF the repo uses biome (root `biome.json` exists), grep for the worktree-root pattern:
+    grep -q '"\.claude/worktrees/' {repo-path}/biome.json || echo "MISSING"
+  IF "MISSING": append to {skill-friction-path} under "Source-doc drift caught at Phase 0":
+    - **biome.json worktree ignore missing** — root biome.json does not ignore `.claude/worktrees/**`; orchestrator-preserved worktrees will trip master-cwd lint scans. Repo-level fix R-class: add `.claude/worktrees/**` to `files.includes` exclude. Mirrors the pattern for `.claude/orchestrate-roadmap/**` (R1).
+  Same check applies to eslint (`.eslintignore` / `eslint.config.*` ignores) if the repo uses eslint. Skip checks for lint tools not present in the repo.
+  Do NOT auto-edit biome.json — surface as drift only. The repo's owner makes the call.
```

This is non-blocking — the scaffolder emits the SOFT-OBSERVATION but proceeds with the sub-roadmap emission. The user / orchestrator sees the observation in `skill-friction.md` and can apply R-class repo-level fixes as needed.

---

### A15 — `references/roadmap-conventions.md` PRE-PUBLISH AUTHORING RULES addition (deletion-phase rule)

From #LOCK-WT-1. Generalizable across any deletion-phase work in any project:

```diff
 # Pre-publish authoring rules
 
 ...existing rules...
+
+## Deletion-phase rule (added v3.2 from #LOCK-WT-1)
+
+For deletion phases — any phase that removes a workspace, package, module directory, or named subsystem — explicitly enumerate generated artifacts (lockfiles, generated docs, snapshots, manifests, type-definition outputs) in Files-to-edit. The pattern: grep the repo for paths to the deletion target FIRST; anything not in `src/**` that contains the path should be in the spec's Files-to-edit list OR explicitly listed as out-of-scope.
+
+Common artifacts to grep for (project-dependent):
+- Lockfiles: `pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`, `Cargo.lock`, `Gemfile.lock`
+- Generated docs: `docs/feature-map.md`, `docs/public-api.md`, `docs/api-reference.md` — anything regenerated from source
+- Snapshots / inventories: `db/snapshots/`, `tools/inventory/`, baseline test outputs
+- Hard-coded paths in tests: `tests/invariants.test.ts`, integration tests that name workspaces or modules
+- Cross-cutting config: root `package.json` `scripts` (especially `ready` / `ci` chains), `pnpm-workspace.yaml`, `tsconfig.json` `references`
+
+Failure mode this prevents: the Critic gates the phase as green but a post-run drift audit catches stale references in a generated artifact, requiring a one-shot post-run remediation commit. See the e2e-harness-extraction run's Phase 1.3 `pnpm-lock.yaml` retention as an example (remediated at `0b00bcd`).
```

---

### A16 — `references/state-schema.md` document `phases.<id>.reflection`

Pair to A14(b). Currently Reflection populates this field but it's undocumented:

```diff
 ## Per-phase fields
 
 ...existing fields...
+
+### `reflection` (object, nullable)
+
+Populated by the Reflection agent post-merge. Null until Reflection runs. Shape:
+
+```jsonc
+{
+  "classification": "template-issue" | "phase-issue" | "flake" | "non-issue",
+  "root_cause_key": "<3-6 word canonical key>",  // matches Reflection's REFLECTION-LOGGED root-cause-key
+  "friction_note_added": true | false,           // whether Reflection appended to friction-notes.md
+  "skill_friction_added": true | false           // whether Reflection appended to skill-friction.md
+}
+```
+
+The orchestrator uses `classification` + `root_cause_key` to populate `failure_patterns` for auto-amend decisions. The `*_added` booleans are audit hints for the Drift-Auditor's CHECK_G (friction-notes coverage matches Reflection flags).
+
+Phase 0 Scaffolder pre-inits this field as `null` per A14(b) so downstream agents have a stable key to update.
```

---

### R2 — `shell-system` `biome.json`: add `.claude/worktrees/**` ignore

Repo-level fix, NOT a skill change. One-line edit to root `biome.json`:

```diff
 {
   "files": {
     "includes": [
       "**",
       "!**/dist/**",
       "!**/node_modules/**",
       "!.claude/orchestrate-roadmap/**",
+      "!.claude/worktrees/**",
       "!**/test-results/**",
       "!**/playwright-report/**"
     ]
   },
   ...
 }
```

(Actual existing-line shape may differ — I'll Read biome.json first when applying.)

Mirrors R1 (commit `20ea637`). After this lands, `NODE_OPTIONS=--max-old-space-size=8192 pnpm lint` on master cwd succeeds even with preserved worktrees on disk.

---

### A13 — auto-amend rule (DEFER recommendation)

Carried forward from icons-run skill-amendments.md. Original proposal:

> Current auto-amend counts only Troubleshooter cycles toward `failure_patterns`. Proposal: also count Reflection-flagged cross-phase SOFT-OBSERVATION rediscoveries (perhaps at threshold 4 to avoid over-firing).

**Data from this run:** 1 Troubleshooter cycle, 0 SOFT-OBSERVATION REDISCOVERIES across phases (Phase 1.1 had 3 SOFT-OBSERVATIONS but Phases 1.2 + 1.3 did NOT rediscover any of them — they were genuinely 1.1-specific). So A13 wouldn't have fired even if amended.

**Recommendation:** Continue to defer. Re-evaluate after another beta run (or two) with more cross-phase data. The auto-amend threshold is currently `auto_amend_threshold: 3` in config.json — that bar is set for Troubleshooter cycles, and the e2e-harness run didn't generate enough data to know whether SOFT-OBSERVATION rediscoveries follow a similar distribution.

---

## What's NOT in this proposal

- **No changes to `executor.md`, `critic.md`, `integrator.md`, `reflection.md`, `drift-auditor.md`.** All five behaved cleanly per A3/A6/A7/A10. No additional friction warranted amendment.
- **No new `references/` doc.** All amendments slot into existing files.
- **No changes to `templates/troubleshooter.md`, `templates/probe.md`, `templates/amender.md`.** Untouched this run; no observations against them.
- **No `policy` / `config-schema.md` changes.** Config flags worked as intended.

## Templates touched by this amendment bundle

| Template | v3.1 → | v3.2 changes |
|---|---|---|
| `templates/phase-0-scaffolder.md` | v1 → **v2** | A14 (6 sub-changes) |
| `references/roadmap-conventions.md` | (unversioned) | A15 (deletion-phase rule appended) |
| `references/state-schema.md` | (unversioned) | A16 (reflection field documented) |
| `templates/executor.md` | v2 (unchanged) | — |
| `templates/critic.md` | v2 (unchanged) | — |
| `templates/integrator.md` | v2 (unchanged) | — |
| `templates/reflection.md` | v2 (unchanged) | — |
| `templates/drift-auditor.md` | v2 (unchanged) | — |
| `templates/troubleshooter.md` | v1 (unchanged) | — |
| `templates/probe.md` | v1 (unchanged) | — |
| `templates/amender.md` | v1 (unchanged) | — |

Only `phase-0-scaffolder.md` bumps version. The references docs are unversioned (append-only conventions).
