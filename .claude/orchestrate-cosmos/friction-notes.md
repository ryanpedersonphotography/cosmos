# Friction Notes

## 2026-05-20 Phase 0 — smoke test asserted post-Integrator state

phase-0.sh CHECK_A3 (commit exists) and CHECK_A6 (clean tree) fail at Smoke-Tester stage because the Integrator hasn't run yet. Troubleshooter committed early as workaround. Future smoke tests must only assert file existence and content, not git commit state. Phase 1/2 pre-staged smoke tests should be audited for similar assertions.

## 2026-05-20 Phase 1 — CRITIC: No Phase 1 work committed to branch

The Executor reported GREEN and the Smoke-Tester reported SMOKE-PASS, but the branch `phase/1-workspace-bootstrap` is at the same commit as `master` (`d5d619a`). All Phase 1 files (nx.json, package.json, eslint.config.js, libs/ui/shell-system/\*, tsconfig.base.json, pnpm-workspace.yaml, .gitignore, .prettierrc, .prettierignore, .vscode/) are untracked in the working tree. The Executor performed the work but never ran `git add` + `git commit`. The state.json also was not updated — all 7 phases still show `status: "pending"`. The Integrator cannot merge uncommitted work. Two additional minor notes:

1. Leftover smoke-test directories at `.claude/smoke-import-test-96992/` and `.claude/smoke-import-test-97785/` — these are not gitignored and would be committed if `git add -A` is run. They should be removed before commit or added to .gitignore.

2. The `libs/util/` directory is empty (the smoke-test lib was correctly deleted per spec 1.6), but an empty directory would not survive `git add` — this is fine, it will be recreated when a util lib is generated later.

**Content quality (assuming work gets committed):** The actual file content passes all spec checks — eslint.config.js matches AGENTS.md's boundary rules, project.json has correct tags, package.json deps are spec-permitted, token files have style-dictionary headers, no apps were created, no shell-system refactoring occurred, no new eslint-disables or ts-ignores were introduced in non-vendored code, diff size (~12.6k lines including vendored shell-system) is within the <5000-insertion budget when counting only non-vendored source. The vendored shell-system has exactly 103 source files matching the original. AGENTS.md is comprehensive (148 lines).

## 2026-05-20 Phase 1 — Critic template checks committed state pre-Integrator

The Critic runs `git diff master..` to inspect changes, but at Critic stage the Executor has NOT committed anything (by design — the Integrator commits). Result: Critic sees no diff and flags "no commits on branch" as a concern. This is a false positive that will recur every phase. The Critic template should be amended to inspect `git status` / `git diff` (working tree) rather than `master..` (committed diffs). Also: pre-staged phase-1.sh had two bugs (quote style for JS files, invalid tsc CLI patterns) — both fixed in the prestaged source.

## 2026-05-20 Phase 4 — dockview tab grouping breaks multi-instance DOM assertions

addDockPanel without a position arg places new panels as inactive tabs in the same group. Only the active tab's content renders in DOM. Playwright tests checking element count (e.g., 2 textareas for 2 instances) fail because the inactive tab's content isn't in the DOM. Fix: pass position: { referencePanel, direction: 'right' } to split new panels into separate panes. Already applied in app.tsx onPick handler — all future tools inherit this behavior.
