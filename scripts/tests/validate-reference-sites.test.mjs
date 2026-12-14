// Tests for scripts/validate-reference-sites.mjs (the "## Reference sites" record, references/inspo.md).
// Run: node --test scripts/tests/validate-reference-sites.test.mjs
// Each test writes a small project into a temporary folder; the site slugs are real rows of the vendored
// Inspo index, because the validator checks every site against it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checkReferenceSites } from '../validate-reference-sites.mjs';

const script = join(dirname(fileURLToPath(import.meta.url)), '..', 'validate-reference-sites.mjs');

const BRIEF = (value = 'on') => `# Brief: Teras Langit\n\n## Visual direction\n- Intended feel (3 words): quiet, exact, warm\n- Reference sites (Inspo archive): ${value}\n`;
const ASSETS = '## Asset registry\n\n```yaml\nassets:\n  - id: dome-photo-01\n    status: approved\n  - id: sky-calendar-2026\n    status: pending\n```\n';
const RECORD = `# Design system

## Reference sites
- Archive: Inspo snapshot 2026-12-13, query docs/reference-query.json
- Material first: dome-photo-01 (user photo, approved), sky-calendar-2026 (made for the project, pending)
- Coverage: 82 sites share education, culture, travel; 65% of the archive is commercial software and shops
- Screenshots: allowed by the user's yes on 2026-12-13

| Site | Role | Decision | Seen | Subject reason | Borrowed | Rejected | Not transferable |
|---|---|---|---|---|---|---|---|
| \`museum-wales\` | subject | Accepted | yes | A public institution that sells visits by date, like the observatory | The visit date picker sits in the first screen next to the main image | Its red brand bar and the news grid | Its archive of exhibition photos; the observatory has one dome photo and a sky calendar |
| \`lyft-com\` | subject | Rejected | no | Tagged travel, but it sells rides on demand, not an evening that is booked ahead | — | — | — |
| \`archigreendesigns-com\` | structure-only | Rejected | no | Its calm comes from finished interiors the observatory does not have | — | — | — |

- Scroll plan:
  - Sticks: the next clear-sky evening and its booking button stay at the top edge
  - Changes: the sky calendar darkens from dusk to night as the visitor scrolls the evening programme
  - Flows: the horizon line from the dome photo continues as the rule under each programme step
  - Hero to action: the hero names tonight's sky and the booking button books tonight
`;

function withProject(files, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-refs-'));
  try {
    const all = { 'docs/site-brief.md': BRIEF(), 'docs/content-assets.md': ASSETS, 'docs/design-system.md': RECORD, ...files };
    for (const [name, text] of Object.entries(all)) {
      if (text === null) continue;
      mkdirSync(dirname(join(dir, name)), { recursive: true });
      writeFileSync(join(dir, name), text);
    }
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const errors = (dir) => checkReferenceSites(dir).findings.filter((f) => f.level === 'ERROR').map((f) => f.message);

test('a complete record passes, from the module and the command line', () => {
  withProject({}, (dir) => {
    assert.deepEqual(errors(dir), []);
    const r = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /1 accepted reference/);
  });
});

test('the brief switch: on demands the record, off does not, anything else is an error', () => {
  withProject({ 'docs/design-system.md': '# Design system\n' }, (dir) => {
    assert.match(errors(dir).join('\n'), /turns Reference sites on but docs\/design-system\.md has no "## Reference sites" section/);
  });
  withProject({ 'docs/site-brief.md': BRIEF('off'), 'docs/design-system.md': '# Design system\n' }, (dir) => {
    assert.deepEqual(errors(dir), []);
    const r = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
    assert.equal(r.status, 2, 'nothing to check');
  });
  withProject({ 'docs/site-brief.md': BRIEF('yes please') }, (dir) => {
    assert.match(errors(dir).join('\n'), /value "yes please" is not on or off/);
  });
});

test('a skipped record needs a reason', () => {
  withProject({ 'docs/design-system.md': '# Design system\n\n## Reference sites\n- Skipped: no subject material is registered yet\n' }, (dir) => {
    assert.deepEqual(errors(dir), []);
  });
  withProject({ 'docs/design-system.md': '# Design system\n\n## Reference sites\n- Skipped:\n' }, (dir) => {
    assert.match(errors(dir).join('\n'), /skipped without a reason/);
  });
});

test('material comes first and must be registered', () => {
  withProject({ 'docs/design-system.md': RECORD.replace('sky-calendar-2026 (made', 'star-chart (made') }, (dir) => {
    assert.match(errors(dir).join('\n'), /material "star-chart" is not registered/);
  });
  withProject({ 'docs/design-system.md': RECORD.replace(/- Material first:.*\n/, '- Material first: none\n') }, (dir) => {
    assert.match(errors(dir).join('\n'), /no "- Material first:" line with asset IDs/);
  });
});

test('every candidate is decided with a subject reason, and an accepted one fills three columns', () => {
  withProject({ 'docs/design-system.md': RECORD.replace('| subject | Rejected | no | Tagged travel', '| subject | Maybe | no | Tagged travel') }, (dir) => {
    assert.match(errors(dir).join('\n'), /Decision "Maybe" for lyft-com is not Accepted or Rejected/);
  });
  withProject({ 'docs/design-system.md': RECORD.replace('| Its calm comes from finished interiors the observatory does not have |', '| — |') }, (dir) => {
    assert.match(errors(dir).join('\n'), /archigreendesigns-com has no subject reason/);
  });
  withProject({ 'docs/design-system.md': RECORD.replace(/\| Its archive of exhibition photos;[^|]*\|/, '| — |') }, (dir) => {
    assert.match(errors(dir).join('\n'), /accepted reference museum-wales has an empty "not transferable" column/);
  });
  withProject({ 'docs/design-system.md': RECORD.replace('`museum-wales`', '`teras-langit-dev`') }, (dir) => {
    assert.match(errors(dir).join('\n'), /site "teras-langit-dev" is not in the Inspo index/);
  });
  withProject({ 'docs/design-system.md': RECORD.replace('| Not transferable |', '|').replace('|---|---|---|---|---|---|---|---|', '|---|---|---|---|---|---|---|') }, (dir) => {
    assert.match(errors(dir).join('\n'), /no "not transferable" column/);
  });
});

test('an accepted reference needs all four scroll plan lines', () => {
  withProject({ 'docs/design-system.md': RECORD.replace(/- Scroll plan:[\s\S]*$/, '') }, (dir) => {
    assert.match(errors(dir).join('\n'), /no "- Scroll plan:" list/);
  });
  withProject({ 'docs/design-system.md': RECORD.replace(/  - Flows:.*\n/, '') }, (dir) => {
    assert.match(errors(dir).join('\n'), /the scroll plan has no "Flows:" line/);
  });
  withProject({ 'docs/design-system.md': RECORD.replace(/  - Sticks:.*\n/, '  - Sticks:\n') }, (dir) => {
    assert.match(errors(dir).join('\n'), /the scroll plan line "Sticks" is empty/);
  });
  // With every candidate rejected, no scroll plan is demanded by this record.
  const allRejected = RECORD.replace('| subject | Accepted |', '| subject | Rejected |').replace(/- Scroll plan:[\s\S]*$/, '');
  withProject({ 'docs/design-system.md': allRejected }, (dir) => {
    assert.deepEqual(errors(dir), []);
  });
});

test('a page of an indexed site may be named by its Inspo page slug', () => {
  withProject({ 'docs/design-system.md': RECORD.replace('`lyft-com`', '`lyft-com--rider`') }, (dir) => {
    assert.deepEqual(errors(dir), []);
  });
});

test('a decided record follows the switch, an accepted candidate was seen, and a seen screenshot names its permission (#58)', () => {
  // Accepted with the screenshot unseen.
  withProject({ 'docs/design-system.md': RECORD.replace('| subject | Accepted | yes |', '| subject | Accepted | no |') }, (dir) => {
    assert.match(errors(dir).join('\n'), /museum-wales is Accepted but its screenshot was not seen/);
  });
  withProject({ 'docs/design-system.md': RECORD.replace('| subject | Accepted | yes |', '| subject | Accepted | maybe |') }, (dir) => {
    assert.match(errors(dir).join('\n'), /Seen "maybe" for museum-wales is not yes or no/);
  });
  // A decided record while the switch is off, or missing (off by default).
  withProject({ 'docs/site-brief.md': BRIEF('off') }, (dir) => {
    assert.match(errors(dir).join('\n'), /the record decides candidates but the brief's "Reference sites \(Inspo archive\)" is "off"/);
  });
  withProject({ 'docs/site-brief.md': '# Brief: Teras Langit\n' }, (dir) => {
    assert.match(errors(dir).join('\n'), /is missing \(off by default\)/);
  });
  // A seen screenshot without a permission, or with one the contract does not give.
  withProject({ 'docs/design-system.md': RECORD.replace("- Screenshots: allowed by the user's yes on 2026-12-13\n", '') }, (dir) => {
    assert.match(errors(dir).join('\n'), /1 screenshot\(s\) marked seen, but the record does not say what allowed opening them/);
  });
  const autonomous = (network) => `${BRIEF()}\n## Execution\n- Mode: autonomous-preview\n${network ? `- Network: ${network}\n` : ''}`;
  const viaNetwork = RECORD.replace("allowed by the user's yes on 2026-12-13", 'allowed by the Network line');
  withProject({ 'docs/site-brief.md': autonomous(null), 'docs/design-system.md': viaNetwork }, (dir) => {
    assert.match(errors(dir).join('\n'), /the contract's Network line does not name inspomcp\.dev or /);
  });
  withProject({ 'docs/site-brief.md': autonomous(null) }, (dir) => {
    assert.match(errors(dir).join('\n'), /in autonomous-preview the fetch is allowed only by the contract's Network line/);
  });
  withProject({ 'docs/site-brief.md': autonomous('fetch: inspomcp.dev for reference screen pages; 0nme3pk5am3urwa9.public.blob.vercel-storage.com for reference screenshots'), 'docs/design-system.md': viaNetwork }, (dir) => {
    assert.deepEqual(errors(dir), []);
  });
  // Nothing seen: no permission needed, and every candidate is rejected.
  const unseen = RECORD.replace('| subject | Accepted | yes |', '| subject | Rejected | no |').replace("- Screenshots: allowed by the user's yes on 2026-12-13", '- Screenshots: not allowed');
  withProject({ 'docs/design-system.md': unseen }, (dir) => {
    assert.deepEqual(errors(dir), []);
  });
});
