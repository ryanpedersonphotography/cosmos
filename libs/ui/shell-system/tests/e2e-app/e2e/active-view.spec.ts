import { test, expect } from '@playwright/test';

/**
 * Phase 1.3 — `useActiveView` + `<ActiveViewProvider>` end-to-end smoke.
 *
 * Drives the `/active-view` route. The route mounts a `<DockSurface>`
 * with two panels (`panel-A`, `panel-B`) inside an
 * `<ActiveViewProvider dockviewApi={api}>`. A status readout shows the
 * current `activeViewId`; two buttons activate each panel via the
 * dockview API (which is what the production app would do for any
 * programmatic activation — palette command, deep link, etc.).
 *
 * This spec covers the bridge end-to-end in a real browser. jsdom-level
 * focus-event bubbling is not asserted (see pre-flight finding
 * `jsdom-focus-event-reliability`).
 */

test.describe('useActiveView — Phase 1.3 dockview bridge', () => {
  test('activeViewId tracks dockview onDidActivePanelChange', async ({ page }) => {
    await page.goto('/active-view');
    const readout = page.getByTestId('active-view-id');

    // After initialLayout applies, dockview activates the most-recently-
    // added panel (`panel-B`, added with `position: { direction: 'right' }`).
    // The bridge surfaces that as the initial activeViewId. We then drive
    // activation explicitly via the imperative API to exercise the event
    // path end-to-end.
    await expect(readout).toHaveText('panel-B');

    await page.getByTestId('activate-A').click();
    await expect(readout).toHaveText('panel-A');

    await page.getByTestId('activate-B').click();
    await expect(readout).toHaveText('panel-B');
  });

  test('imperative setActiveView updates the readout independently of dockview', async ({
    page,
  }) => {
    await page.goto('/active-view');
    const readout = page.getByTestId('active-view-id');

    await page.getByTestId('imperative-set').click();
    await expect(readout).toHaveText('manual-id');

    await page.getByTestId('imperative-clear').click();
    await expect(readout).toHaveText('(none)');
  });

  test('clicking a tab activates the corresponding panel and updates activeViewId', async ({
    page,
  }) => {
    await page.goto('/active-view');
    const readout = page.getByTestId('active-view-id');

    // Start by activating A so the next tab-click on B is a genuine
    // user-driven activation (not a no-op against the auto-active panel).
    await page.getByTestId('activate-A').click();
    await expect(readout).toHaveText('panel-A');

    // Click the tab labelled "Panel B" — real dockview tab interaction,
    // not a programmatic api call. dockview's onDidActivePanelChange
    // should fire and the bridge should pick it up.
    await page.getByText('Panel B', { exact: true }).click();
    await expect(readout).toHaveText('panel-B');

    await page.getByText('Panel A', { exact: true }).click();
    await expect(readout).toHaveText('panel-A');
  });
});
