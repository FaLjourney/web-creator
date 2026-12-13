// Tests for evals/tools/responsive-check.mjs. The browser test runs only where Playwright and its Chromium are
// installed (the responsive-check job in CI installs them); the rest needs no browser.
// Run: node --test scripts/tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { redactUrl, screenshotName, checkUrls, loadPlaywright } from '../../evals/tools/responsive-check.mjs';

test('URLs are printed without query strings, and screenshot names are unique per URL', () => {
  assert.equal(redactUrl('https://preview.example.com/a?token=abc123#x'), 'https://preview.example.com/a?…');
  assert.equal(redactUrl('http://localhost:4321/#section'), 'http://localhost:4321/#…');
  assert.equal(redactUrl('http://localhost:4321/about'), 'http://localhost:4321/about');
  const a = screenshotName('https://site.test/p?token=one', 360);
  const b = screenshotName('https://site.test/p?token=two', 360);
  assert.notEqual(a, b);
  assert.doesNotMatch(a + b, /token|one|two/);
  assert.match(a, /^site\.test_p-[0-9a-f]{8}-360\.png$/);
});

test('a page that fails to open is a failure, and the page and the browser are still closed', async () => {
  const closed = { pages: 0, browser: 0 };
  const fakeChromium = {
    launch: async () => ({
      newPage: async () => ({
        on: () => {},
        goto: async () => { throw new Error('net::ERR_CONNECTION_REFUSED at http://127.0.0.1:9/?key=secret'); },
        close: async () => { closed.pages++; },
      }),
      close: async () => { closed.browser++; },
    }),
  };
  const rows = await checkUrls(fakeChromium, tmpdir(), ['http://127.0.0.1:9/?key=secret'], [360, 1280]);
  assert.equal(rows.length, 2);
  assert.deepEqual(closed, { pages: 2, browser: 1 });
  for (const r of rows) {
    assert.match(r.errors[0], /could not open the page/);
    assert.doesNotMatch(JSON.stringify(r), /secret/);
    assert.equal(r.screenshot, null);
  }
});

const playwright = loadPlaywright();
test('an HTTP 500 page fails and a plain page passes (browser)', { skip: !playwright && 'Playwright is not installed here' }, async (t) => {
  const server = createServer((req, res) => {
    const page = (status, body) => { res.writeHead(status, { 'content-type': 'text/html' }); res.end(`<!doctype html><meta name="viewport" content="width=device-width"><title>t</title>${body}`); };
    if (req.url.startsWith('/broken')) page(500, '<h1>Server error</h1>');
    else if (req.url.startsWith('/missing-image')) page(200, '<h1>Hi</h1><img src="/nope.png" alt="">');
    else if (req.url.startsWith('/ok')) page(200, '<h1>Hello</h1><p>Short text.</p>');
    else { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const out = mkdtempSync(join(tmpdir(), 'wc-responsive-'));
  try {
    const rows = await checkUrls(playwright.chromium, out, [`${base}/ok`, `${base}/broken?token=abc`, `${base}/missing-image`], [360]);
    const [ok, broken, missing] = rows;
    assert.deepEqual(ok.errors, [], JSON.stringify(ok));
    assert.ok(existsSync(ok.screenshot));
    assert.ok(broken.errors.some((e) => /^HTTP 500: http:\/\/127\.0\.0\.1:\d+\/broken\?…$/.test(e)), JSON.stringify(broken));
    assert.ok(missing.errors.some((e) => /^HTTP 404: .*\/nope\.png$/.test(e)), JSON.stringify(missing));
  } finally {
    server.close();
    rmSync(out, { recursive: true, force: true });
  }
});
