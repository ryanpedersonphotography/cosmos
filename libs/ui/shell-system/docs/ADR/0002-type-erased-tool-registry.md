# ADR-0002: Type-erased tool registry

- **Status:** Accepted
- **Date:** 2026-05

## Context

`<DockSurface>` and the higher-level tool catalog need to hold a registry of "tools" — leaf React components that render inside dockable panels. Each tool has its own `params` shape:
- `FileTree` takes `{ rootPath: string }`
- `Inspector` takes `{ selectionId: string }`
- `Pomodoro` takes `{ initialDuration: number }`

The registry is a flat record/array because consumers register many tools at once and `<DockSurface>` consumes the whole map: `<DockSurface tools={{ 'file-tree': FileTree, inspector: Inspector, … }} />`.

There is no honest TypeScript way to express "a record where each key has its own params type" without forcing one of two compromises that defeat the design.

## Decision

Type the registries with `any`-typed generic parameters:

- `tools: Record<string, DockTool<any>>` (in `DockSurfaceProps`)
- `tools?: Record<string, DockTool<any>>` (in `AddDockPanelOptions`)
- `tools: ToolDescriptor<any>[]` (in `ToolCatalog`)
- `tools: Record<string, DockTool<any>>` (in `ToolRegistry`)

Each declaration carries a single-line `eslint-disable-next-line @typescript-eslint/no-explicit-any` with a one-sentence rationale comment pointing at this ADR's intent. The JSDoc on `DockTool<TParams>` itself documents the design intent in detail.

Per-tool `params` typing is preserved at the call site — `<DockSurface>` passes `params` through opaquely; the tool component itself defines what it accepts via its own `DockTool<{ rootPath: string }>` signature.

## Consequences

**Positive:**
- Plug-in extensibility: any consumer can register any tool with any params shape, no library code change required
- The library never has to know about specific tools — it stays domain-agnostic
- Per-tool type safety is preserved at the call site (the tool's own `DockTool<TParams>` signature catches param mismatches where `params` is constructed)
- The `eslint-disable` comments are loud and local — they document intent at the violation site, not buried in a config file

**Negative:**
- The `any` is visible in autocomplete and on-hover types — looks like a code smell to readers who don't know the design rationale (this ADR exists specifically to defuse that reaction)
- A future agent or contributor will likely try to "fix" it; the AGENTS.md → ADR cross-reference is the first line of defense
- Tool authors don't get cross-tool inference (e.g. "all tools must export their params type") — this is a deliberate trade for plug-in flexibility

## Alternatives considered

- **`DockTool<unknown>` with per-call `as` narrowing.** Rejected: pushes unsafe casts onto every consumer; doesn't actually improve safety, just relocates it.
- **Discriminated union of every tool's params** (e.g. `type AllToolParams = FileTreeParams | InspectorParams | …`). Rejected: requires the library to know every consumer's tool list at type-time; defeats plug-in extensibility entirely.
- **Per-tool registries** (`<DockSurface fileTreeTool={…} inspectorTool={…} />`). Rejected: defeats the "one DockSurface, many tools" model; the public API would explode in size for every new tool category.
- **Mapped-type registry with phantom keys** (`Record<K, DockTool<Infer<K>>>` style). Rejected: the inference doesn't survive the flat-record erasure that `Record<string, …>` introduces, and chasing the right phantom-type design produced compile errors on basic usages without buying real safety.
- **Builder-pattern tool factories** that accumulate types as you add tools. Rejected: makes the consumer API stateful and hard to compose; fights React's value-passing model.

## References

- `src/dock-surface/dock-surface.tsx` — `DockTool<TParams>` definition with rationale JSDoc (lines 13-22)
- `src/tool-catalog/types.ts` — `ToolCatalog`, `ToolDescriptor`, `ToolRegistry`
- `tests/tool-catalog.test.tsx`, `tests/compose-registries.test.tsx` — exercise the heterogeneous-tool-shape contract
