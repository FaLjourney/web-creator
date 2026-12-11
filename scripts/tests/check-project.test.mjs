// Tests for scripts/check-project.mjs. Run: node --test scripts/tests/*.test.mjs
// Each test writes a small fake website project into a temporary folder, breaks one
// thing, and checks that the script reports it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const script = join(dirname(fileURLToPath(import.meta.url)), '..', 'check-project.mjs');

const BRIEF = `# Brief: Studio Napas

## Profile
- Main profile: landing page
- Parts from other profiles: none
- Scope: MVP
- Depth: quick (no accounts, no payments, no stored personal data)

## Goal
- Main goal: trial class sign-ups

## Audience
- Who: office workers

## User roles (when there is sign-in)
None.

## Sitemap
| Page | Path | Main content | Roles with access | Status | Evidence |
|---|---|---|---|---|---|
| Home | / | Hero, schedule, prices | public | done | build passed; responsive-check 3/3 |

## Features
- MVP: WhatsApp button

## Content and assets
- Already available: schedule

## Visual direction
- Intended feel (3 words): calm, warm, simple

## Design source
- Source: code directly

## 3D elements
(none)

## Stack (chosen with the user; details in docs/stack.md)
| Layer | Choice | Chosen by user or recommended |
|---|---|---|
| Web framework | Static HTML | recommended |
| Sign-in | none | recommended |
| Payments | none | recommended |

## Other integrations
- Domain: later

## Assumptions
- Photos come later

## Progress
- [x] Brief
- [x] Architecture: not needed
- [x] Scaffold
- [x] Design system
- [x] Pages and features
- [ ] Review
- [ ] Deploy
`;

const STACK = `# Stack: Static HTML

## Identity
- Language and version: HTML

## Commands
| Purpose | Command |
|---|---|
| Dev server | \`npx serve .\` |
| Production build | None; the folder is the output |
| Test | Manual check in the browser |

## Folder structure
| Content | Location |
|---|---|
| Pages | \`/\` |

## Deploy
Static host. See [the brief](site-brief.md).
`;

function project(changes = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-project-'));
  const files = {
    'docs/site-brief.md': BRIEF,
    'docs/stack.md': STACK,
    'docs/design-system.md': '# Design system\n',
    'index.html': '<h1>Studio Napas</h1>\n<!-- TODO(content): real photo of the studio -->\n',
    'CLAUDE.md': '# Studio Napas\n',
    '.gitignore': 'node_modules/\n',
    ...changes,
  };
  for (const [name, text] of Object.entries(files)) {
    if (text === null) continue;
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}
function run(dir) {
  const r = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}
function withProject(changes, fn) {
  const dir = project(changes);
  try { fn(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('a complete quick-depth project passes and lists TODO(content)', () => {
  withProject({}, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /INFO index\.html:2: TODO\(content\)/);
    assert.match(out, /0 error\(s\)/);
  });
});

test('a folder without docs/site-brief.md exits with 2', () => {
  withProject({ 'docs/site-brief.md': null }, (dir) => {
    assert.equal(run(dir).code, 2);
  });
});

test('a translated brief heading is reported', () => {
  withProject({ 'docs/site-brief.md': BRIEF.replace('## Audience', '## Audiens') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /heading "## Audience" is missing/);
    assert.match(out, /unknown heading "## Audiens"/);
  });
});

test('a done page without evidence is reported', () => {
  withProject({ 'docs/site-brief.md': BRIEF.replace('build passed; responsive-check 3/3', ' ') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /"Home" is done but has no evidence/);
  });
});

test('a ticked stage with unfinished items is reported', () => {
  const brief = BRIEF.replace('| public | done |', '| public | in progress |');
  withProject({ 'docs/site-brief.md': brief }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /Pages and features is ticked but 1 item\(s\) are not done/);
  });
});

test('a committed-looking key is reported without printing its value', () => {
  const key = 'sk_live_' + 'A1b2C3d4E5f6G7h8I9j0';
  withProject({ 'src/pay.js': `const key = "${key}";\n` }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /possible Stripe live secret key: sk_live_\.\.\./);
    assert.ok(!out.includes(key), 'the full key must not be printed');
  });
});

test('a ticked Scaffold without CLAUDE.md is reported', () => {
  withProject({ 'CLAUDE.md': null }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /Scaffold is ticked but CLAUDE\.md is missing/);
    assert.match(out, /WARN docs\/site-brief\.md:\d+: Scaffold is ticked but the folder is not a Git repository/);
  });
});

test('a legacy Supabase service_role JWT is reported, an anon JWT is not', () => {
  const jwt = (role) => ['{"alg":"HS256","typ":"JWT"}', JSON.stringify({ iss: 'supabase', role })]
    .map((p) => Buffer.from(p).toString('base64url')).join('.') + '.c2lnbmF0dXJlLXBsYWNlaG9sZGVy';
  const service = jwt('service_role');
  withProject({ 'src/db.js': `const a = "${jwt('anon')}";\nconst s = "${service}";\n` }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /src\/db\.js:2: possible Supabase service_role key \(legacy JWT\): eyJhbGci\.\.\./);
    assert.doesNotMatch(out, /src\/db\.js:1:/);
    assert.ok(!out.includes(service), 'the full key must not be printed');
  });
});

test('payments with a quick depth is a warning', () => {
  withProject({ 'docs/site-brief.md': BRIEF.replace('| Payments | none |', '| Payments | Xendit |') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /WARN docs\/site-brief\.md:\d+: depth is quick but the payments layer is "Xendit"/);
  });
});

test('a broken link in a project document is reported', () => {
  withProject({ 'docs/stack.md': STACK.replace('(site-brief.md)', '(brief.md)') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /broken link: brief\.md/);
  });
});

test('a malformed link is reported, and links in a longer fence are skipped', () => {
  const doc = '# Notes\n\n````markdown\n```\n[example](missing.md)\n```\n````\n\n[budget](100%.md)\n';
  withProject({ 'docs/notes.md': doc }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.doesNotMatch(out, /missing\.md/);
    assert.match(out, /docs\/notes\.md:9: malformed link: 100%\.md/);
  });
});

test('the script changes no files', () => {
  withProject({ 'docs/site-brief.md': BRIEF.replace('## Audience', '## Audiens') }, (dir) => {
    const snapshot = () => {
      const out = [];
      const walk = (d) => readdirSync(d).forEach((n) => {
        const p = join(d, n);
        const st = statSync(p);
        if (st.isDirectory()) walk(p); else out.push(`${p} ${st.mtimeMs} ${readFileSync(p, 'utf8').length}`);
      });
      walk(dir);
      return out.sort().join('\n');
    };
    const before = snapshot();
    run(dir);
    assert.equal(snapshot(), before);
  });
});
