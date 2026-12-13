// Shared helpers for the web-creator check scripts. Node.js standard library only (Node 18.3 or newer).
// Writes nothing and changes nothing.
//
// Exit codes used by every check script:
//   0 = no errors, 1 = errors found, 2 = nothing to check (not the right target),
//   3 = the check could not run (an unknown option, or input it could not read or parse).
// A crash never exits with 1, so "errors found" always means the check ran to the end.

import { parseArgs } from 'node:util';
import { existsSync, realpathSync } from 'node:fs';
import { resolve, relative, isAbsolute, sep } from 'node:path';

export const EXIT_COULD_NOT_RUN = 3;

// A value counts as filled when it says something: a non-empty string, a finite number, true, a non-empty
// list, or a map. false, null, undefined, NaN, "", and [] are not filled, so "restore_tested: false" never
// satisfies a field that asks whether a restore was tested.
export const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export function filled(v) {
  if (typeof v === 'string') return v.trim() !== '';
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.length > 0;
  return isMap(v);
}
// Text fields (alt text, a source, a hypothesis) need words, not a number or a boolean.
export const filledText = (v) => typeof v === 'string' && v.trim() !== '';

// A real calendar date written YYYY-MM-DD: 2026-02-30 and 2026-99-99 are not dates.
export function isDate(v) {
  const m = String(v ?? '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const [y, mo, d] = m.slice(1).map(Number);
  if (mo < 1 || mo > 12 || d < 1) return false;
  const days = [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return d <= days[mo - 1];
}
// The date at the start of a value ("2026-12-12 (the owner, in the chat)"), or null when it is not a real date.
export function leadingDate(v) {
  const m = String(v ?? '').trim().match(/^(\d{4}-\d{2}-\d{2})(?![\d-])/);
  return m && isDate(m[1]) ? m[1] : null;
}

// Strict argument parsing: an unknown option is an error instead of being ignored, so "--productionn" never
// silently changes what is checked. booleans: ['json'], strings: ['today'], positionals: at most this many.
export function cliArgs(name, argv, { booleans = [], strings = [], positionals = 1 } = {}) {
  const options = {};
  for (const b of booleans) options[b] = { type: 'boolean' };
  for (const s of strings) options[s] = { type: 'string' };
  try {
    const { values, positionals: pos } = parseArgs({ args: argv, options, allowPositionals: true, strict: true });
    if (pos.length > positionals) throw new Error(`expected at most ${positionals} folder or file argument(s), got ${pos.length}: ${pos.join(' ')}`);
    return { values, positionals: pos };
  } catch (e) {
    const known = [...booleans, ...strings].map((o) => `--${o}`).join(', ') || 'none';
    console.error(`${name}: ${e.message}. Known options: ${known}.`);
    process.exit(EXIT_COULD_NOT_RUN);
  }
}

// Runs a script's main function. An unexpected exception (an unreadable file, input of a shape the script
// does not expect) prints one line and exits 3, never a stack trace with exit 1.
export function runCli(name, main) {
  try {
    main();
  } catch (e) {
    console.error(`${name} could not finish: ${e?.message ?? e}. This is a problem with the input or the script, not a finding; nothing was checked after it.`);
    process.exit(EXIT_COULD_NOT_RUN);
  }
}

// For scripts that run at the top level instead of from a main function.
export function exitOnCrash(name) {
  process.on('uncaughtException', (e) => {
    console.error(`${name} could not finish: ${e?.message ?? e}. This is a problem with the input or the script, not a finding; nothing was checked after it.`);
    process.exit(EXIT_COULD_NOT_RUN);
  });
}

// Masks anything in a text excerpt that looks like a secret, keeping only its first few characters.
export function redact(text, patterns) {
  let out = String(text ?? '');
  for (const [re] of patterns) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
    out = out.replace(g, (m) => `${m.slice(0, 6)}…[redacted]`);
  }
  return out;
}

// Resolves a path written in a project document against the project root and says whether it stays inside
// the root: "../../file", an absolute path, and a symlink that points out of the project are outside.
// Outside paths are never read, so a document cannot make a check read or print files from elsewhere.
const within = (base, target) => {
  const rel = relative(base, target);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
};
export function projectPath(root, written) {
  const base = resolve(root);
  const path = resolve(base, String(written));
  if (!within(base, path)) return { path, inside: false };
  if (!existsSync(path)) return { path, inside: true };
  try {
    return { path, inside: within(realpathSync(base), realpathSync(path)) };
  } catch {
    return { path, inside: false };
  }
}
