import { test, expect, type ConsoleMessage, type Page } from '@playwright/test';

/**
 * Phase 5c — corruption-recovery contract for `useStoryLayout`.
 *
 * The Phase 4 `useVersionedStorage` primitive is documented to fall back
 * to its `fallback` argument on any of:
 *   - corrupt JSON (`JSON.parse` throws)
 *   - malformed envelope (missing `version`, non-object root)
 *   - migrator returning `null`
 *
 * `useStoryLayout` wires `fallback = null` and `onMigrationFailure =
 * console.warn`. The host then falls back to the mode-derived
 * declarative `initialLayout` and the user sees a clean default
 * workspace rather than a crash.
 *
 * This spec proves:
 *   - corrupt JSON for one story does NOT crash the page
 *   - the workspace renders the fresh-state mode default
 *   - no console errors (only the documented warn) escape
 */

const KEY = (id: string) => `story.${id}.layout`;

async function setupConsoleCapture(page: Page) {
  const errors: string[] = [];
  const warns: string[] = [];
  const onMessage = (msg: ConsoleMessage) => {
    const type = msg.type();
    if (type === 'error') errors.push(msg.text());
    if (type === 'warning') warns.push(msg.text());
  };
  page.on('console', onMessage);
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  return { errors, warns };
}

test.describe('Phase 5c — corruption-recovery fallback', () => {
  test('malformed JSON for a story falls back to fresh state without crashing', async ({
    page,
  }) => {
    const { errors, warns } = await setupConsoleCapture(page);

    // Seed a deliberately broken payload for `lab-notebook` (the
    // default-active story so the corruption is observed on first load,
    // not only after a switcher click).
    await page.addInitScript(
      ({ key }) => {
        window.localStorage.setItem(key, '{this is not valid json}');
      },
      { key: KEY('lab-notebook') },
    );

    await page.goto('/story-persistence');

    // The Shell still booted, the toolbar is visible, the status bar
    // still names lab-notebook as the active story — the page is
    // alive.
    await expect(page.locator('.shell').first()).toBeVisible();
    await expect(page.getByLabel('Status').getByText('story: lab-notebook')).toBeVisible();
    await expect(page.getByTestId('story-switcher')).toBeVisible();

    // The fresh-state fallback rendered the default `makeDockLayout`
    // for draft mode + lab-notebook story — that's an editor tab and
    // an empty-panel tab.
    const tabs = page.locator('.dv-tabs-container .dv-tab');
    await expect(tabs.first()).toBeVisible();
    await expect(page.getByTestId('empty-panel')).toBeVisible();

    // No console.error escaped. The documented warn from
    // `onMigrationFailure` MAY show up; that's tolerated.
    expect(errors, errors.join('\n')).toEqual([]);
    // And the warn is the diagnostic we promised in the JSDoc — its
    // presence is non-load-bearing for the user contract, but if any
    // warn fired, it should be ours (i.e. mention the story key).
    if (warns.length > 0) {
      expect(warns.join('\n')).toContain('story.lab-notebook.layout');
    }
  });

  test('malformed envelope (missing version) falls back without crashing', async ({ page }) => {
    const { errors } = await setupConsoleCapture(page);

    await page.addInitScript(
      ({ key }) => {
        // Valid JSON but not a versioned envelope — the read-path
        // treats it as unversioned legacy (fromVersion=0), the
        // migrator discards (no v0 shape is adopted), and the read
        // falls back to `null`.
        window.localStorage.setItem(key, JSON.stringify({ foo: 'bar', not: 'an envelope' }));
      },
      { key: KEY('gilded-cage') },
    );

    await page.goto('/story-persistence');
    await page.getByTestId('story-switcher-gilded-cage').click();
    await expect(page.getByLabel('Status').getByText('story: gilded-cage')).toBeVisible();
    // Dock rendered the fresh draft layout for gilded-cage.
    const tabs = page.locator('.dv-tabs-container .dv-tab');
    await expect(tabs.first()).toBeVisible();
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('future-version envelope (v999) falls back without crashing', async ({ page }) => {
    const { errors } = await setupConsoleCapture(page);

    await page.addInitScript(
      ({ key }) => {
        // A version we can't read. The migrator's "future shape"
        // branch returns null, the hook discards, fresh state wins.
        window.localStorage.setItem(
          key,
          JSON.stringify({ version: 999, data: { whatever: true } }),
        );
      },
      { key: KEY('undelivered') },
    );

    await page.goto('/story-persistence');
    await page.getByTestId('story-switcher-undelivered').click();
    await expect(page.getByLabel('Status').getByText('story: undelivered')).toBeVisible();
    const tabs = page.locator('.dv-tabs-container .dv-tab');
    await expect(tabs.first()).toBeVisible();
    expect(errors, errors.join('\n')).toEqual([]);
  });
});
