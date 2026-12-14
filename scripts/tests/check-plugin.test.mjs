// Tests for scripts/check-plugin.mjs. Run: node --test scripts/tests/*.test.mjs
// Each test copies the repository into a temporary folder, breaks one thing, and
// checks that the script reports it. The real repository is never changed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, renameSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const script = join(repo, 'scripts', 'check-plugin.mjs');
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

function run(dir) {
  const r = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}
function edit(dir, file, from, to) {
  const p = join(dir, file);
  const text = readFileSync(p, 'utf8');
  assert.ok(text.includes(from), `fixture text not found in ${file}`);
  writeFileSync(p, text.replace(from, to));
}
// Copy the repository, let the test change the copy, and always remove the copy afterwards.
function withCopy(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-check-'));
  try {
    cpSync(repo, dir, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('the repository itself passes', () => {
  const r = run(repo);
  assert.equal(r.code, 0, r.out);
});

test('a folder without a plugin manifest exits 2', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wc-empty-'));
  try {
    assert.equal(run(dir).code, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('reports a skill description without a Not for clause', () => withCopy((dir) => {
  const p = join(dir, 'skills', 'deploy', 'SKILL.md');
  writeFileSync(p, readFileSync(p, 'utf8').replace(/ Not for [^\n]*/, ''));
  const r = run(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /skills\/deploy\/SKILL\.md:3: description has no "Not for/);
}));

test('reads a description written as a YAML block scalar', () => withCopy((dir) => {
  const p = join(dir, 'skills', 'deploy', 'SKILL.md');
  const text = readFileSync(p, 'utf8');
  const line = text.match(/^description: (.*)$/m)[1];
  writeFileSync(p, text.replace(`description: ${line}`, `description: >\n  ${line}`));
  const r = run(dir);
  assert.equal(r.code, 0, r.out);
}));

test('reports a missing Gotchas section', () => withCopy((dir) => {
  edit(dir, 'skills/scaffold/SKILL.md', '## Gotchas', '## Notes');
  assert.match(run(dir).out, /scaffold\/SKILL\.md:1: no "## Gotchas" section/);
}));

test('reports broken links, missing anchors, and missing plugin files', () => withCopy((dir) => {
  edit(dir, 'README.md', '(docs/user-guide.md#1-install)', '(docs/user-guide.md#99-install)');
  edit(dir, 'README.md', '[LICENSE](LICENSE)', '[LICENSE](LICENCE)');
  edit(dir, 'skills/build-page/SKILL.md', '${CLAUDE_PLUGIN_ROOT}/references/lean-code.md', '${CLAUDE_PLUGIN_ROOT}/references/lean.md');
  const r = run(dir);
  assert.match(r.out, /missing anchor: docs\/user-guide\.md#99-install/);
  assert.match(r.out, /broken link: LICENCE/);
  assert.match(r.out, /missing plugin file: \$\{CLAUDE_PLUGIN_ROOT\}\/references\/lean\.md/);
}));

test('handles root-relative links, encoded anchors, and malformed percent signs', () => withCopy((dir) => {
  writeFileSync(join(dir, 'docs', 'cafe.md'), '# Café\n\nSee [the license](/LICENSE) and [the heading](#caf%C3%A9).\n\nAlso [notes](100%.md).\n');
  const r = run(dir);
  assert.equal(r.code, 1, r.out);
  assert.doesNotMatch(r.out, /\/LICENSE/);
  assert.doesNotMatch(r.out, /caf%C3%A9/);
  assert.match(r.out, /docs\/cafe\.md:5: malformed link: 100%\.md/);
}));

test('skips links inside a longer code fence', () => withCopy((dir) => {
  writeFileSync(join(dir, 'docs', 'fence.md'), '# Fence\n\n````markdown\n```\n[example](missing-example.md)\n```\n````\n\n[real](missing-real.md)\n');
  const r = run(dir);
  assert.doesNotMatch(r.out, /missing-example\.md/);
  assert.match(r.out, /docs\/fence\.md:9: broken link: missing-real\.md/);
}));

test('reports a missing README section once', () => withCopy((dir) => {
  edit(dir, 'README.md', '## What is in the plugin', '## Contents of the plugin');
  const r = run(dir);
  assert.equal(r.out.match(/section "## What is in the plugin" not found/g)?.length, 1, r.out);
}));

test('reports inventories that drift from the files', () => withCopy((dir) => {
  const count = readdirSync(join(dir, 'skills')).filter((d) => existsSync(join(dir, 'skills', d, 'SKILL.md'))).length;
  renameSync(join(dir, 'references', 'profiles', 'blog.md'), join(dir, 'references', 'profiles', 'news.md'));
  edit(dir, 'docs/user-guide.md', `all ${WORDS[count]} skills`, `all ${WORDS[count - 1]} skills`);
  const r = run(dir);
  assert.match(r.out, /profile "news\.md" exists but is not listed/);
  assert.match(r.out, /profile "blog\.md" is listed but does not exist/);
  assert.match(r.out, new RegExp(`says "all ${WORDS[count - 1]} skills" but there are ${count} skills`));
}));

test('reports a module file that the module list does not name', () => withCopy((dir) => {
  renameSync(join(dir, 'references', 'modules', 'search.md'), join(dir, 'references', 'modules', 'find.md'));
  const r = run(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /module "find\.md" exists but is not listed/);
  assert.match(r.out, /module "search\.md" is listed but does not exist/);
}));

test('an auditor with a tool that can change files is reported', () => withCopy((dir) => {
  edit(dir, 'agents/backend-auditor.md', 'tools: Read, Grep, Glob', 'tools: Read, Grep, Glob, Bash');
  const r = run(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /auditor has tools that can change things: Bash/);
}));

test('a file read from disk may not use ${CLAUDE_PLUGIN_ROOT}, and <plugin>/ needs its note and a real path', () => withCopy((dir) => {
  edit(dir, 'references/lean-code.md', '\n', '\nSee `${CLAUDE_PLUGIN_ROOT}/references/privacy.md`.\n');
  edit(dir, 'references/privacy.md', 'In this file, `<plugin>` is the web-creator plugin folder', 'In this file, the plugin folder is the folder');
  edit(dir, 'references/operations.md', '<plugin>/references/', '<plugin>/reference/');
  const r = run(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /references\/lean-code\.md:\d+: \$\{CLAUDE_PLUGIN_ROOT\} in a file that is read from disk/);
  assert.match(r.out, /references\/privacy\.md:1: uses <plugin>\/ without saying what it means/);
  assert.match(r.out, /references\/operations\.md:\d+: missing plugin file: <plugin>\/reference\//);
}));

test('a plugin script path without quotes is reported, also inside a code block', () => withCopy((dir) => {
  edit(dir, 'skills/data-migration/SKILL.md', 'node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-data-migration.mjs"', 'node ${CLAUDE_PLUGIN_ROOT}/scripts/validate-data-migration.mjs');
  const r = run(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /skills\/data-migration\/SKILL\.md:\d+: plugin script path without quotes/);
}));

test('a skill rule that names only autonomous-preview is reported', () => withCopy((dir) => {
  edit(dir, 'skills/add-3d/SKILL.md', '(`autonomous-preview` or `autonomous-production`', '(`autonomous-preview`');
  const r = run(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /skills\/add-3d\/SKILL\.md:\d+: names autonomous-preview without autonomous-production/);
}));

test('a description that is long, hides its trigger, or holds an unquoted colon is reported', () => withCopy((dir) => {
  const set = (skill, description) => {
    const p = join(dir, 'skills', skill, 'SKILL.md');
    writeFileSync(p, readFileSync(p, 'utf8').replace(/^description: .*$/m, `description: ${description}`));
  };
  set('scaffold', `${'Creates the project skeleton. '.repeat(21)}Use after the brief. Not for pages (use build-page).`);
  set('operate', 'Looks after a live site, note: daily. Use after the first deploy. Not for going live (use deploy).');
  const r = run(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /skills\/scaffold\/SKILL\.md:3: description is \d+ characters \(keep it at 600 or fewer\)/);
  assert.match(r.out, /skills\/scaffold\/SKILL\.md:3: description does not say "Use when \.\.\." within its first 200 characters/);
  assert.match(r.out, /skills\/operate\/SKILL\.md:3: description has a colon followed by a space but is not quoted/);
  assert.doesNotMatch(r.out, /skills\/deploy\/SKILL\.md:3: description does not say/);
}));
// StyleKit data tests use a minimal plugin fixture instead of a repository copy, so they test the
// data checks alone, with small index and annotation files whose every line is known.
const STYLEKIT_INDEX = `# StyleKit style index (vendored)

## Provenance

- Source: StyleKit, by AnxForever.
- Snapshot date: 2026-12-12.
- License: MIT, with attribution to StyleKit / AnxForever.

## Styles

| Slug | Style | Category | Definition | Page |
| --- | --- | --- | --- | --- |
| editorial | Editorial | minimal | Magazine typography. | https://example.com/editorial |
| memphis | Memphis | retro | Bold geometric shapes. | https://example.com/memphis |
| stripe-style | Stripe Style | modern | Fintech gradients. | https://example.com/stripe-style |
`;
const annotation = (slug, kind, category, temperature, primary, texture) => `- slug: ${slug}
  kind: ${kind}
  category: ${category}
  family: ${slug}
  temperature: [${temperature}]
  primary_temperature: ${primary}
  energy: calm
  density: low
  typography: serif-display
  color_behavior: muted-paper
  shape: sharp
  texture: ${texture}
  asset_dependency: none
  asset_kind: none
  asset_producible: false
  implementation_cost: low
  a11y_downgradable: "yes"
  font_license_risk: low
  generic_risk: low
  costume_risk: low
  notes: "Right when the subject earns it; a costume otherwise."
`;
const STYLEKIT_ANNOTATIONS = `# StyleKit style annotations for web-creator (schema v2)
#
# Coverage: 3 of 3 annotated (2 visual, 0 layout, 1 brand-inspired).
# Catalog snapshot: 2026-12-12. The catalog is MIT-licensed;
# attribution: StyleKit by AnxForever.

${annotation('editorial', 'visual', 'minimal', 'calm, premium', 'calm', 'paper')}${annotation('memphis', 'visual', 'retro', 'playful, nostalgic', 'playful', 'none')}${annotation('stripe-style', 'brand-inspired', 'modern', 'precise, premium', 'precise', 'none')}`;

function withStylekitPlugin(changes, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-stylekit-'));
  try {
    const files = {
      '.claude-plugin/plugin.json': JSON.stringify({ name: 'web-creator', version: '0.1.0' }),
      'README.md': '# web-creator\n\nVersion: 0.1.0.\n\n## What is in the plugin\n\n| Component | What it does |\n|---|---|\n',
      'references/stylekit/index.md': STYLEKIT_INDEX,
      'references/stylekit/annotations.yaml': STYLEKIT_ANNOTATIONS,
      ...changes,
    };
    for (const [name, text] of Object.entries(files)) {
      if (text === null) continue;
      mkdirSync(dirname(join(dir, name)), { recursive: true });
      writeFileSync(join(dir, name), text);
    }
    fn(dir);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('sound StyleKit data adds no error, and absent data is not checked', () => {
  withStylekitPlugin({}, (dir) => {
    const r = run(dir);
    assert.equal(r.code, 0, r.out);
    assert.doesNotMatch(r.out, /ERROR[^\n]*stylekit/i);
    // The fixture has no scripts/, so the full check could not run; that is said, not passed over (#60).
    assert.match(r.out, /WARN scripts\/stylekit-shortlist\.mjs:1: [^\n]*is missing/);
  });
  withStylekitPlugin({ 'references/stylekit/index.md': null, 'references/stylekit/annotations.yaml': null }, (dir) => {
    const r = run(dir);
    assert.equal(r.code, 0, r.out);
  });
});

test('an annotation slug outside the index is an error', () => {
  const annotations = STYLEKIT_ANNOTATIONS.replace('- slug: memphis', '- slug: memphis-lookalike');
  withStylekitPlugin({ 'references/stylekit/annotations.yaml': annotations }, (dir) => {
    const r = run(dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /ERROR references\/stylekit\/annotations\.yaml:\d+: annotation slug "memphis-lookalike" is not in the StyleKit index/);
  });
});

test('an unknown annotation enum value is an error naming the field', () => {
  const annotations = STYLEKIT_ANNOTATIONS.replace('texture: paper', 'texture: velvet');
  withStylekitPlugin({ 'references/stylekit/annotations.yaml': annotations }, (dir) => {
    const r = run(dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /ERROR references\/stylekit\/annotations\.yaml:\d+: annotation "editorial" texture value "velvet" is not known/);
  });
  const primary = STYLEKIT_ANNOTATIONS.replace('primary_temperature: calm', 'primary_temperature: warm');
  withStylekitPlugin({ 'references/stylekit/annotations.yaml': primary }, (dir) => {
    const r = run(dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /primary_temperature "warm" is not in its temperature list/);
  });
});

test('coverage that disagrees with the entries or the index is an error', () => {
  const fewer = STYLEKIT_ANNOTATIONS.replace('3 of 3 annotated', '2 of 3 annotated');
  withStylekitPlugin({ 'references/stylekit/annotations.yaml': fewer }, (dir) => {
    const r = run(dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /the header says 2 of 3 annotated but there are 3 annotation entries/);
  });
  const bigger = STYLEKIT_ANNOTATIONS.replace('3 of 3 annotated', '3 of 4 annotated');
  withStylekitPlugin({ 'references/stylekit/annotations.yaml': bigger }, (dir) => {
    const r = run(dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /the header says 3 of 4 annotated but the index has 3 style rows/);
  });
});

test('StyleKit data the shortlist script rejects fails the plugin check too (#40)', () => {
  withCopy((dir) => {
    const file = join(dir, 'references', 'stylekit', 'annotations.yaml');
    // cliche_for is read by the script's gates but is outside check-plugin's own subset, so only
    // the script's validate-only run can catch its absence.
    writeFileSync(file, readFileSync(file, 'utf8').replace(/^  cliche_for: \[saas\]\r?\n/m, ''));
    const r = run(dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /ERROR references\/stylekit\/annotations\.yaml:1: the shortlist script rejects the StyleKit data: .*cliche_for/);
  });
});

test('an index without provenance or attribution is an error', () => {
  const index = STYLEKIT_INDEX.replace('- License: MIT, with attribution to StyleKit / AnxForever.\n', '');
  withStylekitPlugin({ 'references/stylekit/index.md': index }, (dir) => {
    const r = run(dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /ERROR references\/stylekit\/index\.md:1: the StyleKit index header does not record the MIT license/);
  });
});

test('argument-hint, the marketplace description and version, and the README version must agree with the manifest (#43)', () => {
  withCopy((dir) => {
    const skill = join(dir, 'skills', 'site-review', 'SKILL.md');
    writeFileSync(skill, readFileSync(skill, 'utf8').replace(/^argument-hint: .*\r?\n/m, ''));
    const mp = join(dir, '.claude-plugin', 'marketplace.json');
    const market = JSON.parse(readFileSync(mp, 'utf8'));
    market.plugins[0].description = 'A shorter, different promise.';
    market.plugins[0].version = '0.0.1';
    writeFileSync(mp, JSON.stringify(market, null, 2));
    const readme = join(dir, 'README.md');
    writeFileSync(readme, readFileSync(readme, 'utf8').replace(/^Version: \d+\.\d+\.\d+/m, 'Version: 0.0.9'));
    const r = run(dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /skills\/site-review\/SKILL\.md:3: no argument-hint/);
    assert.match(r.out, /the marketplace description of "web-creator" differs from the description in plugin\.json/);
    assert.match(r.out, /the marketplace version of "web-creator" is 0\.0\.1/);
    assert.match(r.out, /README\.md:1: the README says version 0\.0\.9/);
  });
});

test('every top-level reference file is listed in the references index (#43)', () => {
  withCopy((dir) => {
    const index = join(dir, 'references', 'README.md');
    writeFileSync(index, readFileSync(index, 'utf8').replace(/^\| [^|]*\| `load-testing\.md` .*\r?\n/m, ''));
    const r = run(dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /references\/README\.md:1: reference file "load-testing\.md" exists but is not listed/);
  });
});

test('a manifest that is null or a list is an error, not a crash, and an unknown option stops the check (#30)', () => {
  withCopy((dir) => {
    writeFileSync(join(dir, '.claude-plugin', 'plugin.json'), 'null\n');
    writeFileSync(join(dir, '.claude-plugin', 'marketplace.json'), '[]\n');
    const r = run(dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /plugin\.json:1: the manifest is null, not an object/);
    assert.match(r.out, /marketplace\.json:1: the marketplace file is a list, not an object/);
    assert.doesNotMatch(r.out, /Cannot read properties/);
  });
  const typo = spawnSync(process.execPath, [script, repo, '--jsn'], { encoding: 'utf8' });
  assert.equal(typo.status, 3, typo.stdout + typo.stderr);
});

test('--no-exec runs no script from the checked folder and says so; a missing delegated script is a warning (#60)', () => {
  withCopy((dir) => {
    // A planted script that leaves a marker when it runs.
    const marker = join(dir, 'ran-marker');
    writeFileSync(join(dir, 'scripts', 'inspo-candidates.mjs'), `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(marker)}, 'x');\n`);
    const r = spawnSync(process.execPath, [script, dir, '--no-exec'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.ok(!existsSync(marker), 'no script of the checked folder ran');
    assert.match(r.stdout, /^WARN --no-exec: no script from the checked folder was run/m);
    assert.match(r.stdout, /WARN scripts\/inspo-candidates\.mjs:1: not run \(--no-exec\)/);
    assert.match(r.stdout, /WARN scripts\/stylekit-shortlist\.mjs:1: not run \(--no-exec\)/);
    assert.match(r.stdout, /0 error\(s\), 2 warning\(s\)\./);
    const json = JSON.parse(spawnSync(process.execPath, [script, dir, '--no-exec', '--json'], { encoding: 'utf8' }).stdout);
    assert.equal(json.no_exec, true);
    assert.equal(json.warning_count, 2);
    // Without the flag the same folder's script does run: that is the documented default.
    spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
    assert.ok(existsSync(marker), 'the default run executes the delegated script');
  });
  withCopy((dir) => {
    rmSync(join(dir, 'scripts', 'stylekit-shortlist.mjs'));
    const r = run(dir);
    assert.match(r.out, /WARN scripts\/stylekit-shortlist\.mjs:1: scripts\/stylekit-shortlist\.mjs is missing, so the StyleKit data was checked only by check-plugin's own subset/);
  });
});

test('the references index lists every folder, and only folders that exist (#66)', () => {
  withCopy((dir) => {
    const index = join(dir, 'references', 'README.md');
    writeFileSync(index, readFileSync(index, 'utf8').replace(/^\| `inspo\/` .*\r?\n/m, '').replace('| `stylekit/` |', '| `catalogs/` | Not a folder |\n| `stylekit/` |'));
    const r = run(dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /references\/README\.md:1: reference folder "inspo" exists but is not listed/);
    assert.match(r.out, /references\/README\.md:1: reference folder "catalogs" is listed but does not exist/);
  });
});

test('the roadmap states the manifest version and the real counts of skills, scenarios, and trigger cases (#66)', () => {
  const version = JSON.parse(readFileSync(join(repo, '.claude-plugin', 'plugin.json'), 'utf8')).version;
  withCopy((dir) => {
    const roadmap = join(dir, 'docs', 'roadmap.md');
    const text = readFileSync(roadmap, 'utf8');
    writeFileSync(roadmap, text
      .replace(`Current version: ${version}`, 'Current version: 0.0.1')
      .replace(`At v${version}:`, 'At v0.0.2:')
      .replace(/\*\*\d+ skills\*\*/, '**19 skills**')
      .replace(/\*\*\d+ scenarios\*\*/, '**3 scenarios**')
      .replace(/\*\*(\d+) trigger cases\*\*/, '**$1 trigger tests**'));
    const r = run(dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, new RegExp(`docs/roadmap\\.md:\\d+: the roadmap says current version 0\\.0\\.1, plugin\\.json says ${version.replace(/\./g, '\\.')}`));
    assert.match(r.out, /docs\/roadmap\.md:\d+: section 1 describes v0\.0\.2/);
    assert.match(r.out, /docs\/roadmap\.md:\d+: section 1 says 19 skills, there are 20/);
    assert.match(r.out, /docs\/roadmap\.md:\d+: section 1 says 3 scenarios, there are \d+/);
    assert.match(r.out, /docs\/roadmap\.md:\d+: section 1 does not state the number of trigger cases in bold/);
  });
});
