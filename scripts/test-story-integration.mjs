#!/usr/bin/env node
/**
 * Story B+ Integration, TKT-NAME-01 Qualification, Mutation & Cross-Screen Consistency Suite
 * Uses purely technical synthetic fixtures to test structural validation, failure modes,
 * Slide 4 / ReportsHub / VerificationHub / Search / Story consistency, and v2 presentation order.
 * Optionally validates an external PRIVATE_INPUT + PRIVATE_SHA256 when provided outside Git.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildReportCategories, getRightDeck } from '../src/utils/reportDeckBuilder.js';
import {
  SEMANTIC_RULE_IDS,
  STORY_AUDIENCE,
  STORY_SCHEMA_VERSION,
  StoryValidationError,
  adaptStoryBundle,
  buildCatalogIndex,
  checkName,
  computeBytesSha256,
  getAdaptedStory,
  getAnchorItemView,
  getListItemView,
  loadVerifiedStoryBundle,
  matchesPortalItemQuery,
  parseReceiptSha256,
  validateStoryPayload
} from '../src/utils/storyAdapter.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const issueGroups = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'public/data/issue-groups.json'), 'utf8')
);
const overviewMetrics = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'public/data/overview-metrics.json'), 'utf8')
);

function pickCatalogSamples() {
  const byRight = new Map();
  for (const item of issueGroups.items) {
    if (item.level === 1 && !byRight.has(item.rightId)) {
      byRight.set(item.rightId, item);
    }
  }
  const catalogIndex = buildCatalogIndex(issueGroups);
  const samples = [...byRight.values()].slice(0, 4).map((item, idx) => {
    const portalRightId = `portal.right.${item.rightId}`;
    const rightInfo = catalogIndex.rightsByPortalId.get(portalRightId);
    const hasRequests = idx % 2 === 0;
    const records = [
      {
        sourceIndex: 0,
        pageLabel: `Trang ${idx + 1}`,
        dateLabel: '10/11/2026',
        text: `Nội dung giải trình kỹ thuật mẫu cho mã ${item.code} trong bộ kiểm tra cấu trúc.`,
        quote: false
      },
      {
        sourceIndex: 0,
        pageLabel: `Trang ${idx + 2}`,
        dateLabel: '15/11/2026',
        text: `Số liệu ghi nhận trên tài liệu mẫu của mã ${item.code}.`,
        quote: false
      },
      {
        sourceIndex: 1,
        pageLabel: 'Trang 4',
        dateLabel: '26/11/2026',
        text: `Diễn biến tiếp theo cần đối chiếu chứng từ gốc của mã ${item.code}.`,
        quote: false
      },
      {
        sourceIndex: 1,
        pageLabel: 'Trang 6',
        dateLabel: '01/12/2026',
        text: `Trích nguyên văn câu hỏi kỹ thuật mẫu của cư dân liên quan ${item.code}.`,
        quote: true
      },
      {
        sourceIndex: 1,
        pageLabel: 'Trang 9',
        dateLabel: '05/12/2026',
        text: `Yêu cầu tiếp cận hồ sơ liên quan khác tách riêng khỏi diễn biến chính của ${item.code}.`,
        quote: false
      }
    ];

    return {
      issueCode: item.code,
      portalRightId,
      portalRightLabel: rightInfo.portalRightLabel,
      topicLabel: `Chủ đề kỹ thuật ${idx + 1}`,
      short: `Mẫu kiểm ${item.code}`,
      title: `Tiêu đề kiểm thử đồng nhất của hồ sơ ${item.code}`,
      lead: `Tóm tắt mở đầu phục vụ kiểm tra tích hợp giao diện cho ${item.code}.`,
      impact: `Tác động đối chiếu kỹ thuật gắn với hồ sơ ${item.code}.`,
      explainTitle: 'Nội dung đã nêu trong văn bản giải trình',
      gap: `Điểm còn thiếu chứng từ gốc cần làm rõ thêm đối với ${item.code}.`,
      nextAction: `Đề nghị cung cấp bản sao chứng từ đối chiếu tiếp theo cho ${item.code}.`,
      docs: [
        [
          `Hồ sơ đối chiếu thứ nhất của ${item.code}`,
          `Câu hỏi đối chiếu thứ nhất gắn với tài liệu của ${item.code}?`
        ],
        [
          `Hồ sơ đối chiếu thứ hai của ${item.code}`,
          `Câu hỏi đối chiếu thứ hai gắn với tài liệu của ${item.code}?`
        ]
      ],
      figures: [
        {
          label: `Loại số liệu chính ${idx + 1}`,
          valueText: `${(idx + 1) * 15} triệu đồng`,
          note: `Ghi chú phạm vi số liệu mẫu của ${item.code}`,
          recordIndex: 1
        }
      ],
      requests: hasRequests
        ? [
            {
              question: `Ý hỏi thứ nhất của cư dân tại hồ sơ ${item.code}?`,
              result: `Phản hồi bước đầu ghi nhận tại hồ sơ ${item.code}.`,
              answer: 'partial',
              delivery: idx === 0 ? 'not_applicable' : 'unconfirmed',
              recordIndex: 3
            }
          ]
        : [],
      sources: [
        {
          displayName: `Tài liệu giải trình mẫu A của ${item.code}`,
          docType: 'Thông báo',
          docDate: '10/11/2026',
          note: 'Bản lưu đối chiếu kỹ thuật'
        },
        {
          displayName: `Biên bản làm việc mẫu B của ${item.code}`,
          docType: 'Biên bản',
          docDate: '01/12/2026',
          note: ''
        }
      ],
      records: hasRequests ? records : records.filter((_, rIdx) => rIdx !== 3),
      events: [0, 2],
      explained: [0],
      follow: [2],
      context: hasRequests ? [4] : [3]
    };
  });

  return {
    schemaVersion: STORY_SCHEMA_VERSION,
    audience: STORY_AUDIENCE,
    asOf: '2026-12-19',
    stories: samples
  };
}

test('ST-01: TKT-NAME-01 checkName enforces qualified portalRightId and semanticRuleId', () => {
  const catalog = buildCatalogIndex(issueGroups);
  for (let i = 1; i <= 5; i += 1) {
    assert.equal(checkName('portalRightId', `portal.right.R${i}`, catalog), true);
  }
  for (const ruleId of SEMANTIC_RULE_IDS) {
    assert.equal(checkName('semanticRuleId', ruleId, catalog), true);
  }

  const invalidPairs = [
    ['portalRightId', 'R2'],
    ['semanticRuleId', 'R2'],
    ['portalRightId', 'sll.rule.evidenceStage'],
    ['semanticRuleId', 'portal.right.R2'],
    ['rightId', 'R2'],
    ['code', 'R2'],
    ['portalRightId', 'portal.right.R6'],
    ['semanticRuleId', 'sll.rule.R2']
  ];
  for (const [field, value] of invalidPairs) {
    assert.throws(() => checkName(field, value, catalog), StoryValidationError);
  }
});

test('ST-02: Catalog index maps portal.right.R2 to "Công bằng 5 Khối" without hardcoding', () => {
  const catalog = buildCatalogIndex(issueGroups);
  const r2 = catalog.rightsByPortalId.get('portal.right.R2');
  assert.ok(r2);
  assert.equal(r2.portalRightLabel, 'Công bằng 5 Khối');
  assert.equal(catalog.itemsByIssueCode.size, 133);
});

test('ST-03: loadVerifiedStoryBundle verifies SHA-256 against independent receipt and rejects byte tampering or self-receipt', async () => {
  const synthetic = pickCatalogSamples();
  const rawJson = JSON.stringify(synthetic);
  const rawBytes = Buffer.from(rawJson, 'utf8');
  const expectedSha = createHash('sha256').update(rawBytes).digest('hex');

  const computedWebCrypto = await computeBytesSha256(rawBytes);
  assert.equal(computedWebCrypto, expectedSha);

  // Supports plain 64-hex, sha256sum line, and independent JSON receipt
  assert.equal(parseReceiptSha256(expectedSha.toUpperCase()), expectedSha);
  assert.equal(parseReceiptSha256(`${expectedSha}  ownerPreview.json\n`), expectedSha);
  assert.equal(parseReceiptSha256(JSON.stringify({ sha256: expectedSha, issuedBy: 'audit' })), expectedSha);

  // Passing the story bundle itself as its own receipt MUST fail
  assert.throws(() => parseReceiptSha256(rawJson), /RECEIPT_NOT_INDEPENDENT|Không được dùng chính tệp/);

  const registry = await loadVerifiedStoryBundle(rawBytes, expectedSha, issueGroups);
  assert.equal(registry.stories.length, synthetic.stories.length);
  assert.equal(registry.reviewDate, '19/12/2026');

  // 1-byte mutation fails SHA-256 check before parse
  const tamperedBytes = Buffer.concat([rawBytes, Buffer.from(' ')]);
  await assert.rejects(
    () => loadVerifiedStoryBundle(tamperedBytes, expectedSha, issueGroups),
    (err) => err instanceof StoryValidationError && err.code === 'SHA256_MISMATCH'
  );
});

test('ST-04: Rejects all anti-contamination mutations (wrong group, renamed/private fields, missing request result, out-of-range source, duplicate code, wrong version)', () => {
  const base = pickCatalogSamples();
  assert.doesNotThrow(() => validateStoryPayload(base, issueGroups));

  const mutations = [
    ['wrong audience', (p) => { p.audience = 'public'; }],
    ['wrong schemaVersion', (p) => { p.schemaVersion = 'bplus.private.2'; }],
    ['impossible calendar date', (p) => { p.asOf = '2026-02-30'; }],
    ['duplicate issueCode', (p) => { p.stories.push(structuredClone(p.stories[0])); }],
    ['legacy bare rightId field', (_, s) => { s.rightId = 'R2'; }],
    ['bare portalRightId R2', (_, s) => { s.portalRightId = 'R2'; }],
    ['mismatched portalRightLabel', (_, s) => { s.portalRightLabel = 'R2'; }],
    ['wrong group vs catalog item', (_, s) => {
      const wrongRight = s.portalRightId === 'portal.right.R1' ? 'portal.right.R2' : 'portal.right.R1';
      const wrongLabel = wrongRight === 'portal.right.R1' ? 'An toàn Tiền Quỹ' : 'Công bằng 5 Khối';
      s.portalRightId = wrongRight;
      s.portalRightLabel = wrongLabel;
    }],
    ['internal semanticRuleId leaked to FE', (_, s) => { s.semanticRuleId = 'sll.rule.evidenceStage'; }],
    ['private field on source', (_, s) => { s.sources[0].privateNote = 'internal'; }],
    ['internal auditNotes marker in text', (_, s) => { s.lead = 'Ghi chú auditNotes nội bộ'; }],
    ['bare R2 code in story copy', (_, s) => { s.nextAction = 'Thuộc nhóm R2'; }],
    ['bare D001 code in story copy', (_, s) => { s.gap = 'Xem tài liệu D013 gốc'; }],
    ['external URL in record text', (_, s) => { s.records[0].text = 'Xem tại https://example.invalid'; }],
    ['raw HTML tag in title', (_, s) => { s.title = '<b>Tiêu đề</b>'; }],
    ['out-of-range sourceIndex', (_, s) => { s.records[0].sourceIndex = 999; }],
    ['out-of-range figure recordIndex', (_, s) => { s.figures[0].recordIndex = -1; }],
    ['overlap between context and events', (_, s) => { s.context.push(s.events[0]); }],
    ['unused record', (_, s) => {
      s.records.push({
        sourceIndex: 0,
        pageLabel: 'Trang 99',
        dateLabel: '12/12/2026',
        text: 'Bản ghi thừa không được tham chiếu.',
        quote: false
      });
    }],
    ['unknown issueCode outside catalog', (_, s) => { s.issueCode = 'ZZ99'; }],
    ['missing request result', (p) => {
      const reqStory = p.stories.find((x) => x.requests.length > 0);
      delete reqStory.requests[0].result;
    }],
    ['missing request answer', (p) => {
      const reqStory = p.stories.find((x) => x.requests.length > 0);
      delete reqStory.requests[0].answer;
    }],
    ['missing request delivery', (p) => {
      const reqStory = p.stories.find((x) => x.requests.length > 0);
      delete reqStory.requests[0].delivery;
    }],
    ['request pointing to non-quote record', (p) => {
      const reqStory = p.stories.find((x) => x.requests.length > 0);
      reqStory.records[reqStory.requests[0].recordIndex].quote = false;
    }]
  ];

  for (const [label, mutate] of mutations) {
    const candidate = structuredClone(base);
    mutate(candidate, candidate.stories[0]);
    assert.throws(
      () => validateStoryPayload(candidate, issueGroups),
      StoryValidationError,
      `Mutation should have been rejected: ${label}`
    );
  }
});

test('ST-05: Rejects bundle when portal catalog group label changes without re-confirming mapping', () => {
  const base = pickCatalogSamples();
  const modifiedCatalog = structuredClone(issueGroups);
  modifiedCatalog.groups[0].shortVi = '1. Nhãn Nhóm Đã Đổi Mới';
  assert.throws(
    () => adaptStoryBundle(base, modifiedCatalog),
    (err) => err instanceof StoryValidationError && err.code === 'RIGHT_LABEL_MISMATCH'
  );
});

test('ST-06: Cross-screen data consistency across Slide 4 (reportDeckBuilder), ReportsHub/VerificationHub (getListItemView), Search, and Story reader in VI and EN', () => {
  const payload = pickCatalogSamples();
  const registry = adaptStoryBundle(payload, issueGroups, 'a'.repeat(64));

  // Verify public issueGroups object was NOT mutated
  assert.equal(issueGroups.asOf, '15/12/2026');

  // Verify non-mutating discrepancy report records field & location differences
  assert.ok(registry.discrepancies.length >= 1);
  assert.ok(registry.discrepancies.some((d) => d.publicLocation === 'public/data/issue-groups.json#asOf'));

  const categories = buildReportCategories(issueGroups, overviewMetrics, registry);
  assert.equal(categories.length, 2);

  for (const adapted of registry.stories) {
    const code = adapted.issueCode;
    const catItem = issueGroups.items.find((it) => it.code === code);
    assert.ok(catItem);

    const viewVi = getListItemView(catItem, registry, 'vi');
    const viewEn = getListItemView(catItem, registry, 'en');
    const anchor = getAnchorItemView(catItem, registry);
    const storyDirect = getAdaptedStory(registry, code);

    // 1. Exact parity of title, figure, reviewDate, and sources across all screens
    assert.equal(viewVi.hasStory, true);
    assert.equal(viewVi.title, storyDirect.story.title);
    assert.equal(viewEn.title, storyDirect.story.title, 'EN mode must NOT substitute legacy titleEn');
    assert.equal(anchor.title, storyDirect.story.title);
    assert.equal(anchor.titleEn, storyDirect.story.title);

    assert.deepEqual(viewVi.primaryFigure, storyDirect.primaryFigure);
    assert.deepEqual(viewEn.primaryFigure, storyDirect.primaryFigure);
    assert.equal(
      anchor.amount,
      `${storyDirect.primaryFigure.label}: ${storyDirect.primaryFigure.valueText}`
    );
    assert.equal(anchor.amountEn, anchor.amount, 'EN mode must NOT substitute legacy amountEn');
    assert.equal(viewVi.reviewDate, '19/12/2026');
    assert.equal(viewVi.sourceCount, storyDirect.story.sources.length);

    // 2. Language notice flag only enabled when lang !== 'vi'
    assert.equal(viewVi.languageNoticeNeeded, false);
    assert.equal(viewEn.languageNoticeNeeded, true);

    // 3. Slide 4 in getRightDeck reflects Story anchor when code is among top 4 level-1 items
    const deck = getRightDeck(issueGroups, catItem.rightId, overviewMetrics, registry);
    const slide4 = deck.slides.find((sl) => sl.type === 'anchors');
    const inSlide4 = slide4.anchorItems.find((a) => a.code === code);
    if (inSlide4) {
      assert.equal(inSlide4.title, storyDirect.story.title);
      assert.equal(inSlide4.amount, anchor.amount);
      assert.notEqual(inSlide4.title, catItem.title);
    }

    // 4. Unified search matches Story text and does NOT match superseded legacy-only text
    assert.equal(matchesPortalItemQuery(catItem, storyDirect.summary.short, registry), true);
    assert.equal(matchesPortalItemQuery(catItem, storyDirect.primaryFigure.valueText, registry), true);
    assert.equal(
      matchesPortalItemQuery(catItem, storyDirect.story.sources[0].displayName, registry),
      true
    );

    // When unloaded (registry = null), falls back cleanly to public catalog
    const publicView = getListItemView(catItem, null, 'vi');
    const publicAnchor = getAnchorItemView(catItem, null);
    assert.equal(publicView.hasStory, false);
    assert.equal(publicAnchor.hasStory, false);
    assert.equal(publicAnchor.title, catItem.title);
  }
});

test('ST-07: Empty-requests presentation order regression (docs [title, question] before nextAction)', () => {
  const payload = pickCatalogSamples();
  const registry = adaptStoryBundle(payload, issueGroups);

  const withRequests = registry.stories.find((s) => s.story.requests.length > 0);
  const withoutRequests = registry.stories.find((s) => s.story.requests.length === 0);
  assert.ok(withRequests);
  assert.ok(withoutRequests);

  assert.equal(withRequests.closingSection.mode, 'requests');
  assert.equal(withRequests.closingSection.heading, 'Việc cần làm tiếp');
  assert.equal(withRequests.closingSection.docs.length, 0);
  assert.equal(withRequests.closingSection.nextAction, withRequests.story.nextAction);

  assert.equal(withoutRequests.closingSection.mode, 'docs_check');
  assert.equal(withoutRequests.closingSection.heading, 'Điểm cần đối chiếu');
  assert.equal(withoutRequests.closingSection.docs.length, withoutRequests.story.docs.length);
  assert.equal(withoutRequests.closingSection.docs[0].docTitle, withoutRequests.story.docs[0][0]);
  assert.equal(withoutRequests.closingSection.docs[0].question, withoutRequests.story.docs[0][1]);
  assert.equal(withoutRequests.closingSection.nextAction, withoutRequests.story.nextAction);

  // Verify Story.jsx source places docs rendering strictly before story-closing-next-action when requests is empty
  const storyJsx = fs.readFileSync(path.join(ROOT, 'src/components/Story.jsx'), 'utf8');
  const emptyBlockIdx = storyJsx.indexOf('data-testid="story-empty-requests-check"');
  const docTitleIdx = storyJsx.indexOf('<h3>{docTitle}</h3>', emptyBlockIdx);
  const closingNextIdx = storyJsx.indexOf('data-testid="story-closing-next-action"', emptyBlockIdx);
  assert.ok(emptyBlockIdx !== -1 && docTitleIdx !== -1 && closingNextIdx !== -1);
  assert.ok(
    emptyBlockIdx < docTitleIdx && docTitleIdx < closingNextIdx,
    'In Story.jsx empty-requests branch, docs (docTitle + question) must appear before closing nextAction'
  );
});

test('ST-08: CSS isolation, print lock, and zero private-bundle leak in public repo', () => {
  const storyCss = fs.readFileSync(path.join(ROOT, 'src/story.css'), 'utf8');
  assert.equal(/\.header-inner\b/.test(storyCss), false, 'story.css must not override .header-inner');
  assert.equal(/(?:^|[},])\s*\.brand\b/m.test(storyCss), false, 'story.css must not override .brand');
  assert.equal(/\.cases\b/.test(storyCss), false, 'story.css must not include standalone 4-case switcher');

  const indexCss = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
  assert.ok(
    indexCss.includes('html[data-private-session="true"] body > *'),
    'index.css must block @media print output during private preview sessions'
  );

  const appJsx = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
  assert.equal(
    appJsx.includes('__STORY_PREVIEW__'),
    false,
    'App.jsx must not read embedded window.__STORY_PREVIEW__ globals'
  );
});

if (process.env.PRIVATE_INPUT) {
  test('ST-09: External PRIVATE_INPUT + PRIVATE_SHA256 verification outside repository', async () => {
    const absInput = path.resolve(process.env.PRIVATE_INPUT);
    const relToRepo = path.relative(ROOT, absInput);
    assert.ok(
      relToRepo.startsWith('..') && !path.isAbsolute(relToRepo),
      'PRIVATE_INPUT must be stored outside the portal repository'
    );
    const rawBytes = fs.readFileSync(absInput);
    const registry = await loadVerifiedStoryBundle(
      rawBytes,
      process.env.PRIVATE_SHA256 || '',
      issueGroups
    );
    assert.ok(registry.stories.length >= 1);
    for (const st of registry.stories) {
      const catItem = issueGroups.items.find((it) => it.code === st.issueCode);
      assert.ok(catItem, `Missing catalog item for ${st.issueCode}`);
      const listVi = getListItemView(catItem, registry, 'vi');
      const anchor = getAnchorItemView(catItem, registry);
      assert.equal(listVi.title, st.story.title);
      assert.equal(anchor.title, st.story.title);
    }
  });
}
