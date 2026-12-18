#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  BANK_ACCOUNT_PATTERNS,
  EDITORIAL_V3_BANNED_PHRASES,
  FORBIDDEN_CDNS,
  FORBIDDEN_PHRASES,
  GATE_FORBIDDEN_INTERNAL_LABELS,
  MANDATORY_GOVERNANCE_FILES,
  PHONG_TOA_DEMAND_ONLY_RE,
  checkPhongToaStrict,
  normalizeForPolicyScan
} from './policy-rules.mjs';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const checkDist = args.includes('--dist');
const checkStandalone = args.includes('--standalone');

let jsonOutPath = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--json') {
    if (!args[i + 1] || args[i + 1].startsWith('--')) {
      console.error('Missing file path after --json');
      process.exit(2);
    }
    jsonOutPath = path.resolve(ROOT, args[i + 1]);
    i++;
  } else if (args[i].startsWith('--json=')) {
    jsonOutPath = path.resolve(ROOT, args[i].slice('--json='.length));
  }
}

const checks = [];
const failures = [];
const warnings = [];
const checksums = {};

function sha256File(absPath) {
  const buf = fs.readFileSync(absPath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function recordCheck(group, name, cond, detail = '') {
  checks.push({
    group,
    name,
    status: cond ? 'pass' : 'fail',
    detail
  });
  if (!cond) {
    failures.push(`[${group}] ${name}${detail ? `: ${detail}` : ''}`);
  }
  return cond;
}

function readJsonSafe(relPath, group, name) {
  const absPath = path.join(ROOT, relPath);
  if (!fs.existsSync(absPath)) {
    recordCheck(group, name, false, `Missing file ${relPath}`);
    return null;
  }
  try {
    const raw = fs.readFileSync(absPath, 'utf8');
    const parsed = JSON.parse(raw);
    checksums[relPath] = sha256File(absPath);
    recordCheck(group, name, true, `Loaded ${relPath}`);
    return parsed;
  } catch (err) {
    recordCheck(group, name, false, `Invalid JSON in ${relPath}: ${err.message}`);
    return null;
  }
}

function walkFiles(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(walkFiles(full, exts));
    else if (!exts || exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

function scanJsonStrings(obj, cb, trail = []) {
  if (typeof obj === 'string') {
    cb(trail.join('.'), obj);
  } else if (Array.isArray(obj)) {
    obj.forEach((v, idx) => scanJsonStrings(v, cb, [...trail, String(idx)]));
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      scanJsonStrings(v, cb, [...trail, k]);
    }
  }
}

// =============================================================================
// GROUP 1: Config & SSOT Metadata Sync
// =============================================================================
const G1 = 'Group 1 · Config & SSOT Sync';

const siteConfig = readJsonSafe('public/config/site-config.json', G1, 'Load site-config.json');
const cfgCommunityFund = readJsonSafe('public/config/community-fund.json', G1, 'Load config/community-fund.json');
const overview = readJsonSafe('public/data/overview-metrics.json', G1, 'Load overview-metrics.json');
const timeline = readJsonSafe('public/data/timeline.json', G1, 'Load timeline.json');
const issues = readJsonSafe('public/data/issue-groups.json', G1, 'Load issue-groups.json');
const accountability = readJsonSafe('public/data/accountability.json', G1, 'Load accountability.json');
const actions = readJsonSafe('public/data/resident-actions.json', G1, 'Load resident-actions.json');
const documents = readJsonSafe('public/data/documents.json', G1, 'Load documents.json');
const dataCommunityFund = readJsonSafe('public/data/community-fund.json', G1, 'Load data/community-fund.json');

if (siteConfig) {
  const validConfig =
    typeof siteConfig.siteName === 'string' &&
    siteConfig.siteName.trim().length > 0 &&
    siteConfig.defaultLang === 'vi' &&
    Array.isArray(siteConfig.supportedLangs) &&
    siteConfig.supportedLangs.includes('vi') &&
    siteConfig.supportedLangs.includes('en') &&
    siteConfig.households === 750 &&
    siteConfig.towers === 5 &&
    siteConfig.votingBaseSqm === 95422 &&
    siteConfig.proxyCapPerRep === 3 &&
    typeof siteConfig.bylawProxyClause === 'string' &&
    siteConfig.bylawProxyClause.trim().length > 0 &&
    typeof siteConfig.asOf === 'string' &&
    siteConfig.asOf.trim().length > 0;
  recordCheck(
    G1,
    'Validate site-config.json baseline invariants',
    validConfig,
    `households=${siteConfig.households}, votingBaseSqm=${siteConfig.votingBaseSqm}, proxyCap=${siteConfig.proxyCapPerRep}, asOf=${siteConfig.asOf}`
  );
}

const asOfFiles = [
  ['public/config/site-config.json', siteConfig],
  ['public/data/overview-metrics.json', overview],
  ['public/data/timeline.json', timeline],
  ['public/data/issue-groups.json', issues],
  ['public/data/accountability.json', accountability],
  ['public/data/resident-actions.json', actions],
  ['public/data/documents.json', documents],
  ['public/data/community-fund.json', dataCommunityFund]
];

if (siteConfig?.asOf) {
  const mismatchedAsOf = asOfFiles
    .filter(([, obj]) => obj && obj.asOf !== siteConfig.asOf)
    .map(([file, obj]) => `${file}=${obj.asOf}`);
  recordCheck(
    G1,
    'Verify asOf synchronized across all 8 JSON files',
    mismatchedAsOf.length === 0,
    mismatchedAsOf.length === 0 ? `All 8 files at ${siteConfig.asOf}` : `Mismatches: ${mismatchedAsOf.join(', ')}`
  );
}

if (siteConfig && overview) {
  recordCheck(
    G1,
    'Verify overview households matches site-config',
    overview.avgPerUnit?.households === siteConfig.households,
    `overview=${overview.avgPerUnit?.households} vs siteConfig=${siteConfig.households}`
  );
}

if (cfgCommunityFund && dataCommunityFund) {
  const syncedBool =
    typeof cfgCommunityFund.enabled === 'boolean' &&
    typeof dataCommunityFund.enabled === 'boolean' &&
    cfgCommunityFund.enabled === dataCommunityFund.enabled;
  recordCheck(
    G1,
    'Verify community-fund.json enabled flags match across config/ and data/',
    syncedBool,
    `config.enabled=${cfgCommunityFund.enabled}, data.enabled=${dataCommunityFund.enabled}`
  );
  if (syncedBool && cfgCommunityFund.enabled !== false) {
    warnings.push('Community fund module is enabled (non-default); confirm resident charter approval.');
  }
}

// =============================================================================
// GROUP 2: Cross-File Referential Graph Integrity
// =============================================================================
const G2 = 'Group 2 · Cross-File Referential Graph';

const codeSet = new Set((issues?.items || []).map((x) => x.code));
const rightSet = new Set((issues?.groups || []).map((g) => g.id));
const petSet = new Set((accountability?.petitions || []).map((p) => p.id));
const actionSet = new Set((actions?.actions || []).map((a) => a.id));

if (issues && accountability) {
  const items = issues.items || [];
  const roots = items.filter((x) => !x.isChild);
  const children = items.filter((x) => x.isChild);

  const countsAligned =
    issues.rootTotal === 130 &&
    accountability.rootCodes === 130 &&
    roots.length === 130 &&
    issues.childTotal === 3 &&
    accountability.childCodes === 3 &&
    children.length === 3 &&
    issues.rowTotal === 133 &&
    accountability.totalRows === 133 &&
    items.length === 133 &&
    codeSet.size === 133;

  recordCheck(
    G2,
    'Verify 130 root + 3 child = 133 unique codes across metadata and items',
    countsAligned,
    `items=${items.length}, unique=${codeSet.size}, roots=${roots.length}, children=${children.length}`
  );

  // Per-group root & child sums
  const groupMismatches = [];
  for (const g of issues.groups || []) {
    const actualRoots = items.filter((x) => x.rightId === g.id && !x.isChild).length;
    const actualChildren = items.filter((x) => x.rightId === g.id && x.isChild).length;
    if (g.rootCount !== actualRoots || (g.childCount || 0) !== actualChildren) {
      groupMismatches.push(
        `${g.id}(declared=${g.rootCount}+${g.childCount || 0}, actual=${actualRoots}+${actualChildren})`
      );
    }
  }
  recordCheck(
    G2,
    'Verify every Rights group rootCount and childCount matches actual items',
    groupMismatches.length === 0,
    groupMismatches.length === 0 ? 'All 5 groups exact' : groupMismatches.join('; ')
  );

  // Per-item schema, roles <-> activePetitions parity, CR-101 isolation
  const itemProblems = [];
  const requiredItemFields = ['code', 'title', 'chapter', 'pl', 'amount', 'verified', 'verification', 'action', 'legalBasis'];
  for (const it of items) {
    if (!rightSet.has(it.rightId)) itemProblems.push(`${it.code}: invalid rightId ${it.rightId}`);
    if (![1, 2, 3].includes(it.level)) itemProblems.push(`${it.code}: invalid level ${it.level}`);
    for (const f of requiredItemFields) {
      if (typeof it[f] !== 'string' || !it[f].trim()) {
        itemProblems.push(`${it.code}: empty field ${f}`);
      }
    }

    const roleEntries = Object.entries(it.roles || {})
      .filter(([, v]) => v > 0)
      .map(([k, v]) => [k, v]);
    for (const [pid, roleVal] of roleEntries) {
      if (!petSet.has(pid)) itemProblems.push(`${it.code}: unknown petition in roles: ${pid}`);
      if (![1, 2, 3].includes(roleVal)) itemProblems.push(`${it.code}: invalid role value ${pid}=${roleVal}`);
    }

    const apList = Array.isArray(it.activePetitions) ? it.activePetitions : [];
    const apSeen = new Set();
    for (const ap of apList) {
      if (!petSet.has(ap.id)) itemProblems.push(`${it.code}: unknown petition in activePetitions: ${ap.id}`);
      if (![1, 2, 3].includes(ap.role)) itemProblems.push(`${it.code}: invalid activePetitions role ${ap.id}=${ap.role}`);
      if (apSeen.has(ap.id)) itemProblems.push(`${it.code}: duplicate activePetition ${ap.id}`);
      apSeen.add(ap.id);
    }

    const sortedRoles = [...roleEntries].sort((a, b) => a[0].localeCompare(b[0]));
    const sortedAp = apList.map((ap) => [ap.id, ap.role]).sort((a, b) => a[0].localeCompare(b[0]));
    if (JSON.stringify(sortedRoles) !== JSON.stringify(sortedAp)) {
      itemProblems.push(`${it.code}: roles vs activePetitions mismatch`);
    }

    if (it.level === 3) {
      const hasAnyRole = Object.values(it.roles || {}).some((v) => v !== 0);
      if (apList.length > 0 || hasAnyRole) {
        itemProblems.push(`${it.code}: CR-101 violation (level 3 internal code routed to petitions)`);
      }
    }
  }
  recordCheck(
    G2,
    'Verify all 133 items schema, roles<->activePetitions parity & CR-101 isolation',
    itemProblems.length === 0,
    itemProblems.length === 0 ? 'All 133 items valid & CR-101 enforced' : itemProblems.slice(0, 10).join('; ')
  );

  // Petition counts sync + internalOnlyCodes
  const petSyncIssues = [];
  for (const pet of accountability.petitions || []) {
    const r1 = items.filter((x) => x.roles?.[pet.id] === 1).length;
    const r2 = items.filter((x) => x.roles?.[pet.id] === 2).length;
    const r3 = items.filter((x) => x.roles?.[pet.id] === 3).length;
    if (r1 !== pet.role1 || r2 !== pet.role2 || r3 !== pet.role3) {
      petSyncIssues.push(`${pet.id}(${pet.role1}/${pet.role2}/${pet.role3} vs ${r1}/${r2}/${r3})`);
    }
  }
  const actualInternalRoots = roots.filter((x) => x.level === 3).length;
  if (actualInternalRoots !== accountability.internalOnlyCodes) {
    petSyncIssues.push(`internalOnlyCodes(${accountability.internalOnlyCodes} vs ${actualInternalRoots})`);
  }
  recordCheck(
    G2,
    'Verify petition role totals and internalOnlyCodes across accountability.json & items',
    petSyncIssues.length === 0,
    petSyncIssues.length === 0 ? `6 petitions + ${actualInternalRoots} internal codes synced` : petSyncIssues.join('; ')
  );
}

// Inline cross-references [CODE](#code) across all public/data/*.json
const inlineRefErrors = [];
let inlineRefCount = 0;
const dataJsonPairs = [
  ['overview-metrics.json', overview],
  ['timeline.json', timeline],
  ['issue-groups.json', issues],
  ['accountability.json', accountability],
  ['resident-actions.json', actions],
  ['documents.json', documents],
  ['community-fund.json', dataCommunityFund]
];
for (const [fname, obj] of dataJsonPairs) {
  if (!obj) continue;
  scanJsonStrings(obj, (keyPath, val) => {
    for (const m of val.matchAll(/\[([^\]]+)\]\(#([a-zA-Z0-9_-]+)\)/g)) {
      inlineRefCount++;
      const target = m[2].toUpperCase();
      if (!codeSet.has(target)) {
        inlineRefErrors.push(`${fname}:${keyPath} -> #${target}`);
      }
    }
  });
}
recordCheck(
  G2,
  'Verify inline [CODE](#id) cross-references resolve in 133-code ledger',
  inlineRefErrors.length === 0,
  inlineRefErrors.length === 0 ? `${inlineRefCount} inline cross-ref(s) resolved` : inlineRefErrors.join('; ')
);

// Timeline graph validation
if (timeline) {
  const tlProblems = [];
  const stages = timeline.stages || [];
  if (stages.length < 1) tlProblems.push(`expected non-empty stages, got ${stages.length}`);
  if ('milestones' in timeline) {
    tlProblems.push('duplicate timeline.milestones array must be omitted (use single timeline.stages source)');
  }
  const seenSteps = new Set();
  const seenCoords = new Set();
  const validTabs = new Set(['overview', 'reports', 'roadmap', 'actions', 'verify']);
  const validStatuses = new Set(['done', 'active', 'planned']);
  let hereCount = 0;

  for (const st of stages) {
    if (!Number.isInteger(st.step) || st.step < 1 || st.step > stages.length || seenSteps.has(st.step)) {
      tlProblems.push(`invalid or duplicate stage step: ${st.step}`);
    }
    seenSteps.add(st.step);

    if (![1, 2, 3].includes(st.row) || ![1, 2, 3].includes(st.col) || (st.row === 3 && st.col === 3)) {
      tlProblems.push(`stage ${st.id} invalid grid coordinate (${st.row},${st.col})`);
    }
    const coordKey = `${st.row},${st.col}`;
    if (seenCoords.has(coordKey)) tlProblems.push(`duplicate stage coordinate (${coordKey})`);
    seenCoords.add(coordKey);

    if (!validStatuses.has(st.status)) tlProblems.push(`stage ${st.id} invalid status ${st.status}`);
    if (st.isHere === true) hereCount++;
    if (st.issueId && !codeSet.has(st.issueId)) tlProblems.push(`stage ${st.id} unknown issueId ${st.issueId}`);

    for (const pill of st.pills || []) {
      if (pill.targetTab && !validTabs.has(pill.targetTab)) {
        tlProblems.push(`stage ${st.id} pill unknown targetTab ${pill.targetTab}`);
      }
      if (pill.issueId && !codeSet.has(pill.issueId)) {
        tlProblems.push(`stage ${st.id} pill unknown issueId ${pill.issueId}`);
      }
      if (pill.petId && !petSet.has(pill.petId)) {
        tlProblems.push(`stage ${st.id} pill unknown petId ${pill.petId}`);
      }
      if (pill.rightId && !rightSet.has(pill.rightId)) {
        tlProblems.push(`stage ${st.id} pill unknown rightId ${pill.rightId}`);
      }
      if (pill.actionId && !actionSet.has(pill.actionId)) {
        tlProblems.push(`stage ${st.id} pill unknown actionId ${pill.actionId}`);
      }
    }
  }
  if (hereCount !== 1) tlProblems.push(`expected 1 isHere pin, got ${hereCount}`);

  const s3Stage = stages.find((s) => s.id === 'S3');
  if (!s3Stage || s3Stage.issueId !== 'QT03') {
    tlProblems.push(`expected S3.issueId === 'QT03', got ${s3Stage?.issueId}`);
  }
  const reqTokens = Array.isArray(timeline.requiredTokens) ? timeline.requiredTokens : [];
  if (reqTokens.length === 0) {
    tlProblems.push('missing non-empty timeline.requiredTokens array');
  } else {
    const stagesText = JSON.stringify(stages);
    for (const reqToken of reqTokens) {
      if (!stagesText.includes(reqToken)) {
        tlProblems.push(`missing required timeline stage token "${reqToken}"`);
      }
    }
  }

  recordCheck(
    G2,
    'Verify timeline.json unified serpentine stages, dynamic requiredTokens & deep-link targets',
    tlProblems.length === 0,
    tlProblems.length === 0
      ? `${stages.length} unified stages (0 duplicate milestones) + ${reqTokens.length} requiredTokens & all deep links verified`
      : tlProblems.join('; ')
  );
}

// Documents manifest validation
if (documents) {
  const docProblems = [];
  const seenIds = new Set();
  for (const doc of documents.documents || []) {
    if (!doc.id || seenIds.has(doc.id)) docProblems.push(`duplicate/empty doc id: ${doc.id}`);
    seenIds.add(doc.id);
    if (!doc.titleVi?.trim() || !doc.titleEn?.trim()) docProblems.push(`${doc.id}: missing bilingual title`);
    if (!String(doc.path || '').startsWith('./docs/')) docProblems.push(`${doc.id}: path must start with ./docs/`);
    if (!['pending_release', 'published'].includes(doc.status)) {
      docProblems.push(`${doc.id}: invalid status ${doc.status}`);
    } else if (doc.status === 'pending_release') {
      if (doc.sha256 !== '') docProblems.push(`${doc.id}: pending_release must have empty sha256`);
    } else if (doc.status === 'published') {
      if (!/^[a-f0-9]{64}$/i.test(doc.sha256 || '')) {
        docProblems.push(`${doc.id}: published document requires valid 64-hex sha256`);
      } else {
        const diskPath = path.join(ROOT, 'public', doc.path.replace(/^\.\//, ''));
        if (!fs.existsSync(diskPath)) {
          docProblems.push(`${doc.id}: published file missing at ${path.relative(ROOT, diskPath)}`);
        } else {
          const actualHash = sha256File(diskPath);
          if (actualHash.toLowerCase() !== doc.sha256.toLowerCase()) {
            docProblems.push(`${doc.id}: sha256 mismatch (manifest=${doc.sha256}, disk=${actualHash})`);
          }
        }
      }
    }
  }
  recordCheck(
    G2,
    'Verify documents.json manifest structure and published PDF SHA-256 digests',
    docProblems.length === 0,
    docProblems.length === 0 ? `${(documents.documents || []).length} manifest entries valid` : docProblems.join('; ')
  );
}

// =============================================================================
// GROUP 3: Content Safety, Zero-PII, Anti-Spin, Typography & Markup Hygiene
// =============================================================================
const G3 = 'Group 3 · Safety, Zero-PII, Typography & Markup';

const publicJsonFiles = [
  ...walkFiles(path.join(ROOT, 'public/data'), ['.json']),
  ...walkFiles(path.join(ROOT, 'public/config'), ['.json'])
];
const srcFiles = walkFiles(path.join(ROOT, 'src'), ['.js', '.jsx', '.css']);
const rootShellFiles = [path.join(ROOT, 'index.html'), path.join(ROOT, 'public/favicon.svg')].filter((p) =>
  fs.existsSync(p)
);
const allSafetyTargets = [...publicJsonFiles, ...srcFiles, ...rootShellFiles];

const VIETNAMESE_CHAR_RE = /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i;
const QUOTED_LITERAL_RE = /(['"`])((?:\\.|(?!\1).)*)\1/g;

const safetyHits = [];
for (const absPath of allSafetyTargets) {
  const rel = path.relative(ROOT, absPath);
  const raw = fs.readFileSync(absPath, 'utf8');
  const lower = normalizeForPolicyScan(raw);
  for (const phrase of FORBIDDEN_PHRASES) {
    if (lower.includes(phrase)) {
      safetyHits.push(`${rel}: forbidden/PII phrase "${phrase}"`);
    }
  }
  for (const rx of BANK_ACCOUNT_PATTERNS) {
    if (rx.test(lower)) {
      safetyHits.push(`${rel}: raw bank account pattern ${rx}`);
    }
  }
  if (PHONG_TOA_DEMAND_ONLY_RE.test(lower)) {
    safetyHits.push(`${rel}: prohibited "phong tỏa" demand wording`);
  }
  if (rel.startsWith('src/') && !rel.endsWith('.css')) {
    const ptSrc = checkPhongToaStrict(raw);
    if (!ptSrc.ok) {
      safetyHits.push(`${rel}: strict v3 phong tỏa/self-reminder hit (${ptSrc.reasons.join('; ')})`);
    }
    for (const v3p of [...EDITORIAL_V3_BANNED_PHRASES, ...GATE_FORBIDDEN_INTERNAL_LABELS]) {
      if (lower.includes(v3p)) {
        safetyHits.push(`${rel}: prohibited v3 UI phrase "${v3p}"`);
      }
    }
    for (const m of raw.matchAll(QUOTED_LITERAL_RE)) {
      const lit = m[2];
      if (/\s&\s/.test(lit) && VIETNAMESE_CHAR_RE.test(lit)) {
        safetyHits.push(`${rel}: Vietnamese string contains ' & ': "${lit.slice(0, 70)}"`);
      }
    }
  }
}
recordCheck(
  G3,
  'Verify Zero-PII, anti-spin, anti-contamination, bank-account & strict v3 src/ hygiene',
  safetyHits.length === 0,
  safetyHits.length === 0 ? `Scanned ${allSafetyTargets.length} files cleanly (${FORBIDDEN_PHRASES.length} policy rules)` : safetyHits.join('; ')
);

// Raw HTML & unintended Markdown syntax in JSON
const rawHtmlHits = [];
const rawMdHits = [];
const allowedMarkdownRules = {
  'overview-metrics.json': [/^faqs\.\d+\.a(Vi|En)$/],
  'issue-groups.json': [
    /^groups\.\d+\.actionNow(Vi|En)$/,
    /^items\.\d+\.(amount|verified|verification|action|legalBasis)$/
  ]
};
const allJsonToScan = [
  ...dataJsonPairs,
  ['config/site-config.json', siteConfig],
  ['config/community-fund.json', cfgCommunityFund]
];
for (const [fname, obj] of allJsonToScan) {
  if (!obj) continue;
  const allowRegexes = allowedMarkdownRules[fname] || [];
  scanJsonStrings(obj, (keyPath, val) => {
    if (/<[a-zA-Z!/][^>]*>/.test(val)) {
      rawHtmlHits.push(`${fname}:${keyPath}`);
    }
    if (/\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(#/.test(val)) {
      const allowed = allowRegexes.some((rx) => rx.test(keyPath));
      if (!allowed) {
        rawMdHits.push(`${fname}:${keyPath}`);
      }
    }
  });
}
recordCheck(
  G3,
  'Verify zero raw HTML tags in JSON datasets',
  rawHtmlHits.length === 0,
  rawHtmlHits.length === 0 ? '0 raw HTML tags in JSON' : rawHtmlHits.join(', ')
);
recordCheck(
  G3,
  'Verify Markdown tokens only appear in RichText/RichInline-rendered JSON fields',
  rawMdHits.length === 0,
  rawMdHits.length === 0 ? 'All rich tokens strictly in RichText/RichInline fields' : rawMdHits.join(', ')
);

// Dangerous DOM sinks in src/
const sinkHits = [];
const dangerousSinks = ['dangerouslySetInnerHTML', '.innerHTML', 'eval(', 'new Function(', 'document.write('];
for (const f of srcFiles) {
  const txt = fs.readFileSync(f, 'utf8');
  for (const sink of dangerousSinks) {
    if (txt.includes(sink)) {
      sinkHits.push(`${path.relative(ROOT, f)}: ${sink}`);
    }
  }
}
recordCheck(
  G3,
  'Verify zero dangerous DOM/eval sinks in src/',
  sinkHits.length === 0,
  sinkHits.length === 0 ? `0 sinks across ${srcFiles.length} src files` : sinkHits.join('; ')
);

// Legacy serif font check
const legacyFontHits = [];
const fontCheckTargets = [...srcFiles, ...rootShellFiles];
for (const f of fontCheckTargets) {
  const txt = fs.readFileSync(f, 'utf8');
  if (/\bGeorgia\b/i.test(txt) || /Times New Roman/i.test(txt)) {
    legacyFontHits.push(path.relative(ROOT, f));
  }
}
recordCheck(
  G3,
  'Verify zero legacy Georgia / Times New Roman font regressions',
  legacyFontHits.length === 0,
  legacyFontHits.length === 0 ? 'Self-hosted Be Vietnam Pro cleanly enforced' : legacyFontHits.join(', ')
);

// External URL check across src/, public/, index.html
const externalUrlHits = [];
const allowedXmlNs = new Set(['http://www.w3.org/2000/svg', 'http://www.w3.org/1999/xlink']);
const publicAllFiles = walkFiles(path.join(ROOT, 'public'));
for (const f of [...srcFiles, ...publicAllFiles, path.join(ROOT, 'index.html')]) {
  if (!fs.existsSync(f)) continue;
  const txt = fs.readFileSync(f, 'utf8');
  for (const m of txt.matchAll(/https?:\/\/[^\s"'`)<>]+/gi)) {
    const url = m[0];
    if (!allowedXmlNs.has(url)) {
      externalUrlHits.push(`${path.relative(ROOT, f)} -> ${url}`);
    }
  }
}
recordCheck(
  G3,
  'Verify zero external HTTP/HTTPS URLs (Zero-CDN / Zero-Exfiltration)',
  externalUrlHits.length === 0,
  externalUrlHits.length === 0 ? '0 external URLs in src/, public/, index.html' : externalUrlHits.join('; ')
);

// =============================================================================
// GROUP 4: Upstream SSOT Backlog Telemetry & Regression Cap
// =============================================================================
const G4 = 'Group 4 · SSOT Backlog Regression Cap';

const truncationBaselines = {
  title: 0,
  verified: 0,
  verification: 0,
  action: 0,
  legalBasis: 0,
  amount: 0
};

const ssotBacklog = {
  truncations: {},
  qt01MaskedTaxOrBizId: false
};

if (issues?.items) {
  const regressions = [];
  for (const [field, baseline] of Object.entries(truncationBaselines)) {
    const count = issues.items.filter((it) => {
      const val = String(it[field] || '').trim();
      return val.endsWith('…') || val.endsWith('...');
    }).length;
    ssotBacklog.truncations[field] = { count, baseline };
    if (count > baseline) {
      regressions.push(`${field}: ${count} > baseline ${baseline}`);
    }
  }
  recordCheck(
    G4,
    'Verify upstream CSV ellipsis truncations are locked at zero across all fields',
    regressions.length === 0,
    regressions.length === 0
      ? Object.entries(ssotBacklog.truncations)
          .map(([k, v]) => `${k}=${v.count}/${v.baseline}`)
          .join(', ')
      : `Regressions: ${regressions.join('; ')}`
  );

  const qt01 = issues.items.find((it) => it.code === 'QT01');
  ssotBacklog.qt01MaskedTaxOrBizId = Boolean(qt01?.verified?.includes('[TK đã ẩn]'));
  const qt01Valid =
    Boolean(qt01) &&
    String(qt01.verified || '').includes('0317883957') &&
    !ssotBacklog.qt01MaskedTaxOrBizId;
  recordCheck(
    G4,
    'Verify QT01 retains public enterprise ID 0317883957 (not masked as [TK đã ẩn])',
    qt01Valid,
    qt01Valid
      ? 'QT01.verified retains public enterprise ID 0317883957'
      : 'QT01.verified missing 0317883957 or masked as [TK đã ẩn]'
  );
  const activeTruncations = Object.entries(ssotBacklog.truncations)
    .filter(([, v]) => v.count > 0)
    .map(([k, v]) => `${k}:${v.count}`);
  if (activeTruncations.length > 0) {
    warnings.push(`Tracked SSOT backlog (ADR-006): upstream CSV ellipsis fields [${activeTruncations.join(', ')}].`);
  }
}

// =============================================================================
// GROUP 5: Production Bundle Integrity (--dist)
// =============================================================================
if (checkDist) {
  const G5 = 'Group 5 · Production Bundle (dist/)';
  const distDir = path.join(ROOT, 'dist');
  const distIndexPath = path.join(distDir, 'index.html');
  const distAssetsDir = path.join(distDir, 'assets');

  if (recordCheck(G5, 'Verify dist/index.html exists', fs.existsSync(distIndexPath), 'dist/index.html')) {
    const distHtml = fs.readFileSync(distIndexPath, 'utf8');
    checksums['dist/index.html'] = sha256File(distIndexPath);

    const cspOk =
      distHtml.includes("default-src 'self';") &&
      distHtml.includes("script-src 'self';") &&
      distHtml.includes("style-src 'self' 'unsafe-inline';") &&
      distHtml.includes("font-src 'self';") &&
      distHtml.includes("connect-src 'self';") &&
      distHtml.includes("object-src 'none';") &&
      distHtml.includes("form-action 'none';") &&
      distHtml.includes('no-referrer');
    recordCheck(G5, 'Verify strict production CSP and no-referrer in dist/index.html', cspOk, 'All strict directives present');

    const rootAbsMatch = /(src|href)="\/(?!\/)/.test(distHtml);
    const devLeak = distHtml.includes('ws:') || distHtml.includes('wss:') || distHtml.includes('@vite/client');
    recordCheck(
      G5,
      'Verify relative asset URLs and zero dev HMR leaks in dist/index.html',
      !rootAbsMatch && !devLeak,
      `rootAbs=${rootAbsMatch}, devLeak=${devLeak}`
    );
  }

  if (recordCheck(G5, 'Verify dist/assets directory exists', fs.existsSync(distAssetsDir), 'dist/assets')) {
    const assetEntries = fs.readdirSync(distAssetsDir);
    const jsAssets = assetEntries.filter((f) => f.endsWith('.js'));
    const cssAssets = assetEntries.filter((f) => f.endsWith('.css'));
    const mapAssets = assetEntries.filter((f) => f.endsWith('.map'));
    const vnFonts = assetEntries.filter((f) => /^be-vietnam-pro-vietnamese-.*\.woff2$/.test(f));
    const latFonts = assetEntries.filter((f) => /^be-vietnam-pro-latin-.*\.woff2$/.test(f));
    const loraVnFonts = assetEntries.filter((f) => /^lora-vietnamese-.*\.woff2$/.test(f));
    const loraLatFonts = assetEntries.filter((f) => /^lora-latin-.*\.woff2$/.test(f));

    recordCheck(
      G5,
      'Verify built JS, CSS, zero sourcemaps & self-hosted Be Vietnam Pro + Lora Vietnamese/Latin woff2 fonts',
      jsAssets.length >= 1 &&
        cssAssets.length >= 1 &&
        mapAssets.length === 0 &&
        vnFonts.length >= 6 &&
        latFonts.length >= 6 &&
        loraVnFonts.length >= 4 &&
        loraLatFonts.length >= 4,
      `js=${jsAssets.length}, css=${cssAssets.length}, maps=${mapAssets.length}, vn_woff2=${vnFonts.length}, latin_woff2=${latFonts.length}, lora_vn_woff2=${loraVnFonts.length}, lora_latin_woff2=${loraLatFonts.length}`
    );

    const assetProblems = [];
    for (const f of [...jsAssets, ...cssAssets]) {
      const full = path.join(distAssetsDir, f);
      checksums[`dist/assets/${f}`] = sha256File(full);
      const txt = fs.readFileSync(full, 'utf8');
      const lower = txt.toLowerCase();
      for (const cdn of FORBIDDEN_CDNS) {
        if (lower.includes(cdn)) assetProblems.push(`${f}: CDN ${cdn}`);
      }
      if (/\bGeorgia\b/i.test(txt) || /Times New Roman/i.test(txt)) {
        assetProblems.push(`${f}: legacy font reference`);
      }
    }
    recordCheck(
      G5,
      'Verify zero CDN domains or legacy serif fonts in compiled JS/CSS assets',
      assetProblems.length === 0,
      assetProblems.length === 0 ? 'Compiled JS/CSS clean' : assetProblems.join('; ')
    );
  }

  // Byte-for-byte SHA-256 identity between public/ and dist/
  const mirrorTargets = [
    ...fs.readdirSync(path.join(ROOT, 'public/data')).map((f) => `data/${f}`),
    ...fs.readdirSync(path.join(ROOT, 'public/config')).map((f) => `config/${f}`),
    'favicon.svg'
  ];
  const syncProblems = [];
  for (const rel of mirrorTargets) {
    const pubPath = path.join(ROOT, 'public', rel);
    const distPath = path.join(distDir, rel);
    if (!fs.existsSync(distPath)) {
      syncProblems.push(`missing dist/${rel}`);
    } else {
      const pubHash = sha256File(pubPath);
      const distHash = sha256File(distPath);
      checksums[`dist/${rel}`] = distHash;
      if (pubHash !== distHash) {
        syncProblems.push(`hash mismatch for ${rel}`);
      }
    }
  }
  recordCheck(
    G5,
    'Verify byte-for-byte SHA-256 sync between public/ and dist/ assets/JSON',
    syncProblems.length === 0,
    syncProblems.length === 0 ? `${mirrorTargets.length} files SHA-256 matched` : syncProblems.join('; ')
  );
}

// =============================================================================
// GROUP 6: Standalone Offline HTML Integrity (--standalone)
// =============================================================================
if (checkStandalone) {
  const G6 = 'Group 6 · Standalone Offline Bundle';
  const standalonePath = path.join(ROOT, 'dist', 'thevista-portal-standalone.html');

  if (recordCheck(G6, 'Verify dist/thevista-portal-standalone.html exists', fs.existsSync(standalonePath), 'standalone.html')) {
    const html = fs.readFileSync(standalonePath, 'utf8');
    checksums['dist/thevista-portal-standalone.html'] = sha256File(standalonePath);

    const offlineCspOk =
      html.includes("connect-src 'none';") &&
      html.includes("font-src 'self' data:;") &&
      html.includes("object-src 'none';") &&
      html.includes("form-action 'none';") &&
      html.includes('no-referrer');
    recordCheck(G6, 'Verify strict offline CSP in standalone HTML', offlineCspOk, 'connect-src none & font-src self data:');

    const extStylesheet = /<link[^>]*rel=["']stylesheet["']/i.test(html);
    const extScript = /<script[^>]*\bsrc=/i.test(html);
    recordCheck(
      G6,
      'Verify zero external stylesheet links or script src tags in standalone HTML',
      !extStylesheet && !extScript,
      `extStylesheet=${extStylesheet}, extScript=${extScript}`
    );

    const fontDataMatches = html.match(/data:font\/woff2;base64,/g) || [];
    recordCheck(
      G6,
      'Verify embedded Base64 Be Vietnam Pro + Lora woff2 fonts in standalone HTML',
      fontDataMatches.length >= 20,
      `Found ${fontDataMatches.length} embedded woff2 Base64 font faces`
    );

    // Parse embedded window.__PORTAL_BUNDLE__
    const marker = 'window.__PORTAL_BUNDLE__=';
    const startIdx = html.indexOf(marker);
    let parsedBundleOk = false;
    let bundleDetail = 'marker not found';
    if (startIdx !== -1) {
      const jsonStart = startIdx + marker.length;
      const jsonEnd = html.indexOf(';</script>', jsonStart);
      if (jsonEnd !== -1) {
        try {
          const bundle = JSON.parse(html.slice(jsonStart, jsonEnd));
          parsedBundleOk =
            bundle?.issues?.items?.length === issues?.items?.length &&
            bundle?.accountability?.petitions?.length === accountability?.petitions?.length &&
            bundle?.timeline?.stages?.length === timeline?.stages?.length &&
            !('milestones' in (bundle?.timeline || {})) &&
            bundle?.config?.households === siteConfig?.households &&
            bundle?.issues?.asOf === siteConfig?.asOf;
          bundleDetail = `items=${bundle?.issues?.items?.length}, petitions=${bundle?.accountability?.petitions?.length}, stages=${bundle?.timeline?.stages?.length}, households=${bundle?.config?.households}, asOf=${bundle?.issues?.asOf}`;
        } catch (err) {
          bundleDetail = `JSON parse error: ${err.message}`;
        }
      }
    }
    recordCheck(G6, 'Verify embedded window.__PORTAL_BUNDLE__ payload integrity', parsedBundleOk, bundleDetail);

    // Scan standalone HTML for CDNs, legacy fonts, banned/PII phrases, bank accounts
    const lowerHtml = normalizeForPolicyScan(html);
    const standaloneProblems = [];
    for (const cdn of FORBIDDEN_CDNS) {
      if (lowerHtml.includes(cdn)) standaloneProblems.push(`CDN: ${cdn}`);
    }
    if (/\bGeorgia\b/i.test(html) || /Times New Roman/i.test(html)) {
      standaloneProblems.push('legacy font reference');
    }
    for (const phrase of FORBIDDEN_PHRASES) {
      if (lowerHtml.includes(phrase)) standaloneProblems.push(`forbidden/PII phrase: ${phrase}`);
    }
    for (const rx of BANK_ACCOUNT_PATTERNS) {
      if (rx.test(lowerHtml)) standaloneProblems.push(`raw bank account: ${rx}`);
    }
    if (PHONG_TOA_DEMAND_ONLY_RE.test(lowerHtml)) {
      standaloneProblems.push('prohibited "phong tỏa" demand wording');
    }
    recordCheck(
      G6,
      'Verify zero CDNs, legacy fonts, banned phrases & PII in standalone HTML',
      standaloneProblems.length === 0,
      standaloneProblems.length === 0
        ? `Standalone clean (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`
        : standaloneProblems.join('; ')
    );
  }
}

// =============================================================================
// GROUP 7: Public-Repo Leak Prevention, Unique Naming & Governance Lock
// =============================================================================
const G7 = 'Group 7 · Public-Repo Leak & Governance Lock';

function walkRepoRelative(dirRel = '') {
  const absDir = dirRel ? path.join(ROOT, dirRel) : ROOT;
  if (!fs.existsSync(absDir)) return [];
  const skipDirs = new Set(['.git', 'node_modules', 'dist', '.ci-artifacts', 'e2e-artifacts']);
  let out = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const nextRel = dirRel ? `${dirRel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) out = out.concat(walkRepoRelative(nextRel));
    } else {
      out.push(nextRel);
    }
  }
  return out;
}

const allRepoFiles = walkRepoRelative('');

// 7.1 Forbidden internal ops files & extensions on disk
const forbiddenBasenames = new Set([
  ['legal', 'petitions.md'].join('_'),
  ['forensic', 'audit.md'].join('_'),
  ['resident', 'writing.md'].join('_'),
  ['project', 'state.md'].join('_'),
  ['locked', 'decisions.md'].join('_'),
  ['classification', 'rules.md'].join('_'),
  ['banned', 'terms.md'].join('_'),
  ['document', 'display', 'names.md'].join('_'),
  ['response', 'register.csv'].join('_'),
  ['audit', 'registry.csv'].join('_'),
  ['audit', 'runs.jsonl'].join('_'),
  ['audit', 'issues', 'master.csv'].join('_'),
  ['damage', 'model', '2024', '2026.json'].join('_')
]);
const forbiddenExts = ['.docx', '.doc', '.xlsx', '.ipynb', '.sqlite', '.db', '.csv'];
const forbiddenFileHits = [];
for (const rel of allRepoFiles) {
  const base = path.basename(rel);
  const lowerBase = base.toLowerCase();
  if (forbiddenBasenames.has(lowerBase)) {
    forbiddenFileHits.push(`${rel} (forbidden internal filename)`);
  }
  if (forbiddenExts.some((ext) => lowerBase.endsWith(ext))) {
    forbiddenFileHits.push(`${rel} (forbidden source/binary extension)`);
  }
  if (/ssr/i.test(base)) {
    forbiddenFileHits.push(`${rel} (forbidden cross-project marker in filename)`);
  }
}
recordCheck(
  G7,
  'Verify zero internal ops documents or source binaries on disk',
  forbiddenFileHits.length === 0,
  forbiddenFileHits.length === 0 ? `Scanned ${allRepoFiles.length} repo files cleanly` : forbiddenFileHits.join('; ')
);

// 7.2 Single unique source name & zero archive/duplicate files
const noiseNameHits = [];
const governedScopeFiles = allRepoFiles.filter(
  (rel) =>
    rel.startsWith('public/data/') ||
    rel.startsWith('public/config/') ||
    rel.startsWith('docs/') ||
    rel.startsWith('skills/') ||
    (!rel.includes('/') && (rel.endsWith('.md') || rel.endsWith('.json')))
);
const basenameMap = new Map();
for (const rel of allRepoFiles) {
  const base = path.basename(rel);
  if (/(?:^|[_-])(archive|backup|dup|duplicate|copy|old|truoc_duyet)(?:[_.-]|$)/i.test(base) || /_v\d+\./i.test(base)) {
    noiseNameHits.push(`${rel} (archive/duplicate pattern)`);
  }
}
for (const rel of governedScopeFiles) {
  const base = path.basename(rel);
  if (!basenameMap.has(base)) basenameMap.set(base, []);
  basenameMap.get(base).push(rel);
}
for (const [base, paths] of basenameMap.entries()) {
  if (paths.length > 1) {
    const isIntentionalCommunityPair =
      base === 'community-fund.json' &&
      paths.length === 2 &&
      paths.includes('public/config/community-fund.json') &&
      paths.includes('public/data/community-fund.json');
    if (!isIntentionalCommunityPair) {
      noiseNameHits.push(`duplicate basename "${base}": [${paths.join(', ')}]`);
    }
  }
}
recordCheck(
  G7,
  'Verify unique canonical source filenames and zero archive/duplicate files',
  noiseNameHits.length === 0,
  noiseNameHits.length === 0 ? `${governedScopeFiles.length} governed paths uniquely named` : noiseNameHits.join('; ')
);

// 7.3 Zero private cloud URLs, File IDs & internal strategy markers in repo content
const leakTextExts = ['.md', '.json', '.js', '.jsx', '.mjs', '.css', '.html', '.svg', '.py', '.yml', '.yaml'];
const leakScanFiles = allRepoFiles.filter((rel) => {
  if (rel === 'package-lock.json' || rel === 'scripts/audit-integrity.mjs') return false;
  const base = path.basename(rel);
  return base === 'CODEOWNERS' || leakTextExts.some((ext) => rel.toLowerCase().endsWith(ext));
});
const forbiddenCloudHosts = [
  ['drive', 'google', 'com'].join('.'),
  ['docs', 'google', 'com'].join('.'),
  ['sheets', 'google', 'com'].join('.'),
  ['colab', 'research', 'google', 'com'].join('.')
];
const forbiddenInternalMarkers = [
  ['/root', 'thevistaanphu_page'].join('/'),
  ['TheVista', 'DB', 'Reports'].join('_'),
  ['exports', 'for', 'web', 'ai'].join('_'),
  ['MAU', 'SSR'].join('_'),
  ['Don', 'to', 'giac', 'BQT', 'SSR'].join('_'),
  ['evidence', 'HSBC_2026'].join('.'),
  ['locked', 'decisions.md'].join('_'),
  ['response', 'register.csv'].join('_'),
  ['audit', 'registry.csv'].join('_'),
  ['audit', 'runs.jsonl'].join('_'),
  ['CLASSIFICATION', 'RULES.md'].join('_'),
  ['legal', 'petitions.md'].join('_'),
  ['forensic', 'audit.md'].join('_'),
  ['resident', 'writing.md'].join('_'),
  ['PROJECT', 'STATE.md'].join('_'),
  ['build', '06', 'petitions.py'].join('_'),
  ['build', 'portal', 'and', 'file1.py'].join('_')
];
const forbiddenIdPrefixes = [
  ['1PoGL', 'Kb5uEn0'].join(''),
  ['15viN', '1ukvEB4'].join(''),
  ['1rLnP', 'sp97s2x'].join(''),
  ['1sYY6', 'OY5Pws-'].join(''),
  ['1Eazh', 'AZDXjSn'].join(''),
  ['1OqYn', '8oAkD3q'].join(''),
  ['1orb-', '6Fu5FpL'].join(''),
  ['1jVf2', 'ACqax0E'].join(''),
  ['1WdhN', '1fIIQRz'].join(''),
  ['1-wDz', 'Zx4vs_u'].join(''),
  ['1BGmU', 'NsPp2SO'].join(''),
  ['1Lnr9', 'mRaJGUc'].join(''),
  ['1_a3e', 'XP9hhPy'].join('')
];
const contentLeakHits = [];
for (const rel of leakScanFiles) {
  const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const lower = txt.toLowerCase();
  for (const host of forbiddenCloudHosts) {
    if (lower.includes(host)) contentLeakHits.push(`${rel}: private host "${host}"`);
  }
  for (const marker of forbiddenInternalMarkers) {
    if (lower.includes(marker.toLowerCase())) contentLeakHits.push(`${rel}: internal marker "${marker}"`);
  }
  for (const prefix of forbiddenIdPrefixes) {
    if (txt.includes(prefix)) contentLeakHits.push(`${rel}: private storage ID prefix "${prefix}"`);
  }
}
recordCheck(
  G7,
  'Verify zero private cloud URLs, File IDs & internal strategy markers in repo text',
  contentLeakHits.length === 0,
  contentLeakHits.length === 0 ? `Scanned ${leakScanFiles.length} repo text files cleanly` : contentLeakHits.join('; ')
);

// 7.4 Governance version-lock.json & line-1 header parity
const versionLock = readJsonSafe('version-lock.json', G7, 'Load version-lock.json');
if (versionLock) {
  const metaOk =
    versionLock.schemaVersion === '1.0' &&
    versionLock.domain === 'web-portal-public' &&
    versionLock.master === 'github:theartofnoting/portal' &&
    /^\d{4}-\d{2}-\d{2}$/.test(String(versionLock.updated || ''));
  recordCheck(
    G7,
    'Verify version-lock.json domain-owned metadata',
    metaOk,
    `domain=${versionLock.domain}, master=${versionLock.master}, updated=${versionLock.updated}`
  );

  const actualGoverned = allRepoFiles
    .filter((rel) => rel === 'GEMINI.md' || (rel.startsWith('skills/') && rel.endsWith('.md')))
    .sort();
  const lockedGoverned = Object.keys(versionLock.files || {}).sort();
  const exactSetMatch = JSON.stringify(actualGoverned) === JSON.stringify(lockedGoverned);
  recordCheck(
    G7,
    'Verify version-lock.json covers exact set of GEMINI.md & skills/*.md',
    exactSetMatch,
    exactSetMatch
      ? `${actualGoverned.length} governed files locked (${actualGoverned.join(', ')})`
      : `actual=[${actualGoverned.join(', ')}] vs locked=[${lockedGoverned.join(', ')}]`
  );

  const headerRe =
    /^<!--\s*version:\s*(v\d+\.\d+\.\d+)\s*\|\s*updated:\s*(\d{4}-\d{2}-\d{2})\s*\|\s*domain:\s*web-portal-public\s*\|\s*master:\s*github:theartofnoting\/portal\s*-->$/;
  const lockProblems = [];
  for (const rel of actualGoverned) {
    const abs = path.join(ROOT, rel);
    const content = fs.readFileSync(abs, 'utf8');
    const actualSha = sha256File(abs);
    checksums[rel] = actualSha;
    const firstLine = content.split(/\r?\n/, 1)[0] || '';
    const m = firstLine.match(headerRe);
    const entry = versionLock.files?.[rel];
    if (!m) {
      lockProblems.push(`${rel}: missing/malformed line-1 version header`);
    } else if (!entry) {
      lockProblems.push(`${rel}: missing entry in version-lock.json`);
    } else {
      if (m[1] !== entry.version || m[2] !== entry.updated) {
        lockProblems.push(`${rel}: header (${m[1]} @ ${m[2]}) != lock (${entry.version} @ ${entry.updated})`);
      }
      if (actualSha !== entry.sha256) {
        lockProblems.push(`${rel}: sha256 mismatch (actual=${actualSha} vs lock=${entry.sha256})`);
      }
    }
  }
  recordCheck(
    G7,
    'Verify line-1 version headers & SHA-256 parity against version-lock.json',
    lockProblems.length === 0,
    lockProblems.length === 0 ? 'All governed headers & SHA-256 digests locked' : lockProblems.join('; ')
  );
}

// 7.5 Anti-"lost-in-the-middle" size & structure guard
const geminiAbs = path.join(ROOT, 'GEMINI.md');
const webSkillAbs = path.join(ROOT, 'skills/web_portal.md');
if (fs.existsSync(geminiAbs) && fs.existsSync(webSkillAbs)) {
  const gRaw = fs.readFileSync(geminiAbs, 'utf8');
  const gLines = gRaw.split(/\r?\n/);
  const gBytes = Buffer.byteLength(gRaw, 'utf8');
  const gStartsYaml = gRaw.trimStart().startsWith('---');
  const gHasClosedYaml = !gStartsYaml || /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.test(gRaw.trimStart());
  const gHasTopGuard = /^##\s+1\.\s+.*Hard Constraints/im.test(gRaw);
  const gHasBottomChecklist = /^##\s+3\.\s+.*Delivery Checklist/im.test(gRaw);

  const wRaw = fs.readFileSync(webSkillAbs, 'utf8');
  const wLines = wRaw.split(/\r?\n/);
  const wBytes = Buffer.byteLength(wRaw, 'utf8');

  const structureOk =
    gLines.length <= 120 &&
    gBytes <= 8192 &&
    gHasClosedYaml &&
    gHasTopGuard &&
    gHasBottomChecklist &&
    wLines.length <= 200 &&
    wBytes <= 16384;

  recordCheck(
    G7,
    'Verify anti-"lost-in-the-middle" size budget & primacy/recency structure',
    structureOk,
    `GEMINI.md=${gLines.length}L/${gBytes}B (top=${gHasTopGuard}, bottom=${gHasBottomChecklist}, yamlOk=${gHasClosedYaml}), web_portal.md=${wLines.length}L/${wBytes}B`
  );
} else {
  recordCheck(G7, 'Verify GEMINI.md and skills/web_portal.md exist', false, 'Missing GEMINI.md or skills/web_portal.md');
}

// 7.6 Mandatory Gate 0 governance & architecture playbook presence
const missingGovFiles = MANDATORY_GOVERNANCE_FILES.filter((rel) => !fs.existsSync(path.join(ROOT, rel)));
recordCheck(
  G7,
  'Verify mandatory Gate 0 governance & architecture playbook files exist',
  missingGovFiles.length === 0,
  missingGovFiles.length === 0
    ? `All ${MANDATORY_GOVERNANCE_FILES.length} governance files present`
    : `Missing: ${missingGovFiles.join(', ')}`
);

// =============================================================================
// REPORT OUTPUT & EXIT
// =============================================================================
const modeParts = ['source'];
if (checkDist) modeParts.push('dist');
if (checkStandalone) modeParts.push('standalone');
const mode = modeParts.join('+');

const report = {
  timestamp: new Date().toISOString(),
  mode,
  passed: failures.length === 0,
  summary: {
    totalChecks: checks.length,
    passedChecks: checks.filter((c) => c.status === 'pass').length,
    failedChecks: failures.length,
    warningCount: warnings.length
  },
  checks,
  failures,
  warnings,
  ssotBacklog,
  checksums
};

if (jsonOutPath) {
  fs.mkdirSync(path.dirname(jsonOutPath), { recursive: true });
  fs.writeFileSync(jsonOutPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
}

if (warnings.length > 0) {
  console.log('AUDIT TELEMETRY / WARNINGS:');
  for (const w of warnings) console.log(`  [INFO] ${w}`);
}

if (failures.length > 0) {
  console.error(`\nINTEGRITY AUDIT FAILED (${failures.length}/${checks.length} checks failed, mode=${mode}):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(
  `INTEGRITY AUDIT PASSED (${checks.length}/${checks.length} checks, mode=${mode}${jsonOutPath ? `, report=${path.relative(ROOT, jsonOutPath)}` : ''}).`
);
