#!/usr/bin/env node
// Skill trigger tests for web-creator.
//
//   node evals/run-triggers.mjs --check            validate evals/triggers.json (no model calls, used in CI)
//   node evals/run-triggers.mjs --dry-run          print the claude command for each case
//   node evals/run-triggers.mjs [options]          run every case with the signed-in Claude Code CLI
//
// Options: --model <name> (default haiku), --only <skill>, --limit <n>, --budget <usd per case, default 0.30>,
//          --with-user-settings (also load your user settings and plugins; off by default for isolation).
//
// Each case starts a fresh `claude -p` session in an empty temporary folder with this plugin loaded and only
// the Skill tool available, so Claude can pick a skill but cannot change files. The first Skill call is the
// result. Results are written to evals/results/triggers-<date>-v<version>.json. Exit 1 if any case fails.
// Running all cases uses your Claude quota: roughly one short session per case.

import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };

const data = JSON.parse(readFileSync(join(root, 'evals', 'triggers.json'), 'utf8'));
const skills = readdirSync(join(root, 'skills')).filter((d) => existsSync(join(root, 'skills', d, 'SKILL.md'))).sort();

function check() {
  const problems = [];
  const seen = new Set();
  for (const [i, c] of data.cases.entries()) {
    const where = `case ${i + 1} (${JSON.stringify(c.prompt?.slice(0, 40))})`;
    if (!['should', 'near_miss', 'none'].includes(c.kind)) problems.push(`${where}: unknown kind "${c.kind}"`);
    if (c.kind !== 'none' && !skills.includes(c.skill)) problems.push(`${where}: unknown skill "${c.skill}"`);
    if (!Array.isArray(c.expect)) problems.push(`${where}: expect must be a list`);
    for (const e of c.expect ?? []) if (!skills.includes(e)) problems.push(`${where}: expect names unknown skill "${e}"`);
    if (c.kind === 'near_miss' && (c.expect ?? []).includes(c.skill)) problems.push(`${where}: a near miss must not expect the skill under test`);
    if (seen.has(c.prompt)) problems.push(`${where}: duplicate prompt`);
    seen.add(c.prompt);
  }
  for (const s of skills) {
    const should = data.cases.filter((c) => c.skill === s && c.kind === 'should').length;
    const near = data.cases.filter((c) => c.skill === s && c.kind === 'near_miss').length;
    if (should < 3) problems.push(`skill ${s}: ${should} should cases (need 3)`);
    if (near < 1) problems.push(`skill ${s}: no near_miss case`);
  }
  for (const p of problems) console.log(`ERROR evals/triggers.json: ${p}`);
  console.log(`Summary: ${data.cases.length} cases for ${skills.length} skills, ${problems.length} problem(s).`);
  return problems.length ? 1 : 0;
}

// Find the first Skill tool call anywhere in the stream-json output.
export function firstSkill(stdout) {
  const found = [];
  const visit = (v) => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { v.forEach(visit); return; }
    if (v.type === 'tool_use' && v.name === 'Skill' && v.input) found.push(String(v.input.skill ?? v.input.command ?? v.input.name ?? ''));
    Object.values(v).forEach(visit);
  };
  for (const line of stdout.split('\n')) {
    if (!line.trim().startsWith('{')) continue;
    try { visit(JSON.parse(line)); } catch { /* not JSON */ }
    if (found.length) break;
  }
  if (!found.length) return null;
  const s = found[0].replace(/^\//, '');
  return s.startsWith('web-creator:') ? s.slice('web-creator:'.length) : `other:${s}`;
}

function passes(c, chosen) {
  if (chosen === null) return c.expect.length === 0 || c.allow_none === true;
  return c.expect.includes(chosen);
}

function run() {
  const model = opt('--model', 'haiku');
  const budget = opt('--budget', '0.30');
  const only = opt('--only', null);
  const limit = Number(opt('--limit', '0'));
  let cases = data.cases.filter((c) => !only || c.skill === only);
  if (limit) cases = cases.slice(0, limit);
  const version = JSON.parse(readFileSync(join(root, '.claude-plugin', 'plugin.json'), 'utf8')).version;
  const results = [];
  for (const [i, c] of cases.entries()) {
    const argv = ['-p', c.prompt, '--plugin-dir', root, '--tools', 'Skill', '--output-format', 'stream-json', '--verbose',
      '--no-session-persistence', '--strict-mcp-config', '--max-budget-usd', budget, '--model', model];
    if (!flag('--with-user-settings')) argv.push('--setting-sources', 'project');
    if (flag('--dry-run')) { console.log(['claude', ...argv.map((a) => JSON.stringify(a))].join(' ')); continue; }
    const cwd = mkdtempSync(join(tmpdir(), 'wc-trigger-'));
    const r = spawnSync('claude', argv, { cwd, encoding: 'utf8', timeout: 180000, shell: process.platform === 'win32' });
    rmSync(cwd, { recursive: true, force: true });
    if (r.error || (r.status !== 0 && !r.stdout)) {
      console.error(`Case ${i + 1}: claude did not run: ${r.error?.message ?? r.stderr.trim().slice(0, 300)}`);
      console.error('Make sure Claude Code is installed and signed in (run `claude` once), then try again.');
      process.exit(2);
    }
    const chosen = firstSkill(r.stdout);
    if (chosen === null && (r.status !== 0 || r.stdout.includes('"model":"<synthetic>"'))) {
      // No real model turn happened (for example not signed in, or out of budget): stop instead of scoring.
      const result = r.stdout.split('\n').filter((l) => l.includes('"type":"result"')).pop() ?? '';
      let detail = '';
      try { detail = JSON.parse(result).result ?? ''; } catch { detail = r.stderr.trim(); }
      console.error(`Case ${i + 1}: claude exited with code ${r.status} before choosing: ${String(detail).slice(0, 300)}`);
      console.error('Make sure Claude Code is installed and signed in (run `claude` once), then try again. Nothing was scored.');
      process.exit(2);
    }
    const ok = passes(c, chosen);
    results.push({ ...c, chosen, pass: ok });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${c.kind.padEnd(9)} ${String(c.skill ?? '-').padEnd(14)} chose ${String(chosen ?? 'none').padEnd(16)} ${c.prompt}`);
  }
  if (flag('--dry-run')) return 0;
  const failed = results.filter((r) => !r.pass);
  const date = new Date().toISOString().slice(0, 10);
  mkdirSync(join(root, 'evals', 'results'), { recursive: true });
  const out = join(root, 'evals', 'results', `triggers-${date}-v${version}.json`);
  writeFileSync(out, JSON.stringify({ date, version, model, cases: results.length, failed: failed.length, results }, null, 2) + '\n');
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed with model ${model}. Results: ${out}`);
  return failed.length ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('run-triggers.mjs')) {
  process.exit(flag('--check') ? check() : run());
}
