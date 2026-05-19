# shell-system · showcase

A polished consumer-quality demo that exercises every primitive in
`shell-system` cohesively, with production-shape seams (typed tool
params, composed registry, versioned-friendly persistence).

The view IS the demo — one screen, IDE-shaped, with every primitive
wired the way a real consumer would wire them. Tools render minimal
placeholder content; the structure is the skeleton you'd plug real
data into.

## Sibling workspaces

| Workspace                        | Role                                              | Port  |
| -------------------------------- | ------------------------------------------------- | ----- |
| `examples/starter-workspace`     | Canonical minimal-consumer reference (~250 LOC)   | 5186  |
| `examples/showcase` (this one)   | All primitives composed in one polished view      | 5187  |
| `tests/e2e-app`                  | Playwright test harness — route-per-scenario      | 5174  |

The showcase has no `data-testid` attributes; the harness owns
testid-driven flows. The showcase uses role + name queries in its own
Playwright smoke (`e2e/showcase.spec.ts`).

## Run

```sh
pnpm --filter showcase dev      # http://localhost:5187
pnpm --filter showcase typecheck
pnpm --filter showcase build
pnpm --filter showcase e2e
```

The `pre*` scripts call `scripts/ensure-shell-built.mjs` so the workspace
package (`shell-system: workspace:*`) is always built before dev / build /
typecheck / e2e.

## What's on screen

- `<Shell>` with all six regions populated (top toolbar, left rail,
  center dock, right inspector, bottom output, footer)
- `<DockSurface>` seeded with a `Welcome` panel; toolbar `+ Open Notes`
  adds new `Notes` panels at runtime via `addDockPanel`
- `<AddToolMenu>` toolbar control picks from the composed registry
- An **appearance switcher** in the toolbar cycles theme × mode × style;
  the visible cascade IS the token system at work
- A **command palette** opens on `Cmd+K` (or `Ctrl+K`), driven by
  `useCommandRegistry` + `useKeybinding`; two commands gate via
  `useActiveView()` and render grayed at the bottom when their gate
  fails (hybrid presentation)
- `<Dialog>` confirm-delete flow with Cancel / Delete
- `<Toaster>` outlet; the toolbar "Notify" button pushes via `useToast`
- `<PanelAction>` + `<Tooltip>` in the right rail header
- `<Reveal>` + `useDisclosure` in the right rail — a collapsible icons
  gallery surfaces every exported icon at least once
- `<ShellRegionToggle>` in left + right panel headers
- Layout persists across reload via `useLocalStorageLayout`
  (`showcase.layout.v1` storage key)
