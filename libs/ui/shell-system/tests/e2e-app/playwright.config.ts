import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright harness for tests/e2e-app — the e2e-app workspace that hosts
 * library-feature e2e specs (extracted from the deleted demos in Phase 1.3).
 * Boots the Vite dev server via `webServer`, runs against Chromium headless.
 *
 * Run: `pnpm e2e` (from tests/e2e-app) or `pnpm --filter e2e-app e2e`.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:5174',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm dev',
    url: 'http://127.0.0.1:5174',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
