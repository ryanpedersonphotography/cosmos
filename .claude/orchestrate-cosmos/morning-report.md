# Cosmos overnight build — morning report

**Timestamp:** 2026-05-20
**Master HEAD:** eea0240
**Commits:** 7 (d5d619a → fe3dddc → c80c3e0 → cae8cc0 → 418cc08 → 6369e35 → eea0240)

---

## Shipped

| Phase | Commit  | Title                              | Troubleshooter cycles | Notes                                                         |
| ----- | ------- | ---------------------------------- | --------------------- | ------------------------------------------------------------- |
| 0     | d5d619a | Foundation decisions + AGENTS.md   | 1                     | prestaged smoke-test bug (commit-existence check)             |
| 1     | fe3dddc | NX workspace + shell-system port   | 3                     | 2 prestaged smoke-test bugs + 1 critic false-positive cleanup |
| 2     | c80c3e0 | NX MCP install + AGENTS.md refresh | 0                     | **Pending manual verification** (see below)                   |
| 3     | cae8cc0 | App skeleton + tool registry       | 0                     | Clean pass                                                    |
| 4     | 418cc08 | Notes scratchpad tool              | 1                     | Dockview tab-grouping fix for multi-instance                  |
| 5     | 6369e35 | React Flow node map tool           | 0                     | Clean pass                                                    |
| 6     | eea0240 | Tool ecosystem polish              | 0                     | Clean pass — stopping point reached                           |

---

## Pending manual verification — Phase 2

**What:** The NX MCP server (`nx-mcp` v0.25.0) was installed and registered in `~/.claude/settings.json`, but cannot be verified until Claude Code restarts.

**Morning step:**

1. Fully quit and reopen Claude Code (not just `/reload-plugins`)
2. Run `/mcp` — verify `nx-mcp` appears as connected
3. Test: ask "what projects are in this workspace" — expect it to list shell-system + world-builder-edition + 3 tool libs
4. If it works: Phase 2 is done
5. If it doesn't: check `~/.claude/settings.json` for the `mcpServers.nx-mcp` entry, verify the path points at `/Users/ryanpederson/Cosmos/cosmos`

---

## Needs attention

None. All 7 phases shipped.

---

## Blocked

None.

---

## What the workspace looks like now

```
cosmos/
├── apps/
│   └── world-builder-edition/     ← type:app, scope:world-builder
├── libs/
│   ├── ui/
│   │   └── shell-system/          ← type:ui, scope:shared (vendored from shell-system repo)
│   └── tool/
│       ├── notes-scratchpad/      ← type:tool, scope:notes-scratchpad
│       ├── node-map/              ← type:tool, scope:node-map
│       └── markdown-preview/      ← type:tool, scope:markdown-preview
├── .obsidian-vault/               ← vault-sync output
├── AGENTS.md                      ← operating contract
└── .claude/orchestrate-cosmos/    ← harness state + artifacts
```

**To run the app:**

```bash
cd /Users/ryanpederson/Cosmos/cosmos
npx nx serve world-builder-edition
# Open http://localhost:4200
```

Click "+ Open..." to add tools. Each tool persists state per panel instance across reloads. Layout persists.

---

## Friction patterns observed

| Pattern                                      | Count | Phases | Action                                                                                                                                     |
| -------------------------------------------- | ----- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Critic checks committed state pre-Integrator | 1     | 1      | Noted as template-issue. Critic template should inspect working-tree state, not `git diff master..`. Did not hit auto-amend threshold (3). |
| Pre-staged smoke-test bugs                   | 2     | 0, 1   | Fixed in source. phase-0.sh commit-existence check; phase-1.sh quote-style + tsc CLI patterns.                                             |
| Dockview tab-grouping hides inactive panels  | 1     | 4      | Fixed in app.tsx — all tools now position in separate splits.                                                                              |

---

## Suggestions for harness v2

1. **Critic template needs amendment:** It should inspect `git status --porcelain` and `git diff` (working tree), not `git diff master..` (committed). Every phase hits this false positive.
2. **Phase 0 Executor should commit directly:** Phase 0 is the initial commit — there's no branch, no merge, no Integrator-stage commit to do. The Executor template should special-case Phase 0 to include `git add -A && git commit`.
3. **Smoke tests should document pre-Integrator vs post-Integrator assertions clearly.** The RECIPE.md should state that smoke tests run before commit.
4. **Pre-staged smoke tests need a review pass.** Both phase-0.sh and phase-1.sh had bugs. Consider running them in dry-run mode before the overnight build.
