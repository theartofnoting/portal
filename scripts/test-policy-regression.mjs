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
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  PHONG_TOA_DEMAND_ONLY_RE,
  checkCrossFieldRepetition,
  checkEditorialHygieneV3,
  checkPhongToaStrict,
  findVietnameseAmpersands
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

import './test-story-integration.mjs';
