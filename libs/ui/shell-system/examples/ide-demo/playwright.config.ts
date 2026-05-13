import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright smoke harness for the ide-demo. Boots the Vite dev server
 * via `webServer`, runs against Chromium headless.
 *
 * Run: `pnpm e2e` (from examples/ide-demo) or `pnpm --filter ide-demo e2e`.
 * Debug: `pnpm e2e --ui` for the interactive trace viewer.
 *
 * Roadmap for expanded coverage lives in ./e2e/ROADMAP.md.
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
    baseURL: 'http://127.0.0.1:5183',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'pnpm dev',
    url: 'http://127.0.0.1:5183',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
