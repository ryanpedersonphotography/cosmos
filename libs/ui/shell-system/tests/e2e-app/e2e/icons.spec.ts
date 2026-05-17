import { test, expect } from '@playwright/test';

/**
 * Phase 1.3 — Icon migration smoke.
 *
 * Asserts the Phase 1.1 icon primitives are wired into the ide-demo's panel
 * headers and panel actions:
 *  - every panel-header icon and every panel-action icon renders as an
 *    `<svg class="shell-icon">`, not the legacy `<span>EMOJI</span>` wrapper;
 *  - the rendered icon's computed `width` resolves the token-driven
 *    `--shell-icon-size` fallback chain (default → `--shell-space-16` = 16px);
 *  - a parent-element `color` change propagates into the icon's computed
 *    `stroke` (the `currentColor` end-to-end contract — jsdom can't compute
 *    `var()` substitutions or `currentColor` inheritance, so this MUST live
 *    in Playwright per the `feedback_jsdom_css_variables.md` memory);
 *  - rendered bounding boxes match the token-driven size within a 1px
 *    tolerance — the no-layout-shift contract without needing a frozen
 *    baseline screenshot.
 */

test.describe('icons — Phase 1.3 migration', () => {
  test('every panel-header and panel-action icon renders as <svg class="shell-icon">', async ({
    page,
  }) => {
    await page.goto('/icons');
    await page.locator('.shell-panel-header').first().waitFor();

    // No legacy <span aria-hidden="true">EMOJI</span> wrappers remain inside
    // panel headers in the migrated regions (Files / Inspector / Outline /
    // Console). The mode-switcher and toolbar still carry text glyphs by
    // design — only the icon-slot consumers are in scope for the migration.
    const headers = page.locator('.shell-panel-header');
    const headerCount = await headers.count();
    expect(headerCount, 'ide-demo renders 4 panel headers').toBeGreaterThanOrEqual(4);

    // Every panel-header icon slot contains the SVG, not a span placeholder.
    for (let i = 0; i < headerCount; i++) {
      const header = headers.nth(i);
      const iconSlot = header.locator('.shell-panel-header-icon');
      // Not every header has an icon, but if it does, it should be an svg.
      const hasIconSlot = (await iconSlot.count()) > 0;
      if (hasIconSlot) {
        await expect(iconSlot.locator('svg.shell-icon')).toHaveCount(1);
        await expect(iconSlot.locator('span[aria-hidden="true"]')).toHaveCount(0);
      }
    }

    // Panel actions in the migrated regions are also SVG-backed.
    const refreshAction = page.getByRole('button', { name: 'Refresh', exact: true });
    const clearAction = page.getByRole('button', { name: 'Clear console', exact: true });
    const newFileAction = page.getByRole('button', { name: 'New file', exact: true });
    await expect(refreshAction.locator('svg.shell-icon')).toHaveCount(1);
    await expect(clearAction.locator('svg.shell-icon')).toHaveCount(1);
    await expect(newFileAction.locator('svg.shell-icon')).toHaveCount(1);
  });

  test('icon computed size resolves the --shell-space-16 token fallback (default = 16px)', async ({
    page,
  }) => {
    await page.goto('/icons');
    await page.locator('.shell-panel-header svg.shell-icon').first().waitFor();

    // First panel-header icon — Files (Folder). Per Phase 1.1's icons.css:
    //   .shell-icon { width: var(--shell-icon-size, var(--shell-space-16)); }
    // `--shell-icon-size` is intentionally undefined in shipped tokens, so
    // the fallback chain resolves to `--shell-space-16` = 16px under voyager.
    const headerIcon = page.locator('.shell-panel-header svg.shell-icon').first();
    const size = await headerIcon.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { width: cs.width, height: cs.height };
    });
    expect(size.width, 'icon width matches --shell-space-16 (16px default)').toBe('16px');
    expect(size.height, 'icon height matches --shell-space-16 (16px default)').toBe('16px');

    // Bounding-box assertion proves the rendered geometry matches the token
    // within a 1px tolerance — covers the no-layout-shift contract without
    // needing a baseline screenshot.
    const box = await headerIcon.boundingBox();
    expect(box, 'icon has a rendered bounding box').not.toBeNull();
    if (box) {
      expect(Math.abs(box.width - 16), 'rendered width within 1px of token').toBeLessThanOrEqual(1);
      expect(Math.abs(box.height - 16), 'rendered height within 1px of token').toBeLessThanOrEqual(
        1,
      );
    }
  });

  test('icon stroke inherits parent color via currentColor', async ({ page }) => {
    await page.goto('/icons');
    await page.locator('.shell-panel-header svg.shell-icon').first().waitFor();

    // Set a known color on the icon's parent, then read the icon's computed
    // stroke. Phase 1.1 icons draw paths with stroke="currentColor", so the
    // resolved stroke should match the parent's `color`.
    const result = await page.evaluate(() => {
      const icon = document.querySelector('.shell-panel-header svg.shell-icon') as SVGElement;
      if (!icon) return null;
      const parent = icon.parentElement;
      if (!parent) return null;
      parent.style.color = 'rgb(255, 0, 128)';
      const path = icon.querySelector('path,circle,line,polyline,polygon,rect') as SVGElement;
      if (!path) return null;
      const cs = window.getComputedStyle(path);
      return { stroke: cs.stroke, fill: cs.fill, color: window.getComputedStyle(icon).color };
    });
    expect(result, 'icon + parent + child path are present').not.toBeNull();
    if (result) {
      // The icon's own computed color tracks the parent (CSS inheritance).
      expect(result.color, 'icon computed color inherits parent').toBe('rgb(255, 0, 128)');
      // currentColor on stroke OR fill resolves to that color end-to-end.
      // Different icons use stroke vs fill in their primitives, so accept
      // either — the contract is "one of them is currentColor-driven".
      const anyChannelMatches =
        result.stroke === 'rgb(255, 0, 128)' || result.fill === 'rgb(255, 0, 128)';
      expect(
        anyChannelMatches,
        `at least one of stroke (${result.stroke}) / fill (${result.fill}) resolves currentColor`,
      ).toBe(true);
    }
  });
});
