# Skill amendments — Disclosure run v3.2 → v3.3 beta loop

User-approved amendments applied to `~/.claude/skills/orchestrate-roadmap/` after the disclosure-primitives run completed. These are NOT auto-amender output (`template-history.md` is for that); they are the human-driven post-run beta-loop changes.

Skill base dir: `~/.claude/skills/orchestrate-roadmap/` (not a git repo; this file is the canonical change record).

Run that surfaced these: disclosure-primitives, master HEAD `1f98837`, RUN-COMPLETE.md commit `1f98837`.

---

## A17 — Style-prop precedence convention

**File:** `references/roadmap-conventions.md`
**Status:** APPLIED 2026-05-17.
**Source signal:** Phase 1.2 (`Reveal`) friction-note — "Consumer `style` prop must win over component-managed inline styles." Critic surfaced as SOFT-OBSERVATION; Reflection captured for cross-phase value; this run lacked an explicit spec clause to gate against, so the convention emerged implicitly.

**Amendment summary:** Added a new subsection `### Style-prop precedence (v3.3 — A17)` under `## Pre-publish authoring rules (v3.1)`, between the existing "Deletion-phase artifacts (v3.2 — A15)" subsection and the "Example: a complete phase section" heading.

**Convention:** When a primitive BOTH manages its own inline styles AND accepts a consumer-facing `style` / `className` / style-mergeable prop, the spec MUST state explicitly that consumer keys win on collision (merge-consumer-last) AND the Verification section MUST require a unit test asserting that precedence. Applies to inline `style={{...}}`, composed `className`, forwarded style-shaped attributes to a spreading child (PanelAction-shaped), and consumer-overridable `var(--shell-...)` token bindings.

**Failure mode prevented:** Critic surfaces precedence as SOFT-OBSERVATION, Reflection captures friction-note, but the NEXT phase's Executor still has to re-derive the precedence from the prior phase's test rather than from the spec — one extra cycle of friction per primitive that hits the pattern.

**Verification path for next run:** Author the IDE-Style Behaviors roadmap (next candidate) with explicit precedence clauses on any primitive that accepts both `style` AND manages its own — toast, dialog, command-palette overlay all fit the pattern. Confirm Phase 0 scaffolder surfaces the convention via the existing pre-publish authoring rules list.

---

## A18 — JSDoc spec-ambiguity escape hatch

**Files:** `templates/executor.md` (v2 → v3) AND `templates/critic.md` (v2 → v3).
**Status:** APPLIED 2026-05-17.
**Source signal:** Phase 1.3 (`ShellRegionToggle`) friction-note — "Spec-ambiguity resolution belongs in JSDoc, not in a freeze or escalation." Spec line 225 was ambiguous between `onClick`-replaces vs `onClick`-supplements; separately, the prop `Omit<...>` contradicted JSDoc's "forward every other ButtonHTMLAttributes prop." Executor picked the consumer-convention-matching option in both cases + documented in JSDoc; Critic correctly treated as SOFT-OBSERVATIONS (not CONCERNS). Pattern is generalizable across future primitive-authoring phases (IDE-Style Behaviors will hit identical ambiguities — toast `onClose` replace-vs-supplement, dialog `onConfirm` shape, command-palette `onSelect` semantics).

### A18 in `templates/executor.md`

**Version marker:** `<!-- executor template v3 — v3.3 amendments: A18 (JSDoc spec-ambiguity escape hatch in Step 7). Prior v2 v3.1 amendments: A2 (pnpm run <script>), A3 (commit before GREEN). -->`

**Amendment summary:** Appended a new paragraph at the end of Step 7 ("Implement the phase"), after the `{project-non-negotiables-list}` placeholder and before Step 8.

**Paragraph (verbatim addition):**

> **Spec-ambiguity escape hatch (v3.3 — A18):** If a spec clause is genuinely ambiguous between two reasonable implementations (e.g., "consumer `onClick` calls X" is ambiguous between "consumer `onClick` REPLACES X" and "consumer `onClick` SUPPLEMENTS X"; or a prop-shape `Omit<...>` list contradicts a JSDoc claim of forwarding "every other attribute"), pick the consumer-convention-matching option AND document the choice + trade-off in JSDoc on the affected export. Do NOT freeze to ask the user. Do NOT escalate to spec-amendment via Troubleshooter Path B unless the ambiguity is load-bearing (a11y violation, contract break, public-API mismatch, security gap, observable-behavior change a downstream test relies on). The Critic (v3.3) is briefed to treat self-documented ambiguity-resolutions as SOFT-OBSERVATIONS, not CONCERNS. This avoids one cycle of friction per ambiguous spec clause and keeps the run autonomous.

### A18 in `templates/critic.md`

**Version marker:** `<!-- critic template v3 — v3.3 amendments: A18 (JSDoc spec-ambiguity treated as SOFT-OBSERVATION not CONCERN in CHECK_8). Prior v2 v3.1 amendments: A6 (git-inspection fallback when Executor didn't commit). -->`

**Amendment summary:** Appended a new paragraph at the end of CHECK_8 (SPEC-CONSISTENCY), after the "SPEC-CONTRADICTION" CONCERN guidance, before Step 3.

**Paragraph (verbatim addition):**

> **JSDoc-documented ambiguity (v3.3 — A18):** If the Executor's diff includes a JSDoc trade-off comment that resolves a genuinely ambiguous spec clause (e.g., "spec wording 'consumer `onClick` calls X' is ambiguous; this implementation SUPPLEMENTS rather than REPLACES — see JSDoc on `ShellRegionToggle.onClick`"; or "spec says forward 'every other ButtonHTMLAttributes prop' but the `Omit<...>` list excludes a11y keys — JSDoc documents why"), treat as SOFT-OBSERVATION (not CONCERN). Critic's job is to surface ambiguity-resolutions for Reflection to capture as friction-notes, NOT to gate them. Only escalate to CONCERN if the resolution creates a contract break (a11y violation, public-API mismatch, security gap, observable-behavior change a downstream test relies on). The Executor (v3.3) is briefed to use this escape hatch instead of asking the user or escalating to Path B.

**Verification path for next run:** Watch for spec ambiguity in the IDE-Style Behaviors roadmap (toast/dialog/command-palette typically have several semantic forks per primitive). Expected behavior: Executor picks + documents in JSDoc; Critic emits SOFT-OBSERVATION; no Troubleshooter cycle; Reflection captures the choice for the friction-notes record. If a real contract-break ambiguity surfaces (e.g., a11y violation), Critic should still escalate to CONCERN per the load-bearing-exception clause.

---

## Amendments NOT applied this loop

### A13 — Auto-amend rule-change for cross-phase rediscoveries (deferred 3rd time)

Deferred from v3.1 + v3.2. The auto-amend threshold currently triggers on `template-issue` classifications. A13 would broaden the trigger to include cross-phase friction-note rediscoveries (same root-cause-key appearing in 3+ phases' friction-notes even if none classified as template-issue).

**Defer rationale:** No signal again. The disclosure run produced 3 friction-notes with 3 different root-cause keys; no cross-phase rediscovery. Promote to v3.4 IF a future run produces 3+ same-key friction-notes.

### A19 — Artifact-commit batching at end-of-run (deferred to next-run feedback)

The orchestrator currently commits state.json + friction-notes.md + lessons.md updates between each phase via Sub-step 1.0, adding 3 extra commits per run. A19 would batch them at end-of-run instead.

**Defer rationale:** The trade-off is between commit-noise (current) and resume-from-mid-run granularity (current loses commits if you batch). The disclosure run's 7 artifact commits aren't actually noisy (each has a one-line subject). Defer until a future run finds the cost annoying.

---

## Skill version state after this loop

- `SKILL.md` preamble: still `<!-- skill version: v3.1 — 2026-05-16 -->` (the SKILL.md itself was not touched this loop; only references + templates).
- `references/roadmap-conventions.md`: no top-line version marker — convention amendments labeled per-subsection (`v3.1`, `v3.2 — A15`, `v3.3 — A17`).
- `templates/executor.md`: v3 (A18).
- `templates/critic.md`: v3 (A18).
- `templates/integrator.md`: v2 (unchanged this loop).
- `templates/reflection.md`: v2 (unchanged this loop).
- `templates/drift-auditor.md`: v2 (unchanged this loop).
- `templates/phase-0-scaffolder.md`: v2 (unchanged this loop).
- `templates/troubleshooter.md`: v1 (unchanged).
- `templates/probe.md`: v1 (unchanged).
- `templates/amender.md`: v1 (unchanged).

Future runs' state.json `template_versions` should snapshot these on Phase 0 scaffold (the scaffolder reads each template head's marker).

---

## Operator notes

- Skill dir is NOT a git repo; this file is the only durable record of the v3.3 changes. Preserve it across runs.
- `beta_mode` stays TRUE for the next run (IDE-Style Behaviors) so executor v3 + critic v3 get their first real exercise of the JSDoc-ambiguity escape hatch.
- If a future run regrets either amendment, revert by editing the template/reference file directly and appending a "REVERTED" line here with the reasoning.
