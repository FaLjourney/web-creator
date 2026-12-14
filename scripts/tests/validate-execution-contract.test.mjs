// Tests for scripts/validate-execution-contract.mjs. Run: node --test scripts/tests/*.test.mjs
// The example contracts in references/autonomous-execution.md must pass inside a small brief. Each other
// test writes that project into a temporary folder, breaks one rule, and checks that the validator reports it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { capabilityList, MODES, FIELDS, RUN_LOG_HEADINGS, PRODUCTION_LOG_LINES } from '../validate-execution-contract.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, '..', 'validate-execution-contract.mjs');
const checkProject = join(here, '..', 'check-project.mjs');
const REF = readFileSync(join(here, '..', '..', 'references', 'autonomous-execution.md'), 'utf8');
const blocks = [...REF.matchAll(/~~~markdown\n([\s\S]*?)\n~~~/g)].map((m) => m[1]);
const TEMPLATE_MODE = '- Mode: guided | autonomous-preview | autonomous-production';
const TEMPLATE = blocks.find((b) => b.startsWith(`## Execution\n${TEMPLATE_MODE}`));
const RUN_LOG_TEMPLATE = blocks.find((b) => b.startsWith('# Run log'));
const EXAMPLE = blocks.find((b) => b.startsWith('## Execution\n- Mode: autonomous-preview'));
const PRODUCTION = blocks.find((b) => b.startsWith('## Execution\n- Mode: autonomous-production'));
const PLAN_TEMPLATE = readFileSync(join(here, '..', '..', 'references', 'experience-plans', 'local-service.md'), 'utf8');

function brief(execution, { depth = 'quick (no accounts, no payments, no stored personal data)', energy = 'lively', ticked = [] } = {}) {
  const box = (s, label = s) => `- [${ticked.includes(s) ? 'x' : ' '}] ${label}`;
  return `# Brief: Roti Bu Sri

## Profile
- Main profile: landing page
- Depth: ${depth}

## Goal
- Main goal: WhatsApp pre-orders

## Audience
- Who: neighbors

## User roles (when there is sign-in)
None.

## Sitemap
| Page | Path | Main content | Roles with access | Status | Evidence |
|---|---|---|---|---|---|
| Home | / | Menu | public | not started | |

## Features
- MVP: WhatsApp button

## Content and assets
- Already available: photos

## Visual direction
- Intended feel (3 words): warm, honest, fresh
- Energy (motion and backgrounds): ${energy}

## Design source
- Source: code directly

## 3D elements
(none)

## Stack (chosen with the user; details in docs/stack.md)
| Layer | Choice | Chosen by user or recommended |
|---|---|---|
| Web framework | Static HTML | recommended |

## Other integrations
- Domain: later

${execution}

## Assumptions
- none

## Progress
${box('Brief')}
${box('Architecture', 'Architecture: not needed')}
${box('Scaffold')}
${box('Design system')}
${box('Pages and features')}
${box('Review')}
${box('Deploy')}
`;
}

function project(files, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-execution-'));
  try {
    for (const [p, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, p)), { recursive: true });
      writeFileSync(join(dir, p), text);
    }
    return fn(dir);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
function run(dir, s = script) {
  const r = spawnSync(process.execPath, [s, dir], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}
function edit(from, to, text = EXAMPLE) {
  assert.ok(text.includes(from), `fixture text not found: ${from}`);
  return text.replace(from, to);
}
const started = (contract, extra = {}, opts = {}) => ({ 'docs/site-brief.md': brief(contract, { ticked: ['Brief', 'Architecture', 'Scaffold'], ...opts }), 'docs/run-log.md': `${RUN_LOG_TEMPLATE}\n`, ...extra });
function breaks(files, expected, level = 'ERROR') {
  project(files, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, level === 'ERROR' ? 1 : 0, out);
    assert.match(out, new RegExp(`${level} [^\\n]*${expected.source}`));
  });
}

test('the reference has the template, the run log, and both examples', () => {
  assert.ok(TEMPLATE && RUN_LOG_TEMPLATE && EXAMPLE && PRODUCTION);
  for (const f of [...FIELDS, 'Backup', 'Rollback']) assert.match(TEMPLATE, new RegExp(`^- ${f}:`, 'm'), `template has no ${f} line`);
  for (const h of [...RUN_LOG_HEADINGS, 'Production']) assert.match(RUN_LOG_TEMPLATE, new RegExp(`^## ${h}$`, 'm'), `run log template has no ${h}`);
  for (const l of PRODUCTION_LOG_LINES) assert.match(RUN_LOG_TEMPLATE, new RegExp(`^- ${l}:$`, 'm'), `run log template has no ${l} line`);
  assert.deepEqual(MODES, ['guided', 'autonomous-preview', 'autonomous-production']);
});

test('both example contracts pass before and during a run', () => {
  for (const contract of [EXAMPLE, PRODUCTION]) {
    project({ 'docs/site-brief.md': brief(contract) }, (dir) => { const r = run(dir); assert.equal(r.code, 0, r.out); assert.match(r.out, /0 error\(s\), 0 warning\(s\)/); });
    project(started(contract), (dir) => { const r = run(dir); assert.equal(r.code, 0, r.out); assert.match(r.out, /run started/); });
  }
});

test('a guided brief with the untouched template passes', () => {
  project({ 'docs/site-brief.md': brief(TEMPLATE.replace(TEMPLATE_MODE, '- Mode: guided')) }, (dir) => {
    const r = run(dir);
    assert.equal(r.code, 0, r.out);
  });
});

test('no brief or no Execution section exits with 2', () => {
  project({}, (dir) => assert.equal(run(dir).code, 2));
  project({ 'docs/site-brief.md': brief('') }, (dir) => assert.equal(run(dir).code, 2));
});

test('the mode must be chosen and known', () => {
  breaks({ 'docs/site-brief.md': brief(TEMPLATE) }, /no chosen Mode/);
  breaks({ 'docs/site-brief.md': brief(edit('- Mode: autonomous-preview', '- Mode: turbo')) }, /mode "turbo" is not known/);
});

test('autonomous production deploys only on request, to a named domain, with a backup and a rollback', () => {
  const target = /- Production deploy: .*/.exec(PRODUCTION)[0];
  breaks({ 'docs/site-brief.md': brief(edit(target, '- Production deploy: user only', PRODUCTION)) }, /with no production target is an autonomous-preview contract/);
  breaks({ 'docs/site-brief.md': brief(edit(target, '- Production deploy: allowed: rotibusri.id', PRODUCTION)) }, /production runs only when the user asks for it/);
  breaks({ 'docs/site-brief.md': brief(edit(target, '- Production deploy: automatic after the preview', PRODUCTION)) }, /production runs only when the user asks for it/);
  breaks({ 'docs/site-brief.md': brief(edit(target, '- Production deploy: on request: the Netlify site', PRODUCTION)) }, /names no domain/);
  breaks({ 'docs/site-brief.md': brief(edit(target, '- Production deploy: on request: <host, project, and domain>', PRODUCTION)) }, /"Production deploy" is not filled in/);
  breaks({ 'docs/site-brief.md': brief(edit(/- Backup: .*\n/.exec(PRODUCTION)[0], '', PRODUCTION)) }, /no "Backup" line/);
  breaks({ 'docs/site-brief.md': brief(edit(/- Rollback: .*/.exec(PRODUCTION)[0], '- Rollback:', PRODUCTION)) }, /"Rollback" is not filled in/);
  breaks({ 'docs/site-brief.md': brief(edit('- Production deploy: user only', '- Production deploy: user only\n- Backup: the host keeps old deploys')) }, /"Backup" is used only by autonomous-production/, 'WARN');
});

test('the run log records a production deploy only after the request and the backup', () => {
  const log = (fill) => ({ 'docs/run-log.md': RUN_LOG_TEMPLATE.replace(/## Production\n[\s\S]*?\n\n/, `## Production\n${fill}\n\n`) });
  const lines = (o) => PRODUCTION_LOG_LINES.map((l) => `- ${l}: ${o[l] ?? ''}`.trimEnd()).join('\n');
  const done = { Requested: '2026-12-12 15:10, "deploy ke production sekarang"', Backup: 'deploy 6758ab noted', URL: 'https://rotibusri.id', Command: 'npx netlify-cli deploy --prod', Checks: 'home 200, 404 page 404, https redirect', Rollback: 'not needed' };
  project(started(PRODUCTION, log(lines(done))), (dir) => { const r = run(dir); assert.equal(r.code, 0, r.out); });
  breaks(started(PRODUCTION, log(lines({ ...done, Requested: '' }))), /production deploy is recorded without the user's request/);
  breaks(started(PRODUCTION, log(lines({ ...done, Backup: '' }))), /production deploy is recorded without its backup/);
  breaks(started(PRODUCTION, { 'docs/run-log.md': RUN_LOG_TEMPLATE.replace(/## Production\n[\s\S]*?\n\n/, '') }), /no "## Production" section/);
  breaks(started(PRODUCTION, log(lines(done).replace('- Rollback: not needed', ''))), /no "- Rollback:" line/);
  breaks(started(EXAMPLE, log(lines(done))), /records a production deploy but the contract is autonomous-preview/);
});

test('an autonomous contract needs every limit written down', () => {
  breaks({ 'docs/site-brief.md': brief(edit('- Time budget: 3 hours of work\n', '')) }, /no "Time budget" line/);
  breaks({ 'docs/site-brief.md': brief(edit('- Cost budget: 0 (free plans only)', '- Cost budget:')) }, /"Cost budget" is not filled in/);
  breaks({ 'docs/site-brief.md': brief(edit('- Stop conditions: the unified list (web-creator), plus: any change to prices or the delivery area', '- Stop conditions: TBD')) }, /"Stop conditions" is not filled in/);
  breaks({ 'docs/site-brief.md': brief(edit('- Data: none', '- Data: none | sandbox only | production read-only')) }, /"Data" is not filled in/);
});

test('the same capability cannot be allowed and forbidden', () => {
  breaks({ 'docs/site-brief.md': brief(edit('- Forbidden capabilities: add-3d, anatomy, video-motion', '- Forbidden capabilities: 3D, scroll motion')) }, /scroll-motion is both allowed and forbidden/);
  breaks({ 'docs/site-brief.md': brief(edit('- Allowed capabilities: background-system, scroll-motion, motion-graphics', '- Allowed capabilities: background-system, sparkles')) }, /"sparkles" is not a capability/);
});

test('a ban written in everyday words is a ban, never "none"', () => {
  for (const words of ['no 3D, no video', 'tanpa 3D dan video', 'tidak ada 3D; without video']) {
    const list = capabilityList(words);
    assert.equal(list.none, false, words);
    assert.deepEqual(list.names, ['add-3d', 'video-motion'], words);
    assert.deepEqual(list.unknown, [], words);
  }
  for (const words of ['none', 'None.', 'no', 'tidak ada', 'tanpa', '-', 'none (the site stays calm)', 'none; the owner wants no effects']) assert.equal(capabilityList(words).none, true, words);
  const allowed3d = '- Allowed capabilities: background-system, scroll-motion, add-3d, video-motion';
  const allow = (forbidden) => edit('- Forbidden capabilities: add-3d, anatomy, video-motion', `- Forbidden capabilities: ${forbidden}`, edit('- Allowed capabilities: background-system, scroll-motion, motion-graphics', allowed3d));
  breaks({ 'docs/site-brief.md': brief(allow('no 3D, no video')) }, /add-3d is both allowed and forbidden/);
  breaks({ 'docs/site-brief.md': brief(allow('tanpa 3D dan video')) }, /video-motion is both allowed and forbidden/);
});

test('a capability the validator cannot read is an error, so the plan check is never skipped', () => {
  const words = edit('- Allowed capabilities: background-system, scroll-motion, motion-graphics', '- Allowed capabilities: latar bergerak, efek gulir');
  breaks({ 'docs/site-brief.md': brief(words) }, /"latar bergerak" is not a capability/);
  breaks({ 'docs/site-brief.md': brief(edit('- Allowed capabilities: background-system, scroll-motion, motion-graphics', '- Allowed capabilities: background-system, no 3D')) }, /is a ban written in the allowed list/);
});

test('capability names accept everyday words', () => {
  assert.deepEqual(capabilityList('background, scroll motion, 3D (product only), video autoplay').names, ['background-system', 'scroll-motion', 'add-3d', 'video-motion']);
  assert.equal(capabilityList('none').none, true);
});

test('companion, asset, and data permissions must be clear', () => {
  breaks({ 'docs/site-brief.md': brief(edit('- Companions: installed only', '- Companions: whatever helps')) }, /companion permission "whatever helps" is not clear/);
  breaks({ 'docs/site-brief.md': brief(edit('- Companions: installed only', '- Companions: may install')) }, /"may install" names no companion/);
  breaks({ 'docs/site-brief.md': brief(edit('; buying: not allowed', '')) }, /does not end by saying whether buying is allowed/);
  breaks({ 'docs/site-brief.md': brief(edit('buying: not allowed', 'buying: allowed within the cost budget')) }, /buying is allowed but the cost budget is 0/);
  breaks({ 'docs/site-brief.md': brief(edit('- Data: none', '- Data: whatever is there')) }, /data permission "whatever is there" is not clear/);
  breaks({ 'docs/site-brief.md': brief(edit('- Data: none', '- Data: production read-only'), { depth: 'full (sign-in)' }) }, /at depth full an autonomous run uses sandbox data only/);
  breaks({ 'docs/site-brief.md': brief(edit('- Data: none', '- Data: production read-only')) }, /may read production data/, 'WARN');
});

test('preview and production deploy lines must be clear', () => {
  breaks({ 'docs/site-brief.md': brief(edit(/- Preview deploy: .*/.exec(EXAMPLE)[0], '- Preview deploy: allowed')) }, /names no target/);
  breaks({ 'docs/site-brief.md': brief(edit(/- Preview deploy: .*/.exec(EXAMPLE)[0], '- Preview deploy: allowed: npx vercel --prod')) }, /uses a production flag/);
  breaks({ 'docs/site-brief.md': brief(edit(/- Preview deploy: .*/.exec(EXAMPLE)[0], '- Preview deploy: maybe later')) }, /preview deploy "maybe later" is not clear/);
  breaks({ 'docs/site-brief.md': brief(edit('- Production deploy: user only', '- Production deploy: allowed: rotibusri.id')) }, /never allows a production deploy/);
  breaks({ 'docs/site-brief.md': brief(TEMPLATE.replace(TEMPLATE_MODE, '- Mode: guided').replace('- Production deploy: user only | on request: <host, project, and domain>', '- Production deploy: automatic')) }, /in guided mode the user runs the production deploy/);
  breaks({ 'docs/site-brief.md': brief(edit('- Production deploy: user only', '- Production deploy: on request: Netlify site roti-bu-sri, rotibusri.id')) }, /never allows a production deploy/);
});

test('the visual energy must match the brief', () => {
  breaks({ 'docs/site-brief.md': brief(EXAMPLE, { energy: 'calm' }) }, /the contract says lively but Visual direction says calm/);
  breaks({ 'docs/site-brief.md': brief(edit('- Visual energy: lively', '- Visual energy: explosive')) }, /visual energy "explosive" is not known/);
});

test('the repair loop limit is a whole number', () => {
  breaks({ 'docs/site-brief.md': brief(edit('- Repair loop limit: 3', '- Repair loop limit: until it works')) }, /is not a whole number/);
  breaks({ 'docs/site-brief.md': brief(edit('- Repair loop limit: 3', '- Repair loop limit: 9')) }, /9 repair rounds per check/, 'WARN');
});

test('a run needs an approved contract and a run log', () => {
  const unapproved = edit('- Approved: 2026-12-12', '- Approved: not yet');
  breaks(started(unapproved), /run has started but the contract has no approval date/);
  breaks({ 'docs/site-brief.md': brief(unapproved, { ticked: ['Brief'] }) }, /Brief is ticked but the contract has no approval date/);
  project({ 'docs/site-brief.md': brief(unapproved) }, (dir) => { const r = run(dir); assert.equal(r.code, 0, r.out); assert.match(r.out, /INFO [^\n]*not approved yet/); });
  breaks({ 'docs/site-brief.md': brief(EXAMPLE, { ticked: ['Brief', 'Architecture', 'Scaffold'] }) }, /docs\/run-log.md is missing/);
});

test('the run log keeps its headings and its Preview section never holds a production deploy', () => {
  breaks(started(EXAMPLE, { 'docs/run-log.md': RUN_LOG_TEMPLATE.replace('## Interventions\n', '') }), /no "## Interventions" section/);
  breaks(started(EXAMPLE, { 'docs/run-log.md': RUN_LOG_TEMPLATE.replace('- Command:', '- Command: npx netlify-cli deploy --prod') }), /Preview section records a production deploy command/);
  breaks(started(PRODUCTION, { 'docs/run-log.md': RUN_LOG_TEMPLATE.replace('- Command:', '- Command: npx netlify-cli deploy --prod') }), /Preview section records a production deploy command/);
  const noPreview = edit(/- Preview deploy: .*/.exec(EXAMPLE)[0], '- Preview deploy: not allowed');
  breaks(started(noPreview, { 'docs/run-log.md': RUN_LOG_TEMPLATE.replace('- URL:', '- URL: https://abc--roti.netlify.app') }), /preview URL is recorded but the contract does not allow/, 'WARN');
});

test('secrets never go into the contract or the run log', () => {
  breaks({ 'docs/site-brief.md': brief(edit('- Data: none', '- Data: sandbox only (token: sbx9f8e7d6c5b4a3)')) }, /possible value after a password, token, secret, or key label/);
  breaks(started(EXAMPLE, { 'docs/run-log.md': RUN_LOG_TEMPLATE.replace('## Costs', '- key sk_live_' + 'abcdefghijklmnop\n\n## Costs') }), /possible live payment key/);
});

test('every experience plan follows the contract mode and its capabilities', () => {
  const plan = PLAN_TEMPLATE;
  assert.match(plan, /execution_mode: autonomous-preview/);
  const mismatch = plan.replace('execution_mode: autonomous-preview', 'execution_mode: guided');
  breaks({ 'docs/site-brief.md': brief(EXAMPLE), 'docs/experience-plan.md': mismatch }, /says execution_mode guided but the contract is autonomous-preview/);
  const caps = [...plan.matchAll(/^\s*capability: ([a-z0-9-]+)/gm)].map((m) => m[1]).filter((c) => c !== 'none');
  assert.ok(caps.length, 'the example plan names capabilities');
  const forbid = edit('- Forbidden capabilities: add-3d, anatomy, video-motion', `- Forbidden capabilities: ${caps[0]}`, edit('- Allowed capabilities: background-system, scroll-motion, motion-graphics', '- Allowed capabilities: none'));
  breaks({ 'docs/site-brief.md': brief(forbid), 'docs/experience-plan.md': plan }, new RegExp(`uses ${caps[0]}, which the contract forbids`));
  const notAllowed = edit('- Allowed capabilities: background-system, scroll-motion, motion-graphics', '- Allowed capabilities: none');
  breaks({ 'docs/site-brief.md': brief(notAllowed), 'docs/experience-plan.md': plan }, /which the contract does not allow/);
  // A typo in the plan is not skipped: the contract cannot be checked against a name it does not know (#44).
  breaks({ 'docs/site-brief.md': brief(EXAMPLE), 'docs/experience-plan.md': plan.replace(`capability: ${caps[0]}`, 'capability: motion-graphix') }, /uses "motion-graphix", which is not a capability in the registry/);
  const guided = TEMPLATE.replace(TEMPLATE_MODE, '- Mode: guided');
  breaks({ 'docs/site-brief.md': brief(guided), 'docs/experience-plan.md': plan }, /is autonomous-preview but the contract is guided/);
  breaks({ 'docs/site-brief.md': brief(guided), 'docs/experience-plan.md': plan.replace('execution_mode: autonomous-preview', 'execution_mode: autonomous-production') }, /is autonomous-production but the contract is guided/);
  breaks({ 'docs/site-brief.md': brief(PRODUCTION), 'docs/experience-plan.md': plan }, /says execution_mode autonomous-preview but the contract is autonomous-production/);
  project({ 'docs/site-brief.md': brief(PRODUCTION), 'docs/experience-plan.md': plan.replace('execution_mode: autonomous-preview', 'execution_mode: autonomous-production') }, (dir) => { const r = run(dir); assert.equal(r.code, 0, r.out); });
});

test('check-project runs the contract checks and accepts the Execution heading', () => {
  project({ 'docs/site-brief.md': brief(edit('- Mode: autonomous-preview', '- Mode: autonomous-production')) }, (dir) => {
    const r = run(dir, checkProject);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /ERROR [^\n]*with no production target is an autonomous-preview contract/);
    assert.doesNotMatch(r.out, /unknown heading "## Execution"/);
  });
  project({ 'docs/site-brief.md': brief(EXAMPLE) }, (dir) => {
    const r = run(dir, checkProject);
    assert.doesNotMatch(r.out, /ERROR [^\n]*(contract|Execution)/, r.out);
  });
  project({ 'docs/site-brief.md': brief(''), 'docs/run-log.md': RUN_LOG_TEMPLATE }, (dir) => {
    assert.match(run(dir, checkProject).out, /WARN [^\n]*run-log.md exists but the brief has no "## Execution" section/);
  });
});

test('"none" followed by a capability name is a contradiction, never "none"', () => {
  assert.deepEqual(capabilityList('none; add-3d').also, ['add-3d']);
  assert.deepEqual(capabilityList('none; the owner wants no effects').also, []);
  breaks({ 'docs/site-brief.md': brief(edit('- Forbidden capabilities: add-3d, anatomy, video-motion', '- Forbidden capabilities: none; add-3d')) }, /"Forbidden capabilities" says none but also names add-3d/);
  // In the plan check the safer reading wins: a capability named after "none" in the forbidden list stays forbidden.
  const plan = PLAN_TEMPLATE;
  const cap = [...plan.matchAll(/^\s*capability: ([a-z0-9-]+)/gm)].map((m) => m[1]).find((c) => c !== 'none');
  const contract = edit('- Forbidden capabilities: add-3d, anatomy, video-motion', `- Forbidden capabilities: none, ${cap}`);
  breaks({ 'docs/site-brief.md': brief(contract), 'docs/experience-plan.md': plan }, new RegExp(`uses ${cap}, which the contract forbids`));
});

test('the approval date must be a real calendar date', () => {
  breaks({ 'docs/site-brief.md': brief(edit('- Approved: 2026-12-12', '- Approved: 2026-99-99')) }, /"2026-99-99" is not a real date/);
  breaks({ 'docs/site-brief.md': brief(edit('- Approved: 2026-12-12', '- Approved: 2026-02-30')) }, /"2026-02-30" is not a real date/);
});

test('the run log records the contract fingerprint, and a contract edited after the run started is an error', () => {
  project(started(EXAMPLE), (dir) => {
    const r = spawnSync(process.execPath, [script, dir, '--json'], { encoding: 'utf8' });
    const fp = JSON.parse(r.stdout).fingerprint;
    assert.match(fp, /^[0-9a-f]{12}$/);
    assert.match(r.stdout, /does not record the contract fingerprint/);
    const log = RUN_LOG_TEMPLATE.replace('- Fingerprint:', `- Fingerprint: ${fp}`);
    writeFileSync(join(dir, 'docs', 'run-log.md'), log);
    const ok = run(dir);
    assert.equal(ok.code, 0, ok.out);
    assert.doesNotMatch(ok.out, /WARN [^\n]*fingerprint/);
    // Re-approving the same contract on another day keeps the fingerprint.
    writeFileSync(join(dir, 'docs', 'site-brief.md'), brief(edit('- Approved: 2026-12-12', '- Approved: 2026-12-13'), { ticked: ['Brief', 'Architecture', 'Scaffold'] }));
    assert.equal(run(dir).code, 0);
    // A budget raised after the approval changes it.
    writeFileSync(join(dir, 'docs', 'site-brief.md'), brief(edit('- Time budget: 3 hours of work', '- Time budget: 30 hours of work'), { ticked: ['Brief', 'Architecture', 'Scaffold'] }));
    const changed = run(dir);
    assert.equal(changed.code, 1, changed.out);
    assert.match(changed.out, /ERROR [^\n]*the contract changed after the run started/);
  });
});

test('an unknown option stops the check instead of being ignored', () => {
  project({ 'docs/site-brief.md': brief(EXAMPLE) }, (dir) => {
    const r = spawnSync(process.execPath, [script, dir, '--jsonn'], { encoding: 'utf8' });
    assert.equal(r.status, 3, r.stdout + r.stderr);
    assert.match(r.stderr, /Unknown option '--jsonn'/);
  });
});

test('fetching is its own permission on the Network line, separate from installing (#40)', () => {
  const withNet = (v) => edit('- Companions: installed only', `- Companions: installed only\n- Network: ${v}`);
  breaks({ 'docs/site-brief.md': brief(withNet('whatever is needed')) }, /"Network" is "whatever is needed"/);
  breaks({ 'docs/site-brief.md': brief(withNet('fetch: stylekit.top')) }, /"Network" entry "stylekit.top" does not name a host and a purpose/);
  for (const ok of ['none', "fetch: stylekit.top for the chosen style's design.md", 'fetch: stylekit.top for design.md; fonts.google.com for the chosen font files']) {
    project({ 'docs/site-brief.md': brief(withNet(ok)) }, (dir) => {
      const { out } = run(dir);
      assert.doesNotMatch(out, /"Network"/, ok);
    });
  }
});

test('"may install" allows an install only with a source, a pinned version, a license, and its hooks and MCP servers (#56)', () => {
  const withComp = (v) => edit('- Companions: installed only', `- Companions: ${v}`);
  const good = 'may install: rive@rive from github.com/rive-app/skills at 0.2.0, license MIT, hooks none, mcp none';
  for (const ok of ['none', 'installed only', 'installed only: frontend-design:frontend-design, playwright', good,
    `${good}; motion-design-skills@motion-design-skills from github.com/iart-ai/motion-design-skills at 0.1.0, license MIT, hooks none, mcp none`]) {
    project({ 'docs/site-brief.md': brief(withComp(ok)) }, (dir) => {
      const r = run(dir);
      assert.equal(r.code, 0, `${ok}\n${r.out}`);
      assert.doesNotMatch(r.out, /Companions|may install|companion/i, ok);
    });
  }
  // The old form, a name alone, is no longer an install permission.
  breaks({ 'docs/site-brief.md': brief(withComp('may install: frontend-design')) }, /entry "frontend-design" does not give a source, a pinned version, a license, its hooks, its MCP servers/);
  breaks({ 'docs/site-brief.md': brief(withComp(good.replace('0.2.0', 'latest'))) }, /the version "latest" of rive@rive is not pinned/);
  breaks({ 'docs/site-brief.md': brief(withComp(good.replace('0.2.0', '^0.2'))) }, /is not pinned/);
  breaks({ 'docs/site-brief.md': brief(withComp(good.replace('license MIT', 'license unknown'))) }, /rive@rive has no known license/);
  breaks({ 'docs/site-brief.md': brief(withComp(good.replace('github.com/rive-app/skills', 'a-mirror-somewhere'))) }, /is not an official marketplace or a repository/);
  breaks({ 'docs/site-brief.md': brief(withComp(good.replace('github.com/rive-app/skills', 'http://example.com/rive'))) }, /is not an official marketplace or a repository/);
  breaks({ 'docs/site-brief.md': brief(withComp('may install: inspo-mcp from github.com/Nutlope/inspo at 022f809, license MIT, hooks none, mcp inspo')) }, /web-creator never installs/);
  breaks({ 'docs/site-brief.md': brief(withComp(good.replace('hooks none', 'hooks SessionStart/PostToolUse'))) }, /brings hooks \(SessionStart, PostToolUse\) that run on their own/, 'WARN');
  breaks({ 'docs/site-brief.md': brief(withComp(good.replace('mcp none', 'mcp supabase'))) }, /brings MCP servers \(supabase\)/, 'WARN');
  // A keyword with more after it is two answers, not the narrower one.
  breaks({ 'docs/site-brief.md': brief(withComp(`none; ${good}`)) }, /"Companions" says none but has more after it/);
  breaks({ 'docs/site-brief.md': brief(withComp('installed only: frontend design')) }, /"frontend design" is not a companion name/);
});

test('the two-host Network lines written in inspo.md and scenario 21 pass the validator as written (#52)', () => {
  const root = join(here, '..', '..');
  const lines = ['references/inspo.md', 'evals/scenarios/21-reference-comparison.md'].map((f) => {
    const m = readFileSync(join(root, f), 'utf8').match(/`(?:Network: )?(fetch: inspomcp\.dev[^`]*)`/);
    assert.ok(m, `${f} has no Network example for Inspo`);
    return m[1];
  });
  assert.equal(lines[0], lines[1], 'the reference and the scenario give the same line');
  project({ 'docs/site-brief.md': brief(edit('- Companions: installed only', `- Companions: installed only\n- Network: ${lines[0]}`)) }, (dir) => {
    const r = run(dir);
    assert.equal(r.code, 0, r.out);
    assert.doesNotMatch(r.out, /"Network"/);
  });
  // The old form, two hosts joined by "and" in one entry, is named as such.
  breaks({ 'docs/site-brief.md': brief(edit('- Companions: installed only', '- Companions: installed only\n- Network: fetch: inspomcp.dev and 0nme3pk5am3urwa9.public.blob.vercel-storage.com for reference screenshots')) }, /names two hosts in one entry/);
});

test('a permission keyword is the whole value, so a wider answer after it is an error (#55)', () => {
  const add = (line) => edit('- Companions: installed only', `- Companions: installed only\n${line}`);
  breaks({ 'docs/site-brief.md': brief(add('- Network: none; fetch: evil.example for x')) }, /"Network" says none but has more after it/);
  breaks({ 'docs/site-brief.md': brief(edit('- Companions: installed only', '- Companions: none; may install: x')) }, /"Companions" says none but has more after it/);
  breaks({ 'docs/site-brief.md': brief(edit('- Data: none', '- Data: none; production read-only')) }, /"Data" has more after its keyword/);
  breaks({ 'docs/site-brief.md': brief(edit('- Parallel work: not allowed', '- Parallel work: not allowed; allowed')) }, /"Parallel work" has more after its keyword/);
  breaks({ 'docs/site-brief.md': brief(edit(/- Preview deploy: .*/.exec(EXAMPLE)[0], '- Preview deploy: not allowed; allowed: Netlify site x')) }, /"Preview deploy" has more after its keyword/);
  breaks({ 'docs/site-brief.md': brief(edit('- Production deploy: user only', '- Production deploy: user only; on request: Netlify site x, x.id')) }, /"Production deploy" has more after its keyword/);
  breaks({ 'docs/site-brief.md': brief(edit('buying: not allowed', 'buying: not allowed; buying: allowed')) }, /answers "buying" more than once/);
  breaks({ 'docs/site-brief.md': brief(edit('buying: not allowed', 'buying: not allowed, except fonts')) }, /does not end by saying whether buying is allowed/);
  breaks({ 'docs/site-brief.md': brief(edit('- Mode: autonomous-preview', '- Mode: autonomous-preview; autonomous-production')) }, /mode "autonomous-preview; autonomous-production" is not known/);
  // The keywords alone, in any case and with a final period, still pass.
  project({ 'docs/site-brief.md': brief(edit('- Data: none', '- Data: None.')) }, (dir) => assert.equal(run(dir).code, 0));
});

test('an optional line kept with the template choices is an error, and leaving it out means its default (#55)', () => {
  breaks({ 'docs/site-brief.md': brief(edit('- Companions: installed only', '- Companions: installed only\n- Network: none | fetch: <host> for <purpose>')) }, /"Network" still holds the template's choices/);
  breaks({ 'docs/site-brief.md': brief(edit('- Parallel work: not allowed', '- Parallel work: not allowed | allowed')) }, /"Parallel work" still holds the template's choices/);
  breaks({ 'docs/site-brief.md': brief(edit('- Repair loop limit: 3', '- Repair loop limit: <rounds>')) }, /"Repair loop limit" still holds the template's choices/);
  project({ 'docs/site-brief.md': brief(edit('- Parallel work: not allowed\n', '')) }, (dir) => { const r = run(dir); assert.equal(r.code, 0, r.out); });
});

test('a line the validator cannot read is an error in an autonomous contract and a warning in a guided one (#55)', () => {
  breaks({ 'docs/site-brief.md': brief(edit('- Data: none', '- Data: none\n- Downloads: anything from npm')) }, /unknown contract line "Downloads"/);
  breaks({ 'docs/site-brief.md': brief(edit('- Data: none', '- Data: none\nClaude may also deploy to production when the preview looks good.')) }, /holds text outside its field lines/);
  breaks({ 'docs/site-brief.md': brief(edit('- Data: none', '- Data: none\n- Data: production read-only')) }, /"Data" appears twice in the contract/);
  const guided = TEMPLATE.replace(TEMPLATE_MODE, '- Mode: guided');
  breaks({ 'docs/site-brief.md': brief(guided.replace('## Execution\n', '## Execution\n- Downloads: anything\n')) }, /unknown contract line "Downloads"/, 'WARN');
  // A permission line left from an autonomous contract has no effect in guided mode, and says so.
  const stale = guided.replace(/- Companions: .*/, '- Companions: may install: rive@rive from github.com/rive-app/skills at 0.2.0, license MIT, hooks none, mcp none');
  breaks({ 'docs/site-brief.md': brief(stale) }, /"Companions" is read only in an autonomous run/, 'WARN');
});

test('the stop conditions keep the unified list (#55)', () => {
  breaks({ 'docs/site-brief.md': brief(edit(/- Stop conditions: .*/.exec(EXAMPLE)[0], '- Stop conditions: when the time budget runs out')) }, /do not include the unified list/);
});

test('the fingerprint covers every line Claude could act on, and ignores changes that mean the same (#55)', () => {
  const fp = (contract) => project({ 'docs/site-brief.md': brief(contract) }, (dir) => JSON.parse(spawnSync(process.execPath, [script, dir, '--json'], { encoding: 'utf8' }).stdout).fingerprint);
  const base = fp(EXAMPLE);
  // The same meaning: default lines written or left out, case, spacing, a final period, the approval date.
  assert.equal(fp(edit('- Companions: installed only', '- Companions: installed only\n- Network: none')), base);
  assert.equal(fp(edit('- Repair loop limit: 3\n', '')), base);
  assert.equal(fp(edit('- Data: none', '- Data:   None.')), base);
  assert.equal(fp(edit('- Approved: 2026-12-12', '- Approved: 2026-12-13')), base);
  // A permission added under another label, as a sentence, or as a second line changes it.
  assert.notEqual(fp(edit('- Data: none', '- Data: none\n- Downloads: anything from npm')), base);
  assert.notEqual(fp(edit('- Data: none', '- Data: none\nClaude may also deploy to production.')), base);
  assert.notEqual(fp(edit('- Data: none', '- Data: none\n- Data: production read-only')), base);
  assert.notEqual(fp(edit('- Companions: installed only', '- Companions: installed only\n- Network: fetch: stylekit.top for design.md')), base);
});

test('the run log template has a Reconfirmed line, and a re-confirmation names a real date and this contract (#53)', () => {
  assert.match(RUN_LOG_TEMPLATE, /^- Reconfirmed:$/m);
  project(started(EXAMPLE), (dir) => {
    const fp = JSON.parse(spawnSync(process.execPath, [script, dir, '--json'], { encoding: 'utf8' }).stdout).fingerprint;
    const log = (re) => writeFileSync(join(dir, 'docs', 'run-log.md'), RUN_LOG_TEMPLATE.replace('- Fingerprint:', `- Fingerprint: ${fp}`).replace('- Reconfirmed:', `- Reconfirmed: ${re}`));
    log(`2026-12-14 09:10, fingerprint ${fp}`);
    let r = run(dir);
    assert.equal(r.code, 0, r.out);
    log('2026-12-14 09:10, fingerprint 000000000000');
    r = run(dir);
    assert.match(r.out, /ERROR [^\n]*the user re-confirmed another contract/);
    log(`yes, fingerprint ${fp}`);
    assert.match(run(dir).out, /ERROR [^\n]*the re-confirmation has no real date/);
    log('2026-12-14 09:10');
    assert.match(run(dir).out, /ERROR [^\n]*does not name the fingerprint/);
  });
});

test('a freshly approved brief with "Architecture: not needed" ticked has not started the run (#57)', () => {
  // site-brief writes this tick together with Brief when the user approves a site without a backend.
  const approved = brief(EXAMPLE, { ticked: ['Brief', 'Architecture'] });
  for (const s of [script, checkProject]) {
    project({ 'docs/site-brief.md': approved }, (dir) => {
      const { out } = run(dir, s);
      assert.doesNotMatch(out, /the autonomous run has started/, out);
      if (s === script) assert.match(out, /run not started/);
    });
  }
  // The first real stage after it starts the run.
  project({ 'docs/site-brief.md': brief(EXAMPLE, { ticked: ['Brief', 'Architecture', 'Scaffold'] }) }, (dir) => {
    assert.match(run(dir).out, /ERROR [^\n]*the autonomous run has started but docs\/run-log\.md is missing/);
  });
});

test('a preview before Review is ticked needs the accepted risk on record, as production does (#62)', () => {
  const log = RUN_LOG_TEMPLATE.replace('- URL:', '- URL: https://abc--roti-bu-sri.netlify.app');
  breaks(started(EXAMPLE, { 'docs/run-log.md': log }), /a preview is recorded before Review is ticked, and docs\/decisions\.md has no accepted risk/);
  project(started(EXAMPLE, { 'docs/run-log.md': log, 'docs/decisions.md': '# Decisions\n\n## 2026-12-14 Preview with an open finding\n- Accepted risk: F-3 (contrast on the menu) stays open on the preview only\n' }), (dir) => {
    assert.doesNotMatch(run(dir).out, /accepted risk/);
  });
  project({ ...started(EXAMPLE, { 'docs/run-log.md': log }, { ticked: ['Brief', 'Architecture', 'Scaffold', 'Design system', 'Pages and features', 'Review'] }) }, (dir) => {
    assert.doesNotMatch(run(dir).out, /accepted risk/);
  });
});
