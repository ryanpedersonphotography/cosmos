# Friction notes — Disclosure run

Sub-agents (Executor especially, as Step 0) read this file at the start of every phase and apply any captured guidance. Append new friction here when a phase uncovers repo-specific gotchas that the next phase should NOT re-learn from scratch.

## Format

```
### <YYYY-MM-DD> — Phase <id> — <one-line summary>

**What happened:** <2-3 sentences>

**Apply to next phase:** <one or two concrete guardrails>
```

Keep entries terse. The point is propagation, not narrative.

---

### 2026-05-17 — Phase 1.1 — Prop-bundler handler types should match the bound handler's arity

**What happened:** `useDisclosure` returned `UseDisclosureTriggerProps` with `onClick: (event: React.MouseEvent<HTMLElement>) => void` but bound the zero-arg `toggle` function. TS widens fine, but the typed signature implies the handler consumes the event when it does not. Critic flagged as cosmetic (not a gate).

**Apply to next phase:** When a headless hook bundles a DOM handler that wraps a zero-arg internal action, type the prop as `() => void` (or a narrowed signature that matches what the handler actually uses). Phase 1.3 (`ShellRegionToggle` → PanelAction prop wiring) and any future prop-bundler should mirror the implementation's arity in the public type to keep consumer call-site IntelliSense honest.

### 2026-05-17 — Phase 1.2 — Consumer `style` prop must win over component-managed inline styles

**What happened:** `Reveal` manages its own transition-related inline styles (transform, opacity, transition keys) but also accepts a `style` prop from consumers. Implementation merges so consumer keys win on collision; covered by unit tests at lines 304-325 of the Reveal spec. The spec's "Shape" section didn't call this out explicitly — it emerged as a HEADLESS-LEANING design decision and Critic flagged it as a SOFT-OBSERVATION worth surfacing.

**Apply to next phase:** When a shell-system component forwards a `style` prop (or any style-mergeable surface) AND also manages its own inline styles, merge consumer-last so caller intent wins. Phase 1.3 (`ShellRegionToggle` → PanelAction): if the wrapper accepts `style`/`className`/other style-shaped props and PanelAction also sets inline styles, document and test the precedence explicitly — don't leave it implicit in the spec.

### 2026-05-17 — Phase 1.3 — Spec-ambiguity resolution belongs in JSDoc, not in a freeze or escalation

**What happened:** `ShellRegionToggle` spec line 225 said `onClick` calls `useShell().toggle(region)` — ambiguous between "consumer `onClick` REPLACES the toggle" vs "consumer `onClick` SUPPLEMENTS it." Separately, the prop type `Omit`s `aria-label`/`aria-pressed`/`onClick`/`children` from the base button attrs, which contradicts the JSDoc claim of forwarding "every other ButtonHTMLAttributes prop." Executor chose supplement-after-toggle + omit-the-a11y-keys, documented both in JSDoc, and shipped. Critic flagged both as SOFT-OBSERVATIONS (not concerns) — well-justified, matches consumer-pass-through convention, and the omits are reasonable for a primitive whose job is to express that exact a11y semantic.

**Apply to next phase:** When a roadmap spec is genuinely ambiguous between two reasonable prop-shape or handler-composition behaviors, the Executor should pick the consumer-convention-matching option AND document the choice in JSDoc (with the trade-off). Do NOT freeze to ask the user. Do NOT escalate to spec-amendment via Path B unless the ambiguity is load-bearing (a11y violation, contract break, public API mismatch). Critic should treat self-documented ambiguity-resolutions as SOFT-OBSERVATIONS, not concerns. Future primitive-authoring phases (IDE-Style Behaviors, MCP Server tool surfaces) will hit identical ambiguities — preempt them by either (a) tightening the roadmap spec's prop-shape language before drafting, or (b) trusting the Executor + JSDoc escape hatch.
