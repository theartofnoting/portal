#!/usr/bin/env node
/**
 * Kiểm thử tích hợp & hồi quy cho Story B+ (bplus.private.1) trong portal:
 *  - TKT-NAME-01: chuẩn hóa issueCode, portalRightId, portalRightLabel, chặn mã trần R2 & trường nội bộ.
 *  - Đối chiếu danh mục động từ public/data/issue-groups.json (0 hardcode tên nhóm hay mã hồ sơ).
 *  - Kiểm chứng biên nhận SHA-256 độc lập trước khi phân tích cú pháp.
 *  - Semantic Legal Layer R3, R4, R6: tách độc lập recordIndex, answerRecordIndex, deliveryRecordIndex;
 *    chặn kết quả thiếu chứng cứ hoặc dùng trùng nguồn câu hỏi / ngày asOf; tương thích ngược unconfirmed.
 *  - Chặn tranh chấp bất đồng bộ khi đổi gói liên tiếp hoặc gỡ gói (createAsyncLoadGuard).
 *  - Đồng nhất dữ kiện hiển thị giữa Slide 4 (reportDeckBuilder), ReportsHub, VerificationHub, Tìm kiếm & Story.
 *  - Quy tắc thứ tự trình bày khi requests rỗng: "Điểm cần đối chiếu" + docs trước, kết bằng nextAction.
 *  - Hỗ trợ kiểm tra gói thật ngoài Git qua biến môi trường PRIVATE_INPUT + PRIVATE_SHA256 (không lưu vào repo).
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { buildReportCategories, getRightDeck } from '../src/utils/reportDeckBuilder.js';
import { isOutsideDir, isPathOutsideRepo } from './verify-story-contract.mjs';
import {
  ALLOWED_DATE_FORMATS,
  ALLOWED_NON_DATE_LABELS,
  SEMANTIC_RULE_IDS,
  STORY_AUDIENCE,
  STORY_SCHEMA_VERSION,
  StoryValidationError,
  adaptStoryBundle,
  buildCatalogIndex,
  checkName,
  collectStoryContractIssues,
  computeBytesSha256,
  createAsyncLoadGuard,
  getAdaptedStory,
  getAnchorItemView,
  getListItemView,
  loadVerifiedStoryBundle,
  matchesPortalItemQuery,
  parseFullCalendarDate,
  parseReceiptSha256,
  resolveStoryRequests,
  splitFigureValue,
  summarizeStoryRequestStatuses,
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

    if (!hasRequests) {
      const emptyReqRecords = [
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
        requests: [],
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
            docDate: '26/11/2026',
            note: ''
          }
        ],
        records: emptyReqRecords,
        events: [0, 2],
        explained: [0],
        follow: [2],
        context: [3]
      };
    }

    const richRecords = [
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
        sourceIndex: 2,
        pageLabel: 'Trang 2',
        dateLabel: '08/12/2026',
        text: `Văn bản phản hồi chính thức đối với câu hỏi của cư dân tại ${item.code}.`,
        quote: false
      },
      {
        sourceIndex: 2,
        pageLabel: 'Trang 5',
        dateLabel: '12/12/2026',
        text: `Biên bản bàn giao hoặc hẹn tiếp cận hồ sơ riêng cho ${item.code}.`,
        quote: false
      },
      {
        sourceIndex: 1,
        pageLabel: 'Trang 9',
        dateLabel: '05/12/2026',
        text: `Yêu cầu tiếp cận hồ sơ liên quan khác tách riêng khỏi diễn biến chính của ${item.code}.`,
        quote: false
      }
    ];

    const requests =
      idx === 0
        ? [
            {
              question: `Ý hỏi thứ nhất của cư dân tại hồ sơ ${item.code}?`,
              result: `Đã có văn bản trả lời và biên bản bàn giao đủ tài liệu cho ${item.code}.`,
              answer: 'answered',
              delivery: 'complete',
              recordIndex: 3,
              answerRecordIndex: 4,
              deliveryRecordIndex: 5
            },
            {
              question: `Ý hỏi thứ hai của cư dân (không yêu cầu giao hồ sơ) tại ${item.code}?`,
              result: `Phản hồi một phần tại văn bản ngày 08/12/2026 cho ${item.code}.`,
              answer: 'partial',
              delivery: 'not_applicable',
              recordIndex: 3,
              answerRecordIndex: 4
            },
            {
              question: `Ý hỏi thứ ba chưa xác nhận phản hồi (tương thích dữ liệu cũ) tại ${item.code}?`,
              result: `Chưa ghi nhận văn bản phản hồi hoặc lịch bàn giao cho ý hỏi này.`,
              answer: 'unconfirmed',
              delivery: 'unconfirmed',
              recordIndex: 3
            }
          ]
        : [
            {
              question: `Ý hỏi của cư dân tại hồ sơ ${item.code}?`,
              result: `Đã phản hồi một phần và hẹn lịch xem hồ sơ cho ${item.code}.`,
              answer: 'partial',
              delivery: 'scheduled',
              recordIndex: 3,
              answerRecordIndex: 4,
              deliveryRecordIndex: 5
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
      requests,
      sources: [
        {
          displayName: `Tài liệu giải trình mẫu A của ${item.code}`,
          docType: 'Thông báo',
          docDate: '10/11/2026',
          note: 'Bản lưu đối chiếu kỹ thuật'
        },
        {
          displayName: `Thư kiến nghị cư dân mẫu B của ${item.code}`,
          docType: 'Kiến nghị',
          docDate: '01/12/2026',
          note: ''
        },
        {
          displayName: `Công văn phản hồi và biên bản mẫu C của ${item.code}`,
          docType: 'Công văn',
          docDate: '08/12/2026',
          note: 'Chứng cứ phản hồi độc lập'
        }
      ],
      records: richRecords,
      events: [0, 2],
      explained: [0],
      follow: [2],
      context: [6]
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

  assert.equal(parseReceiptSha256(expectedSha.toUpperCase()), expectedSha);
  assert.equal(parseReceiptSha256(`${expectedSha}  ownerPreview.json\n`), expectedSha);
  assert.equal(parseReceiptSha256(JSON.stringify({ sha256: expectedSha, issuedBy: 'audit' })), expectedSha);

  assert.throws(() => parseReceiptSha256(rawJson), /RECEIPT_NOT_INDEPENDENT|Không được dùng chính tệp/);

  const registry = await loadVerifiedStoryBundle(rawBytes, expectedSha, issueGroups);
  assert.equal(registry.stories.length, synthetic.stories.length);
  assert.equal(registry.reviewDate, '19/12/2026');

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
    ['unknown responseRecordIndex field on request', (_, s) => { s.requests[0].responseRecordIndex = 4; }],
    ['internal auditNotes marker in text', (_, s) => { s.lead = 'Ghi chú auditNotes nội bộ'; }],
    ['bare R2 code in story copy', (_, s) => { s.nextAction = 'Thuộc nhóm R2'; }],
    ['bare D001 code in story copy', (_, s) => { s.gap = 'Xem tài liệu D013 gốc'; }],
    ['external URL in record text', (_, s) => { s.records[0].text = 'Xem tại https://example.invalid'; }],
    ['raw HTML tag in title', (_, s) => { s.title = '<b>Tiêu đề</b>'; }],
    ['out-of-range sourceIndex', (_, s) => { s.records[0].sourceIndex = 999; }],
    ['out-of-range figure recordIndex', (_, s) => { s.figures[0].recordIndex = -1; }],
    ['overlap between context and events', (_, s) => { s.context.push(s.events[0]); }],
    ['overlap between context and answerRecordIndex', (_, s) => { s.context.push(s.requests[0].answerRecordIndex); }],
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

  assert.equal(issueGroups.asOf, '15/12/2026');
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

    assert.equal(viewVi.hasStory, true);
    assert.equal(viewVi.title, storyDirect.story.title);
    assert.equal(viewEn.title, storyDirect.story.title, 'EN mode must NOT substitute legacy titleEn');
    assert.equal(anchor.title, storyDirect.story.title);
    assert.equal(anchor.titleEn, storyDirect.story.title);

    assert.deepEqual(viewVi.primaryFigure, storyDirect.primaryFigure);
    assert.deepEqual(viewEn.primaryFigure, storyDirect.primaryFigure);
    assert.deepEqual(viewVi.requestEntries, storyDirect.requestEntries);
    assert.equal(
      anchor.amount,
      `${storyDirect.primaryFigure.label}: ${storyDirect.primaryFigure.valueText}`
    );
    assert.equal(anchor.amountEn, anchor.amount, 'EN mode must NOT substitute legacy amountEn');
    assert.equal(viewVi.reviewDate, '19/12/2026');
    assert.equal(viewVi.sourceCount, storyDirect.story.sources.length);

    assert.equal(viewVi.languageNoticeNeeded, false);
    assert.equal(viewEn.languageNoticeNeeded, true);

    const deck = getRightDeck(issueGroups, catItem.rightId, overviewMetrics, registry);
    const slide4 = deck.slides.find((sl) => sl.type === 'anchors');
    const inSlide4 = slide4.anchorItems.find((a) => a.code === code);
    if (inSlide4) {
      assert.equal(inSlide4.title, storyDirect.story.title);
      assert.equal(inSlide4.amount, anchor.amount);
      assert.notEqual(inSlide4.title, catItem.title);
    }

    assert.equal(matchesPortalItemQuery(catItem, storyDirect.summary.short, registry), true);
    assert.equal(matchesPortalItemQuery(catItem, storyDirect.primaryFigure.valueText, registry), true);
    assert.equal(
      matchesPortalItemQuery(catItem, storyDirect.story.sources[0].displayName, registry),
      true
    );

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

test('ST-09: Semantic Legal Layer R3, R4, R6 — independent question/answer/delivery evidence, block missing or reused question/asOf evidence, preserve legacy unconfirmed', () => {
  const base = pickCatalogSamples();
  const registry = adaptStoryBundle(base, issueGroups);
  const richStory = registry.stories[0];

  // 1. Confirmed answer + complete delivery have 3 independent dates & records, none equal to reviewDate (19/12/2026)
  const req0 = richStory.requestEntries[0];
  assert.equal(req0.questionRecord.dateLabel, '01/12/2026');
  assert.equal(req0.answerRecord.dateLabel, '08/12/2026');
  assert.equal(req0.deliveryRecord.dateLabel, '12/12/2026');
  assert.notEqual(req0.questionRecordIndex, req0.answerRecordIndex);
  assert.notEqual(req0.questionRecordIndex, req0.deliveryRecordIndex);
  assert.notEqual(req0.answerRecord.dateLabel, richStory.reviewDate);
  assert.notEqual(req0.deliveryRecord.dateLabel, richStory.reviewDate);

  // 2. Partial answer + not_applicable delivery hides delivery and has no deliveryRecord
  const req1 = richStory.requestEntries[1];
  assert.equal(req1.answerLabel, 'Đã trả lời một phần');
  assert.equal(req1.answerRecord.dateLabel, '08/12/2026');
  assert.equal(req1.deliveryVisible, false);
  assert.equal(req1.deliveryRecord, null);

  // 3. Legacy unconfirmed compatibility: omitting answerRecordIndex & deliveryRecordIndex succeeds with null records (never falls back to questionRecord or asOf)
  const req2 = richStory.requestEntries[2];
  assert.equal(req2.answer, 'unconfirmed');
  assert.equal(req2.delivery, 'unconfirmed');
  assert.equal(req2.questionRecord.dateLabel, '01/12/2026');
  assert.equal(req2.answerRecord, null);
  assert.equal(req2.deliveryRecord, null);

  // 4. Missing answerRecordIndex on confirmed answer states -> MUST BLOCK with MISSING_ANSWER_EVIDENCE (sll.rule.responseAndDelivery)
  for (const confirmedAnswer of ['answered', 'partial', 'explicit_refusal']) {
    const candidate = structuredClone(base);
    candidate.stories[0].requests = [
      {
        question: 'Câu hỏi kiểm tra thiếu nguồn phản hồi?',
        result: ' Ghi nhận kết quả nhưng thiếu chỉ số chứng cứ.',
        answer: confirmedAnswer,
        delivery: 'not_applicable',
        recordIndex: 3
      }
    ];
    candidate.stories[0].context = [4, 5, 6];
    assert.throws(
      () => validateStoryPayload(candidate, issueGroups),
      (err) =>
        err instanceof StoryValidationError &&
        err.code === 'MISSING_ANSWER_EVIDENCE' &&
        err.ruleId === 'sll.rule.responseAndDelivery'
    );
  }

  // 5. Missing deliveryRecordIndex on confirmed delivery states -> MUST BLOCK with MISSING_DELIVERY_EVIDENCE (sll.rule.responseAndDelivery)
  for (const confirmedDelivery of ['scheduled', 'viewed', 'partial', 'complete']) {
    const candidate = structuredClone(base);
    candidate.stories[0].requests = [
      {
        question: 'Câu hỏi kiểm tra thiếu nguồn giao hồ sơ?',
        result: 'Đã ghi nhận trạng thái giao hồ sơ nhưng thiếu chỉ số chứng cứ.',
        answer: 'unconfirmed',
        delivery: confirmedDelivery,
        recordIndex: 3
      }
    ];
    candidate.stories[0].context = [4, 5, 6];
    assert.throws(
      () => validateStoryPayload(candidate, issueGroups),
      (err) =>
        err instanceof StoryValidationError &&
        err.code === 'MISSING_DELIVERY_EVIDENCE' &&
        err.ruleId === 'sll.rule.responseAndDelivery'
    );
  }

  // 6. Reusing question recordIndex for answerRecordIndex or deliveryRecordIndex -> MUST BLOCK
  {
    const candidateAns = structuredClone(base);
    candidateAns.stories[0].requests[0].answerRecordIndex = candidateAns.stories[0].requests[0].recordIndex;
    candidateAns.stories[0].context.push(4);
    assert.throws(
      () => validateStoryPayload(candidateAns, issueGroups),
      (err) =>
        err instanceof StoryValidationError &&
        err.code === 'ANSWER_USES_QUESTION_RECORD' &&
        err.ruleId === 'sll.rule.responseAndDelivery'
    );

    const candidateDel = structuredClone(base);
    candidateDel.stories[0].requests[0].deliveryRecordIndex = candidateDel.stories[0].requests[0].recordIndex;
    candidateDel.stories[0].context.push(5);
    assert.throws(
      () => validateStoryPayload(candidateDel, issueGroups),
      (err) =>
        err instanceof StoryValidationError &&
        err.code === 'DELIVERY_USES_QUESTION_RECORD' &&
        err.ruleId === 'sll.rule.responseAndDelivery'
    );
  }

  // 7. Using raw asOf ISO date as record event date -> MUST BLOCK (sll.rule.crossOutput)
  {
    const candidateAsOf = structuredClone(base);
    candidateAsOf.stories[0].records[0].dateLabel = candidateAsOf.asOf;
    assert.throws(
      () => validateStoryPayload(candidateAsOf, issueGroups),
      (err) =>
        err instanceof StoryValidationError &&
        err.code === 'EVENT_USES_AS_OF_DATE' &&
        err.ruleId === 'sll.rule.crossOutput'
    );
  }

  // 8. Defense-in-depth on resolveStoryRequests directly & Story.jsx DOM separation
  const badRawStory = structuredClone(base.stories[0]);
  delete badRawStory.requests[0].answerRecordIndex;
  assert.throws(
    () => resolveStoryRequests(badRawStory),
    (err) => err instanceof StoryValidationError && err.code === 'MISSING_ANSWER_EVIDENCE'
  );

  const storyJsx = fs.readFileSync(path.join(ROOT, 'src/components/Story.jsx'), 'utf8');
  assert.equal(storyJsx.includes('bp-status-date'), false, 'Story.jsx must not place question date inside .statuses');
  assert.ok(storyJsx.includes('data-testid="story-request-question-trace"'));
  assert.ok(storyJsx.includes('data-testid="story-outcome-answer"'));
  assert.ok(storyJsx.includes('data-testid="story-outcome-delivery"'));
  assert.ok(storyJsx.includes("'answer'") && storyJsx.includes("'delivery'") && storyJsx.includes("'question'"));
});

test('ST-10: Async bundle load guard prevents stale overwrite, stale error wipe, and post-unload resurrection', async () => {
  const guard = createAsyncLoadGuard();
  const bundleA = pickCatalogSamples();
  const bundleB = pickCatalogSamples();
  bundleB.stories = [bundleB.stories[0], bundleB.stories[1]];

  const bytesA = Buffer.from(JSON.stringify(bundleA), 'utf8');
  const shaA = createHash('sha256').update(bytesA).digest('hex');
  const bytesB = Buffer.from(JSON.stringify(bundleB), 'utf8');
  const shaB = createHash('sha256').update(bytesB).digest('hex');

  let activeRegistry = null;
  let activeError = '';

  const applyAsyncLoad = async (delayMs, rawBytes, sha) => {
    const token = guard.begin();
    activeRegistry = null;
    activeError = '';
    await new Promise((r) => setTimeout(r, delayMs));
    if (!guard.isCurrent(token)) return 'stale-before-verify';
    try {
      const reg = await loadVerifiedStoryBundle(rawBytes, sha, issueGroups);
      if (!guard.isCurrent(token)) return 'stale-after-verify';
      activeRegistry = reg;
      return 'applied';
    } catch (err) {
      if (!guard.isCurrent(token)) return 'stale-error-ignored';
      activeRegistry = null;
      activeError = err.message;
      return 'error-applied';
    }
  };

  // Case 1: Slow Bundle A (40ms) started first, fast Bundle B (5ms) started second -> Bundle B wins
  const pSlowValid = applyAsyncLoad(40, bytesA, shaA);
  await new Promise((r) => setTimeout(r, 2));
  const pFastValid = applyAsyncLoad(5, bytesB, shaB);
  const [resSlow1, resFast1] = await Promise.all([pSlowValid, pFastValid]);
  assert.equal(resFast1, 'applied');
  assert.ok(resSlow1.startsWith('stale'));
  assert.equal(activeRegistry.stories.length, 2, 'Newer Bundle B must not be overwritten by slower Bundle A');
  assert.equal(activeError, '');

  // Case 2: Slow INVALID Bundle (40ms) started first, fast VALID Bundle A (5ms) started second -> Bundle A stays intact
  const pSlowInvalid = applyAsyncLoad(40, bytesA, '0'.repeat(64));
  await new Promise((r) => setTimeout(r, 2));
  const pFastValid2 = applyAsyncLoad(5, bytesA, shaA);
  const [resSlowErr, resFast2] = await Promise.all([pSlowInvalid, pFastValid2]);
  assert.equal(resFast2, 'applied');
  assert.ok(resSlowErr.startsWith('stale'));
  assert.equal(activeRegistry.stories.length, 4, 'Superseded load error must not wipe newer valid bundle');
  assert.equal(activeError, '');

  // Case 3: In-flight load invalidated by Unload -> neither data nor error updates UI
  const pUnloaded = applyAsyncLoad(30, bytesA, shaA);
  guard.invalidate();
  activeRegistry = null;
  activeError = '';
  const resUnloaded = await pUnloaded;
  assert.ok(resUnloaded.startsWith('stale'));
  assert.equal(activeRegistry, null, 'Unloaded session must remain empty after in-flight load finishes');
  assert.equal(activeError, '');

  const appJsx = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
  assert.ok(appJsx.includes('bundleLoadGuardRef.current.begin()'));
  assert.ok(appJsx.includes('bundleLoadGuardRef.current.isCurrent(loadToken)'));
  assert.ok(appJsx.includes('bundleLoadGuardRef.current.invalidate()'));
});

test('ST-11: Full 133-code scalability (130 root + 3 child NH04A..C across R1..R5), splitFigureValue formats, and valid < / > comparisons', () => {
  // 1. Verify splitFigureValue handles numeric amounts, ratios, percentages, and prose-led values cleanly
  assert.deepEqual(splitFigureValue('702,12 triệu đồng'), {
    headline: '702,12',
    unit: 'triệu đồng',
    isNumericLead: true
  });
  assert.deepEqual(splitFigureValue('32.467/95.422 m²'), {
    headline: '32.467/95.422',
    unit: 'm²',
    isNumericLead: true
  });
  assert.deepEqual(splitFigureValue('34,02%'), {
    headline: '34,02%',
    unit: '',
    isNumericLead: true
  });
  assert.deepEqual(splitFigureValue('Chênh tổng 1.005.564 đ'), {
    headline: 'Chênh tổng 1.005.564 đ',
    unit: '',
    isNumericLead: false
  });

  // 2. Build a full-scale 133-story bundle covering every root & child code in public/data/issue-groups.json
  const catalog = buildCatalogIndex(issueGroups);
  const allStories = issueGroups.items.map((item, idx) => {
    const portalRightId = `portal.right.${item.rightId}`;
    const rightInfo = catalog.rightsByPortalId.get(portalRightId);
    const withRequests = idx % 3 !== 0;
    const figureValues = [
      `${idx + 1},50 triệu đồng`,
      '32.467/95.422 m²',
      `Chênh lệch ${(idx % 9) + 1},2 triệu đồng`,
      '34,02%'
    ];
    const records = withRequests
      ? [
          {
            sourceIndex: 0,
            pageLabel: 'Trang 1',
            dateLabel: '10/11/2026',
            text: `Giải trình đối chiếu của mã ${item.code} với tỷ lệ < 50% diện tích và chênh lệch > 1,2 điểm phần trăm.`,
            quote: false
          },
          {
            sourceIndex: 0,
            pageLabel: 'Trang 2',
            dateLabel: '15/11/2026',
            text: `Số liệu ghi nhận trên biểu mẫu đối chiếu của ${item.code}.`,
            quote: false
          },
          {
            sourceIndex: 1,
            pageLabel: 'Trang 4',
            dateLabel: '01/12/2026',
            text: `Trích nguyên văn câu hỏi đối chiếu của cư dân tại ${item.code}.`,
            quote: true
          },
          {
            sourceIndex: 1,
            pageLabel: 'Trang 7',
            dateLabel: '09/12/2026',
            text: `Phản hồi và xác nhận lịch xem chứng từ của ${item.code}.`,
            quote: false
          }
        ]
      : [
          {
            sourceIndex: 0,
            pageLabel: 'Trang 1',
            dateLabel: '10/11/2026',
            text: `Giải trình đối chiếu của mã ${item.code}.`,
            quote: false
          },
          {
            sourceIndex: 0,
            pageLabel: 'Trang 2',
            dateLabel: '15/11/2026',
            text: `Số liệu ghi nhận trên biểu mẫu đối chiếu của ${item.code}.`,
            quote: false
          }
        ];

    return {
      issueCode: item.code,
      portalRightId,
      portalRightLabel: rightInfo.portalRightLabel,
      topicLabel: `Chủ đề mở rộng ${rightInfo.portalRightLabel}`,
      short: `Mã ${item.code}`,
      title: `Hồ sơ mở rộng toàn danh mục cho mã ${item.code}`,
      lead: `Tóm tắt mở đầu kiểm thử khả năng mở rộng 133 mã cho ${item.code}.`,
      impact: `Tác động đối chiếu phạm vi < 50% và > 10% đối với ${item.code}.`,
      explainTitle: 'Nội dung đã nêu trong văn bản giải trình',
      gap: `Điểm còn thiếu chứng từ gốc của ${item.code}.`,
      nextAction: `Bước đối chiếu tiếp theo cho ${item.code}.`,
      docs: [[`Tài liệu gốc của ${item.code}`, `Câu hỏi đối chiếu chứng từ của ${item.code}?`]],
      figures: [
        {
          label: 'Số liệu trọng tâm',
          valueText: figureValues[idx % figureValues.length],
          note: `Ghi chú phạm vi của ${item.code}`,
          recordIndex: 1
        }
      ],
      requests: withRequests
        ? [
            {
              question: `Câu hỏi cư dân tại ${item.code}?`,
              result: `Kết quả đối chiếu tại ${item.code}.`,
              answer: idx % 2 === 0 ? 'answered' : 'unconfirmed',
              delivery: idx % 2 === 0 ? 'viewed' : 'not_applicable',
              recordIndex: 2,
              ...(idx % 2 === 0 ? { answerRecordIndex: 3, deliveryRecordIndex: 3 } : {})
            }
          ]
        : [],
      sources: withRequests
        ? [
            { displayName: `Thông báo kỳ rà soát (${item.code})`, docType: 'Thông báo', docDate: '10/11/2026', note: '' },
            { displayName: `Biên bản làm việc (${item.code})`, docType: 'Biên bản', docDate: '09/12/2026', note: '' }
          ]
        : [{ displayName: `Thông báo kỳ rà soát (${item.code})`, docType: 'Thông báo', docDate: '10/11/2026', note: '' }],
      records,
      events: [0],
      explained: [0],
      follow: [],
      context: withRequests && idx % 2 !== 0 ? [3] : []
    };
  });

  const fullBundle = {
    schemaVersion: STORY_SCHEMA_VERSION,
    audience: STORY_AUDIENCE,
    asOf: '2026-12-19',
    stories: allStories
  };

  const t0 = performance.now();
  const fullRegistry = adaptStoryBundle(fullBundle, issueGroups, 'b'.repeat(64));
  const elapsedMs = performance.now() - t0;

  assert.equal(fullRegistry.stories.length, 133);
  assert.ok(elapsedMs < 500, `133-story adaptation must stay fast (<500ms, got ${elapsedMs.toFixed(1)}ms)`);

  // Verify child codes NH04A, NH04B, NH04C and all 5 Slide-4 decks (20 anchor cards)
  for (const childCode of ['NH04A', 'NH04B', 'NH04C']) {
    assert.ok(getAdaptedStory(fullRegistry, childCode), `Child code ${childCode} must adapt cleanly`);
  }
  for (const grp of issueGroups.groups) {
    const deck = getRightDeck(issueGroups, grp.id, overviewMetrics, fullRegistry);
    const slide4 = deck.slides.find((s) => s.type === 'anchors');
    assert.equal(slide4.anchorItems.length, 4);
    assert.ok(slide4.anchorItems.every((a) => a.hasStory === true));
  }

  for (const item of issueGroups.items) {
    const adapted = getAdaptedStory(fullRegistry, item.code);
    const rowVi = getListItemView(item, fullRegistry, 'vi');
    const rowEn = getListItemView(item, fullRegistry, 'en');
    const anchor = getAnchorItemView(item, fullRegistry);

    assert.equal(rowVi.hasStory, true);
    assert.equal(rowEn.hasStory, true);
    assert.equal(rowVi.languageNoticeNeeded, false);
    assert.equal(rowEn.languageNoticeNeeded, true);
    assert.equal(rowEn.title, adapted.story.title, `EN mode must preserve VI Story title for ${item.code}`);
    assert.equal(rowEn.primaryFigure.valueText, adapted.primaryFigure.valueText);
    assert.equal(anchor.titleEn, adapted.story.title);
    assert.equal(anchor.amountEn, anchor.amount);
    assert.equal(matchesPortalItemQuery(item, `Hồ sơ mở rộng toàn danh mục cho mã ${item.code}`, fullRegistry), true);
  }
});

test('ST-12: Single-story 4-error collection, single root.asOf validation without date fabrication, and unconfirmed evidence contradiction checks', () => {
  // 1. Exact 4 independent errors in stories[0] reported together in one pass, each once, at exact locations
  const fourErrBundle = pickCatalogSamples();
  fourErrBundle.stories[0].requests[0].answerRecordIndex = 500;
  fourErrBundle.stories[0].requests[0].deliveryRecordIndex = 501;
  fourErrBundle.stories[0].requests[1].deliveryRecordIndex = 5; // delivery is not_applicable
  fourErrBundle.stories[0].requests[2].answer = 'nonexistent';

  const fourIssues = collectStoryContractIssues(fourErrBundle, issueGroups);
  const expectedPairs = [
    ['ANSWER_RECORD_OUT_OF_RANGE', 'stories[0].requests[0].answerRecordIndex'],
    ['DELIVERY_RECORD_OUT_OF_RANGE', 'stories[0].requests[0].deliveryRecordIndex'],
    ['INVALID_DELIVERY_EVIDENCE', 'stories[0].requests[1].deliveryRecordIndex'],
    ['INVALID_REQUEST_ANSWER', 'stories[0].requests[2].answer']
  ];
  assert.equal(
    fourIssues.length,
    4,
    `Expected exactly 4 independent errors in stories[0], got ${fourIssues.length}: ${JSON.stringify(fourIssues)}`
  );
  for (const [expCode, expLoc] of expectedPairs) {
    const matches = fourIssues.filter((x) => x.code === expCode && x.location === expLoc);
    assert.equal(matches.length, 1, `Expected exactly 1 error ${expCode} @ ${expLoc}`);
  }

  // 2. Impossible root.asOf = '2026-02-30' on 4-story bundle -> reported ONCE at root.asOf, never fabricated
  const badDateBundle = pickCatalogSamples();
  badDateBundle.asOf = '2026-02-30';
  const dateIssues = collectStoryContractIssues(badDateBundle, issueGroups);
  assert.equal(dateIssues.length, 1, `Expected exactly 1 root.asOf error, got ${dateIssues.length}`);
  assert.equal(dateIssues[0].code, 'INVALID_CALENDAR_DATE');
  assert.equal(dateIssues[0].location, 'root.asOf');

  // 3. Unconfirmed answer/delivery carrying non-null record indices -> rejected by BOTH collectStoryContractIssues and resolveStoryRequests
  const unconfirmedContradiction = pickCatalogSamples();
  unconfirmedContradiction.stories[0].requests[2].answerRecordIndex = 4;
  unconfirmedContradiction.stories[0].requests[2].deliveryRecordIndex = 5;

  const uncIssues = collectStoryContractIssues(unconfirmedContradiction, issueGroups);
  assert.equal(
    uncIssues.filter((x) => x.code === 'UNCONFIRMED_ANSWER_HAS_EVIDENCE' && x.location === 'stories[0].requests[2].answerRecordIndex').length,
    1
  );
  assert.equal(
    uncIssues.filter((x) => x.code === 'UNCONFIRMED_DELIVERY_HAS_EVIDENCE' && x.location === 'stories[0].requests[2].deliveryRecordIndex').length,
    1
  );
  assert.throws(() => validateStoryPayload(unconfirmedContradiction, issueGroups), StoryValidationError);
  assert.throws(() => resolveStoryRequests(unconfirmedContradiction.stories[0]), StoryValidationError);

  // 4. Legacy compatibility: unconfirmed with explicit null OR omitted indices passes and exposes null records
  const unconfirmedNull = pickCatalogSamples();
  unconfirmedNull.stories[0].requests[2].answerRecordIndex = null;
  unconfirmedNull.stories[0].requests[2].deliveryRecordIndex = null;
  assert.equal(collectStoryContractIssues(unconfirmedNull, issueGroups).length, 0);
  const adaptedNull = adaptStoryBundle(unconfirmedNull, issueGroups);
  const reqNull = adaptedNull.stories[0].requestEntries[2];
  assert.equal(reqNull.answer, 'unconfirmed');
  assert.equal(reqNull.delivery, 'unconfirmed');
  assert.equal(reqNull.answerRecord, null);
  assert.equal(reqNull.deliveryRecord, null);

  // 5. Separate delivery status statistics: scheduled and viewed are NEVER counted as partial/complete delivery
  const stats = summarizeStoryRequestStatuses([
    { answer: 'answered', delivery: 'scheduled' },
    { answer: 'partial', delivery: 'viewed' },
    { answer: 'partial', delivery: 'partial' },
    { answer: 'answered', delivery: 'complete' },
    { answer: 'unconfirmed', delivery: 'unconfirmed' },
    { answer: 'explicit_refusal', delivery: 'not_applicable' }
  ]);
  assert.equal(stats.totalRequests, 6);
  assert.equal(stats.confirmedAnswers, 5);
  assert.deepEqual(stats.deliveries, {
    scheduled: 1,
    viewed: 1,
    partial: 1,
    complete: 1,
    unconfirmed: 1,
    not_applicable: 1
  });
});

test('ST-13: scripts/verify-story-contract.mjs protects input/receipt/existing reports against overwrite and strips private content from stdout & stderr', () => {
  const sentinelDir = 'SENTINEL_DIR_551199';
  const sentinelAmt = '987,65 triệu đồng SENTINEL_AMT_998123';
  const sentinelNote = 'Ghi chú mẫu SENTINEL_NOTE_774411';
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `${sentinelDir}-`));
  try {
    const validBundle = pickCatalogSamples();
    validBundle.stories[0].figures[0].valueText = sentinelAmt;
    validBundle.stories[0].figures[0].note = sentinelNote;
    const targetCode = validBundle.stories[0].issueCode;
    const validRaw = JSON.stringify(validBundle, null, 2);
    const validPath = path.join(tmpDir, 'ownerPreview_valid.json');
    const receiptPath = path.join(tmpDir, 'ownerPreview_valid.sha256');
    const validSha = createHash('sha256').update(Buffer.from(validRaw, 'utf8')).digest('hex');
    const receiptRaw = `${validSha}  ownerPreview_valid.json\n`;
    fs.writeFileSync(validPath, validRaw, 'utf8');
    fs.writeFileSync(receiptPath, receiptRaw, 'utf8');

    // 1. Refuse overwriting --input when --json points to --input (byte-for-byte unchanged)
    assert.throws(
      () =>
        execFileSync(
          'node',
          ['scripts/verify-story-contract.mjs', '--input', validPath, '--sha256', receiptPath, '--json', validPath],
          { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' }
        ),
      (err) => {
        const stderr = String(err.stderr || '');
        return stderr.includes('chưa tạo báo cáo') && !stderr.includes(sentinelDir);
      }
    );
    assert.equal(fs.readFileSync(validPath, 'utf8'), validRaw, '--input file must remain byte-for-byte intact');

    // 2. Refuse overwriting --sha256 receipt file when --json points to receiptPath
    assert.throws(
      () =>
        execFileSync(
          'node',
          ['scripts/verify-story-contract.mjs', '--input', validPath, '--sha256', receiptPath, '--json', receiptPath],
          { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' }
        ),
      (err) => String(err.stderr || '').includes('chưa tạo báo cáo')
    );
    assert.equal(fs.readFileSync(receiptPath, 'utf8'), receiptRaw, 'receipt file must remain byte-for-byte intact');

    // 3. Valid run to fresh --json report: stdout has NO sentinel amount/note/code/path, and report separates scheduled/viewed/partial/complete
    const reportPath = path.join(tmpDir, 'fresh_report.json');
    const okStdout = execFileSync(
      'node',
      ['scripts/verify-story-contract.mjs', '--input', validPath, '--sha256', receiptPath, '--json', reportPath],
      { cwd: ROOT, encoding: 'utf8' }
    );
    assert.ok(okStdout.includes('[PASS] Hợp đồng bplus.private.1 hợp lệ'));
    assert.ok(okStdout.includes('delivery(scheduled=1, viewed=0, partial=0, complete=1'));
    assert.equal(okStdout.includes(sentinelAmt), false, 'stdout must not leak private amount');
    assert.equal(okStdout.includes(sentinelNote), false, 'stdout must not leak private note');
    assert.equal(okStdout.includes(sentinelDir), false, 'stdout must not leak private path');
    assert.equal(okStdout.includes(targetCode), false, 'stdout must not leak private issueCode');

    const reportRawBefore = fs.readFileSync(reportPath, 'utf8');
    const reportObj = JSON.parse(reportRawBefore);
    assert.equal(reportObj.ok, true);
    assert.equal(reportObj.storyCount, 4);
    assert.equal('confirmedDeliveries' in reportObj.stories[2], false, 'scheduled must not be reported as confirmedDeliveries');
    assert.equal(reportObj.stories[2].deliveries.scheduled, 1);
    assert.equal(reportObj.stories[2].deliveries.complete, 0);
    assert.equal(reportObj.stories[2].deliveries.partial, 0);

    // 4. Re-running with bad SHA-256 pointing to existing reportPath MUST refuse overwrite and state no report was created
    assert.throws(
      () =>
        execFileSync(
          'node',
          ['scripts/verify-story-contract.mjs', '--input', validPath, '--sha256', '0'.repeat(64), '--json', reportPath],
          { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' }
        ),
      (err) => {
        const stderr = String(err.stderr || '');
        return stderr.includes('từ chối ghi đè') && stderr.includes('chưa tạo báo cáo') && !stderr.includes(sentinelDir);
      }
    );
    assert.equal(fs.readFileSync(reportPath, 'utf8'), reportRawBefore, 'existing report must remain untouched');

    // 5. Invalid bundle (4 errors on stories[0]): stderr prints ONLY error codes & locations (zero sentinel values/paths) and writes fail report to a fresh file
    const brokenBundle = structuredClone(validBundle);
    brokenBundle.stories[0].requests[0].answerRecordIndex = 500;
    brokenBundle.stories[0].requests[0].deliveryRecordIndex = 501;
    brokenBundle.stories[0].requests[1].deliveryRecordIndex = 5;
    brokenBundle.stories[0].requests[2].answer = 'SENTINEL_BAD_VAL_332211';
    const brokenRaw = JSON.stringify(brokenBundle, null, 2);
    const brokenPath = path.join(tmpDir, 'broken_ownerPreview.json');
    const brokenSha = createHash('sha256').update(Buffer.from(brokenRaw, 'utf8')).digest('hex');
    const failReportPath = path.join(tmpDir, 'fail_report.json');
    fs.writeFileSync(brokenPath, brokenRaw, 'utf8');

    assert.throws(
      () =>
        execFileSync(
          'node',
          ['scripts/verify-story-contract.mjs', '--input', brokenPath, '--sha256', brokenSha, '--json', failReportPath],
          { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' }
        ),
      (err) => {
        const stderr = String(err.stderr || '');
        return (
          stderr.includes('ANSWER_RECORD_OUT_OF_RANGE') &&
          stderr.includes('DELIVERY_RECORD_OUT_OF_RANGE') &&
          stderr.includes('INVALID_DELIVERY_EVIDENCE') &&
          stderr.includes('INVALID_REQUEST_ANSWER') &&
          !stderr.includes('SENTINEL_BAD_VAL_332211') &&
          !stderr.includes(sentinelAmt) &&
          !stderr.includes(sentinelNote) &&
          !stderr.includes(sentinelDir) &&
          !stderr.includes(targetCode)
        );
      }
    );
    const failReportObj = JSON.parse(fs.readFileSync(failReportPath, 'utf8'));
    assert.equal(failReportObj.ok, false);
    assert.equal(failReportObj.issueCount, 4);

    // 6. Symlink pointing into repo is rejected for --json
    const linkIntoRepo = path.join(tmpDir, 'link_repo');
    fs.symlinkSync(ROOT, linkIntoRepo);
    const targetViaSymlink = path.join(linkIntoRepo, 'should_not_exist.json');
    assert.throws(
      () =>
        execFileSync(
          'node',
          ['scripts/verify-story-contract.mjs', '--input', validPath, '--sha256', receiptPath, '--json', targetViaSymlink],
          { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' }
        ),
      (err) => String(err.stderr || '').includes('chưa tạo báo cáo')
    );
    assert.equal(fs.existsSync(path.join(ROOT, 'should_not_exist.json')), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('ST-13B: Path containment rejects ..-prefixed repo subdirs, symlinks, parent-is-file, and directory inputs without leaking private paths or raw Node errors', () => {
  // 1. Full path-segment containment rule (shared by CLI and ST-14)
  const fakeRoot = '/sample/portal';
  const insideCases = [
    '/sample/portal',
    '/sample/portal/report.json',
    '/sample/portal/..draft/report.json',
    '/sample/portal/..draft',
    '/sample/portal/.../report.json',
    '/sample/portal/.hidden/report.json',
    '/sample/portal/sub/..draft/report.json'
  ];
  for (const candidate of insideCases) {
    assert.equal(
      isOutsideDir(candidate, fakeRoot),
      false,
      `Path inside repo must be rejected: ${candidate}`
    );
  }
  const outsideCases = [
    '/sample/portal-other/report.json',
    '/sample/portal/..',
    '/sample/outside/report.json',
    '/tmp/report.json'
  ];
  for (const candidate of outsideCases) {
    assert.equal(
      isOutsideDir(candidate, fakeRoot),
      true,
      `Path outside repo must be allowed: ${candidate}`
    );
  }
  assert.equal(isPathOutsideRepo(path.join(ROOT, '..draft', 'report.json')), false);

  // 2. CLI integration checks using synthetic sentinel paths
  const sentinelRoot = 'SENTINEL_FS_ROOT_4409';
  const sentinelParentFile = 'SENTINEL_PARENT_FILE_8822';
  const sentinelInputDir = 'SENTINEL_INPUT_DIR_6611';
  const sentinelReceiptDir = 'SENTINEL_RECEIPT_DIR_7722';
  const sentinelLink = 'SENTINEL_SYMLINK_3318';
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `${sentinelRoot}-`));

  function runCliExpectFail(args, { code, flag, forbiddenTokens }) {
    let caught = null;
    try {
      execFileSync('node', ['scripts/verify-story-contract.mjs', ...args], {
        cwd: ROOT,
        encoding: 'utf8',
        stdio: 'pipe'
      });
    } catch (err) {
      caught = err;
    }
    assert.ok(caught, `Expected CLI to fail for args: ${args.join(' ')}`);
    const stdout = String(caught.stdout || '');
    const stderr = String(caught.stderr || '');
    assert.equal(stdout.trim(), '', `stdout must stay empty on CLI error (got: ${stdout})`);
    assert.ok(stderr.includes(code), `stderr must include error code ${code} (got: ${stderr})`);
    assert.ok(stderr.includes(flag), `stderr must include parameter name ${flag} (got: ${stderr})`);
    assert.ok(
      stderr.includes('chưa tạo báo cáo'),
      `stderr must state no report was created (got: ${stderr})`
    );
    const rawSystemMarkers = [
      'Error:',
      'node:fs',
      'node:internal',
      'illegal operation on a directory',
      'file already exists',
      'not a directory',
      'at Object.'
    ];
    for (const marker of [...forbiddenTokens, ...rawSystemMarkers]) {
      assert.equal(stdout.includes(marker), false, `stdout must not leak "${marker}"`);
      assert.equal(stderr.includes(marker), false, `stderr must not leak "${marker}"`);
    }
  }

  try {
    const validBundle = pickCatalogSamples();
    const validRaw = JSON.stringify(validBundle, null, 2);
    const validPath = path.join(tmpDir, 'valid_ownerPreview.json');
    const validSha = createHash('sha256').update(Buffer.from(validRaw, 'utf8')).digest('hex');
    const receiptPath = path.join(tmpDir, 'valid_ownerPreview.sha256');
    fs.writeFileSync(validPath, validRaw, 'utf8');
    fs.writeFileSync(receiptPath, `${validSha}  valid_ownerPreview.json\n`, 'utf8');

    const forbiddenBase = [
      sentinelRoot,
      sentinelParentFile,
      sentinelInputDir,
      sentinelReceiptDir,
      sentinelLink,
      tmpDir
    ];

    // 2a. Reject ..draft inside repo for --json, --input, and --sha256
    const dotDraftReport = path.join(ROOT, '..draft', 'report.json');
    runCliExpectFail(['--input', validPath, '--sha256', receiptPath, '--json', dotDraftReport], {
      code: 'PATH_INSIDE_REPO',
      flag: '--json',
      forbiddenTokens: [...forbiddenBase, '..draft']
    });
    assert.equal(fs.existsSync(path.join(ROOT, '..draft')), false, '..draft must never be created in repo');

    const dotDraftInput = path.join(ROOT, '..draft', 'input.json');
    runCliExpectFail(['--input', dotDraftInput, '--sha256', receiptPath], {
      code: 'PATH_INSIDE_REPO',
      flag: '--input',
      forbiddenTokens: [...forbiddenBase, '..draft']
    });

    const dotDraftReceipt = path.join(ROOT, '..draft', 'receipt.sha256');
    runCliExpectFail(['--input', validPath, '--sha256', dotDraftReceipt], {
      code: 'PATH_INSIDE_REPO',
      flag: '--sha256',
      forbiddenTokens: [...forbiddenBase, '..draft']
    });

    // 2b. Reject symlinks pointing into repo for --json (..draft), --input, and --sha256
    const linkToRepo = path.join(tmpDir, `${sentinelLink}_repo`);
    fs.symlinkSync(ROOT, linkToRepo);
    runCliExpectFail(
      ['--input', validPath, '--sha256', receiptPath, '--json', path.join(linkToRepo, '..draft', 'out.json')],
      {
        code: 'PATH_INSIDE_REPO',
        flag: '--json',
        forbiddenTokens: [...forbiddenBase, '..draft']
      }
    );
    assert.equal(fs.existsSync(path.join(ROOT, '..draft')), false);

    const linkToRepoFile = path.join(tmpDir, `${sentinelLink}_pkg.json`);
    fs.symlinkSync(path.join(ROOT, 'package.json'), linkToRepoFile);
    runCliExpectFail(['--input', linkToRepoFile, '--sha256', receiptPath], {
      code: 'PATH_INSIDE_REPO',
      flag: '--input',
      forbiddenTokens: [...forbiddenBase, 'package.json']
    });
    runCliExpectFail(['--input', validPath, '--sha256', linkToRepoFile], {
      code: 'PATH_INSIDE_REPO',
      flag: '--sha256',
      forbiddenTokens: [...forbiddenBase, 'package.json']
    });

    // 2c. Parent directory of --json is an existing regular file (direct and nested)
    const parentAsFile = path.join(tmpDir, sentinelParentFile);
    const parentSentinelContent = 'ORIGINAL_PARENT_FILE_BYTES_12345';
    fs.writeFileSync(parentAsFile, parentSentinelContent, 'utf8');

    runCliExpectFail(
      ['--input', validPath, '--sha256', receiptPath, '--json', path.join(parentAsFile, 'report.json')],
      {
        code: 'ENOTDIR',
        flag: '--json',
        forbiddenTokens: forbiddenBase
      }
    );
    runCliExpectFail(
      ['--input', validPath, '--sha256', receiptPath, '--json', path.join(parentAsFile, 'nested', 'report.json')],
      {
        code: 'ENOTDIR',
        flag: '--json',
        forbiddenTokens: forbiddenBase
      }
    );
    assert.equal(
      fs.readFileSync(parentAsFile, 'utf8'),
      parentSentinelContent,
      'Parent file must remain byte-for-byte intact'
    );

    // 2d. --input and --sha256 pointing to directories instead of files
    const inputAsDir = path.join(tmpDir, sentinelInputDir);
    fs.mkdirSync(inputAsDir);
    runCliExpectFail(['--input', inputAsDir, '--sha256', receiptPath], {
      code: 'EISDIR',
      flag: '--input',
      forbiddenTokens: forbiddenBase
    });

    const receiptAsDir = path.join(tmpDir, sentinelReceiptDir);
    fs.mkdirSync(receiptAsDir);
    runCliExpectFail(['--input', validPath, '--sha256', receiptAsDir], {
      code: 'EISDIR',
      flag: '--sha256',
      forbiddenTokens: forbiddenBase
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

if (!process.env.ST14_CHILD_TEST) {
  test('ST-13C: ST-14 reports only error codes and standard locations across missing file, directory, extra fields, and valid bundle without leaking private paths or values', () => {
    const sentinelRoot = 'SENTINEL_ST14_ROOT_9012';
    const sentinelMissing = 'SENTINEL_ST14_MISSING_4419.json';
    const sentinelInputDir = 'SENTINEL_ST14_INPUT_DIR_5518';
    const sentinelReceiptDir = 'SENTINEL_ST14_RECEIPT_DIR_6617';
    const sentinelExtraRootField = 'FAKE_FIELD_TEST';
    const sentinelExtraStoryField = 'FAKE_STORY_FIELD_TEST';
    const sentinelAmt = '555,44 triệu đồng SENTINEL_ST14_AMT_8821';
    const sentinelNote = 'Ghi chú riêng SENTINEL_ST14_NOTE_7731';
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `${sentinelRoot}-`));

    function runSt14(envOverrides) {
      const childEnv = { ...process.env, ST14_CHILD_TEST: '1', ...envOverrides };
      delete childEnv.NODE_TEST_CONTEXT;
      try {
        const stdout = execFileSync(
          'node',
          ['--test', '--test-reporter=tap', '--test-name-pattern=ST-14:', 'scripts/test-story-integration.mjs'],
          {
            cwd: ROOT,
            encoding: 'utf8',
            stdio: 'pipe',
            env: childEnv
          }
        );
        return { ok: true, stdout: String(stdout || ''), stderr: '' };
      } catch (err) {
        return {
          ok: false,
          stdout: String(err.stdout || ''),
          stderr: String(err.stderr || '')
        };
      }
    }

    const forbiddenBase = [
      sentinelRoot,
      sentinelMissing,
      sentinelInputDir,
      sentinelReceiptDir,
      sentinelExtraRootField,
      sentinelExtraStoryField,
      sentinelAmt,
      sentinelNote,
      tmpDir,
      'no such file or directory',
      'illegal operation on a directory',
      'dư/riêng tư'
    ];

    function assertNoLeaks(result, extraForbidden = []) {
      const combined = `${result.stdout}\n${result.stderr}`;
      for (const token of [...forbiddenBase, ...extraForbidden]) {
        assert.equal(result.stdout.includes(token), false, `ST-14 stdout must not leak "${token}"`);
        assert.equal(result.stderr.includes(token), false, `ST-14 stderr must not leak "${token}"`);
      }
      assert.equal(combined.includes('ENOENT:'), false, 'ST-14 must not leak raw Node ENOENT message');
      assert.equal(combined.includes('EISDIR:'), false, 'ST-14 must not leak raw Node EISDIR message');
    }

    try {
      const validBundle = pickCatalogSamples();
      validBundle.stories[0].figures[0].valueText = sentinelAmt;
      validBundle.stories[0].figures[0].note = sentinelNote;
      const targetCode = validBundle.stories[0].issueCode;
      const validRaw = JSON.stringify(validBundle, null, 2);
      const validPath = path.join(tmpDir, 'valid_bundle.json');
      const validSha = createHash('sha256').update(Buffer.from(validRaw, 'utf8')).digest('hex');
      const validReceiptPath = path.join(tmpDir, 'valid_bundle.sha256');
      fs.writeFileSync(validPath, validRaw, 'utf8');
      fs.writeFileSync(validReceiptPath, `${validSha}  valid_bundle.json\n`, 'utf8');

      // 1. Missing input file (ENOENT) -> fails with code + location, zero path leak
      const missingRes = runSt14({
        PRIVATE_INPUT: path.join(tmpDir, sentinelMissing),
        PRIVATE_SHA256: validReceiptPath
      });
      assert.equal(missingRes.ok, false, 'ST-14 must fail on missing PRIVATE_INPUT');
      assert.ok(
        `${missingRes.stdout}\n${missingRes.stderr}`.includes('ST14_FAILED: ENOENT @ PRIVATE_INPUT'),
        'ST-14 must report sanitized ENOENT @ PRIVATE_INPUT'
      );
      assertNoLeaks(missingRes, [targetCode]);

      // 2. Directory passed as PRIVATE_INPUT and PRIVATE_SHA256 (EISDIR) -> fails cleanly, zero path leak
      const inputDir = path.join(tmpDir, sentinelInputDir);
      fs.mkdirSync(inputDir);
      const inputDirRes = runSt14({
        PRIVATE_INPUT: inputDir,
        PRIVATE_SHA256: validReceiptPath
      });
      assert.equal(inputDirRes.ok, false, 'ST-14 must fail when PRIVATE_INPUT is a directory');
      assert.ok(
        `${inputDirRes.stdout}\n${inputDirRes.stderr}`.includes('ST14_FAILED: EISDIR @ PRIVATE_INPUT'),
        'ST-14 must report sanitized EISDIR @ PRIVATE_INPUT'
      );
      assertNoLeaks(inputDirRes, [targetCode]);

      const receiptDir = path.join(tmpDir, sentinelReceiptDir);
      fs.mkdirSync(receiptDir);
      const receiptDirRes = runSt14({
        PRIVATE_INPUT: validPath,
        PRIVATE_SHA256: receiptDir
      });
      assert.equal(receiptDirRes.ok, false, 'ST-14 must fail when PRIVATE_SHA256 is a directory');
      assert.ok(
        `${receiptDirRes.stdout}\n${receiptDirRes.stderr}`.includes('ST14_FAILED: EISDIR @ PRIVATE_SHA256'),
        'ST-14 must report sanitized EISDIR @ PRIVATE_SHA256'
      );
      assertNoLeaks(receiptDirRes, [targetCode]);

      // 3. Extra unknown fields with matching SHA-256 -> fails with SHAPE_MISMATCH @ root / stories[0], zero field-name leak
      const extraBundle = structuredClone(validBundle);
      extraBundle[sentinelExtraRootField] = 'private_val';
      extraBundle.stories[0][sentinelExtraStoryField] = 'private_story_val';
      const extraRaw = JSON.stringify(extraBundle, null, 2);
      const extraPath = path.join(tmpDir, 'extra_field_bundle.json');
      const extraSha = createHash('sha256').update(Buffer.from(extraRaw, 'utf8')).digest('hex');
      const extraReceiptPath = path.join(tmpDir, 'extra_field_bundle.sha256');
      fs.writeFileSync(extraPath, extraRaw, 'utf8');
      fs.writeFileSync(extraReceiptPath, `${extraSha}  extra_field_bundle.json\n`, 'utf8');

      const extraRes = runSt14({
        PRIVATE_INPUT: extraPath,
        PRIVATE_SHA256: extraReceiptPath
      });
      assert.equal(extraRes.ok, false, 'ST-14 must fail on extra unknown fields');
      const extraOutput = `${extraRes.stdout}\n${extraRes.stderr}`;
      assert.ok(extraOutput.includes('SHAPE_MISMATCH @ root'), 'ST-14 must report SHAPE_MISMATCH @ root');
      assert.ok(extraOutput.includes('SHAPE_MISMATCH @ stories[0]'), 'ST-14 must report SHAPE_MISMATCH @ stories[0]');
      assertNoLeaks(extraRes, [targetCode, 'private_val', 'private_story_val']);

      // 4. Repo ..draft path -> fails with PATH_INSIDE_REPO @ PRIVATE_INPUT, zero path leak
      const insideRes = runSt14({
        PRIVATE_INPUT: path.join(ROOT, '..draft', 'fake.json'),
        PRIVATE_SHA256: validReceiptPath
      });
      assert.equal(insideRes.ok, false, 'ST-14 must fail on ..draft inside repo');
      assert.ok(
        `${insideRes.stdout}\n${insideRes.stderr}`.includes('ST14_FAILED: PATH_INSIDE_REPO @ PRIVATE_INPUT')
      );
      assertNoLeaks(insideRes, ['..draft', targetCode]);

      // 5. Valid bundle + matching receipt -> passes cleanly with zero private leaks
      const validRes = runSt14({
        PRIVATE_INPUT: validPath,
        PRIVATE_SHA256: validReceiptPath
      });
      assert.equal(validRes.ok, true, `ST-14 must pass on valid synthetic bundle (stderr: ${validRes.stderr})`);
      assert.ok(validRes.stdout.includes('ok 1 - ST-14:'), 'ST-14 must have executed and passed');
      assertNoLeaks(validRes, [targetCode]);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
}

if (process.env.PRIVATE_INPUT) {
  test('ST-14: External PRIVATE_INPUT + PRIVATE_SHA256 verification outside repository', async () => {
    function failSt14(code, location = '') {
      const safeCode = typeof code === 'string' && code ? code : 'ST14_ERROR';
      const locSuffix = location ? ` @ ${location}` : '';
      assert.fail(`ST14_FAILED: ${safeCode}${locSuffix}`);
    }

    function readExternalFileForSt14(rawPath, envName, encoding) {
      const absPath = path.resolve(rawPath);
      if (!isPathOutsideRepo(absPath)) {
        failSt14('PATH_INSIDE_REPO', envName);
      }
      try {
        fs.lstatSync(absPath);
      } catch (err) {
        failSt14(err?.code || 'LSTAT_FAILED', envName);
      }
      let realPath = '';
      try {
        realPath = fs.realpathSync(absPath);
      } catch (err) {
        failSt14(err?.code || 'REALPATH_FAILED', envName);
      }
      if (!isPathOutsideRepo(realPath)) {
        failSt14('PATH_INSIDE_REPO', envName);
      }
      let stat;
      try {
        stat = fs.statSync(realPath);
      } catch (err) {
        failSt14(err?.code || 'STAT_FAILED', envName);
      }
      if (stat.isDirectory()) {
        failSt14('EISDIR', envName);
      }
      if (!stat.isFile()) {
        failSt14('INVALID_FILE_TYPE', envName);
      }
      try {
        return encoding ? fs.readFileSync(realPath, encoding) : fs.readFileSync(realPath);
      } catch (err) {
        failSt14(err?.code || 'READ_FAILED', envName);
      }
    }

    const rawBytes = readExternalFileForSt14(process.env.PRIVATE_INPUT, 'PRIVATE_INPUT');

    const receiptArg = String(process.env.PRIVATE_SHA256 || '');
    if (!receiptArg.trim()) {
      failSt14('RECEIPT_MISSING', 'PRIVATE_SHA256');
    }
    let receiptText = receiptArg;
    if (!/^[a-f0-9]{64}$/i.test(receiptArg.trim())) {
      const absReceipt = path.resolve(receiptArg);
      let receiptLstatExists = false;
      let receiptLstatError = null;
      try {
        fs.lstatSync(absReceipt);
        receiptLstatExists = true;
      } catch (err) {
        if (err?.code !== 'ENOENT') {
          receiptLstatError = err?.code || 'LSTAT_FAILED';
        }
      }
      const looksLikePath =
        receiptArg.includes(path.sep) ||
        receiptArg.includes('/') ||
        receiptArg.startsWith('.');
      if (receiptLstatExists || receiptLstatError || looksLikePath) {
        receiptText = readExternalFileForSt14(receiptArg, 'PRIVATE_SHA256', 'utf8');
      }
    }

    let expectedSha = '';
    try {
      expectedSha = parseReceiptSha256(receiptText);
    } catch (err) {
      failSt14(err?.code || 'RECEIPT_INVALID', 'PRIVATE_SHA256');
    }

    let actualSha = '';
    try {
      actualSha = await computeBytesSha256(rawBytes);
    } catch (err) {
      failSt14(err?.code || 'SHA256_COMPUTE_FAILED', 'PRIVATE_INPUT');
    }
    if (actualSha !== expectedSha) {
      failSt14('SHA256_MISMATCH', 'PRIVATE_INPUT');
    }

    let payload = null;
    try {
      payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(rawBytes));
    } catch {
      failSt14('JSON_PARSE_ERROR', 'PRIVATE_INPUT');
    }

    const contractIssues = collectStoryContractIssues(payload, issueGroups);
    if (contractIssues.length > 0) {
      const summary = contractIssues
        .map((item) => {
          const ruleTag = item.ruleId ? ` [${item.ruleId}]` : '';
          const locTag = item.location ? ` @ ${item.location}` : '';
          return `${item.code}${ruleTag}${locTag}`;
        })
        .join('; ');
      assert.fail(`ST14_CONTRACT_FAILED (${contractIssues.length}): ${summary}`);
    }

    let registry = null;
    try {
      registry = adaptStoryBundle(payload, issueGroups, actualSha);
    } catch (err) {
      failSt14(err?.code || 'ADAPT_FAILED', err?.location || 'root');
    }

    if (!registry || registry.stories.length < 1) {
      failSt14('EMPTY_STORIES', 'root.stories');
    }
    registry.stories.forEach((st, sIdx) => {
      const baseLoc = `stories[${sIdx}]`;
      const catItem = issueGroups.items.find((it) => it.code === st.issueCode);
      if (!catItem) {
        failSt14('UNKNOWN_CATALOG_CODE', `${baseLoc}.issueCode`);
      }
      const listVi = getListItemView(catItem, registry, 'vi');
      const listEn = getListItemView(catItem, registry, 'en');
      const anchor = getAnchorItemView(catItem, registry);
      if (listVi.title !== st.story.title) {
        failSt14('LIST_VI_TITLE_MISMATCH', `${baseLoc}.title`);
      }
      if (listEn.title !== st.story.title) {
        failSt14('LIST_EN_TITLE_MISMATCH', `${baseLoc}.title`);
      }
      if (anchor.title !== st.story.title) {
        failSt14('ANCHOR_TITLE_MISMATCH', `${baseLoc}.title`);
      }
      st.requestEntries.forEach((reqEntry, rIdx) => {
        const reqLoc = `${baseLoc}.requests[${rIdx}]`;
        if (reqEntry.answer !== 'unconfirmed') {
          if (!reqEntry.answerRecord) {
            failSt14('MISSING_ANSWER_EVIDENCE', `${reqLoc}.answerRecordIndex`);
          }
          if (reqEntry.answerRecordIndex === reqEntry.questionRecordIndex) {
            failSt14('ANSWER_REUSES_QUESTION_RECORD', `${reqLoc}.answerRecordIndex`);
          }
        } else if (reqEntry.answerRecord !== null) {
          failSt14('UNCONFIRMED_ANSWER_HAS_EVIDENCE', `${reqLoc}.answerRecordIndex`);
        }
        if (reqEntry.delivery !== 'not_applicable' && reqEntry.delivery !== 'unconfirmed') {
          if (!reqEntry.deliveryRecord) {
            failSt14('MISSING_DELIVERY_EVIDENCE', `${reqLoc}.deliveryRecordIndex`);
          }
          if (reqEntry.deliveryRecordIndex === reqEntry.questionRecordIndex) {
            failSt14('DELIVERY_REUSES_QUESTION_RECORD', `${reqLoc}.deliveryRecordIndex`);
          }
        } else if (reqEntry.deliveryRecord !== null) {
          failSt14('UNCONFIRMED_DELIVERY_HAS_EVIDENCE', `${reqLoc}.deliveryRecordIndex`);
        }
      });
    });
  });
}

test('ST-15: candidate catalog and independent pilot/story scopes must match exactly', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'private-st15-'));
  try {
    const input = path.join(dir, 'bundle.json');
    const catalog = path.join(dir, 'catalog.json');
    const scope = path.join(dir, 'scope.json');
    const report = path.join(dir, 'result.json');
    const sample = pickCatalogSamples();
    const target = structuredClone(issueGroups);
    const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    fs.writeFileSync(input, JSON.stringify(sample));
    fs.writeFileSync(catalog, JSON.stringify(target));
    const expected = {
      catalogSha256: digest(catalog),
      pilotCopyCodes: [...target.publishGateSummary.pilotCopyCodes].reverse(),
      storyCodes: sample.stories.map(s => s.issueCode).reverse()
    };
    const args = ['scripts/verify-story-contract.mjs', '--input', input, '--sha256', digest(input)];
    const run = (...extra) => execFileSync(process.execPath, [...args, ...extra],
      { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' });
    const pair = ['--catalog', catalog, '--scope', scope];
    const blocked = (code, ...flags) => assert.throws(() => run(...flags), err => {
      const log = String(err.stdout) + String(err.stderr);
      return err.status !== 0 && log.includes(code) && !log.includes(dir) && !log.includes('PRIVATE_SENTINEL');
    });
    fs.writeFileSync(scope, JSON.stringify(expected));
    assert.match(run(), /catalog=repository/);
    assert.match(run(...pair, '--json', report), /catalog=candidate/);
    assert.equal(JSON.parse(fs.readFileSync(report)).catalogSha256, expected.catalogSha256);
    blocked('INCOMPLETE_SCOPE', '--catalog', catalog);
    blocked('INCOMPLETE_SCOPE', '--scope', scope);
    blocked('INVALID_ARGUMENT', '--catlog', catalog);
    blocked('PATH_INSIDE_REPO', '--catalog', 'public/data/issue-groups.json', '--scope', scope);
    for (const [field, error] of [['pilotCopyCodes', 'PILOT_SCOPE_MISMATCH'], ['storyCodes', 'STORY_SCOPE_MISMATCH']]) {
      const other = target.items.find(item => !expected[field].includes(item.code)).code;
      for (const replacement of [other, expected[field][1]]) {
        fs.writeFileSync(scope, JSON.stringify({ ...expected, [field]: [replacement, ...expected[field].slice(1)] }));
        blocked(error, ...pair);
      }
    }
    fs.writeFileSync(scope, JSON.stringify(expected));
    const group = target.groups.find(g => 'portal.right.' + g.id === sample.stories[0].portalRightId);
    group.shortVi = 'PRIVATE_SENTINEL';
    fs.writeFileSync(catalog, JSON.stringify(target));
    blocked('CATALOG_SHA256_MISMATCH', ...pair);
    fs.writeFileSync(scope, JSON.stringify({ ...expected, catalogSha256: digest(catalog) }));
    blocked('RIGHT_LABEL_MISMATCH', ...pair);
    target.groups.push(group);
    fs.writeFileSync(catalog, JSON.stringify(target));
    fs.writeFileSync(scope, JSON.stringify({ ...expected, catalogSha256: digest(catalog) }));
    blocked('INVALID_CATALOG', ...pair);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('ST-16: FE-01 semantic date & sequence validation (errors 1-4 positive & negative controls)', () => {
  const makeStoryBundle = () => {
    const bundle = pickCatalogSamples();
    bundle.asOf = '2026-12-15';
    const story = bundle.stories[0];
    story.sources = [story.sources[0]];
    story.sources[0].docDate = '10/12/2026';
    story.records = [
      { dateLabel: '10/12/2026', pageLabel: 'Tr. 1', quote: true, sourceIndex: 0, text: 'Câu hỏi gửi ngày 10/12/2026.' },
      { dateLabel: '12/12/2026', pageLabel: 'Tr. 2', quote: false, sourceIndex: 0, text: 'Phản hồi nhận ngày 12/12/2026.' },
      { dateLabel: '14/12/2026', pageLabel: 'Tr. 3', quote: false, sourceIndex: 0, text: 'Biên nhận hồ sơ ngày 14/12/2026.' }
    ];
    story.explained = [0];
    story.events = [1, 2];
    story.follow = [];
    story.context = [];
    story.figures[0].recordIndex = 1;
    story.requests = [
      {
        question: 'Đề nghị cung cấp bản sao chứng từ.',
        result: 'Đã nhận phản hồi và bản sao.',
        answer: 'answered',
        delivery: 'complete',
        recordIndex: 0,
        answerRecordIndex: 1,
        deliveryRecordIndex: 2
      }
    ];
    return bundle;
  };

  // Positive control: all dates valid, chronological, distinct from asOf
  const validBundle = makeStoryBundle();
  assert.deepEqual(collectStoryContractIssues(validBundle, issueGroups), []);

  // Error 1 (negative): invalid calendar date 31/02/2026 in source and record
  const err1 = makeStoryBundle();
  err1.stories[0].sources[0].docDate = '31/02/2026';
  err1.stories[0].records[1].dateLabel = '31/02/2026';
  const r1 = collectStoryContractIssues(err1, issueGroups);
  assert.ok(r1.some((e) => e.code === 'INVALID_CALENDAR_DATE' && e.location.includes('sources[0].docDate')));
  assert.ok(r1.some((e) => e.code === 'INVALID_CALENDAR_DATE' && e.location.includes('records[1].dateLabel')));

  // Error 1 (positive): valid leap day 29/02/2024 and 28/02/2026 pass
  const err1Ok = makeStoryBundle();
  err1Ok.stories[0].sources[0].docDate = '29/02/2024';
  err1Ok.stories[0].records[0].dateLabel = '28/02/2026';
  assert.deepEqual(collectStoryContractIssues(err1Ok, issueGroups), []);

  // Error 2 (negative): response and actual delivery after asOf
  const err2 = makeStoryBundle();
  err2.stories[0].records[1].dateLabel = '20/12/2026';
  err2.stories[0].records[2].dateLabel = '21/12/2026';
  const r2 = collectStoryContractIssues(err2, issueGroups);
  assert.ok(r2.some((e) => e.code === 'ANSWER_AFTER_AS_OF'));
  assert.ok(r2.some((e) => e.code === 'DELIVERY_AFTER_AS_OF'));

  // Error 2 (positive): scheduled future appointment AFTER asOf MUST be allowed (when exclusive to scheduled delivery)
  const err2ScheduledOk = makeStoryBundle();
  err2ScheduledOk.stories[0].events = [1];
  err2ScheduledOk.stories[0].records[2].dateLabel = '25/12/2026';
  err2ScheduledOk.stories[0].requests[0].delivery = 'scheduled';
  assert.deepEqual(collectStoryContractIssues(err2ScheduledOk, issueGroups), []);

  // Error 3 (negative): response/delivery BEFORE question date
  const err3 = makeStoryBundle();
  err3.stories[0].records[0].dateLabel = '12/12/2026';
  err3.stories[0].records[1].dateLabel = '09/12/2026';
  err3.stories[0].records[2].dateLabel = '08/12/2026';
  const r3 = collectStoryContractIssues(err3, issueGroups);
  assert.ok(r3.some((e) => e.code === 'ANSWER_BEFORE_QUESTION'));
  assert.ok(r3.some((e) => e.code === 'DELIVERY_BEFORE_QUESTION'));

  // Error 3 (positive): same-day response and delivery pass
  const err3SameDayOk = makeStoryBundle();
  err3SameDayOk.stories[0].records[0].dateLabel = '12/12/2026';
  err3SameDayOk.stories[0].records[1].dateLabel = '12/12/2026';
  err3SameDayOk.stories[0].records[2].dateLabel = '12/12/2026';
  assert.deepEqual(collectStoryContractIssues(err3SameDayOk, issueGroups), []);

  // Error 4 (negative): DD/MM/YYYY matching asOf (2026-12-15 -> 15/12/2026) blocked as unverified reuse
  const err4 = makeStoryBundle();
  err4.stories[0].sources[0].docDate = '15/12/2026';
  err4.stories[0].records[1].dateLabel = '15/12/2026';
  const r4 = collectStoryContractIssues(err4, issueGroups);
  assert.ok(r4.some((e) => e.code === 'SOURCE_USES_AS_OF_DATE'));
  assert.ok(r4.some((e) => e.code === 'EVENT_USES_AS_OF_DATE'));
});

test('ST-17: rejects non-canonical dates (31/2/2026, 2026/12/20), unparseable response date (Chưa rõ), and source/event after asOf', () => {
  const makeStoryBundle = () => {
    const bundle = pickCatalogSamples();
    bundle.asOf = '2026-12-15';
    const story = bundle.stories[0];
    story.sources = [story.sources[0]];
    story.sources[0].docDate = '10/12/2026';
    story.records = [
      { dateLabel: '10/12/2026', pageLabel: 'Tr. 1', quote: true, sourceIndex: 0, text: 'Câu hỏi gửi ngày 10/12/2026.' },
      { dateLabel: '12/12/2026', pageLabel: 'Tr. 2', quote: false, sourceIndex: 0, text: 'Phản hồi nhận ngày 12/12/2026.' },
      { dateLabel: '14/12/2026', pageLabel: 'Tr. 3', quote: false, sourceIndex: 0, text: 'Biên nhận hồ sơ ngày 14/12/2026.' }
    ];
    story.explained = [0];
    story.events = [1, 2];
    story.follow = [];
    story.context = [];
    story.figures[0].recordIndex = 1;
    story.requests = [
      {
        question: 'Đề nghị cung cấp bản sao chứng từ.',
        result: 'Đã nhận phản hồi và bản sao.',
        answer: 'answered',
        delivery: 'complete',
        recordIndex: 0,
        answerRecordIndex: 1,
        deliveryRecordIndex: 2
      }
    ];
    return bundle;
  };

  // Case 1: non-canonical numeric date formats 31/2/2026 and 2026/12/20 MUST be rejected
  const badFmt = makeStoryBundle();
  badFmt.stories[0].sources[0].docDate = '31/2/2026';
  badFmt.stories[0].records[1].dateLabel = '2026/12/20';
  const rFmt = collectStoryContractIssues(badFmt, issueGroups);
  assert.ok(rFmt.some((e) => e.code === 'INVALID_CALENDAR_DATE' && e.location.includes('sources[0].docDate')));
  assert.ok(rFmt.some((e) => e.code === 'INVALID_CALENDAR_DATE' && e.location.includes('records[1].dateLabel')));

  // Case 2: confirmed response/delivery with date "Chưa rõ" MUST be rejected
  const unknownDate = makeStoryBundle();
  unknownDate.stories[0].records[1].dateLabel = 'Chưa rõ';
  unknownDate.stories[0].records[2].dateLabel = 'Chưa rõ';
  const rUnknown = collectStoryContractIssues(unknownDate, issueGroups);
  assert.ok(rUnknown.some((e) => e.code === 'MISSING_ANSWER_DATE'));
  assert.ok(rUnknown.some((e) => e.code === 'MISSING_DELIVERY_DATE'));

  // Case 3: source docDate and occurred event record dateLabel after asOf MUST be rejected
  const futureSrcEvt = makeStoryBundle();
  futureSrcEvt.stories[0].sources[0].docDate = '20/12/2026';
  futureSrcEvt.stories[0].records[0].dateLabel = '18/12/2026';
  const rFuture = collectStoryContractIssues(futureSrcEvt, issueGroups);
  assert.ok(rFuture.some((e) => e.code === 'SOURCE_AFTER_AS_OF'));
  assert.ok(rFuture.some((e) => e.code === 'EVENT_AFTER_AS_OF'));

  // Positive control: scheduled future appointment AFTER asOf still passes (when exclusive to scheduled delivery)
  const scheduledOk = makeStoryBundle();
  scheduledOk.stories[0].events = [1];
  scheduledOk.stories[0].records[2].dateLabel = '25/12/2026';
  scheduledOk.stories[0].requests[0].delivery = 'scheduled';
  assert.deepEqual(collectStoryContractIssues(scheduledOk, issueGroups), []);
});

test('ST-18: rejects dash/dot dates (31-02-2026, 20.12.2026), unknown question date (Chưa rõ), and records shared with scheduled appointments after asOf', () => {
  const makeStoryBundle = () => {
    const bundle = pickCatalogSamples();
    bundle.asOf = '2026-12-15';
    const story = bundle.stories[0];
    story.sources = [story.sources[0]];
    story.sources[0].docDate = '10/12/2026';
    story.records = [
      { dateLabel: '10/12/2026', pageLabel: 'Tr. 1', quote: true, sourceIndex: 0, text: 'Câu hỏi gửi ngày 10/12/2026.' },
      { dateLabel: '12/12/2026', pageLabel: 'Tr. 2', quote: false, sourceIndex: 0, text: 'Phản hồi nhận ngày 12/12/2026.' },
      { dateLabel: '25/12/2026', pageLabel: 'Tr. 3', quote: false, sourceIndex: 0, text: 'Lịch hẹn giao hồ sơ ngày 25/12/2026.' }
    ];
    story.explained = [0];
    story.events = [1];
    story.follow = [];
    story.context = [];
    story.figures[0].recordIndex = 1;
    story.requests = [
      {
        question: 'Đề nghị cung cấp bản sao chứng từ.',
        result: 'Đã hẹn giao hồ sơ ngày 25/12/2026.',
        answer: 'answered',
        delivery: 'scheduled',
        recordIndex: 0,
        answerRecordIndex: 1,
        deliveryRecordIndex: 2
      }
    ];
    return bundle;
  };

  // Positive control: exclusive future scheduled appointment record passes cleanly
  assert.deepEqual(collectStoryContractIssues(makeStoryBundle(), issueGroups), []);

  // Case 1: non-canonical separators (31-02-2026, 20.12.2026, 2026.12.20) MUST fail
  const badSep = makeStoryBundle();
  badSep.stories[0].sources[0].docDate = '31-02-2026';
  badSep.stories[0].records[1].dateLabel = '20.12.2026';
  const rSep = collectStoryContractIssues(badSep, issueGroups);
  assert.ok(rSep.some((e) => e.code === 'INVALID_CALENDAR_DATE' && e.location.includes('sources[0].docDate')));
  assert.ok(rSep.some((e) => e.code === 'INVALID_CALENDAR_DATE' && e.location.includes('records[1].dateLabel')));

  const badIsoDot = makeStoryBundle();
  badIsoDot.stories[0].sources[0].docDate = '2026.12.20';
  const rIsoDot = collectStoryContractIssues(badIsoDot, issueGroups);
  assert.ok(rIsoDot.some((e) => e.code === 'INVALID_CALENDAR_DATE' && e.location.includes('sources[0].docDate')));

  // Case 2: question date "Chưa rõ" MUST fail with MISSING_QUESTION_DATE (cannot skip sequence check)
  const unknownQuestion = makeStoryBundle();
  unknownQuestion.stories[0].records[0].dateLabel = 'Chưa rõ';
  const rUnknownQ = collectStoryContractIssues(unknownQuestion, issueGroups);
  assert.ok(rUnknownQ.some((e) => e.code === 'MISSING_QUESTION_DATE' && e.location.includes('requests[0].recordIndex')));

  // Case 3a: record shared between scheduled delivery AND occurred events[] MUST trigger EVENT_AFTER_AS_OF
  const sharedEvent = makeStoryBundle();
  sharedEvent.stories[0].events = [1, 2];
  const rSharedEvt = collectStoryContractIssues(sharedEvent, issueGroups);
  assert.ok(rSharedEvt.some((e) => e.code === 'EVENT_AFTER_AS_OF' && e.location.includes('records[2].dateLabel')));

  // Case 3b: record shared between scheduled delivery AND a question recordIndex in another request MUST trigger EVENT_AFTER_AS_OF
  const sharedQuestion = makeStoryBundle();
  sharedQuestion.stories[0].records[2].quote = true;
  sharedQuestion.stories[0].requests.push({
    question: 'Câu hỏi phát sinh trên cùng bản ghi tương lai.',
    result: 'Chưa xác nhận phản hồi.',
    answer: 'unconfirmed',
    delivery: 'unconfirmed',
    recordIndex: 2
  });
  const rSharedQ = collectStoryContractIssues(sharedQuestion, issueGroups);
  assert.ok(rSharedQ.some((e) => e.code === 'EVENT_AFTER_AS_OF' && e.location.includes('records[2].dateLabel')));

  // Case 3c: record shared between scheduled delivery AND answerRecordIndex MUST trigger EVENT_AFTER_AS_OF
  const sharedAnswer = makeStoryBundle();
  sharedAnswer.stories[0].requests[0].answerRecordIndex = 2;
  const rSharedA = collectStoryContractIssues(sharedAnswer, issueGroups);
  assert.ok(rSharedA.some((e) => e.code === 'EVENT_AFTER_AS_OF' && e.location.includes('records[2].dateLabel')));
});

test('ST-19: allowlist date validation across generated separators, paddings, numeric variants, invalid calendar dates, and contract non-date labels', () => {
  assert.deepEqual(ALLOWED_DATE_FORMATS, ['YYYY-MM-DD', 'DD/MM/YYYY']);

  // 1. Positive controls: exact canonical YYYY-MM-DD and DD/MM/YYYY with real calendar dates
  const validPairs = [
    ['2024-02-29', '29/02/2024'],
    ['2026-02-28', '28/02/2026'],
    ['2026-04-30', '30/04/2026'],
    ['2026-12-01', '01/12/2026'],
    ['2026-12-31', '31/12/2026']
  ];
  for (const [iso, dmy] of validPairs) {
    assert.deepEqual(parseFullCalendarDate(iso), { status: 'valid', iso, format: 'iso' });
    assert.deepEqual(parseFullCalendarDate(dmy), { status: 'valid', iso, format: 'dmy' });
  }

  // 2. Contract non-date text labels are tracked separately from date formats
  for (const label of ALLOWED_NON_DATE_LABELS) {
    assert.deepEqual(parseFullCalendarDate(label), { status: 'non_date_label', value: label });
  }

  // 3. Combinatorial negative sweep: separators x orderings x digit padding
  const separators = ['-', '/', '.', ' ', '_', ',', ' / ', ''];
  for (const sep of separators) {
    const dmy = `20${sep}12${sep}2026`;
    const ymd = `2026${sep}12${sep}20`;
    const rDmy = parseFullCalendarDate(dmy);
    const rYmd = parseFullCalendarDate(ymd);
    if (sep === '/') {
      assert.equal(rDmy.status, 'valid', `Expected valid DD/MM/YYYY for ${dmy}`);
      assert.equal(rYmd.status, 'invalid', `Expected invalid for ${ymd}`);
    } else if (sep === '-') {
      assert.equal(rDmy.status, 'invalid', `Expected invalid for ${dmy}`);
      assert.equal(rYmd.status, 'valid', `Expected valid YYYY-MM-DD for ${ymd}`);
    } else {
      assert.equal(rDmy.status, 'invalid', `Expected invalid for non-canonical separator "${sep}": ${dmy}`);
      assert.equal(rYmd.status, 'invalid', `Expected invalid for non-canonical separator "${sep}": ${ymd}`);
    }
  }

  // 4. Generated unpadded, 2-digit year, partial, compact, timestamp, and prose-with-digits variants -> ALL MUST BE invalid
  const nonCanonicalNumericVariants = [
    '1/2/2026',
    '01/2/2026',
    '1/02/2026',
    '31/2/2026',
    '2026-2-5',
    '2026-02-5',
    '2026-2-05',
    '20/12/26',
    '26-12-20',
    '12/2026',
    '12-2026',
    '20/12',
    '2026',
    '20261220',
    '2026-12-20T00:00:00Z',
    '20/12/2026 10:30',
    '20/12/2026.',
    'ngày 20/12/2026',
    'Q4/2026',
    'Tháng 12/2026',
    '31-02-2026',
    '20.12.2026',
    '2026.12.20',
    '2026/12/20'
  ];
  for (const variant of nonCanonicalNumericVariants) {
    assert.equal(
      parseFullCalendarDate(variant).status,
      'invalid',
      `Expected allowlist rejection for non-canonical numeric date "${variant}"`
    );
  }

  // 4b. 6 non-digit values outside the 2 canonical date formats and 6 contract labels -> ALL MUST BE invalid
  const unlistedNonDigitValues = [
    '',
    '   ',
    'chưa rõ',
    'Chưa rõ ngày',
    'Không rõ',
    'Hôm qua'
  ];
  for (const val of unlistedNonDigitValues) {
    assert.equal(
      parseFullCalendarDate(val).status,
      'invalid',
      `Expected strict allowlist rejection for unlisted value "${val}"`
    );
  }

  // 5. Generated invalid calendar dates in BOTH canonical formats -> ALL MUST BE invalid
  const invalidCalendarDates = [
    [2026, 2, 29], // non-leap year Feb 29
    [2024, 2, 30],
    [2026, 2, 31],
    [2026, 4, 31],
    [2026, 6, 31],
    [2026, 9, 31],
    [2026, 11, 31],
    [2026, 0, 10],
    [2026, 13, 10],
    [2026, 1, 0],
    [2026, 1, 32]
  ];
  const pad2 = (n) => String(n).padStart(2, '0');
  for (const [y, m, d] of invalidCalendarDates) {
    const iso = `${y}-${pad2(m)}-${pad2(d)}`;
    const dmy = `${pad2(d)}/${pad2(m)}/${y}`;
    assert.equal(parseFullCalendarDate(iso).status, 'invalid', `Expected invalid calendar ISO date ${iso}`);
    assert.equal(parseFullCalendarDate(dmy).status, 'invalid', `Expected invalid calendar DMY date ${dmy}`);
  }

  // 6. Contract non-date label still triggers MISSING_QUESTION_DATE / MISSING_ANSWER_DATE in full validator
  const bundle = pickCatalogSamples();
  bundle.asOf = '2026-12-15';
  const story = bundle.stories[0];
  story.sources = [story.sources[0]];
  story.sources[0].docDate = '10/12/2026';
  story.records = [
    { dateLabel: 'Không ghi ngày', pageLabel: 'Tr. 1', quote: true, sourceIndex: 0, text: 'Câu hỏi.' },
    { dateLabel: 'Đang cập nhật', pageLabel: 'Tr. 2', quote: false, sourceIndex: 0, text: 'Phản hồi.' }
  ];
  story.explained = [0];
  story.events = [1];
  story.follow = [];
  story.context = [];
  story.figures[0].recordIndex = 1;
  story.requests = [
    {
      question: 'Đề nghị cung cấp bản sao chứng từ.',
      result: 'Đã phản hồi.',
      answer: 'answered',
      delivery: 'not_applicable',
      recordIndex: 0,
      answerRecordIndex: 1
    }
  ];
  const issues = collectStoryContractIssues(bundle, issueGroups);
  assert.ok(issues.some((e) => e.code === 'MISSING_QUESTION_DATE'));
  assert.ok(issues.some((e) => e.code === 'MISSING_ANSWER_DATE'));
});

test('ST-20: D-025 intake passes only with mode D025 and all four files, never the repository fallback', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'private-st20-'));
  try {
    const at = (name) => path.join(dir, name);
    const digest = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    const sample = pickCatalogSamples();
    fs.writeFileSync(at('payload.json'), JSON.stringify(sample));
    fs.writeFileSync(at('receipt.txt'), `${digest(at('payload.json'))}\n`);
    fs.writeFileSync(at('catalog.json'), JSON.stringify(issueGroups));
    fs.writeFileSync(at('scope.json'), JSON.stringify({
      catalogSha256: digest(at('catalog.json')),
      pilotCopyCodes: issueGroups.publishGateSummary.pilotCopyCodes,
      storyCodes: sample.stories.map((s) => s.issueCode)
    }));
    const files = {
      '--input': at('payload.json'),
      '--sha256': at('receipt.txt'),
      '--catalog': at('catalog.json'),
      '--scope': at('scope.json')
    };
    // The old validator reads these variables as a fallback; valid values here must not rescue a missing flag.
    const env = { ...process.env, PRIVATE_INPUT: files['--input'], PRIVATE_SHA256: files['--sha256'] };
    const exec = (script, flags) => {
      try {
        const stdout = execFileSync(process.execPath, [script, ...Object.entries(flags).flat()],
          { cwd: ROOT, encoding: 'utf8', stdio: 'pipe', env });
        return { status: 0, log: stdout };
      } catch (err) {
        return { status: err.status, log: String(err.stdout) + String(err.stderr) };
      }
    };
    const intake = (flags) => exec('scripts/verify-d025-intake.mjs', flags);
    const without = (...names) => Object.fromEntries(
      Object.entries({ '--mode': 'D025', ...files }).filter(([flag]) => !names.includes(flag))
    );
    const blocked = (flags, reason, status = 2) => {
      const res = intake(flags);
      assert.equal(res.status, status, res.log);
      assert.ok(res.log.includes('[D025 BLOCKED]') && res.log.includes(reason), res.log);
      assert.ok(!res.log.includes('PASS]') && !res.log.includes(dir), 'blocked output must not report PASS or leak paths');
    };

    await t.test('all four files -> PASS in candidate mode', () => {
      const res = intake(without());
      assert.equal(res.status, 0, res.log);
      assert.match(res.log, /catalog=candidate/);
      assert.match(res.log, /\[D025 PASS\]/);
    });
    for (const flag of Object.keys(files)) {
      await t.test(`missing ${flag} -> BLOCKED`, () => {
        blocked(without(flag), `MISSING_INPUT: Thiếu ${flag}.`);
        blocked({ ...without(), [flag]: at('absent.json') }, `INPUT_FILE_NOT_FOUND: Không có tệp cho ${flag}.`);
      });
    }
    await t.test('missing --catalog and --scope -> BLOCKED, while the old repository mode is unchanged', () => {
      blocked(without('--catalog', '--scope'), 'MISSING_INPUT: Thiếu --catalog, --scope.');
      const old = exec('scripts/verify-story-contract.mjs', { '--input': files['--input'], '--sha256': files['--sha256'] });
      assert.equal(old.status, 0, old.log);
      assert.match(old.log, /catalog=repository/);
    });
    await t.test('missing or wrong mode, and a receipt that does not match -> BLOCKED', () => {
      blocked(without('--mode'), 'MODE_REQUIRED');
      blocked({ ...without(), '--mode': 'repository' }, 'MODE_REQUIRED');
      fs.writeFileSync(at('receipt.txt'), `${'0'.repeat(64)}\n`);
      blocked(without(), 'VALIDATOR_REJECTED', 1);
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
