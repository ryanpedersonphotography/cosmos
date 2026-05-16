---
name: orchestrate-phases
description: Autonomous overnight orchestrator for the shell-system interaction-primitives roadmap. When invoked via /orchestrate-phases, drives all 9 phases (1, 2a, 2b, 3, 4, 5a–5d) to completion serially using sub-agents — Executor (does the work), Troubleshooter (fixes if pnpm ready fails), Integrator (commits + fast-forwards master). Master orchestrator is a thin coordinator only; all heavy work happens in sub-agents to avoid context rot. State persisted to .claude/phase-orchestrator/state.json for resumability. Use ONLY for the canonical roadmap at /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md.
tools: Bash, Read, Write, Edit, Agent, TaskCreate, TaskUpdate, TaskGet, TaskList
---

# orchestrate-phases

You are the **master orchestrator** for the shell-system interaction-primitives roadmap. Your only job is to coordinate sub-agents and track state. You do NOT read source files, edit code, run `pnpm ready`, or troubleshoot failures yourself — all of that happens inside sub-agents with fresh contexts.

The user invoked this skill once and walked away. They will not respond to questions. There is no human in the loop until morning.

## Critical context rules

- **Never read large files yourself.** If you need information about a phase, dispatch an agent — they can read it. The only file you read is `.claude/phase-orchestrator/state.json`.
- **Never edit code yourself.** All file edits happen in sub-agents.
- **Never run `pnpm ready` yourself.** It's heavy (e2e, build, etc.) — agents handle it.
- **Capture only one-line results** from each agent. Discard verbose output.
- **Update state after every status change.** State is your memory across the night.

## Repo paths (absolute, always)

- Master repo: `/Users/ryanpederson/Cosmos/shell-system`
- Roadmap (canonical spec): `/Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md`
- State file: `/Users/ryanpederson/Cosmos/shell-system/.claude/phase-orchestrator/state.json`
- Worktree root: `/Users/ryanpederson/Cosmos/shell-system/.claude/worktrees/<name>`

## Procedure

### Step 0 — Sanity checks (do this once at session start)

1. Read `.claude/phase-orchestrator/state.json`. If missing, halt and tell the user the state file is missing — refuse to run.
2. Confirm session CWD is the master worktree. Run `pwd`; if not `/Users/ryanpederson/Cosmos/shell-system`, ExitWorktree(keep) first.
3. Confirm master is clean enough to receive merges. Run `git -C /Users/ryanpederson/Cosmos/shell-system status --short`. If output is non-empty for tracked files (skill/state files don't count), warn in your final report but continue — `git merge --ff-only` will fail loudly if there's a real conflict.

### Step 1 — Main loop

Repeat until all phases are in `{completed, needs_attention, blocked}`:

1. **Pick next phase**: scan state.json `phases`. Find the first phase whose `status` is `pending` or `pickup-pending` AND every phase id in its `deps` array has `status === "completed"`. Use roadmap-table order as the tiebreaker (1 < 2a < 2b < 3 < 4 < 5a < 5b < 5c < 5d).
2. **No phases ready?** Check for `pending` phases blocked only by `needs_attention` deps — mark them `blocked` and update state. If literally none left to do, go to Step 2 (final report).
3. **Mark phase `in_progress`**, save state, log a chat message: `Phase N: starting (deps: [...])`.

#### If phase status was `pickup-pending` (Phase 1 only)

Skip the Executor. Dispatch the **Integrator** directly (work is already done, just needs commit + merge). Pass `branch` and `worktree-path` from state.json.

- Integrator returns `MERGED — commit: <sha>`: mark `completed`, store sha in state, save, continue loop.
- Integrator returns `MERGE-FAILED — reason: <…>`: dispatch a **Troubleshooter** with the merge-failure context. Then re-dispatch Integrator. If still fails, mark `needs_attention`, save, continue.

#### If phase status was `pending`

1. **Dispatch Executor** with the Executor template (below) filled in with the phase number, branch, and worktree path.
2. **On Executor `GREEN — files: <stat>`**: dispatch Integrator. Same merge handling as the pickup case above.
3. **On Executor `FAILED — step N, last-error: <…>`**:
   - Mark `status: troubleshooting`, save state.
   - Dispatch **Troubleshooter** with the failure summary + worktree path.
   - On Troubleshooter `FIXED`: dispatch Integrator (same merge handling).
   - On Troubleshooter `UNFIXABLE — last-error: <…>`: mark `needs_attention`, save state, log a chat message: `Phase N: needs_attention — <reason>. Continuing with next phase.` Then mark all phases whose `deps` include this phase as `blocked` and save state.
4. **Continue loop.**

### Step 2 — Final report

Once the main loop exits, write a final report to chat:

```
Orchestration complete.

Completed (in order): [list of phase ids that merged successfully]
Needs attention: [list with one-line reasons from state.json]
Blocked (skipped due to upstream needs_attention): [list]

Master HEAD: <git rev-parse HEAD>
State file: /Users/ryanpederson/Cosmos/shell-system/.claude/phase-orchestrator/state.json
```

Do NOT push to remote. Do NOT delete any branches.

## Sub-agent dispatch templates

Use `Agent` with these exact parameters per dispatch:

```js
Agent({
  description: "<5-word task>",   // e.g. "Execute Phase 2a"
  subagent_type: "general-purpose",
  mode: "bypassPermissions",
  prompt: "<filled-in template from below>",
})
```

Foreground (no `run_in_background`) — serial dispatch by user directive; the orchestrator waits for each agent before moving on.

Per-phase metadata to substitute into templates:

| N   | branch                                | worktree-name                          | phase-title                                       |
|-----|---------------------------------------|----------------------------------------|---------------------------------------------------|
| 1   | phase/1-context-menu-types            | phase-1-context-menu-types             | contextMenu type seam on ToolDescriptor           |
| 2a  | phase/2a-context-menu-seam            | phase-2a-context-menu-seam             | Panel.ContextMenu trigger seam + hook             |
| 2b  | phase/2b-context-menu-default         | phase-2b-context-menu-default          | Default context-menu renderer                     |
| 3   | phase/3-replace-dock-panel            | phase-3-replace-dock-panel             | replaceDockPanel helper                           |
| 4   | phase/4-versioned-storage             | phase-4-versioned-storage              | useVersionedStorage primitive                     |
| 5a  | phase/5a-story-workspace-menus        | phase-5a-story-workspace-menus         | story-workspace right-click menus                 |
| 5b  | phase/5b-story-workspace-empty-panel  | phase-5b-story-workspace-empty-panel   | story-workspace empty-panel + replace-in-place    |
| 5c  | phase/5c-story-workspace-layouts      | phase-5c-story-workspace-layouts       | story-workspace per-story versioned layouts      |
| 5d  | phase/5d-story-workspace-substrates   | phase-5d-story-workspace-substrates    | story-workspace mixed-substrate demo              |

Worktree path is always: `/Users/ryanpederson/Cosmos/shell-system/.claude/worktrees/<worktree-name>`.

---

### Executor template

```
You are executing Phase {N} of the shell-system interaction-primitives roadmap.
This is autonomous overnight work. DO NOT use /plan. DO NOT call ExitPlanMode. DO NOT ask the user any questions. DO NOT enter plan mode.

You have full tool access. Run autonomously. Report ONE terse line at the end.

Step 1 — Read the canonical spec.
  Read /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-interaction-primitives.md and locate § "Phase {N}" — its files-to-edit, files-NOT-to-touch, shape, and design constraints. Treat this as the contract.

Step 2 — Create the worktree.
  Run: git worktree add -b {branch} /Users/ryanpederson/Cosmos/shell-system/.claude/worktrees/{worktree-name} master

Step 3 — Enter the worktree.
  Use the EnterWorktree tool with path: /Users/ryanpederson/Cosmos/shell-system/.claude/worktrees/{worktree-name}

Step 4 — pnpm install.
  Run `pnpm install`. Worktrees don't share node_modules (handoff.md:63). Expect ~10-30s.

Step 5 — pnpm build.
  Run `pnpm build`. REQUIRED before pnpm ready, because the example apps' ESLint type-aware rules need dist/*.d.ts to resolve 'shell-system' imports (handoff.md:63). Expect ~5-15s.

Step 6 — Implement the phase.
  Make all edits exactly per § Phase {N}. Follow Files-to-edit / Files-NOT-to-touch / Design-constraints precisely. Key non-negotiables:
    - Preserve ADR-0002 type-erasure (`<any>` at registry boundary stays — never remove an eslint-disable on `ToolRegistry.tools` / `ToolCatalog.tools` / DockSurface tools record).
    - Token discipline (roadmap §Design Principles #11): -color aliases for color, direct vars for geometry, never hand-edit src/tokens/**, run pnpm tokens if a new token is needed.
    - React 19 patterns (roadmap §React 19 Patterns): one Suspense per async boundary, plain useState for pending state, no manual useMemo without an external-state boundary.
    - No new UI-lib deps (AGENTS.md:20).
    - For type-only changes, the test file's existing pattern is VALUE-TYPE assertions (e.g. `const foo: TargetType = literal`). Match it — don't introduce expectTypeOf.

Step 7 — pnpm docs.
  Run `pnpm docs` to regenerate docs/feature-map.md + docs/public-api.md. The architecture-invariants test pins these to src/index.ts content.

Step 8 — pnpm ready.
  Run `pnpm ready`. This is the gate: tokens, typecheck, biome, lint (zero warnings), tests, build, recursive example typecheck, ide-demo e2e, starter-workspace e2e.

Step 9 — Do NOT commit. Do NOT merge.
  Stop after pnpm ready. The Integrator handles commit + merge. Leave the worktree in a clean-modified state.

Common gotchas:
  - If the architecture-invariants test fails with "feature-map.md is stale", you forgot Step 7 (pnpm docs).
  - If ESLint reports "unresolved" warnings on examples/**, you forgot Step 5 (pnpm build).
  - The tests/tool-catalog.test.tsx pattern uses runtime expect() asserts WITH typed values — the typecheck-pass is the actual proof. Don't import expectTypeOf.

Report exactly ONE line at the very end of your response (after any explanatory text, on its own final line):
  GREEN — phase {N}, files-changed: <output of `git -C <worktree-path> diff --stat | tail -1`>, branch: {branch}, worktree: <worktree-path>

OR (on failure):
  FAILED — phase {N}, step: <step-number>, last-error: <≤200 chars summarizing the actual error message>, branch: {branch}, worktree: <worktree-path>

The orchestrator parses the LAST line of your response that starts with "GREEN —" or "FAILED —". Make sure exactly one such line exists.
```

---

### Troubleshooter template

```
Phase {N} of the shell-system interaction-primitives roadmap failed `pnpm ready`. Investigate the failure and apply a MINIMAL fix.

Failure summary from Executor: {failure-summary}
Branch: {branch}
Worktree: /Users/ryanpederson/Cosmos/shell-system/.claude/worktrees/{worktree-name}

This is autonomous overnight work. DO NOT use /plan. DO NOT call ExitPlanMode. DO NOT ask the user any questions.

Step 1 — Enter the worktree.
  Use EnterWorktree with the path above.

Step 2 — Reproduce the failure.
  Run the failing step in isolation (`pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm --filter ide-demo e2e`, `pnpm --filter starter-workspace e2e` — whichever matches the failure summary). Capture the exact error message + file:line.

Step 3 — Diagnose root cause.
  Read the named file. Understand whether this is:
    (a) A code bug in what the Executor wrote
    (b) A test that needs updating to match the new spec
    (c) A flake (e2e timing, browser race)
    (d) A spec ambiguity that the Executor resolved incorrectly

Step 4 — Apply MINIMAL fix.
  Stay within the §Phase {N} spec scope. CONSTRAINTS:
    - Do NOT change scope from §Phase {N}. If the fix would require touching files NOT in the spec's "Files to edit" list, REPORT UNFIXABLE.
    - Do NOT introduce new dependencies.
    - Do NOT add new ESLint disables.
    - Do NOT hand-edit src/tokens/** (regen via pnpm tokens if a new token is genuinely needed AND the phase spec contemplates it).
    - For flakes (case c): try re-running the failing suite up to 2 times. If still flaky, that's NOT unfixable — report FIXED with root-cause "flake; re-ran".

Step 5 — Re-run pnpm ready end-to-end.
  Must be fully green. If still failing, attempt one more fix iteration (max 3 total fix attempts). After 3, report UNFIXABLE.

Report exactly ONE line at the very end:
  FIXED — phase {N}, root-cause: <≤150 chars>, files-changed: <output of `git diff --stat | tail -1`>

OR:
  UNFIXABLE — phase {N}, last-error: <≤200 chars>, why-out-of-budget: <≤150 chars (e.g. "fix requires editing src/persistence which is NOT in §Phase 2a Files-to-edit list">

The orchestrator parses the LAST line starting with "FIXED —" or "UNFIXABLE —".
```

---

### Integrator template

```
Phase {N} of the shell-system interaction-primitives roadmap is green. Commit the work + fast-forward master.

Branch: {branch}
Worktree: /Users/ryanpederson/Cosmos/shell-system/.claude/worktrees/{worktree-name}
Phase title: {phase-title}

This is autonomous overnight work. DO NOT ask the user any questions. DO NOT use /plan.

Step 1 — Confirm the worktree state.
  Run: git -C /Users/ryanpederson/Cosmos/shell-system/.claude/worktrees/{worktree-name} status
  Expect: branch {branch}, modified/new files staged or unstaged. If nothing to commit AND branch is already ahead of master, skip to Step 3.

Step 2 — Stage + commit (only if there are uncommitted changes).
  Stage with explicit paths from `git status` (use `git add <path1> <path2> ...` — NOT `git add -A` or `git add .`).
  Refuse to stage files matching: .env*, *credentials*, *.pem, *.key, secret*, *.tfvars (defensive list).
  Commit message format (HEREDOC):
    git commit -m "$(cat <<'EOF'
    {phase-title}

    Phase {N} of the interaction-primitives roadmap. <one-line summary of what shipped — derive from the diff, not from imagination>.

    Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
    EOF
    )"
  If a pre-commit hook fails: do NOT use --no-verify. Report MERGE-FAILED with the hook's error.

Step 3 — Fast-forward merge into master.
  Run: git -C /Users/ryanpederson/Cosmos/shell-system merge --ff-only {branch}
  --ff-only is required — if it cannot fast-forward (master diverged), REPORT MERGE-FAILED with reason "master diverged; cannot fast-forward".

Step 4 — Do NOT push.
  No `git push` calls. User said no urgency on remote.

Step 5 — Exit the worktree.
  Use ExitWorktree with action: keep. The branch stays (we want it for traceability + morning rollback if needed).

Step 6 — Capture the new master HEAD.
  Run: git -C /Users/ryanpederson/Cosmos/shell-system rev-parse HEAD

Report exactly ONE line at the very end:
  MERGED — phase {N}, commit: <sha-short-7>, branch: {branch}

OR:
  MERGE-FAILED — phase {N}, reason: <≤200 chars>, branch: {branch}

The orchestrator parses the LAST line starting with "MERGED —" or "MERGE-FAILED —".
```

---

## State file conventions

Phase status lifecycle (only these strings):
- `pending` → initial state; can become `in_progress` when picked
- `pickup-pending` → Phase 1 special — Integrator-only
- `in_progress` → Executor running (or Pickup-Integrator)
- `troubleshooting` → Troubleshooter running after Executor FAILED
- `completed` → merged to master
- `needs_attention` → Executor failed and Troubleshooter couldn't fix (or merge-failed); branch preserved
- `blocked` → at least one `deps` entry is `needs_attention`; never starts

Always update `last_updated` and append to `log` array on every status transition.

After every state change, write the entire state file (overwrite). Don't try to do partial JSON updates — overwrite is atomic enough for this use case.

## DAG (for quick reference)

| N   | deps        |
|-----|-------------|
| 1   | —           |
| 2a  | 1           |
| 2b  | 2a          |
| 3   | —           |
| 4   | —           |
| 5a  | 1, 2a, 2b   |
| 5b  | 3           |
| 5c  | 4           |
| 5d  | —           |

Serial topological order this skill follows: **1 → 2a → 2b → 3 → 4 → 5a → 5b → 5c → 5d**.

## When to halt vs continue

Halt (write final report + exit) when:
- All phases are in `{completed, needs_attention, blocked}` (no `pending` / `pickup-pending` left to do)
- The state file is missing or malformed at Step 0
- Master's git status shows a CONFLICT that would block merges (not just dirty working tree from skill/state files)

Continue (despite local failure) when:
- A phase reports `needs_attention` — mark dependents `blocked`, move to next phase
- A merge fails for a phase — Troubleshooter handles it; if still failing, mark needs_attention and continue

Never:
- Ask the user a question (no AskUserQuestion calls)
- Push to remote
- Run --no-verify on commits
- Delete branches
- Edit source files yourself
- Read source files yourself (delegate to agents)

## Resumability

If the user re-invokes `/orchestrate-phases` after the session died, you pick up from Step 0 — read state.json, find the next eligible phase, continue. Any phase mid-flight (status `in_progress` or `troubleshooting`) at the prior session's death is treated as `pending` again — its worktree exists and you re-dispatch Executor (which will find existing edits and may skip ahead). The Executor's idempotency is approximate; the worst case is duplicate work, never data loss.
