# Token Cleanup — Final Status

## Completed (31 → 10 baseline references)

### Renamed to existing tokens (21 references fixed)

| Old token | Replaced with | Files |
|-----------|---------------|-------|
| `--shell-text-1-color` | `--shell-fg-color` | markdown-preview (x2), notes-scratchpad |
| `--shell-space-sm` | `--shell-space-4` | markdown-preview (x2), notes-scratchpad |
| `--shell-status-danger` | `--shell-status-err-color` | dock-surface.stories |
| `--shell-accent-fg` | `--shell-accent-color` | preset-verification.stories |
| `--shell-accent-muted` | `--shell-accent-soft` | surface-matrix.stories |
| `--shell-border-muted` | `--shell-border-color` | disclosure.stories (x4), surface-matrix, theme-matrix, preset-verification |
| `--shell-border-subtle` | `--shell-border-color` | showcase App.css, mount-policy-demo |
| `--shell-bg-elevated` | `--shell-bg-2-color` | showcase App.css, mount-policy-demo |
| `--shell-bg-hover` | `--shell-bg-2-color` | showcase App.css |

## Remaining baseline (10 references, intentionally consumer-scoped)

| Token | Why it's baselined | References |
|-------|--------------------|------------|
| `--shell-icon-size` | Intentionally undefined consumer-scoping variable (see icons.css JSDoc). Falls back to `var(--shell-space-16)`. Consumers set per-instance. | icons.css (x2), icons.tsx, 1 e2e test, 3 unit tests |
| `--shell-destructive-color` | Consumer-scoped semantic color with CSS fallback `hsl(0 72% 51%)`. Candidate for promotion to `color-aliases.json` when a theme HSL channel (`--shell-destructive`) is added to theme JSON. | command-console.css, drop-slot.css (x2) |

## Future action

- `--shell-destructive-color`: Add `"destructive"` HSL channel to `tokens/themes/*.json`, then add `"destructive-color": { "value": "hsl(var(--shell-destructive))" }` to `color-aliases.json`. Remove from baseline.
- `--shell-icon-size`: Keep as consumer-scoped. If the pattern proves fragile, promote to `components.json` with a default value.
