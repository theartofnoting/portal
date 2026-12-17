#!/usr/bin/env node
/**
 * Regression test suite for `scripts/publish-gate.mjs`:
 *   1. Real dataset preview gate PASS (all 133 items valid, all allowPublish === false)
 *   2. Real dataset `--release` gate BLOCKED (fail-closed until all items approved)
 *   3. Regression 1 (ChatGPT): Delete `titleEn` after approval -> allowPublish: false
 *   4. Regression 2 (ChatGPT): Set `actionEn = null` after approval -> allowPublish: false
 *   5. Regression 3 (ChatGPT): Mutate `title` (`webVi.title`) post-approval while `sourceHash` unchanged -> allowPublish: false
 *   6. Corrupted contradictory `allowPublish: true` on pending item -> caught & blocked
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  computePublicContentHash,
  evaluateDatasetPublishGate,
  evaluateItemPublishGate,
  extractPublicBlocksFromItem
} from './publish-gate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const issueData = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'issue-groups.json'), 'utf8'));

// 1. Live dataset preview mode MUST pass with 0/133 allowPublish
const previewRes = evaluateDatasetPublishGate(issueData, { release: false });
assert.equal(previewRes.ok, true, `Preview gate failed: ${previewRes.failures.join('; ')}`);
assert.equal(previewRes.totalItems, 133);
assert.equal(previewRes.approvedCount, 0);
assert.equal(previewRes.blockedPublishCount, 133);

// 2. Live dataset `--release` mode MUST FAIL closed
const releaseRes = evaluateDatasetPublishGate(issueData, { release: true });
assert.equal(releaseRes.ok, false, 'Release gate MUST fail while unapproved items exist');

// Prepare synthetic fully approved baseline item from PB02 to verify tamper detection
const pb02Base = structuredClone(issueData.items.find((x) => x.code === 'PB02'));
assert.ok(pb02Base, 'PB02 must exist in issue-groups.json');
pb02Base.editorialGate.editorialStatus = 'approved';
pb02Base.editorialGate.publishApproved = true;
pb02Base.editorialGate.allowPublish = true;
pb02Base.editorialGate.approvedContentHash = computePublicContentHash(extractPublicBlocksFromItem(pb02Base));

const approvedEval = evaluateItemPublishGate(pb02Base, { expectedPilot: true });
assert.equal(approvedEval.allowPublish, true, `Approved PB02 baseline failed: ${approvedEval.errors.join('; ')}`);
assert.equal(approvedEval.errors.length, 0);

// 3. ChatGPT Regression 1: Delete webEn.title (`titleEn`)
const reg1 = structuredClone(pb02Base);
delete reg1.titleEn;
const r1 = evaluateItemPublishGate(reg1, { expectedPilot: true });
assert.equal(r1.allowPublish, false, 'Regression 1 FAILED: deleted titleEn must force allowPublish=false');
assert.ok(r1.errors.some((e) => e.includes('webEn.title')), `Unexpected error msg: ${r1.errors}`);

// 4. ChatGPT Regression 2: Set webEn.action (`actionEn`) = null
const reg2 = structuredClone(pb02Base);
reg2.actionEn = null;
const r2 = evaluateItemPublishGate(reg2, { expectedPilot: true });
assert.equal(r2.allowPublish, false, 'Regression 2 FAILED: actionEn=null must force allowPublish=false');
assert.ok(r2.errors.some((e) => e.includes('webEn.action')), `Unexpected error msg: ${r2.errors}`);

// 5. ChatGPT Regression 3: Mutate webVi.title (`title`) post-approval with unchanged CSV/sourceHash
const reg3 = structuredClone(pb02Base);
reg3.title = 'Tiêu đề đã sửa lén sau khi chủ sở hữu phê duyệt';
const r3 = evaluateItemPublishGate(reg3, { expectedPilot: true });
assert.equal(r3.allowPublish, false, 'Regression 3 FAILED: mutated title post-approval must invalidate hash & force allowPublish=false');
assert.equal(r3.status, 'BLOCKED_APPROVED_CONTENT_HASH_MISMATCH');

// 6. Contradictory allowPublish: true on unapproved editorialStatus
const reg4 = structuredClone(issueData.items.find((x) => x.code === 'PB02'));
reg4.editorialGate.allowPublish = true;
const r4 = evaluateItemPublishGate(reg4, { expectedPilot: true });
assert.equal(r4.allowPublish, false, 'Contradictory allowPublish:true must fail');
assert.ok(r4.errors.some((e) => e.includes('CONTRADICTORY_ALLOW_PUBLISH_TRUE')));

console.log(
  'PUBLISH GATE REGRESSION TESTS PASSED: 6/6 scenarios verified ' +
    '(preview OK, release BLOCKED, Reg1 delete titleEn, Reg2 null actionEn, Reg3 post-approval mutation, contradictory flag trap).'
);
