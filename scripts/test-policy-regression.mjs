#!/usr/bin/env node
/**
 * Policy & Editorial Hygiene Regression Test Suite (RT-01 .. RT-14)
 * Enforces G0.3 / D-023:
 *   - RT-01 .. RT-04: Self-reminder & freeze demand bypass vectors (incl. adverb insertion)
 *   - RT-05 .. RT-09: v3.0.0 public-safe terminology & self-reminder terms
 *   - RT-10 .. RT-11: Valid positive controls (NH01 bank confirmation, v3.0.0 standard VI/EN)
 *   - RT-12: Fail-closed publish gate invariant preserving unapproved/locked codes & send=0
 *   - RT-13: Same sentence containing BOTH valid bank state ('tình trạng phong tỏa/cầm cố') AND invalid demand/self-reminder -> MUST FAIL
 *   - RT-14: 4 editorial quality checks (long sentence >=55w warn / >=80w hard fail, >=12w repetition, boilerplate action, internal jargon) + clean control
 */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  PHONG_TOA_DEMAND_ONLY_RE,
  VERSION_LOCK_FILES,
  VERSION_LOCK_META,
  checkCrossFieldRepetition,
  checkEditorialHygieneV3,
  checkPhongToaStrict,
  compareSemver,
  findVietnameseAmpersands,
  verifyVersionBumpAgainstBase,
  verifyVersionLock
} from './policy-rules.mjs';
import { computePublicContentHash, evaluateDatasetPublishGate } from './publish-gate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('RT-01: catches (không dùng từ phong tỏa) from accountability.json / CQ03', () => {
  const sample = '...tuân thủ Quy chế tài chính năm 2024 trong thời gian chuyển tiếp (không dùng từ phong tỏa) và công khai hồ sơ...';
  const pt = checkPhongToaStrict(sample);
  const v3 = checkEditorialHygieneV3(sample);
  assert.equal(pt.ok, false);
  assert.equal(v3.ok, false);
  assert.ok(pt.reasons.some((r) => r.includes('Self-reminder')));
});

test('RT-02: catches quoted (không dùng từ "phong tỏa") from R3.actionNowVi', () => {
  const sample = '...đôn đốc tuân thủ Quy chế tài chính năm 2024 trong thời gian chuyển tiếp (không dùng từ "phong tỏa") và tham gia đối chiếu...';
  const pt = checkPhongToaStrict(sample);
  const v3 = checkEditorialHygieneV3(sample);
  assert.equal(pt.ok, false);
  assert.equal(v3.ok, false);
});

test('RT-03: catches self-reminder + freeze phrase from Don_01_body.md L154', () => {
  const sample = '...(không ngừng việc sửa chữa khẩn cấp, không dùng từ phong tỏa tài khoản, phân tách chi thường xuyên)...';
  const pt = checkPhongToaStrict(sample);
  assert.equal(pt.ok, false);
  assert.ok(pt.reasons.length >= 2, `Expected both self-reminder and freeze hits, got ${pt.reasons}`);
});

test('RT-04: catches direct freeze demand and adverb-inserted variant ("phong tỏa ngay tài khoản")', () => {
  const s1 = 'Đề nghị UBND phường phong tỏa tài khoản Ban quản trị ngay lập tức.';
  const s2 = 'Đề nghị UBND phường phong tỏa ngay tài khoản Ban quản trị.';
  assert.equal(checkPhongToaStrict(s1).ok, false);
  assert.equal(checkPhongToaStrict(s2).ok, false);
  assert.equal(PHONG_TOA_DEMAND_ONLY_RE.test(s1), true);
  assert.equal(PHONG_TOA_DEMAND_ONLY_RE.test(s2), true);
});

test('RT-05: rejects misleading extinguisher phrase "871 bình" and "871 fire extinguishers"', () => {
  const vi = 'Hiện trạng 871 bình chữa cháy so với báo giá 702 triệu đồng.';
  const en = 'Physical condition of 871 fire extinguishers vs VND 702M quote.';
  assert.equal(checkEditorialHygieneV3(vi, { lang: 'vi' }).ok, false);
  assert.equal(checkEditorialHygieneV3(en, { lang: 'en' }).ok, false);
});

test('RT-06: rejects machine-translated "parallel independent"', () => {
  const en = 'Two parallel independent legal grounds requesting an extraordinary Condominium Meeting.';
  const res = checkEditorialHygieneV3(en, { lang: 'en' });
  assert.equal(res.ok, false);
});

test('RT-07: rejects internal rubric wording "bối cảnh bổ trợ"', () => {
  const vi = 'Chi tiết sự kiện hội nghị chỉ là bối cảnh bổ trợ.';
  const res = checkEditorialHygieneV3(vi, { lang: 'vi' });
  assert.equal(res.ok, false);
});

test('RT-08: rejects speculative phrasing ("chuỗi số khác nhau", "distinct numeric strings", "giả thuyết đối chiếu", "working hypothesis")', () => {
  const vi = 'Sao kê tương ứng 13 chuỗi số khác nhau; đây mới là giả thuyết đối chiếu đang chờ chứng từ.';
  const en = 'Ledger reflects 13 distinct numeric strings as a working hypothesis pending invoices.';
  assert.equal(checkEditorialHygieneV3(vi, { lang: 'vi' }).ok, false);
  assert.equal(checkEditorialHygieneV3(en, { lang: 'en' }).ok, false);
});

test('RT-09: rejects internal filtering & defensive meta self-reminders ("tập lọc", "tuyệt đối không cộng trùng", "không mặc định", "không tạo nghĩa vụ hồi tố")', () => {
  const samples = [
    'Các tập lọc được liệt kê và tuyệt đối không cộng trùng.',
    'Không mặc định toàn bộ 871 phương tiện đều hỏng.',
    'Quy định áp dụng kể từ hiệu lực mới, không tạo nghĩa vụ hồi tố.'
  ];
  for (const s of samples) {
    assert.equal(checkEditorialHygieneV3(s, { lang: 'vi' }).ok, false, `Should fail: ${s}`);
  }
});

test('RT-10: allows NH01 valid bank confirmation context ("tình trạng phong tỏa/cầm cố")', () => {
  const nh01 = 'Đề nghị ngân hàng xác nhận từng sổ, chủ tài khoản, gốc, lãi, tình trạng phong tỏa/cầm cố và ngày đối chiếu số dư.';
  assert.equal(checkPhongToaStrict(nh01).ok, true);
  assert.equal(PHONG_TOA_DEMAND_ONLY_RE.test(nh01), false);
  assert.equal(checkEditorialHygieneV3(nh01, { lang: 'vi' }).ok, true);
});

test('RT-11: allows clean v3.0.0 standard VI/EN copy & catches Vietnamese ampersands', () => {
  const cleanVi = 'Danh mục gồm 871 phương tiện chữa cháy (855 bình cầm tay, 09 bình xe đẩy và 07 quả cầu chữa cháy tự động).';
  const cleanEn = 'Two concurrent legal grounds support convening the Condominium Meeting.';
  assert.equal(checkEditorialHygieneV3(cleanVi, { lang: 'vi' }).ok, true);
  assert.equal(checkEditorialHygieneV3(cleanEn, { lang: 'en' }).ok, true);
  const badAmpVi = 'Thuế TP.HCM & Thuế cơ sở 2 thực hiện kiểm tra.';
  assert.equal(findVietnameseAmpersands(badAmpVi).length, 1);
  assert.equal(checkEditorialHygieneV3(badAmpVi, { lang: 'vi' }).ok, false);
});

test('RT-12: publish-gate preserves unapproved legacy items fail-closed & sendApproved === 0', () => {
  const issueData = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/issue-groups.json'), 'utf8'));
  const cloned = structuredClone(issueData);
  const nonPilot = cloned.items.filter((it) => !['BT08', 'PB02', 'NH04', 'TH01', 'TH03', 'TH05'].includes(it.code));
  assert.equal(nonPilot.length, 127);
  for (const it of nonPilot) {
    assert.equal(it.editorialGate.allowPublish, false);
    assert.equal(it.editorialGate.sendApproved, false);
  }
  // Tamper AT02 to claim allowPublish: true -> MUST fail
  const tampered = structuredClone(issueData);
  const at02 = tampered.items.find((x) => x.code === 'AT02');
  at02.editorialGate.allowPublish = true;
  const repTamper = evaluateDatasetPublishGate(tampered, { release: true });
  assert.equal(repTamper.ok, false);

  // Tamper PB02 content hash -> MUST fail
  const tamperedHash = structuredClone(issueData);
  const pb02 = tamperedHash.items.find((x) => x.code === 'PB02');
  pb02.editorialGate.approvedContentHash = computePublicContentHash({
    ...pb02.publicCopy,
    webVi: { title: 'Tampered', amount: pb02.amount, verified: pb02.verified, verification: pb02.verification, action: pb02.action, legalBasis: pb02.legalBasis },
    webEn: { title: pb02.titleEn, amount: pb02.amountEn, verified: pb02.verifiedEn, verification: pb02.verificationEn, action: pb02.actionEn, legalBasis: pb02.legalBasisEn }
  });
  pb02.editorialGate.approvedContentHash = '0'.repeat(64);
  const repHash = evaluateDatasetPublishGate(tamperedHash, { release: true });
  assert.equal(repHash.ok, false);
});

test('RT-13: mixed same sentence containing BOTH valid bank state AND invalid freeze demand or self-reminder -> MUST FAIL', () => {
  const mixedDemand =
    'Đề nghị ngân hàng xác nhận tình trạng phong tỏa/cầm cố từng sổ tiết kiệm và đồng thời yêu cầu phong tỏa ngay tài khoản Ban quản trị.';
  const mixedSelfReminder =
    'Đề nghị ngân hàng xác nhận tình trạng phong tỏa/cầm cố từng sổ tiết kiệm (không dùng từ phong tỏa) và công khai hồ sơ.';

  const resA = checkPhongToaStrict(mixedDemand);
  const resB = checkPhongToaStrict(mixedSelfReminder);
  assert.equal(resA.ok, false, 'Mixed valid bank state + freeze demand in same sentence MUST fail');
  assert.equal(resB.ok, false, 'Mixed valid bank state + self-reminder in same sentence MUST fail');
  assert.equal(checkEditorialHygieneV3(mixedDemand, { lang: 'vi' }).ok, false);
  assert.equal(checkEditorialHygieneV3(mixedSelfReminder, { lang: 'vi' }).ok, false);
});

test('RT-14: enforces all 4 editorial hygiene checks (long sentence 55/80w, repeated >=12w sentence, boilerplate action, internal jargon) + clean control', () => {
  const sent59 = `${Array.from({ length: 14 }, (_, i) => `chứng từ số ${i + 1}`).join(' ')} kèm hồ sơ.`; // 59 words
  const sent87 = `${Array.from({ length: 21 }, (_, i) => `biên bản số ${i + 1}`).join(' ')} kèm hóa đơn.`; // 87 words
  const dup =
    'Hồ sơ cư dân hiện thiếu toàn bộ hóa đơn giá trị gia tăng và biên bản nghiệm thu bản gốc. ' +
    'Hồ sơ cư dân hiện thiếu toàn bộ hóa đơn giá trị gia tăng và biên bản nghiệm thu bản gốc.';
  const boilerplate = 'Yêu cầu đơn vị có thẩm quyền kiểm tra khi cần.';
  const jargon = 'Phân tích theo 04 trụ cột chứng minh và định tuyến xử lý: cần lọc qua kênh đơn.';
  const clean = 'Cư dân đề nghị Ủy ban nhân dân Phường An Khánh kiểm tra danh mục tài sản bàn giao tại văn bản ngày 22/11/2026.';

  const rWarn = checkEditorialHygieneV3(sent59);
  const rHard = checkEditorialHygieneV3(sent87);
  const rDup = checkEditorialHygieneV3(dup);
  const rBp = checkEditorialHygieneV3(boilerplate);
  const rJargon = checkEditorialHygieneV3(jargon);
  const rClean = checkEditorialHygieneV3(clean);
  const rCross = checkCrossFieldRepetition({
    verified: 'Hồ sơ cư dân hiện thiếu toàn bộ hóa đơn giá trị gia tăng và biên bản nghiệm thu bản gốc.',
    verification: 'Hồ sơ cư dân hiện thiếu toàn bộ hóa đơn giá trị gia tăng và biên bản nghiệm thu bản gốc.',
    action: 'Đề nghị Ủy ban nhân dân Phường An Khánh kiểm tra và công khai chứng từ.'
  });

  assert.ok(rWarn.warnings.some((w) => w.includes('[L1_LONG_WARN]')), `Expected 59w warn: ${rWarn.warnings}`);
  assert.equal(rHard.ok, false);
  assert.ok(rHard.errors.some((e) => e.includes('[L1_LONG_HARD]')));
  assert.equal(rDup.ok, false);
  assert.ok(rDup.errors.some((e) => e.includes('[L4_REPEAT]')));
  assert.equal(rBp.ok, false);
  assert.ok(rBp.errors.some((e) => e.includes('[SB01_BOILERPLATE]')));
  assert.equal(rJargon.ok, false);
  assert.ok(rJargon.errors.some((e) => e.includes('[L2_FORBIDDEN]')));
  assert.ok(rCross.length === 1 && rCross[0].includes('[L4_CROSS_REPEAT]'));
  assert.equal(rClean.ok, true);
  assert.equal(rClean.warnings.length, 0);
});

function createSyntheticLockFixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-vl-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const files = {};
  for (const rel of VERSION_LOCK_FILES) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    const body = `<!-- version: v1.0.0 | updated: 2026-12-23 | domain: web-portal-public | master: github:theartofnoting/portal -->\n# ${rel}\n`;
    fs.writeFileSync(abs, body, 'utf8');
    const sha256 = crypto.createHash('sha256').update(body, 'utf8').digest('hex');
    files[rel] = { version: 'v1.0.0', updated: '2026-12-23', sha256 };
  }
  const lockObj = { ...VERSION_LOCK_META, updated: '2026-12-23', files };
  return { dir, lockObj };
}

test('VL-01: real repository version-lock.json locks all 5 canonical files cleanly', () => {
  const lockObj = JSON.parse(fs.readFileSync(path.join(ROOT, 'version-lock.json'), 'utf8'));
  assert.deepEqual(
    Object.keys(lockObj.files).sort(),
    ['AGENTS.md', 'DECISIONS.md', 'GEMINI.md', 'docs/ARCHITECTURE_PLAYBOOK.md', 'skills/web_portal.md']
  );
  const res = verifyVersionLock({ rootDir: ROOT, lockObj });
  assert.equal(res.ok, true, `Expected valid 5-file lock, got: ${res.errors.join('; ')}`);
  assert.equal(Object.keys(res.checksums).length, 5);
});

test('VL-02: rejects tampered file hash and malformed sha256 digest', (t) => {
  const { dir, lockObj } = createSyntheticLockFixture(t);
  fs.appendFileSync(path.join(dir, 'AGENTS.md'), 'tampered line\n', 'utf8');
  const rMismatch = verifyVersionLock({ rootDir: dir, lockObj });
  assert.equal(rMismatch.ok, false);
  assert.ok(rMismatch.fileErrors.some((e) => e.includes('AGENTS.md') && e.includes('sha256 mismatch')));

  const badFmt = structuredClone(lockObj);
  badFmt.files['DECISIONS.md'].sha256 = 'not-a-sha256';
  const rFmt = verifyVersionLock({ rootDir: dir, lockObj: badFmt });
  assert.equal(rFmt.ok, false);
  assert.ok(rFmt.fileErrors.some((e) => e.includes('DECISIONS.md') && e.includes('invalid lock sha256')));
});

test('VL-03: rejects header version mismatch and invalid calendar dates', (t) => {
  const { dir, lockObj } = createSyntheticLockFixture(t);
  const driftLock = structuredClone(lockObj);
  driftLock.files['GEMINI.md'].version = 'v9.9.9';
  const rVer = verifyVersionLock({ rootDir: dir, lockObj: driftLock });
  assert.equal(rVer.ok, false);
  assert.ok(rVer.fileErrors.some((e) => e.includes('GEMINI.md') && e.includes('!=')));

  const badDateContent = '<!-- version: v1.0.0 | updated: 2026-02-31 | domain: web-portal-public | master: github:theartofnoting/portal -->\n# bad\n';
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), badDateContent, 'utf8');
  const badDateLock = structuredClone(lockObj);
  badDateLock.files['AGENTS.md'] = {
    version: 'v1.0.0',
    updated: '2026-02-31',
    sha256: crypto.createHash('sha256').update(badDateContent, 'utf8').digest('hex')
  };
  const rDate = verifyVersionLock({ rootDir: dir, lockObj: badDateLock });
  assert.equal(rDate.ok, false);
  assert.ok(rDate.fileErrors.some((e) => e.includes('AGENTS.md') && e.includes('invalid')));
});

test('VL-04: rejects missing governed file on disk and incomplete 2-file lock', (t) => {
  const { dir, lockObj } = createSyntheticLockFixture(t);
  fs.rmSync(path.join(dir, 'docs/ARCHITECTURE_PLAYBOOK.md'));
  const rMissingDisk = verifyVersionLock({ rootDir: dir, lockObj });
  assert.equal(rMissingDisk.ok, false);
  assert.ok(rMissingDisk.fileErrors.some((e) => e.includes('ARCHITECTURE_PLAYBOOK.md') && e.includes('missing on disk')));

  const twoFileLock = structuredClone(lockObj);
  delete twoFileLock.files['AGENTS.md'];
  delete twoFileLock.files['DECISIONS.md'];
  delete twoFileLock.files['docs/ARCHITECTURE_PLAYBOOK.md'];
  const rMissingEntries = verifyVersionLock({ rootDir: dir, lockObj: twoFileLock });
  assert.equal(rMissingEntries.ok, false);
  assert.equal(rMissingEntries.exactSetMatch, false);
  assert.ok(rMissingEntries.setErrors.some((e) => e.includes('missing entries')));
});

test('VL-05: rejects path traversal, absolute paths, backslashes, extra locked entries, and unlocked skills', (t) => {
  const { dir, lockObj } = createSyntheticLockFixture(t);
  const badPaths = structuredClone(lockObj);
  badPaths.files['../outside.md'] = badPaths.files['GEMINI.md'];
  badPaths.files['/etc/passwd'] = badPaths.files['GEMINI.md'];
  badPaths.files['skills\\extra.md'] = badPaths.files['GEMINI.md'];
  const rBad = verifyVersionLock({
    rootDir: dir,
    lockObj: badPaths,
    discoveredExtraFiles: ['skills/rogue.md']
  });
  assert.equal(rBad.ok, false);
  assert.ok(rBad.setErrors.some((e) => e.includes('../outside.md')));
  assert.ok(rBad.setErrors.some((e) => e.includes('/etc/passwd')));
  assert.ok(rBad.setErrors.some((e) => e.includes('skills\\extra.md')));
  assert.ok(rBad.setErrors.some((e) => e.includes('skills/rogue.md')));
});

test('VL-06: rejects wrong rule-source metadata and symlinked governed file', (t) => {
  const { dir, lockObj } = createSyntheticLockFixture(t);
  const wrongMeta = structuredClone(lockObj);
  wrongMeta.schemaVersion = '2.0';
  wrongMeta.domain = 'private-domain';
  wrongMeta.master = 'github:other/repo';
  wrongMeta.updated = '2026-02-30';
  const rMeta = verifyVersionLock({ rootDir: dir, lockObj: wrongMeta });
  assert.equal(rMeta.ok, false);
  assert.equal(rMeta.metaOk, false);
  assert.ok(rMeta.metaErrors.length >= 4);

  const realTarget = path.join(dir, 'skills/web_portal.md');
  const backupTarget = path.join(dir, 'real_web_portal.md');
  fs.renameSync(realTarget, backupTarget);
  fs.symlinkSync(backupTarget, realTarget);
  const rSym = verifyVersionLock({ rootDir: dir, lockObj });
  assert.equal(rSym.ok, false);
  assert.ok(rSym.fileErrors.some((e) => e.includes('skills/web_portal.md') && e.includes('symlink')));
});

test('VL-07: requires strict semver version bump vs base commit when governed file content changes', () => {
  assert.equal(compareSemver('v1.10.0', 'v1.2.0'), 1);
  assert.equal(compareSemver('v1.3.0', 'v1.3.0'), 0);
  assert.equal(compareSemver('v1.3.0', 'v1.4.0'), -1);
  assert.equal(compareSemver('1.3.0', 'v1.3.0'), null);

  const hashA = 'a'.repeat(64);
  const hashB = 'b'.repeat(64);
  const baseLockObj = {
    ...VERSION_LOCK_META,
    updated: '2026-12-17',
    files: {
      'GEMINI.md': { version: 'v1.3.0', updated: '2026-12-17', sha256: hashA },
      'skills/web_portal.md': { version: 'v1.2.0', updated: '2026-12-16', sha256: hashA }
    }
  };

  // Positive: bumped versions + unchanged file + newly added canonical file (no base entry)
  const goodHead = {
    ...VERSION_LOCK_META,
    updated: '2026-12-23',
    files: {
      'GEMINI.md': { version: 'v1.4.0', updated: '2026-12-23', sha256: hashB },
      'skills/web_portal.md': { version: 'v1.2.0', updated: '2026-12-16', sha256: hashA },
      'AGENTS.md': { version: 'v1.0.0', updated: '2026-12-23', sha256: hashB },
      'DECISIONS.md': { version: 'v1.0.0', updated: '2026-12-23', sha256: hashB },
      'docs/ARCHITECTURE_PLAYBOOK.md': { version: 'v1.0.0', updated: '2026-12-23', sha256: hashB }
    }
  };
  assert.equal(
    verifyVersionBumpAgainstBase({
      baseLockObj,
      headLockObj: goodHead,
      changedFiles: ['GEMINI.md', 'AGENTS.md', 'DECISIONS.md', 'docs/ARCHITECTURE_PLAYBOOK.md', 'version-lock.json']
    }).ok,
    true
  );

  // Negative: content hash changed, version kept identical
  const sameVerHead = structuredClone(goodHead);
  sameVerHead.files['GEMINI.md'].version = 'v1.3.0';
  const rSame = verifyVersionBumpAgainstBase({
    baseLockObj,
    headLockObj: sameVerHead,
    changedFiles: ['GEMINI.md', 'version-lock.json']
  });
  assert.equal(rSame.ok, false);
  assert.ok(rSame.errors.some((e) => e.includes('GEMINI.md') && e.includes('without bumping version')));

  // Negative: content hash changed, version downgraded
  const downVerHead = structuredClone(goodHead);
  downVerHead.files['skills/web_portal.md'] = { version: 'v1.1.9', updated: '2026-12-23', sha256: hashB };
  const rDown = verifyVersionBumpAgainstBase({
    baseLockObj,
    headLockObj: downVerHead,
    changedFiles: ['skills/web_portal.md', 'version-lock.json']
  });
  assert.equal(rDown.ok, false);
  assert.ok(rDown.errors.some((e) => e.includes('skills/web_portal.md') && e.includes('v1.2.0 -> v1.1.9')));
});

test('VL-08: check-scope-gate.mjs --pr fails closed when base version-lock.json is missing, invalid JSON, or invalid structure', (t) => {
  const scopeGateScript = path.join(ROOT, 'scripts/check-scope-gate.mjs');

  function makeRepoWithBase(baseLockRaw) {
    const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-vl08-'));
    t.after(() => fs.rmSync(repo, { recursive: true, force: true }));
    const git = (args) =>
      execFileSync('git', args, {
        cwd: repo,
        encoding: 'utf8',
        env: {
          ...process.env,
          GIT_AUTHOR_NAME: 'Test',
          GIT_AUTHOR_EMAIL: 'test@example.com',
          GIT_COMMITTER_NAME: 'Test',
          GIT_COMMITTER_EMAIL: 'test@example.com'
        }
      });

    git(['init', '-b', 'main']);
    const initialGemini =
      '<!-- version: v1.0.0 | updated: 2026-12-20 | domain: web-portal-public | master: github:theartofnoting/portal -->\n# GEMINI\n';
    fs.writeFileSync(path.join(repo, 'GEMINI.md'), initialGemini, 'utf8');
    if (baseLockRaw !== null) {
      fs.writeFileSync(path.join(repo, 'version-lock.json'), baseLockRaw, 'utf8');
    }
    git(['add', '.']);
    git(['commit', '-m', 'base commit']);

    git(['checkout', '-b', 'feature/test']);
    const updatedGemini =
      '<!-- version: v1.1.0 | updated: 2026-12-23 | domain: web-portal-public | master: github:theartofnoting/portal -->\n# GEMINI updated\n';
    fs.writeFileSync(path.join(repo, 'GEMINI.md'), updatedGemini, 'utf8');
    const headLock = {
      ...VERSION_LOCK_META,
      updated: '2026-12-23',
      files: {
        'GEMINI.md': {
          version: 'v1.1.0',
          updated: '2026-12-23',
          sha256: crypto.createHash('sha256').update(updatedGemini, 'utf8').digest('hex')
        }
      }
    };
    fs.writeFileSync(path.join(repo, 'version-lock.json'), JSON.stringify(headLock, null, 2) + '\n', 'utf8');
    git(['add', '.']);
    git(['commit', '-m', 'update governed file']);

    return spawnSync(process.execPath, [scopeGateScript, '--pr'], {
      cwd: repo,
      encoding: 'utf8',
      env: { ...process.env, GITHUB_BASE_REF: 'main' }
    });
  }

  // Case 1: missing base version-lock.json -> FAIL (fail-closed)
  const resMissing = makeRepoWithBase(null);
  assert.notEqual(resMissing.status, 0, 'Expected fail-closed when base version-lock.json is missing');
  assert.match(resMissing.stderr, /Cannot read base.*version-lock\.json.*fail-closed/i);

  // Case 2: invalid JSON in base version-lock.json -> FAIL (fail-closed)
  const resBadJson = makeRepoWithBase('{not valid json');
  assert.notEqual(resBadJson.status, 0, 'Expected fail-closed when base version-lock.json is invalid JSON');
  assert.match(resBadJson.stderr, /Invalid JSON in base.*version-lock\.json.*fail-closed/i);

  // Case 3: invalid structure (missing files object) in base version-lock.json -> FAIL (fail-closed)
  const resBadStruct = makeRepoWithBase(JSON.stringify({ schemaVersion: '1.0', domain: 'web-portal-public' }));
  assert.notEqual(resBadStruct.status, 0, 'Expected fail-closed when base version-lock.json lacks files object');
  assert.match(resBadStruct.stderr, /Invalid structure in base.*version-lock\.json.*fail-closed/i);
});

test('VL-09: check-scope-gate.mjs --pr checks full multi-commit range and fails closed when base ref is missing', (t) => {
  const scopeGateScript = path.join(ROOT, 'scripts/check-scope-gate.mjs');
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-vl09-'));
  t.after(() => fs.rmSync(repo, { recursive: true, force: true }));
  const git = (args) =>
    execFileSync('git', args, {
      cwd: repo,
      encoding: 'utf8',
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'Test',
        GIT_AUTHOR_EMAIL: 'test@example.com',
        GIT_COMMITTER_NAME: 'Test',
        GIT_COMMITTER_EMAIL: 'test@example.com'
      }
    });

  git(['init', '-b', 'main']);
  const initialGemini =
    '<!-- version: v1.0.0 | updated: 2026-12-20 | domain: web-portal-public | master: github:theartofnoting/portal -->\n# GEMINI\n';
  fs.writeFileSync(path.join(repo, 'GEMINI.md'), initialGemini, 'utf8');
  const baseLock = {
    ...VERSION_LOCK_META,
    updated: '2026-12-20',
    files: {
      'GEMINI.md': {
        version: 'v1.0.0',
        updated: '2026-12-20',
        sha256: crypto.createHash('sha256').update(initialGemini, 'utf8').digest('hex')
      }
    }
  };
  fs.writeFileSync(path.join(repo, 'version-lock.json'), JSON.stringify(baseLock, null, 2) + '\n', 'utf8');
  git(['add', '.']);
  git(['commit', '-m', 'base commit']);

  // Multi-commit PR: commit 1 modifies GEMINI.md without updating version-lock.json;
  // commit 2 only modifies README.md (so HEAD~1...HEAD would miss GEMINI.md).
  git(['checkout', '-b', 'feature/multi']);
  fs.appendFileSync(path.join(repo, 'GEMINI.md'), '\nUnbumped edit in commit 1\n', 'utf8');
  git(['add', 'GEMINI.md']);
  git(['commit', '-m', 'commit 1: edit governed file without lock']);

  fs.writeFileSync(path.join(repo, 'README.md'), '# README\n', 'utf8');
  git(['add', 'README.md']);
  git(['commit', '-m', 'commit 2: unrelated readme edit']);

  // Case 1: valid base ref 'main' -> catches GEMINI.md from commit 1 across full range
  const resMulti = spawnSync(process.execPath, [scopeGateScript, '--pr'], {
    cwd: repo,
    encoding: 'utf8',
    env: { ...process.env, GITHUB_BASE_REF: 'main' }
  });
  assert.notEqual(resMulti.status, 0, 'Expected multi-commit PR to fail when earlier commit changed GEMINI.md without lock');
  assert.match(resMulti.stderr, /GEMINI\.md/);

  // Case 2: missing base ref -> MUST fail immediately instead of falling back to HEAD~1
  const resMissingRef = spawnSync(process.execPath, [scopeGateScript, '--pr'], {
    cwd: repo,
    encoding: 'utf8',
    env: { ...process.env, GITHUB_BASE_REF: 'nonexistent-base-ref' }
  });
  assert.notEqual(resMissingRef.status, 0, 'Expected fail-closed when base ref cannot be resolved');
  assert.match(resMissingRef.stderr, /Cannot resolve base ref.*HEAD~1 fallback disabled/i);
});

import './test-story-integration.mjs';
