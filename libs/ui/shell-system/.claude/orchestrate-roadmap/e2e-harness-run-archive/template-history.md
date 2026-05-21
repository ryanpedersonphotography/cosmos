# Template history — orchestrate-roadmap e2e-harness-extraction run

**Run:** e2e-harness-extraction (`docs/roadmap-e2e-harness.md`)
**Skill version at run start:** v3.1 (templates: executor v2, critic v2, integrator v2, reflection v2, drift-auditor v2, phase-0-scaffolder v1; troubleshooter v1, probe v1, amender v1)

Per-amendment records authored during the post-run beta loop (v3.1 → v3.2). Each amendment cites its source observation(s) from `skill-friction.md`, the template diff applied, the new template version, and the auto-amend trigger (auto-fired via `failure_patterns` count threshold, or proposed manually based on user-confirmed observation).

## Format

```
## A<N> — <short title>
**Source:** skill-friction.md observation(s) #X (link or quote)
**Target template:** templates/<name>.md
**Prior version:** v<n>
**New version:** v<n+1>
**Trigger:** auto (failure_patterns count) | manual (user-approved post-run)
**Rationale:** <why this amendment>
**Diff summary:** <one-paragraph description of what changed>
```

## Records

### A14 — `templates/phase-0-scaffolder.md` v1 → v2 (bundled 6 sub-changes)

**Source:** skill-friction.md #TPA12-1 through #TPA12-5 + #BIOME-WT-1 part (b)
**Target template:** `~/.claude/skills/orchestrate-roadmap/templates/phase-0-scaffolder.md`
**Prior version:** v1
**New version:** v2
**Trigger:** manual (post-run beta loop; user-approved 2026-05-17)
**Rationale:** First real use of the template surfaced 5 minor friction observations + 1 cross-cutting biome.json check that should run pre-emission. Bundled into a single v1 → v2 bump because each sub-change is small and they share a single template file.

**Diff summary:**
- (a) Step 1: added composite-candidate-scope acknowledgment ("verify against ALL sources when scope is distributed").
- (b) Step 6: added `reflection: null` to the pre-init state.json per-phase shape (paired with A16 documenting the field).
- (c) Steps 8 + 9: idempotent — skip `cp gemini-consult.sh` if already in place + executable; `mkdir -p` the dir.
- (d) PRE-PUBLISH AUTHORING RULES list: each rule prefixed with explicit applicability ("apply ALWAYS" / "apply ONLY IF the candidate ships a new primitive" / etc.) + added a deletion-phase rule pointing to A15.
- (e) Step 10: added human-readable 3–5 bullet summary requirement preceding the machine-parseable final emission line.
- (f) NEW Step 0a: pre-flight check that root `biome.json` ignores `.claude/worktrees/**`; if missing, log to skill-friction.md as a drift entry (do NOT auto-edit). Mirror check for eslint.

**Header marker bumped:** `<!-- phase-0-scaffolder template v1 -->` → `<!-- phase-0-scaffolder template v2 — v3.2 amendments: A14 bundle (composite candidate scope, pre-init reflection field, idempotent gemini-consult.sh copy, "skip if N/A" rule prefixes, human-readable summary in Step 10, NEW Step 0a pre-flight biome.json worktree-ignore check) -->`.

### A15 — `references/roadmap-conventions.md` deletion-phase rule

**Source:** skill-friction.md #LOCK-WT-1
**Target file:** `~/.claude/skills/orchestrate-roadmap/references/roadmap-conventions.md`
**Type:** Reference doc append (unversioned)
**Trigger:** manual (post-run beta loop; user-approved 2026-05-17)
**Rationale:** Phase 1.3 deleted three workspaces but `pnpm-lock.yaml` retained 102 stale entries because the spec's Files-to-edit list didn't enumerate generated artifacts. Drift audit caught it post-merge; one-shot remediation landed at `0b00bcd`. The lesson generalizes across any future deletion phase in any project.

**Diff summary:** Appended new "Deletion-phase artifacts (v3.2 — A15)" subsection to "Pre-publish authoring rules". Enumerates artifact categories to grep for (lockfiles, generated docs, snapshots, hard-coded test paths, cross-cutting config, lint/format ignore lists). Includes the e2e-harness-extraction `pnpm-lock.yaml` example as the canonical failure mode.

### A16 — `references/state-schema.md` document `phases.<id>.reflection`

**Source:** skill-friction.md #TPA12-2 + #BIOME-WT-1 part (b)
**Target file:** `~/.claude/skills/orchestrate-roadmap/references/state-schema.md`
**Type:** Reference doc append (unversioned)
**Trigger:** manual (post-run beta loop; user-approved 2026-05-17)
**Rationale:** Reflection populates `phases.<id>.reflection` post-merge but the field was undocumented in the schema reference. The Icons run's archived state.json shows it populated; the Phase 0 Scaffolder template (pre-A14) didn't pre-init it. Now: documented in schema, pre-initialized by scaffolder (paired with A14(b)).

**Diff summary:** Added new `phases.<id>.reflection` subsection between `troubleshooter_cycles` and the `log` field. Documents the 4 keys (`classification`, `root_cause_key`, `friction_note_added`, `skill_friction_added`), notes Reflection populates it, notes Drift-Auditor uses it for CHECK_G. Also added `reflection: null` to the per-phase example at the top of the doc for consistency.

### R2 — `shell-system` repo `biome.json` add `.claude/worktrees/**` ignore

**Source:** skill-friction.md #BIOME-WT-1 part (a)
**Target file:** `/Users/ryanpederson/Cosmos/shell-system/biome.json`
**Type:** REPO-LEVEL (NOT a skill change; one-shot fix for this repo)
**Trigger:** manual (post-run beta loop; user-approved 2026-05-17)
**Rationale:** Mirrors the R1 pattern (commit `20ea637` for `.claude/orchestrate-roadmap/**`). The orchestrator preserves phase worktrees on disk for traceability; biome from master cwd recursively discovers their nested `biome.json` files and rejects them. Adding the exclusion is the one-line fix that clears the post-run drift-audit CHECK_K caveat.

**Diff summary:** Added `"!.claude/worktrees/**"` to `files.includes` array, after the existing `"!.claude/orchestrate-roadmap/**"` line.

**Verification:** A future drift audit on this repo should now PASS CHECK_K even with worktrees preserved on disk.

### A13 (DEFERRED — same disposition as Icons-run beta loop)

The original v3.1 proposal: "count Reflection-flagged SOFT-OBSERVATION rediscoveries toward auto-amend threshold." This run hit 1 Troubleshooter cycle + 3 Critic SOFT-OBSERVATIONS in Phase 1.1 alone, but NONE of those SOFT-OBSERVATIONS rediscovered across phases. A13 wouldn't have fired even if amended. Re-evaluate after another beta run produces cross-phase rediscovery data.
