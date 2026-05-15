# ADR-0001: Explicit appearance axes (Theme × Mode × Style)

- **Status:** Accepted
- **Date:** 2026-05

## Context

shell-system needs to vary visual appearance along multiple independent dimensions:
- **Theme** — palette family (default, ocean, …)
- **Mode** — light vs dark
- **Style** — geometry / density / typography (Voyager, Nautilus, Meadow, Observatory, Lantern)

A naive design collapses these into a single class (`.shell-theme-default-dark-voyager`) or infers them from a runtime JS context. Either approach trades clarity for combinatorial fragility.

## Decision

Each axis is a separate CSS class applied to ONE element (default: `<Shell>`; SSR exception: `<html>`):
- `.shell-theme-default` / `.shell-theme-ocean`
- `.shell-mode-dark` / `.shell-mode-light`
- `.shell-style-voyager` / `.shell-style-nautilus` / `.shell-style-meadow` / `.shell-style-observatory` / `.shell-style-lantern`

Theme×Mode pairs use a same-element compound selector (`.shell-theme-default.shell-mode-dark`) — tokens live at the compound scope, not split across ancestors. There is no implicit baseline; an unclassed Shell has foundation tokens only and renders without color or component style. A Shell needs all three classes to render fully.

## Consequences

**Positive:**
- Switching any axis at runtime is a CSS class flip; no JS theme system needed
- Tokens at one scope mean descendants see consistent values regardless of where they mount in the tree
- The cross-product is implicit (2 themes × 2 modes × 5 styles = 20 combinations) without 20 generated files
- `var()` substitution at computed-value time (per W3C CSS Custom Properties Level 1) makes per-theme color aliases inheritable correctly when re-emitted at every theme×mode scope — `tests/cascade-invariant.test.ts` enforces this
- The architecture-invariants test enforces that style files declare style-axis tokens only and theme files declare color/palette only — crossing the line is a test failure

**Negative:**
- Three classes is a discoverability cost — consumers need to know all three are required
- The compound theme×mode selector is unusual; a one-time learning bump for new contributors
- Style files must source `voyager.json` (the explicit baseline) to emit a self-contained surface — slightly non-obvious in `scripts/build-tokens.mjs`

## Alternatives considered

- **Implicit baseline** (`<Shell>` defaults to default-dark-voyager). Rejected: makes "no theme yet" look like "default theme" — debugging becomes guesswork. Explicit absence is louder than implicit defaults.
- **Single combined class** (`.shell-theme-default-dark-voyager`). Rejected: 20 generated files for the 2×2×5 cross-product, no graceful per-axis switching at runtime, descendant components can't compose with parent partial overrides.
- **Runtime CSS-in-JS theming** (Emotion / styled-components style). Rejected: adds a runtime dep, breaks tree-shaking, fights SSR, and the cascade is exactly what CSS variables already give us for free.
- **Implicit per-axis baselines** (e.g. `:root` declares default theme, then `.shell-theme-ocean` overrides). Rejected: encourages "forgot to add a class" bugs that look like "theme is broken." Explicit-everywhere is louder than fall-through.

## References

- `src/tokens/themes/*.css` — generated, one file per theme×mode pair
- `src/tokens/styles/*.css` — generated, one file per style
- `scripts/build-tokens.mjs` — Style Dictionary build with the per-axis source compositions
- `tests/cascade-invariant.test.ts` — enforces the W3C-substitution rule
- `tests/architecture-invariants.test.ts` — enforces style/theme content purity
- `ARCHITECTURE.md` §"Cascade rule" — the underlying CSS-spec rationale
