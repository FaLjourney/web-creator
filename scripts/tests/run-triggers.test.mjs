// Tests for evals/run-triggers.mjs that need no model: the file check and the
// stream parsing. Run: node --test scripts/tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { firstSkill } from '../../evals/run-triggers.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function check(root) {
  const r = spawnSync(process.execPath, [join(root, 'evals', 'run-triggers.mjs'), '--check'], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

test('the trigger test file is valid', () => {
  const { code, out } = check(repo);
  assert.equal(code, 0, out);
  assert.match(out, /0 problem\(s\)/);
});

test('a near miss that expects its own skill is reported', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wc-triggers-'));
  try {
    cpSync(repo, dir, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
    const file = join(dir, 'evals', 'triggers.json');
    const data = JSON.parse(readFileSync(file, 'utf8'));
    const near = data.cases.find((c) => c.kind === 'near_miss');
    near.expect = [near.skill];
    writeFileSync(file, JSON.stringify(data));
    const { code, out } = check(dir);
    assert.equal(code, 1, out);
    assert.match(out, /must not expect the skill under test/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('firstSkill reads the first Skill call from stream-json output', () => {
  const line = (o) => JSON.stringify(o);
  const call = (skill) => line({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Skill', input: { skill } }] } });
  assert.equal(firstSkill([line({ type: 'system', subtype: 'init' }), call('web-creator:build-page'), call('web-creator:deploy')].join('\n')), 'build-page');
  assert.equal(firstSkill(line({ type: 'assistant', message: { content: [{ type: 'text', text: 'hi' }] } })), null);
  assert.equal(firstSkill(call('superpowers:brainstorming')), 'other:superpowers:brainstorming');
});
