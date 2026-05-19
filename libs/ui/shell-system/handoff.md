**Status:** shell-system-expert skill v5 — repackaged as a Claude Code **plugin** at `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/`. Single self-contained directory shipping the skill (`skills/shell-system-expert/`) + the FastMCP 3.0 server (`mcp-server/`) + manifest (`.claude-plugin/{marketplace,plugin}.json`). Installed via `/plugin marketplace add` + `/plugin install`; confirmed connected this session (`/reload-plugins` reports "5 plugins · 7 skills · 7 agents · 3 hooks · 2 plugin MCP servers"). Old standalone setups (`~/.claude/skills/shell-system-expert/`, `~/.claude/mcp-servers/shell-system-expert/`, `mcpServers.shell-system-expert` in settings.json) all removed; backups preserved at `~/.claude/_pre-plugin-backups/2026-05-19/`. Iteration loop is now `/reload-plugins` (no full Claude Code restart needed).
**Last updated:** 2026-05-19

## Goal

Validate the newly-shipped v5 `shell-system-expert` plugin (at `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/`) under real load AND ship the long-planned `examples/showcase` build. ONE canonical path bundles both:

1. **Plugin smoke (≤ 10 min):** confirm `/mcp` shows the server connected, call a couple of tools (`get_primitive`, `find_recipe`), spot-check a citation, and prove the `/reload-plugins` iteration loop works by editing a tool and seeing the change live. Stop and report if anything fails — don't proceed with a broken plugin path.
2. **Showcase kickoff (multi-hour, autonomous):** `/orchestrate-roadmap` against `docs/roadmap-showcase.md`. Every dispatch exercises the plugin under real load. Capture friction in `/tmp/skill-friction-v5.md`. Stop at the end of Showcase Phase 1 and report — decision point on whether to continue P2-5 or pause for a v6 plugin revision first.

The plugin was designed to be the queryable expert that drives multi-phase shell-system work without re-deriving design invariants every session. Empirical use is the only way to validate that claim. Friction points captured during this run feed a v6 revision.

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

A fresh session picking this up does ONE thing: run the two-phase validation (plugin smoke → showcase build) from the "Resume prompt" block below. The single canonical prompt encodes the steps; this section is the why + the things-to-watch-for so the agent runs it with context.

**Step 0** — read this handoff end-to-end + read `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/skills/shell-system-expert/SKILL.md` to load the disambiguation guidance (authoring vs consumer template-set picker, the MCP-vs-static-files routing).

**Step 1** — execute the resume prompt below (smoke first, then showcase kickoff).

**Step 2** — capture friction notes in `/tmp/skill-friction-v5.md` throughout (specifically: trigger accuracy, citation accuracy, recipe coverage, template usefulness, sub-agent fallback behavior, `${CLAUDE_PLUGIN_ROOT}` path resolution).

**Step 3** — also capture good signals. What worked well shapes v6 as much as what failed.

**Step 4** — STOP at the end of Showcase Phase 1 (P1 scaffold + landing + smoke) and report. Recommendation: continue to P2-5 OR pause for a v6 revision first.

### What specifically to watch for

- **MCP path actually working from the parent session.** v5's whole point is that the plugin's tools are query-able from the parent (sub-agents can't, by design — they fall back to Reading static files). If `get_primitive` / `find_recipe` / `verify_primitive_contract` aren't fired in the parent context when they should be, the plugin isn't earning its keep.
- **Authoring vs consumer template-set routing.** The showcase build is CONSUMER work — when the orchestrator dispatches an Executor for a showcase phase, the right MCP prompt is `showcase_executor_template`, NOT `executor_template`. If the orchestrator picks the wrong one, that's a SKILL.md disambiguation problem; note the misleading signal.
- **Trigger accuracy.** Does the plugin's skill fire when you mention `shell-system` or a primitive name? Does it fire when NOT expected (e.g., a question mentioning `Dialog` that's about a sibling project)?
- **Citation accuracy.** The skill cites many file:line references. Are they still accurate? `examples/starter-workspace/src/App.tsx:77-115` claims to show ConfirmDeleteButton — verify by Reading the actual range. The MCP server's `verify_primitive_contract` should catch staleness automatically; check whether it actually does.
- **Recipe coverage.** When you need to wire something during the showcase, is there a recipe? If not, which gap is it filling? Save these for v6.
- **Section weight in SKILL.md.** With the v5 slim (60 LOC), every line should earn its place. Note which sections you actually USE versus which you read once and skip.
- **Sub-agent fallback.** Executor / Critic / Probe sub-agents can't reliably inherit MCP access (Claude Code issues #13605, #23374). They must Read the bundled static files instead. Verify this is happening in practice — grep their reported reads for `~/.claude/plugins/cache/shell-system-expert/...` or equivalent paths.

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

## Resume prompt (paste after /clear)

One canonical path, two phases: smoke the plugin first (cheap), then kick off the showcase build (the long-planned next work) — the plugin gets exercised under real load and the showcase ships either way, so they bundle naturally. Friction findings inform v6.

```
Read /Users/ryanpederson/Cosmos/shell-system/handoff.md to load context. Then execute a two-phase validation of the v5 shell-system-expert plugin.

PHASE 1 — plugin smoke (≤ 10 min). Do NOT proceed to Phase 2 if any step fails; STOP and report.
  1. Run `/mcp` and confirm `shell-system-expert` shows as connected. If not, the plugin's MCP wiring is broken — debug via `~/.claude/mcp-servers/...` cached install location or check Claude Code logs.
  2. Call `mcp__plugin_shell-system-expert_shell-system-expert__get_primitive` with `name="useDialog"`. Verify the response:
     - `found: true`, `module: "dialog"`
     - `exports` includes `useDialog`, `Dialog`, `UseDialogOptions`, etc.
     - `types_jsdoc` contains entries for `UseDialogOptions`, `UseDialogResult`, `DialogProps`
     - `module_jsdoc` mentions the dialog primitive
  3. Call `mcp__plugin_shell-system-expert_shell-system-expert__find_recipe` with `intent="confirm dialog"`. Spot-check that the best match's snippet matches the actual content at `examples/starter-workspace/src/App.tsx:77-115` (open the file, confirm the cited shape).
  4. Test the iteration loop: edit `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/mcp-server/shell_system_expert/tools.py` to add a trivial new field to `get_primitive`'s response dict (e.g., `"plugin_version": "0.1.0"`). Run `/reload-plugins`. Re-call `get_primitive` and verify the new field appears. Revert the edit (or commit it as the bump to v0.1.1 — your choice). This confirms /reload-plugins picks up changes without a full Claude Code restart, which is THE main reason v5 exists.
  5. Verify the sub-agent fallback path is intact: confirm `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/skills/shell-system-expert/SKILL.md` exists and contains the "When MCP is not available" pointer block (sub-agents Read these files since they can't call MCP per Claude Code issues #13605, #23374).

PHASE 2 — showcase build via /orchestrate-roadmap (multi-hour, autonomous).
Read `/Users/ryanpederson/Cosmos/shell-system/docs/roadmap-showcase.md` for the spec (508 lines, 5 phases, ~2350 LOC target). Kick off `/orchestrate-roadmap` against that doc. Every Executor / Critic / Probe sub-agent dispatched into shell-system work auto-fires the plugin's skill (description match); the orchestrator running in the parent context can call the plugin's MCP prompt tools (`showcase_executor_template`, `showcase_critic_template`) to fill phase dispatch bodies before sending them to sub-agents.

Throughout PHASE 2, capture friction in `/tmp/skill-friction-v5.md`. Watch for:
  - Things the plugin/skill should have helped with but didn't
  - Recipes or templates that were missing or wrong
  - Citations that were stale (`verify_primitive_contract` should catch these before Executor uses them — did it?)
  - Description triggers that fired incorrectly or failed to fire
  - Whether the authoring vs consumer template-set picker (SKILL.md disambiguation block) routed correctly — the showcase is CONSUMER work; the orchestrator should pull `showcase_executor_template`, not `executor_template`
  - Whether sub-agents successfully fell back to Reading the bundled static skill files
  - Whether `${CLAUDE_PLUGIN_ROOT}` path substitution worked in practice (the plugin manifest depends on it)

After Showcase Phase 1 (P1 scaffold + landing + smoke) completes, STOP and report:
  - What the plugin / skill / MCP did well
  - Friction findings (the file path)
  - Recommendation: continue to P2-5 of the showcase, OR pause for a v6 plugin revision first

If you discover the plugin needs an edit during PHASE 2, you can edit under `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/` and `/reload-plugins` to pick up the change without restarting.
```
