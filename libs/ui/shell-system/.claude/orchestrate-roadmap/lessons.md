# Lessons — Disclosure run

Reflection captures one-line lessons here at the close of each phase. Format: `Phase <id> — <one-line lesson>`. The orchestrator does NOT read this during a run; it is for cross-run pattern detection (e.g., reviewed before authoring the next roadmap).

---

- **1.1** (non-issue, commit fbb97d5): Prop-bundler handler types should match the bound handler's arity — typing `onClick` as `(event) => void` when the bundle wires a zero-arg `toggle` is a cosmetic-but-misleading signature; future hooks (esp. ShellRegionToggle's PanelAction wiring) should narrow the prop type to what the handler actually uses.
- **1.2** (non-issue, commit e020a2d): Consumer `style` (and other style-shaped) props must win over component-managed inline styles via merge-consumer-last; when a component sets its own inline styles AND accepts a `style` prop, make the precedence explicit in the spec and tests rather than letting it emerge implicitly.
- **1.3** (non-issue, commit 0bfe39b): When a roadmap spec is ambiguous between two reasonable prop-shape or handler-composition behaviors, the Executor's choice-plus-JSDoc-documentation is the right escape hatch — don't freeze to ask the user and don't escalate to spec-amendment unless the ambiguity is load-bearing; future primitive-authoring runs should either tighten the spec up front or trust this pattern.
