import { test, expect } from '@playwright/test';

/**
 * Phase 1.2 — `Reveal` end-to-end smoke for all 3 mount policies + the
 * reduced-motion contract.
 *
 * `/reveal-mount-policy` mounts three independent sections (lazy / always /
 * unmount). For each policy this spec drives the trigger and asserts the
 * DOM presence semantics that the unit test cannot fully prove (mount /
 * unmount lifecycle, computed-style proof of `var(--shell-dur-fast)`
 * substitution per `feedback_jsdom_css_variables.md`).
 */

test.describe('Reveal — mountPolicy semantics', () => {
  test('lazy: content absent before first open, mounted+hidden after first close', async ({
    page,
  }) => {
    await page.goto('/reveal-mount-policy');
    const trigger = page.getByTestId('trigger-lazy');
    // Before first open the content node is NOT in the DOM.
    await expect(page.getByTestId('content-lazy')).toHaveCount(0);

    await trigger.click();
    await expect(page.getByTestId('content-lazy')).toHaveCount(1);
    await expect(page.getByTestId('content-lazy')).toBeVisible();

    await trigger.click();
    // Mounted but hidden after close.
    await expect(page.getByTestId('content-lazy')).toHaveCount(1);
    await expect(page.getByTestId('content-lazy')).toBeHidden();
  });

  test('always: content present from first paint, toggles visibility', async ({ page }) => {
    await page.goto('/reveal-mount-policy');
    const content = page.getByTestId('content-always');
    await expect(content).toHaveCount(1);
    await expect(content).toBeHidden();

    await page.getByTestId('trigger-always').click();
    await expect(content).toBeVisible();

    await page.getByTestId('trigger-always').click();
    await expect(content).toBeHidden();
  });

  test('unmount: content is absent when closed, present when open', async ({ page }) => {
    await page.goto('/reveal-mount-policy');
    await expect(page.getByTestId('content-unmount')).toHaveCount(0);

    await page.getByTestId('trigger-unmount').click();
    await expect(page.getByTestId('content-unmount')).toHaveCount(1);

    await page.getByTestId('trigger-unmount').click();
    await expect(page.getByTestId('content-unmount')).toHaveCount(0);
  });
});

test.describe('Reveal — motion-token computed-style contract', () => {
  test('transitionDuration resolves to a non-zero value (var(--shell-dur-fast) ≈ 0.12s)', async ({
    page,
  }) => {
    // No reduced-motion emulation here — the default UA contract holds.
    await page.goto('/reveal-mount-policy');
    await page.getByTestId('trigger-always').click();
    const content = page.getByTestId('content-always');
    await expect(content).toBeVisible();

    const result = await page.evaluate(() => {
      const el = document.querySelector(
        '[data-testid="section-always"] > div, [data-testid="section-always"] div[style*="transition"]',
      ) as HTMLElement | null;
      // Walk to the actual Reveal wrapper — it's the child of section-always
      // that has a `style` attribute carrying transition-duration. Fallback
      // to any descendant that satisfies the predicate.
      const candidate =
        el ??
        (
          Array.from(document.querySelectorAll('[data-testid="section-always"] *')) as HTMLElement[]
        ).find((node) => node.style.transitionDuration);
      if (!candidate) return null;
      const cs = window.getComputedStyle(candidate);
      return { transitionDuration: cs.transitionDuration };
    });
    expect(result, 'Reveal wrapper found').not.toBeNull();
    if (result) {
      // `--shell-dur-fast: 0.12s` → computed style reports as `0.12s`.
      expect(result.transitionDuration).not.toBe('0s');
      // Loose match for the actual token value to catch drift if foundation
      // tokens ever change. (Per project rule, this phase does NOT modify
      // foundation tokens.)
      expect(['0.12s', '120ms']).toContain(result.transitionDuration);
    }
  });

  test('prefers-reduced-motion: reduce collapses transition-duration to 0s', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/reveal-mount-policy');
    await page.getByTestId('trigger-always').click();
    const content = page.getByTestId('content-always');
    await expect(content).toBeVisible();

    const transitionDuration = await page.evaluate(() => {
      const candidate = (
        Array.from(document.querySelectorAll('[data-testid="section-always"] *')) as HTMLElement[]
      ).find((node) => node.hasAttribute('style'));
      // With reduced motion, Reveal omits transition keys entirely — the
      // computed `transitionDuration` falls back to the UA default `0s`.
      const target = candidate ?? document.querySelector('[data-testid="content-always"]');
      if (!target) return null;
      return window.getComputedStyle(target as Element).transitionDuration;
    });
    expect(transitionDuration).toBe('0s');
  });
});
