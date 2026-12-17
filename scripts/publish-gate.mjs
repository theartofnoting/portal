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
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BANK_ACCOUNT_PATTERNS,
  BANNED_INTERNAL_RUBRIC_LABELS,
  FORBIDDEN_PHRASES,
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

const GATE_FORBIDDEN_INTERNAL_LABELS = [
  'định tuyến xử lý:',
  'đầu mối liên quan:',
  'vai trò 1',
  'vai trò 2',
  'vai trò 3',
  'tầng 1 (',
  'tầng 2 (',
  'tầng 3 (',
  '04 trụ cột',
  '06 bước'
];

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
  if (expectedPilot && !blocks) {
    errors.push(`${code}: pilot item missing publicCopy structure`);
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
        const v = bObj[fld];
        if (v === null || v === undefined) {
          errors.push(`${code}: ${blockName}.${fld} is ${v}`);
        } else if (typeof v !== 'string') {
          errors.push(`${code}: ${blockName}.${fld} must be string (got ${typeof v})`);
        } else if (!v.trim()) {
          errors.push(`${code}: ${blockName}.${fld} is empty`);
        } else {
          const low = normalizeForPolicyScan(v);
          for (const lbl of [...GATE_FORBIDDEN_INTERNAL_LABELS, ...BANNED_INTERNAL_RUBRIC_LABELS]) {
            if (low.includes(lbl)) {
              errors.push(`${code}: ${blockName}.${fld} contains forbidden internal label '${lbl}'`);
            }
          }
          for (const fp of FORBIDDEN_PHRASES) {
            if (low.includes(fp)) {
              errors.push(`${code}: ${blockName}.${fld} contains forbidden/PII term '${fp}'`);
            }
          }
          for (const rx of BANK_ACCOUNT_PATTERNS) {
            if (rx.test(low)) {
              errors.push(`${code}: ${blockName}.${fld} exposes raw bank account pattern`);
            }
          }
        }
      }
    }
    // Enforce clean resident headlines (no Dxxx, CQ01, CQ06, HNNCC in pilot public headlines)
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
  let blockedPublishCount = 0;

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
  }

  if (release && (blockedPublishCount > 0 || approvedCount !== items.length || items.length === 0)) {
    failures.push(
      `RELEASE BLOCKED: ${blockedPublishCount}/${items.length} items are not approved for production release (allowPublish=false).`
    );
  }

  return {
    ok: failures.length === 0,
    release,
    totalItems: items.length,
    approvedCount,
    blockedPublishCount,
    failures,
    itemResults
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const releaseMode = process.argv.includes('--release');
  const issuePath = path.join(ROOT, 'public', 'data', 'issue-groups.json');
  if (!fs.existsSync(issuePath)) {
    console.error(`PUBLISH GATE ERROR: Missing ${issuePath}`);
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(issuePath, 'utf8'));
  const report = evaluateDatasetPublishGate(data, { release: releaseMode });

  if (!report.ok) {
    console.error(
      `PUBLISH GATE FAILED (${releaseMode ? 'RELEASE' : 'PREVIEW'} MODE) — ` +
        `total=${report.totalItems}, approved=${report.approvedCount}, blocked=${report.blockedPublishCount}:\n` +
        report.failures.slice(0, 15).map((e) => ` - ${e}`).join('\n')
    );
    process.exit(1);
  }

  console.log(
    `PUBLISH GATE PASSED (${releaseMode ? 'RELEASE' : 'PREVIEW'} MODE): ` +
      `${report.totalItems} items schema/hash verified · ` +
      `releaseApproved=${report.approvedCount} · failClosedBlocked=${report.blockedPublishCount}.`
  );
}
