#!/usr/bin/env node
// Read-only consistency checks for the web-creator plugin repository.
// Usage: node scripts/check-plugin.mjs [plugin-root] [--json]
// Exit codes: 0 = no errors, 1 = errors found, 2 = the folder is not a plugin.
// Uses only the Node.js standard library (Node 18 or newer). Writes nothing.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const root = resolve(args.find((a) => !a.startsWith('--')) ?? '.');
const errors = [];
const add = (file, line, message, fix) => errors.push({ file: relative(root, file) || '.', line, message, fix });

if (!existsSync(join(root, '.claude-plugin', 'plugin.json'))) {
  console.error(`Not a plugin: ${join(root, '.claude-plugin', 'plugin.json')} is missing.`);
  process.exit(2);
}

const read = (p) => readFileSync(p, 'utf8');
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '.git' || name === 'node_modules') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

// Minimal frontmatter reader: top-level "key: value" lines between the first two --- lines.
// A value written as a YAML block scalar (">" or "|") takes the indented lines below it.
function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) return null;
  const data = {};
  let block = null;
  for (const line of m[1].split(/\r?\n/)) {
    if (block && (/^\s+\S/.test(line) || line.trim() === '')) {
      data[block] = [data[block], line.trim()].filter(Boolean).join(' ');
      continue;
    }
    block = null;
    const kv = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    if (/^[>|][+-]?$/.test(kv[2])) { block = kv[1]; data[block] = ''; continue; }
    data[kv[1]] = kv[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return { data };
}

// Fenced code blocks: a fence closes only with the same character and at least the same length.
function fenceTracker() {
  let open = null;
  return (line) => {
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (!f) return open !== null;
    if (open === null) { open = f[1]; return true; }
    if (f[1][0] === open[0] && f[1].length >= open.length && line.trim() === f[1]) { open = null; }
    return true;
  };
}
const decode = (s) => { try { return decodeURIComponent(s); } catch { return null; } };

// GitHub-style heading anchors.
function anchorsOf(text) {
  const seen = new Map();
  const anchors = new Set();
  const inFence = fenceTracker();
  for (const line of text.split(/\r?\n/)) {
    if (inFence(line)) continue;
    const h = line.match(/^#{1,6}\s+(.*?)\s*#*\s*$/);
    if (!h) continue;
    let slug = h[1].toLowerCase().replace(/`/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
    const n = seen.get(slug) ?? 0;
    seen.set(slug, n + 1);
    anchors.add(n ? `${slug}-${n}` : slug);
  }
  return anchors;
}

// 1. Manifests
let plugin;
try { plugin = JSON.parse(read(join(root, '.claude-plugin', 'plugin.json'))); }
catch (e) { add(join(root, '.claude-plugin', 'plugin.json'), 1, `invalid JSON: ${e.message}`, 'fix the JSON syntax'); }
if (plugin && !/^\d+\.\d+\.\d+$/.test(plugin.version ?? '')) {
  add(join(root, '.claude-plugin', 'plugin.json'), 1, `version "${plugin.version}" is not MAJOR.MINOR.PATCH`, 'set a semantic version');
}
const mpPath = join(root, '.claude-plugin', 'marketplace.json');
if (existsSync(mpPath)) {
  try {
    const mp = JSON.parse(read(mpPath));
    const names = (mp.plugins ?? []).map((p) => p.name);
    if (plugin && !names.includes(plugin.name)) add(mpPath, 1, `no marketplace entry named "${plugin.name}"`, 'add the plugin to the plugins list');
  } catch (e) { add(mpPath, 1, `invalid JSON: ${e.message}`, 'fix the JSON syntax'); }
}

// 2. Skills
const skillsDir = join(root, 'skills');
const skills = existsSync(skillsDir) ? readdirSync(skillsDir).filter((d) => existsSync(join(skillsDir, d, 'SKILL.md'))).sort() : [];
for (const name of skills) {
  const file = join(skillsDir, name, 'SKILL.md');
  const text = read(file);
  const fm = frontmatter(text);
  if (!fm) { add(file, 1, 'missing frontmatter', 'start the file with --- name and description ---'); continue; }
  if (fm.data.name !== name) add(file, 2, `name "${fm.data.name}" does not match folder "${name}"`, 'make the name equal the folder name');
  const d = fm.data.description ?? '';
  if (!d) add(file, 3, 'missing description', 'describe what the skill does and when to use it');
  // Claude Code lists every skill's description inside a small budget and cuts from the end,
  // so the description stays short and says when to use the skill near its start.
  if (d.length > 600) add(file, 3, `description is ${d.length} characters (keep it at 600 or fewer)`, 'say what the skill does in one sentence, then when to use it, then the "Not for" clause');
  const useAt = d.search(/\bUse (?:when|after|before|at)\b/);
  if (d && fm.data['disable-model-invocation'] !== 'true' && (useAt < 0 || useAt > 200)) {
    add(file, 3, 'description does not say "Use when ..." within its first 200 characters', 'put the trigger right after the first sentence');
  }
  if (/^description: (?!["'>|]).*: /m.test(text.slice(0, text.indexOf('\n---', 4)))) {
    add(file, 3, 'description has a colon followed by a space but is not quoted', 'reword it without ": ", or put the description in double quotes');
  }
  if (d && !/Not for /.test(d)) add(file, 3, 'description has no "Not for ... (use X)" clause', 'name the neighboring skill that owns nearby work');
  if (!/^## Gotchas\s*$/m.test(text)) add(file, 1, 'no "## Gotchas" section', 'add one Gotchas section written as symptom, cause, fix');
  const lines = text.split('\n').length;
  if (lines >= 500) add(file, 1, `${lines} lines (keep SKILL.md under 500)`, 'move long material to a reference file');
}

// 3. Agents
const agentsDir = join(root, 'agents');
const agents = existsSync(agentsDir) ? readdirSync(agentsDir).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).sort() : [];
for (const name of agents) {
  const file = join(agentsDir, `${name}.md`);
  const fm = frontmatter(read(file));
  if (!fm) { add(file, 1, 'missing frontmatter', 'add --- name, description, tools ---'); continue; }
  if (fm.data.name !== name) add(file, 2, `name "${fm.data.name}" does not match file "${name}.md"`, 'make the name equal the file name');
  if (!fm.data.description) add(file, 3, 'missing description', 'say when Claude should delegate to this agent');
  if (!fm.data.tools) add(file, 1, 'no tools list', 'list only the tools the agent needs');
  if (name.endsWith('-auditor')) {
    const extra = (fm.data.tools ?? '').split(',').map((t) => t.trim()).filter((t) => t && !['Read', 'Grep', 'Glob'].includes(t));
    if (extra.length) add(file, 4, `auditor has tools that can change things: ${extra.join(', ')}`, 'auditors are read-only: tools: Read, Grep, Glob');
  }
}

// 4. Links in Markdown files
const mdFiles = walk(root).filter((p) => p.endsWith('.md'));
const anchorCache = new Map();
const anchorsFor = (p) => { if (!anchorCache.has(p)) anchorCache.set(p, anchorsOf(read(p))); return anchorCache.get(p); };
// ${CLAUDE_PLUGIN_ROOT} is replaced only in the body of a skill or an agent. A file Claude
// reads from disk keeps the literal text, so those files write <plugin>/ and say what it means.
const PLUGIN_NOTE = /`<plugin>` is the web-creator plugin folder/;
const SINGLE_MODE_SKILLS = ['new-site', 'site-brief', 'deploy'];
for (const file of mdFiles) {
  const rel = relative(root, file).split('\\').join('/');
  const text = read(file);
  const lines = text.split(/\r?\n/);
  const isBody = /^(skills\/[^/]+\/SKILL\.md|agents\/[^/]+\.md)$/.test(rel);
  const readFromDisk = !isBody && /^(references|skills|agents)\//.test(rel);
  const skill = rel.match(/^skills\/([^/]+)\/SKILL\.md$/)?.[1];
  if (readFromDisk && /<plugin>\//.test(text) && !PLUGIN_NOTE.test(text)) {
    add(file, 1, 'uses <plugin>/ without saying what it means', 'add under the title: In this file, `<plugin>` is the web-creator plugin folder, ...');
  }
  const inFence = fenceTracker();
  lines.forEach((line, i) => {
    const fenced = inFence(line);
    for (const m of line.matchAll(/(\$\{CLAUDE_PLUGIN_ROOT\}|<plugin>)\/([\w./-]+)/g)) {
      const path = m[2].replace(/[.,;:]+$/, '');
      if (!existsSync(join(root, path))) add(file, i + 1, `missing plugin file: ${m[1]}/${path}`, 'fix the path');
    }
    if (readFromDisk && line.includes('${CLAUDE_PLUGIN_ROOT}')) {
      add(file, i + 1, '${CLAUDE_PLUGIN_ROOT} in a file that is read from disk, where it is not replaced', 'write <plugin>/ and say what it means under the title');
    }
    if ((isBody || readFromDisk) && /\bnode\s+(?:\$\{CLAUDE_PLUGIN_ROOT\}|<plugin>)\//.test(line)) {
      add(file, i + 1, 'plugin script path without quotes', 'write node "<path>": a plugin folder with a space in its path breaks the command');
    }
    if (skill && !SINGLE_MODE_SKILLS.includes(skill) && line.includes('autonomous-preview') && !line.includes('autonomous-production')) {
      add(file, i + 1, 'names autonomous-preview without autonomous-production', 'a rule for an autonomous run names both modes');
    }
    if (fenced) return;
    const prose = line.replace(/`[^`]*`/g, '');
    for (const m of prose.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = m[1];
      if (/^(https?:|mailto:)/.test(target)) continue;
      const [pathPart, rawAnchor] = target.split('#');
      const path = decode(pathPart);
      const anchor = rawAnchor === undefined ? undefined : decode(rawAnchor);
      if (path === null || anchor === null) { add(file, i + 1, `malformed link: ${target}`, 'escape a literal % as %25'); continue; }
      // A leading slash means the repository root, as on GitHub.
      const dest = path ? (path.startsWith('/') ? join(root, path) : resolve(dirname(file), path)) : file;
      if (!existsSync(dest)) { add(file, i + 1, `broken link: ${target}`, 'fix the path or remove the link'); continue; }
      if (anchor && dest.endsWith('.md') && !anchorsFor(dest).has(anchor)) {
        add(file, i + 1, `missing anchor: ${target}`, 'link to an existing heading');
      }
    }
  });
}

// 5. Inventories
function tableNames(file, section, pattern) {
  if (!existsSync(file)) return null;
  const text = read(file);
  const start = text.indexOf(section);
  if (start < 0) { add(file, 1, `section "${section}" not found`, 'restore the section heading'); return null; }
  const rest = text.slice(start + section.length);
  const end = rest.search(/\n## /);
  const body = end < 0 ? rest : rest.slice(0, end);
  return [...body.matchAll(pattern)].map((m) => m[1]).sort();
}
function compare(file, label, listed, actual) {
  if (!listed) return;
  for (const n of actual) if (!listed.includes(n)) add(file, 1, `${label} "${n}" exists but is not listed`, `add ${n} to the table`);
  for (const n of listed) if (!actual.includes(n)) add(file, 1, `${label} "${n}" is listed but does not exist`, `remove ${n} from the table or add the file`);
}
const readme = join(root, 'README.md');
const components = tableNames(readme, '## What is in the plugin', /^\| ((?:Skill|Agent) `[a-z0-9-]+`)/gm);
const named = (kind) => components && components.filter((c) => c.startsWith(kind)).map((c) => c.match(/`(.+)`/)[1]).sort();
compare(readme, 'skill', named('Skill'), skills);
compare(readme, 'agent', named('Agent'), agents);
const filesIn = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md' && !f.startsWith('_')).sort() : []);
const profilesReadme = join(root, 'references', 'profiles', 'README.md');
compare(profilesReadme, 'profile', tableNames(profilesReadme, '## Profile list', /^\|[^|]*\| `([\w-]+\.md)`/gm), filesIn(join(root, 'references', 'profiles')));
const stacksReadme = join(root, 'references', 'stacks', 'README.md');
compare(stacksReadme, 'stack guide', tableNames(stacksReadme, '## Available guides', /^\|[^|]*\| `([\w-]+\.md)`/gm), filesIn(join(root, 'references', 'stacks')));
const modulesReadme = join(root, 'references', 'modules', 'README.md');
compare(modulesReadme, 'module', tableNames(modulesReadme, '## Module list', /^\|[^|]*\| `([\w-]+\.md)`/gm), filesIn(join(root, 'references', 'modules')));

// Counts written as words, for example "all twelve skills" or "the four web-creator agents".
for (const file of [readme, join(root, 'docs', 'user-guide.md')].filter(existsSync)) {
  read(file).split(/\r?\n/).forEach((line, i) => {
    for (const m of line.matchAll(/\b(?:all|the)\s+([a-z]+)\s+(?:web-creator\s+)?(skills|agents)\b/gi)) {
      const n = NUMBER_WORDS.indexOf(m[1].toLowerCase());
      if (n < 0) continue;
      const actual = m[2].toLowerCase() === 'skills' ? skills.length : agents.length;
      if (n !== actual) add(file, i + 1, `says "${m[0]}" but there are ${actual} ${m[2].toLowerCase()}`, `write "${NUMBER_WORDS[actual] ?? actual}"`);
    }
  });
}

// Report
if (asJson) {
  console.log(JSON.stringify({ tool: 'check-plugin', root, skills: skills.length, agents: agents.length, error_count: errors.length, errors }, null, 2));
} else {
  for (const e of errors) console.log(`ERROR ${e.file}:${e.line}: ${e.message}\n  fix: ${e.fix}`);
  console.log(`Summary: ${skills.length} skills, ${agents.length} agents, ${mdFiles.length} Markdown files checked, ${errors.length} error(s).`);
}
process.exit(errors.length ? 1 : 0);
