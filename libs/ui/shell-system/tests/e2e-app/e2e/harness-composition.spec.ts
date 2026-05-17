import { test, expect } from '@playwright/test';

/**
 * Harness-composition smoke. Closes the coverage gap left by deleting
 * `ide-demo/smoke.spec.ts` in Phase 1.3: asserts all six `.shell-region-*`
 * classes are present on `/` and the splitter `[role="separator"]` count
 * is at least 4 (the seams between adjacent regions).
 */
test('default route mounts all six Shell regions with ≥ 4 separators', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.shell-region-top')).toBeVisible();
  await expect(page.locator('.shell-region-left')).toBeVisible();
  await expect(page.locator('.shell-region-center')).toBeVisible();
  await expect(page.locator('.shell-region-right')).toBeVisible();
  await expect(page.locator('.shell-region-bottom')).toBeVisible();
  await expect(page.locator('.shell-region-footer')).toBeVisible();

  const separatorCount = await page.locator('[role="separator"]').count();
  expect(separatorCount).toBeGreaterThanOrEqual(4);
});
