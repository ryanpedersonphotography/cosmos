**Status:** shell-system-expert skill v5 — repackaged as a Claude Code **plugin** at `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/`. Single self-contained directory shipping the skill (`skills/shell-system-expert/`) + the FastMCP 3.0 server (`mcp-server/`) + manifest (`.claude-plugin/{marketplace,plugin}.json`). Installed via `/plugin marketplace add` + `/plugin install`; confirmed connected this session (`/reload-plugins` reports "5 plugins · 7 skills · 7 agents · 3 hooks · 2 plugin MCP servers"). Old standalone setups (`~/.claude/skills/shell-system-expert/`, `~/.claude/mcp-servers/shell-system-expert/`, `mcpServers.shell-system-expert` in settings.json) all removed; backups preserved at `~/.claude/_pre-plugin-backups/2026-05-19/`. Iteration loop is now `/reload-plugins` (no full Claude Code restart needed).
**Last updated:** 2026-05-19

## Goal

Validate the newly-authored `shell-system-expert` plugin (at `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/`) under real load. Two test surfaces:

- **Quick sanity (≤ 5 min):** ask a shell-system question that SHOULD auto-fire the skill, observe the response, note whether the skill loads + whether the citations are accurate.
- **End-to-end load (the real test):** kick off the showcase build per `docs/roadmap-showcase.md` via `/orchestrate-roadmap`. The skill auto-fires on every Executor agent dispatched to a shell-system phase. Observe what the skill does well + where it falls short over a multi-phase run.

The skill was designed to be the brain that drives multi-phase shell-system work without re-deriving design invariants every session. Empirical use is the only way to validate that claim. Friction points captured during this run feed a v6 revision.

## Where things stand

### Shipped artifacts (this session)

```
/Users/ryanpederson/Cosmos/shell-system-expert-plugin/   (Claude Code plugin; self-contained, git-tracked)
├── .claude-plugin/
│   ├── marketplace.json                   (declares this single plugin from source: "./")
│   └── plugin.json                        (inline mcpServers; ${CLAUDE_PLUGIN_ROOT} substitution)
├── README.md                              (install + /reload-plugins iteration loop)
├── .gitignore
├── skills/shell-system-expert/            (auto-discovered as plugin skill)
│   ├── SKILL.md                           60 LOC (always loaded; v4 thin pointer to MCP tools + on-disk fallback)
│   ├── templates/                         (executor + critic for BOTH authoring + consumer paths)
│   ├── examples/                          (new-primitive-skeleton + showcase-route-skeleton)
│   └── references/                        (cheatsheet, recipes, forbidden patterns, A17/A18 conventions)
└── mcp-server/                            (FastMCP 3.3.1; reads from skills/ + shell-system repo)
    ├── pyproject.toml                     (fastmcp + pytest + pytest-asyncio; uv-managed)
    ├── uv.lock                            (pinned deps)
    ├── server.py                          38 LOC (FastMCP entry point; stdio)
    ├── shell_system_expert/               (config + content + tools + resources + prompts)
    └── tests/test_tools.py                21 smoke tests; all green against bundled skill

Skill total:    1731 LOC (always-loaded: 60, on-demand: 1671 — progressive disclosure)
Server total:   1226 LOC (Python + tests + docs)
Plugin total:   27 tracked files (git-init'd; no remote yet)
```

**Architecture:** the bundled `skills/shell-system-expert/` files are the single source of truth. The MCP server reads from them at query time (via `SHELL_SYSTEM_SKILL_DIR=${CLAUDE_PLUGIN_ROOT}/skills/shell-system-expert` set by plugin.json). The parent session calls MCP tools for current, source-verified responses; sub-agents dispatched via the Task tool cannot reliably inherit MCP access (Claude Code issues #13605, #23374) and fall back to reading the same on-disk files in the plugin's cache via the Read tool.

**Why plugin over standalone setup:** plugin-shipped MCP servers reload via `/reload-plugins` (no full Claude Code restart). The prior standalone settings.json mcpServers entry required a quit-and-relaunch to pick up changes. Plugin-shipped skill also gets the namespaced trigger `shell-system-expert:shell-system-expert` while preserving the same auto-fire description.

**Why two template sets** (carried from v3): authoring (new primitive in `src/`) uses `templates/{executor,critic}.md` + `examples/new-primitive-skeleton.md`; consumer (routes composing existing primitives, e.g., the upcoming `examples/showcase` build) uses `templates/showcase-{executor,critic}.md` + `examples/showcase-route-skeleton.md`. The MCP prompt surface exposes both: `executor_template` / `critic_template` for authoring, `showcase_executor_template` / `showcase_critic_template` for consumer.

**Pre-plugin backups** preserved at `~/.claude/_pre-plugin-backups/2026-05-19/{skill,mcp-server}/` in case rollback is needed. Safe to `rm -rf` once confident the plugin is stable.

- NOT in repo — user-global at `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/` (Claude Code plugin).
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

- master HEAD: `96d84d1` (will bump on push of this v5 handoff)
- Working tree: clean apart from handoff.md (this v5 amendment)
- `pnpm ready` was last green on `b54cc51` (562 vitest + 20 e2e-app specs + 7 starter-workspace specs); no library code has changed since
- Next planned work (the showcase build per `docs/roadmap-showcase.md`) has NOT started

## Resume instructions

A fresh session picking this up should:

1. **Read this handoff fully + read the skill's SKILL.md** to understand what's being tested.
2. **Pick a validation path:** quick sanity OR full showcase kickoff (see "Resume prompts" below).
3. **Track friction points** in a scratch file (`/tmp/skill-friction-v5.md` or similar) as you observe them: things the skill should have done but didn't; recipes that were missing or wrong; sections that didn't earn their place; description triggers that fired incorrectly or failed to fire.
4. **Capture good signals too** — what worked well is just as important for understanding what to keep on a v6 revision.
5. **Watch for the authoring vs consumer template-set split specifically.** The showcase build is CONSUMER work — when an Executor agent dispatches for a showcase phase, it should be reading `templates/showcase-executor.md` (not `templates/executor.md`). If it picks the wrong template, that's a SKILL.md disambiguation problem; note the misleading signal.
6. After ≥ 30 minutes of skill-driven work, **summarize findings into a v6 revision proposal** (similar shape to `.claude/orchestrate-roadmap/ide-behaviors-run-archive/skill-amendments.md` — A-numbered items, each with rationale + proposed text + confidence).

### What to watch for specifically

- **Trigger accuracy.** Does the skill fire when you mention `shell-system` or a primitive name? Does it fail to fire when expected? Does it fire when NOT expected (e.g., on a question that mentions `Dialog` but is actually about a sibling project)?
- **Citation accuracy.** The skill cites many file:line references. Are they still accurate? `examples/starter-workspace/src/App.tsx:120-156` claims to show the persistence pattern — verify by reading the actual range.
- **Recipe coverage.** When you need to wire something, is there a recipe? If not, which gap is it filling? (Save these gaps for v6 — they'll inform new recipes to add.)
- **Section weight.** Some sections may be doing the work; others may be filler. Note which sections you actually USE versus which you read once and skip.
- **The orchestrate-roadmap Executor compat section** specifically — does it help when an Executor agent loads the skill? If you go the full-showcase path, this section gets exercised on every probe + executor + critic dispatch.

## Decisions awaiting user

1. **v6 revision criteria.** Is one round of feedback enough, or do you want a more rigorous eval (the skill-creator workflow has a benchmark + viewer loop)? Default recommendation: one round of empirical use, summarize findings, apply v6, stop. The skill-creator's full eval loop is overkill for a reference skill that drives real work.

2. **Plugin portability.** The plugin lives at `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/` and is git-init'd but has no remote yet. Across sessions on this machine: fine. Across machines: push to a remote (GitHub etc.) + register the marketplace via `/plugin marketplace add <github-url>` instead of the local path. Alternative: keep local-only and rely on dotfiles sync, or skip — the plugin is opt-in per machine.

3. **Description optimization.** The skill-creator has a `run_loop.py` that empirically tunes the description string against trigger evals. The current description is pushy + specific but untested. If trigger accuracy is poor in practice, running the optimizer is worthwhile (a few minutes of compute). If it's fine, skip.

## Friction / lessons (carry-forward from this session)

- **Skill description was authored with anti-trigger phrasing** (skip for sibling Cosmos projects). Real-world test will show whether the anti-triggers are strong enough.
- **The skill's "Bootstrap reads" section** prescribes a 5-step initial-read sequence (AGENTS.md → feature-map → starter-workspace App.tsx → composition-recipes → primitive types.ts). If real sessions DON'T follow that order, the order is wrong — let the empirical signal drive a revision.
- **The skill's "Verify before write" section** tells the AI to trust the live source over the skill's summaries. This is correct discipline but means the skill self-deprecates on every load. Watch for whether this produces useful skepticism or wasted re-reads.
- **The skill ships TEMPLATES that an Executor / Critic agent loads as prompt body, but the skill itself never writes files** (read-only tool list: Read, Bash, Glob, Grep, WebFetch). v3 added BOTH authoring-side and consumer-side template sets — total 4 templates + 2 examples. v4 grafted the skill onto a FastMCP 3.0 server that serves the same content via tools / resources / prompts. If you find yourself wanting a snippet that the templates don't cover, three options: add it to `references/composition-recipes.md` (paste-ready snippet for direct consumer use, served as both static file AND MCP resource); add a Step / NON-NEGOTIABLE to the relevant template (so future Executors get it automatically, served as both static file AND MCP prompt); or add a new MCP tool to `the plugin's mcp-server/shell_system_expert/tools.py` if the new affordance is query-shaped (e.g., "look up X by Y"). Don't convert the skill to an action skill — the rule "skill never writes files itself" stands.
- **Sub-agent MCP inheritance is broken** (Claude Code issues #13605, #23374). The MCP server only helps the parent session and direct user queries. Sub-agents dispatched via the Task tool (orchestrate-roadmap's Executor / Critic / Probe) cannot call MCP tools; they Read the same on-disk skill files instead. This is by design in v4 — the static skill files stay as the canonical source of truth precisely because both surfaces need them. Watch for Anthropic shipping a fix; if they do, sub-agents can switch to MCP and the static files become legacy.
- **No e2e-app smoke for the skill itself** — the skill is markdown, and validating markdown's "does it help an AI work better" is empirical. Don't try to add a Playwright test for it.

## Status snapshot

```
master HEAD:                96d84d1 (pre-v5-amendment commit; will bump on push)
test suite (last green):    562 vitest + 20 e2e-app specs + 7 starter-workspace specs
shell-system-expert plugin: /Users/ryanpederson/Cosmos/shell-system-expert-plugin/ (git-init'd; 27 tracked files)
                              marketplace name:  shell-system-expert
                              plugin name:       shell-system-expert@shell-system-expert
                              install:           /plugin marketplace add /Users/ryanpederson/Cosmos/shell-system-expert-plugin
                                                 /plugin install shell-system-expert@shell-system-expert
                              skill:             skills/shell-system-expert/ (auto-discovered; namespaced shell-system-expert:shell-system-expert)
                              mcp server:        mcp-server/ (Python 3.11+/uv; FastMCP 3.3.1; 1226 LOC; stdio)
                                                 6 tools, 6 resources, 4 prompts; tool prefix mcp__plugin_shell-system-expert_shell-system-expert__*
                              registered in:     ~/.claude/settings.json extraKnownMarketplaces["shell-system-expert"] (source: directory)
plugin verified connected:  YES (this session: /reload-plugins shows 5 plugins · 2 plugin MCP servers; MCP Server Instructions loaded)
iteration loop:             edit plugin files → /reload-plugins → live (no full Claude Code restart needed)
mcp server tests:           21/21 passing via `cd mcp-server && uv run pytest`
old standalone setups:      REMOVED (mcpServers entry in settings.json deleted; old ~/.claude/{skills,mcp-servers}/shell-system-expert/ moved to ~/.claude/_pre-plugin-backups/2026-05-19/)
showcase roadmap:           docs/roadmap-showcase.md (508 lines, 5 phases, awaiting kickoff — every phase is CONSUMER work)
recent runs archived:       4 (disclosure, icons, e2e-harness, ide-behaviors)
next planned work:          examples/showcase build via /orchestrate-roadmap (Option B below)
this handoff lives at:      repo-root /Users/ryanpederson/Cosmos/shell-system/handoff.md
```

## Resume prompts (paste after /clear)

### Option A — Quick sanity check (≤ 5 min)

```
Read /Users/ryanpederson/Cosmos/shell-system/handoff.md to understand context. Then test the shell-system-expert skill: ask me to walk you through wiring a confirm-delete dialog using shell-system primitives. The plugin at /Users/ryanpederson/Cosmos/shell-system-expert-plugin/ ships a skill that should auto-fire on the keyword "shell-system" + primitive names. Once you've answered, briefly self-assess: did the skill load? Were the citations accurate when you spot-checked them? What gaps did you notice? Report findings under 200 words.
```

### Option B — Full validation via showcase kickoff (the real test)

```
Read /Users/ryanpederson/Cosmos/shell-system/handoff.md and /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-showcase.md. Kick off the showcase build via /orchestrate-roadmap against docs/roadmap-showcase.md. The shell-system-expert plugin at /Users/ryanpederson/Cosmos/shell-system-expert-plugin/ ships a skill that should auto-fire on every Executor + Critic + probe agent dispatched into shell-system work. As you go, capture friction points in /tmp/skill-friction-v5.md — things the skill should have helped with but didn't, recipes that were missing, citations that were stale, sections that didn't earn their place. After Phase 1 completes (or after ~30 min of skill-driven work, whichever comes first), STOP and report friction findings for a v6 revision proposal.
```

### Option C — Lightweight test (no kickoff, ~15 min)

```
Read /Users/ryanpederson/Cosmos/shell-system/handoff.md. Pick ONE phase of /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-showcase.md — probably Phase 1 (scaffold + landing + smoke) since it's the smallest — and prepare the executor prompt yourself (no /orchestrate-roadmap dispatch). Note which parts of the shell-system-expert skill would have been load-bearing for the executor, which would have been ignored, and which probes/recipes you wished existed. Stop without executing. Report findings as a friction-points list.
```
