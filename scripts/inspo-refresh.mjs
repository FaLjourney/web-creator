#!/usr/bin/env node
// inspo-refresh.mjs — rebuilds web-creator's slim Inspo index from an upstream Inspo checkout.
//
// Maintenance only: it is never run during a website project. It reads Inspo's catalogue seed
// (packages/db/src/static-screens.json in https://github.com/Nutlope/inspo, MIT, Together AI and
// contributors) and writes references/inspo/sites.tsv: provenance comment lines, a header, then one line per site
// with facts only (palette, fonts, measured type sizes, spacing, tags, links). It deliberately drops
// the upstream prose (descriptions, northstars, fold autopsies) and every screenshot: the screenshots
// are not covered by Inspo's license, they remain the work of each site's designers, so the index
// only stores the version numbers needed to link to them. The rules for using the index are in
// references/inspo.md.
//
// Usage:
//   node scripts/inspo-refresh.mjs --source <inspo>/packages/db/src/static-screens.json \
//     --commit <upstream commit sha> [--snapshot YYYY-MM-DD] [--out references/inspo/sites.tsv]
// Exit codes: 0 = written; 1 = the source is not the expected shape; 3 = the script itself failed.
// Node built-ins only.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export const IMAGE_BASE = 'https://0nme3pk5am3urwa9.public.blob.vercel-storage.com/captures/';
export const SCREEN_PAGE = 'https://inspomcp.dev/screens/';
// A page whose capture shows an error, a blank or loading screen, or is cut off cannot show
// proportions; a score under this line is a capture problem upstream, not a design judgement.
const DROP_FLAGS = ['error-page', 'blank-or-loading', 'cut-off'];
const MIN_QUALITY = 60;

const versionOf = (url) => (String(url ?? '').match(/[?&]v=(\d+)/) ?? [])[1] ?? null;
const ramp = (row, role) => (row.designSystem?.typeRamp ?? []).find((t) => t.role === role) ?? null;

// One upstream page row -> the facts web-creator keeps, or null when the capture is unusable.
export function slimRow(row) {
  const flags = (row.qualityFlags ?? []).filter((f) => typeof f === 'string');
  if (flags.some((f) => DROP_FLAGS.includes(f))) return null;
  if (!Number.isFinite(row.qualityScore) || row.qualityScore < MIN_QUALITY) return null;
  const expected = new RegExp(`^${IMAGE_BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${row.slug}/hero\\.png\\?v=\\d+$`);
  if (!expected.test(String(row.imageUrl ?? ''))) return null;
  const h1 = ramp(row, 'h1');
  const body = ramp(row, 'body');
  const spacing = (row.designSystem?.spacingScale ?? []).filter(Number.isFinite);
  const axes = row.tags?.axes ?? {};
  return {
    slug: row.slug,
    site: row.siteSlug,
    title: row.title,
    url: row.sourceUrl,
    captured: row.capturedAt,
    page: row.pageType,
    mode: row.mode,
    industry: row.tags?.industry ?? [],
    vibe: row.tags?.vibe ?? [],
    macrostructure: row.tags?.macrostructure ?? null,
    paper: axes.paperBand ?? null,
    display: axes.displayClass ?? null,
    accent: axes.accentHue ?? null,
    palette: (row.palette ?? []).slice(0, 5),
    fonts: (row.fonts ?? []).slice(0, 3),
    h1: h1 ? { px: h1.sizePx, weight: h1.weight, lh: h1.lineHeight } : null,
    body_px: body?.sizePx ?? null,
    space_max_px: spacing.length ? Math.max(...spacing) : null,
    container_px: Number.isFinite(row.designSystem?.containerWidth) ? row.designSystem.containerWidth : null,
    quality: row.qualityScore,
    flags,
    hero_v: versionOf(row.imageUrl),
    mobile_v: versionOf(row.mobileImageUrl),
  };
}

// The columns of sites.tsv, in order. Lists are joined with ","; h1 is "px/weight/line-height";
// an unknown value is empty. inspo-candidates.mjs and check-project.mjs read this header by name.
export const COLUMNS = ['slug', 'site', 'title', 'url', 'page', 'mode', 'industry', 'vibe', 'macrostructure',
  'paper', 'display', 'accent', 'palette', 'fonts', 'h1', 'body_px', 'space_max_px', 'container_px',
  'quality', 'flags', 'hero_v', 'mobile_v', 'other_pages'];

const clean = (v) => String(v ?? '').replace(/[\t\r\n]+/g, ' ').trim();
function cell(row, col) {
  const v = row[col];
  if (Array.isArray(v)) return v.map(clean).join(',');
  if (col === 'h1') return v ? [v.px, v.weight, v.lh].map((x) => (x ?? '')).join('/') : '';
  if (col === 'title') { const t = clean(v); return t.length > 48 ? `${t.slice(0, 47)}…` : t; }
  return clean(v);
}

// One line per site: its best landing page (else its best page of any type), with the number of other
// usable pages of that site. The site column is empty when it equals the slug.
export function buildIndex(rows, { commit, snapshot }) {
  if (!Array.isArray(rows) || !rows.length) throw new Error('the source is not a non-empty JSON array of screens');
  const bySite = new Map();
  let usable = 0;
  for (const row of rows) {
    if (!row || typeof row.slug !== 'string' || typeof row.siteSlug !== 'string') throw new Error('a screen row has no slug or siteSlug');
    const slim = slimRow(row);
    if (!slim) continue;
    usable++;
    if (!bySite.has(slim.site)) bySite.set(slim.site, []);
    bySite.get(slim.site).push(slim);
  }
  const better = (a, b) => (a.page === 'landing') - (b.page === 'landing') || a.quality - b.quality || (a.slug < b.slug ? 1 : -1);
  const sites = [];
  for (const [site, pages] of [...bySite.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const main = pages.reduce((best, p) => (better(p, best) > 0 ? p : best));
    sites.push({ ...main, site: site === main.slug ? '' : site, other_pages: pages.length - 1 });
  }
  const captured = sites.map((s) => s.captured).filter(Boolean).sort();
  const meta = [
    'web-creator slim index of the Inspo catalogue. Read it through scripts/inspo-candidates.mjs; never open it whole.',
    'source: Inspo by Together AI and contributors, https://github.com/Nutlope/inspo, packages/db/src/static-screens.json',
    `commit: ${commit}`,
    `snapshot: ${snapshot}`,
    'license: MIT (see references/inspo/LICENSE). Screenshots are not included and are not covered by it: they remain the work of each site\'s designers and are only linked.',
    `upstream_pages: ${rows.length}`,
    `usable_pages: ${usable}`,
    `sites: ${sites.length}`,
    `captured: ${captured[0] ?? ''} to ${captured[captured.length - 1] ?? ''}`,
    `image_base: ${IMAGE_BASE}`,
    `screen_page: ${SCREEN_PAGE}`,
    `dropped: pages flagged ${DROP_FLAGS.join(', ')}, or with a capture quality score under ${MIN_QUALITY}`,
    'not_copied: descriptions, northstars, fold autopsies, style tags, component tags and crops, CSS variables, and every screenshot',
    'h1: the measured size of the page\'s h1 element as px/weight/line-height; it is not always the largest text on the screen',
  ].map((l) => `# ${l}`);
  const lines = [...meta, COLUMNS.join('\t'), ...sites.map((s) => COLUMNS.map((c) => cell(s, c)).join('\t'))];
  return lines.join('\n') + '\n';
}

function main(argv) {
  const args = { out: join(here, '..', 'references', 'inspo', 'sites.tsv'), snapshot: new Date().toISOString().slice(0, 10) };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (['--source', '--commit', '--snapshot', '--out'].includes(a) && i + 1 < argv.length) args[a.slice(2)] = argv[++i];
    else { console.error(`inspo-refresh: unknown or incomplete option "${a}"`); return 3; }
  }
  if (!args.source || !args.commit) { console.error('inspo-refresh: --source and --commit are required'); return 3; }
  if (!/^[0-9a-f]{7,40}$/.test(args.commit)) { console.error('inspo-refresh: --commit must be the upstream commit sha'); return 3; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(args.snapshot)) { console.error('inspo-refresh: --snapshot must be YYYY-MM-DD'); return 3; }
  let rows;
  try { rows = JSON.parse(readFileSync(args.source, 'utf8')); } catch (e) { console.error(`inspo-refresh: cannot read the source: ${e.message}`); return 1; }
  let text;
  try { text = buildIndex(rows, args); } catch (e) { console.error(`inspo-refresh: ${e.message}`); return 1; }
  writeFileSync(args.out, text);
  const count = (k) => text.match(new RegExp(`^# ${k}: (\\d+)`, 'm'))[1];
  console.log(`Wrote ${args.out}: ${count('sites')} sites from ${count('usable_pages')} usable of ${count('upstream_pages')} upstream pages (commit ${args.commit}).`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) {
    console.error(`inspo-refresh could not finish: ${e?.message ?? e}`);
    process.exitCode = 3;
  }
}
