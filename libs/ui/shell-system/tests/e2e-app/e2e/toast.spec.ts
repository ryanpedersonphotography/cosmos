import { test, expect } from '@playwright/test';

/**
 * Phase 1.4 — `useToast` + `<Toaster>` end-to-end smoke.
 *
 * Drives the `/toast` route. The route mounts the Toaster outlet and
 * exposes buttons that push info / error / sticky / overflow scenarios.
 * This spec covers the contract end-to-end in a real browser — jsdom
 * cannot resolve `var(--shell-…)` in `getComputedStyle`, so the
 * computed-style proof of substitution lives here.
 */

test.describe('useToast — Phase 1.4 outlet smoke', () => {
  test('outlet container declares aria-live="polite" (A18 chosen value)', async ({ page }) => {
    await page.goto('/toast');
    const outlet = page.getByTestId('shell-toaster');
    await expect(outlet).toHaveAttribute('aria-live', 'polite');
  });

  test('pushing an info toast renders a polite live region; error upgrades to assertive', async ({
    page,
  }) => {
    await page.goto('/toast');
    await page.getByTestId('push-info').click();
    // First info toast — aria-live polite at the per-toast node.
    const infoToast = page.locator('[data-toast-id^="info-"]');
    await expect(infoToast).toHaveAttribute('aria-live', 'polite');
    await expect(infoToast).toHaveAttribute('role', 'status');

    await page.getByTestId('push-error').click();
    const errorToast = page.locator('[data-toast-id^="error-"]');
    await expect(errorToast).toHaveAttribute('aria-live', 'assertive');
    await expect(errorToast).toHaveAttribute('role', 'alert');
  });

  test('transitionDuration resolves --shell-dur-fast to a concrete browser value', async ({
    page,
  }) => {
    await page.goto('/toast');
    const outlet = page.getByTestId('shell-toaster');
    // The outlet section is present (one in the DOM) but visually empty
    // until a toast is pushed — Playwright's toBeVisible() flags an
    // empty flex container as hidden, so assert the count instead.
    await expect(outlet).toHaveCount(1);
    const td = await outlet.evaluate((el) => window.getComputedStyle(el).transitionDuration);
    // foundation.json declares dur-fast as 0.12s — browser normalizes to "0.12s".
    expect(td).toBe('0.12s');
  });

  test('auto-dismiss removes the toast after its durationMs', async ({ page }) => {
    await page.goto('/toast');
    await page.getByTestId('push-info').click();
    await expect(page.locator('[data-toast-id^="info-"]')).toHaveCount(1);
    // Push duration is 4000ms in the route; wait 4500ms for safety.
    await expect(page.locator('[data-toast-id^="info-"]')).toHaveCount(0, { timeout: 5000 });
  });

  test('Infinity-duration sticky toast does NOT auto-dismiss', async ({ page }) => {
    await page.goto('/toast');
    await page.getByTestId('push-sticky').click();
    await expect(page.locator('[data-toast-id="sticky"]')).toBeVisible();
    // Wait well past any plausible default; sticky should still be there.
    await page.waitForTimeout(5500);
    await expect(page.locator('[data-toast-id="sticky"]')).toBeVisible();
  });

  test('overflow drops the oldest toast (FIFO) — q-a is dropped, q-b/c/d survive', async ({
    page,
  }) => {
    await page.goto('/toast');
    await page.getByTestId('push-overflow').click();
    // Default stack-max is 3 → q-a should be dropped.
    await expect(page.locator('[data-toast-id="q-a"]')).toHaveCount(0);
    await expect(page.locator('[data-toast-id="q-b"]')).toHaveCount(1);
    await expect(page.locator('[data-toast-id="q-c"]')).toHaveCount(1);
    await expect(page.locator('[data-toast-id="q-d"]')).toHaveCount(1);
  });
});
