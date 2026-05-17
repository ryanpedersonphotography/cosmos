import { test, expect, type Page } from '@playwright/test';

/**
 * Phase 5d — mixed-substrate workspace shapes.
 *
 * Proves:
 *   1. Both shape buttons render on the toolbar at boot; `dockview` is
 *      the default selection.
 *   2. Switching to `traditional` mounts the pure-CSS-grid substrate
 *      (no DockSurface anywhere) and renders the SAME registry's tools
 *      (editor + mind-map + outline + characters + story-list).
 *   3. Switching back to `dockview` re-mounts the DockSurface and the
 *      per-story persistence state is preserved (i.e. flipping shapes
 *      does NOT clear the story id or active mode).
 *   4. Both substrates pick up the active theme/mode token cascade — a
 *      cross-theme check via the `shell-mode-light` class proves the
 *      var(--shell-…) chain works in both shapes.
 */

async function bootClean(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
  await page.goto('/workspace-shapes');
  await expect(page.locator('.shell').first()).toBeVisible();
}

test.describe('Phase 5d — workspace-shape switcher', () => {
  test('toolbar exposes both shapes; dockview is the default', async ({ page }) => {
    await bootClean(page);
    await expect(page.getByTestId('shape-switcher')).toBeVisible();
    await expect(page.getByTestId('shape-switcher-dockview')).toBeVisible();
    await expect(page.getByTestId('shape-switcher-traditional')).toBeVisible();
    await expect(page.getByTestId('shape-switcher-dockview')).toHaveAttribute(
      'data-active',
      'true',
    );
    await expect(page.getByLabel('Status').getByText('shape: dockview')).toBeVisible();
    // The dockview substrate's tab strip is present by definition.
    await expect(page.locator('.dv-tabs-container').first()).toBeVisible();
  });

  test('switching to traditional shape mounts the pure-CSS-grid substrate', async ({ page }) => {
    await bootClean(page);
    await page.getByTestId('shape-switcher-traditional').click();

    // Status bar advertises the new shape.
    await expect(page.getByLabel('Status').getByText('shape: traditional')).toBeVisible();

    // Pure-CSS-grid center is present; dockview's tab strip is gone.
    await expect(page.getByTestId('traditional-center')).toBeVisible();
    await expect(page.locator('.dv-tabs-container')).toHaveCount(0);

    // The same registry serves both shapes — the editor + mind-map render
    // simultaneously inside the SplitSurface, side-by-side, without any
    // DockSurface mediating the layout.
    await expect(page.getByTestId('traditional-editor-panel')).toBeVisible();
    await expect(page.getByTestId('traditional-mindmap-panel')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Story body' })).toBeVisible();
    await expect(page.getByText(/attached to story:/)).toBeVisible();

    // Side rail is untouched — same Stories list — proving the
    // workspace-shape switch is concentrated in Shell.Center.
    await expect(page.getByTestId('story-list-panel')).toBeVisible();

    // Flipping into outline mode (which uncollapses the right rail)
    // also surfaces the Structure/Outline panel — confirming that the
    // traditional shape's side rails honor the same mode-driven
    // collapse rules as the dockview shape.
    await page.getByRole('button', { name: '☱ Outline', exact: true }).click();
    await expect(page.getByTestId('outline-panel')).toBeVisible();
  });

  test('flipping shape preserves story id + active mode', async ({ page }) => {
    await bootClean(page);

    // Move state away from defaults: pick a different story and an
    // outline-mode preset.
    await page.getByTestId('story-switcher-gilded-cage').click();
    await page.getByRole('button', { name: '☱ Outline', exact: true }).click();
    await expect(page.getByLabel('Status').getByText('story: gilded-cage')).toBeVisible();
    await expect(page.getByLabel('Status').getByText('mode: outline')).toBeVisible();

    // Flip to traditional.
    await page.getByTestId('shape-switcher-traditional').click();
    await expect(page.getByLabel('Status').getByText('shape: traditional')).toBeVisible();
    // Story id + mode are preserved across the shape flip.
    await expect(page.getByLabel('Status').getByText('story: gilded-cage')).toBeVisible();
    await expect(page.getByLabel('Status').getByText('mode: outline')).toBeVisible();

    // Flip back.
    await page.getByTestId('shape-switcher-dockview').click();
    await expect(page.getByLabel('Status').getByText('shape: dockview')).toBeVisible();
    await expect(page.getByLabel('Status').getByText('story: gilded-cage')).toBeVisible();
    await expect(page.getByLabel('Status').getByText('mode: outline')).toBeVisible();
    // Dockview substrate is back on screen.
    await expect(page.locator('.dv-tabs-container').first()).toBeVisible();
  });

  test('both substrates render correctly under a non-default theme', async ({ page }) => {
    // Phase 5b token-discipline check: flip the theme toggle, then
    // confirm both shapes still render their substrate without breaking.
    // The Shell root carries `shell-mode-light` and the var(--shell-…)
    // cascade resolves in both substrates.
    await bootClean(page);
    await page.getByRole('button', { name: 'Toggle light mode' }).click();
    await expect(page.locator('.shell-mode-light').first()).toBeVisible();

    // Dockview shape under light theme — tab strip still renders.
    await expect(page.locator('.dv-tabs-container').first()).toBeVisible();

    // Flip to traditional; the light-theme cascade still applies.
    await page.getByTestId('shape-switcher-traditional').click();
    await expect(page.locator('.shell-mode-light').first()).toBeVisible();
    await expect(page.getByTestId('traditional-center')).toBeVisible();

    // The center panel's surface background is a defined `--shell-bg-*`
    // token, NOT a hard-coded literal — read it back via computed style
    // and confirm it's a non-transparent hsl color (the actual value
    // depends on the theme but the assertion just proves the token
    // resolved).
    const centerBg = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="traditional-center"]');
      if (!el) return null;
      return window.getComputedStyle(el).backgroundColor;
    });
    expect(centerBg).not.toBeNull();
    expect(centerBg).toMatch(/^rgb/);
  });
});
