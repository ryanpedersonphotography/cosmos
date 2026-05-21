# Skill friction — IDE-Style Behavior Primitives run

Beta-mode capture for `orchestrate-roadmap` skill (v3.3). Append observations whenever the skill or its templates produce friction that should inform a future amendment. The post-run beta loop reads this file to propose `skill-amendments.md` for v3.3 → v3.4.

## Source-doc drift caught at Phase 0

All references in the parent candidate scope (docs/roadmap-interaction-primitives.md lines 697–754) were verified against the repo on this branch by `grep` / `Read` / `ls`. No drift was caught. Verification details:

- **ADR-0002 type-erased tool registry** — `/Users/ryanpederson/Cosmos/shell-system/docs/ADR/0002-type-erased-tool-registry.md` exists (verified by `ls`).
- **`ToolCatalog` / `ToolRegistry` / `ToolDescriptor` pattern** — exported from `src/tool-catalog/`; `create-tool-registry.ts` exists; `types.ts` carries 2 justified `eslint-disable @typescript-eslint/no-explicit-any` directives.
- **`PanelAction` icon-only button** — `src/panel/panel-action.tsx:5-13` exports `PanelActionProps extends React.ButtonHTMLAttributes<HTMLButtonElement>` with `aria-label: string` required.
- **`useShell()` ambient** — `src/shell/shell.tsx:62`.
- **Motion tokens** — `--shell-dur-fast` / `--shell-dur-med` / `--shell-ease` at `src/tokens/foundation.css:35-37`; hand-authored source at `tokens/foundation.json` with `dur-fast` / `dur-med` / `ease` keys.
- **No Radix / Headless UI / Ariakit / react-aria** — `grep -E '"@radix-ui|"@headlessui|"ariakit|"react-aria"' package.json` → zero hits. AGENTS.md:20 forbids new UI-lib deps.
- **`examples/starter-workspace`** — exists.
- **`tests/e2e-app/`** — exists with routes registered in `tests/e2e-app/src/routes/` (including the disclosure-hook, reveal-mount-policy, region-toggle routes from the prior run).
- **No existing keydown listener** — `grep -rn 'addEventListener.*keydown'` in `src/` → zero hits. 1.2's `useKeybinding` introduces the first global keydown listener (intentional — recorded so the Critic doesn't flag it as a regression).
- **Existing eslint-disable counts** — `src/tool-catalog/types.ts` = 2; `src/dock-surface/dock-surface.tsx` = 3. Recorded as the CHECK_ADR_BASELINE in `config.json` (with `allow_increase: true` to admit Phase 1.1's new boundary).
- **`biome.json` worktree-ignore pre-flight (Step 0a)** — verified by `grep -q '"!\.claude/worktrees/' /Users/ryanpederson/Cosmos/shell-system/biome.json` → exit 0 (OK). The R2 amendment landed in the prior session is intact; no drift to log.

## Template-friction observations (this scaffold run)

- **A14(c) idempotency confirmed for `gemini-consult.sh`** — the script exists at `.claude/orchestrate-roadmap/gemini-consult.sh` from the prior run AND retains executable bits (`-rwxr-xr-x`); Step 8 correctly skipped the copy. Idempotent behavior matches the intent of v3.2 amendment A14(c). No friction.
- **A14(c) idempotency confirmed for `gemini-consults/` directory** — the directory already exists from the prior run; `mkdir -p` is a no-op. No friction.
- **A14(b) reflection-field pre-init applied** — each of the 6 phases in `state.json` was initialized with `reflection: null` so Reflection has a stable key to update without `phases[].reflection is undefined` errors.
- **A14 composite candidate scope handled correctly** — IDE-Style Behavior Primitives is a 6-sub-primitive candidate (command registry / keybinding / active-view / toast / dialog / tooltip). The kickoff plan pre-committed phase numbering 1.1–1.6 so no orchestrator-side decomposition was needed; phase-0-scaffolder v2 mapped them 1:1.
- **A14(d) "skip if N/A" rule prefixes applied** — pre-publish authoring rules from references/roadmap-conventions.md were filtered by applicability:
  - Files-to-edit verification: APPLIED (always).
  - Implied build-system edits: APPLIED for Phases 1.4 / 1.5 / 1.6 (each ships a new primitive with co-located CSS → `tsup.config.ts` is listed in Files-to-edit for each).
  - Decorative-by-default a11y: SKIPPED (no new SVG primitives — icons are CONSUMED from `src/icons/`, not authored).
  - Build-script invocation: APPLIED (always — non-negotiables list `pnpm run tokens` explicitly).
  - ASCII glyph enumeration: SKIPPED (no glyph migrations in this candidate).
  - Deletion-phase artifacts (A15): SKIPPED — this candidate is purely additive, no deletions.
- **A14(e) human-readable summary applied** — Step 10 output includes a 3–5 bullet summary preceding the machine-parseable final line, per A14(e).
- **A14(f) Step 0a biome.json worktree-ignore check applied** — verified intact, no drift to log. The rule was useful: it caught no issue this time, but its presence in the template means future runs in this repo are protected.
- **A17 (style-prop precedence) applied to 1.4 / 1.5 / 1.6** — each visual-primitive phase has an explicit precedence clause in Design constraints citing v3.3-A17 verbatim, AND an explicit "Verification MUST include a unit test passing a colliding `style` prop and asserting consumer wins" requirement.
- **A18 (JSDoc spec-ambiguity escape hatch) applied to 5 forks** — four parent-doc ambiguities (useActiveView focus model, Toast assertion-level, Dialog inert strategy, Tooltip dismissal semantics) plus a fifth (1.1 register-cleanup vs imperative-pair) are LEFT UNRESOLVED at the spec level. Each Design-constraints section names the choices to consider and instructs the executor to document the choice + trade-off in JSDoc per A18. The Critic v3 (also amended with A18) treats self-documented ambiguity resolutions as SOFT-OBSERVATIONS not CONCERNS.

## Other observations

### 2026-05-17 Phase 1.1 — verifier role first-exercise overlap

The NEW verifier role (per doubled-dispatch directive) ran cleanly and emitted VERIFIED on Phase 1.1, but flagged a real role-overlap concern for the v3.4 amendment discussion:

- **V1 (Shape-block fidelity)** overlaps with Critic-A CHECK_1 (file list / spec adherence) and Critic-B Angle 4 (Shape-block fidelity, identical wording).
- **V2 (Verification-block coverage)** overlaps with Critic-A CHECK_5 (project-invariant baselines is adjacent) and Critic-B Angle 3 (harness wiring).
- **V3 (Files-NOT-to-touch denylist intact)** overlaps with Critic-A CHECK_1 (file allowlist already includes denylist negation).

**Verifier's distinguishing value-add** (per its self-assessment): post-integration + fresh-context. This catches (a) merge-introduced drift on non-trivial integrations, (b) critic context-leak from the executor's framing. NEITHER applied on Phase 1.1 — fast-forward merge, both critics clean from independent angles.

**Recommendation for v3.4:** Make verifier CONDITIONAL — skip on clean fast-forward merges with both critics PASS; run only when:
- integrator did a non-trivial rebase, OR
- a critic emitted CRITIC-FAIL that was then resolved (suspect context-leak), OR
- the user explicitly requests it for high-risk phases.

Watch how the verifier behaves on phases 1.2–1.6 before committing to this rule. If it adds zero net findings across all 6 phases of this run, the v3.4 amendment becomes high-conviction. If it catches even one real merge-drift the critics missed, it earns unconditional keep.

### 2026-05-17 Phase 1.2 — verifier 2nd-exercise overlap confirms v3.4

Phase 1.2 verifier ran on clean FF (commit 6d13cba) with both critics PASS. Verifier emitted VERIFIED with 2 SOFT-OBSERVATIONS, neither load-bearing:
1. Spec wrote `{ key: 'Escape' }` (uppercase); parser normalizes to lowercase — covered by case-insensitive design constraint; A18-style executor decision documented in JSDoc.
2. Spec said "dev warn fires" for unknown command; actual implementation warns on the `run()` throw catch path — equivalent end-state per Phase 1.1's actual throw behavior; composing with the prior phase's contract.

**Verifier self-assessment: 2/2 confidence on the v3.4 amendment.** "Verifier should be skipped for clean FF-merges where both critics PASS." Soft observations were sub-critical JSDoc/spec-text drift only — exactly the failure mode the critics' standard checks already cover.

### 2026-05-17 Phase 1.3 — in-flight v3.4 invocation

Phase 1.3 verifier was **SKIPPED** by the orchestrator as an in-flight invocation of the v3.4 amendment recommendation (2/2 confidence from 1.1+1.2 entries above). Conditions met: clean FF-merge (commit 8989440); both critics PASS (Critic-A 9/9; Critic-B 4/4 + 1 SOFT-OBSERVATION); no rebase; no critic-fail-then-resolved cycle.

This is a documented run-level adjustment, not a skill amendment. Post-run beta loop should make this the v3.4 rule explicit in the orchestrate-roadmap skill (templates/verifier.md if introduced, OR an addendum to SKILL.md sub-step 1.6 making verifier conditional).

Capture for amendment: when ALL of (clean-ff, criticA-pass, criticB-pass, no-rebase, no-troubleshooter-cycle) hold, skip verifier. Otherwise run it.

### 2026-05-17 Phase 1.1 — soft observation from verifier

Idempotency test for `register(sameId, sameDescriptorReference)` is missing — the existing closure-bound cleanup test covers "later-overwrites-win" semantics but not strict same-reference idempotency. Not a contract break; capture as 1.2-or-later opportunity-of-coverage if the executor authoring CommandContributor tests for downstream phases wants to round out the suite.

**Resolved post-run (2026-05-17):** `command-registry-context.tsx` `register` now short-circuits when the incoming descriptor is the same reference already in the table — no warn, no notify, snapshot identity preserved. Returned cleanup still detaches the descriptor on either call. Test at `tests/use-command-registry.test.tsx` asserts (a) no duplicate-id warn, (b) snapshot identity unchanged, (c) cleanup behaves correctly after sibling idempotent registration.
