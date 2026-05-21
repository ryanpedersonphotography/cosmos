import { test, expect } from '@playwright/test';

/**
 * Phase 1.6 — `useTooltip` + `<Tooltip>` end-to-end smoke.
 *
 * Drives the `/tooltip` route. The route mounts one trigger button + a
 * `<Tooltip>` outlet with short-but-non-zero hover delays (100/50ms) so
 * the spec can exercise both the immediate-on-focus and delayed-on-hover
 * paths without sitting on production-default timings.
 *
 * Real-browser proofs (jsdom can't):
 *   - `getComputedStyle().transitionDuration` resolves `var(--shell-dur-fast)`;
 *   - real layout math (getBoundingClientRect against actual rendering).
 */

test.describe('useTooltip — Phase 1.6 outlet smoke', () => {
  test('focus opens the tooltip immediately; blur closes it', async ({ page }) => {
    await page.goto('/tooltip');
    const trigger = page.getByTestId('tooltip-trigger');
    await trigger.focus();
    await expect(page.getByTestId('tooltip-open-state')).toHaveText('open=true');
    await expect(page.getByTestId('shell-tooltip')).toBeVisible();
    await trigger.blur();
    await expect(page.getByTestId('tooltip-open-state')).toHaveText('open=false');
  });

  test('hover opens after show-delay; mouseleave closes after hide-delay', async ({ page }) => {
    await page.goto('/tooltip');
    const trigger = page.getByTestId('tooltip-trigger');
    await trigger.hover();
    // showDelayMs = 100 in the route — wait a bit longer to ride past it.
    await expect(page.getByTestId('shell-tooltip')).toBeVisible({ timeout: 1000 });
    // Move the mouse off the trigger to a safe coordinate.
    await page.mouse.move(1, 1);
    await expect(page.getByTestId('shell-tooltip')).toHaveCount(0, { timeout: 1000 });
  });

  test("aria-describedby on trigger matches the tooltip outlet's id", async ({ page }) => {
    await page.goto('/tooltip');
    const trigger = page.getByTestId('tooltip-trigger');
    await trigger.focus();
    const outlet = page.getByTestId('shell-tooltip');
    await expect(outlet).toBeVisible();
    const triggerDescribedBy = await trigger.getAttribute('aria-describedby');
    const outletId = await outlet.getAttribute('id');
    expect(triggerDescribedBy).toBeTruthy();
    expect(triggerDescribedBy).toBe(outletId);
  });

  test('Escape dismisses an open tooltip (A18 chosen semantics)', async ({ page }) => {
    await page.goto('/tooltip');
    const trigger = page.getByTestId('tooltip-trigger');
    await trigger.focus();
    await expect(page.getByTestId('shell-tooltip')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('shell-tooltip')).toHaveCount(0);
  });

  test("placement='top' positions the tooltip above the trigger", async ({ page }) => {
    await page.goto('/tooltip');
    const trigger = page.getByTestId('tooltip-trigger');
    await trigger.focus();
    const outlet = page.getByTestId('shell-tooltip');
    await expect(outlet).toBeVisible();
    const triggerBox = await trigger.boundingBox();
    const outletBox = await outlet.boundingBox();
    expect(triggerBox && outletBox).toBeTruthy();
    if (!triggerBox || !outletBox) return;
    // The tooltip's bottom edge sits above the trigger's top edge (with
    // the 8px offset on top). Allow 1px of rounding slack.
    expect(outletBox.y + outletBox.height).toBeLessThanOrEqual(triggerBox.y);
  });

  test('transitionDuration resolves --shell-dur-fast to a concrete browser value', async ({
    page,
  }) => {
    await page.goto('/tooltip');
    await page.getByTestId('tooltip-trigger').focus();
    const outlet = page.getByTestId('shell-tooltip');
    await expect(outlet).toBeVisible();
    const td = await outlet.evaluate((el) => window.getComputedStyle(el).transitionDuration);
    // foundation.json declares dur-fast as 0.12s — browser normalizes to "0.12s".
    expect(td).toBe('0.12s');
  });
});
