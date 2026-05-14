import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright smoke harness for the story-workspace POC. Boots the Vite
 * dev server (port 5184) via `webServer`, runs against Chromium headless.
 *
 * Run: `pnpm e2e` or `pnpm --filter story-workspace e2e`.
 * Debug: `pnpm e2e:ui` for the trace viewer.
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
    baseURL: 'http://127.0.0.1:5184',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm dev',
    url: 'http://127.0.0.1:5184',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
