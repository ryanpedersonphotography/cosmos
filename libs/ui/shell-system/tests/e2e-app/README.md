# tests/e2e-app — shell-system e2e harness

**THIS IS NOT A DEMO.** This workspace is test infrastructure: a minimal
Vite + React + Playwright shell whose routes mount real `shell-system`
library primitives so Playwright drives the same surface a real consumer
would. Visual verification of library primitives lives here (and in
`examples/starter-workspace/e2e/`) — there is no Storybook / Ladle /
React Cosmos host in this repo.

## Routes

| Route                     | Hosts the migrated spec(s)                          |
|---------------------------|-----------------------------------------------------|
| `/`                       | `harness-composition.spec.ts` (six regions + ≥ 4 separators) |
| `/dock-replace`           | `dock-surface-replace.spec.ts`                      |
| `/icons`                  | `icons.spec.ts`                                     |
| `/context-menu-default`   | `panel-context-menu.spec.ts`                        |
| `/styles`                 | `styles.spec.ts`, `themes.spec.ts`                  |
| `/tool-catalog`           | `tool-catalog.spec.ts`                              |
| `/context-menu-async`     | `context-menu.spec.ts`                              |
| `/story-persistence`      | `corruption-recovery.spec.ts`, `story-switcher.spec.ts` |
| `/empty-panel`            | `empty-panel.spec.ts`                               |
| `/workspace-shapes`       | `workspace-shapes.spec.ts`                          |

## Running

```sh
pnpm --filter e2e-app e2e        # one-off Playwright run
pnpm --filter e2e-app e2e:ui     # Playwright UI mode
pnpm --filter e2e-app dev        # serve the harness for manual probing
```

Specs migrate into `e2e/` in Phase 1.2 with assertion bodies byte-identical
to the originals — only the `page.goto(...)` line changes.
