# starter-workspace

A minimal reference app for `shell-system`. Use it as the starting point for new projects.

```sh
pnpm install
pnpm --filter starter-workspace dev   # http://127.0.0.1:5186
```

## What it shows (the seven lessons)

1. **Where CSS imports go** — `src/main.tsx` (preset.css + DockView structural CSS).
2. **Theme × mode × style class composition** — `src/App.tsx` `<Shell className=…>` (one element, three classes).
3. **Tool registration** — `src/catalog.tsx` (plain object + `satisfies DockSurfaceProps['tools']`).
4. **DockSurface usage** — `src/App.tsx` `<DockSurface tools initialLayout layout onLayoutChange onReady />`.
5. **Adding a panel after mount** — `src/App.tsx` `handleOpenNotes` (`addDockPanel` with the captured DockView API).
6. **Layout persistence** — `src/App.tsx` `useLocalStorageLayout(STORAGE_KEY, DEFAULT_LAYOUT)` wired to Shell + DockSurface.
7. **Where to add new tools** — `src/tools/`, then add a key to `src/catalog.tsx`.

## What it deliberately doesn't show

- `AddToolMenu` / picker UI
- Multi-style switching (Nautilus / Meadow / Observatory / Lantern) — Voyager only
- The Mode system (named layout presets via `useMode`) — light/dark is plain `useState`
- Cross-component event buses
- Sample domain data

For any of those, see the harness routes under `tests/e2e-app/src/routes/` (the canonical feature canary — one route per primitive seam, exercised end-to-end by Playwright).

## How to use this as a starting point

1. Copy the folder: `cp -r examples/starter-workspace ../my-project`
2. Rename the package in `package.json`
3. Change `STORAGE_KEY` in `src/App.tsx` to a project-specific key
4. Replace `catalog.tsx` + `src/tools/*` with your own tools
5. Decide whether to keep `shell-system` as a workspace dep, link it, or pin a published version

For repo-level operating rules, see `../../AGENTS.md`. For architecture, see `../../ARCHITECTURE.md`.
