# Skill friction — Disclosure run

Beta-mode capture for `orchestrate-roadmap` skill (v3.2). Append observations whenever the skill or its templates produce friction that should inform a future amendment. The post-run beta loop reads this file to propose `skill-amendments.md` for v3.2 → v3.3.

## Source-doc drift caught at Phase 0

- **`examples/ide-demo/src/App.tsx:202`** — found in parent roadmap `docs/roadmap-interaction-primitives.md` line 694 ("Only one hand-rolled `useState(false)` exists across all three example apps today (`examples/ide-demo/src/App.tsx:202` — the file picker)"); not present in this repo (verified by `ls /Users/ryanpederson/Cosmos/shell-system/examples/ide-demo` → `No such file or directory`). The `examples/ide-demo` workspace was deleted in the prior `e2e-harness-extraction` run. Stripped from emitted sub-roadmap; demo target replaced with `examples/starter-workspace` per USER DECISION 4.
- **`--shell-duration-fast`, `--shell-easing-standard`** — found in parent roadmap lines 683 ("likely `--shell-duration-*` / `--shell-easing-*`, new tokens TBD") and 692 ("New `--shell-duration-fast`, `--shell-easing-standard` tokens"); not present in this repo (verified by `grep -rn "shell-duration\|shell-easing" /Users/ryanpederson/Cosmos/shell-system/tokens/ /Users/ryanpederson/Cosmos/shell-system/src/tokens/` → zero hits). The project's actual motion tokens are `--shell-dur-fast` (0.12s), `--shell-dur-med` (0.18s), `--shell-ease` (`cubic-bezier(0.2, 0.7, 0.3, 1)`), defined in `src/tokens/foundation.css:35-37`. Per USER DECISION 2 the sub-roadmap REUSES existing tokens and adds none.
- **`biome.json` worktree-ignore pre-flight (Step 0a)** — verified by `grep -q '"!\.claude/worktrees/' /Users/ryanpederson/Cosmos/shell-system/biome.json` → exit 0 (OK). The R2 amendment landed in the prior session is intact; no drift to log.

## Template-friction observations (this scaffold run)

- **A14(c) idempotency confirmed for `gemini-consult.sh`** — the script already exists at `.claude/orchestrate-roadmap/gemini-consult.sh` from the prior run AND retains executable bits (`-rwxr-xr-x`); Step 8 correctly skipped the copy. Idempotent behavior matches the intent of v3.2 amendment A14(c). No friction.
- **A14(c) idempotency confirmed for `gemini-consults/` directory** — the directory already exists from the prior run; `mkdir -p` is a no-op. No friction.
- **A14(b) reflection-field pre-init applied** — each of the 3 phases in `state.json` was initialized with `reflection: null` so Reflection has a stable key to update without `phases[].reflection is undefined` errors.
- **A14 composite candidate scope handled correctly** — Disclosure is a 3-sub-primitive candidate (hook / mount-policy / declarative binding). The kickoff plan pre-committed phase numbering 1.1/1.2/1.3 (USER DECISION 1) so no orchestrator-side decomposition was needed; phase-0-scaffolder v2 mapped them 1:1.
- **A15 (deletion-phase artifacts) marked N/A** — Disclosure has no deletions. Rule SKIPPED per template instructions.
- **A16 (decorative-by-default a11y) marked N/A** — Disclosure adds no new SVG primitives (icons are CONSUMED from `src/icons/`, not authored). Rule SKIPPED.

## Other observations

(append as the run progresses)
