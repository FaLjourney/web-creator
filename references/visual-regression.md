# Visual regression

Used by `build-page`, `site-review`, and `audit-frontend`. A visual regression test takes a screenshot of an approved page or component and fails when a later change makes it look different. It catches the change nobody meant to make: a spacing rule that moved every card, a font that stopped loading, a colour token that changed on one page.

## When to add it

- **Depth `standard` and `full`**, once the first page is approved in the `build-page` visual loop, and when the stack already uses Playwright Test (or the user agrees to add it as a dev dependency).
- Cover the pages that carry the business: home, the main conversion page (pricing, product, booking), the checkout or sign-up step, and one page per shared layout. Add a component screenshot for parts used everywhere (header, footer, product card, form field).
- Depth `quick`: skip it unless the user asks. The screenshots in the `build-page` loop are enough for a few static pages.

Visual tests do not replace looking at the page. They prove that an approved look did not change by accident; they say nothing about whether the look was good in the first place.

## Setup with Playwright Test

~~~ts
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  expect: {
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', threshold: 0.05 },
  },
  use: { baseURL: 'http://127.0.0.1:4173' },
  webServer: { command: '<the preview command from docs/stack.md>', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { ...devices['Moto G4'] } }, // 360 px wide
  ],
});
~~~

~~~ts
// tests/visual.spec.ts
import { test, expect } from '@playwright/test';

test('home page looks as approved', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-15T08:00:00Z'));
  await page.goto('/');
  await expect(page).toHaveScreenshot('home.png', { fullPage: true });
});

test('product card looks as approved', async ({ page }) => {
  await page.goto('/products');
  await expect(page.getByTestId('product-card').first()).toHaveScreenshot('product-card.png');
});
~~~

Run the visual tests against a production build served locally (the stack's preview command), not the dev server: dev servers add overlays and load code differently.

## Rules that keep the tests honest

- **Approve before you record.** The first run has no baseline: Playwright writes the screenshot and fails the test. Look at every new baseline image before committing it, the same as a design approval.
- **Update on purpose only.** `npx playwright test --update-snapshots` (or `-u`) rewrites every failing baseline. Run it only after a change was meant to alter the look, look at the new images, and say in the commit message which pages changed and why.
- **Freeze what moves.** Dates, clocks, countdowns, random content, and live data make every run different. Freeze time with `page.clock.setFixedTime(...)`, seed or stub data, and turn off carousels. Use `mask` only for things that cannot be frozen (a third-party embed, a map): the mask box follows the element's size, so masking text whose width changes still produces a diff.
- **Keep the tolerance tight.** Playwright's default colour `threshold` of 0.2 let a visible change of the main button colour through in our check; 0.05 caught it and still ignored a one-step colour difference. Avoid `maxDiffPixelRatio` on full pages: 1% of a 1280 by 800 screenshot is about 10,000 pixels, which let a card padding change from 16 to 24 px pass on desktop. Prefer component screenshots for small parts.
- **One machine type for baselines.** Screenshot file names include the project and the operating system (for example `home-phone-linux.png`), because fonts and anti-aliasing differ between systems. Create and check baselines where CI runs them (a Linux runner, or the official Playwright Docker image locally). A Windows or macOS baseline will not match a Linux run.
- **Commit the baselines** next to the test (`tests/visual.spec.ts-snapshots/`). Do not commit `test-results/`; it holds the actual, expected, and diff images of failed runs and belongs in `.gitignore`.

## Reading a failure

A failed run writes three images per test to `test-results/<test>/`: `-expected`, `-actual`, and `-diff` (changed pixels in red). The message also says when the size changed, for example "Expected an image 360px by 918px, received 360px by 966px", which usually means content got taller on phones. Show the user the expected and actual images side by side, say which change caused it, and ask whether it is wanted. Only then update the baseline or fix the code.

## In CI

Run the visual tests in the same workflow as the other tests, on pull requests. Upload `test-results/` as an artifact when the job fails so the diff images can be seen. Pin `@playwright/test` to one version in `package.json`: a new browser version can shift rendering by a few pixels, so update Playwright on its own pull request and refresh the baselines there.

## Version notes

Last checked: 2026-12-11 with `@playwright/test` 1.63.0 and its Chromium on Linux, on a small static page served by a local HTTP server. What ran: the first run wrote `home-desktop-linux.png` and `home-phone-linux.png` and failed as expected; repeat runs passed five times in a row with a frozen clock; a card padding change failed the phone screenshot (height 918 to 966 px); a main button colour change from `#2f5d50` to `#3f7d60` passed with the default threshold and failed with `threshold: 0.05`; a one-step colour change passed with 0.05; an unfrozen clock with a `mask` failed on desktop because the mask width changed. Firefox and WebKit were not installed in the test environment, so their baselines were not tried. Check option names against the current `toHaveScreenshot` documentation before writing tests.
