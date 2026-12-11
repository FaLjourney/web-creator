# Browser and device matrix

Used by `audit-frontend`, `frontend-auditor`, and `site-review`. Three viewport widths in one browser show the layout, not how the site behaves on the phones the visitors use. This file says which browsers and devices to check, how to imitate a weak phone, and what each check can and cannot prove.

## Start from the audience

The brief's **Main devices** answer decides the matrix. When the site already has analytics, use the top browsers and screen sizes from the last 90 days instead of guesses. Without data, use the defaults below.

## Default matrix

| Check | `quick` | `standard` | `full` |
|---|---|---|---|
| Widths 360, 768, 1280 px in Chromium | Yes | Yes | Yes |
| A low-end phone: 360 px, CPU slowed 4 times, slow network | Home page | Home page and the main conversion flow | All core flows |
| WebKit (the engine of Safari) at phone and desktop size | When available | Yes, when available | Yes |
| Firefox at desktop size | No | When available | Yes |
| A real phone (the user's own, or a cloud device service) | Optional | The main conversion flow | All core flows, one Android and one iPhone |
| 200% browser zoom and large system text | Home page | Key pages | Key pages and forms |
| Landscape phone | No | Pages with media or forms | Pages with media or forms |

"When available" means the browser tool or test runner on this machine has that engine installed. When it is missing, write "WebKit not checked: not installed" in the report. Do not report Safari as fine because Chromium was fine.

## Imitating a weak phone

In Chromium through Playwright, use a small phone preset and slow the CPU and network with the Chrome DevTools Protocol:

~~~ts
import { test, devices } from '@playwright/test';

test.use({ ...devices['Moto G4'] }); // 360 by 640, touch, mobile user agent

test('home page on a slow phone', async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8,
  });
  await page.goto('/');
  // then: the main action is visible and usable, no layout jumps, the menu opens
});
~~~

Lighthouse's mobile run also slows the CPU and network by simulation. Use both: Lighthouse for scores, the throttled browser for "can a person actually use the menu, form, and checkout".

What to watch on the slow phone:

- The main action is visible and tappable before scripts finish; nothing jumps under the finger.
- Menus, sliders, and scroll effects respond without long freezes. Heavy effects follow the reduced-motion and fallback rules in `scroll-motion.md` and `backgrounds.md`.
- Forms keep what was typed after a slow or failed request, and buttons cannot be pressed twice.
- Images are sized for the screen; the page does not download desktop images.

## Limits to state in reports

- **Emulation is not the device.** CPU slowing makes JavaScript slower, but it does not copy a real phone's GPU, memory pressure, or thermal throttling. A device preset copies size, pixel ratio, touch, and user agent, not the real browser.
- **WebKit in Playwright is not Safari on an iPhone.** It catches most layout and script differences; iOS-specific behaviour (the address bar changing height, `100vh`, date pickers, autofill) needs a real iPhone or a cloud device service.
- **Cloud device services** (for example BrowserStack or Sauce Labs) need an account the user signs up for. Do not suggest one for a `quick` site.

Every claim in the report names the browser, size, and throttling it came from, for example "checkout works at 360 px in Chromium with the CPU slowed 4 times; not checked on a real iPhone".

## Version notes

Last checked: 2026-12-11 with `@playwright/test` 1.63.0 and Chromium on Linux. The device presets `Moto G4` (360 by 640, Chromium), `Pixel 7`, `Galaxy A55`, `iPhone SE (3rd gen)` (WebKit), and `iPhone 15` exist in that version. `Emulation.setCPUThrottlingRate` and `Network.emulateNetworkConditions` ran on Chromium: a fixed JavaScript loop took 38 ms without slowing, 111 ms at rate 4, and 172 ms at rate 6. WebKit and Firefox were not installed in the test environment and were not run. Preset names change between versions; list them with `node -e "console.log(Object.keys(require('@playwright/test').devices))"`.
