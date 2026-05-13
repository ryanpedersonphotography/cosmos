# db-explorer POC

A SQL database explorer built on shell-system. Demonstrates:

- **Multi-catalog composition** — three per-system `ToolCatalog`s (browse, query, schema) composed with `composeRegistries`. Each maps to a real-world team boundary: a Browse pack, a Query pack, a Schema pack.
- **Modes that swap the entire DockSurface layout** — Browse / Query / Schema each render a different `initialLayout` against the same registry.
- **Bi-directional tool wiring** — `QueryEditor` emits results via an `onResult` param; the host stores them in state and feeds them into `ResultsGrid` as `params`.
- **`ToolHost` rendering in three sidebar panels** — table list (left), schema tree (right), with the center DockSurface owning the active workspace.
- **Mock DB layer** at `src/mock-db.ts` — the real seam where a consumer would swap in an HTTP / RPC / driver client.
- **Layout persistence** + light/dark toggle.

## Run

```sh
pnpm --filter db-explorer dev
```

Then open http://localhost:5185.

## Source map

| File | Role |
|---|---|
| `src/catalog.ts` | Three per-system ToolCatalogs composed into `dbRegistry` |
| `src/App.tsx` | Shell + modes + DockSurface + ToolHost wiring |
| `src/mock-db.ts` | Mock data layer — swap with a real client |
| `src/tools/*` | Leaf tools — zero shell-system imports |
