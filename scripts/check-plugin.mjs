#!/usr/bin/env node
// Read-only consistency checks for the web-creator plugin repository.
// Usage: node scripts/check-plugin.mjs [plugin-root] [--json] [--no-exec]
// Exit codes: 0 = no errors, 1 = errors found, 2 = the folder is not a plugin, 3 = the check could not run
// (an unknown option, or a file it could not read).
// Uses only the Node.js standard library (Node 18 or newer). Writes nothing.
// IT RUNS CODE FROM THE FOLDER IT CHECKS: to check the catalog data with the same rules as the scripts that read
// it, it starts <plugin-root>/scripts/stylekit-shortlist.mjs and <plugin-root>/scripts/inspo-candidates.mjs with
// --validate-data. Checking a plugin you do not trust, pass --no-exec: those two runs are skipped, the data is
// checked only by this script's own subset, and the report says so in a warning. A missing script is a warning too.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, relative, dirname, resolve } from 'node:path';
import { cliArgs, exitOnCrash, isMap } from './lib/cli.mjs';

exitOnCrash('check-plugin');
const { values: opts, positionals } = cliArgs('check-plugin', process.argv.slice(2), { booleans: ['json', 'no-exec'] });
const asJson = opts.json === true;
const noExec = opts['no-exec'] === true;
const root = resolve(positionals[0] ?? '.');
const errors = [];
const warnings = [];
const warn = (file, line, message, fix) => warnings.push({ file: relative(root, file).split('\\').join('/') || '.', line, message, fix });
// Paths are shown with forward slashes on every OS, so reports and tests read the same on Windows.
const add = (file, line, message, fix) => errors.push({ file: relative(root, file).split('\\').join('/') || '.', line, message, fix });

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
if (plugin !== undefined && !isMap(plugin)) {
  add(join(root, '.claude-plugin', 'plugin.json'), 1, `the manifest is ${plugin === null ? 'null' : Array.isArray(plugin) ? 'a list' : 'a single value'}, not an object`, 'write a JSON object with name, version, and description');
  plugin = undefined;
}
if (plugin && (typeof plugin.name !== 'string' || !/^[a-z0-9-]+$/.test(plugin.name))) {
  add(join(root, '.claude-plugin', 'plugin.json'), 1, `name ${JSON.stringify(plugin.name)} is not a kebab-case string`, 'set "name" to the plugin name, for example "web-creator"');
}
if (plugin && !/^\d+\.\d+\.\d+$/.test(plugin.version ?? '')) {
  add(join(root, '.claude-plugin', 'plugin.json'), 1, `version "${plugin.version}" is not MAJOR.MINOR.PATCH`, 'set a semantic version');
}
// The README states the version users are reading about; it must be the manifest's.
const readmePath = join(root, 'README.md');
if (plugin?.version && existsSync(readmePath)) {
  const stated = read(readmePath).match(/^Version: (\d+\.\d+\.\d+)/m)?.[1];
  if (!stated) add(readmePath, 1, 'the README does not state the plugin version (a line "Version: X.Y.Z.")', `add "Version: ${plugin.version}." under the title`);
  else if (stated !== plugin.version) add(readmePath, 1, `the README says version ${stated}, plugin.json says ${plugin.version}`, 'update both at a release');
}
const mpPath = join(root, '.claude-plugin', 'marketplace.json');
if (existsSync(mpPath)) {
  try {
    const mp = JSON.parse(read(mpPath));
    if (!isMap(mp)) add(mpPath, 1, `the marketplace file is ${mp === null ? 'null' : Array.isArray(mp) ? 'a list' : 'a single value'}, not an object`, 'write a JSON object with name, owner, and plugins');
    else if (!Array.isArray(mp.plugins) || mp.plugins.some((p) => !isMap(p))) add(mpPath, 1, '"plugins" is not a list of objects', 'write "plugins": [{ "name": ..., "source": ... }]');
    else if (plugin && !mp.plugins.map((p) => p.name).includes(plugin.name)) add(mpPath, 1, `no marketplace entry named "${plugin.name}"`, 'add the plugin to the plugins list');
    else if (plugin) {
      // One description everywhere: a shorter marketplace text sets different expectations from the
      // manifest's, and two texts drift apart at every release.
      const entry = mp.plugins.find((p) => p.name === plugin.name);
      if ('description' in entry && entry.description !== plugin.description) add(mpPath, 1, `the marketplace description of "${plugin.name}" differs from the description in plugin.json`, 'copy the plugin.json description into the marketplace entry, or leave the entry without a description');
      if ('version' in entry && entry.version !== plugin.version) add(mpPath, 1, `the marketplace version of "${plugin.name}" is ${entry.version}, plugin.json says ${plugin.version}`, 'keep one version; update both at a release');
    }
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
  if (fm.data['disable-model-invocation'] !== 'true' && !fm.data['argument-hint']) add(file, 3, 'no argument-hint', 'say in brackets what the user may type after the command, for example "[page or path, empty = whole site]"');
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
    // Step numbers change when a skill changes; another file names the step instead (page-builder once skipped two steps).
    for (const m of line.matchAll(/[Ss]teps? \d+[a-z]?(?: (?:to|and|or) \d+[a-z]?)? (?:of|in) (?:the )?`(?:web-creator:)?([a-z0-9-]+)`|`(?:web-creator:)?([a-z0-9-]+)`(?: skill)?,? steps? \d+/g)) {
      const target = m[1] ?? m[2];
      if (skills.includes(target) && target !== skill) add(file, i + 1, `refers to a step of ${target} by its number: "${m[0]}"`, `name the step instead, for example "Run the existing checks" in \`${target}\``);
    }
    // A secret search that prints patches puts key values into the conversation (audit-backend, secret search).
    if (/\bgit\s+(?:log|show)\b[^`\n]*\s(?:-p|--patch|-u)\b/.test(line) || /\bgit\s+log\s+-[a-zA-Z]*p[a-zA-Z]*\s+-G\b/.test(line)) {
      add(file, i + 1, 'a git command that prints patches', 'search for locations only (git grep -l, git log --name-only -G); a patch can print a secret value');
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
const referencesReadme = join(root, 'references', 'README.md');
compare(referencesReadme, 'reference file', tableNames(referencesReadme, '## Files by stage', /^\|[^|]*\| `([\w-]+\.md)`/gm), filesIn(join(root, 'references')));

// The Folders table of the references index lists every folder under references/, and nothing else.
compare(referencesReadme, 'reference folder', tableNames(referencesReadme, '## Folders', /^\| `([\w-]+)\/` \|/gm),
  existsSync(join(root, 'references')) ? readdirSync(join(root, 'references'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : []);

// The roadmap states the current version and the counts a reader trusts first; both must match the plugin.
const roadmapPath = join(root, 'docs', 'roadmap.md');
if (existsSync(roadmapPath)) {
  const text = read(roadmapPath);
  const lineOf = (re) => { const i = text.split(/\r?\n/).findIndex((l) => re.test(l)); return i < 0 ? 1 : i + 1; };
  const current = text.match(/^Current version: (\d+\.\d+\.\d+)/m)?.[1];
  if (plugin?.version) {
    if (!current) add(roadmapPath, 1, 'the roadmap does not state "Current version: X.Y.Z"', `add "Current version: ${plugin.version}, <date>." under the title`);
    else if (current !== plugin.version) add(roadmapPath, lineOf(/^Current version:/), `the roadmap says current version ${current}, plugin.json says ${plugin.version}`, 'update the roadmap at every release');
  }
  const s1 = text.match(/\n## 1\.[^\n]*\n([\s\S]*?)(?=\n## )/)?.[1] ?? '';
  const at = s1.match(/^At v(\d+\.\d+\.\d+):/m)?.[1];
  if (plugin?.version && s1 && at !== plugin.version) add(roadmapPath, lineOf(/^At v\d/), `section 1 describes v${at ?? '?'}, plugin.json says ${plugin.version}`, 'update "At vX.Y.Z:" and the counts below it');
  const scenarios = existsSync(join(root, 'evals', 'scenarios')) ? readdirSync(join(root, 'evals', 'scenarios')).filter((f) => /^\d+-.*\.md$/.test(f)).length : null;
  let triggers = null;
  try { const t = JSON.parse(read(join(root, 'evals', 'triggers.json'))); triggers = Array.isArray(t?.cases) ? t.cases.length : null; } catch { /* reported by run-triggers --check */ }
  for (const [label, actual] of [['skills', skills.length], ['scenarios', scenarios], ['trigger cases', triggers]]) {
    const stated = s1.match(new RegExp(`\\*\\*(\\d+) ${label}\\*\\*`))?.[1];
    if (actual === null || !s1) continue;
    if (stated === undefined) add(roadmapPath, lineOf(/^## 1\./), `section 1 does not state the number of ${label} in bold`, `write "**${actual} ${label}**"`);
    else if (Number(stated) !== actual) add(roadmapPath, lineOf(new RegExp(`\\*\\*${stated} ${label}\\*\\*`)), `section 1 says ${stated} ${label}, there are ${actual}`, `write "**${actual} ${label}**"`);
  }
}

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

// 6. StyleKit data integrity (only when references/stylekit/ exists): the vendored index and the
// web-creator annotations must agree with each other and with their own headers.
const stylekitDir = join(root, 'references', 'stylekit');
if (existsSync(stylekitDir)) {
  const indexPath = join(stylekitDir, 'index.md');
  const annotationsPath = join(stylekitDir, 'annotations.yaml');
  for (const p of [indexPath, annotationsPath]) {
    if (!existsSync(p)) add(p, 1, `StyleKit data file references/stylekit/${p.split(/[\\/]/).pop()} is missing`, 'restore the vendored index and annotations together; one without the other cannot be checked');
  }
  const ENUMS = {
    kind: ['visual', 'layout', 'brand-inspired'],
    category: ['expressive', 'modern', 'retro', 'minimal'],
    temperature: ['calm', 'precise', 'playful', 'premium', 'institutional', 'warm', 'raw', 'nostalgic', 'futuristic', 'handcrafted'],
    energy: ['calm', 'lively', 'cinematic'],
    density: ['low', 'medium', 'high'],
    typography: ['serif-display', 'grotesque', 'geometric-sans', 'mono-led', 'handwritten', 'display-condensed', 'system-neutral'],
    color_behavior: ['muted-paper', 'saturated-blocks', 'neon-dark', 'pastel-soft', 'monochrome', 'gradient-led', 'brand-locked'],
    shape: ['sharp', 'soft-rounded', 'pill', 'organic', 'mixed'],
    texture: ['none', 'paper', 'grain', 'glass', 'clay', 'chrome', 'halftone', 'pixel', 'material-photo'],
    asset_dependency: ['identity', 'supporting', 'none'],
    asset_kind: ['photos', 'illustration', '3d', 'video', 'none'],
    implementation_cost: ['low', 'medium', 'high'],
    generic_risk: ['low', 'medium', 'high'],
    costume_risk: ['low', 'medium', 'high'],
    font_license_risk: ['low', 'medium', 'high', 'unknown'],
    a11y_downgradable: ['yes', 'partial', 'no'],
  };
  // Index: the Markdown table whose header starts with "| Slug |"; other tables are ignored.
  const index = new Map();
  if (existsSync(indexPath)) {
    const text = read(indexPath);
    for (const [pattern, label] of [[/snapshot/i, 'a snapshot date'], [/\bMIT\b/, 'the MIT license'], [/StyleKit/, 'StyleKit attribution'], [/AnxForever/, 'AnxForever attribution']]) {
      if (!pattern.test(text)) add(indexPath, 1, `the StyleKit index header does not record ${label}`, 'keep the provenance header: source, snapshot date, MIT license, and attribution to StyleKit / AnxForever');
    }
    const cells = (t) => t.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    let header = null;
    text.split(/\r?\n/).forEach((line, i) => {
      if (!header) {
        if (/^\s*\|/.test(line) && cells(line)[0]?.toLowerCase() === 'slug') header = cells(line).map((c) => c.toLowerCase());
        return;
      }
      if (!/^\s*\|/.test(line)) { header = null; return; }
      if (/^\s*\|[\s:|-]+\|\s*$/.test(line)) return;
      const row = cells(line);
      const slug = (row[0] ?? '').replace(/`/g, '');
      if (row.length !== header.length) { add(indexPath, i + 1, `index row for "${slug}" has ${row.length} columns, the header has ${header.length}`, 'a row whose columns do not line up is rejected at refresh, not repaired quietly'); return; }
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) { add(indexPath, i + 1, `index slug "${slug}" is not a slug`, 'slugs are lowercase words joined by hyphens'); return; }
      if (index.has(slug)) { add(indexPath, i + 1, `duplicate index slug "${slug}"`, 'each style appears once in the index'); return; }
      const category = row[header.indexOf('category')];
      if (category !== undefined && !ENUMS.category.includes(category)) add(indexPath, i + 1, `index category "${category}" for ${slug} is not known`, `use one of ${ENUMS.category.join(', ')}`);
      index.set(slug, { slug, name: row[header.indexOf('style')] ?? slug, category, line: i + 1 });
    });
    if (!index.size) add(indexPath, 1, 'the StyleKit index has no style table rows', 'keep the "| Slug | Style | Category | Definition | Page |" table');
  }
  // Annotations: a YAML subset of flat maps with flow lists, quoted or bare scalars, true/false.
  if (existsSync(annotationsPath)) {
    const scalar = (raw) => {
      const v = raw.trim();
      if (v.startsWith('[') && v.endsWith(']')) {
        const inner = v.slice(1, -1).trim();
        return inner ? inner.split(',').map((s) => scalar(s)) : [];
      }
      if (v.startsWith('"')) { try { return JSON.parse(v); } catch { return v; } }
      if (v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1);
      if (v === 'true') return true;
      if (v === 'false') return false;
      return v;
    };
    const entries = [];
    let current = null;
    let coverage = null;
    read(annotationsPath).split(/\r?\n/).forEach((line, i) => {
      const n = i + 1;
      if (line.includes('\t')) { add(annotationsPath, n, 'tab character in annotations', 'the YAML subset uses two-space indentation, no tabs'); return; }
      if (!line.trim()) return;
      if (line.startsWith('#')) {
        const m = line.match(/(\d+)\s+of\s+(\d+)\s+annotated(?:\s*\((\d+)\s+visual,\s*(\d+)\s+layout,\s*(\d+)\s+brand-inspired\))?/);
        if (m && !coverage) coverage = { annotated: Number(m[1]), total: Number(m[2]), kinds: m[3] ? { visual: Number(m[3]), layout: Number(m[4]), 'brand-inspired': Number(m[5]) } : null, n };
        return;
      }
      const start = line.match(/^- slug:\s*(.+)$/);
      if (start) { current = { slug: scalar(start[1]), line: n, fields: new Map() }; entries.push(current); return; }
      const field = line.match(/^  ([a-z0-9_]+):\s*(.*)$/);
      if (field && current) {
        if (current.fields.has(field[1])) add(annotationsPath, n, `duplicate field "${field[1]}" for ${current.slug}`, 'each annotation field appears once');
        current.fields.set(field[1], { value: scalar(field[2]), n });
        current[field[1]] = scalar(field[2]);
        return;
      }
      add(annotationsPath, n, `line does not fit the annotations YAML subset: ${line.trim().slice(0, 80)}`, 'flat maps, two-space indentation, flow lists, no anchors or multi-line strings');
    });
    if (!entries.length) add(annotationsPath, 1, 'the StyleKit annotations have no entries', 'annotate at least the styles selection may choose');
    if (!coverage) add(annotationsPath, 1, 'the annotations header does not state coverage ("N of M annotated")', 'report coverage honestly in the header, with the snapshot date');
    else {
      if (coverage.annotated !== entries.length) add(annotationsPath, coverage.n, `the header says ${coverage.annotated} of ${coverage.total} annotated but there are ${entries.length} annotation entries`, 'make the coverage line match the entries below it');
      if (index.size && coverage.total !== index.size) add(annotationsPath, coverage.n, `the header says ${coverage.annotated} of ${coverage.total} annotated but the index has ${index.size} style rows`, 'make the coverage line match the index rows');
      if (coverage.kinds) {
        for (const [kind, count] of Object.entries(coverage.kinds)) {
          const actual = entries.filter((e) => e.kind === kind).length;
          if (actual !== count) add(annotationsPath, coverage.n, `the header says ${count} ${kind} annotations but there are ${actual}`, 'make the coverage breakdown match the entries below it');
        }
      }
    }
    const seen = new Set();
    for (const e of entries) {
      if (seen.has(e.slug)) add(annotationsPath, e.line, `duplicate annotation slug "${e.slug}"`, 'each style is annotated once');
      seen.add(e.slug);
      const inIndex = index.get(e.slug);
      if (index.size && !inIndex) add(annotationsPath, e.line, `annotation slug "${e.slug}" is not in the StyleKit index`, 'fix the slug, or add the style to the index at a catalog refresh');
      if (inIndex && e.category !== undefined && inIndex.category !== undefined && e.category !== inIndex.category) {
        add(annotationsPath, e.fields.get('category')?.n ?? e.line, `annotation category "${e.category}" for ${e.slug} does not match the index category "${inIndex.category}"`, 'category is copied from the catalog; make the two agree');
      }
      for (const [fieldName, allowed] of Object.entries(ENUMS)) {
        const f = e.fields.get(fieldName);
        if (!f) { add(annotationsPath, e.line, `annotation "${e.slug}" has no "${fieldName}"`, `give ${fieldName}: one of ${allowed.join(', ')}`); continue; }
        const values = Array.isArray(f.value) ? f.value : [f.value];
        if (fieldName === 'temperature' && !values.length) add(annotationsPath, f.n, `annotation "${e.slug}" has an empty temperature list`, 'name at least one temperature');
        for (const v of values) {
          if (!allowed.includes(v)) add(annotationsPath, f.n, `annotation "${e.slug}" ${fieldName} value "${v}" is not known`, `use one of ${allowed.join(', ')}; new values only through a deliberate reference change`);
        }
      }
      const primary = e.fields.get('primary_temperature');
      if (!primary) add(annotationsPath, e.line, `annotation "${e.slug}" has no "primary_temperature"`, 'give the one temperature the style mainly reads as');
      else {
        if (!ENUMS.temperature.includes(primary.value)) add(annotationsPath, primary.n, `annotation "${e.slug}" primary_temperature "${primary.value}" is not known`, `use one of ${ENUMS.temperature.join(', ')}`);
        else if (Array.isArray(e.temperature) && !e.temperature.includes(primary.value)) {
          add(annotationsPath, primary.n, `annotation "${e.slug}" primary_temperature "${primary.value}" is not in its temperature list`, 'the primary temperature must be one of the listed temperatures');
        }
      }
      const producible = e.fields.get('asset_producible');
      if (!producible) add(annotationsPath, e.line, `annotation "${e.slug}" has no "asset_producible"`, 'give true or false: can the project produce the asset itself');
      else if (typeof producible.value !== 'boolean') add(annotationsPath, producible.n, `annotation "${e.slug}" asset_producible "${producible.value}" is not true or false`, 'write asset_producible: true or false');
      const family = e.fields.get('family');
      if (!family) add(annotationsPath, e.line, `annotation "${e.slug}" has no "family"`, 'give the family token; a style without variants uses its own slug');
      else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(family.value))) add(annotationsPath, family.n, `annotation "${e.slug}" family "${family.value}" is not a slug-like token`, 'variants of one family share the token; every other style uses its own slug');
      const notes = e.fields.get('notes');
      if (!notes || typeof notes.value !== 'string' || !notes.value.trim()) add(annotationsPath, notes?.n ?? e.line, `annotation "${e.slug}" has no notes sentence`, 'an annotation without a judgement sentence is only a label; say when the style is right and when it lies');
    }
  }
  // The shortlist script is the real reader of this data, and its schema is the full one (list
  // vocabularies, field order, layout-only fields). Run it in validate-only mode so the plugin
  // cannot pass this check while the script refuses the same files.
  const script = join(root, 'scripts', 'stylekit-shortlist.mjs');
  if (existsSync(indexPath) && existsSync(annotationsPath) && noExec) {
    warn(script, 1, 'not run (--no-exec): the StyleKit data was checked only by check-plugin\'s own subset', 'run without --no-exec on a copy you trust, so the shortlist script checks the full schema');
  } else if (existsSync(indexPath) && existsSync(annotationsPath) && !existsSync(script)) {
    warn(script, 1, 'scripts/stylekit-shortlist.mjs is missing, so the StyleKit data was checked only by check-plugin\'s own subset', 'restore the script; it is the real reader of this data');
  } else if (existsSync(indexPath) && existsSync(annotationsPath)) {
    const r = spawnSync(process.execPath, [script, '--validate-data', '--index', indexPath, '--annotations', annotationsPath], { encoding: 'utf8', timeout: 60000 });
    if (r.status !== 0) {
      const why = (r.stderr || r.stdout || r.error?.message || `exit ${r.status}`).trim().replace(/^error:\s*/, '').split(/\r?\n/)[0];
      add(annotationsPath, 1, `the shortlist script rejects the StyleKit data: ${why}`, 'fix the data the script names; check-plugin and the script must accept the same files');
    }
  }
}

// 7. Inspo index integrity (only when references/inspo/ exists): the slim index must keep its provenance and
// license, sit next to the upstream license text, and pass the candidate script's own schema check, so the
// plugin check and the script always accept the same file.
const inspoDir = join(root, 'references', 'inspo');
if (existsSync(inspoDir)) {
  const tsv = join(inspoDir, 'sites.tsv');
  const license = join(inspoDir, 'LICENSE');
  if (!existsSync(tsv)) add(tsv, 1, 'the Inspo index references/inspo/sites.tsv is missing', 'rebuild it with scripts/inspo-refresh.mjs from a pinned upstream commit');
  if (!existsSync(license)) add(license, 1, 'the Inspo license text references/inspo/LICENSE is missing', 'restore the MIT license text and copyright notice of Inspo (Together AI and contributors)');
  else if (!/Together AI/.test(read(license)) || !/MIT License/.test(read(license))) add(license, 1, 'references/inspo/LICENSE is not the MIT license of Together AI and contributors', 'restore the upstream license text unchanged');
  const script = join(root, 'scripts', 'inspo-candidates.mjs');
  if (existsSync(tsv) && noExec) {
    warn(script, 1, 'not run (--no-exec): the Inspo index was not checked against the candidate script\'s schema, pinned hosts, or text limits', 'run without --no-exec on a copy you trust');
  } else if (existsSync(tsv) && !existsSync(script)) {
    warn(script, 1, 'scripts/inspo-candidates.mjs is missing, so the Inspo index was not checked against its schema, pinned hosts, or text limits', 'restore the script; it is the real reader of this index');
  } else if (existsSync(tsv)) {
    const r = spawnSync(process.execPath, [script, '--validate-data', '--index', tsv], { encoding: 'utf8', timeout: 60000 });
    if (r.status !== 0) {
      const why = (r.stderr || r.stdout || r.error?.message || `exit ${r.status}`).trim().replace(/^error:\s*/, '').split(/\r?\n/)[0];
      add(tsv, 1, `the candidate script rejects the Inspo index: ${why}`, 'fix the index or rebuild it with scripts/inspo-refresh.mjs; check-plugin and the script must accept the same file');
    }
  }
}

// Report
if (asJson) {
  console.log(JSON.stringify({ tool: 'check-plugin', root, skills: skills.length, agents: agents.length, no_exec: noExec, error_count: errors.length, errors, warning_count: warnings.length, warnings }, null, 2));
} else {
  if (noExec) console.log('WARN --no-exec: no script from the checked folder was run, so the catalog data had only check-plugin\'s own subset of checks.');
  for (const e of errors) console.log(`ERROR ${e.file}:${e.line}: ${e.message}\n  fix: ${e.fix}`);
  for (const w of warnings) console.log(`WARN ${w.file}:${w.line}: ${w.message}\n  fix: ${w.fix}`);
  console.log(`Summary: ${skills.length} skills, ${agents.length} agents, ${mdFiles.length} Markdown files checked, ${errors.length} error(s)${warnings.length ? `, ${warnings.length} warning(s)` : ''}.`);
}
process.exit(errors.length ? 1 : 0);
