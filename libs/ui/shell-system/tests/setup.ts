import '@testing-library/jest-dom/vitest';

/**
 * ResizeObserver isn't implemented in jsdom (as of jsdom 26). react-resizable-
 * panels' Group constructs one on mount, which throws "n is not a constructor"
 * in our test environment. The library's layout math depends on real layout
 * measurements which jsdom doesn't compute anyway — so a no-op stub is the
 * right shim for unit tests. Visual / behavioral tests should run in a real
 * browser (Playwright in the ide-demo, step 6).
 */
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof globalThis.ResizeObserver === 'undefined') {
  (globalThis as unknown as { ResizeObserver: typeof ResizeObserverStub }).ResizeObserver =
    ResizeObserverStub;
}
