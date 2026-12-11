// Tests for scripts/check-plugin.mjs. Run: node --test scripts/tests/*.test.mjs
// Each test copies the repository into a temporary folder, breaks one thing, and
// checks that the script reports it. The real repository is never changed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const script = join(repo, 'scripts', 'check-plugin.mjs');

function copyRepo() {
  const dir = mkdtempSync(join(tmpdir(), 'wc-check-'));
  cpSync(repo, dir, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
  return dir;
}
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

test('the repository itself passes', () => {
  const r = run(repo);
  assert.equal(r.code, 0, r.out);
});

test('a folder without a plugin manifest exits 2', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wc-empty-'));
  assert.equal(run(dir).code, 2);
  rmSync(dir, { recursive: true });
});

test('reports a skill description without a Not for clause', () => {
  const dir = copyRepo();
  const p = join(dir, 'skills', 'deploy', 'SKILL.md');
  writeFileSync(p, readFileSync(p, 'utf8').replace(/ Not for [^\n]*/, ''));
  const r = run(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /skills\/deploy\/SKILL\.md:3: description has no "Not for/);
  rmSync(dir, { recursive: true });
});

test('reports a missing Gotchas section', () => {
  const dir = copyRepo();
  edit(dir, 'skills/scaffold/SKILL.md', '## Gotchas', '## Notes');
  assert.match(run(dir).out, /scaffold\/SKILL\.md:1: no "## Gotchas" section/);
  rmSync(dir, { recursive: true });
});

test('reports broken links, missing anchors, and missing plugin files', () => {
  const dir = copyRepo();
  edit(dir, 'README.md', '(docs/user-guide.md#1-install)', '(docs/user-guide.md#99-install)');
  edit(dir, 'README.md', '[LICENSE](LICENSE)', '[LICENSE](LICENCE)');
  edit(dir, 'skills/build-page/SKILL.md', '${CLAUDE_PLUGIN_ROOT}/references/lean-code.md', '${CLAUDE_PLUGIN_ROOT}/references/lean.md');
  const r = run(dir);
  assert.match(r.out, /missing anchor: docs\/user-guide\.md#99-install/);
  assert.match(r.out, /broken link: LICENCE/);
  assert.match(r.out, /missing plugin file: \$\{CLAUDE_PLUGIN_ROOT\}\/references\/lean\.md/);
  rmSync(dir, { recursive: true });
});

test('reports inventories that drift from the files', () => {
  const dir = copyRepo();
  renameSync(join(dir, 'references', 'profiles', 'blog.md'), join(dir, 'references', 'profiles', 'news.md'));
  edit(dir, 'docs/user-guide.md', 'all twelve skills', 'all eleven skills');
  const r = run(dir);
  assert.match(r.out, /profile "news\.md" exists but is not listed/);
  assert.match(r.out, /profile "blog\.md" is listed but does not exist/);
  assert.match(r.out, /says "all eleven skills" but there are 12 skills/);
  rmSync(dir, { recursive: true });
});

test('an auditor with a tool that can change files is reported', () => {
  const dir = copyRepo();
  try {
    edit(dir, 'agents/backend-auditor.md', 'tools: Read, Grep, Glob', 'tools: Read, Grep, Glob, Bash');
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /auditor has tools that can change things: Bash/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
