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

  test('Light mode toggle adds .shell-light to <html>', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Toggle light mode' }).click();
    await expect(page.locator('html.shell-light')).toHaveCount(1);
    // Status bar reflects the active mode.
    await expect(page.getByText('light', { exact: false })).toBeVisible();
  });

  test('Ocean theme toggle adds .shell-theme-ocean to <html>', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Toggle ocean theme' }).click();
    await expect(page.locator('html.shell-theme-ocean')).toHaveCount(1);
  });

  test('Manhattan style toggle adds .shell-style-manhattan to <html>', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Toggle manhattan style' }).click();
    await expect(page.locator('html.shell-style-manhattan')).toHaveCount(1);
  });
});
