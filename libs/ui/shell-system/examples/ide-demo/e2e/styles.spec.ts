import { test, expect } from '@playwright/test';

/**
 * Computed-style check for the Style axis — toggling Manhattan or SoHo via
 * the demo's appearance controls must change panel and toolbar dimensions
 * (height, padding, border-radius, font-weight) in the expected direction.
 *
 * Manhattan = sharp + dense + heavier; SoHo = soft + airy.
 * The third test composes style × theme × mode to confirm the axes don't fight.
 */

interface ChromeMeasurements {
  panelHeaderHeight: number;
  panelHeaderPaddingLeft: number;
  panelHeaderFontWeight: number;
  panelHeaderLetterSpacing: number;
  toolbarItemRadius: number;
  toolbarItemPaddingLeft: number;
  toolbarHeight: number;
}

async function measureChrome(page: import('@playwright/test').Page): Promise<ChromeMeasurements> {
  return page.evaluate(() => {
    // Force a layout flush so newly-toggled className settles before measure.
    void document.body.offsetHeight;

    const header = document.querySelector('.shell-panel-header') as HTMLElement | null;
    const toolbarItem = document.querySelector('.shell-toolbar-item') as HTMLElement | null;
    const toolbar = document.querySelector('.shell-toolbar') as HTMLElement | null;

    const parsePx = (s: string): number => parseFloat(s.replace('px', '')) || 0;
    const parseEm = (s: string): number => parseFloat(s.replace('em', '')) || 0;

    const headerCs = header ? window.getComputedStyle(header) : null;
    const itemCs = toolbarItem ? window.getComputedStyle(toolbarItem) : null;
    const tbCs = toolbar ? window.getComputedStyle(toolbar) : null;

    return {
      panelHeaderHeight: headerCs ? parsePx(headerCs.height) : 0,
      panelHeaderPaddingLeft: headerCs ? parsePx(headerCs.paddingLeft) : 0,
      panelHeaderFontWeight: headerCs ? parseInt(headerCs.fontWeight, 10) : 0,
      panelHeaderLetterSpacing: headerCs ? parseEm(headerCs.letterSpacing) : 0,
      toolbarItemRadius: itemCs ? parsePx(itemCs.borderTopLeftRadius) : 0,
      toolbarItemPaddingLeft: itemCs ? parsePx(itemCs.paddingLeft) : 0,
      toolbarHeight: tbCs ? parsePx(tbCs.height) : 0,
    };
  });
}

test.describe('Style axis changes computed component chrome', () => {
  test('toggling style changes panel header + toolbar item dimensions', async ({ page }) => {
    await page.goto('/');
    await page.locator('.shell-panel-header').first().waitFor();

    // Default baseline.
    const baseline = await measureChrome(page);
    expect(baseline.panelHeaderHeight, 'default header height').toBe(28);
    expect(baseline.toolbarItemRadius, 'default toolbar item radius').toBe(3);
    expect(baseline.toolbarItemPaddingLeft, 'default toolbar item padding-left').toBe(6);
    expect(baseline.panelHeaderFontWeight, 'default header font-weight').toBe(500);

    // Switch to Manhattan — denser, sharper, heavier.
    await page.getByRole('button', { name: 'Set style manhattan' }).click();
    const manhattan = await measureChrome(page);
    expect(manhattan.panelHeaderHeight, 'Manhattan header height').toBe(24);
    expect(manhattan.panelHeaderPaddingLeft, 'Manhattan header padding-left').toBe(8);
    expect(manhattan.panelHeaderFontWeight, 'Manhattan header font-weight').toBe(600);
    expect(manhattan.toolbarItemRadius, 'Manhattan toolbar item radius').toBe(0);
    expect(manhattan.toolbarItemPaddingLeft, 'Manhattan toolbar item padding-left').toBe(5);
    expect(manhattan.toolbarHeight, 'Manhattan toolbar height').toBe(28);

    // Switch to SoHo — airier, softer.
    await page.getByRole('button', { name: 'Set style soho' }).click();
    const soho = await measureChrome(page);
    expect(soho.panelHeaderHeight, 'SoHo header height').toBe(32);
    expect(soho.panelHeaderPaddingLeft, 'SoHo header padding-left').toBe(14);
    expect(soho.toolbarItemRadius, 'SoHo toolbar item radius').toBe(6);
    expect(soho.toolbarItemPaddingLeft, 'SoHo toolbar item padding-left').toBe(8);
    expect(soho.toolbarHeight, 'SoHo toolbar height').toBe(36);

    // Sanity: counter-direction. SoHo > default > Manhattan on every density axis.
    expect(soho.panelHeaderHeight).toBeGreaterThan(baseline.panelHeaderHeight);
    expect(baseline.panelHeaderHeight).toBeGreaterThan(manhattan.panelHeaderHeight);
    expect(soho.toolbarItemRadius).toBeGreaterThan(baseline.toolbarItemRadius);
    expect(baseline.toolbarItemRadius).toBeGreaterThan(manhattan.toolbarItemRadius);
  });

  test('style + theme + mode compose without fighting', async ({ page }) => {
    await page.goto('/');
    await page.locator('.shell-panel-header').first().waitFor();

    // Capture baseline bg-2 color BEFORE toggles (default-dark). The probe
    // is appended INSIDE .shell because theme/style/mode classes are scoped
    // to the Shell root, not :root — descendants of <body> outside .shell
    // would see the unthemed baseline.
    const baselineBg2 = await page.evaluate(() => {
      const shell = document.querySelector('.shell') as HTMLElement;
      const m = document.createElement('div');
      m.style.color = 'var(--shell-bg-2-color)';
      shell.appendChild(m);
      const c = window.getComputedStyle(m).color;
      m.remove();
      return c;
    });

    // Apply all three axes via the demo's UI.
    await page.getByRole('button', { name: 'Set style manhattan' }).click();
    await page.getByRole('button', { name: 'Set theme ocean' }).click();
    await page.getByRole('button', { name: 'Set mode light' }).click();

    // Style still wins on sizing.
    const chrome = await measureChrome(page);
    expect(chrome.panelHeaderHeight, 'Manhattan height under Ocean+Light').toBe(24);
    expect(chrome.toolbarItemRadius, 'Manhattan radius under Ocean+Light').toBe(0);
    expect(chrome.panelHeaderFontWeight, 'Manhattan weight under Ocean+Light').toBe(600);

    // Theme + mode still drive colors — probe inside .shell.
    const themed = await page.evaluate(() => {
      const shell = document.querySelector('.shell') as HTMLElement;

      const probe = (token: string): string => {
        const m = document.createElement('div');
        m.style.color = `var(${token})`;
        shell.appendChild(m);
        const c = window.getComputedStyle(m).color;
        m.remove();
        return c;
      };

      const header = document.querySelector('.shell-panel-header') as HTMLElement;
      return {
        bg2: probe('--shell-bg-2-color'),
        bg3: probe('--shell-bg-3-color'),
        headerBg: window.getComputedStyle(header).backgroundColor,
      };
    });

    // Theme + mode changed the color (proves ocean-light is live, not default-dark).
    expect(themed.bg2, 'bg-2 must differ from default-dark baseline').not.toBe(baselineBg2);
    // The panel-header → bg-3 contract from commit 2d2ca84 holds under triple-axis.
    expect(themed.headerBg, 'panel header bg = bg-3 under style+theme+mode').toBe(themed.bg3);
  });
});
