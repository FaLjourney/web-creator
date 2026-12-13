#!/usr/bin/env node
// Responsive and console check for eval runs (and for any site under test).
// Usage: node evals/tools/responsive-check.mjs <out-dir> <url> [url...]
// Needs Playwright in the project under test or installed globally (npm i -D playwright, then
// npx playwright install chromium), and Node.js 20 or newer, which Playwright needs.
//
// What it does: it opens each URL in a headless Chromium like a visitor would, so the page's own scripts run
// and its requests are sent. Point it only at a local or preview site you control: a page that changes data
// when it loads will change it here too. It writes one full-page screenshot per URL and width to <out-dir> and
// nothing else. Playwright is loaded from the folder you run it in, then from the global packages, so run it in
// a project you trust.
// For each URL and each width (360, 768, 1280 px) it records horizontal overflow, page errors, console errors,
// failed requests, and responses with HTTP status 400 or higher (the page itself or anything it loads).
// URLs are printed without their query string and fragment, which can hold tokens.
// Exit codes: 0 = every check passed, 1 = a check failed, 2 = Playwright is missing or the usage is wrong.
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const WIDTHS = [360, 768, 1280];

// A URL as it may be printed: the query string and fragment are cut, because they can carry tokens.
export function redactUrl(url) {
  const s = String(url);
  const cut = s.search(/[?#]/);
  return cut < 0 ? s : `${s.slice(0, cut)}${s[cut] === '?' ? '?…' : '#…'}`;
}

// A file name per URL and width: readable from the host and path, unique by a hash of the whole URL, so two
// URLs that differ only in their query string never overwrite each other's screenshot.
export function screenshotName(url, width) {
  const readable = redactUrl(url).replace(/^https?:\/\//, '').replace(/[?#]…$/, '').replace(/[^\w.-]+/g, '_').slice(0, 80);
  const hash = createHash('sha256').update(String(url)).digest('hex').slice(0, 8);
  return `${readable}-${hash}-${width}.png`;
}

// Opens every URL at every width. The page and the browser are always closed, also when a page fails to load.
export async function checkUrls(chromium, outDir, urls, widths = WIDTHS) {
  const rows = [];
  const browser = await chromium.launch();
  try {
    for (const url of urls) {
      for (const width of widths) {
        const errors = [];
        const path = join(outDir, screenshotName(url, width));
        let screenshot = null;
        let overflow = 0;
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        try {
          page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
          page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
          page.on('requestfailed', (r) => errors.push(`request failed: ${redactUrl(r.url())}`));
          page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${redactUrl(r.url())}`); });
          const response = await page.goto(url, { waitUntil: 'networkidle' });
          if (!response) errors.push('no response for the page');
          overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          await page.screenshot({ path, fullPage: true });
          screenshot = path;
        } catch (e) {
          errors.push(`could not open the page: ${redactUrl(String(e?.message ?? e).split('\n')[0])}`);
        } finally {
          await page.close().catch(() => {});
        }
        rows.push({ url: redactUrl(url), width, overflow_px: Math.max(0, overflow), errors, screenshot });
      }
    }
  } finally {
    await browser.close();
  }
  return rows;
}

// Resolve Playwright from the folder you run this in (the site under test), then from global packages.
// Playwright needs Node.js 20 or newer and exits the process on older versions, so it is not loaded there.
export const NODE_OK = Number(process.versions.node.split('.')[0]) >= 20;
export function loadPlaywright() {
  if (!NODE_OK) return null;
  const bases = [join(process.cwd(), 'noop.js')];
  try { bases.push(join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'noop.js')); } catch { /* npm missing */ }
  for (const base of bases) {
    try { return createRequire(base)('playwright'); } catch { /* try the next place */ }
  }
  return null;
}

async function main() {
  const [outDir, ...urls] = process.argv.slice(2);
  if (!outDir || !urls.length) {
    console.error('Usage: node evals/tools/responsive-check.mjs <out-dir> <url> [url...]');
    return 2;
  }
  const playwright = loadPlaywright();
  if (!playwright) {
    console.error(NODE_OK ? 'Playwright not found. In the site folder run: npm i -D playwright && npx playwright install chromium' : `Playwright needs Node.js 20 or newer; this is ${process.version}.`);
    return 2;
  }
  mkdirSync(outDir, { recursive: true });
  const rows = await checkUrls(playwright.chromium, outDir, urls);
  let failed = 0;
  for (const r of rows) {
    const ok = r.overflow_px === 0 && r.errors.length === 0;
    if (!ok) failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${String(r.width).padStart(4)} px  overflow ${r.overflow_px} px  errors ${r.errors.length}  ${r.url}`);
    for (const e of r.errors) console.log(`        ${e}`);
  }
  console.log(`Summary: ${rows.length - failed}/${rows.length} passed. Screenshots in ${outDir}. Look at them; a pass here does not judge the design.`);
  return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await main();
}
