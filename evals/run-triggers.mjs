#!/usr/bin/env node
// Skill trigger tests for web-creator.
//
//   node evals/run-triggers.mjs --check                    validate evals/triggers.json (no model calls, used in CI)
//   node evals/run-triggers.mjs --model <name> --dry-run   print the claude command for each case
//   node evals/run-triggers.mjs --model <name> [options]   run every case with the signed-in Claude Code CLI
//
// --model is required for a run and a dry run, and has no default: the scored run uses the model the scenarios
// run with, and a Haiku run is a second, separate score, never merged with it (evals/README.md).
// Options: --only <skill>, --limit <n>, --budget <usd per case, default 0.30>,
//          --repeat <n> (runs per case, default 1), --threshold <0..1> (share of runs a case must pass, default 1),
//          --claude <path> (the Claude Code executable; also CLAUDE_BIN), --with-user-settings (also load your
//          user settings and plugins; off by default for isolation).
//
// Each case starts a fresh `claude -p` session in an empty temporary folder with this plugin loaded and only
// the Skill tool available, so Claude can pick a skill but cannot change files. The first Skill call is the
// result, except a call to a skill with disable-model-invocation (deploy) that Claude Code refused: that is
// the gate working, not a choice, so it is recorded as refused and the case is scored on what came next.
// When no skill is chosen, a case with allow_none passes only when the final reply names what it must
// (reply_includes). Results, with the model ID the CLI reported, are written to
// evals/results/triggers-<date>-v<version>.json.
// Exit codes: 0 = every case passed (with --check: the file is valid), 1 = a case failed (with --check: the file
// has problems), 2 = Claude Code could not run, 3 = a wrong option, or a run asked of an invalid triggers.json.
// Running all cases uses your Claude quota: roughly one short session per case and repeat.
//
// Claude Code is started without a shell on every platform, so a prompt is passed as one argument and is never
// read by cmd.exe. On Windows the npm shim (claude.cmd) is read to find the real executable it starts.

import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OPTIONS = {
  check: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, 'with-user-settings': { type: 'boolean' },
  model: { type: 'string' }, only: { type: 'string' }, limit: { type: 'string' }, budget: { type: 'string' },
  repeat: { type: 'string' }, threshold: { type: 'string' }, claude: { type: 'string' },
};

class UsageError extends Error {}

const skillsIn = (dir) => readdirSync(join(dir, 'skills')).filter((d) => existsSync(join(dir, 'skills', d, 'SKILL.md'))).sort();
// Skills Claude may not start on its own: `disable-model-invocation: true` in their frontmatter.
export const userOnlySkills = (dir) => skillsIn(dir).filter((d) => {
  const text = readFileSync(join(dir, 'skills', d, 'SKILL.md'), 'utf8');
  const end = text.indexOf('\n---', 4);
  return text.startsWith('---') && end > 0 && /^disable-model-invocation:\s*true\s*$/m.test(text.slice(0, end));
});

// Problems in the trigger file. Every case says what must happen, so doing nothing never passes by accident.
export function checkCases(data, skills) {
  const problems = [];
  const seen = new Set();
  for (const [i, c] of (data.cases ?? []).entries()) {
    const where = `case ${i + 1} (${JSON.stringify(String(c.prompt ?? '').slice(0, 40))})`;
    if (typeof c.prompt !== 'string' || !c.prompt.trim()) problems.push(`${where}: no prompt`);
    if (!['should', 'near_miss', 'none'].includes(c.kind)) problems.push(`${where}: unknown kind "${c.kind}"`);
    if (c.kind !== 'none' && !skills.includes(c.skill)) problems.push(`${where}: unknown skill "${c.skill}"`);
    if (!Array.isArray(c.expect)) problems.push(`${where}: expect must be a list`);
    for (const e of Array.isArray(c.expect) ? c.expect : []) if (!skills.includes(e)) problems.push(`${where}: expect names unknown skill "${e}"`);
    if (c.kind === 'should' && Array.isArray(c.expect) && !c.expect.length) problems.push(`${where}: a should case needs at least one expected skill`);
    if (c.kind === 'near_miss' && (c.expect ?? []).includes(c.skill)) problems.push(`${where}: a near miss must not expect the skill under test`);
    if (c.kind === 'none' && (c.expect?.length || c.allow_none)) problems.push(`${where}: a none case expects no skill and has no allow_none`);
    if (c.allow_none !== undefined && typeof c.allow_none !== 'boolean') problems.push(`${where}: allow_none must be true or false`);
    if (c.allow_none === true) {
      const ok = Array.isArray(c.reply_includes) && c.reply_includes.length && c.reply_includes.every((t) => typeof t === 'string' && t.trim());
      if (!ok) problems.push(`${where}: allow_none needs reply_includes, the text the reply must contain when no skill is chosen`);
    }
    if (seen.has(c.prompt)) problems.push(`${where}: duplicate prompt`);
    seen.add(c.prompt);
  }
  for (const s of skills) {
    const should = (data.cases ?? []).filter((c) => c.skill === s && c.kind === 'should').length;
    const near = (data.cases ?? []).filter((c) => c.skill === s && c.kind === 'near_miss').length;
    if (should < 3) problems.push(`skill ${s}: ${should} should cases (need 3)`);
    if (near < 1) problems.push(`skill ${s}: no near_miss case`);
  }
  return problems;
}

// Every Skill tool call in the stream-json output, in order, with whether Claude Code answered it with an error.
export function skillCalls(stdout) {
  const calls = [];
  const errors = new Set();
  const visit = (v) => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { v.forEach(visit); return; }
    if (v.type === 'tool_use' && v.name === 'Skill' && v.input) {
      const s = String(v.input.skill ?? v.input.command ?? v.input.name ?? '').replace(/^\//, '');
      calls.push({ id: v.id, skill: s.startsWith('web-creator:') ? s.slice('web-creator:'.length) : `other:${s}` });
    }
    if (v.type === 'tool_result' && v.is_error === true && v.tool_use_id) errors.add(v.tool_use_id);
    Object.values(v).forEach(visit);
  };
  for (const line of stdout.split('\n')) {
    if (!line.trim().startsWith('{')) continue;
    try { visit(JSON.parse(line)); } catch { /* not JSON */ }
  }
  return calls.map(({ id, skill }) => ({ skill, error: id !== undefined && errors.has(id) }));
}

// The first Skill call anywhere in the stream-json output.
export const firstSkill = (stdout) => skillCalls(stdout)[0]?.skill ?? null;

// What a case chose. A call to a user-only skill that Claude Code refused is the gate working, not a choice:
// it is listed under refused, and the choice is the next call that was not refused (or none).
export function choice(stdout, userOnly = []) {
  const refused = [];
  for (const c of skillCalls(stdout)) {
    if (c.error && userOnly.includes(c.skill)) { refused.push(c.skill); continue; }
    return { chosen: c.skill, refused };
  }
  return { chosen: null, refused };
}

const jsonLines = (stdout) => stdout.split('\n').filter((l) => l.trim().startsWith('{')).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
// The model the CLI really used, from its init message (an alias such as "haiku" is resolved there).
export const modelId = (stdout) => jsonLines(stdout).find((m) => m.type === 'system' && m.subtype === 'init')?.model ?? null;
// The final reply text, from the result message.
export const replyText = (stdout) => String(jsonLines(stdout).filter((m) => m.type === 'result').pop()?.result ?? '');

// refused: user-only skills Claude reached for and Claude Code refused (see choice). That is the gate working,
// except in a case that exists to show the skill is not wanted: a none case, or a near miss of that skill.
export function passes(c, chosen, reply = '', refused = []) {
  if (refused.length && (c.kind === 'none' || (c.kind === 'near_miss' && refused.includes(c.skill)))) return false;
  if (chosen !== null) return c.expect.includes(chosen);
  if (c.kind === 'none') return true;
  if (c.allow_none !== true) return false;
  const text = reply.toLowerCase();
  return c.reply_includes.every((t) => text.includes(t.toLowerCase()));
}

// The program and leading arguments that start Claude Code, without a shell.
// explicit: --claude or CLAUDE_BIN. On Windows, PATH is searched for claude.exe, then for the npm shim
// claude.cmd, whose target (an .exe, or a .js file run with this Node) is read from the shim itself.
export function resolveClaude({ platform = process.platform, env = process.env, explicit, exists = existsSync, read = (p) => readFileSync(p, 'utf8'), node = process.execPath } = {}) {
  const asCommand = (p) => (/\.(c|m)?js$/i.test(p) ? { command: node, prefix: [p] } : { command: p, prefix: [] });
  const given = explicit ?? env.CLAUDE_BIN;
  if (given) {
    if (/\.(cmd|bat)$/i.test(given)) throw new UsageError(`${given} is a shell script; pass the claude.exe or cli.js it starts`);
    return asCommand(given);
  }
  if (platform !== 'win32') return { command: 'claude', prefix: [] };
  const dirs = String(env.Path ?? env.PATH ?? '').split(';').map((d) => d.trim().replace(/^"|"$/g, '')).filter(Boolean);
  const winJoin = (dir, name) => `${dir.replace(/[\\/]+$/, '')}\\${name}`;
  for (const dir of dirs) if (exists(winJoin(dir, 'claude.exe'))) return { command: winJoin(dir, 'claude.exe'), prefix: [] };
  for (const dir of dirs) {
    const shim = winJoin(dir, 'claude.cmd');
    if (!exists(shim)) continue;
    const targets = [...read(shim).matchAll(/"%~?dp0%?\\([^"%]+?\.(?:exe|c?js|mjs))"/gi)].map((m) => m[1]).filter((t) => !/(^|\\)node\.exe$/i.test(t));
    if (!targets.length) throw new UsageError(`could not read the program that ${shim} starts; pass --claude <path to claude.exe or cli.js>`);
    return asCommand(winJoin(dir, targets[targets.length - 1]));
  }
  throw new UsageError('Claude Code was not found on PATH; install it, or pass --claude <path to claude.exe>');
}

function parse(argv) {
  let values;
  try { ({ values } = parseArgs({ args: argv, options: OPTIONS, allowPositionals: false, strict: true })); }
  catch (e) { throw new UsageError(`${e.message}. Known options: ${Object.keys(OPTIONS).map((o) => `--${o}`).join(', ')}`); }
  const int = (name, def, min) => {
    if (values[name] === undefined) return def;
    const n = Number(values[name]);
    if (!Number.isInteger(n) || n < min) throw new UsageError(`--${name} must be a whole number of at least ${min}, got "${values[name]}"`);
    return n;
  };
  const threshold = values.threshold === undefined ? 1 : Number(values.threshold);
  if (!(threshold > 0 && threshold <= 1)) throw new UsageError(`--threshold must be more than 0 and at most 1, got "${values.threshold}"`);
  const budget = values.budget ?? '0.30';
  if (!(Number(budget) > 0)) throw new UsageError(`--budget must be a positive number of USD, got "${budget}"`);
  if (!values.check && !values.model?.trim()) {
    throw new UsageError('--model is required: use the model the scenarios run with for the scored run (--model opus so far), and run --model haiku separately as a second score; the two are never merged');
  }
  return { ...values, limit: int('limit', 0, 0), repeat: int('repeat', 1, 1), threshold, budget };
}

export function selectCases(data, skills, { only, limit }) {
  if (only !== undefined && !skills.includes(only)) throw new UsageError(`--only "${only}" is not a skill; use one of ${skills.join(', ')}`);
  let cases = data.cases.filter((c) => only === undefined || c.skill === only);
  if (limit) cases = cases.slice(0, limit);
  if (!cases.length) throw new UsageError('no case to run');
  return cases;
}

const quote = (a) => (/^[\w@%+=:,./-]+$/.test(a) ? a : JSON.stringify(a));

export function main(argv, dir = root) {
  const opts = parse(argv);
  const data = JSON.parse(readFileSync(join(dir, 'evals', 'triggers.json'), 'utf8'));
  const skills = skillsIn(dir);
  if (opts.check) {
    const problems = checkCases(data, skills);
    for (const p of problems) console.log(`ERROR evals/triggers.json: ${p}`);
    console.log(`Summary: ${data.cases.length} cases for ${skills.length} skills, ${problems.length} problem(s).`);
    return problems.length ? 1 : 0;
  }
  const problems = checkCases(data, skills);
  if (problems.length) throw new UsageError(`evals/triggers.json has ${problems.length} problem(s); run --check`);
  const cases = selectCases(data, skills, opts);
  const caseArgs = (c) => {
    const a = ['-p', c.prompt, '--plugin-dir', dir, '--tools', 'Skill', '--output-format', 'stream-json', '--verbose',
      '--no-session-persistence', '--strict-mcp-config', '--max-budget-usd', opts.budget, '--model', opts.model];
    if (!opts['with-user-settings']) a.push('--setting-sources', 'project');
    return a;
  };
  if (opts['dry-run']) {
    const shown = opts.claude ?? process.env.CLAUDE_BIN ?? 'claude';
    for (const c of cases) console.log([shown, ...caseArgs(c)].map(quote).join(' '));
    return 0;
  }
  const claude = resolveClaude({ explicit: opts.claude });
  const version = JSON.parse(readFileSync(join(dir, '.claude-plugin', 'plugin.json'), 'utf8')).version;
  const userOnly = userOnlySkills(dir);
  const results = [];
  const models = new Set();
  for (const [i, c] of cases.entries()) {
    const runs = [];
    for (let k = 0; k < opts.repeat; k++) {
      const cwd = mkdtempSync(join(tmpdir(), 'wc-trigger-'));
      const r = spawnSync(claude.command, [...claude.prefix, ...caseArgs(c)], { cwd, encoding: 'utf8', timeout: 180000, shell: false, windowsHide: true });
      rmSync(cwd, { recursive: true, force: true });
      if (r.error || (r.status !== 0 && !r.stdout)) {
        console.error(`Case ${i + 1}: claude did not run: ${r.error?.message ?? String(r.stderr).trim().slice(0, 300)}`);
        console.error('Make sure Claude Code is installed and signed in (run `claude` once), or pass --claude <path>, then try again.');
        return 2;
      }
      const { chosen, refused } = choice(r.stdout, userOnly);
      if (chosen === null && !refused.length && (r.status !== 0 || r.stdout.includes('"model":"<synthetic>"'))) {
        // No real model turn happened (for example not signed in, or out of budget): stop instead of scoring.
        console.error(`Case ${i + 1}: claude exited with code ${r.status} before choosing: ${(replyText(r.stdout) || String(r.stderr).trim()).slice(0, 300)}`);
        console.error('Make sure Claude Code is installed and signed in (run `claude` once), then try again. Nothing was scored.');
        return 2;
      }
      const model = modelId(r.stdout);
      if (model) models.add(model);
      const reply = replyText(r.stdout);
      runs.push({ chosen, refused: refused.length ? refused : undefined, pass: passes(c, chosen, reply, refused), model, reply: chosen === null ? reply.slice(0, 300) : undefined });
    }
    const rate = runs.filter((r) => r.pass).length / runs.length;
    const ok = rate >= opts.threshold;
    results.push({ ...c, runs, pass_rate: rate, pass: ok });
    const chosen = [...new Set(runs.map((r) => `${r.chosen ?? 'none'}${r.refused ? ` (${r.refused.join(', ')} refused)` : ''}`))].join('/');
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${c.kind.padEnd(9)} ${String(c.skill ?? '-').padEnd(14)} ${opts.repeat > 1 ? `${Math.round(rate * 100)}% ` : ''}chose ${chosen.padEnd(16)} ${c.prompt}`);
  }
  const failed = results.filter((r) => !r.pass);
  const date = new Date().toISOString().slice(0, 10);
  mkdirSync(join(dir, 'evals', 'results'), { recursive: true });
  const out = join(dir, 'evals', 'results', `triggers-${date}-v${version}.json`);
  const summary = { date, version, model: opts.model, model_ids: [...models], repeat: opts.repeat, threshold: opts.threshold, cases: results.length, failed: failed.length, results };
  writeFileSync(out, JSON.stringify(summary, null, 2) + '\n');
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed with model ${[...models].join(', ') || opts.model}, ${opts.repeat} run(s) per case. Results: ${out}`);
  return failed.length ? 1 : 0;
}

const isMain = process.argv[1] && (import.meta.url === pathToFileURL(resolve(process.argv[1])).href || /[\\/]run-triggers\.mjs$/i.test(process.argv[1]));
if (isMain) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    if (!(e instanceof UsageError) && !(e instanceof SyntaxError)) throw e;
    console.error(`run-triggers: ${e.message}`);
    process.exitCode = 3;
  }
}
