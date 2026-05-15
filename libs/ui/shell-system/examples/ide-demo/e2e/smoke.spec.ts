import { test, expect } from '@playwright/test';

/**
 * Smoke layer — verifies the demo boots and every primitive renders.
 *
 * These are intentionally golden-path only. Full E2E (controlled props,
 * mode switching, persistence) and visual regression land in later phases —
 * see ./ROADMAP.md.
 */

test.describe('ide-demo smoke', () => {
  test('boots and renders the Shell root', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.shell').first()).toBeVisible();
  });

  test('renders all six Shell regions', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.shell-region-top')).toBeVisible();
    await expect(page.locator('.shell-region-left')).toBeVisible();
    await expect(page.locator('.shell-region-center')).toBeVisible();
    await expect(page.locator('.shell-region-right')).toBeVisible();
    await expect(page.locator('.shell-region-bottom')).toBeVisible();
    await expect(page.locator('.shell-region-footer')).toBeVisible();
  });

  test('Toolbar items are keyboard-focusable', async ({ page }) => {
    await page.goto('/');
    const codeItem = page.getByRole('button', { name: 'Code', exact: true });
    await codeItem.focus();
    await expect(codeItem).toBeFocused();
  });

  test('Mode switcher activates a new mode on click', async ({ page }) => {
    await page.goto('/');
    const focusItem = page.getByRole('button', { name: 'Focus', exact: true });
    await focusItem.click();
    // Status bar reflects the active mode.
    await expect(page.getByText('mode: focus')).toBeVisible();
  });

  test('DockSurface tabs render and the active tab is visible', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.shell-dock-surface')).toBeVisible();
    await expect(page.locator('text=Welcome').first()).toBeVisible();
  });

  test('Splitter handles expose ARIA separator roles', async ({ page }) => {
    await page.goto('/');
    const separators = page.locator('[role="separator"]');
    await expect(separators.first()).toBeVisible();
    const count = await separators.count();
    expect(count).toBeGreaterThanOrEqual(4);
  });

  test('Light mode applies shell-wide .shell-mode-light', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Set mode light' }).click();
    await expect(page.locator('.shell.shell-mode-light')).toHaveCount(1);
    await expect(page.locator('.shell[data-mode="light"]')).toHaveCount(1);
    await expect(
      page.locator('.ide-statusbar-item', {
        hasText: 'theme: default · style: voyager · light',
      }),
    ).toBeVisible();
  });

  test('Default theme + dark mode apply co-present on the Shell root', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.shell.shell-theme-default.shell-mode-dark')).toHaveCount(1);
    await expect(page.locator('.shell[data-theme="default"]')).toHaveCount(1);
    await expect(page.locator('.shell[data-mode="dark"]')).toHaveCount(1);
  });

  test('Ocean theme applies shell-wide .shell-theme-ocean', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Set theme ocean' }).click();
    await expect(page.locator('.shell.shell-theme-ocean')).toHaveCount(1);
    await expect(page.locator('.shell[data-theme="ocean"]')).toHaveCount(1);
  });

  // One smoke per style — locks the 5-style public catalog at the contract level.
  // All three appearance axes (theme + mode + style) must co-present on the
  // same `.shell` element under the new same-element-only selector contract.
  for (const style of ['voyager', 'nautilus', 'meadow', 'observatory', 'lantern'] as const) {
    test(`${style} style applies co-present with theme + mode on the Shell root`, async ({
      page,
    }) => {
      await page.goto('/');
      await page.getByRole('button', { name: `Set style ${style}` }).click();
      await expect(
        page.locator(`.shell.shell-theme-default.shell-mode-dark.shell-style-${style}`),
      ).toHaveCount(1);
      await expect(page.locator(`.shell[data-style="${style}"]`)).toHaveCount(1);
    });
  }
});
