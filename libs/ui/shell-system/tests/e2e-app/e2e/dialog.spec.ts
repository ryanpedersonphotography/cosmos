import { test, expect } from '@playwright/test';

/**
 * Phase 1.5 — `useDialog` + `<Dialog>` end-to-end smoke.
 *
 * Drives the `/dialog` route. The route mounts a trigger button, two
 * outside-content siblings (a paragraph and a button), and on open renders
 * a `<Dialog>` containing three focusables (a heading, Cancel, Delete).
 *
 * Spec covers contract end-to-end in a real browser — jsdom cannot resolve
 * `var(--shell-…)` in `getComputedStyle`, so the computed-style proof of
 * substitution lives here.
 */

test.describe('useDialog — Phase 1.5 outlet smoke', () => {
  test('opens with role=dialog + aria-modal=true; first focusable receives focus', async ({
    page,
  }) => {
    await page.goto('/dialog');
    await page.getByTestId('dialog-trigger').click();
    const dialog = page.getByTestId('shell-dialog');
    await expect(dialog).toHaveAttribute('role', 'dialog');
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    // First focusable (Cancel) is focused on open.
    await expect(page.getByTestId('dialog-cancel')).toBeFocused();
  });

  test('Tab cycles through focusables and wraps at the end', async ({ page }) => {
    await page.goto('/dialog');
    await page.getByTestId('dialog-trigger').click();
    await expect(page.getByTestId('dialog-cancel')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByTestId('dialog-confirm')).toBeFocused();
    // Wrap: Tab on the last focusable returns to the first.
    await page.keyboard.press('Tab');
    await expect(page.getByTestId('dialog-cancel')).toBeFocused();
  });

  test('Shift+Tab from the first focusable wraps to the last', async ({ page }) => {
    await page.goto('/dialog');
    await page.getByTestId('dialog-trigger').click();
    await expect(page.getByTestId('dialog-cancel')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByTestId('dialog-confirm')).toBeFocused();
  });

  test('Escape closes the dialog and restores focus to the trigger', async ({ page }) => {
    await page.goto('/dialog');
    const trigger = page.getByTestId('dialog-trigger');
    await trigger.click();
    await expect(page.getByTestId('shell-dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('shell-dialog')).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('backdrop click closes the dialog', async ({ page }) => {
    await page.goto('/dialog');
    await page.getByTestId('dialog-trigger').click();
    await expect(page.getByTestId('shell-dialog')).toBeVisible();
    // Click backdrop at a corner so we don't accidentally hit the
    // centered dialog box.
    const backdrop = page.getByTestId('shell-dialog-backdrop');
    await backdrop.click({ position: { x: 5, y: 5 } });
    await expect(page.getByTestId('shell-dialog')).toHaveCount(0);
  });

  test('outside-content siblings have inert (A18 hybrid choice) while open; cleared on close', async ({
    page,
  }) => {
    await page.goto('/dialog');
    await page.getByTestId('dialog-trigger').click();
    const inertOnOpen = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="outside-paragraph"]') as
        | (HTMLElement & { inert?: boolean })
        | null;
      return {
        inert: el?.inert === true,
        ariaHidden: el?.getAttribute('aria-hidden') === 'true',
      };
    });
    // The A18 choice is hybrid — modern Playwright browsers support
    // `inert`, so we expect inert=true. Accept aria-hidden as a fallback
    // in case the runtime lacks support (defensive).
    expect(inertOnOpen.inert || inertOnOpen.ariaHidden).toBe(true);

    await page.getByTestId('dialog-cancel').click();
    await expect(page.getByTestId('shell-dialog')).toHaveCount(0);
    const inertOnClose = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="outside-paragraph"]') as
        | (HTMLElement & { inert?: boolean })
        | null;
      return {
        inert: el?.inert === true,
        ariaHidden: el?.getAttribute('aria-hidden') === 'true',
      };
    });
    expect(inertOnClose.inert).toBe(false);
    expect(inertOnClose.ariaHidden).toBe(false);
  });

  test('transitionDuration resolves --shell-dur-fast to a concrete browser value', async ({
    page,
  }) => {
    await page.goto('/dialog');
    await page.getByTestId('dialog-trigger').click();
    const dialog = page.getByTestId('shell-dialog');
    await expect(dialog).toBeVisible();
    const td = await dialog.evaluate((el) => window.getComputedStyle(el).transitionDuration);
    // foundation.json declares dur-fast as 0.12s — browser normalizes to "0.12s".
    expect(td).toBe('0.12s');
  });
});
