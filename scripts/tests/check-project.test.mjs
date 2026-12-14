// Tests for scripts/check-project.mjs. Run: node --test scripts/tests/*.test.mjs
// Each test writes a small fake website project into a temporary folder, breaks one
// thing, and checks that the script reports it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, statSync, rmSync, cpSync, symlinkSync, utimesSync } from 'node:fs';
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

// A valid Style direction record: the slugs are in the vendored StyleKit index, the two catalog
// directions differ in primary temperature, on at least three axes, and in family, and the
// no-catalog option is present.
const DESIGN = `# Design system

## Style direction
- Selected: \`natural-organic\`
- Snapshot: 2026-12-12 (151 of 151 annotated)
- Specification source: index-only
- Shortlist:
  - \`natural-organic\` — score 72 — warm material direction from timber, linen, and clay
  - \`japanese-fresh\` — score 68 — calm light direction with more air and less texture
  - none — derived from the studio timber and linen — ruled schedule lines as the visual system
- Ledger entry: \`natural-organic\` used 2026-12-12
- Artefact proof: the printed weekly schedule board at the studio door, with its day columns and class rows
  - Structural borrowings: (1) the page is ordered as the board is — days first, then what each class asks of a beginner — because that is how a visitor decides; (2) the trial-class booking sits in the schedule grid itself, the way a name is written into a board cell, instead of a separate form section
- Costume test: The earth tones and serif headings follow from the studio materials and the calm trial-class promise, not from the style name.

| Aspect | StyleKit | Project | Decision | Reason |
|---|---|---|---|---|
| Palette | Earth tones | Studio clay and linen colors | Changed | The real room colors win over the catalog palette |
| Typography | Serif display | Project serif for headings | Kept | It matches the printed studio schedule |
`;

function project(changes = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-project-'));
  const files = {
    'docs/site-brief.md': BRIEF,
    'docs/stack.md': STACK,
    'docs/design-system.md': DESIGN,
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

const OPS = `# Operations: Studio Napas

## Overview
- Production URL: https://studionapas.example

## Schedule
| Check | Every | How | Last done | Next due | Result and evidence |
|---|---|---|---|---|---|
| Uptime monitor | continuous | home page every 5 minutes | 2026-12-11 | continuous | test alert received |
| Lighthouse | month | scheduled workflow | 2026-12-11 | 2999-01-01 | accessibility 0.97 |

## Backups and restore
- The Git repository is the backup.

## Incident runbook
1. Confirm on a phone without Wi-Fi.
`;
const LIVE = BRIEF.replace('- [ ] Review', '- [x] Review').replace('- [ ] Deploy', '- [x] Deploy');
const AUDITS = { 'docs/audit/frontend-2026-12-10.md': '# Front-end audit\n', 'docs/audit/backend-2026-12-10.md': '# Back-end audit\n' };

test('a live site without docs/operations.md is a warning', () => {
  withProject({ 'docs/site-brief.md': LIVE, ...AUDITS }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /WARN docs\/site-brief\.md:\d+: Deploy is ticked but docs\/operations\.md is missing/);
  });
});

test('an overdue operations check is a warning, a future one is not', () => {
  const ops = OPS.replace('| 2999-01-01 |', '| 2000-01-31 |');
  withProject({ 'docs/site-brief.md': LIVE, ...AUDITS, 'docs/operations.md': ops }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /WARN docs\/operations\.md:\d+: "Lighthouse" was due on 2000-01-31/);
    assert.doesNotMatch(out, /Deploy is ticked but docs\/operations\.md is missing/);
  });
  withProject({ 'docs/site-brief.md': LIVE, ...AUDITS, 'docs/operations.md': OPS }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.doesNotMatch(out, /was due on/);
  });
});

test('an operations file without a Schedule section is an error', () => {
  withProject({ 'docs/operations.md': OPS.replace('## Schedule', '## Jadwal') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/operations\.md:1: no "## Schedule" section/);
  });
});

test('a backup file that Git does not ignore is an error', () => {
  withProject({ 'backups/data.sql': 'COPY public.orders FROM stdin;\n' }, (dir) => {
    spawnSync('git', ['init', '-q'], { cwd: dir });
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR backups\/data\.sql:1: a backup file is not ignored by Git/);
    writeFileSync(join(dir, '.gitignore'), 'node_modules/\nbackups/\n');
    const after = run(dir);
    assert.doesNotMatch(after.out, /backup file/);
  });
});

const FULL = BRIEF.replace('- Depth: quick (no accounts, no payments, no stored personal data)', '- Depth: full (accounts and payments)')
  .replace('| Payments | none |', '| Payments | Xendit |')
  .replace('- [x] Architecture: not needed', '- [x] Architecture');
const ARCH = `# Architecture: Studio Napas

## Build plan
| # | Item | Tag | Depends on | Done when | Status | Evidence |
|---|---|---|---|---|---|---|
| 1 | Home | page | - | builds | done | build passed |
`;

test('a full-depth architecture without a threats section is a warning', () => {
  withProject({ 'docs/site-brief.md': FULL, 'docs/architecture.md': ARCH }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /WARN docs\/architecture\.md:1: depth is full but there is no "## Threats and abuse" section/);
  });
  const withThreats = ARCH + '\n## Threats and abuse\n| Flow | Abuse | Likelihood | Impact | Control | Test |\n|---|---|---|---|---|---|\n| Sign-in | Credential stuffing | High | High | limits | 429 test |\n';
  withProject({ 'docs/site-brief.md': FULL, 'docs/architecture.md': withThreats }, (dir) => {
    assert.doesNotMatch(run(dir).out, /Threats and abuse/);
  });
});

test('a site that takes payments needs a reconciliation row in the schedule', () => {
  const brief = LIVE.replace('| Payments | none |', '| Payments | Xendit |');
  withProject({ 'docs/site-brief.md': brief, ...AUDITS, 'docs/operations.md': OPS }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /WARN docs\/operations\.md:\d+: the site takes payments but the Schedule has no "Payment reconciliation" row/);
  });
  const ops = OPS.replace('| Lighthouse |', '| Payment reconciliation | week | daily job report | 2026-12-11 | 2999-01-01 | 0 differences |\n| Lighthouse |');
  withProject({ 'docs/site-brief.md': brief, ...AUDITS, 'docs/operations.md': ops }, (dir) => {
    assert.doesNotMatch(run(dir).out, /Payment reconciliation/);
  });
  withProject({ 'docs/site-brief.md': LIVE, ...AUDITS, 'docs/operations.md': OPS }, (dir) => {
    assert.doesNotMatch(run(dir).out, /Payment reconciliation/);
  });
});

test('media from a host no document mentions is a warning, and lorem ipsum is reported', () => {
  const html = '<img src="https://images.unsplash.com/photo-123.jpg" alt="">\n<link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet">\n<p>Lorem ipsum dolor sit amet</p>\n';
  withProject({ 'index.html': html }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /WARN index\.html:1: media or fonts loaded from images\.unsplash\.com, which no project document mentions/);
    assert.match(out, /WARN index\.html:2: media or fonts loaded from fonts\.googleapis\.com/);
    assert.match(out, /WARN index\.html:3: lorem ipsum/);
  });
  const brief = BRIEF.replace('- Already available: schedule', '- Already available: schedule\n- External assets (asset, source, license, where used): hero photo (Unsplash, Unsplash License, home); heading font (Google Fonts, SIL Open Font License, all pages)');
  withProject({ 'docs/site-brief.md': brief, 'index.html': html }, (dir) => {
    assert.doesNotMatch(run(dir).out, /media or fonts loaded from/);
  });
});

const CONTENT = `# Content and assets

## Facts and claims

\`\`\`yaml
claims:
  - id: claim-trial-free
    kind: price
    text: "The first class is free."
    status: user-approved
    source: "The owner, brief interview"
    date: "2026-12-12"
    pages:
      - home
\`\`\`

## Voice
Calm.

## Page content plan
Home.

## Asset registry

\`\`\`yaml
version: 1
commercial_site: true
assets:
  - id: studio-photo-01
    kind: photo
    file: public/studio.webp
    purpose: evidence
    source: user
    license: user-owned
    alt: "The studio at sunrise"
    status: pending
\`\`\`

## Visual readiness
Photos only.

## Missing content
None.

## Production readiness
- [ ] Checked.
`;

test('a standard-depth project without docs/content-assets.md is a warning after the design system stage', () => {
  const brief = BRIEF.replace('- Depth: quick (no accounts, no payments, no stored personal data)', '- Depth: standard (a blog with a CMS)');
  withProject({ 'docs/site-brief.md': brief }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /WARN docs\/site-brief\.md:\d+: depth is standard but docs\/content-assets\.md is missing/);
  });
  withProject({ 'docs/site-brief.md': brief, 'docs/content-assets.md': CONTENT, 'public/studio.webp': 'x' }, (dir) => {
    assert.doesNotMatch(run(dir).out, /content-assets\.md is missing/);
  });
});

test('the content and assets checks run inside the project check', () => {
  withProject({ 'docs/content-assets.md': CONTENT, 'public/studio.webp': 'x' }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /INFO docs\/content-assets\.md:\d+: asset "studio-photo-01" is still pending/);
  });
  withProject({ 'docs/site-brief.md': LIVE, ...AUDITS, 'docs/operations.md': OPS, 'docs/content-assets.md': CONTENT, 'public/studio.webp': 'x' }, (dir) => {
    assert.match(run(dir).out, /WARN docs\/content-assets\.md:\d+: asset "studio-photo-01" is still pending/);
  });
  withProject({ 'docs/content-assets.md': CONTENT.replace('    source: user\n', '    source: licensed\n'), 'public/studio.webp': 'x' }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/content-assets\.md:\d+: asset "studio-photo-01" is licensed but used as evidence/);
  });
});

const refs = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'references');
const fenced = (file) => readFileSync(join(refs, file), 'utf8').match(/~~~markdown\n([\s\S]*?)\n~~~/)[1] + '\n';

test('the data migration and experiments checks run inside the project check, only when their documents exist', () => {
  withProject({}, (dir) => {
    assert.doesNotMatch(run(dir).out, /data-migration|experiments\.md/);
  });
  const migration = fenced('data-migration-template.md');
  withProject({ 'docs/data-migration.md': migration.replace('    unknown_status: quarantine\n    missing:\n', '    unknown_status: skip\n    missing:\n') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/data-migration\.md:\d+: entity "products" has no quarantine rule for unknown statuses/);
  });
  const experiments = fenced('experiments-template.md');
  withProject({ 'docs/experiments.md': experiments.replace('  events_verified: true\n', '  events_verified: false\n') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/experiments\.md:\d+: the eligibility gate fails \(events_verified\) but an experiment is running/);
  });
});

test('Deploy without Review is an error unless the user accepted the risk', () => {
  const deployed = BRIEF.replace('- [ ] Deploy', '- [x] Deploy');
  const ops = { 'docs/operations.md': null };
  withProject({ 'docs/site-brief.md': deployed, ...ops }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/site-brief\.md:\d+: Deploy is ticked but Review is not, and no accepted risk is recorded/);
  });
  const decision = '# Decisions\n\n## 2026-12-12: Release before the review is finished\n- Why: the opening is tomorrow\n- Alternative considered: wait one day\n- Documents changed: brief\n- Accepted risk: one open Critical finding in the contact form\n';
  withProject({ 'docs/site-brief.md': deployed, 'docs/decisions.md': decision, ...ops }, (dir) => {
    const { out } = run(dir);
    assert.doesNotMatch(out, /no accepted risk is recorded/);
    assert.match(out, /WARN docs\/site-brief\.md:\d+: Deploy is ticked but Review is not: the user accepted the risk/);
  });
});

test('Review cannot be ticked while the newest audit report has open Critical findings', () => {
  const reviewed = BRIEF.replace('- [ ] Review', '- [x] Review');
  const report = (n) => `# Audit\n\n## Summary\n- Open Critical findings: ${n}\n`;
  withProject({ 'docs/site-brief.md': reviewed, 'docs/audit/frontend-2026-12-12.md': report(1), 'docs/audit/backend-2026-12-12.md': report(0) }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/audit\/frontend-2026-12-12\.md:4: Review is ticked but the report still has 1 open Critical finding/);
  });
  withProject({ 'docs/site-brief.md': reviewed, 'docs/audit/frontend-2026-12-10.md': report(2), 'docs/audit/frontend-2026-12-12.md': report(0), 'docs/audit/backend-2026-12-12.md': report(0) }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
  });
  withProject({ 'docs/site-brief.md': reviewed, 'docs/audit/frontend-2026-12-12.md': '# Audit\n', 'docs/audit/backend-2026-12-12.md': report(0) }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /WARN docs\/audit\/frontend-2026-12-12\.md:1: the report has no "Open Critical findings/);
  });
});

test('parser edges: a duplicate Progress line, two reports of one day, and the plan checks run in full (#44)', () => {
  withProject({ 'docs/site-brief.md': BRIEF.replace('- [x] Scaffold', '- [x] Scaffold\n- [ ] Scaffold') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/site-brief\.md:\d+: Progress has two "Scaffold" lines/);
  });
  const reviewed = BRIEF.replace('- [ ] Review', '- [x] Review');
  const report = (n) => `# Audit\n\n## Summary\n- Open Critical findings: ${n}\n`;
  withProject({ 'docs/site-brief.md': reviewed, 'docs/audit/frontend-2026-12-12.md': report(1), 'docs/audit/frontend-2026-12-12-fixes.md': report(0), 'docs/audit/backend-2026-12-12.md': report(0) }, (dir) => {
    // The fixes report was written after the first one on the same day; a name sort would pick the first.
    const older = new Date('2026-12-12T08:00:00Z');
    utimesSync(join(dir, 'docs', 'audit', 'frontend-2026-12-12.md'), older, older);
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.doesNotMatch(out, /open Critical finding/);
  });
  const plan = readFileSync(join(dirname(script), '..', 'references', 'experience-plans', 'local-service.md'), 'utf8').replace('capability: motion-graphics', 'capability: motion-graphix');
  withProject({ 'docs/experience-plan.md': plan }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/experience-plan\.md:\d+: capability "motion-graphix" is not in the registry/);
  });
});

test('a valid Style direction section passes', () => {
  withProject({}, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.doesNotMatch(out, /Style direction|shortlist|brand-inspired|deviation/);
  });
});

test('a ticked Design system stage without a Style direction section is an error', () => {
  withProject({ 'docs/design-system.md': '# Design system\n' }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/design-system\.md:1: Design system is ticked but docs\/design-system\.md has no "## Style direction" section/);
  });
});

test('an unticked Design system stage does not demand a Style direction section', () => {
  const brief = BRIEF.replace('- [x] Design system', '- [ ] Design system').replace('- [x] Pages and features', '- [ ] Pages and features');
  withProject({ 'docs/site-brief.md': brief, 'docs/design-system.md': '# Design system\n' }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.doesNotMatch(out, /Style direction/);
  });
});

test('a one-line skip for a design source or an existing site passes, and a bare skip does not', () => {
  for (const line of ['Skipped: the design source is Figma, so the direction comes from the design.', 'Skipped: existing site, its identity is kept; the user did not ask for a new direction.']) {
    withProject({ 'docs/design-system.md': `# Design system\n\n## Style direction\n${line}\n` }, (dir) => {
      const { code, out } = run(dir);
      assert.equal(code, 0, out);
      assert.doesNotMatch(out, /Style direction/);
    });
  }
  withProject({ 'docs/design-system.md': '# Design system\n\n## Style direction\nSkipped.\n' }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /the Style direction section has no "- Selected:" line/);
  });
});

test('a selected or shortlist slug outside the StyleKit index is an error', () => {
  withProject({ 'docs/design-system.md': DESIGN.replace('- Selected: `natural-organic`', '- Selected: `not-a-style`') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/design-system\.md:\d+: selected slug "not-a-style" is not in the StyleKit index/);
  });
  withProject({ 'docs/design-system.md': DESIGN.replace('`japanese-fresh` — score 68', '`not-a-style` — score 68') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /shortlist slug "not-a-style" is not in the StyleKit index/);
  });
});

test('a brand-inspired selection needs the brief to allow and name it', () => {
  const design = DESIGN.replace('- Selected: `natural-organic`', '- Selected: `stripe-style`');
  // The default brief has no Brand-inspired styles field at all.
  withProject({ 'docs/design-system.md': design }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /selected style "stripe-style" is brand-inspired, but the brief does not allow brand-inspired styles/);
  });
  const notAllowed = BRIEF.replace('- Intended feel (3 words): calm, warm, simple', '- Intended feel (3 words): calm, warm, simple\n- Brand-inspired styles: not allowed');
  withProject({ 'docs/site-brief.md': notAllowed, 'docs/design-system.md': design }, (dir) => {
    assert.match(run(dir).out, /does not allow brand-inspired styles/);
  });
  const allowedOther = notAllowed.replace('not allowed', 'allowed: Apple Style');
  withProject({ 'docs/site-brief.md': allowedOther, 'docs/design-system.md': design }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /allowed names do not name it/);
  });
  const allowed = notAllowed.replace('not allowed', 'allowed: Stripe Style');
  // Allowed, but a brand look needs a Trademark row in the deviation table (#44).
  withProject({ 'docs/site-brief.md': allowed, 'docs/design-system.md': design }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /selected style "stripe-style" is brand-inspired, but the deviation table has no Trademark row/);
  });
  const withTrademark = design.trimEnd() + '\n| Trademark | Stripe gradients and wordmark | No logo, name, or signature gradient | Rejected | Only the general calm precision is kept; the brand identity is not |\n';
  withProject({ 'docs/site-brief.md': allowed, 'docs/design-system.md': withTrademark }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.doesNotMatch(out, /brand-inspired/);
  });
});

test('the selected slugs must sit in the right slot, and a selection outside the shortlist is flagged (#40)', () => {
  withProject({ 'docs/design-system.md': DESIGN.replace('- Selected: `natural-organic`', '- Selected: `bento-grid`') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /selected visual slug "bento-grid" is a layout style/);
  });
  withProject({ 'docs/design-system.md': DESIGN.replace('- Selected: `natural-organic`', '- Selected: `natural-organic` + `japanese-fresh` (layout)') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /selected layout slug "japanese-fresh" is a visual style, not a layout style/);
  });
  withProject({ 'docs/design-system.md': DESIGN.replace('- Selected: `natural-organic`', '- Selected: `natural-organic` + `bento-grid` (layout)') }, (dir) => {
    const { code, out } = run(dir);
    assert.doesNotMatch(out, /layout style|not in the shortlist/, out);
    assert.equal(code, 0, out);
  });
  withProject({ 'docs/design-system.md': DESIGN.replace('`natural-organic` — score 72', '`editorial` — score 72') }, (dir) => {
    const { out } = run(dir);
    assert.match(out, /WARN docs\/design-system\.md:\d+: selected slug "natural-organic" is not in the shortlist/);
    assert.doesNotMatch(out, /ERROR[^\n]*not in the shortlist/);
  });
});

test('a shortlist of near-identical directions is an error', () => {
  const design = DESIGN
    .replace('- Selected: `natural-organic`', '- Selected: `neo-brutalist`')
    .replace('`natural-organic` — score 72', '`neo-brutalist` — score 72')
    .replace('`japanese-fresh` — score 68', '`neo-brutalist-soft` — score 68');
  withProject({ 'docs/design-system.md': design }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /shortlist directions "neo-brutalist" and "neo-brutalist-soft" are not genuinely different: they share the family "neo-brutalist"/);
    // Found after a direction was chosen, the fix must not tell the agent to rewrite the comparison.
    assert.match(out, /if one was chosen already, keep the shortlist as it was compared and add "- Shortlist not compliant: <date>: <what was found>" instead of rewriting it/);
  });
});

test('a shortlist recorded as not compliant, with its reason, warns instead of failing; without a reason it fails', () => {
  const design = DESIGN
    .replace('- Selected: `natural-organic`', '- Selected: `neo-brutalist`')
    .replace('`natural-organic` — score 72', '`neo-brutalist` — score 72')
    .replace('`japanese-fresh` — score 68', '`neo-brutalist-soft` — score 68');
  const noneLine = '  - none — derived from the studio timber and linen — ruled schedule lines as the visual system\n';
  assert.ok(design.includes(noneLine));
  const recorded = design.replace(noneLine, `${noneLine}- Shortlist not compliant: 2026-12-13: found by the project check after the first page; neo-brutalist and neo-brutalist-soft share a family\n`);
  withProject({ 'docs/design-system.md': recorded }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /WARN docs\/design-system\.md:\d+: shortlist directions "neo-brutalist" and "neo-brutalist-soft" are not genuinely different: .*\(recorded as not compliant\)/);
    assert.doesNotMatch(out, /ERROR[^\n]*genuinely different/);
    // The none option above the line still counts, and the line does not end the section's other checks.
    assert.doesNotMatch(out, /no no-catalog \(none\) option/);
  });
  withProject({ 'docs/design-system.md': design.replace(noneLine, `${noneLine}- Shortlist not compliant:\n`) }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/design-system\.md:\d+: the "Shortlist not compliant" line gives no reason/);
    assert.match(out, /ERROR[^\n]*are not genuinely different/);
  });
});

test('a shortlist without the no-catalog option needs an omission reason', () => {
  const noneLine = '  - none — derived from the studio timber and linen — ruled schedule lines as the visual system\n';
  assert.ok(DESIGN.includes(noneLine));
  withProject({ 'docs/design-system.md': DESIGN.replace(noneLine, '') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /the shortlist has no no-catalog \(none\) option and no omission line/);
  });
  const omitted = DESIGN.replace(noneLine, '- No-catalog option omitted: the user explicitly asked for a catalog style\n');
  withProject({ 'docs/design-system.md': omitted }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
  });
});

test('a deviation table that keeps everything is a warning, and a missing table or ledger is an error', () => {
  withProject({ 'docs/design-system.md': DESIGN.replace('| Changed |', '| Kept |') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /WARN docs\/design-system\.md:\d+: every deviation row is Kept/);
  });
  const noTable = DESIGN.replace(/\n\| Aspect[\s\S]*$/, '\n');
  withProject({ 'docs/design-system.md': noTable }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /has no deviation table/);
  });
  withProject({ 'docs/design-system.md': DESIGN.replace('- Ledger entry: `natural-organic` used 2026-12-12\n', '') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /has no "- Ledger entry:" line/);
  });
  withProject({ 'docs/design-system.md': DESIGN.replace('| Changed |', '| Tweaked |') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /deviation Decision "Tweaked" is not Kept, Changed, or Rejected/);
  });
});

test('missing vendored StyleKit data is a clear error, not a crash', () => {
  // Copy the scripts without the references folder, so ../references/stylekit/ is absent.
  const plugin = mkdtempSync(join(tmpdir(), 'wc-nodata-'));
  try {
    cpSync(dirname(script), join(plugin, 'scripts'), { recursive: true });
    withProject({}, (dir) => {
      const r = spawnSync(process.execPath, [join(plugin, 'scripts', 'check-project.mjs'), dir], { encoding: 'utf8' });
      const out = r.stdout + r.stderr;
      assert.equal(r.status, 1, out);
      assert.match(out, /ERROR docs\/design-system\.md:\d+: StyleKit data is missing: references\/stylekit\/index\.md/);
      assert.match(out, /StyleKit data is missing: references\/stylekit\/annotations\.yaml/);
      assert.doesNotMatch(out, /at .*\.mjs:\d+/);
    });
  } finally { rmSync(plugin, { recursive: true, force: true }); }
});

test('the paper-costume gate demands artefact proof with two structural borrowings', () => {
  const proof = DESIGN.match(/- Artefact proof:[\s\S]*?- Costume test:/)[0].replace('- Costume test:', '');
  assert.ok(DESIGN.includes(proof));
  // No artefact proof at all (a record written before the gate existed fails the same way).
  withProject({ 'docs/design-system.md': DESIGN.replace(proof, '') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /has no "- Artefact proof:" line \(paper-costume gate\)/);
  });
  // Artefact named, but no structural borrowings line.
  const noBorrowings = DESIGN.replace(/ {2}- Structural borrowings:.*\n/, '');
  withProject({ 'docs/design-system.md': noBorrowings }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /Artefact proof has no "Structural borrowings:" line \(paper-costume gate\)/);
  });
  // Only one numbered borrowing.
  const oneBorrowing = DESIGN.replace(/; \(2\)[^-\n]*/, '');
  withProject({ 'docs/design-system.md': oneBorrowing }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /lists 1 structural borrowing\(s\); the paper-costume gate needs at least two/);
  });
});

test('Operate is optional in an older brief, but a ticked Operate needs docs/operations.md', () => {
  withProject({}, (dir) => {
    const { out } = run(dir);
    assert.doesNotMatch(out, /Progress has no "Operate" line/);
  });
  const operated = BRIEF.replace('- [ ] Deploy', '- [ ] Deploy\n- [x] Operate');
  withProject({ 'docs/site-brief.md': operated, 'docs/operations.md': null }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/site-brief\.md:\d+: Operate is ticked but docs\/operations\.md is missing/);
    assert.match(out, /WARN docs\/site-brief\.md:\d+: Operate is ticked but Deploy is not/);
  });
});

test('a symlink loop does not hang the scan and a link out of the project is not read (#34)', { skip: process.platform === 'win32' && 'symlinks need extra rights on Windows' }, () => {
  const outside = mkdtempSync(join(tmpdir(), 'wc-outside-'));
  writeFileSync(join(outside, 'secret.js'), 'const k = "sk_live_abcdefghijklmnop1234";\n// TODO(content): from outside\n');
  try {
    withProject({}, (dir) => {
      mkdirSync(join(dir, 'src'));
      symlinkSync(join(dir, 'src'), join(dir, 'src', 'loop'));
      symlinkSync(outside, join(dir, 'linked-outside'));
      const r = spawnSync(process.execPath, [script, dir], { encoding: 'utf8', timeout: 20_000 });
      assert.equal(r.error, undefined, 'the check did not finish');
      const out = r.stdout + r.stderr;
      assert.equal(r.status, 0, out);
      assert.doesNotMatch(out, /from outside|Stripe live secret key/);
    });
  } finally { rmSync(outside, { recursive: true, force: true }); }
});

test('a TODO excerpt masks a key, and an unknown option stops the check (#30, #34)', () => {
  withProject({ 'index.html': '<h1>Studio Napas</h1>\n<!-- TODO(content): use key sk_live_abcdefghijklmnop1234 later -->\n' }, (dir) => {
    const { out } = run(dir);
    assert.match(out, /TODO\(content\): use key sk_liv…\[redacted\]/);
    assert.doesNotMatch(out, /abcdefghijklmnop1234/);
    const r = spawnSync(process.execPath, [script, dir, '--jsno'], { encoding: 'utf8' });
    assert.equal(r.status, 3, r.stdout + r.stderr);
  });
});

test('the brief turning reference sites on demands the Reference sites record, and a valid one passes', () => {
  const briefOn = BRIEF
    .replace('- Already available: schedule', '- Already available: schedule (id: studio-schedule)')
    .replace('- Intended feel (3 words): calm, warm, simple', '- Intended feel (3 words): calm, warm, simple\n- Reference sites (Inspo archive): on');
  withProject({ 'docs/site-brief.md': briefOn }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/design-system\.md:1: the brief turns Reference sites on but docs\/design-system\.md has no "## Reference sites" section/);
  });
  const record = `${DESIGN}
## Reference sites
- Archive: Inspo snapshot 2026-12-13, query docs/reference-query.json
- Material first: studio-schedule
- Coverage: 13 sites share health; thin

| Site | Role | Decision | Seen | Subject reason | Borrowed | Rejected | Not transferable |
|---|---|---|---|---|---|---|---|
| \`lyft-com\` | subject | Rejected | no | It sells rides on demand; a breathing class is booked ahead by the week | — | — | — |
`;
  withProject({ 'docs/site-brief.md': briefOn, 'docs/design-system.md': record }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.doesNotMatch(out, /Reference sites|reference/);
  });
});

test('a brief that turns the StyleKit catalog off allows a one-line skip, and only then', () => {
  const skip = '# Design system\n\n## Style direction\n- Skipped: the brief turns the catalog off.\n';
  const briefOff = BRIEF.replace('- Intended feel (3 words): calm, warm, simple', '- Intended feel (3 words): calm, warm, simple\n- Catalog styles allowed / forbidden: off');
  withProject({ 'docs/site-brief.md': briefOff, 'docs/design-system.md': skip }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
  });
  withProject({ 'docs/design-system.md': skip }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /says the catalog is off, but the brief does not turn it off/);
  });
});

test('a fetched design.md names what allowed the fetch, and the contract must allow it (#58)', () => {
  const hash = 'a'.repeat(64);
  const fetched = (allowed, url = 'https://stylekit.top/styles/natural-organic/design.md') => DESIGN.replace('- Specification source: index-only',
    `- Specification source: design.md fetched\n- Fetched: ${url}, 2026-12-14, sha256 ${hash}, allowed by ${allowed}`);
  const contract = (network) => `\n## Execution\n- Mode: autonomous-preview\n${network ? `- Network: ${network}\n` : ''}`;
  const autonomousBrief = (network) => BRIEF.replace('\n## Progress', `${contract(network)}\n## Progress`);
  // Guided: the user's yes, with its date.
  withProject({ 'docs/design-system.md': fetched("the user's yes on 2026-12-14") }, (dir) => {
    assert.doesNotMatch(run(dir).out, /Fetched|fetch/i);
  });
  withProject({ 'docs/design-system.md': fetched('the Network line') }, (dir) => {
    assert.match(run(dir).out, /ERROR [^\n]*does not say it was allowed by the user's yes/);
  });
  // Autonomous: only the Network line, and it must name the host. A Companions line is never a fetch permission.
  withProject({ 'docs/site-brief.md': autonomousBrief(null), 'docs/design-system.md': fetched('the Network line') }, (dir) => {
    assert.match(run(dir).out, /ERROR [^\n]*the contract's Network line does not name stylekit\.top/);
  });
  withProject({ 'docs/site-brief.md': autonomousBrief('fetch: fonts.google.com for the chosen font files'), 'docs/design-system.md': fetched('the Network line') }, (dir) => {
    assert.match(run(dir).out, /ERROR [^\n]*does not name stylekit\.top/);
  });
  withProject({ 'docs/site-brief.md': autonomousBrief("fetch: stylekit.top for the chosen style's design.md"), 'docs/design-system.md': fetched('the Network line') }, (dir) => {
    assert.doesNotMatch(run(dir).out, /Fetched|does not name|allowed only by/);
  });
  withProject({ 'docs/site-brief.md': autonomousBrief("fetch: stylekit.top for the chosen style's design.md"), 'docs/design-system.md': fetched("the user's yes on 2026-12-14") }, (dir) => {
    assert.match(run(dir).out, /ERROR [^\n]*the fetch is allowed only by the contract's Network line/);
  });
  // The record and the line agree.
  withProject({ 'docs/design-system.md': DESIGN.replace('- Specification source: index-only', '- Specification source: design.md fetched') }, (dir) => {
    assert.match(run(dir).out, /ERROR [^\n]*design.md fetched but there is no "- Fetched:" line/);
  });
  withProject({ 'docs/design-system.md': fetched("the user's yes on 2026-12-14").replace('design.md fetched', 'index-only') }, (dir) => {
    assert.match(run(dir).out, /ERROR [^\n]*a "- Fetched:" line is recorded but Specification source is index-only/);
  });
  withProject({ 'docs/design-system.md': fetched("the user's yes on 2026-12-14").replace(`sha256 ${hash}`, 'sha256 abc') }, (dir) => {
    assert.match(run(dir).out, /ERROR [^\n]*does not give an https URL, a date, a sha256 hash/);
  });
});

test('official paths pass: every stack guide copied as docs/stack.md, and existing pages on a taken-over site (#57)', () => {
  const stacks = join(dirname(script), '..', 'references', 'stacks');
  const guides = readdirSync(stacks).filter((f) => f.endsWith('.md') && f !== 'README.md' && !f.startsWith('_'));
  assert.ok(guides.length >= 9, guides.join(', '));
  for (const g of guides) {
    withProject({ 'docs/stack.md': readFileSync(join(stacks, g), 'utf8') }, (dir) => {
      assert.doesNotMatch(run(dir).out, /Commands table has no/, `${g} copied as the project's stack contract`);
    });
  }
  // existing-site writes the routes it found with Status existing; they are not open work and need no Evidence.
  const taken = BRIEF.replace('| Home | / | Hero, schedule, prices | public | done | build passed; responsive-check 3/3 |',
    '| Home | / | Hero, schedule, prices | public | existing | |\n| Blog | /blog | Posts | public | existing | |\n| Promo | /promo | Offer | public | done | build passed; responsive-check 3/3 |');
  withProject({ 'docs/site-brief.md': taken }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.doesNotMatch(out, /not done|has no evidence/);
  });
  withProject({ 'docs/site-brief.md': taken.replace('| Blog | /blog | Posts | public | existing |', '| Blog | /blog | Posts | public | in progress |') }, (dir) => {
    assert.match(run(dir).out, /Pages and features is ticked but 1 item\(s\) are not done/);
  });
});

test('a value after a password or token label in the brief or the run log fails the routine check, and code is not scanned for it (#61)', () => {
  const value = 'Hunter2' + 'Kopi9Pagi4';
  withProject({ 'docs/site-brief.md': BRIEF.replace('- Photos come later', `- Photos come later\n- Admin password: ${value}`) }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/site-brief\.md:\d+: possible value after a password, token, secret, or key label/);
    assert.ok(!out.includes(value), 'the value must not be printed');
  });
  withProject({ 'docs/run-log.md': `# Run log\n\n- token=${value}\n` }, (dir) => {
    assert.match(run(dir).out, /ERROR docs\/run-log\.md:3: possible value after a password, token, secret, or key label/);
  });
  // In code the same shape is usually a reference to an environment variable, so only the key patterns apply there.
  withProject({ 'src/config.js': 'const token = process.env.API_TOKEN_2;\n' }, (dir) => {
    assert.doesNotMatch(run(dir).out, /value after a password/);
  });
});
