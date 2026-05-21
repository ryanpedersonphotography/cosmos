import { test, expect } from '@playwright/test';

/**
 * Computed-style check for the Style axis — toggling any of the five styles
 * via the demo's appearance controls must change panel and toolbar
 * dimensions in the expected direction.
 *
 *                Sharp         Soft
 *   Dense        Nautilus      Lantern
 *   Airy         Observatory   Meadow
 *   Balanced     Voyager (center; explicit baseline contract)
 *
 * Letter-spacing assertions intentionally do NOT live here — getComputedStyle
 * returns px even for em-source CSS, which silently breaks any em parser.
 * Letter-spacing is asserted against the generated CSS in tests/style-tokens.test.ts.
 *
 * The triple-axis test composes style × theme × mode under Nautilus to
 * confirm the axes don't fight.
 */

interface ChromeMeasurements {
  panelHeaderHeight: number;
  panelHeaderPaddingLeft: number;
  panelHeaderFontWeight: number;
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

    const headerCs = header ? window.getComputedStyle(header) : null;
    const itemCs = toolbarItem ? window.getComputedStyle(toolbarItem) : null;
    const tbCs = toolbar ? window.getComputedStyle(toolbar) : null;

    return {
      panelHeaderHeight: headerCs ? parsePx(headerCs.height) : 0,
      panelHeaderPaddingLeft: headerCs ? parsePx(headerCs.paddingLeft) : 0,
      panelHeaderFontWeight: headerCs ? parseInt(headerCs.fontWeight, 10) : 0,
      toolbarItemRadius: itemCs ? parsePx(itemCs.borderTopLeftRadius) : 0,
      toolbarItemPaddingLeft: itemCs ? parsePx(itemCs.paddingLeft) : 0,
      toolbarHeight: tbCs ? parsePx(tbCs.height) : 0,
    };
  });
}

async function measureStyleVars(page: import('@playwright/test').Page): Promise<{
  sizeHeader: string;
  sizeToolbar: string;
  radiusInput: string;
  padToolbarItem: string;
}> {
  return page.locator('.shell').evaluate((shell) => {
    const styles = window.getComputedStyle(shell);
    return {
      sizeHeader: styles.getPropertyValue('--shell-size-header').trim(),
      sizeToolbar: styles.getPropertyValue('--shell-size-toolbar').trim(),
      radiusInput: styles.getPropertyValue('--shell-radius-input').trim(),
      padToolbarItem: styles.getPropertyValue('--shell-pad-toolbar-item').trim(),
    };
  });
}

test.describe('Style axis — five styles', () => {
  test('Voyager provides the explicit baseline style surface', async ({ page }) => {
    await page.goto('/styles');
    await page.locator('.shell-panel-header').first().waitFor();

    const voyagerVars = await measureStyleVars(page);
    expect(voyagerVars).toEqual({
      sizeHeader: '28px',
      sizeToolbar: '32px',
      radiusInput: '3px',
      padToolbarItem: '6px',
    });

    const voyagerChrome = await measureChrome(page);
    expect(voyagerChrome.panelHeaderHeight, 'Voyager header height').toBe(28);
    expect(voyagerChrome.toolbarHeight, 'Voyager toolbar height').toBe(32);
    expect(voyagerChrome.toolbarItemRadius, 'Voyager toolbar item radius').toBe(3);
    expect(voyagerChrome.toolbarItemPaddingLeft, 'Voyager toolbar item padding').toBe(6);
    expect(voyagerChrome.panelHeaderFontWeight, 'Voyager header weight').toBe(500);

    await page.evaluate(() => {
      document.querySelector('.shell')?.classList.remove('shell-style-voyager');
    });
    expect(await measureStyleVars(page)).toEqual({
      sizeHeader: '',
      sizeToolbar: '',
      radiusInput: '',
      padToolbarItem: '',
    });

    // Round-trip through Nautilus so React actually re-renders the className —
    // clicking "Set style voyager" while React's state is still 'voyager' is a
    // no-op even though the DOM class was stripped above.
    await page.getByRole('button', { name: 'Set style nautilus' }).click();
    await page.getByRole('button', { name: 'Set style voyager' }).click();
    expect(await measureStyleVars(page)).toEqual(voyagerVars);
    expect(await measureChrome(page)).toEqual(voyagerChrome);
  });

  test('Nautilus — sharp + dense, instrument-panel', async ({ page }) => {
    await page.goto('/styles');
    await page.locator('.shell-panel-header').first().waitFor();

    await page.getByRole('button', { name: 'Set style nautilus' }).click();
    const m = await measureChrome(page);
    expect(m.panelHeaderHeight, 'Nautilus header height').toBe(24);
    expect(m.panelHeaderPaddingLeft, 'Nautilus header padding-left').toBe(8);
    expect(m.panelHeaderFontWeight, 'Nautilus header font-weight').toBe(600);
    expect(m.toolbarItemRadius, 'Nautilus toolbar item radius').toBe(0);
    expect(m.toolbarItemPaddingLeft, 'Nautilus toolbar item padding-left').toBe(5);
    expect(m.toolbarHeight, 'Nautilus toolbar height').toBe(28);
  });

  test('Meadow — soft + airy, calm (counter to Nautilus)', async ({ page }) => {
    await page.goto('/styles');
    await page.locator('.shell-panel-header').first().waitFor();

    await page.getByRole('button', { name: 'Set style meadow' }).click();
    const m = await measureChrome(page);
    expect(m.panelHeaderHeight, 'Meadow header height').toBe(32);
    expect(m.panelHeaderPaddingLeft, 'Meadow header padding-left').toBe(14);
    expect(m.toolbarItemRadius, 'Meadow toolbar item radius').toBe(6);
    expect(m.toolbarItemPaddingLeft, 'Meadow toolbar item padding-left').toBe(8);
    expect(m.toolbarHeight, 'Meadow toolbar height').toBe(36);
  });

  test('Observatory — sharp + airy, scientific', async ({ page }) => {
    await page.goto('/styles');
    await page.locator('.shell-panel-header').first().waitFor();

    await page.getByRole('button', { name: 'Set style observatory' }).click();
    const m = await measureChrome(page);
    expect(m.panelHeaderHeight, 'Observatory header height').toBe(32);
    expect(m.panelHeaderPaddingLeft, 'Observatory header padding-left').toBe(14);
    expect(m.panelHeaderFontWeight, 'Observatory header font-weight').toBe(600);
    expect(m.toolbarItemRadius, 'Observatory toolbar item radius').toBe(0);
    expect(m.toolbarItemPaddingLeft, 'Observatory toolbar item padding-left').toBe(8);
    expect(m.toolbarHeight, 'Observatory toolbar height').toBe(36);
  });

  test('Lantern — soft + dense, warm-workbench', async ({ page }) => {
    await page.goto('/styles');
    await page.locator('.shell-panel-header').first().waitFor();

    await page.getByRole('button', { name: 'Set style lantern' }).click();
    const m = await measureChrome(page);
    expect(m.panelHeaderHeight, 'Lantern header height').toBe(24);
    expect(m.panelHeaderPaddingLeft, 'Lantern header padding-left').toBe(8);
    expect(m.panelHeaderFontWeight, 'Lantern header font-weight').toBe(600);
    expect(m.toolbarItemRadius, 'Lantern toolbar item radius').toBe(4);
    // pad-toolbar-item intentionally not overridden — baseline 6px is the
    // intent ("looser than Nautilus, tighter than Meadow").
    expect(m.toolbarItemPaddingLeft, 'Lantern toolbar item padding-left').toBe(6);
    expect(m.toolbarHeight, 'Lantern toolbar height').toBe(28);
  });

  test('counter-direction sanity across the matrix', async ({ page }) => {
    await page.goto('/styles');
    await page.locator('.shell-panel-header').first().waitFor();

    const measure = async (style: string): Promise<ChromeMeasurements> => {
      await page.getByRole('button', { name: `Set style ${style}` }).click();
      return measureChrome(page);
    };

    const voyager = await measure('voyager');
    const nautilus = await measure('nautilus');
    const meadow = await measure('meadow');
    const observatory = await measure('observatory');
    const lantern = await measure('lantern');

    // Dense/airy axis: Meadow > Voyager > Nautilus on panel header height.
    expect(meadow.panelHeaderHeight).toBeGreaterThan(voyager.panelHeaderHeight);
    expect(voyager.panelHeaderHeight).toBeGreaterThan(nautilus.panelHeaderHeight);

    // Sharp/soft axis: Lantern is softer than Observatory on input radius.
    // Lantern radius-input is 4px, Observatory is 0px.
    expect(lantern.toolbarItemRadius).toBeGreaterThan(observatory.toolbarItemRadius);

    // Sharp/soft sanity at the Voyager center: Meadow (soft) > Voyager > Nautilus (sharp).
    expect(meadow.toolbarItemRadius).toBeGreaterThan(voyager.toolbarItemRadius);
    expect(voyager.toolbarItemRadius).toBeGreaterThan(nautilus.toolbarItemRadius);
  });

  test('style + theme + mode compose without fighting (Nautilus + Ocean + Light)', async ({
    page,
  }) => {
    await page.goto('/styles');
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
    await page.getByRole('button', { name: 'Set style nautilus' }).click();
    await page.getByRole('button', { name: 'Set theme ocean' }).click();
    await page.getByRole('button', { name: 'Set mode light' }).click();

    // Style still wins on sizing.
    const chrome = await measureChrome(page);
    expect(chrome.panelHeaderHeight, 'Nautilus height under Ocean+Light').toBe(24);
    expect(chrome.toolbarItemRadius, 'Nautilus radius under Ocean+Light').toBe(0);
    expect(chrome.panelHeaderFontWeight, 'Nautilus weight under Ocean+Light').toBe(600);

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
