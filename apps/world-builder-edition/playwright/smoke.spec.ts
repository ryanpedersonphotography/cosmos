import { test, expect } from '@playwright/test';

test.describe('Phase 3 — App skeleton smoke', () => {
  test('Shell renders with toolbar, dock surface, and footer', async ({ page }) => {
    // Collect console errors
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Shell top toolbar visible (use element selector to avoid matching separator with same data-region)
    const top = page.locator('header[data-region="top"]');
    await expect(top).toBeVisible();

    // Toolbar label present
    const label = top.locator('.shell-toolbar-label').first();
    await expect(label).toContainText('World Builder');

    // Shell center region (main) visible — contains the DockSurface
    const center = page.locator('main[data-region="center"]');
    await expect(center).toBeVisible();

    // DockSurface is mounted
    const dockSurface = center.locator('.shell-dock-surface');
    await expect(dockSurface).toBeVisible();

    // Footer visible
    const footer = page.locator('footer[data-region="footer"]');
    await expect(footer).toBeVisible();
    await expect(footer.locator('.shell-toolbar-label')).toContainText('Ready');

    // No console errors
    expect(consoleErrors).toEqual([]);
  });

  test('"+ Open..." button clickable and menu opens (empty)', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Find and click the "+ Open..." button
    const openButton = page.locator('[data-testid="open-tool-menu"]');
    await expect(openButton).toBeVisible();
    await openButton.click();

    // AddToolMenu should now be visible
    const menu = page.locator('.shell-add-tool-menu');
    await expect(menu).toBeVisible();

    // Menu should have no tool items (empty registry)
    const toolItems = menu.locator('.shell-add-tool-menu-item');
    await expect(toolItems).toHaveCount(0);

    // No console errors
    expect(consoleErrors).toEqual([]);
  });
});
