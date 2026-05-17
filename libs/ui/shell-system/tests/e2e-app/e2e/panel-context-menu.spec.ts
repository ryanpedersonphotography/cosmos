import { test, expect } from '@playwright/test';

/**
 * Phase 2b — `<Panel.ContextMenu.Default>` visual + keyboard-reachability
 * smoke. Asserts that the default chrome renders, picks up the active
 * theme/style cascade, and the keyboard reaches every focusable row.
 *
 * The Outline panel (in Shell.Right) is wired to the `outline` registry
 * descriptor (see examples/ide-demo/src/catalog.tsx) so right-click raises
 * the menu populated with `Collapse all`, `Expand all`, a separator, and a
 * `Sort by` submenu.
 */

test.describe('Panel.ContextMenu.Default — ide-demo wiring', () => {
  test('right-click on the Outline panel renders the default menu chrome', async ({ page }) => {
    await page.goto('/context-menu-default');
    const outlinePanel = page.getByTestId('outline-panel');
    await expect(outlinePanel).toBeVisible();

    // The Panel.ContextMenu uses a native `contextmenu` listener; Playwright
    // dispatches a real right-click via `button: 'right'`.
    await outlinePanel.click({ button: 'right' });

    const menu = page.locator('.shell-panel-context-menu');
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute('data-status', 'ready');

    // All three top-level focusable rows render (the separator is non-focusable).
    await expect(menu.getByRole('menuitem', { name: 'Collapse all' })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Expand all' })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: /Sort by/ })).toBeVisible();
  });

  test('inherits the Shell theme cascade — token-driven background, not transparent', async ({
    page,
  }) => {
    await page.goto('/context-menu-default');
    const outlinePanel = page.getByTestId('outline-panel');
    await outlinePanel.click({ button: 'right' });

    const menu = page.locator('.shell-panel-context-menu');
    await expect(menu).toBeVisible();

    // The cascade should resolve --shell-bg-2-color to an actual color from
    // the active theme. A transparent / rgba(0,0,0,0) background means the
    // class cascade is broken (the kind of regression a body-portal would
    // cause). Just probe non-transparency rather than locking a specific hex
    // (that would be theme-sensitive).
    const bg = await menu.evaluate((el) => window.getComputedStyle(el).backgroundColor);
    expect(bg).not.toBe('');
    expect(bg).not.toBe('rgba(0, 0, 0, 0)');
    expect(bg).not.toBe('transparent');
  });

  test('keyboard nav reaches every focusable row via Arrow / Home / End', async ({ page }) => {
    await page.goto('/context-menu-default');
    const outlinePanel = page.getByTestId('outline-panel');
    await outlinePanel.click({ button: 'right' });

    const menu = page.locator('.shell-panel-context-menu');
    await expect(menu).toBeVisible();

    // On open, focus lands on the first focusable row (Collapse all).
    await expect(menu.getByRole('menuitem', { name: 'Collapse all' })).toBeFocused();

    // ArrowDown advances to Expand all.
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('menuitem', { name: 'Expand all' })).toBeFocused();

    // ArrowDown again advances past the separator to the submenu row.
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('menuitem', { name: /Sort by/ })).toBeFocused();

    // End jumps to the last focusable (same row in this menu).
    await page.keyboard.press('Home');
    await expect(menu.getByRole('menuitem', { name: 'Collapse all' })).toBeFocused();
    await page.keyboard.press('End');
    await expect(menu.getByRole('menuitem', { name: /Sort by/ })).toBeFocused();

    // ArrowUp wraps backward.
    await page.keyboard.press('ArrowUp');
    await expect(menu.getByRole('menuitem', { name: 'Expand all' })).toBeFocused();
  });

  test('ArrowRight on the submenu row opens it; Escape dismisses', async ({ page }) => {
    await page.goto('/context-menu-default');
    const outlinePanel = page.getByTestId('outline-panel');
    await outlinePanel.click({ button: 'right' });

    const menu = page.locator('.shell-panel-context-menu');
    await expect(menu).toBeVisible();

    await page.keyboard.press('End');
    const submenuRow = menu.getByRole('menuitem', { name: /Sort by/ });
    await expect(submenuRow).toBeFocused();
    await expect(submenuRow).toHaveAttribute('aria-expanded', 'false');

    await page.keyboard.press('ArrowRight');
    await expect(submenuRow).toHaveAttribute('aria-expanded', 'true');

    // The submenu rows are reachable in the DOM once expanded.
    await expect(page.locator('.shell-panel-context-menu-submenu')).toBeVisible();
    await expect(
      page.locator('.shell-panel-context-menu-submenu').getByRole('menuitem', { name: 'Name' }),
    ).toBeVisible();

    // Escape collapses the submenu first.
    await page.keyboard.press('Escape');
    await expect(submenuRow).toHaveAttribute('aria-expanded', 'false');

    // Escape again dismisses the whole menu.
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('outside-click dismisses the menu', async ({ page }) => {
    await page.goto('/context-menu-default');
    const outlinePanel = page.getByTestId('outline-panel');
    await outlinePanel.click({ button: 'right' });

    const menu = page.locator('.shell-panel-context-menu');
    await expect(menu).toBeVisible();

    // Click outside — somewhere on the Top toolbar.
    await page.locator('.shell-region-top').click({ position: { x: 4, y: 4 } });
    await expect(menu).toBeHidden();
  });
});
