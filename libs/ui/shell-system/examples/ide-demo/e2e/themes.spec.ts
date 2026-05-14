import { test, expect } from '@playwright/test';

/**
 * Computed-color theme check — proves the four theme combinations
 * (default × {dark, light} and ocean × {dark, light}) actually resolve
 * panel surfaces to the documented bg-1 / bg-2 / bg-3 tokens.
 *
 * Each check works by injecting a hidden probe element styled with the
 * target CSS variable, reading its computed `color`, and comparing to the
 * panel surface's computed `background-color` (both come back as rgb(...)
 * from the browser, so no hsl→rgb math is needed in test land).
 */

const COMBINATIONS: { className: string; label: string }[] = [
  { className: '', label: 'default dark' },
  { className: 'shell-light', label: 'default light' },
  { className: 'shell-theme-ocean', label: 'ocean dark' },
  { className: 'shell-theme-ocean shell-light', label: 'ocean light' },
];

test.describe('Theme axes resolve to expected panel surface colors', () => {
  test('panel surface mapping under <html class=...> pattern (SSR / global theming)', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('.shell-panel-header').first().waitFor();

    for (const { className, label } of COMBINATIONS) {
      const result = await page.evaluate((cls) => {
        document.documentElement.className = cls;
        // Force a layout flush so probe styles resolve against the new class set.
        void document.documentElement.offsetHeight;

        const probe = (token: string): string => {
          const m = document.createElement('div');
          m.style.color = `var(${token})`;
          document.body.appendChild(m);
          const c = window.getComputedStyle(m).color;
          m.remove();
          return c;
        };

        const panel = document.querySelector('.shell-panel') as HTMLElement | null;
        const header = document.querySelector('.shell-panel-header') as HTMLElement | null;
        const body = document.querySelector('.shell-panel-body') as HTMLElement | null;

        const bg = (el: HTMLElement | null): string | null =>
          el ? window.getComputedStyle(el).backgroundColor : null;

        return {
          bg1: probe('--shell-bg-1-color'),
          bg2: probe('--shell-bg-2-color'),
          bg3: probe('--shell-bg-3-color'),
          panel: bg(panel),
          header: bg(header),
          body: bg(body),
        };
      }, className);

      // The three surface tokens must be distinct (catches token aliasing or
      // a theme file that accidentally collapses two surfaces to one color).
      expect(result.bg1, `${label}: bg-1 vs bg-2`).not.toBe(result.bg2);
      expect(result.bg2, `${label}: bg-2 vs bg-3`).not.toBe(result.bg3);
      expect(result.bg1, `${label}: bg-1 vs bg-3`).not.toBe(result.bg3);

      // Panel surface mapping (this is the contract the token doc encodes).
      expect(result.panel, `${label}: .shell-panel`).toBe(result.bg1);
      expect(result.body, `${label}: .shell-panel-body`).toBe(result.bg2);
      expect(result.header, `${label}: .shell-panel-header`).toBe(result.bg3);
    }
  });

  test('panel surface mapping under <Shell className=...> pattern (canonical demo model)', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('.shell-panel-header').first().waitFor();

    // The demo applies appearance classes to the <Shell> root via its
    // Toolbar controls — not to <html>. This mirrors ARCHITECTURE.md §3.4
    // "Where to apply appearance classes" default pattern. Probes must be
    // appended INSIDE .shell to see the scoped variables.

    interface Combo {
      theme: 'default' | 'ocean';
      mode: 'dark' | 'light';
      label: string;
    }
    const combos: Combo[] = [
      { theme: 'default', mode: 'dark', label: 'default dark' },
      { theme: 'default', mode: 'light', label: 'default light' },
      { theme: 'ocean', mode: 'dark', label: 'ocean dark' },
      { theme: 'ocean', mode: 'light', label: 'ocean light' },
    ];

    for (const { theme, mode, label } of combos) {
      await page.getByRole('button', { name: `Set theme ${theme}` }).click();
      await page.getByRole('button', { name: `Set mode ${mode}` }).click();

      const result = await page.evaluate(() => {
        const shell = document.querySelector('.shell') as HTMLElement;
        const probe = (token: string): string => {
          const m = document.createElement('div');
          m.style.color = `var(${token})`;
          shell.appendChild(m);
          const c = window.getComputedStyle(m).color;
          m.remove();
          return c;
        };

        const bg = (el: HTMLElement | null): string | null =>
          el ? window.getComputedStyle(el).backgroundColor : null;

        return {
          bg1: probe('--shell-bg-1-color'),
          bg2: probe('--shell-bg-2-color'),
          bg3: probe('--shell-bg-3-color'),
          panel: bg(document.querySelector('.shell-panel') as HTMLElement | null),
          header: bg(document.querySelector('.shell-panel-header') as HTMLElement | null),
          body: bg(document.querySelector('.shell-panel-body') as HTMLElement | null),
        };
      });

      expect(result.bg1, `${label}: bg-1 vs bg-2`).not.toBe(result.bg2);
      expect(result.bg2, `${label}: bg-2 vs bg-3`).not.toBe(result.bg3);
      expect(result.bg1, `${label}: bg-1 vs bg-3`).not.toBe(result.bg3);

      expect(result.panel, `${label}: .shell-panel`).toBe(result.bg1);
      expect(result.body, `${label}: .shell-panel-body`).toBe(result.bg2);
      expect(result.header, `${label}: .shell-panel-header`).toBe(result.bg3);
    }
  });

  test('ocean-light composes when theme + mode classes are split across ancestors', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('.shell-panel').first().waitFor();

    const result = await page.evaluate(() => {
      const probe = (token: string): string => {
        const m = document.createElement('div');
        m.style.color = `var(${token})`;
        document.body.appendChild(m);
        const c = window.getComputedStyle(m).color;
        m.remove();
        return c;
      };

      // Baseline: both classes on the same (root) element.
      document.documentElement.className = 'shell-theme-ocean shell-light';
      document.body.className = '';
      void document.documentElement.offsetHeight;
      const compound = probe('--shell-bg-2-color');

      // Split: theme on <html>, light on <body>.
      document.documentElement.className = 'shell-theme-ocean';
      document.body.className = 'shell-light';
      void document.documentElement.offsetHeight;
      const splitAB = probe('--shell-bg-2-color');

      // Split (reverse): light on <html>, theme on <body>.
      document.documentElement.className = 'shell-light';
      document.body.className = 'shell-theme-ocean';
      void document.documentElement.offsetHeight;
      const splitBA = probe('--shell-bg-2-color');

      return { compound, splitAB, splitBA };
    });

    expect(result.splitAB, 'ocean+light split across ancestors (theme then light)').toBe(
      result.compound,
    );
    expect(result.splitBA, 'ocean+light split across ancestors (light then theme)').toBe(
      result.compound,
    );
  });
});
