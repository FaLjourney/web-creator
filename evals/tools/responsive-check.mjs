#!/usr/bin/env node
// Responsive and console check for eval runs (and for any site under test).
// Usage: node evals/tools/responsive-check.mjs <out-dir> <url> [url...]
// Needs Playwright in the project under test or installed globally (npm i -D playwright, then
// npx playwright install chromium). Read-only: it opens pages and writes screenshots to <out-dir> only.
// For each URL and each width (360, 768, 1280 px) it records horizontal overflow, page errors, console
// errors, and failed requests, and saves a full-page screenshot. Exit 1 if any check fails.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

// Resolve Playwright from the folder you run this in (the site under test), then from global packages.
function loadPlaywright() {
  const bases = [join(process.cwd(), 'noop.js')];
  try { bases.push(join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'noop.js')); } catch { /* npm missing */ }
  for (const base of bases) {
    try { return createRequire(base)('playwright'); } catch { /* try the next place */ }
  }
  console.error('Playwright not found. In the site folder run: npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}
const { chromium } = loadPlaywright();

const [outDir, ...urls] = process.argv.slice(2);
if (!outDir || !urls.length) {
  console.error('Usage: node evals/tools/responsive-check.mjs <out-dir> <url> [url...]');
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });
const widths = [360, 768, 1280];
const browser = await chromium.launch();
const rows = [];
for (const url of urls) {
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));
    await page.goto(url, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const name = `${url.replace(/^https?:\/\//, '').replace(/[^\w.-]+/g, '_')}-${width}.png`;
    await page.screenshot({ path: join(outDir, name), fullPage: true });
    rows.push({ url, width, overflow_px: Math.max(0, overflow), errors, screenshot: join(outDir, name) });
    await page.close();
  }
}
await browser.close();
let failed = 0;
for (const r of rows) {
  const ok = r.overflow_px === 0 && r.errors.length === 0;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${String(r.width).padStart(4)} px  overflow ${r.overflow_px} px  errors ${r.errors.length}  ${r.url}`);
  for (const e of r.errors) console.log(`        ${e}`);
}
console.log(`Summary: ${rows.length - failed}/${rows.length} passed. Screenshots in ${outDir}. Look at them; a pass here does not judge the design.`);
process.exit(failed ? 1 : 0);
