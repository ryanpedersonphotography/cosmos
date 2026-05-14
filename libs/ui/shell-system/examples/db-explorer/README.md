# db-explorer POC

A SQL database explorer built on shell-system. Demonstrates:

- **Multi-catalog composition** — three per-system `ToolCatalog`s (browse, query, schema) composed with `composeRegistries`. Each maps to a real-world team boundary: a Browse pack, a Query pack, a Schema pack.
- **Modes that swap the dock + bottom layout** — Browse / Query / Schema each render a different `initialLayout` against the same registry, and Query mode opens `Shell.Bottom` for live results.
- **Bi-directional tool wiring without remount churn** — `QueryEditor` emits results via an `onResult` param; the host stores them in state and feeds them into a `ResultsGrid` rendered in `Shell.Bottom` via `ToolHost`. The DockSurface is keyed only on `${activeMode}:${activeTable}` so the editor's textarea state survives every query run.
- **`ToolHost` rendering in left + right + bottom panels** — table list (left), schema tree (right), live results (bottom in Query mode). The center DockSurface owns the active workspace.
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

## Swapping the mock for a real backend

The mock-db is synchronous (`runQuery(sql): { columns, rows }`). Real backends are async (HTTP, gRPC, a driver, a WASM SQLite). The seam stays the same — only the `QueryEditor` `onResult` wiring changes shape.

### 1. Async query runner

```ts
// src/api/db.ts
export interface QueryResult {
  columns: string[];
  rows: Record<string, unknown>[];
}

export async function runQuery(sql: string, signal?: AbortSignal): Promise<QueryResult> {
  const res = await fetch('/api/query', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sql }),
    signal,
  });
  if (!res.ok) throw new Error(`Query failed: ${res.status}`);
  return (await res.json()) as QueryResult;
}
```

### 2. Loading + error state in App

The host owns the lifecycle. The QueryEditor's `onResult` param becomes "I have an SQL string; please run it" rather than "here are the rows":

```tsx
const [queryResult, setQueryResult] = useState<QueryResult>({ columns: [], rows: [] });
const [queryState, setQueryState] = useState<'idle' | 'running' | 'error'>('idle');
const [queryError, setQueryError] = useState<string | null>(null);
const inflightRef = useRef<AbortController | null>(null);

const onSql = useCallback(async (sql: string) => {
  // Cancel any in-flight query so a fast Run-Run-Run doesn't interleave results.
  inflightRef.current?.abort();
  const ctrl = new AbortController();
  inflightRef.current = ctrl;

  setQueryState('running');
  setQueryError(null);
  try {
    const result = await runQuery(sql, ctrl.signal);
    if (!ctrl.signal.aborted) {
      setQueryResult(result);
      setQueryState('idle');
    }
  } catch (err) {
    if (ctrl.signal.aborted) return;
    setQueryError((err as Error).message);
    setQueryState('error');
  }
}, []);
```

Then pass `onSql` instead of `setQueryResult` as the `onResult` param. The `QueryEditor` would call `onResult(sql)` from its Run button; the host wraps the async work and updates state.

### 3. ResultsGrid surfaces loading + error

Extend `ResultsGridParams`:

```ts
interface ResultsGridParams {
  columns?: string[];
  rows?: Row[];
  sql?: string;
  state?: 'idle' | 'running' | 'error';
  error?: string | null;
}
```

And pass through:

```tsx
<ToolHost
  registry={registry}
  toolId="results-grid"
  params={{ ...queryResult, state: queryState, error: queryError }}
/>
```

The `ResultsGrid` component renders a spinner when `state === 'running'`, an error banner when `state === 'error'`, and the grid otherwise.

### 4. (Optional) Cancel button

Expose the abort controller through a `useImperativeHandle` ref or another action prop on the editor so the user can cancel a long-running query. The mode-action registry (`ModeConfig.actions`) is a natural place — `actions.cancelQuery = () => inflightRef.current?.abort()`.

The Shell layout doesn't change in any of this — only the bytes flowing through `onResult` shift from sync data to a request id, and the host owns the lifecycle.
