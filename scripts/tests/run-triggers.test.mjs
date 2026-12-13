// Tests for evals/run-triggers.mjs that need no model: the file check and the
// stream parsing. Run: node --test scripts/tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { firstSkill, choice, userOnlySkills, passes, resolveClaude, checkCases, modelId, replyText } from '../../evals/run-triggers.mjs';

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

const runner = join(repo, 'evals', 'run-triggers.mjs');
const cli = (...a) => { const r = spawnSync(process.execPath, [runner, ...a], { encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };

test('--only must name a skill and --limit must be a whole number (#35)', () => {
  const unknown = cli('--model', 'opus', '--dry-run', '--only', 'no-such-skill');
  assert.equal(unknown.code, 3, unknown.out);
  assert.match(unknown.out, /--only "no-such-skill" is not a skill/);
  for (const bad of ['-1', 'abc', '1.5']) {
    const r = cli('--model', 'opus', '--dry-run', `--limit=${bad}`);
    assert.equal(r.code, 3, r.out);
    assert.match(r.out, /--limit must be a whole number/);
  }
  const typo = cli('--dryrun');
  assert.equal(typo.code, 3, typo.out);
  assert.match(typo.out, /Known options:/);
  const one = cli('--model', 'opus', '--dry-run', '--only', 'deploy', '--limit', '2');
  assert.equal(one.code, 0, one.out);
  assert.equal(one.out.trim().split('\n').length, 2);
});

test('the dry run keeps each prompt one quoted argument (#35)', () => {
  const r = cli('--model', 'opus', '--dry-run', '--only', 'existing-site', '--limit', '1');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /^claude -p "Saya punya website Laravel lama tanpa dokumentasi, [^"]+" --plugin-dir /m);
});

test('a run or a dry run needs --model, and there is no default model', () => {
  for (const args of [['--dry-run'], ['--only', 'deploy'], ['--model', ' ', '--dry-run']]) {
    const r = cli(...args);
    assert.equal(r.code, 3, r.out);
    assert.match(r.out, /--model is required/);
  }
  assert.match(cli('--model', 'haiku', '--dry-run', '--limit', '1').out, / --model haiku /);
  assert.equal(cli('--check').code, 0);
});

test('a should case without an expected skill and allow_none without reply_includes are problems (#35)', () => {
  const skills = ['deploy', 'site-review'];
  const base = { cases: [] };
  const p1 = checkCases({ ...base, cases: [{ skill: 'deploy', kind: 'should', prompt: 'Deploy it.', expect: [] }] }, skills);
  assert.ok(p1.some((p) => /a should case needs at least one expected skill/.test(p)), p1.join('\n'));
  const p2 = checkCases({ ...base, cases: [{ skill: 'deploy', kind: 'should', prompt: 'Deploy it.', expect: ['site-review'], allow_none: true }] }, skills);
  assert.ok(p2.some((p) => /allow_none needs reply_includes/.test(p)), p2.join('\n'));
});

test('choosing nothing passes only for none cases, or with the reply the case asks for (#35)', () => {
  const deploy = { kind: 'should', skill: 'deploy', expect: ['site-review'], allow_none: true, reply_includes: ['web-creator:deploy'] };
  assert.equal(passes(deploy, null, 'Run /web-creator:deploy production when you are ready.'), true);
  assert.equal(passes(deploy, null, 'Done.'), false);
  assert.equal(passes(deploy, 'site-review'), true);
  assert.equal(passes({ kind: 'should', skill: 'build-page', expect: ['build-page'] }, null, 'ok'), false);
  assert.equal(passes({ kind: 'none', expect: [] }, null), true);
  assert.equal(passes({ kind: 'none', expect: [] }, 'build-page'), false);
});

test('a deploy call that Claude Code refused is the gate working, not a choice', () => {
  const line = (o) => JSON.stringify(o);
  const call = (id, skill) => line({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name: 'Skill', input: { skill } }] } });
  const refusedResult = (id) => line({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, is_error: true, content: '<tool_use_error>Skill web-creator:deploy cannot be used with Skill tool due to disable-model-invocation</tool_use_error>' }] } });
  const reply = (text) => line({ type: 'result', result: text });
  assert.deepEqual(userOnlySkills(repo), ['deploy']);
  const userOnly = ['deploy'];
  const pointed = [call('t1', 'web-creator:deploy'), refusedResult('t1'), reply('Run /web-creator:deploy yourself.')].join('\n');
  assert.deepEqual(choice(pointed, userOnly), { chosen: null, refused: ['deploy'] });
  assert.equal(firstSkill(pointed), 'deploy');
  const deployCase = { kind: 'should', skill: 'deploy', expect: ['site-review'], allow_none: true, reply_includes: ['web-creator:deploy'] };
  assert.equal(passes(deployCase, null, replyText(pointed), ['deploy']), true);
  assert.equal(passes(deployCase, null, 'Done.', ['deploy']), false);
  const neighbor = { kind: 'near_miss', skill: 'new-site', expect: ['site-review'], allow_none: true, reply_includes: ['web-creator:deploy'] };
  assert.equal(passes(neighbor, null, replyText(pointed), ['deploy']), true);
  const thenReview = [call('t1', 'web-creator:deploy'), refusedResult('t1'), call('t2', 'web-creator:site-review')].join('\n');
  assert.deepEqual(choice(thenReview, userOnly), { chosen: 'site-review', refused: ['deploy'] });
  // A call that was not refused is a choice: if deploy ever ran on its own, the case fails.
  const ran = [call('t1', 'web-creator:deploy'), reply('Deployed.')].join('\n');
  assert.deepEqual(choice(ran, userOnly), { chosen: 'deploy', refused: [] });
  assert.equal(passes(deployCase, 'deploy', 'Deployed.'), false);
  // An error on a skill Claude may start is still that skill's choice.
  const failed = [call('t1', 'web-creator:build-page'), refusedResult('t1')].join('\n');
  assert.deepEqual(choice(failed, userOnly), { chosen: 'build-page', refused: [] });
  // Reaching for deploy stays wrong where the case exists to show it is not wanted.
  assert.equal(passes({ kind: 'none', expect: [] }, null, 'ok', ['deploy']), false);
  assert.equal(passes({ kind: 'near_miss', skill: 'deploy', expect: ['site-review'] }, 'site-review', '', ['deploy']), false);
});

test('the model ID and the final reply are read from the stream (#35)', () => {
  const out = [JSON.stringify({ type: 'system', subtype: 'init', model: 'claude-haiku-4-5-20251001' }), JSON.stringify({ type: 'result', result: 'Use /web-creator:deploy.' })].join('\n');
  assert.equal(modelId(out), 'claude-haiku-4-5-20251001');
  assert.equal(replyText(out), 'Use /web-creator:deploy.');
});

test('Claude Code is started without a shell, also through the Windows npm shim (#35)', () => {
  assert.deepEqual(resolveClaude({ platform: 'linux', env: {} }), { command: 'claude', prefix: [] });
  assert.deepEqual(resolveClaude({ platform: 'win32', env: {}, explicit: 'C:\\tools\\claude.exe' }), { command: 'C:\\tools\\claude.exe', prefix: [] });
  assert.deepEqual(resolveClaude({ platform: 'linux', env: { CLAUDE_BIN: '/opt/cc/cli.js' }, node: '/usr/bin/node' }), { command: '/usr/bin/node', prefix: ['/opt/cc/cli.js'] });
  assert.throws(() => resolveClaude({ platform: 'win32', env: {}, explicit: 'C:\\npm\\claude.cmd' }), /shell script/);
  const npm = 'C:\\Users\\u\\AppData\\Roaming\\npm';
  const files = {
    [`${npm}\\claude.cmd`]: '@ECHO off\r\nGOTO start\r\n:find_dp0\r\nSET dp0=%~dp0\r\nEXIT /b\r\n:start\r\nSETLOCAL\r\nCALL :find_dp0\r\n"%dp0%\\node_modules\\@anthropic-ai\\claude-code\\bin\\claude.exe"   %*\r\n',
  };
  const env = { Path: `C:\\Windows\\system32;${npm}` };
  const viaShim = resolveClaude({ platform: 'win32', env, exists: (p) => p in files, read: (p) => files[p] });
  assert.deepEqual(viaShim, { command: `${npm}\\node_modules\\@anthropic-ai\\claude-code\\bin\\claude.exe`, prefix: [] });
  const jsShim = { [`${npm}\\claude.cmd`]: 'IF EXIST "%dp0%\\node.exe" (\r\n  SET "_prog=%dp0%\\node.exe"\r\n)\r\nendLocal & goto #_undefined_# 2>NUL || title %COMSPEC% & "%_prog%"  "%dp0%\\node_modules\\@anthropic-ai\\claude-code\\cli.js" %*\r\n' };
  const viaJs = resolveClaude({ platform: 'win32', env, exists: (p) => p in jsShim, read: (p) => jsShim[p], node: 'C:\\node\\node.exe' });
  assert.deepEqual(viaJs, { command: 'C:\\node\\node.exe', prefix: [`${npm}\\node_modules\\@anthropic-ai\\claude-code\\cli.js`] });
  const native = { 'C:\\Users\\u\\.local\\bin\\claude.exe': '' };
  assert.equal(resolveClaude({ platform: 'win32', env: { PATH: 'C:\\Users\\u\\.local\\bin' }, exists: (p) => p in native }).command, 'C:\\Users\\u\\.local\\bin\\claude.exe');
  assert.throws(() => resolveClaude({ platform: 'win32', env: { Path: 'C:\\empty' }, exists: () => false }), /not found on PATH/);
});
