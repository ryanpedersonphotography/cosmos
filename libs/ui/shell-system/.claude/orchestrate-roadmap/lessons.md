# Lessons — Disclosure run

Reflection captures one-line lessons here at the close of each phase. Format: `Phase <id> — <one-line lesson>`. The orchestrator does NOT read this during a run; it is for cross-run pattern detection (e.g., reviewed before authoring the next roadmap).

---

- **1.1** (non-issue, commit fbb97d5): Prop-bundler handler types should match the bound handler's arity — typing `onClick` as `(event) => void` when the bundle wires a zero-arg `toggle` is a cosmetic-but-misleading signature; future hooks (esp. ShellRegionToggle's PanelAction wiring) should narrow the prop type to what the handler actually uses.
