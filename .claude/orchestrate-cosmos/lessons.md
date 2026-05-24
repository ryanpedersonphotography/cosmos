# Lessons

- **Phase 0** (prestaged-issue, commit d5d619a): Smoke tests run before Integrator; must assert file-level state, not commit-level state. phase-0.sh CHECK_A3/A6 failed because they checked for commits that don't exist yet at smoke time.
- **Phase 1** (template-issue, commit fe3dddc): Critic template's `git diff master..` sees nothing because Executor doesn't commit — checks should inspect working tree state. Also: smoke tests must use temp-tsconfig approach for import verification (no --project+source mixing), and must clean up temp dirs.
- **Phase 2** (non-issue, commit c80c3e0): Pre-flight probe resolved `nx-mcp` (not `@nx/mcp`) before Executor ran — probe-driven package discovery prevents failed installs.
- **Phase 3** (non-issue, commit cae8cc0): First Executor-authored smoke test passed cleanly. Reading shell-system source (not just spec examples) was essential — the Executor created preset.css and adapted API calls to match real exports. Pattern established for Phases 4-6.
- **Phase 4** (phase-issue, commit 418cc08): Dockview places new panels as inactive tabs by default — only active tab renders in DOM. Multi-instance tests must position panels in separate splits. Fix in app.tsx applies to all future tools.
- **Phase 5** (non-issue, commit 6369e35): Tool lib pattern from Phase 4 transferred mechanically to React Flow integration. ReactFlowProvider per instance was critical. Clean first-pass execution.
- **Phase 6** (non-issue, commit eea0240): Third tool (markdown-preview) confirmed the pattern is mechanical. Dock layout persistence wired. Vault-sync produced .obsidian-vault/. The cosmos monorepo is at its stopping point: 1 app, 1 UI lib, 3 tool libs, all with per-instance persistence and isolation.
