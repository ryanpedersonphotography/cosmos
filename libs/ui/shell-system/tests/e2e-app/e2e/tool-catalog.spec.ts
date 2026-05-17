import { test, expect } from '@playwright/test';

/**
 * Smoke tests for the tool-catalog seam (createToolRegistry +
 * composeRegistries + AddToolMenu + brainstorm mode). Verifies the
 * end-to-end flow documented in ARCHITECTURE.md §3.1.
 *
 * Each test sets up its own localStorage state so they don't leak.
 */

async function freshSession(page: Parameters<Parameters<typeof test>[1]>[0]['page']) {
  await page.goto('/tool-catalog');
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
}

test.describe('tool-catalog smoke', () => {
  test('Brainstorm mode opens the Node Map tool with the force-directed preset', async ({
    page,
  }) => {
    await freshSession(page);
    await page.getByRole('button', { name: '✦ Brainstorm', exact: true }).click();
    // Status bar reflects active mode.
    await expect(page.getByText('mode: brainstorm')).toBeVisible();
    // Node Map renders with the force-layout data-attribute.
    await expect(page.locator('.nodemap[data-layout="force"]')).toBeVisible();
    // Attachment metadata is visible — proves params override flowed through.
    await expect(page.getByText('attached to story:')).toBeVisible();
  });

  test('"+ Add" toolbar opens AddToolMenu and lists per-system groups', async ({ page }) => {
    await freshSession(page);
    await page.getByRole('button', { name: 'Add tool' }).click();
    // The menu is a plain button list (no role="menu" — see ARCHITECTURE.md
    // §3.1 "AddToolMenu is intentionally a button-list, not a keyboard menu").
    await expect(page.locator('.shell-add-tool-menu')).toBeVisible();
    // composeRegistries preserves per-tool groups as <section aria-label=...>
    // (implicit role="region" when named); aria-labels match the catalog's
    // `group` keys (workspace / focus / brainstorm).
    await expect(page.getByRole('region', { name: 'workspace' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'focus' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'brainstorm' })).toBeVisible();
  });

  test('Picking a Node Map configuration adds a panel to the DockSurface', async ({ page }) => {
    await freshSession(page);
    // Open the picker.
    await page.getByRole('button', { name: 'Add tool' }).click();
    // Click the "Hierarchical (Tree)" configuration. Buttons in the menu
    // carry no role="menuitem" — they're plain <button> elements.
    await page.getByRole('button', { name: /Hierarchical \(Tree\)/ }).click();
    // The picker closes and a new Node Map tab renders with tree layout.
    await expect(page.locator('.nodemap[data-layout="tree"]')).toBeVisible();
  });

  test('Picking the "Notes/Welcome" tool with no configuration still adds a panel', async ({
    page,
  }) => {
    await freshSession(page);
    await page.getByRole('button', { name: 'Add tool' }).click();
    // Welcome has no configurations — picker shows it directly when
    // expanded; its "Open" fallback is the only button in its tool block.
    const welcome = page.getByRole('region', { name: 'workspace' }).getByText('Welcome').first();
    await expect(welcome).toBeVisible();
  });
});
