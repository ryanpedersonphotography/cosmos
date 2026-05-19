**Status:** shell-system-expert skill v3 authored. Combines reference content + orchestrate-roadmap harness teeth + BOTH authoring-side and consumer-side template sets (so a phase that ADDS a new primitive in `src/` uses `templates/{executor,critic}.md` + `examples/new-primitive-skeleton.md`; a phase that COMPOSES existing primitives into new demo routes uses `templates/showcase-{executor,critic}.md` + `examples/showcase-route-skeleton.md`). Awaiting empirical validation in a fresh session — the next session uses the skill end-to-end and reports friction points for a v4 revision if any.
**Last updated:** 2026-05-18

## Goal

Validate the newly-authored `shell-system-expert` skill (at `~/.claude/skills/shell-system-expert/`) under real load. Two test surfaces:

- **Quick sanity (≤ 5 min):** ask a shell-system question that SHOULD auto-fire the skill, observe the response, note whether the skill loads + whether the citations are accurate.
- **End-to-end load (the real test):** kick off the showcase build per `docs/roadmap-showcase.md` via `/orchestrate-roadmap`. The skill auto-fires on every Executor agent dispatched to a shell-system phase. Observe what the skill does well + where it falls short over a multi-phase run.

The skill was designed to be the brain that drives multi-phase shell-system work without re-deriving design invariants every session. Empirical use is the only way to validate that claim. Friction points captured during this run feed a v4 revision.

## Where things stand

### Shipped artifacts (this session)

```
~/.claude/skills/shell-system-expert/
├── SKILL.md                              267 LOC (always loaded; v3 with authoring-vs-implementing disambiguation block)
├── templates/
│   ├── executor.md                       129 LOC (authoring path; shell-system-flavored v4 executor; 7 non-negotiables for primitive authoring pre-baked into Step 7)
│   ├── critic.md                         159 LOC (authoring path; shell-system-flavored v3 critic; ADR-0002 baselines pre-filled; A17 + harness-coverage angle for Critic-B)
│   ├── showcase-executor.md              128 LOC (CONSUMER path; 10 non-negotiables for routes composing existing primitives — barrel imports, three-axis className per route, no hand-rolled equivalents, per-route LOC budget, etc.)
│   └── showcase-critic.md                167 LOC (CONSUMER path; Critic-A standard checks reused + Critic-B angle: NO_HAND_ROLLED, MOUNT_SPEC, META_SHAPE, LOC_BUDGET, APPEARANCE_CLASSNAME, DEEP_IMPORTS, NO_E2E_DRIVER_BUTTONS, DEMO_ISSUES_HONORED)
├── examples/
│   ├── new-primitive-skeleton.md         450 LOC (authoring path; canonical 9-file shape for adding a new primitive — types/hook/outlet/css/index/2-vitest/harness-route+spec/App.tsx-registration)
│   └── showcase-route-skeleton.md        204 LOC (CONSUMER path; canonical 1-file route shape — useDialog + <Dialog> per starter-workspace precedent + meta export + App.tsx registration + mount spec)
└── references/
    ├── composition-recipes.md            194 LOC (7 paste-ready snippets from real shipped code)
    ├── conventions-a17-a18.md             92 LOC (verbatim A17 + A18 + A20 + A22 quotes — self-sufficient when orchestrate-roadmap skill not loaded)
    ├── forbidden-patterns.md              81 LOC (extracted from AGENTS.md with rationale + consequence)
    └── primitive-cheatsheet.md            67 LOC (one-line per module, grouped by layer)
Total: 1938 LOC (always-loaded: 267, on-demand: 1671 — progressive disclosure)
```

**Why two template sets:** the upcoming `examples/showcase` build (per `docs/roadmap-showcase.md`) composes existing primitives into new demo routes — it does NOT author new library code. The authoring-side executor's Step 7 non-negotiables (StrictMode mandate, A17 verbatim phrase, controlled/uncontrolled triple) are mostly inapplicable for consumer work; the consumer-side template flips them to consumer-facing rules (three-axis className per route, barrel imports only, no hand-rolled equivalents, per-route LOC budget, `meta` export per route, no e2e-driver buttons in `examples/`). When the orchestrator dispatches an Executor for a showcase phase, it should use `templates/showcase-executor.md`; when it dispatches for a future primitive-authoring phase, `templates/executor.md`. SKILL.md's "Harness templates" section explains the choice.

- NOT in repo — user-global at `~/.claude/skills/shell-system-expert/`.
- Skill registered + loaded in the Claude Code harness (verified — appears in `available-skills` list).
- `docs/roadmap-showcase.md` — updated so Phase 5 refreshes the skill (not authors it). Committed at `de2b8d4`, pushed to origin/master.

### Recent shipped runs (full history for context)

| Run | Commits | Status |
|---|---|---|
| Disclosure primitives | `fbb97d5`, `e020a2d`, `0bfe39b` | Shipped; archive at `.claude/orchestrate-roadmap/disclosure-run-archive/` |
| Icons primitives | `3e9f4aa`, `61302d5` | Shipped; archive at `.claude/orchestrate-roadmap/icons-run-archive/` |
| e2e-harness extraction | `07aea9e`, `6eb014b`, `d9fd179` | Shipped; archive at `.claude/orchestrate-roadmap/e2e-harness-run-archive/` |
| IDE-Style Behaviors | `c5e0db1`, `6d13cba`, `8989440`, `5b2f723`, `0fc825e`, `78db12a` | Shipped; archive at `.claude/orchestrate-roadmap/ide-behaviors-run-archive/` |
| Post-run cleanup (3 follow-ups) | `b54cc51` | Shipped |
| Docs cleanup + archive + showcase roadmap | `e424a8d` | Shipped |
| Roadmap revision (P5 skill = refresh) | `de2b8d4` | Shipped |

### Repo state

- master HEAD: `de2b8d4`, in sync with origin
- Working tree: clean
- `pnpm ready` was last green on `b54cc51` (562 vitest + 20 e2e-app specs + 7 starter-workspace specs); no library code has changed since
- Next planned work (the showcase build per `docs/roadmap-showcase.md`) has NOT started

## Resume instructions

A fresh session picking this up should:

1. **Read this handoff fully + read the skill's SKILL.md** to understand what's being tested.
2. **Pick a validation path:** quick sanity OR full showcase kickoff (see "Resume prompts" below).
3. **Track friction points** in a scratch file (`/tmp/skill-friction-v3.md` or similar) as you observe them: things the skill should have done but didn't; recipes that were missing or wrong; sections that didn't earn their place; description triggers that fired incorrectly or failed to fire.
4. **Capture good signals too** — what worked well is just as important for understanding what to keep on a v4 revision.
5. **Watch for the authoring vs consumer template-set split specifically.** The showcase build is CONSUMER work — when an Executor agent dispatches for a showcase phase, it should be reading `templates/showcase-executor.md` (not `templates/executor.md`). If it picks the wrong template, that's a SKILL.md disambiguation problem; note the misleading signal.
6. After ≥ 30 minutes of skill-driven work, **summarize findings into a v4 revision proposal** (similar shape to `.claude/orchestrate-roadmap/ide-behaviors-run-archive/skill-amendments.md` — A-numbered items, each with rationale + proposed text + confidence).

### What to watch for specifically

- **Trigger accuracy.** Does the skill fire when you mention `shell-system` or a primitive name? Does it fail to fire when expected? Does it fire when NOT expected (e.g., on a question that mentions `Dialog` but is actually about a sibling project)?
- **Citation accuracy.** The skill cites many file:line references. Are they still accurate? `examples/starter-workspace/src/App.tsx:120-156` claims to show the persistence pattern — verify by reading the actual range.
- **Recipe coverage.** When you need to wire something, is there a recipe? If not, which gap is it filling? (Save these gaps for v4 — they'll inform new recipes to add.)
- **Section weight.** Some sections may be doing the work; others may be filler. Note which sections you actually USE versus which you read once and skip.
- **The orchestrate-roadmap Executor compat section** specifically — does it help when an Executor agent loads the skill? If you go the full-showcase path, this section gets exercised on every probe + executor + critic dispatch.

## Decisions awaiting user

1. **v4 revision criteria.** Is one round of feedback enough, or do you want a more rigorous eval (the skill-creator workflow has a benchmark + viewer loop)? Default recommendation: one round of empirical use, summarize findings, apply v4, stop. The skill-creator's full eval loop is overkill for a reference skill that drives real work.

2. **Skill portability.** The skill lives at `~/.claude/skills/shell-system-expert/` — user-global. Across sessions on this machine: fine. Across machines: needs `~/.claude/skills/` synced (dotfiles repo, etc.). Default recommendation: leave at user-global for now; revisit if portability bites. Alternative: commit a snapshot copy to `docs/agent-skill/shell-system-expert/` in this repo so it travels with the code.

3. **Description optimization.** The skill-creator has a `run_loop.py` that empirically tunes the description string against trigger evals. The current description is pushy + specific but untested. If trigger accuracy is poor in practice, running the optimizer is worthwhile (a few minutes of compute). If it's fine, skip.

## Friction / lessons (carry-forward from this session)

- **Skill description was authored with anti-trigger phrasing** (skip for sibling Cosmos projects). Real-world test will show whether the anti-triggers are strong enough.
- **The skill's "Bootstrap reads" section** prescribes a 5-step initial-read sequence (AGENTS.md → feature-map → starter-workspace App.tsx → composition-recipes → primitive types.ts). If real sessions DON'T follow that order, the order is wrong — let the empirical signal drive a revision.
- **The skill's "Verify before write" section** tells the AI to trust the live source over the skill's summaries. This is correct discipline but means the skill self-deprecates on every load. Watch for whether this produces useful skepticism or wasted re-reads.
- **The skill ships TEMPLATES that an Executor / Critic agent loads as prompt body, but the skill itself never writes files** (read-only tool list: Read, Bash, Glob, Grep, WebFetch). v3 added BOTH authoring-side and consumer-side template sets — total 4 templates + 2 examples. If you find yourself wanting a snippet that the templates don't cover, two options: add it to `references/composition-recipes.md` (paste-ready snippet for direct consumer use) OR add a Step / NON-NEGOTIABLE to the relevant template (so future Executors get it automatically). Don't convert the skill to an action skill — the rule "skill never writes files itself" stands.
- **No e2e-app smoke for the skill itself** — the skill is markdown, and validating markdown's "does it help an AI work better" is empirical. Don't try to add a Playwright test for it.

## Status snapshot

```
master HEAD:                61c003b (pre-v3-amendment commit; will bump on push)
test suite (last green):    562 vitest + 20 e2e-app specs + 7 starter-workspace specs
shell-system-expert skill:  ~/.claude/skills/shell-system-expert/ (11 files, 1938 LOC total; 267 always-loaded SKILL.md + 1671 on-demand under templates/+examples/+references/)
                              authoring path:  templates/{executor,critic}.md + examples/new-primitive-skeleton.md
                              consumer path:   templates/showcase-{executor,critic}.md + examples/showcase-route-skeleton.md
                              shared:          4 files in references/
skill loaded in harness:    YES (verified in available-skills list, v3 with both authoring + consumer template sets)
showcase roadmap:           docs/roadmap-showcase.md (508 lines, 5 phases, awaiting kickoff — every phase is CONSUMER work; uses showcase-executor + showcase-critic)
recent runs archived:       4 (disclosure, icons, e2e-harness, ide-behaviors)
next planned work:          examples/showcase build via /orchestrate-roadmap
this handoff lives at:      repo-root /Users/ryanpederson/Cosmos/shell-system/handoff.md
```

## Resume prompts (paste after /clear)

### Option A — Quick sanity check (≤ 5 min)

```
Read /Users/ryanpederson/Cosmos/shell-system/handoff.md to understand context. Then test the shell-system-expert skill: ask me to walk you through wiring a confirm-delete dialog using shell-system primitives. The skill at ~/.claude/skills/shell-system-expert/ should auto-fire on the keyword "shell-system" + primitive names. Once you've answered, briefly self-assess: did the skill load? Were the citations accurate when you spot-checked them? What gaps did you notice? Report findings under 200 words.
```

### Option B — Full validation via showcase kickoff (the real test)

```
Read /Users/ryanpederson/Cosmos/shell-system/handoff.md and /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-showcase.md. Kick off the showcase build via /orchestrate-roadmap against docs/roadmap-showcase.md. The shell-system-expert skill at ~/.claude/skills/shell-system-expert/ should auto-fire on every Executor + Critic + probe agent dispatched into shell-system work. As you go, capture friction points in /tmp/skill-friction-v3.md — things the skill should have helped with but didn't, recipes that were missing, citations that were stale, sections that didn't earn their place. After Phase 1 completes (or after ~30 min of skill-driven work, whichever comes first), STOP and report friction findings for a v4 revision proposal.
```

### Option C — Lightweight test (no kickoff, ~15 min)

```
Read /Users/ryanpederson/Cosmos/shell-system/handoff.md. Pick ONE phase of /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-showcase.md — probably Phase 1 (scaffold + landing + smoke) since it's the smallest — and prepare the executor prompt yourself (no /orchestrate-roadmap dispatch). Note which parts of the shell-system-expert skill would have been load-bearing for the executor, which would have been ignored, and which probes/recipes you wished existed. Stop without executing. Report findings as a friction-points list.
```
