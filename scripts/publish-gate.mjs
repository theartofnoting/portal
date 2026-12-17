#!/usr/bin/env node
/**
 * Domain B Fail-Closed Publish Gate (`scripts/publish-gate.mjs`)
 * Mirrors Domain A `editorial_publish_gate.py`:
 *   - Strict 4-block schema validation (`webVi`, `webEn`, `file1`, `shareCard`) on pilot/publicCopy items
 *   - `sourceHash` presence & `approvedContentHash` cryptographic verification (matching Python `json.dumps(sort_keys=True)`)
 *   - Blocks any missing/null/empty/wrong-type field, stale hash, unapproved edit, PII, or internal rubric/label leak
 *   - Default mode (CI / preview): validates gate integrity & verifies unapproved items keep `allowPublish === false`
 *   - `--release` mode (production deploy gate): hard-blocks (exit 1) unless all 133 items are release-approved (`allowPublish: true`)
 */
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BANK_ACCOUNT_PATTERNS,
  BANNED_INTERNAL_RUBRIC_LABELS,
  FORBIDDEN_PHRASES,
  GATE_FORBIDDEN_INTERNAL_LABELS,
  PHONG_TOA_DEMAND_ONLY_RE,
  checkCrossFieldRepetition,
  checkEditorialHygieneV3,
  normalizeForPolicyScan
} from './policy-rules.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const SCHEMA_FIELDS = {
  webVi: ['title', 'amount', 'verified', 'verification', 'action', 'legalBasis'],
  webEn: ['title', 'amount', 'verified', 'verification', 'action', 'legalBasis'],
  file1: ['title', 'categoryLabel', 'amount', 'summary', 'nextStep'],
  shareCard: ['headlineVi', 'headlineEn', 'summaryVi', 'summaryEn']
};

const INTERNAL_DOC_OR_CODE_LEAK_RE = /\bD\d{3}\b|\bCQ01\b|\bCQ06\b|\bHNNCC\b/;

/**
 * Serialize JSON identically to Python `json.dumps(obj, ensure_ascii=False, sort_keys=True)`
 * so Domain B SHA-256 content hashes match Domain A `editorial_publish_gate.py` byte-for-byte.
 */
export function pythonJsonDumpsSorted(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map((v) => pythonJsonDumpsSorted(v)).join(', ') + ']';
  }
  const keys = Object.keys(value).sort();
  return '{' + keys.map((k) => `${JSON.stringify(k)}: ${pythonJsonDumpsSorted(value[k])}`).join(', ') + '}';
}

export function extractPublicBlocksFromItem(item) {
  if (!item || typeof item !== 'object') return null;
  const pub = item.publicCopy;
  if (!pub || typeof pub !== 'object') return null;
  return {
    webVi: {
      title: item.title,
      amount: item.amount,
      verified: item.verified,
      verification: item.verification,
      action: item.action,
      legalBasis: item.legalBasis
    },
    webEn: {
      title: item.titleEn,
      amount: item.amountEn,
      verified: item.verifiedEn,
      verification: item.verificationEn,
      action: item.actionEn,
      legalBasis: item.legalBasisEn
    },
    file1: pub.file1 || null,
    shareCard: pub.shareCard || null
  };
}

export function computePublicContentHash(blocks) {
  const canonical = {};
  for (const [block, fields] of Object.entries(SCHEMA_FIELDS)) {
    const src = blocks?.[block] || {};
    const out = {};
    for (const f of fields) out[f] = src[f] ?? null;
    canonical[block] = out;
  }
  const serialized = pythonJsonDumpsSorted(canonical);
  return crypto.createHash('sha256').update(serialized, 'utf8').digest('hex');
}

export function computeLegacyRetainedHash(item) {
  const canonical = {
    action: item?.action ?? null,
    amount: item?.amount ?? null,
    legalBasis: item?.legalBasis ?? null,
    title: item?.title ?? null,
    verification: item?.verification ?? null,
    verified: item?.verified ?? null
  };
  return crypto.createHash('sha256').update(pythonJsonDumpsSorted(canonical), 'utf8').digest('hex');
}

function scanTextField(errors, code, fieldLabel, val, { allowEmpty = false } = {}) {
  if (val === null || val === undefined) {
    errors.push(`${code}: ${fieldLabel} is ${val}`);
    return;
  }
  if (typeof val !== 'string') {
    errors.push(`${code}: ${fieldLabel} must be string (got ${typeof val})`);
    return;
  }
  if (!allowEmpty && !val.trim()) {
    errors.push(`${code}: ${fieldLabel} is empty`);
    return;
  }
  const low = normalizeForPolicyScan(val);
  for (const lbl of [...GATE_FORBIDDEN_INTERNAL_LABELS, ...BANNED_INTERNAL_RUBRIC_LABELS]) {
    if (low.includes(lbl)) {
      errors.push(`${code}: ${fieldLabel} contains forbidden internal label '${lbl}'`);
    }
  }
  for (const fp of FORBIDDEN_PHRASES) {
    if (low.includes(fp)) {
      errors.push(`${code}: ${fieldLabel} contains forbidden/PII term '${fp}'`);
    }
  }
  for (const rx of BANK_ACCOUNT_PATTERNS) {
    if (rx.test(low)) {
      errors.push(`${code}: ${fieldLabel} exposes raw bank account pattern`);
    }
  }
  if (PHONG_TOA_DEMAND_ONLY_RE.test(val)) {
    errors.push(`${code}: ${fieldLabel} contains prohibited freeze demand wording`);
  }
}

export function evaluateStrictV3Surface({ issueGroupsJson, accountabilityJson }) {
  const errors = [];
  const legacyWarnings = [];
  const items = Array.isArray(issueGroupsJson?.items) ? issueGroupsJson.items : [];
  const groups = Array.isArray(issueGroupsJson?.groups) ? issueGroupsJson.groups : [];
  const petitions = Array.isArray(accountabilityJson?.petitions) ? accountabilityJson.petitions : [];

  for (const pet of petitions) {
    const pid = pet.id || 'UNKNOWN_PETITION';
    for (const f of ['viName', 'viDesc', 'problemVi', 'askVi', 'deadlineVi', 'statusVi']) {
      const res = checkEditorialHygieneV3(pet[f] || '', { lang: 'vi' });
      errors.push(...res.errors.map((e) => `accountability.${pid}.${f}: ${e}`));
      errors.push(...res.warnings.map((w) => `accountability.${pid}.${f}: ${w}`));
    }
    for (const f of ['enName', 'enDesc', 'problemEn', 'askEn', 'deadlineEn', 'statusEn']) {
      const res = checkEditorialHygieneV3(pet[f] || '', { lang: 'en', checkAmpersand: false });
      errors.push(...res.errors.map((e) => `accountability.${pid}.${f}: ${e}`));
      errors.push(...res.warnings.map((w) => `accountability.${pid}.${f}: ${w}`));
    }
  }

  for (const grp of groups) {
    const gid = grp.id || 'UNKNOWN_GROUP';
    for (const f of ['shortVi', 'metricVi', 'titleVi', 'whyCareVi', 'leftLabelVi', 'leftTextVi', 'rightLabelVi', 'rightTextVi', 'actionNowVi', 'channelsVi']) {
      const checkLen = f === 'whyCareVi' || f === 'actionNowVi';
      const res = checkEditorialHygieneV3(grp[f] || '', { lang: 'vi', checkLength: checkLen });
      errors.push(...res.errors.map((e) => `groups.${gid}.${f}: ${e}`));
      if (checkLen) errors.push(...res.warnings.map((w) => `groups.${gid}.${f}: ${w}`));
    }
    for (const f of ['shortEn', 'metricEn', 'titleEn', 'whyCareEn', 'leftLabelEn', 'leftTextEn', 'rightLabelEn', 'rightTextEn', 'actionNowEn', 'channelsEn']) {
      const checkLen = f === 'whyCareEn' || f === 'actionNowEn';
      const res = checkEditorialHygieneV3(grp[f] || '', { lang: 'en', checkAmpersand: false, checkLength: checkLen });
      errors.push(...res.errors.map((e) => `groups.${gid}.${f}: ${e}`));
      if (checkLen) errors.push(...res.warnings.map((w) => `groups.${gid}.${f}: ${w}`));
    }
    if (grp.zaloCard && typeof grp.zaloCard === 'object') {
      for (const [zk, zv] of Object.entries(grp.zaloCard)) {
        const isEn = zk.endsWith('En');
        const res = checkEditorialHygieneV3(String(zv || ''), {
          lang: isEn ? 'en' : 'vi',
          checkAmpersand: !isEn,
          checkLength: false
        });
        errors.push(...res.errors.map((e) => `groups.${gid}.zaloCard.${zk}: ${e}`));
      }
    }
  }

  for (const it of items) {
    const code = it.code || 'UNKNOWN';
    const blocks = extractPublicBlocksFromItem(it);
    if (blocks) {
      for (const [bName, fields] of Object.entries(SCHEMA_FIELDS)) {
        const bObj = blocks[bName] || {};
        for (const f of fields) {
          const isEn = bName === 'webEn' || f.endsWith('En');
          const res = checkEditorialHygieneV3(bObj[f] || '', {
            lang: isEn ? 'en' : 'vi',
            checkAmpersand: !isEn,
            checkLength: true
          });
          errors.push(...res.errors.map((e) => `${code}.${bName}.${f}: ${e}`));
          errors.push(...res.warnings.map((w) => `${code}.${bName}.${f}: ${w}`));
        }
      }
      errors.push(
        ...checkCrossFieldRepetition({
          verified: blocks.webVi?.verified,
          verification: blocks.webVi?.verification,
          action: blocks.webVi?.action
        }).map((e) => `${code}.webVi: ${e}`)
      );
      errors.push(
        ...checkCrossFieldRepetition({
          verified: blocks.webEn?.verified,
          verification: blocks.webEn?.verification,
          action: blocks.webEn?.action
        }).map((e) => `${code}.webEn: ${e}`)
      );
    } else {
      for (const f of ['title', 'amount', 'verified', 'verification', 'action', 'legalBasis']) {
        const res = checkEditorialHygieneV3(it[f] || '', { lang: 'vi', checkLength: true, checkAmpersand: false });
        for (const hit of [...res.errors, ...res.warnings]) {
          legacyWarnings.push(`${code}.${f}: ${hit}`);
        }
      }
    }
  }

  return { ok: errors.length === 0, errors, legacyWarnings };
}

export function evaluateItemPublishGate(item, { expectedPilot = false } = {}) {
  const code = item?.code || 'UNKNOWN';
  const gate = item?.editorialGate;
  const errors = [];

  if (!gate || typeof gate !== 'object') {
    return {
      code,
      status: 'BLOCKED_MISSING_GATE',
      allowPreview: false,
      allowPublish: false,
      legacyRetained: false,
      unapprovedDraft: true,
      sendApproved: false,
      errors: [`${code}: missing editorialGate metadata`]
    };
  }

  for (const boolKey of ['publishApproved', 'sendApproved', 'allowPreview', 'allowPublish']) {
    if (typeof gate[boolKey] !== 'boolean') {
      errors.push(`${code}: editorialGate.${boolKey} must be boolean`);
    }
  }
  const srcHash = typeof gate.sourceHash === 'string' ? gate.sourceHash.trim() : '';
  if (!/^[a-f0-9]{64}$/i.test(srcHash)) {
    errors.push(`${code}: invalid or missing 64-hex editorialGate.sourceHash`);
  }
  const edStatus = typeof gate.editorialStatus === 'string' ? gate.editorialStatus.trim() : '';
  if (!edStatus) {
    errors.push(`${code}: missing editorialGate.editorialStatus`);
  }

  const blocks = extractPublicBlocksFromItem(item);
  const isEditorialItem = Boolean(blocks) || expectedPilot;

  if (isEditorialItem) {
    if (!blocks) {
      errors.push(`${code}: pilot/editorial item missing publicCopy structure`);
    }
    let computedContentHash = '';
    if (blocks) {
      for (const [blockName, fields] of Object.entries(SCHEMA_FIELDS)) {
        const bObj = blocks[blockName];
        if (!bObj || typeof bObj !== 'object') {
          errors.push(`${code}: publicCopy/${blockName} missing or not an object`);
          continue;
        }
        for (const fld of fields) {
          scanTextField(errors, code, `${blockName}.${fld}`, bObj[fld]);
        }
      }
      for (const [label, txt] of [
        ['webVi.title', blocks.webVi?.title],
        ['webEn.title', blocks.webEn?.title],
        ['file1.title', blocks.file1?.title],
        ['shareCard.headlineVi', blocks.shareCard?.headlineVi],
        ['shareCard.headlineEn', blocks.shareCard?.headlineEn]
      ]) {
        if (typeof txt === 'string' && INTERNAL_DOC_OR_CODE_LEAK_RE.test(txt)) {
          errors.push(`${code}: ${label} exposes internal reference token (${txt})`);
        }
      }

      computedContentHash = computePublicContentHash(blocks);
      const recordedHash = typeof gate.approvedContentHash === 'string' ? gate.approvedContentHash.trim() : '';
      if (recordedHash && recordedHash !== computedContentHash) {
        errors.push(`${code}: approvedContentHash mismatch (post-approval edit invalidated gate)`);
      }
      if (edStatus === 'approved' && !recordedHash) {
        errors.push(`${code}: approved item missing approvedContentHash`);
      }
    }

    const eligibleForPublish =
      errors.length === 0 &&
      edStatus === 'approved' &&
      gate.publishApproved === true &&
      Boolean(gate.approvedContentHash) &&
      gate.approvedContentHash === computedContentHash;

    if (gate.allowPublish === true && !eligibleForPublish) {
      errors.push(`${code}: CONTRADICTORY_ALLOW_PUBLISH_TRUE (editorialStatus='${edStatus}', publishApproved=${gate.publishApproved})`);
    }

    const effectiveAllowPublish = errors.length === 0 && eligibleForPublish && gate.allowPublish === true;
    let status = 'READY_FOR_REVIEW';
    if (errors.some((e) => e.includes('approvedContentHash mismatch'))) {
      status = 'BLOCKED_APPROVED_CONTENT_HASH_MISMATCH';
    } else if (errors.length > 0) {
      status = 'BLOCKED_SCHEMA_OR_GATE_INVALID';
    } else if (effectiveAllowPublish) {
      status = 'APPROVED_FOR_PUBLISH';
    }

    return {
      code,
      status,
      editorialStatus: edStatus,
      sourceHash: srcHash,
      computedContentHash,
      allowPreview: errors.length === 0 && Boolean(gate.allowPreview),
      allowPublish: effectiveAllowPublish,
      legacyRetained: false,
      unapprovedDraft: !effectiveAllowPublish,
      sendApproved: Boolean(gate.sendApproved),
      errors
    };
  }

  // Non-pilot item: must truthfully carry legacy-retained integrity OR fail-closed as unapproved draft
  if (gate.allowPublish === true || gate.publishApproved === true) {
    errors.push(`${code}: CONTRADICTORY_ALLOW_PUBLISH_TRUE (non-editorial item cannot set allowPublish/publishApproved without publicCopy)`);
  }
  const isLegacyRetained =
    edStatus === 'pending_editorial_migration' &&
    gate.releaseDisposition === 'legacy_production_retained';

  if (!isLegacyRetained) {
    errors.push(`${code}: unapproved migration status '${edStatus}' without valid legacy_production_retained lock`);
  }
  if (typeof gate.legacyBaselineCommit !== 'string' || !gate.legacyBaselineCommit.trim()) {
    errors.push(`${code}: legacy_production_retained item missing legacyBaselineCommit`);
  }
  const recordedLegacyHash = typeof gate.legacyRetainedHash === 'string' ? gate.legacyRetainedHash.trim() : '';
  const computedLegacyHash = computeLegacyRetainedHash(item);
  if (!/^[a-f0-9]{64}$/i.test(recordedLegacyHash)) {
    errors.push(`${code}: invalid or missing 64-hex editorialGate.legacyRetainedHash`);
  } else if (recordedLegacyHash !== computedLegacyHash) {
    errors.push(`${code}: legacyRetainedHash mismatch (unapproved mutation detected on retained code)`);
  }

  scanTextField(errors, code, 'title', item.title);
  scanTextField(errors, code, 'amount', item.amount, { allowEmpty: true });
  scanTextField(errors, code, 'verified', item.verified);
  scanTextField(errors, code, 'verification', item.verification, { allowEmpty: true });
  scanTextField(errors, code, 'action', item.action);
  scanTextField(errors, code, 'legalBasis', item.legalBasis, { allowEmpty: true });
  if (typeof item.title === 'string' && INTERNAL_DOC_OR_CODE_LEAK_RE.test(item.title)) {
    errors.push(`${code}: title exposes internal reference token (${item.title})`);
  }

  const validLegacy = errors.length === 0 && isLegacyRetained;
  return {
    code,
    status: validLegacy ? 'LEGACY_PRODUCTION_RETAINED' : 'BLOCKED_LEGACY_INTEGRITY_INVALID',
    editorialStatus: edStatus,
    sourceHash: srcHash,
    computedLegacyHash,
    allowPreview: errors.length === 0 && Boolean(gate.allowPreview),
    allowPublish: false,
    legacyRetained: validLegacy,
    unapprovedDraft: !validLegacy,
    sendApproved: Boolean(gate.sendApproved),
    errors
  };
}

export function evaluateDatasetPublishGate(issueGroupsJson, { release = false } = {}) {
  const failures = [];
  const items = Array.isArray(issueGroupsJson?.items) ? issueGroupsJson.items : [];
  const summary = issueGroupsJson?.publishGateSummary;

  if (!summary || typeof summary !== 'object') {
    failures.push('Missing publishGateSummary metadata block');
  }
  const pilotSet = new Set(Array.isArray(summary?.pilotCopyCodes) ? summary.pilotCopyCodes : ['PB02', 'BT08', 'NH04', 'TH01', 'TH03', 'TH05']);

  const itemResults = [];
  let approvedCount = 0;
  let legacyRetainedCount = 0;
  let unapprovedDraftCount = 0;
  let blockedPublishCount = 0;
  let sendApprovedCount = 0;

  for (const it of items) {
    const res = evaluateItemPublishGate(it, { expectedPilot: pilotSet.has(it.code) });
    itemResults.push(res);
    if (res.errors.length > 0) {
      failures.push(...res.errors);
    }
    if (res.allowPublish) {
      approvedCount += 1;
    } else {
      blockedPublishCount += 1;
    }
    if (res.legacyRetained) legacyRetainedCount += 1;
    if (res.unapprovedDraft) unapprovedDraftCount += 1;
    if (res.sendApproved) sendApprovedCount += 1;
  }

  if (release) {
    if (
      items.length === 0 ||
      unapprovedDraftCount > 0 ||
      approvedCount < pilotSet.size ||
      approvedCount + legacyRetainedCount !== items.length ||
      sendApprovedCount > 0
    ) {
      failures.push(
        `RELEASE BLOCKED: scoped release invariant failed (approved=${approvedCount}, legacyRetained=${legacyRetainedCount}, unapprovedDraft=${unapprovedDraftCount}, sendApproved=${sendApprovedCount}, total=${items.length}).`
      );
    }
  }

  return {
    ok: failures.length === 0,
    release,
    totalItems: items.length,
    approvedCount,
    legacyRetainedCount,
    unapprovedDraftCount,
    blockedPublishCount,
    sendApprovedCount,
    failures,
    itemResults
  };
}

export function auditAgainstBaseline(currentJson, baselineJson) {
  const currentItems = Array.isArray(currentJson?.items) ? currentJson.items : [];
  const baseMap = new Map(
    (Array.isArray(baselineJson?.items) ? baselineJson.items : []).map((it) => [it.code, it])
  );
  const pilotSet = new Set(
    Array.isArray(currentJson?.publishGateSummary?.pilotCopyCodes)
      ? currentJson.publishGateSummary.pilotCopyCodes
      : ['PB02', 'BT08', 'NH04', 'TH01', 'TH03', 'TH05']
  );
  const substantiveFields = ['title', 'amount', 'verified', 'verification', 'legalBasis'];
  const labelFields = ['levelLabel', 'action'];

  const substantivePreserved = [];
  const substantiveChanged = [];
  const labelChanged = [];
  const missingInBaseline = [];

  for (const item of currentItems) {
    if (pilotSet.has(item.code)) continue;
    const base = baseMap.get(item.code);
    if (!base) {
      missingInBaseline.push(item.code);
      continue;
    }
    const diffSub = substantiveFields.filter((f) => (item[f] ?? null) !== (base[f] ?? null));
    const diffLbl = labelFields.filter((f) => (item[f] ?? null) !== (base[f] ?? null));
    if (diffSub.length > 0) {
      substantiveChanged.push({ code: item.code, fields: diffSub });
    } else {
      substantivePreserved.push(item.code);
    }
    if (diffLbl.length > 0) {
      labelChanged.push({ code: item.code, fields: diffLbl });
    }
  }

  return {
    nonPilotTotal: currentItems.filter((it) => !pilotSet.has(it.code)).length,
    substantivePreservedCount: substantivePreserved.length,
    substantiveChangedCount: substantiveChanged.length,
    substantiveChanged,
    labelChangedCount: labelChanged.length,
    missingInBaseline
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const releaseMode = process.argv.includes('--release');
  const strictV3Mode = process.argv.includes('--strict-v3');
  const baseIdx = process.argv.indexOf('--baseline-ref');
  const baselineRef = baseIdx !== -1 ? process.argv[baseIdx + 1] : '';
  const dataDirIdx = process.argv.indexOf('--data-dir');
  const dataDir =
    dataDirIdx !== -1 && process.argv[dataDirIdx + 1]
      ? path.resolve(ROOT, process.argv[dataDirIdx + 1])
      : path.join(ROOT, 'public', 'data');
  const issuePath = path.join(dataDir, 'issue-groups.json');
  const accPath = path.join(dataDir, 'accountability.json');
  if (!fs.existsSync(issuePath)) {
    console.error(`PUBLISH GATE ERROR: Missing ${issuePath}`);
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(issuePath, 'utf8'));
  const accData = fs.existsSync(accPath) ? JSON.parse(fs.readFileSync(accPath, 'utf8')) : null;
  const report = evaluateDatasetPublishGate(data, { release: releaseMode });

  if (!report.ok) {
    console.error(
      `PUBLISH GATE FAILED (${releaseMode ? 'RELEASE' : 'PREVIEW'} MODE) — ` +
        `total=${report.totalItems}, approved=${report.approvedCount}, legacyRetained=${report.legacyRetainedCount}, ` +
        `unapprovedDraft=${report.unapprovedDraftCount}:\n` +
        report.failures.slice(0, 15).map((e) => ` - ${e}`).join('\n')
    );
    process.exit(1);
  }

  let strictMsg = '';
  if (strictV3Mode) {
    const v3 = evaluateStrictV3Surface({ issueGroupsJson: data, accountabilityJson: accData });
    if (!v3.ok) {
      console.error(
        `PUBLISH GATE STRICT-V3 FAILED (${v3.errors.length} in-scope v3 errors; legacyWarnings=${v3.legacyWarnings.length}):\n` +
          v3.errors.slice(0, 25).map((e) => ` - ${e}`).join('\n')
      );
      process.exit(1);
    }
    strictMsg = ` · strict-v3=PASS (inScopeErrors=0, legacy125Warnings=${v3.legacyWarnings.length})`;
  }

  let baselineMsg = '';
  if (baselineRef) {
    const rawBase = execFileSync('git', ['-C', ROOT, 'show', `${baselineRef}:public/data/issue-groups.json`], {
      encoding: 'utf8'
    });
    const baseAudit = auditAgainstBaseline(data, JSON.parse(rawBase));
    baselineMsg =
      ` · baseline(${baselineRef}): substantivePreserved=${baseAudit.substantivePreservedCount}, ` +
      `substantiveChanged=${baseAudit.substantiveChangedCount} (${baseAudit.substantiveChanged.map((x) => x.code).join(',')})`;
  }

  console.log(
    `PUBLISH GATE PASSED (${releaseMode ? 'RELEASE' : 'PREVIEW'} MODE): ` +
      `${report.totalItems} items verified · approved=${report.approvedCount} · ` +
      `legacyRetained=${report.legacyRetainedCount} · unapprovedDraft=${report.unapprovedDraftCount} · ` +
      `sendApproved=${report.sendApprovedCount}${strictMsg}${baselineMsg}.`
  );
}
