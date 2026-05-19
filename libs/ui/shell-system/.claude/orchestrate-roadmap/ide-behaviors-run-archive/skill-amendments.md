# Skill amendments — IDE-Style Behavior Primitives run v3.3 → v3.4 beta loop

User-driven post-run beta-loop changes for `~/.claude/skills/orchestrate-roadmap/` after the IDE-Style Behavior Primitives run completed. NOT auto-amender output (`template-history.md` is for that; it stayed header-only this run since 0 troubleshooter cycles fired).

Skill base dir: `~/.claude/skills/orchestrate-roadmap/` (not a git repo; this file is the canonical change record).

Run that surfaced these: IDE-Style Behavior Primitives, master HEAD `78db12a`, RUN-COMPLETE.md at the same commit.

---

## A19 — Conditional verifier (HEADLINE)

**File:** `SKILL.md` (sub-step 1.6 verifier guidance) AND, if a dedicated `templates/verifier.md` exists or is created, its preamble. NO `templates/critic.md` or `templates/executor.md` change.
**Status:** PROPOSED — awaiting user approval.
**Source signal:** Phase 1.1 verifier role first-exercise (`skill-friction.md` 2026-05-17 Phase 1.1); Phase 1.2 verifier 2nd-exercise (skill-friction.md 2026-05-17 Phase 1.2); Phase 1.3 in-flight invocation (skill-friction.md 2026-05-17 Phase 1.3); Phases 1.4 / 1.5 / 1.6 followed the in-flight rule. Final tally over 6 phases: 2 fired (1.1, 1.2) + 4 skipped (1.3 / 1.4 / 1.5 / 1.6) — **zero regressions caught by post-hoc audit on any skipped phase**. Confidence on the amendment: 6/6.

**Amendment summary:** Promote the in-flight v3.4 rule (skip verifier when clean ff-merge + both critics PASS + no rebase + no troubleshooter cycle) from runtime decision into the canonical skill guidance.

**Proposed text** (verbatim — drop into SKILL.md sub-step 1.6, replacing whatever invocation guidance currently appears for verifier):

> **Verifier (conditional — v3.4).** Run the Verifier sub-agent AFTER Integrator merges and BEFORE Reflection, but only when at least one of these holds:
>
> - Integrator performed a non-trivial rebase (rebase-fallback path fired, not the straight ff-merge path), OR
> - At least one critic emitted CRITIC-FAIL that was resolved later in the same phase (suspect critic context-leak from the executor's framing), OR
> - The orchestrator's pre-dispatch heuristic flagged the integration as high-risk (e.g., diff > 50% of files-cap; multiple auto-regen paths touched; cross-module change), OR
> - The user explicitly requested verification for this phase at dispatch time.
>
> Skip the Verifier when ALL of these hold: clean ff-merge (no rebase), Critic-A PASS, Critic-B PASS (if doubled-critic dispatch is in use), zero troubleshooter cycles. The doubled-critic angle-split already covers the failure modes the Verifier was designed to catch (Shape-block fidelity, harness wiring, files-NOT-to-touch denylist). The Verifier's distinguishing value-add — post-integration + fresh-context — applies only on non-trivial integrations or critic re-checks.
>
> **Empirical basis:** This rule was derived from a 6-phase IDE-Style Behavior Primitives run (2026-05-17) where the Verifier was fired on 2/6 phases and skipped on 4/6; zero regressions surfaced on any skipped phase under post-hoc drift audit.

**Failure mode prevented (under the OLD always-run rule):** Verifier runs adds ~3-5 minutes per phase × 4 phases skipped = ~15-20 minutes of wall-clock waste per 6-phase run when the angle-split critics already provide overlapping coverage. Cumulative cost over many runs is meaningful; in-flight v3.4 paid back immediately.

**Failure mode introduced (under the NEW conditional rule, if the heuristic misjudges):** A real merge-introduced drift escapes both critics AND the orchestrator's high-risk heuristic AND the user doesn't request verification → ships unverified. Mitigation: the drift-auditor's CHECK_C / CHECK_J / CHECK_K / CHECK_L all run on the final merged state and would catch any such regression at end-of-run rather than per-phase. The cost is detection-latency (caught at end-of-run rather than per-phase), not detection-miss.

**Verification path for next run:** Apply the rule on a fresh 4+ phase candidate. Track per-phase the orchestrator's dispatch decision (fired/skipped) AND the post-merge audit outcome. If any skipped phase produces a drift the per-phase verifier would have caught, escalate to v3.5 (e.g., add a 5th skip-blocker condition based on the missed pattern, or revert to unconditional).

---

## A20 — A17 dual-purpose test pattern (proposed, optional)

**File:** `references/roadmap-conventions.md` — append a paragraph to the A17 subsection.
**Status:** PROPOSED — awaiting user approval.
**Source signal:** Phase 1.4 Reflection lesson (`lessons.md` 1.4 entry) + Phase 1.5 + Phase 1.6 each successfully landed the pattern. Captured in `friction-notes.md` as cross-phase carry-forward; the question is whether to promote from friction-notes to the canonical convention so it doesn't depend on friction-notes propagation.

**Amendment summary:** Augment A17 to call out the dual-purpose test pattern: a single colliding-inline-style assertion that proves A17 compliance AND the prop-forwarding contract simultaneously.

**Proposed addition** (verbatim — append to A17 subsection of references/roadmap-conventions.md):

> **Test-shape guidance (v3.4 — A20):** The required colliding-style unit test SHOULD use a deliberately unambiguous value the component would never emit on its own — e.g., `style={{ transform: 'translateX(99px)' }}` on a primitive whose own transform is `translate(-50%, -50%)`; `style={{ top: '10px' }}` on a primitive whose own top is dynamic-computed from anchor-rect math. Assert the rendered DOM's style attribute `toContain('<unambiguous value>')`. This single assertion proves BOTH (a) A17 consumer-key precedence AND (b) the public `style` prop pass-through contract — cheaper than two separate tests, and the colliding choice makes the proof unambiguous on review. Pair with the A17 verbatim phrase landed in the prop's JSDoc so the contract reads from both sides — code + test — and a refactor that breaks one will fail the other.

**Trade-off:** Adds ~80 words to references/roadmap-conventions.md A17 subsection. Benefit: the dual-purpose pattern stops being friction-notes-dependent (i.e., correct only when friction-notes propagation works), and the next Phase 0 scaffolder will surface it in any visual-primitive spec's Verification block.

**Verification path:** Author next visual-primitive roadmap (e.g., context-menu, popover, or similar). Confirm Phase 0 scaffolder's Verification block enumerates the dual-purpose test pattern with a concrete colliding-value suggestion.

---

## A21 — Biome.json scope-override anticipation (proposed, optional)

**File:** `references/roadmap-conventions.md` — append a paragraph to the "Pre-publish authoring rules" section OR a new "Tool-file touches" subsection.
**Status:** PROPOSED — awaiting user approval.
**Source signal:** Phase 1.5 Critic-A soft note (`friction-notes.md` 1.5 entry) + Phase 1.6 anticipated and avoided. Two-instance signal; v3.4 amendment is borderline (probably belongs in friction-notes only until 3rd instance).

**Amendment summary:** Add a Phase 0 scaffolder note: when a primitive's outlet will render a non-semantic interactive surface (clickable `<div>` backdrop, role=tooltip on plain div, role=dialog without dialog element, etc.), the spec's Files-to-edit list SHOULD include `biome.json` up front and the Design constraints SHOULD note that a scoped override block is acceptable + the alternative (source-level `// biome-ignore`) is NOT.

**Proposed addition** (verbatim — append to references/roadmap-conventions.md as a new subsection):

> ### Biome scope-override allowance (v3.4 — A21)
>
> When a primitive's outlet intentionally renders a non-semantic interactive surface — examples: Dialog backdrop (clickable `<div>` with no native role); Tooltip positioner / trigger wrappers; Popover content with click-to-dismiss but no native role — Biome's a11y rules WILL flag it (`useSemanticElements`, `useFocusableInteractive`, `noStaticElementInteractions`, `useKeyWithClickEvents`, `useAriaPropsForRole`, `useAriaPropsSupportedByRole`).
>
> **Allowed fix:** a SCOPED `overrides` block in `biome.json` keyed on `includes: ["src/<primitive>/**"]` that disables exactly the offending rules for that directory only. Additive (no other directory loses coverage). When you author a roadmap section for such a primitive, add `biome.json` to Files-to-edit and call out the override allowance in Design constraints — Critic-A will then accept it without a soft note.
>
> **NOT allowed:** source-level `// biome-ignore` directives (counted by `disable_patterns`); global rule disables (reduce coverage elsewhere); blanket `src/**` overrides.
>
> **Commit-message hygiene:** when an override is added, mention it in the commit body so reviewers see the scope-narrow + rule-list. 1.5 (commit `0fc825e`) added a `src/dialog/**`-scoped override for six a11y rules without calling it out in the commit body, which is what surfaced it as a Critic-A soft note.

**Trade-off:** Adds ~150 words to references. Benefit: future overlay-y primitive specs include `biome.json` up front, avoiding the per-phase soft note. Risk if NOT amended: the friction-notes carry-forward mechanism continues to handle it (1.6 already anticipated successfully via 1.5's friction-note); the codification is optional.

**Recommendation:** apply if the next 2 candidate roadmaps include overlay-y primitives (high-likelihood for any IDE-shell continuation); defer otherwise — friction-notes already cover the 6-phase horizon.

---

## A22 — Probe-precedent shape-evaluation guidance (proposed, optional)

**File:** `templates/probe.md` — append a paragraph to the orchestrator-side framing OR add an executor-side reminder.
**Status:** PROPOSED — awaiting user approval.
**Source signal:** Phase 1.6 Reflection (`lessons.md` 1.6 entry) — Probe #1 (React.useId) was lifted verbatim because shape matched exactly; Probe #2 (clientX/clientY positioning) was correctly treated as new ground because shape mismatched despite shared vocabulary. The Executor handled both correctly on first contact, but the decision rule isn't currently anywhere in the skill templates.

**Amendment summary:** Add a one-paragraph "Executor's probe-shape-evaluation rule" to `templates/probe.md` (in the orchestrator-side guidance section) OR to `templates/executor.md` Step 7 implementation guidance.

**Proposed text** (verbatim — for templates/executor.md Step 7, as an Implementation Note):

> **Probe-finding shape-evaluation rule (v3.4 — A22):** A Probe finding "precedent exists" is evidence, not an obligation. Before lifting a precedent, evaluate whether its SHAPE matches the new requirement: (a) lift verbatim when the contract is identical (zero translation cost); (b) adapt with explicit deviation-note when 80%+ matches; (c) treat as new ground when <80% matches OR when the precedent only shares vocabulary (same problem domain, different contract — e.g., "positioning" might mean clientX/clientY OR anchor-rect math, two different problems). Cite the probe in the @decision block either way — "probe #N found X, deemed shape-mismatch because Y, therefore new utility" is just as auditable as a verbatim lift. Guard against the implicit bias: a positive probe result can create pressure to reuse, and forcing a partial-shape precedent into a different problem leaks complexity.

**Trade-off:** Adds ~100 words to executor.md Step 7. Benefit: future Executors aren't dependent on friction-notes propagation to know the decision rule. Risk if NOT amended: friction-notes carry-forward continues to handle it (1.6 captured it as cross-phase carry); codification is optional unless the next run has many probes.

**Recommendation:** apply if next 2 candidate runs use probes heavily (3+ per phase); defer otherwise — current friction-notes coverage is adequate.

---

## Summary table

| ID | File | Status | Confidence | Recommendation |
|---|---|---|---|---|
| **A19** | `SKILL.md` (verifier sub-step) | PROPOSED | **6/6 (headline)** | **APPLY** — empirical signal is unambiguous |
| A20 | `references/roadmap-conventions.md` (A17 augment) | PROPOSED | 3/3 | APPLY — friction-notes already prove the pattern works |
| A21 | `references/roadmap-conventions.md` (new biome subsection) | PROPOSED | 2/3 (1.5 fired, 1.6 anticipated, 1.4 not applicable) | Apply IF next run has overlay-y primitives; defer otherwise |
| A22 | `templates/executor.md` Step 7 (or `templates/probe.md`) | PROPOSED | 2/2 | Apply IF next run uses probes heavily; defer otherwise |

---

## Application sequence (when user approves)

1. Edit `~/.claude/skills/orchestrate-roadmap/SKILL.md` per A19.
2. (If approved) Edit `~/.claude/skills/orchestrate-roadmap/references/roadmap-conventions.md` per A20 + A21.
3. (If approved) Edit `~/.claude/skills/orchestrate-roadmap/templates/executor.md` per A22 — bump version marker to `v4 — v3.4 amendments: A22 (probe-precedent shape-evaluation)`.
4. (If A22 fires on probe.md instead of executor.md) bump probe.md version marker to `v2 — v3.4 amendments: A22`.
5. Update `state.json.template_versions` to reflect any version-marker changes.

After application, archive `RUN-COMPLETE.md` + this `skill-amendments.md` + `drift-audit.md` + `skill-friction.md` into `.claude/orchestrate-roadmap/ide-behaviors-run-archive/` (per A14(c) prior-run preservation pattern).
