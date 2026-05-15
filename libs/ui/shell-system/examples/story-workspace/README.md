# story-workspace POC

A creative-writing workspace built on shell-system. Demonstrates:

- **Per-system catalogs** (`writingCatalog`, `structureCatalog`, `brainstormCatalog`) composed via `composeRegistries` — the canonical multi-system pattern from ARCHITECTURE.md §3.1.
- **Brainstorm mode** that opens a `MindMap` attached to the currently-active story (`attachment: { kind: 'story', id }`) — the "click brainstorm and pull up a surface around your story" use case the library was scoped against.
- **ToolHost** rendering inside `<Panel.Body>` so a single tool (Outline, Characters, Stories list) can live in any panel slot.
- **Four modes** (Draft / Outline / Brainstorm / Review) — each remaps the Shell layout and the DockSurface contents.
- **Autosave** per-story drafts via the `StoryEditor` tool's own localStorage.
- **Layout persistence** via `useLocalStorageLayout`.
- **Light/dark toggle** via explicit `shell-mode-dark` / `shell-mode-light` classes.

## Run

```sh
pnpm --filter story-workspace dev
```

Then open http://localhost:5184.

## Source map

| File | Role |
|---|---|
| `src/catalog.ts` | Per-system ToolCatalogs + composed `storyRegistry` |
| `src/App.tsx` | Shell + modes + ToolHost wiring |
| `src/tools/*` | Leaf tools — zero shell-system imports |
