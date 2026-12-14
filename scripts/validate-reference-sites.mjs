#!/usr/bin/env node
// Read-only check of the "## Reference sites" record in a project's docs/design-system.md: the decision on
// every candidate from the Inspo archive, written by the design-system skill under references/inspo.md.
// It checks that the material came first (rule 4: every material ID is registered), that every candidate
// is Accepted or Rejected with a reason from the subject (rule 1), that every accepted reference says what
// was borrowed, what was rejected, and what cannot transfer because the material differs (rule 2), that a
// scroll plan follows any accepted reference (rule 3), and that each site is in the vendored index. It also ties the
// record to its permissions (#58): candidates are decided only when the brief's switch is on, an accepted candidate
// was seen, and a seen screenshot names what allowed it (the contract's Network line naming a screenshot host in an
// autonomous run, the user's yes in guided mode).
// It cannot check that a reason is true, or that the page looks good: the rendered visual gate in
// build-page owns that (rule 5).
// Usage: node validate-reference-sites.mjs [project-root] [--json]
// Exit codes: 0 = no errors, 1 = errors found, 2 = nothing to check (no record and the brief does not ask
// for one), 3 = the check could not run.
// Uses only the Node.js standard library (Node 18 or newer). Writes nothing and changes nothing.

import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cliArgs, runCli, startsWithWord, tableCells } from './lib/cli.mjs';
import { parseIndex, DEFAULT_INDEX } from './inspo-candidates.mjs';
import { IMAGE_BASE, SCREEN_PAGE } from './inspo-refresh.mjs';
import { contractPermissions, fetchPermission } from './validate-execution-contract.mjs';

const read = (p) => readFileSync(p, 'utf8');
const strip = (v) => String(v ?? '').replace(/[*_`]/g, '').trim();
const blank = (v) => /^(|-|—|n\/a|none|tbd|todo)$/i.test(strip(v));
export const COLUMNS = ['site', 'role', 'decision', 'seen', 'subject reason', 'borrowed', 'rejected', 'not transferable'];
// The two hosts a screenshot is seen on: the screen pages and the image storage (references/inspo.md, step 4).
export const SCREENSHOT_HOSTS = [new URL(SCREEN_PAGE).host, new URL(IMAGE_BASE).host];
export const SCROLL = ['Sticks', 'Changes', 'Flows', 'Hero to action'];

// The brief's switch: "- Reference sites (Inspo archive): off | on". Returns { value, n } or null.
export function briefSwitch(briefText) {
  const lines = briefText.split(/\r?\n/);
  const at = lines.findIndex((l) => /^\s*-\s*Reference sites \(Inspo archive\):/i.test(l));
  if (at < 0) return null;
  return { value: strip(lines[at].replace(/^\s*-\s*Reference sites \(Inspo archive\):/i, '')).toLowerCase(), n: at + 1 };
}

function section(text, name) {
  let cur = null;
  let fence = null;
  const out = [];
  text.split(/\r?\n/).forEach((t, i) => {
    const f = t.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (f) { if (fence === null) fence = f[1]; else if (f[1][0] === fence[0] && f[1].length >= fence.length && t.trim() === f[1]) fence = null; }
    const h = fence === null && !f && t.match(/^##\s+(.*?)\s*$/);
    if (h) { cur = { title: h[1], line: i + 1, lines: [] }; out.push(cur); } else if (cur) cur.lines.push({ text: t, n: i + 1 });
  });
  return out.find((s) => startsWithWord(s.title.replace(/^\d+\.\s*/, ''), name)) ?? null;
}

export function checkReferenceSites(root, { indexPath = DEFAULT_INDEX } = {}) {
  const findings = [];
  const rel = (p) => relative(root, p).split('\\').join('/') || '.';
  const add = (level, file, line, message, fix) => findings.push({ level, file: rel(file), line, message, fix });
  const briefPath = join(root, 'docs', 'site-brief.md');
  const designPath = join(root, 'docs', 'design-system.md');
  const brief = existsSync(briefPath) ? read(briefPath) : '';
  const sw = briefSwitch(brief);
  if (sw && !['on', 'off'].includes(sw.value)) {
    add('ERROR', briefPath, sw.n, `the brief's "Reference sites (Inspo archive)" value "${sw.value}" is not on or off`, 'write "- Reference sites (Inspo archive): off" (the default) or "on"');
  }
  const sec = existsSync(designPath) ? section(read(designPath), 'Reference sites') : null;
  if (!sec) {
    if (sw?.value === 'on') {
      add('ERROR', designPath, 1, 'the brief turns Reference sites on but docs/design-system.md has no "## Reference sites" section', 'record the decision on every candidate in the form in references/inspo.md ("Recording the decision"), or "- Skipped: <reason>"');
    }
    return { found: false, asked: sw?.value === 'on', findings };
  }

  const field = (name) => {
    const re = new RegExp(`^\\s*-\\s*${name}:\\s*(.*)$`, 'i');
    const l = sec.lines.find((x) => re.test(x.text));
    return l ? { value: l.text.match(re)[1].trim(), n: l.n } : null;
  };
  const skipped = field('Skipped');
  if (skipped) {
    if (blank(skipped.value)) add('ERROR', designPath, skipped.n, 'the Reference sites section is skipped without a reason', 'say why, for example "- Skipped: the brief turns reference sites off" or "- Skipped: no subject material is registered yet"');
    return { found: true, asked: sw?.value === 'on', findings };
  }

  const archive = field('Archive');
  if (!archive || blank(archive.value)) add('ERROR', designPath, sec.line, 'the Reference sites section has no "- Archive:" line', 'name the Inspo snapshot date the script reported and the query file, for example "- Archive: Inspo snapshot 2026-12-13, query docs/reference-query.json"');
  const coverage = field('Coverage');
  if (!coverage || blank(coverage.value)) add('ERROR', designPath, sec.line, 'the Reference sites section has no "- Coverage:" line', 'copy how many sites share the subject\'s industries and whether the script called the archive thin for this subject');

  // Rule 4: material before references, registered where the content-and-assets skill keeps it.
  const material = field('Material first');
  if (!material || blank(material.value)) {
    add('ERROR', designPath, material?.n ?? sec.line, 'the Reference sites section has no "- Material first:" line with asset IDs', 'list the IDs of the subject\'s own material from the asset registry; without material, stop or register honestly labelled material first (references/inspo.md, rule 4)');
  } else {
    const registryPath = [join(root, 'docs', 'content-assets.md'), join(root, 'docs', 'content-assets.yaml')].find(existsSync);
    const registry = (registryPath ? read(registryPath) : '') + '\n' + brief;
    const ids = material.value.replace(/\([^)]*\)/g, '').split(/[,;]/).map((s) => strip(s).split(/\s+/)[0]).filter(Boolean);
    for (const id of ids) {
      const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (!new RegExp(`(^|[^\\w-])${escaped}([^\\w-]|$)`, 'm').test(registry)) {
        add('ERROR', designPath, material.n, `material "${id}" is not registered in docs/content-assets.md or the brief`, 'register the asset with its source, license, and status first; references come after the material');
      }
    }
  }

  // Rule 1 and 2: every candidate decided with a reason from the subject; accepted ones in three columns.
  const tableLines = sec.lines.filter((l) => /^\s*\|/.test(l.text));
  let accepted = 0;
  const seenRows = [];
  if (tableLines.length < 2) {
    add('ERROR', designPath, sec.line, 'the Reference sites section has no decision table', `add "| ${COLUMNS.map((c) => c[0].toUpperCase() + c.slice(1)).join(' | ')} |" with one row per candidate the script printed`);
  } else {
    const header = tableCells(tableLines[0].text).map((h) => h.toLowerCase());
    const col = Object.fromEntries(COLUMNS.map((c) => [c, header.indexOf(c)]));
    const missingCols = COLUMNS.filter((c) => col[c] < 0);
    for (const c of missingCols) add('ERROR', designPath, tableLines[0].n, `the decision table has no "${c}" column`, `use "| ${COLUMNS.map((x) => x[0].toUpperCase() + x.slice(1)).join(' | ')} |"`);
    const rows = tableLines.slice(2).map((l) => ({ cells: tableCells(l.text), n: l.n }));
    if (!rows.length) add('ERROR', designPath, tableLines[0].n, 'the decision table has no rows', 'one row per candidate the script printed, each Accepted or Rejected');
    let index = null;
    if (existsSync(indexPath)) {
      const parsed = parseIndex(read(indexPath));
      index = new Set(parsed.rows.flatMap((r) => [r.slug, r.site].filter(Boolean)));
    } else {
      add('ERROR', designPath, sec.line, 'the vendored Inspo index (references/inspo/sites.tsv) is not next to the checker, so the sites cannot be checked', 'restore references/inspo/sites.tsv');
    }
    if (!missingCols.length) {
      for (const r of rows) {
        const cell = (c) => r.cells[col[c]] ?? '';
        const site = strip(cell('site'));
        // A page of an indexed site (Inspo's "<site>--<path>" slug) is accepted; a site outside the pinned snapshot is not.
        if (index && !index.has(site) && !index.has(site.split('--')[0])) add('ERROR', designPath, r.n, `site "${site}" is not in the Inspo index`, 'use the slug the candidate script printed; a site outside the pinned snapshot waits for a refresh');
        const role = strip(cell('role')).toLowerCase();
        if (!['subject', 'structure-only'].includes(role)) add('ERROR', designPath, r.n, `Role "${strip(cell('role'))}" is not subject or structure-only`, 'copy the role the candidate script printed');
        const decision = strip(cell('decision')).toLowerCase();
        if (!['accepted', 'rejected'].includes(decision)) add('ERROR', designPath, r.n, `Decision "${strip(cell('decision'))}" for ${site} is not Accepted or Rejected`, 'decide every candidate; a candidate left undecided is the archive deciding');
        const seen = strip(cell('seen')).toLowerCase().match(/^(yes|no)\b/)?.[1];
        if (!seen) add('ERROR', designPath, r.n, `Seen "${strip(cell('seen'))}" for ${site} is not yes or no`, 'write yes when its screenshot was looked at, no otherwise');
        if (seen === 'yes') seenRows.push(r);
        if (decision === 'accepted' && seen !== 'yes') add('ERROR', designPath, r.n, `${site} is Accepted but its screenshot was not seen`, 'a candidate whose screenshot was not seen may only be Rejected (references/inspo.md, step 4)');
        if (blank(cell('subject reason'))) add('ERROR', designPath, r.n, `${site} has no subject reason`, 'say why this site does or does not fit this subject and its material, not why it looks good');
        if (decision === 'accepted') {
          accepted++;
          for (const c of ['borrowed', 'rejected', 'not transferable']) {
            if (blank(cell(c))) add('ERROR', designPath, r.n, `accepted reference ${site} has an empty "${c}" column`, 'an accepted reference says what is borrowed (one structural decision or a proportion), what is rejected, and what cannot transfer because the material differs');
          }
        }
      }
    }
  }

  // The switch and the permission (#58). A decided record while the switch is off means the references ran without
  // the user turning them on; a seen screenshot names what allowed the fetch, checked against the contract.
  if (tableLines.length >= 2 && sw?.value !== 'on') {
    add('ERROR', designPath, sec.line, `the record decides candidates but the brief's "Reference sites (Inspo archive)" is ${sw ? `"${sw.value}"` : 'missing (off by default)'}`, 'reference sites run only when the user turned them on in the brief; turn the switch on with the user, or replace the section with "- Skipped: <reason>"');
  }
  const shots = field('Screenshots');
  if (seenRows.length) {
    if (!shots || blank(shots.value) || /^not allowed\b/i.test(strip(shots.value))) {
      add('ERROR', designPath, shots?.n ?? sec.line, `${seenRows.length} screenshot(s) marked seen, but the record does not say what allowed opening them`, 'write "- Screenshots: allowed by <the Network line | the user\'s yes on YYYY-MM-DD>", or mark the candidates unseen and reject them');
    } else {
      for (const p of fetchPermission(shots.value, SCREENSHOT_HOSTS, contractPermissions(brief), { any: true })) add('ERROR', designPath, shots.n, p.message, p.fix);
    }
  }

  // Rule 3: a reference shows one screen; the page needs a scroll plan of its own.
  if (accepted) {
    const at = sec.lines.findIndex((l) => /^\s*-\s*Scroll plan:/i.test(l.text));
    if (at < 0) {
      add('ERROR', designPath, sec.line, 'a reference is accepted but the section has no "- Scroll plan:" list', `add "- Scroll plan:" with the four lines ${SCROLL.join(', ')}: what stays fixed, what changes, what carries across sections, and how the hero leads to the main action`);
    } else {
      const below = [];
      for (const l of sec.lines.slice(at + 1)) {
        if (/^\s{2,}-\s/.test(l.text)) below.push(l); else if (l.text.trim()) break;
      }
      for (const name of SCROLL) {
        const l = below.find((x) => new RegExp(`^\\s*-\\s*${name}:`, 'i').test(x.text));
        if (!l) add('ERROR', designPath, sec.lines[at].n, `the scroll plan has no "${name}:" line`, `write the four lines ${SCROLL.join(', ')} for this page; the reference's first screen does not answer them`);
        else if (blank(l.text.replace(new RegExp(`^\\s*-\\s*${name}:`, 'i'), ''))) add('ERROR', designPath, l.n, `the scroll plan line "${name}" is empty`, 'answer it for this page, or write what deliberately does not move and why');
      }
    }
  }
  return { found: true, asked: sw?.value === 'on', accepted, findings };
}

function main() {
  const { values, positionals } = cliArgs('validate-reference-sites', process.argv.slice(2), { booleans: ['json'] });
  const root = resolve(positionals[0] ?? '.');
  if (!existsSync(root) || !statSync(root).isDirectory()) { console.error(`Not a folder: ${root}`); process.exit(2); }
  const r = checkReferenceSites(root);
  if (!r.found && !r.asked && !r.findings.length) {
    console.error('Nothing to check: docs/design-system.md has no "## Reference sites" section and the brief does not turn reference sites on.');
    process.exit(2);
  }
  const errors = r.findings.filter((f) => f.level === 'ERROR').length;
  if (values.json) console.log(JSON.stringify({ tool: 'validate-reference-sites', root, accepted: r.accepted ?? 0, errors, findings: r.findings }, null, 2));
  else {
    for (const f of r.findings) console.log(`${f.level} ${f.file}:${f.line}: ${f.message}\n  fix: ${f.fix}`);
    console.log(`Summary: ${r.accepted ?? 0} accepted reference(s), ${errors} error(s).`);
  }
  process.exit(errors ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) runCli('validate-reference-sites', main);
