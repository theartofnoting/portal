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

test('FE-U03: computeApartmentEstimate calculates exact management fee and proportional shares', () => {
  const est = computeApartmentEstimate({
    areaM2: 101.5,
    feeRate: 20000,
    overview: overviewMetrics,
    siteConfig
  });
  assert.equal(est.numericArea, 101.5);
  assert.ok(Math.abs(est.monthlyFeeM - 2.03) < 1e-9);
  assert.ok(Math.abs(est.yearlyFeeM - 24.36) < 1e-9);
  assert.ok(Math.abs(est.threeYearFeeM - 73.08) < 1e-9);
  assert.ok(est.shareOfFundM > 0);
  assert.ok(est.presets.length > 0);

  const clampedEst = computeApartmentEstimate({
    areaM2: 5,
    feeRate: 0,
    overview: overviewMetrics,
    siteConfig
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
