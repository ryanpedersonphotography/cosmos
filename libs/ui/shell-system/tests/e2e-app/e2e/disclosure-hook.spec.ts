import { test, expect } from '@playwright/test';

/**
 * Phase 1.2 — `useDisclosure` end-to-end smoke.
 *
 * Drives the `/disclosure-hook` route to prove the hook's a11y-prop
 * bundling round-trips through a real browser: `aria-expanded` flips with
 * `open`, `aria-controls` matches the content's `id`, and the content's
 * `hidden` attribute tracks state.
 *
 * Phase 1.1 added the hook but deferred the e2e route to 1.2 (per the
 * roadmap) because a renderable consumer landed with `Reveal`.
 */

test.describe('useDisclosure — Phase 1.2 smoke', () => {
  test('trigger toggles aria-expanded and the content hidden attribute', async ({ page }) => {
    await page.goto('/disclosure-hook');
    const trigger = page.getByTestId('trigger');
    const content = page.getByTestId('content');

    // Initial state: closed.
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(content).toHaveAttribute('hidden', '');

    // Open.
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(content).not.toHaveAttribute('hidden', '');

    // Close.
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(content).toHaveAttribute('hidden', '');
  });

  test('trigger aria-controls matches content id', async ({ page }) => {
    await page.goto('/disclosure-hook');
    const trigger = page.getByTestId('trigger');
    const content = page.getByTestId('content');

    const controls = await trigger.getAttribute('aria-controls');
    const contentId = await content.getAttribute('id');
    expect(controls).not.toBeNull();
    expect(controls).toBe(contentId);
  });
});
