import { test, expect } from '@playwright/test';

/**
 * Phase 1.3 — `ShellRegionToggle` end-to-end smoke.
 *
 * `/region-toggle` mounts a real `<Shell>` with a `ShellRegionToggle` per
 * region. Each test drives one toggle and asserts:
 *   - `aria-pressed` flips on click,
 *   - the corresponding `<aside>`/`<header>`/`<footer>` landmark with the
 *     `shell-region-<region>` class disappears when collapsed (Shell drops
 *     zero-sized regions from the DOM entirely).
 *
 * NOTE: we scope locators to `.shell-region-<region>` rather than
 * `[data-region="<region>"]` because resizable regions render an inner
 * `data-region`-tagged separator handle, which would otherwise produce a
 * strict-mode violation against two-element matches.
 */

test.describe('ShellRegionToggle — Phase 1.3 smoke', () => {
  test('toggle-right flips aria-pressed and collapses the right region', async ({ page }) => {
    await page.goto('/region-toggle');
    const toggle = page.getByTestId('toggle-right');
    const rightRegion = page.locator('.shell-region-right');

    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(rightRegion).toBeVisible();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    // Shell drops zero-sized regions entirely.
    await expect(rightRegion).toHaveCount(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(rightRegion).toBeVisible();
  });

  test('toggle-left flips aria-pressed and collapses the left region', async ({ page }) => {
    await page.goto('/region-toggle');
    const toggle = page.getByTestId('toggle-left');
    const leftRegion = page.locator('.shell-region-left');

    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(leftRegion).toBeVisible();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(leftRegion).toHaveCount(0);
  });

  test('toggle-bottom flips aria-pressed and collapses the bottom region', async ({ page }) => {
    await page.goto('/region-toggle');
    const toggle = page.getByTestId('toggle-bottom');
    const bottomRegion = page.locator('.shell-region-bottom');

    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(bottomRegion).toBeVisible();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(bottomRegion).toHaveCount(0);
  });

  test('toggle-footer flips aria-pressed and collapses the footer region', async ({ page }) => {
    await page.goto('/region-toggle');
    const toggle = page.getByTestId('toggle-footer');
    const footerRegion = page.locator('.shell-region-footer');

    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(footerRegion).toBeVisible();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(footerRegion).toHaveCount(0);
  });

  test('toggle-top (rendered inside Left panel) flips aria-pressed and collapses the top region', async ({
    page,
  }) => {
    await page.goto('/region-toggle');
    const toggle = page.getByTestId('toggle-top');
    const topRegion = page.locator('.shell-region-top');

    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(topRegion).toBeVisible();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(topRegion).toHaveCount(0);
  });

  test('aria-label is set from the label prop', async ({ page }) => {
    await page.goto('/region-toggle');
    const toggle = page.getByTestId('toggle-right');
    await expect(toggle).toHaveAttribute('aria-label', 'Toggle right');
  });

  test('default chevron icon is rendered (svg present)', async ({ page }) => {
    await page.goto('/region-toggle');
    const toggle = page.getByTestId('toggle-right');
    await expect(toggle.locator('svg')).toHaveCount(1);
  });
});
