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
