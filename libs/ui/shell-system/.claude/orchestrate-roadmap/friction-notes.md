# Friction notes — Icons run, 2026-05-16

Project-level friction notes accumulated by sub-agents during the run. Read by the Executor as Step 0 of every phase (v3 skill convention — "Friction-notes as Step 0 of Executor"). Cross-phase lessons that compound forward.

## 2026-05-16 1.1 — New primitive CSS must be wired into tsup PRIMITIVE_CSS or it is unreachable from consumers

If your phase introduces a new primitive directory with a co-located CSS file (e.g. `src/<primitive>/<primitive>.css`), you MUST add that file to `PRIMITIVE_CSS` in `tsup.config.ts` so it lands in the consumer-facing `dist/components.css` bundle. The roadmap's Files-to-edit list will probably omit this — treat `tsup.config.ts` as an implied edit for any new-primitive phase. Without it, the primitive's classnames (`.shell-<primitive>`) are unreachable from any consumer that imports `shell-system/preset.css` or `shell-system/components.css`, and unit tests pass while real apps render unstyled.

## 2026-05-16 1.1 — Decorative-by-default SVG primitives need a justified biome-ignore for noSvgWithoutTitle

Biome's `lint/a11y/noSvgWithoutTitle` is satisfied by `aria-label` / `<title>` / `aria-labelledby` but NOT by `aria-hidden="true"`. For icon/SVG primitives whose contract is "decorative by default, labelled by exception", the correct resolution is a single inline `biome-ignore` on the shared SVG-rendering component (e.g. `IconShell`) with a one-line justification — not per-icon ignores, not forcing `aria-label` (defeats the contract), not a biome.json override (hides the rule everywhere under that path). The Critic is expected to flag this disable and clear it once it sees the justification; the Executor should include the justification text inline. Future phases that ship affordance/icon-style primitives will hit the same conflict.
