#!/usr/bin/env node
/**
 * Regression test suite for `scripts/publish-gate.mjs`:
 *   1. Real dataset preview gate PASS (6 approved + 127 legacyRetained + 0 blocked)
 *   2. Real dataset `--release` gate PASS (6 approved + 127 legacyRetained + 0 unapprovedDraft)
 *   3. Demote approved pilot item (`PB02`) to `pilot_approved_g1_1_pending_publish` -> BLOCKS `--release`
 *   4. ChatGPT Regression 1: Delete `webEn.title` (`titleEn`) on `PB02` -> allowPublish: false & BLOCKS `--release`
 *   5. ChatGPT Regression 2: Set `webEn.action` (`actionEn`) = null on `PB02` -> allowPublish: false & BLOCKS `--release`
 *   6. ChatGPT Regression 3: Mutate `webVi.title` (`title`) post-approval while `sourceHash` unchanged -> BLOCKED & BLOCKS `--release`
 *   7. Mutate legacy-retained item (`AT01.verified`) -> `legacyRetainedHash` mismatch & BLOCKS `--release`
 *   8. Contradictory `allowPublish: true` on `pending_editorial_migration` item (`AT01`) -> CONTRADICTORY_ALLOW_PUBLISH_TRUE & BLOCKS `--release`
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  auditAgainstBaseline,
  evaluateDatasetPublishGate,
  evaluateItemPublishGate
} from './publish-gate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const issueData = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'issue-groups.json'), 'utf8'));

// 1. Live dataset preview mode MUST pass (6 approved pilot + 127 legacy retained)
const previewRes = evaluateDatasetPublishGate(issueData, { release: false });
assert.equal(previewRes.ok, true, `Preview gate failed: ${previewRes.failures.join('; ')}`);
assert.equal(previewRes.totalItems, 133);
assert.equal(previewRes.approvedCount, 6);
assert.equal(previewRes.legacyRetainedCount, 127);
assert.equal(previewRes.unapprovedDraftCount, 0);
assert.equal(previewRes.sendApprovedCount, 0);

// 2. Live dataset `--release` mode MUST PASS under scoped invariant (6 approved + 127 legacy retained)
const releaseRes = evaluateDatasetPublishGate(issueData, { release: true });
assert.equal(releaseRes.ok, true, `Scoped release gate failed: ${releaseRes.failures.join('; ')}`);
assert.equal(releaseRes.approvedCount, 6);
assert.equal(releaseRes.legacyRetainedCount, 127);
assert.equal(releaseRes.unapprovedDraftCount, 0);
assert.equal(releaseRes.sendApprovedCount, 0);

// 3. Demote PB02 back to pending review -> `--release` MUST BLOCK
const demotedDs = structuredClone(issueData);
const pb02Demoted = demotedDs.items.find((x) => x.code === 'PB02');
pb02Demoted.editorialGate.editorialStatus = 'pilot_approved_g1_1_pending_publish';
pb02Demoted.editorialGate.publishApproved = false;
pb02Demoted.editorialGate.allowPublish = false;
const rDemoteItem = evaluateItemPublishGate(pb02Demoted, { expectedPilot: true });
assert.equal(rDemoteItem.allowPublish, false);
const rDemoteRelease = evaluateDatasetPublishGate(demotedDs, { release: true });
assert.equal(rDemoteRelease.ok, false, 'Demoted PB02 MUST block --release');

// 4. ChatGPT Regression 1: Delete webEn.title (`titleEn`) on approved PB02
const dsReg1 = structuredClone(issueData);
const pb02Reg1 = dsReg1.items.find((x) => x.code === 'PB02');
delete pb02Reg1.titleEn;
const rReg1Item = evaluateItemPublishGate(pb02Reg1, { expectedPilot: true });
assert.equal(rReg1Item.allowPublish, false, 'Reg1: deleted titleEn must force allowPublish=false');
assert.ok(rReg1Item.errors.some((e) => e.includes('webEn.title')));
const rReg1Rel = evaluateDatasetPublishGate(dsReg1, { release: true });
assert.equal(rReg1Rel.ok, false, 'Reg1 MUST block --release');

// 5. ChatGPT Regression 2: Set webEn.action (`actionEn`) = null on approved PB02
const dsReg2 = structuredClone(issueData);
const pb02Reg2 = dsReg2.items.find((x) => x.code === 'PB02');
pb02Reg2.actionEn = null;
const rReg2Item = evaluateItemPublishGate(pb02Reg2, { expectedPilot: true });
assert.equal(rReg2Item.allowPublish, false, 'Reg2: actionEn=null must force allowPublish=false');
assert.ok(rReg2Item.errors.some((e) => e.includes('webEn.action')));
const rReg2Rel = evaluateDatasetPublishGate(dsReg2, { release: true });
assert.equal(rReg2Rel.ok, false, 'Reg2 MUST block --release');

// 6. ChatGPT Regression 3: Mutate webVi.title (`title`) post-approval with unchanged CSV/sourceHash
const dsReg3 = structuredClone(issueData);
const pb02Reg3 = dsReg3.items.find((x) => x.code === 'PB02');
pb02Reg3.title = 'Tiêu đề đã sửa lén sau khi chủ sở hữu phê duyệt';
const rReg3Item = evaluateItemPublishGate(pb02Reg3, { expectedPilot: true });
assert.equal(rReg3Item.allowPublish, false, 'Reg3: post-approval mutation must invalidate hash & force allowPublish=false');
assert.equal(rReg3Item.status, 'BLOCKED_APPROVED_CONTENT_HASH_MISMATCH');
const rReg3Rel = evaluateDatasetPublishGate(dsReg3, { release: true });
assert.equal(rReg3Rel.ok, false, 'Reg3 MUST block --release');

// 7. Mutate legacy-retained item (`AT01.verified`) -> legacyRetainedHash mismatch & BLOCKS `--release`
const dsReg7 = structuredClone(issueData);
const at01Reg7 = dsReg7.items.find((x) => x.code === 'AT01');
assert.ok(at01Reg7, 'AT01 must exist');
at01Reg7.verified = `${at01Reg7.verified} (Sửa lén)`;
const rReg7Item = evaluateItemPublishGate(at01Reg7, { expectedPilot: false });
assert.equal(rReg7Item.allowPublish, false);
assert.equal(rReg7Item.legacyRetained, false);
assert.ok(rReg7Item.errors.some((e) => e.includes('legacyRetainedHash mismatch')));
const rReg7Rel = evaluateDatasetPublishGate(dsReg7, { release: true });
assert.equal(rReg7Rel.ok, false, 'Mutated legacy item MUST block --release');

// 8. Contradictory allowPublish: true on pending_editorial_migration item (`AT01`)
const dsReg8 = structuredClone(issueData);
const at01Reg8 = dsReg8.items.find((x) => x.code === 'AT01');
at01Reg8.editorialGate.allowPublish = true;
const rReg8Item = evaluateItemPublishGate(at01Reg8, { expectedPilot: false });
assert.equal(rReg8Item.allowPublish, false);
assert.ok(rReg8Item.errors.some((e) => e.includes('CONTRADICTORY_ALLOW_PUBLISH_TRUE')));
const rReg8Rel = evaluateDatasetPublishGate(dsReg8, { release: true });
assert.equal(rReg8Rel.ok, false, 'Contradictory allowPublish=true on legacy item MUST block --release');

// 9. Real baseline audit against e8b7165 (when git history is available)
let rawBase = '';
try {
  rawBase = execFileSync('git', ['-C', ROOT, 'show', 'e8b7165:public/data/issue-groups.json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore']
  });
} catch {
  rawBase = '';
}
let baselineTested = false;
if (rawBase) {
  const baseAudit = auditAgainstBaseline(issueData, JSON.parse(rawBase));
  assert.equal(baseAudit.nonPilotTotal, 127);
  assert.equal(baseAudit.substantivePreservedCount, 123);
  assert.equal(baseAudit.substantiveChangedCount, 4);
  assert.deepEqual(
    baseAudit.substantiveChanged.map((x) => x.code).sort(),
    ['NH04A', 'NH04B', 'NH04C', 'NH05']
  );
  baselineTested = true;
}

console.log(
  `PUBLISH GATE REGRESSION TESTS PASSED: ${baselineTested ? '9/9' : '8/8'} scenarios verified ` +
    '(preview 6+127 OK, --release 6+127 OK, demote PB02 BLOCKS, Reg1 delete titleEn BLOCKS, ' +
    'Reg2 null actionEn BLOCKS, Reg3 post-approval mutation BLOCKS, legacyRetainedHash tamper BLOCKS, contradictory flag BLOCKS' +
    (baselineTested ? ', e8b7165 baseline diff verified' : '') +
    ').'
);
