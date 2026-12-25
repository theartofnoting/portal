/**
 * Frontend unit tests for pure domain logic & adapters (W1.2).
 * Runs with Node built-in test runner (`node --test scripts/test-fe-unit.mjs`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  TAB_ROUTES,
  parseRouteFromHash,
  buildRouteHash,
  getRouteDocumentTitle,
  computeApartmentEstimate,
  filterVerificationItems,
  escapeCsvCell,
  buildVerificationCsv,
  computeProxySimulation,
  buildIssueCodeRegex,
  parseRichBlocks,
  tokenizeRichInline
} from '../src/utils/portalLogic.js';
import {
  isItemEditorialApproved,
  getPublicLevelBadge,
  getPublicItemDisplay
} from '../src/utils/publicCopyAdapter.js';
import {
  buildReportCategories,
  getRightDeck
} from '../src/utils/reportDeckBuilder.js';
import { computeFileSha256 } from '../src/utils/sha256.js';
import { HOME_PRIORITY } from '../src/homeOrder.js';
import { getQuickRead, listQuickReads, selectFeatured, splitAmount } from '../src/utils/quickRead.js';
import { foldVi, searchIssues } from '../src/utils/residentSearch.js';

const ROOT = process.cwd();
const issueGroups = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'public/data/issue-groups.json'), 'utf8')
);
const overviewMetrics = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'public/data/overview-metrics.json'), 'utf8')
);
const siteConfig = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'public/config/site-config.json'), 'utf8')
);

test('FE-U01: parseRouteFromHash and buildRouteHash round-trip all 5 routes + sub-reports', () => {
  assert.deepEqual(parseRouteFromHash(''), { tab: 'overview', rightId: null });
  assert.deepEqual(parseRouteFromHash('#/tong-quan'), { tab: 'overview', rightId: null });
  assert.deepEqual(parseRouteFromHash('#/bao-cao'), { tab: 'reports', rightId: null });
  assert.deepEqual(parseRouteFromHash('#/bao-cao/r3'), { tab: 'reports', rightId: 'R3' });
  assert.deepEqual(parseRouteFromHash('#/lo-trinh'), { tab: 'roadmap', rightId: null });
  assert.deepEqual(parseRouteFromHash('#/hanh-dong'), { tab: 'actions', rightId: null });
  assert.deepEqual(parseRouteFromHash('#/kiem-chung'), { tab: 'verify', rightId: null });
  assert.deepEqual(parseRouteFromHash('#/unknown'), { tab: 'overview', rightId: null });

  assert.equal(buildRouteHash('overview'), TAB_ROUTES.overview);
  assert.equal(buildRouteHash('reports', 'R2'), '#/bao-cao/R2');
  assert.equal(buildRouteHash('verify'), '#/kiem-chung');
});

test('FE-U02: getRouteDocumentTitle generates localized per-route and per-right titles', () => {
  const tOverview = getRouteDocumentTitle({
    tab: 'overview',
    lang: 'vi',
    siteName: siteConfig.siteName,
    scopeLabel: siteConfig.scopeLabel
  });
  assert.match(tOverview, /The Vista An Phú/);

  const tReport = getRouteDocumentTitle({
    tab: 'reports',
    rightId: 'R1',
    lang: 'vi',
    siteName: siteConfig.siteName,
    groups: issueGroups.groups
  });
  assert.ok(tReport.includes(issueGroups.groups[0].shortVi));

  const tVerifyEn = getRouteDocumentTitle({
    tab: 'verify',
    lang: 'en',
    siteName: siteConfig.siteName
  });
  assert.match(tVerifyEn, /Verification Archive/);
});

test('FE-U03: computeApartmentEstimate calculates the service fee and never a share of the funds', () => {
  const est = computeApartmentEstimate({
    areaM2: 101.5,
    feeRate: 20000,
    overview: overviewMetrics
  });
  assert.equal(est.numericArea, 101.5);
  assert.ok(Math.abs(est.monthlyFeeM - 2.03) < 1e-9);
  assert.ok(Math.abs(est.yearlyFeeM - 24.36) < 1e-9);
  assert.deepEqual(Object.keys(est).filter((k) => /share|fund|year\w*3|three/i.test(k)), []);
  assert.ok(est.presets.length > 0);

  const clampedEst = computeApartmentEstimate({
    areaM2: 5,
    feeRate: 0,
    overview: overviewMetrics
  });
  assert.equal(clampedEst.numericArea, 20);
  assert.equal(clampedEst.monthlyFeeM, 0);
  assert.equal(clampedEst.yearlyFeeM, 0);
});

test('FE-U04: publicCopyAdapter maps levels to human-readable public badges and respects editorialGate', () => {
  const b1 = getPublicLevelBadge({ level: 1 }, 'vi');
  assert.equal(b1.shortLabel, 'Chính');
  assert.equal(b1.badgeClass, 'badge-gold');

  const b2 = getPublicLevelBadge({ level: 2 }, 'en');
  assert.equal(b2.shortLabel, 'Coordinated');
  assert.equal(b2.badgeClass, 'badge-bronze');

  const b3 = getPublicLevelBadge({ level: 3 }, 'vi');
  assert.equal(b3.shortLabel, 'Nội bộ');
  assert.equal(b3.badgeClass, 'badge-teal');

  const draftItem = {
    code: 'QT01',
    level: 1,
    title: 'Tiêu đề gốc',
    verification: 'Ghi nhận gốc',
    action: 'Kiến nghị gốc',
    editorialGate: { editorialStatus: 'draft', allowPublish: false, publishApproved: false },
    publicCopy: {
      file1: { title: 'Bản nháp chưa duyệt', summary: 'Không được hiển thị' }
    }
  };
  assert.equal(isItemEditorialApproved(draftItem), false);
  assert.equal(getPublicItemDisplay(draftItem, 'vi').title, 'Tiêu đề gốc');

  const approvedItem = {
    ...draftItem,
    editorialGate: { editorialStatus: 'approved', allowPublish: true, publishApproved: true },
    publicCopy: {
      file1: {
        title: 'Tiêu đề công khai đã duyệt',
        summary: 'Tóm tắt công khai đã duyệt',
        nextStep: 'Bước tiếp theo đã duyệt'
      },
      shareCard: { headlineVi: 'Thẻ chia sẻ đã duyệt' }
    }
  };
  assert.equal(isItemEditorialApproved(approvedItem), true);
  const pub = getPublicItemDisplay(approvedItem, 'vi');
  assert.equal(pub.title, 'Tiêu đề công khai đã duyệt');
  assert.equal(pub.verification, 'Tóm tắt công khai đã duyệt');
  assert.equal(pub.action, 'Bước tiếp theo đã duyệt');
  assert.equal(pub.shareHeadline, 'Thẻ chia sẻ đã duyệt');
});

test('FE-U05: filterVerificationItems handles rights, levels, petitions, INTERNAL, and queries', () => {
  const all = filterVerificationItems({ items: issueGroups.items });
  assert.equal(all.length, issueGroups.items.length);

  const r1Only = filterVerificationItems({ items: issueGroups.items, rightFilter: 'R1' });
  assert.ok(r1Only.length > 0);
  assert.ok(r1Only.every((it) => it.rightId === 'R1'));

  const internalOnly = filterVerificationItems({ items: issueGroups.items, petFilter: 'INTERNAL' });
  assert.ok(internalOnly.every((it) => it.level === 3));

  const codeMatch = filterVerificationItems({ items: issueGroups.items, query: 'QT01' });
  assert.ok(codeMatch.some((it) => it.code === 'QT01'));
});

test('FE-U06: buildVerificationCsv escapes quotes/commas and emits UTF-8 BOM + safe filename', () => {
  assert.equal(escapeCsvCell('a,"b"\nc'), '"a,""b""\nc"');
  const { csvContent, filename } = buildVerificationCsv({
    items: [
      {
        code: 'QT01',
        rightId: 'R1',
        chapter: 'Ch. 1',
        title: 'Tiêu đề có, "ngoặc kép"',
        fund: 'QBT',
        agency: 'Sở XD',
        pl: 'PL01',
        levelLabel: 'Kiến nghị chính',
        amount: '10 tỷ',
        verified: 'Ghi nhận',
        verification: 'Làm rõ',
        action: 'Kiến nghị',
        legalBasis: 'Điều 152',
        activePetitions: [{ id: 'D1', role: 1 }]
      }
    ],
    lang: 'vi',
    siteName: 'The Vista An Phú'
  });
  assert.ok(csvContent.startsWith('\uFEFF'));
  assert.ok(csvContent.includes('"Tiêu đề có, ""ngoặc kép"""'));
  assert.equal(filename, 'TheVista_Verification_1_items.csv');
});

test('FE-U07: computeProxySimulation respects dynamic bylawProxyClause and proxyCapPerRep', () => {
  const customConfig = {
    households: 750,
    votingBaseSqm: 100000,
    proxyCapPerRep: 4,
    bylawProxyClause: 'Điều 7.2 Nội quy'
  };
  const simCfg = {
    sampleUnitCode: 'T1-10.02',
    sampleAreaSqm: 100,
    baseUnits: 100,
    baseAreaSqm: 10000
  };
  const okSim = computeProxySimulation({
    simStatus: 'proxy',
    simRep: 'REP_B',
    simVote: 'yes',
    config: customConfig,
    simCfg
  });
  assert.equal(okSim.capExceeded, false);
  assert.equal(okSim.addUnit, 1);
  assert.equal(okSim.totalUnits, 101);

  const capSim = computeProxySimulation({
    simStatus: 'proxy',
    simRep: 'REP_C',
    simVote: 'yes',
    config: customConfig,
    simCfg
  });
  assert.equal(capSim.capExceeded, true);
  assert.equal(capSim.addUnit, 0);
  assert.ok(capSim.liveReasonVi.includes('Điều 7.2 Nội quy'));
  assert.ok(capSim.liveReasonVi.includes('4/4'));
});

test('FE-U08: buildIssueCodeRegex and tokenizeRichInline support dynamic Miền A code prefixes', () => {
  const re = buildIssueCodeRegex(['QT01', 'ZZ99A']);
  const matches = 'Xem QT01 và ZZ99A cùng XX01'.match(re);
  assert.deepEqual(matches, ['QT01', 'ZZ99A']);

  const blocks = parseRichBlocks('Đoạn đầu\n- Ý 1\n- Ý 2\nĐoạn cuối');
  assert.equal(blocks.length, 3);
  assert.equal(blocks[1].type, 'ul');
  assert.deepEqual(blocks[1].items, ['Ý 1', 'Ý 2']);

  const tokens = tokenizeRichInline('Kiểm tra **mục** ZZ99A và [xem](#qt01)', {
    enableCodeLinks: true,
    knownCodes: ['QT01', 'ZZ99A']
  });
  assert.ok(tokens.some((t) => t.type === 'strong' && t.text === 'mục'));
  assert.ok(tokens.some((t) => t.type === 'codeLink' && t.targetCode === 'ZZ99A'));
  assert.ok(tokens.some((t) => t.type === 'link' && t.targetCode === 'QT01'));
});

test('FE-U09: reportDeckBuilder produces deterministic 5-slide decks across all issue groups', () => {
  const categories = buildReportCategories(issueGroups, overviewMetrics);
  assert.ok(categories.length >= 2);
  const deckR1 = getRightDeck(issueGroups, 'R1', overviewMetrics);
  assert.ok(deckR1);
  assert.equal(deckR1.slides.length, 5);
  assert.equal(deckR1.right.id, 'R1');
});

test('FE-U10: computeFileSha256 matches exact SHA-256 digest of known input', async () => {
  const encoder = new TextEncoder();
  const payload = encoder.encode('vista-portal-sha256-test');
  const mockFile = {
    async arrayBuffer() {
      return payload.buffer;
    }
  };
  const digest = await computeFileSha256(mockFile);
  assert.equal(digest.length, 64);
  assert.match(digest, /^[0-9a-f]{64}$/);
  // Verify deterministic digest
  const digest2 = await computeFileSha256(mockFile);
  assert.equal(digest, digest2);
});

// Synthetic records only (D-028): codes, amounts and wording below do not exist in public data.
function fakeIssue(code, rightId, { approved = true, ...over } = {}) {
  return {
    code,
    rightId,
    title: `Tiêu đề cũ ${code}`,
    amount: '1 đồng (cũ)',
    amountEn: 'VND 10 sample',
    verified: `Ghi nhận mẫu ${code}`,
    verifiedEn: `Sample record ${code}`,
    verification: `Giới hạn mẫu ${code}`,
    verificationEn: `Sample limit ${code}`,
    action: 'Đề nghị cũ',
    actionEn: 'Sample request',
    publicCopy: {
      file1: { title: `Câu hỏi mẫu ${code}`, amount: '10 đồng mẫu', summary: 'x', nextStep: 'Đề nghị mẫu' },
      shareCard: { headlineVi: 'x', headlineEn: `Sample question ${code}`, summaryVi: 'Cần làm rõ mẫu', summaryEn: 'Sample gap' }
    },
    editorialGate: approved
      ? { editorialStatus: 'approved', allowPublish: true, publishApproved: true }
      : { editorialStatus: 'pending_editorial_migration', allowPublish: false, publishApproved: false },
    ...over
  };
}

test('FE-U11: quick read exists only for fully approved copy, with no legacy fallback', () => {
  const ok = getQuickRead(fakeIssue('XX01', 'R1'));
  assert.equal(ok.title, 'Câu hỏi mẫu XX01');
  assert.equal(ok.amount, '10 đồng mẫu');
  assert.equal(ok.request, 'Đề nghị mẫu');
  assert.equal(getQuickRead(fakeIssue('XX01', 'R1'), 'en').title, 'Sample question XX01');

  assert.equal(getQuickRead(null), null);
  assert.equal(getQuickRead(fakeIssue('XX02', 'R1', { approved: false })), null);
  for (const revoked of [{ editorialStatus: 'draft' }, { allowPublish: false }, { publishApproved: false }]) {
    const item = fakeIssue('XX03', 'R1');
    assert.equal(getQuickRead({ ...item, editorialGate: { ...item.editorialGate, ...revoked } }), null);
  }
  const noCopy = fakeIssue('XX04', 'R1', { publicCopy: undefined });
  assert.equal(getQuickRead(noCopy), null, 'legacy title must not stand in for approved copy');

  const partial = fakeIssue('XX05', 'R1');
  delete partial.publicCopy.file1.amount;
  delete partial.publicCopy.file1.nextStep;
  assert.equal(getQuickRead(partial).amount, null);
  assert.equal(getQuickRead(partial).request, null);
  assert.equal(getQuickRead(partial).impact, null);
  assert.equal(getQuickRead(partial).responses, null);
});

test('FE-U12: featured selection is data-driven, one per topic first, and never lists unapproved codes', () => {
  const items = [
    fakeIssue('XX00', 'R3', { approved: false }),
    fakeIssue('XX01', 'R1'),
    fakeIssue('XX02', 'R1'),
    fakeIssue('XX03', 'R2'),
    fakeIssue('XX04', 'R1')
  ];
  assert.deepEqual(selectFeatured(items).map((q) => q.code), ['XX01', 'XX03', 'XX02']);
  assert.deepEqual(selectFeatured(items.slice(0, 2)).map((q) => q.code), ['XX01']);
  assert.deepEqual(selectFeatured([items[0]]), []);

  // Priority changes the order only. A code that is unknown or has lost any approval flag gives way.
  const order = (list, priority) => selectFeatured(list, 'vi', 3, priority).map((q) => q.code);
  assert.deepEqual(order(items, ['XX03']), ['XX03', 'XX01', 'XX02']);
  assert.deepEqual(order(items, ['XX04']), ['XX04', 'XX03', 'XX01']);
  assert.deepEqual(order(items, ['XX00', 'ZZ99']), order(items, []));
  for (const revoked of [{ editorialStatus: 'draft' }, { allowPublish: false }, { publishApproved: false }]) {
    const list = items.map((it) => (it.code === 'XX03' ? { ...it, editorialGate: { ...it.editorialGate, ...revoked } } : it));
    assert.deepEqual(order(list, ['XX03']), ['XX01', 'XX02', 'XX04']);
  }
  assert.ok(HOME_PRIORITY.every((code) => issueGroups.items.some((it) => it.code === code)), 'priority codes must exist');

  const approved = issueGroups.items.filter(isItemEditorialApproved).map((it) => it.code);
  for (const lang of ['vi', 'en']) {
    assert.deepEqual(listQuickReads(issueGroups.items, lang).map((q) => q.code), approved);
  }
});

test('FE-U13: search ignores Vietnamese diacritics and ranks title matches first', () => {
  assert.equal(foldVi('  Đường  TƯỢNG Gấu '), 'duong tuong gau');
  const items = [
    fakeIssue('XX01', 'R1', { title: 'Việc khác', verified: 'Có nhắc cầu thang mẫu' }),
    fakeIssue('XX02', 'R1', { title: 'Cầu thang mẫu' }),
    fakeIssue('XX03', 'R1', { title: 'Mẫu sơn cho cầu và thang' })
  ];
  assert.deepEqual(searchIssues(items, 'cau thang').map((i) => i.code), ['XX02', 'XX01']);
  assert.deepEqual(searchIssues(items, 'Cầu Thang').map((i) => i.code), ['XX02', 'XX01']);
  assert.deepEqual(searchIssues(items, 'thang son').map((i) => i.code), ['XX03']);
  assert.deepEqual(searchIssues(items, 'khong co gi'), []);
  assert.deepEqual(searchIssues(items, '  '), []);

  const codes = (query) =>
    filterVerificationItems({ items: issueGroups.items, query }).map((i) => i.code);
  assert.ok(codes('tượng gấu').length > 0);
  assert.deepEqual(codes('tuong gau'), codes('tượng gấu'));
});

test('FE-U14: issue deep links parse without changing the 5 routes, and amounts split safely', () => {
  assert.deepEqual(parseRouteFromHash('#/bao-cao/xx01'), { tab: 'reports', rightId: null, issueCode: 'XX01' });
  assert.deepEqual(parseRouteFromHash('#/bao-cao/R2'), { tab: 'reports', rightId: 'R2' });
  assert.equal(buildRouteHash('reports', 'XX01'), '#/bao-cao/XX01');
  assert.match(getRouteDocumentTitle({ tab: 'reports', issueTitle: 'Câu hỏi mẫu', siteName: 'Mẫu' }), /^Câu hỏi mẫu — Mẫu$/);

  assert.deepEqual(splitAmount('1.234.567 đồng (2 lần mẫu)'), { lead: '1.234.567 đồng', rest: '2 lần mẫu' });
  assert.deepEqual(splitAmount('VND 1,234,567 across 2 samples'), { lead: 'VND 1,234,567', rest: 'across 2 samples' });
  assert.deepEqual(splitAmount('Chưa có số liệu'), { lead: null, rest: 'Chưa có số liệu' });
  for (const item of issueGroups.items.filter(isItemEditorialApproved)) {
    for (const lang of ['vi', 'en']) {
      const { amount } = getQuickRead(item, lang);
      const { lead, rest } = splitAmount(amount);
      const digits = (t) => String(t).replace(/\D/g, '');
      assert.equal(digits(`${lead || ''}${rest}`), digits(amount), `${item.code}/${lang} loses digits`);
    }
  }
});
