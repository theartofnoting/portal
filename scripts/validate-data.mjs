#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {
  BANK_ACCOUNT_PATTERNS,
  FORBIDDEN_CDNS,
  FORBIDDEN_PHRASES,
  MANDATORY_GOVERNANCE_FILES,
  PHONG_TOA_RE,
  normalizeForPolicyScan
} from './policy-rules.mjs';
import { evaluateDatasetPublishGate } from './publish-gate.mjs';

const ROOT = process.cwd();
const errors = [];

function check(cond, msg) {
  if (!cond) errors.push(msg);
}

// -----------------------------------------------------------------------------
// GATE 1: Frontend Security (CSP, 0 dangerouslySetInnerHTML, base: './')
// -----------------------------------------------------------------------------
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
check(indexHtml.includes('Content-Security-Policy'), 'Gate 1 FAIL: Missing Content-Security-Policy meta tag in index.html');
check(indexHtml.includes('no-referrer'), 'Gate 1 FAIL: Missing no-referrer meta tag in index.html');

const viteConfig = fs.readFileSync(path.join(ROOT, 'vite.config.js'), 'utf8');
check(viteConfig.includes("base: './'"), "Gate 1 FAIL: vite.config.js must set base: './'");

function walkFiles(dir, exts) {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(walkFiles(full, exts));
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

const srcFiles = walkFiles(path.join(ROOT, 'src'), ['.js', '.jsx', '.css']);
for (const f of srcFiles) {
  const txt = fs.readFileSync(f, 'utf8');
  check(!txt.includes('dangerouslySetInnerHTML'), `Gate 1 FAIL: dangerouslySetInnerHTML found in ${f}`);
  check(!txt.includes('.innerHTML'), `Gate 1 FAIL: innerHTML found in ${f}`);
  check(!txt.includes('eval('), `Gate 1 FAIL: eval() found in ${f}`);
}

const lowerIndex = indexHtml.toLowerCase();
for (const cdn of FORBIDDEN_CDNS) {
  check(!lowerIndex.includes(cdn), `Gate 1 FAIL: External CDN "${cdn}" found in index.html`);
}
for (const f of srcFiles) {
  const lowerSrc = fs.readFileSync(f, 'utf8').toLowerCase();
  for (const cdn of FORBIDDEN_CDNS) {
    check(!lowerSrc.includes(cdn), `Gate 1 FAIL: External CDN "${cdn}" found in ${path.relative(ROOT, f)}`);
  }
}

// -----------------------------------------------------------------------------
// GATE 0: Locked Baseline & Agent Governance Presence
// -----------------------------------------------------------------------------
for (const govFile of MANDATORY_GOVERNANCE_FILES) {
  check(fs.existsSync(path.join(ROOT, govFile)), `Gate 0 FAIL: Missing mandatory governance file ${govFile}`);
}
const appJsx = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
check(
  appJsx.includes("localStorage.getItem('vista_theme') || 'light'"),
  "Gate 0 FAIL: src/App.jsx must keep locked default theme 'light' under localStorage key 'vista_theme' unless explicitly approved"
);

// -----------------------------------------------------------------------------
// GATE 2 & 3: SSOT JSON Accuracy, 130/130 Coverage, Anti-Spin & Zero-PII
// -----------------------------------------------------------------------------
const dataDir = path.join(ROOT, 'public/data');
const requiredFiles = [
  'overview-metrics.json',
  'timeline.json',
  'issue-groups.json',
  'accountability.json',
  'resident-actions.json',
  'documents.json'
];

const parsed = {};
for (const fn of requiredFiles) {
  const full = path.join(dataDir, fn);
  check(fs.existsSync(full), `Gate 2 FAIL: Missing ${fn}`);
  if (fs.existsSync(full)) {
    try {
      parsed[fn] = JSON.parse(fs.readFileSync(full, 'utf8'));
    } catch (e) {
      errors.push(`Gate 2 FAIL: Invalid JSON in ${fn}: ${e.message}`);
    }
  }
}

const issuesJson = parsed['issue-groups.json'];
const accJson = parsed['accountability.json'];
const docsJson = parsed['documents.json'];
const timelineJson = parsed['timeline.json'];

if (timelineJson) {
  const legendKeys = (timelineJson.legend || []).map((x) => x.key);
  check(
    legendKeys.includes('done') && legendKeys.includes('active') && legendKeys.includes('planned'),
    'Gate 2 FAIL: timeline.json legend must include done, active, and planned keys'
  );
  const stages = timelineJson.stages || [];
  check(stages.length >= 1, `Gate 2 FAIL: timeline.json expected non-empty stages, got ${stages.length}`);
  const herePins = stages.filter((s) => s.isHere === true);
  check(herePins.length === 1, `Gate 2 FAIL: timeline.json expected exactly 1 isHere pin, got ${herePins.length}`);
  check(
    Boolean(timelineJson.goal?.titleVi && timelineJson.goal?.descVi),
    'Gate 2 FAIL: timeline.json missing goal object'
  );
  check(
    !('milestones' in timelineJson),
    'Gate 2 FAIL: timeline.json must not duplicate milestones array (use single timeline.stages source)'
  );
  check(
    Array.isArray(timelineJson.requiredTokens) && timelineJson.requiredTokens.length > 0,
    'Gate 2 FAIL: timeline.json missing non-empty requiredTokens array'
  );
}

if (issuesJson && accJson) {
  const items = issuesJson.items || [];
  const roots = items.filter((x) => !x.isChild);
  const children = items.filter((x) => x.isChild);
  const codes = items.map((x) => x.code);
  const uniqueCodes = new Set(codes);

  check(items.length === 133, `Gate 3 FAIL: Expected 133 total items, got ${items.length}`);
  check(roots.length === 130, `Gate 3 FAIL: Expected 130 root codes, got ${roots.length}`);
  check(children.length === 3, `Gate 3 FAIL: Expected 3 child codes (NH04A-C), got ${children.length}`);
  check(uniqueCodes.size === 133, `Gate 3 FAIL: Duplicate codes detected (${uniqueCodes.size}/133)`);
  check(!uniqueCodes.has('PB07') && !uniqueCodes.has('PB08'), 'Gate 3 FAIL: Historical codes PB07/PB08 leaked into public data');

  // Verify 5 Rights coverage sums cleanly to 130 roots
  const sumGroupRoots = (issuesJson.groups || []).reduce((acc, g) => acc + g.rootCount, 0);
  check(sumGroupRoots === 130, `Gate 3 FAIL: 5-Rights root sum = ${sumGroupRoots} (expected 130)`);

  // Cross-verify dynamic petition role counts and tracker fields against issue-groups items
  check((accJson.petitions || []).length === 6, `Gate 3 FAIL: Expected 6 petitions, got ${(accJson.petitions || []).length}`);
  for (const pet of accJson.petitions || []) {
    const r1 = items.filter((x) => x.roles?.[pet.id] === 1).length;
    const r2 = items.filter((x) => x.roles?.[pet.id] === 2).length;
    const r3 = items.filter((x) => x.roles?.[pet.id] === 3).length;
    check(
      r1 === pet.role1 && r2 === pet.role2 && r3 === pet.role3,
      `Gate 3 FAIL: Petition ${pet.id} count mismatch (accountability=${pet.role1}/${pet.role2}/${pet.role3} vs items=${r1}/${r2}/${r3})`
    );
    for (const reqField of ['problemVi', 'problemEn', 'askVi', 'askEn', 'deadlineVi', 'deadlineEn', 'statusVi', 'statusEn']) {
      check(
        Boolean(pet[reqField] && String(pet[reqField]).trim()),
        `Gate 2 FAIL: Petition ${pet.id} missing non-empty tracker field ${reqField}`
      );
    }
  }
  const internalRoots = roots.filter((x) => x.level === 3).length;
  check(internalRoots === accJson.internalOnlyCodes, `Gate 3 FAIL: Internal code mismatch (${internalRoots} vs ${accJson.internalOnlyCodes})`);
}

if (docsJson) {
  for (const d of docsJson.documents || []) {
    check(d.path.startsWith('./docs/'), `Gate 2 FAIL: Document path must start with ./docs/: ${d.path}`);
  }
}

// Banned terms, anti-spin, SSR contamination & PII scan across public/data and src
const scanTargets = [
  ...requiredFiles.map((fn) => path.join(dataDir, fn)),
  ...srcFiles
];

for (const f of scanTargets) {
  const rawTxt = fs.readFileSync(f, 'utf8');
  const lower = normalizeForPolicyScan(rawTxt);
  const relPath = path.relative(ROOT, f);
  for (const phrase of FORBIDDEN_PHRASES) {
    if (lower.includes(phrase)) {
      errors.push(`Gate 3 FAIL: Forbidden/PII phrase "${phrase}" found in ${relPath}`);
    }
  }
  // Check raw bank account number pattern (e.g., 001-xxxxxx-xxx or 11800xxxxxxx)
  for (const rx of BANK_ACCOUNT_PATTERNS) {
    if (rx.test(lower)) {
      errors.push(`Gate 3 FAIL: Raw bank account number detected in ${relPath}`);
    }
  }
  if (PHONG_TOA_RE.test(lower)) {
    errors.push(`Gate 3 FAIL: Unguarded "phong tỏa" wording detected in ${relPath}`);
  }
  // Check multi-route prefixes, broken Markdown anchors, and raw IMG/JSON filenames in JSON data (excluding documents.json paths)
  if (f.endsWith('.json') && path.basename(f) !== 'documents.json') {
    if (/(?:"|;\s*|\.\s+|•\s*)0[1-6]\s*·/.test(rawTxt)) {
      errors.push(`Gate 3 FAIL: Multi-route prefix (01..06 ·) leaked in ${relPath}`);
    }
    if (/\[[^\]]+\]\(#[^)]+\)/.test(rawTxt)) {
      errors.push(`Gate 3 FAIL: Broken Markdown anchor link leaked in ${relPath}`);
    }
    if (/\bIMG_\d+\b/i.test(rawTxt)) {
      errors.push(`Gate 3 FAIL: Raw camera image code (IMG_xxxx) leaked in ${relPath}`);
    }
    if (/\bd\d{3}_[a-z0-9_]+\.json\b/i.test(rawTxt)) {
      errors.push(`Gate 3 FAIL: Raw internal JSON filename leaked in ${relPath}`);
    }
  }
}

if (issuesJson) {
  const gateReport = evaluateDatasetPublishGate(issuesJson, { release: false });
  if (!gateReport.ok) {
    for (const err of gateReport.failures) {
      errors.push(`Gate 3.5 PublishGate FAIL: ${err}`);
    }
  }
}

// -----------------------------------------------------------------------------
// GATE 4: Production Bundle Check (--dist)
// -----------------------------------------------------------------------------
const checkDist = process.argv.includes('--dist');
if (checkDist) {
  const distIndexPath = path.join(ROOT, 'dist', 'index.html');
  check(fs.existsSync(distIndexPath), 'Gate 4 FAIL: Missing dist/index.html — run vite build first');
  if (fs.existsSync(distIndexPath)) {
    const distHtml = fs.readFileSync(distIndexPath, 'utf8');
    check(distHtml.includes('Content-Security-Policy'), 'Gate 4 FAIL: Missing CSP in dist/index.html');
    check(distHtml.includes('no-referrer'), 'Gate 4 FAIL: Missing no-referrer in dist/index.html');
    check(distHtml.includes("script-src 'self';"), 'Gate 4 FAIL: dist/index.html script-src is not strict self');
    check(distHtml.includes("font-src 'self';"), 'Gate 4 FAIL: dist/index.html font-src is not strict self');
    check(distHtml.includes("connect-src 'self';"), 'Gate 4 FAIL: dist/index.html connect-src is not strict self');
    check(!/(src|href)="\/(?!\/)/.test(distHtml), 'Gate 4 FAIL: Root-absolute local asset path (/...) found in dist/index.html');
  }
  check(fs.existsSync(path.join(ROOT, 'dist', 'favicon.svg')), 'Gate 4 FAIL: Missing dist/favicon.svg');
  check(fs.existsSync(path.join(ROOT, 'dist', 'data', 'issue-groups.json')), 'Gate 4 FAIL: Missing dist/data/issue-groups.json');
}

if (errors.length > 0) {
  console.error('QA VALIDATION FAILED:\n' + errors.map((e) => ' - ' + e).join('\n'));
  process.exit(1);
}

console.log(
  `ALL QA GATES PASSED${checkDist ? ' (incl. Gate 4 dist/)' : ''}: Security/CSP OK · 0 CDNs · 130 root + 3 child codes (100% mapped) · 0 PB07-08 · 0 banned/anti-spin terms · 0 PII · Petition counts synced.`
);
