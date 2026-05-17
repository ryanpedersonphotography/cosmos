import { test, expect } from '@playwright/test';

/**
 * Phase 3 — `replaceDockPanel` e2e. Proves both branches of the helper
 * survive a real DockView mount + interaction loop:
 *
 *   - Same-component branch: clicking "Update Editor" calls
 *     replaceDockPanel(api, 'main.tsx', { toolId: 'editor', params: ... });
 *     the tab keeps its id and position, and the visible tool reflects the
 *     new params (filename → replaced.tsx).
 *   - Different-component branch: clicking "Swap Welcome" calls
 *     replaceDockPanel(api, 'welcome', { toolId: 'outline', ... }); the tab
 *     stays at the same index in its group (load-bearing invariant) and the
 *     tab label updates to the new title.
 *
 * The toolbar buttons that drive these are wired in examples/ide-demo/src/App.tsx
 * solely so this e2e can drive them deterministically; in production code
 * the same helper would be invoked from a right-click verb or settings panel.
 */

test.describe('replaceDockPanel — ide-demo wiring', () => {
  test('same-component branch updates editor params without losing the tab', async ({ page }) => {
    await page.goto('/dock-replace');

    // The code mode boots with three tabs in one dockview group:
    //   welcome → main.tsx → App.tsx
    // main.tsx is the editor tool with params { filename: 'main.tsx' }.
    const dock = page.locator('.shell-dock-surface');
    await expect(dock).toBeVisible();

    // Activate the main.tsx tab so its content is rendered into the DOM.
    const mainTab = dock.locator('.dv-tab', { hasText: 'main.tsx' });
    await expect(mainTab).toBeVisible();
    await mainTab.click();

    // Capture the initial tab order so we can assert position preservation.
    const initialOrder = await dock.locator('.dv-tab').allInnerTexts();
    const mainIndex = initialOrder.findIndex((t) => t.includes('main.tsx'));
    expect(mainIndex).toBeGreaterThanOrEqual(0);

    // Click the "Update Editor" toolbar action → replaceDockPanel same-toolId branch.
    await page.getByRole('button', { name: 'Update editor params' }).click();

    // The tab's id (and therefore its position) stays the same. The tab label
    // is the dockview "title" — we kept the title null in the replace call so
    // it falls back to the panel id ('main.tsx'); tab text is unchanged.
    const afterOrder = await dock.locator('.dv-tab').allInnerTexts();
    expect(afterOrder).toEqual(initialOrder);

    // The active editor's visible content reflects the new filename param —
    // proof that updateParameters was applied to the live tool.
    await expect(dock.getByText(/replaced\.tsx/)).toBeVisible();
  });

  test('different-component branch swaps the welcome tab into outline at the same position', async ({
    page,
  }) => {
    await page.goto('/dock-replace');

    const dock = page.locator('.shell-dock-surface');
    await expect(dock).toBeVisible();

    // Pin the initial tab index of the welcome panel — load-bearing
    // invariant. The codeLayout ships welcome → main.tsx → App.tsx; the
    // welcome panel's title defaults to its id ('welcome', lowercase) since
    // the catalog registers it without an explicit title.
    const initialOrder = await dock.locator('.dv-tab').allInnerTexts();
    const welcomeIndex = initialOrder.findIndex((t) => /welcome/i.test(t));
    expect(welcomeIndex).toBeGreaterThanOrEqual(0);

    await page.getByRole('button', { name: 'Replace welcome with outline' }).click();

    // The dockview group's tabs are reread; the tab at `welcomeIndex` now
    // carries the new title ("Outline (replaced)") and the other tabs around
    // it have not moved.
    const afterOrder = await dock.locator('.dv-tab').allInnerTexts();
    expect(afterOrder).toHaveLength(initialOrder.length);
    expect(afterOrder[welcomeIndex]).toContain('Outline (replaced)');
    // Tabs to the right of the replaced one stayed put.
    for (let i = welcomeIndex + 1; i < initialOrder.length; i++) {
      expect(afterOrder[i]).toBe(initialOrder[i]);
    }
  });
});
