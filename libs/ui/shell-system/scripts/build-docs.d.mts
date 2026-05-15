/**
 * Type shim for `build-docs.mjs` so TypeScript callers (e.g. the freshness
 * invariant in tests/architecture-invariants.test.ts) can import `generate()`
 * without an implicit-any error.
 */
export declare function generate(): {
  featureMap: string;
  publicApi: string;
};
