# Next.js 16.1 Reference (App Router)

> Version: 16.1 | React: 19.2 | Turbopack: default bundler
> Cosmos context: Used via @nx/next plugin in NX workspace, not standalone.

---

## App Router File Conventions

```
app/
├── layout.tsx          # Root layout (required) — wraps all pages
├── page.tsx            # Route segment UI
├── loading.tsx         # Instant loading UI (React Suspense boundary)
├── error.tsx           # Error boundary (must be "use client")
├── not-found.tsx       # 404 UI
├── route.ts            # API route handler (GET, POST, etc.)
├── default.tsx         # Required for parallel route slots (Next 16 enforced)
├── template.tsx        # Re-renders on navigation (unlike layout)
├── proxy.ts            # Network proxy (replaces middleware in v16)
└── @slot/              # Parallel route slot
    └── default.tsx     # Required — call notFound() or return null
```

### layout.tsx

```tsx
// Server component by default — no "use client" needed
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

### page.tsx (Async Params — Breaking in v16)

```tsx
// params and searchParams are now Promises (sync access removed in v16)
export default async function Page(props: PageProps<'/blog/[slug]'>) {
  const { slug } = await props.params;
  const query = await props.searchParams;
  return <h1>Blog Post: {slug}</h1>;
}
```

Run `npx next typegen` to generate `PageProps`, `LayoutProps`, `RouteContext` helpers.

### loading.tsx

```tsx
export default function Loading() {
  return <div>Loading...</div>;
}
```

### error.tsx

```tsx
'use client';  // Required — error boundaries must be client components

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div>
      <h2>Something went wrong</h2>
      <button onClick={reset}>Try again</button>
    </div>
  );
}
```

---

## Server vs Client Components

| Aspect | Server Component (default) | Client Component |
|--------|---------------------------|------------------|
| Directive | None needed | `"use client"` at top of file |
| Runs on | Server only | Server (SSR) + Client (hydration) |
| Can use | async/await, DB, fs, env vars | useState, useEffect, event handlers |
| Cannot use | hooks, browser APIs | Direct DB/fs access |

```tsx
'use client';  // Everything in this file + its imports = client bundle

import { useState } from 'react';

export function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(c => c + 1)}>{count}</button>;
}
```

**Composition pattern:** Server component imports client component, passes server-fetched data as props.

---

## Route Handlers (route.ts)

```tsx
// app/api/items/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  return NextResponse.json({ items: [] });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  return NextResponse.json({ created: true }, { status: 201 });
}

// Dynamic route: app/api/items/[id]/route.ts
export async function GET(
  request: NextRequest,
  props: RouteContext<'/api/items/[id]'>
) {
  const { id } = await props.params;  // Async in v16
  return NextResponse.json({ id });
}
```

Supported methods: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`.

---

## Metadata API

```tsx
// Static metadata
export const metadata = {
  title: 'Page Title',
  description: 'Page description',
  openGraph: { title: 'OG Title', images: ['/og.png'] },
};

// Dynamic metadata
export async function generateMetadata(props: PageProps<'/blog/[slug]'>) {
  const { slug } = await props.params;
  return { title: `Post: ${slug}` };
}
```

---

## Caching APIs (v16 Stable)

```tsx
import { cacheLife, cacheTag } from 'next/cache';  // No unstable_ prefix

// Cache Components (replaces PPR)
// next.config.ts: { cacheComponents: true }
async function CachedData() {
  'use cache';
  cacheLife('max');
  cacheTag('posts');
  const data = await fetchPosts();
  return <PostList data={data} />;
}
```

### Revalidation

```tsx
'use server';
import { revalidateTag, updateTag, refresh } from 'next/cache';

// Stale-while-revalidate (requires cacheLife profile as 2nd arg in v16)
revalidateTag('posts', 'max');

// Immediate read-your-writes (Server Actions only)
updateTag('user-123');

// Refresh client router from Server Action
refresh();
```

---

## Proxy (replaces middleware in v16)

```ts
// proxy.ts (was middleware.ts)
export function proxy(request: Request) {
  // Runs on Node.js runtime (edge NOT supported in proxy)
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api')) {
    return Response.redirect(new URL('/login', request.url));
  }
}

export const config = { matcher: ['/dashboard/:path*'] };
```

Config rename: `skipMiddlewareUrlNormalize` -> `skipProxyUrlNormalize`

---

## React 19.2 Features (available in v16)

- **View Transitions**: `<ViewTransition>` for animated route changes
- **useEffectEvent**: Extract non-reactive logic from effects
- **Activity**: Hide/show UI with `display: none` while maintaining state
- **React Compiler**: Stable (`reactCompiler: true` in next.config.ts)

---

## next.config.ts (v16)

```ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Turbopack is default — no flag needed
  turbopack: {
    resolveAlias: { /* ... */ },
  },
  reactCompiler: true,           // Stable in v16
  cacheComponents: true,         // Replaces experimental.ppr
  skipProxyUrlNormalize: false,  // Renamed from skipMiddlewareUrlNormalize
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '*.example.com' }],
    minimumCacheTTL: 14400,      // Default changed to 4 hours in v16
  },
};

export default nextConfig;
```

---

## NX Integration (@nx/next)

```bash
# Generate Next.js app in workspace
pnpm nx g @nx/next:application --name=my-app --directory=apps/my-app

# Run tasks
pnpm nx dev my-app          # Development server (Turbopack default)
pnpm nx build my-app        # Production build
pnpm nx start my-app        # Start production server
pnpm nx lint my-app         # Uses ESLint directly (next lint removed in v16)
```

Project targets configured in `project.json`:
```json
{
  "targets": {
    "build": { "executor": "@nx/next:build" },
    "serve": { "executor": "@nx/next:server" },
    "export": { "executor": "@nx/next:export" }
  }
}
```

---

## Breaking Changes Summary (v15 -> v16)

| Change | Action |
|--------|--------|
| Async params/searchParams | `await props.params` everywhere |
| `middleware.ts` -> `proxy.ts` | Rename file + export |
| `next lint` removed | Use ESLint CLI directly |
| Turbopack default | Remove `--turbopack` flag; use `--webpack` to opt out |
| `experimental_ppr` removed | Use `cacheComponents: true` |
| `revalidateTag` needs 2 args | Add cacheLife profile: `revalidateTag('tag', 'max')` |
| Parallel routes need `default.js` | Add `default.tsx` to all slots |
| Node.js 20.9+ required | Upgrade runtime |
| `images.minimumCacheTTL` default = 14400 | Override if shorter TTL needed |
