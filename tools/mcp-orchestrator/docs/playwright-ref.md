# Playwright 1.60 Reference

> Version: Playwright 1.60.x | TypeScript
> Cosmos context: E2E via `@nx/playwright`, config at `apps/world-builder-edition/playwright.smoke.config.ts`.
> Base URL: `http://localhost:4200` | Browser: Chromium | Timeout: 30s

---

## Test Structure

```ts
import { test, expect } from '@playwright/test';

test.describe('Feature Name', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display title', async ({ page }) => {
    await expect(page).toHaveTitle(/My App/);
  });

  test('should navigate', async ({ page }) => {
    await page.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL('/about');
  });
});

// Annotations
test.skip('skipped test', async ({ page }) => {});
test.fixme('known broken', async ({ page }) => {});
test.slow('needs extra time', async ({ page }) => {});
test('conditional skip', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'Firefox issue');
});
```

---

## Cosmos Playwright Config

```ts
// apps/world-builder-edition/playwright.smoke.config.ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './playwright',
  testMatch: 'smoke.spec.ts',
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:4200',
    headless: true,
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
});
```

### Running via NX

```bash
# Run e2e tests
pnpm nx e2e world-builder-edition-e2e

# Run smoke tests with specific config
pnpm nx run world-builder-edition:e2e --config=playwright.smoke.config.ts

# Direct playwright (from app directory)
npx playwright test --config=playwright.smoke.config.ts
```

---

## Locators (Preferred Methods)

```ts
// Role-based (best for accessibility)
page.getByRole('button', { name: 'Submit' });
page.getByRole('heading', { level: 1 });
page.getByRole('link', { name: /learn more/i });
page.getByRole('textbox', { name: 'Email' });
page.getByRole('checkbox', { name: 'Agree' });
page.getByRole('tab', { name: 'Settings' });
page.getByRole('dialog');

// Text
page.getByText('Welcome');
page.getByText(/welcome/i);         // Case-insensitive regex

// Label
page.getByLabel('Email');

// Placeholder
page.getByPlaceholder('Enter email');

// Alt text
page.getByAltText('Logo');

// Title attribute
page.getByTitle('Close');

// Test ID (escape hatch)
page.getByTestId('submit-btn');      // Matches data-testid by default

// CSS / XPath (last resort)
page.locator('.my-class');
page.locator('#my-id');
page.locator('div >> text=Hello');

// Chaining / filtering
page.getByRole('listitem').filter({ hasText: 'Product' });
page.getByRole('list').getByRole('listitem');
page.locator('.card').nth(2);
page.locator('.card').first();
page.locator('.card').last();
```

---

## Actions

```ts
// Click
await page.getByRole('button', { name: 'Submit' }).click();
await page.getByRole('button').dblclick();
await page.getByRole('button').click({ button: 'right' });

// Type
await page.getByRole('textbox').fill('Hello');         // Replace content
await page.getByRole('textbox').pressSequentially('Hi'); // Type char by char
await page.getByRole('textbox').clear();

// Keyboard
await page.keyboard.press('Enter');
await page.keyboard.press('Meta+a');

// Select
await page.getByRole('combobox').selectOption('option-value');
await page.getByRole('combobox').selectOption({ label: 'Option Text' });

// Checkbox / Radio
await page.getByRole('checkbox').check();
await page.getByRole('checkbox').uncheck();
await page.getByRole('checkbox').setChecked(true);

// Drag
await page.getByTestId('source').dragTo(page.getByTestId('target'));

// File upload
await page.getByRole('button', { name: 'Upload' }).setInputFiles('file.pdf');

// Hover
await page.getByRole('button').hover();

// Focus
await page.getByRole('textbox').focus();

// Wait
await page.waitForSelector('.loaded');
await page.waitForURL('/dashboard');
await page.waitForResponse('**/api/data');
await page.waitForLoadState('networkidle');
```

---

## Assertions (Auto-Retrying)

All `expect(locator)` assertions auto-retry until timeout.

### Locator Assertions

```ts
// Visibility
await expect(locator).toBeVisible();
await expect(locator).toBeHidden();
await expect(locator).toBeAttached();

// State
await expect(locator).toBeEnabled();
await expect(locator).toBeDisabled();
await expect(locator).toBeEditable();
await expect(locator).toBeFocused();
await expect(locator).toBeChecked();
await expect(locator).toBeInViewport();

// Content
await expect(locator).toHaveText('Exact text');
await expect(locator).toHaveText(/partial/i);
await expect(locator).toContainText('substring');
await expect(locator).toHaveValue('input value');
await expect(locator).toHaveValues(['a', 'b']);       // Multi-select

// Attributes / Properties
await expect(locator).toHaveAttribute('href', '/about');
await expect(locator).toHaveClass(/active/);
await expect(locator).toContainClass('my-class');     // v1.60
await expect(locator).toHaveId('main');
await expect(locator).toHaveCSS('color', 'rgb(0, 0, 0)');
await expect(locator).toHaveJSProperty('disabled', true);

// Accessibility
await expect(locator).toHaveRole('button');
await expect(locator).toHaveAccessibleName('Submit');
await expect(locator).toHaveAccessibleDescription('Submits the form');

// Count
await expect(page.getByRole('listitem')).toHaveCount(3);
```

### Page Assertions

```ts
await expect(page).toHaveTitle('My App');
await expect(page).toHaveTitle(/App/);
await expect(page).toHaveURL('http://localhost:4200/dashboard');
await expect(page).toHaveURL(/dashboard/);
```

### API Response Assertions

```ts
const response = await page.request.get('/api/health');
await expect(response).toBeOK();                      // Status 200-299
```

### Negation

```ts
await expect(locator).not.toBeVisible();
await expect(locator).not.toHaveText('error');
```

---

## Visual Comparison

### Screenshot Assertions

```ts
// Full page
await expect(page).toHaveScreenshot('homepage.png');

// Element
await expect(page.getByTestId('chart')).toHaveScreenshot('chart.png');

// With tolerance
await expect(page).toHaveScreenshot('page.png', {
  maxDiffPixels: 100,                // Max differing pixels
  maxDiffPixelRatio: 0.01,           // Max ratio of differing pixels
  threshold: 0.2,                     // Per-pixel threshold (0-1)
});

// Masking dynamic regions
await expect(page).toHaveScreenshot('page.png', {
  mask: [page.getByTestId('timestamp')],
});

// Animation handling
await expect(page).toHaveScreenshot('page.png', {
  animations: 'disabled',             // Freeze CSS animations
});
```

First run creates baseline snapshots in `__snapshots__/` directory.
Update baselines: `npx playwright test --update-snapshots`.

### ARIA Snapshots

```ts
await expect(page.getByRole('navigation')).toMatchAriaSnapshot(`
  - navigation:
    - link "Home"
    - link "About"
    - link "Contact"
`);
```

---

## Page Object Model

```ts
// page-objects/dashboard.page.ts
import { type Page, type Locator, expect } from '@playwright/test';

export class DashboardPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly addButton: Locator;
  readonly itemList: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { level: 1 });
    this.addButton = page.getByRole('button', { name: 'Add Item' });
    this.itemList = page.getByRole('list');
  }

  async goto() {
    await this.page.goto('/dashboard');
  }

  async addItem(name: string) {
    await this.addButton.click();
    await this.page.getByRole('textbox', { name: 'Item name' }).fill(name);
    await this.page.getByRole('button', { name: 'Save' }).click();
  }

  async expectItemCount(count: number) {
    await expect(this.itemList.getByRole('listitem')).toHaveCount(count);
  }
}

// In test
test('add an item', async ({ page }) => {
  const dashboard = new DashboardPage(page);
  await dashboard.goto();
  await dashboard.addItem('Test Item');
  await dashboard.expectItemCount(1);
});
```

---

## Accessibility Testing (@axe-core/playwright)

```ts
import AxeBuilder from '@axe-core/playwright';

test('should pass accessibility checks', async ({ page }) => {
  await page.goto('/');

  const results = await new AxeBuilder({ page })
    .include('#main-content')            // Scope to element
    .exclude('.known-issue')             // Skip known issues
    .withTags(['wcag2a', 'wcag2aa'])     // WCAG conformance level
    .analyze();

  expect(results.violations).toEqual([]);
});

// Specific rule checks
test('color contrast', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page })
    .withRules(['color-contrast'])
    .analyze();
  expect(results.violations).toEqual([]);
});
```

---

## Soft Assertions

```ts
// Don't stop on first failure — collect all failures
test('multiple checks', async ({ page }) => {
  await page.goto('/');
  await expect.soft(page.getByTestId('status')).toHaveText('Ready');
  await expect.soft(page.getByTestId('count')).toHaveText('0');
  // Test continues even if first assertion fails
});
```

---

## Useful Config Options

```ts
export default defineConfig({
  testDir: './tests',
  timeout: 30_000,                      // Per-test timeout
  expect: {
    timeout: 5_000,                     // Assertion timeout
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.01,
    },
  },
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:4200',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
    video: 'on-first-retry',
  },
  webServer: {
    command: 'pnpm nx serve world-builder-edition',
    url: 'http://localhost:4200',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
```

---

## @nx/playwright Integration

```json
// project.json
{
  "targets": {
    "e2e": {
      "executor": "@nx/playwright:playwright",
      "options": {
        "config": "playwright.config.ts"
      }
    }
  }
}
```

```bash
pnpm nx e2e my-app-e2e                      # Run all e2e tests
pnpm nx e2e my-app-e2e --grep "smoke"       # Filter by name
pnpm nx e2e my-app-e2e --headed             # Show browser
pnpm nx e2e my-app-e2e --debug              # Debug mode
pnpm nx e2e my-app-e2e --update-snapshots   # Update baselines
```

---

## v1.60 Highlights

- **Pseudo-element CSS assertions**: Read computed styles from `::before`/`::after`
- **`toContainClass()`**: Assert CSS class presence (string or regex)
- **`toMatchAriaSnapshot()`**: Assert accessible tree structure
- **Improved `toHaveScreenshot()`**: Better animation handling, faster comparison
