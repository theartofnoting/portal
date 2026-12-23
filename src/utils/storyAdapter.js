export const STORY_SCHEMA_VERSION = 'bplus.private.1';
export const STORY_AUDIENCE = 'ownerPreview';

export const SEMANTIC_RULE_IDS = Object.freeze([
  'sll.rule.contractScope',
  'sll.rule.evidenceStage',
  'sll.rule.requestTrace',
  'sll.rule.responseAndDelivery',
  'sll.rule.roleAndInterest',
  'sll.rule.crossOutput'
]);

export const STORY_REPLY_LABELS = Object.freeze({
  answered: 'Đã trả lời',
  partial: 'Đã trả lời một phần',
  explicit_refusal: 'Đã trả lời từ chối',
  unconfirmed: 'Chưa xác nhận phản hồi'
});

export const STORY_DELIVERY_LABELS = Object.freeze({
  scheduled: 'Đã hẹn',
  viewed: 'Đã xem',
  partial: 'Đã nhận một phần',
  complete: 'Đã nhận đủ',
  unconfirmed: 'Chưa xác nhận đã cho xem hoặc giao hồ sơ'
});

const VALID_ANSWERS = new Set(Object.keys(STORY_REPLY_LABELS));
const VALID_DELIVERIES = new Set([
  'not_applicable',
  ...Object.keys(STORY_DELIVERY_LABELS)
]);

const ROOT_KEYS = Object.freeze(['asOf', 'audience', 'schemaVersion', 'stories']);
const STORY_KEYS = Object.freeze([
  'context',
  'docs',
  'events',
  'explainTitle',
  'explained',
  'figures',
  'follow',
  'gap',
  'impact',
  'issueCode',
  'lead',
  'nextAction',
  'portalRightId',
  'portalRightLabel',
  'records',
  'requests',
  'short',
  'sources',
  'title',
  'topicLabel'
]);
const SOURCE_KEYS = Object.freeze(['displayName', 'docDate', 'docType', 'note']);
const RECORD_KEYS = Object.freeze(['dateLabel', 'pageLabel', 'quote', 'sourceIndex', 'text']);
const FIGURE_KEYS = Object.freeze(['label', 'note', 'recordIndex', 'valueText']);
const REQUEST_REQUIRED_KEYS = Object.freeze(['answer', 'delivery', 'question', 'recordIndex', 'result']);
const REQUEST_OPTIONAL_KEYS = Object.freeze(['answerRecordIndex', 'deliveryRecordIndex']);
const ANSWER_EVIDENCE_REQUIRED = new Set(['answered', 'partial', 'explicit_refusal']);
const DELIVERY_EVIDENCE_REQUIRED = new Set(['scheduled', 'viewed', 'partial', 'complete']);

const COPY_FORBIDDEN_RE =
  /(?:https?:|@|<\/?[a-z!][^>]*>|\bD\d{3}\b|\bR\d+\b|\b\d{9,}\b|auditNotes|internalDocCode|allowPreview|_handover|sll\.rule\.)/i;
const ISSUE_CODE_FORMAT_RE = /^[A-Z]{2}\d{2}[A-Z]?$/;
const PORTAL_RIGHT_FORMAT_RE = /^portal\.right\.(R[1-5])$/;
const RAW_RIGHT_ID_RE = /^R[1-5]$/;
const SHA256_HEX_RE = /^[a-f0-9]{64}$/i;

export class StoryValidationError extends Error {
  constructor(code, message, location = '', ruleId = '') {
    super(location ? `${message} (${location})` : message);
    this.name = 'StoryValidationError';
    this.code = code;
    this.location = location;
    this.ruleId = ruleId;
  }
}

function fail(code, message, location = '', ruleId = '') {
  throw new StoryValidationError(code, message, location, ruleId);
}

export function stripGroupOrderPrefix(shortLabel) {
  return String(shortLabel || '')
    .replace(/^\d+\.\s*/, '')
    .trim();
}

export function formatReviewDate(isoDate) {
  const raw = String(isoDate || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const [y, m, d] = raw.split('-');
  return `${d}/${m}/${y}`;
}

export function splitFigureValue(valueText) {
  const raw = String(valueText || '').trim();
  if (!raw) {
    return Object.freeze({ headline: '', unit: '', isNumericLead: false });
  }
  const match = raw.match(/^([+-]?\d[\d.,/%–-]*)(?:\s+(.+))?$/);
  if (match) {
    return Object.freeze({
      headline: match[1],
      unit: match[2] || '',
      isNumericLead: true
    });
  }
  return Object.freeze({
    headline: raw,
    unit: '',
    isNumericLead: false
  });
}

export function buildCatalogIndex(issueGroups) {
  if (!issueGroups || typeof issueGroups !== 'object') {
    fail('CATALOG_MISSING', 'Thiếu danh mục issue-groups của portal', 'issueGroups');
  }
  const groups = Array.isArray(issueGroups.groups) ? issueGroups.groups : [];
  const items = Array.isArray(issueGroups.items) ? issueGroups.items : [];
  if (groups.length === 0 || items.length === 0) {
    fail('CATALOG_EMPTY', 'Danh mục nhóm quyền lợi hoặc mã hồ sơ trống', 'issueGroups');
  }

  const rightsByPortalId = new Map();
  groups.forEach((group, groupIndex) => {
    const rawId = String(group?.id || '').trim();
    if (!RAW_RIGHT_ID_RE.test(rawId)) {
      fail('CATALOG_GROUP_ID', `Mã nhóm danh mục không hợp lệ: ${rawId}`, `groups[${groupIndex}].id`);
    }
    const portalRightId = `portal.right.${rawId}`;
    const portalRightLabel = stripGroupOrderPrefix(group?.shortVi);
    if (!portalRightLabel) {
      fail('CATALOG_GROUP_LABEL', `Thiếu nhãn hiển thị cho nhóm ${rawId}`, `groups[${groupIndex}].shortVi`);
    }
    rightsByPortalId.set(portalRightId, {
      rawRightId: rawId,
      portalRightId,
      portalRightLabel,
      portalRightLabelEn: stripGroupOrderPrefix(group?.shortEn),
      groupIndex,
      group
    });
  });

  const itemsByIssueCode = new Map();
  items.forEach((item, itemIndex) => {
    const code = String(item?.code || '').trim();
    const rawRightId = String(item?.rightId || '').trim();
    const expectedPortalRightId = `portal.right.${rawRightId}`;
    if (!code || !rightsByPortalId.has(expectedPortalRightId)) {
      fail(
        'CATALOG_ITEM_INVALID',
        `Dòng danh mục ${code || itemIndex} thiếu nhóm quyền lợi hợp lệ`,
        `items[${itemIndex}]`
      );
    }
    itemsByIssueCode.set(code, {
      issueCode: code,
      rawRightId,
      expectedPortalRightId,
      itemIndex,
      item
    });
  });

  return Object.freeze({
    asOf: String(issueGroups.asOf || ''),
    rightsByPortalId,
    itemsByIssueCode
  });
}

export function checkName(field, value, catalogIndex = null) {
  if (field === 'portalRightId') {
    if (typeof value !== 'string' || !PORTAL_RIGHT_FORMAT_RE.test(value)) {
      fail('INVALID_PORTAL_RIGHT_ID', 'Trường portalRightId phải dùng định danh đầy đủ portal.right.R1..R5', field);
    }
    if (catalogIndex && !catalogIndex.rightsByPortalId.has(value)) {
      fail('UNKNOWN_PORTAL_RIGHT_ID', `Không tìm thấy ${value} trong danh mục nhóm của portal`, field);
    }
    return true;
  }
  if (field === 'semanticRuleId') {
    if (typeof value !== 'string' || !SEMANTIC_RULE_IDS.includes(value)) {
      fail('INVALID_SEMANTIC_RULE_ID', 'Trường semanticRuleId không thuộc tập quy tắc hợp lệ', field);
    }
    return true;
  }
  fail('UNQUALIFIED_FIELD_NAME', `Tên trường chưa chuẩn hóa theo TKT-NAME-01: ${String(field)}`, String(field));
}

function assertKeysWithOptional(obj, requiredSortedKeys, optionalSortedKeys, location) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    fail('OBJECT_EXPECTED', 'Dữ liệu phải là đối tượng JSON', location);
  }
  const actualKeys = Object.keys(obj).sort();
  const allowedSet = new Set([...requiredSortedKeys, ...optionalSortedKeys]);
  const extra = actualKeys.filter((k) => !allowedSet.has(k));
  const missing = requiredSortedKeys.filter((k) => !Object.hasOwn(obj, k));
  if (extra.length > 0 || missing.length > 0) {
    fail(
      'SHAPE_MISMATCH',
      `Sai cấu trúc trường${extra.length ? ` (dư/riêng tư: ${extra.join(', ')})` : ''}${missing.length ? ` (thiếu: ${missing.join(', ')})` : ''}`,
      location
    );
  }
}

function assertExactKeys(obj, expectedSortedKeys, location) {
  assertKeysWithOptional(obj, expectedSortedKeys, [], location);
}

function assertCleanCopy(value, location) {
  if (typeof value !== 'string' || !value.trim()) {
    fail('EMPTY_TEXT', 'Trường văn bản bắt buộc bị trống', location);
  }
  if (COPY_FORBIDDEN_RE.test(value)) {
    fail('UNSAFE_TEXT', 'Văn bản chứa mã trần, liên kết ngoài, thẻ HTML hoặc trường nội bộ bị chặn', location);
  }
}

function assertArrayMin(value, minLength, location) {
  if (!Array.isArray(value) || value.length < minLength) {
    fail('ARRAY_EXPECTED', `Danh sách phải có tối thiểu ${minLength} phần tử`, location);
  }
  return value;
}

function isValidIndex(idx, list) {
  return Number.isInteger(idx) && idx >= 0 && idx < list.length;
}

function assertValidIsoDate(isoDate, location) {
  if (typeof isoDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    fail('INVALID_AS_OF', 'Ngày chốt rà soát phải theo định dạng YYYY-MM-DD', location);
  }
  const parsed = new Date(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== isoDate) {
    fail('INVALID_CALENDAR_DATE', `Ngày lịch không tồn tại: ${isoDate}`, location);
  }
}

export const ALLOWED_DATE_FORMATS = Object.freeze(['YYYY-MM-DD', 'DD/MM/YYYY']);

export const ALLOWED_NON_DATE_LABELS = Object.freeze([
  'Chưa rõ',
  'Chưa xác định',
  'Không ghi ngày',
  'Không rõ ngày',
  'Đang cập nhật',
  'Không áp dụng'
]);
const ALLOWED_NON_DATE_LABEL_SET = new Set(ALLOWED_NON_DATE_LABELS);

const isMissingConcreteDateStatus = (status) => status === 'non_date_label' || status === 'unparseable';

export function parseFullCalendarDate(rawValue) {
  const trimmed = String(rawValue || '').trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const [, yStr, mStr, dStr] = isoMatch;
    const iso = `${yStr}-${mStr}-${dStr}`;
    const parsed = new Date(`${iso}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso) {
      return Object.freeze({ status: 'invalid', value: trimmed, format: 'iso' });
    }
    return Object.freeze({ status: 'valid', iso, format: 'iso' });
  }
  const dmyMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmyMatch) {
    const [, dStr, mStr, yStr] = dmyMatch;
    const iso = `${yStr}-${mStr}-${dStr}`;
    const parsed = new Date(`${iso}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso) {
      return Object.freeze({ status: 'invalid', value: trimmed, format: 'dmy' });
    }
    return Object.freeze({ status: 'valid', iso, format: 'dmy' });
  }
  // Separately allowlisted non-date text labels permitted by the data contract.
  if (ALLOWED_NON_DATE_LABEL_SET.has(trimmed)) {
    return Object.freeze({ status: 'non_date_label', value: trimmed });
  }
  // Strict allowlist: any value containing digits outside the two canonical formats MUST fail.
  if (/\d/.test(trimmed)) {
    return Object.freeze({ status: 'invalid', value: trimmed, format: 'invalid_format' });
  }
  return Object.freeze({ status: 'unparseable', value: trimmed });
}

export function collectStoryContractIssues(payload, issueGroups) {
  const catalogIndex = issueGroups?.rightsByPortalId ? issueGroups : buildCatalogIndex(issueGroups);
  const issues = [];
  const seenIssueKeys = new Set();

  const recordIssue = (issueCode, code, message, location = '', ruleId = '') => {
    const dedupeKey = `${issueCode}::${code}::${location}`;
    if (seenIssueKeys.has(dedupeKey)) return;
    seenIssueKeys.add(dedupeKey);
    issues.push(
      Object.freeze({
        issueCode,
        code,
        ruleId,
        location,
        message
      })
    );
  };

  const runCheck = (issueCode, fn) => {
    try {
      fn();
      return true;
    } catch (err) {
      if (err instanceof StoryValidationError) {
        const bareMsg = err.location && err.message.endsWith(` (${err.location})`)
          ? err.message.slice(0, -(err.location.length + 3))
          : err.message;
        recordIssue(issueCode, err.code, bareMsg, err.location, err.ruleId);
        return false;
      }
      recordIssue(issueCode, 'VALIDATION_ERROR', String(err?.message || err), '', '');
      return false;
    }
  };

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    recordIssue('ROOT', 'OBJECT_EXPECTED', 'Dữ liệu phải là đối tượng JSON', 'root');
    return Object.freeze(issues);
  }

  runCheck('ROOT', () => assertExactKeys(payload, ROOT_KEYS, 'root'));

  if (Object.hasOwn(payload, 'schemaVersion') && payload.schemaVersion !== STORY_SCHEMA_VERSION) {
    recordIssue('ROOT', 'SCHEMA_VERSION_MISMATCH', 'Phiên bản gói không hợp lệ', 'root.schemaVersion');
  }
  if (Object.hasOwn(payload, 'audience') && payload.audience !== STORY_AUDIENCE) {
    recordIssue('ROOT', 'AUDIENCE_MISMATCH', 'Điểm nạp riêng chỉ chấp nhận gói có audience là ownerPreview', 'root.audience');
  }

  let validAsOf = null;
  if (Object.hasOwn(payload, 'asOf')) {
    if (runCheck('ROOT', () => assertValidIsoDate(payload.asOf, 'root.asOf'))) {
      validAsOf = payload.asOf;
    }
  }

  if (!Object.hasOwn(payload, 'stories')) {
    return Object.freeze(issues);
  }
  if (!Array.isArray(payload.stories) || payload.stories.length < 1) {
    recordIssue('ROOT', 'ARRAY_EXPECTED', 'Danh sách phải có tối thiểu 1 phần tử', 'root.stories');
    return Object.freeze(issues);
  }

  const seenCodes = new Set();

  payload.stories.forEach((story, sIdx) => {
    const baseLoc = `stories[${sIdx}]`;
    const codeTag =
      typeof story?.issueCode === 'string' && story.issueCode.trim()
        ? story.issueCode.trim()
        : baseLoc;

    if (!story || typeof story !== 'object' || Array.isArray(story)) {
      recordIssue(codeTag, 'OBJECT_EXPECTED', 'Dữ liệu phải là đối tượng JSON', baseLoc);
      return;
    }

    runCheck(codeTag, () => assertExactKeys(story, STORY_KEYS, baseLoc));

    let catalogItemEntry = null;
    if (Object.hasOwn(story, 'issueCode')) {
      if (typeof story.issueCode !== 'string' || !ISSUE_CODE_FORMAT_RE.test(story.issueCode)) {
        recordIssue(codeTag, 'INVALID_ISSUE_CODE', 'Mã hồ sơ không đúng định dạng', `${baseLoc}.issueCode`);
      } else {
        if (seenCodes.has(story.issueCode)) {
          recordIssue(codeTag, 'DUPLICATE_ISSUE_CODE', 'Trùng mã hồ sơ trong gói xem riêng', `${baseLoc}.issueCode`);
        }
        seenCodes.add(story.issueCode);
        catalogItemEntry = catalogIndex.itemsByIssueCode.get(story.issueCode) || null;
        if (!catalogItemEntry) {
          recordIssue(
            codeTag,
            'UNKNOWN_CATALOG_CODE',
            'Mã hồ sơ không tồn tại trong danh mục public/data/issue-groups.json',
            `${baseLoc}.issueCode`
          );
        }
      }
    }

    let validPortalRight = false;
    if (Object.hasOwn(story, 'portalRightId')) {
      validPortalRight = runCheck(codeTag, () => {
        try {
          checkName('portalRightId', story.portalRightId, catalogIndex);
        } catch (err) {
          if (err instanceof StoryValidationError) {
            fail(err.code, err.message.replace(/\s*\(portalRightId\)$/, ''), `${baseLoc}.portalRightId`, err.ruleId);
          }
          throw err;
        }
      });

      if (validPortalRight && catalogItemEntry && story.portalRightId !== catalogItemEntry.expectedPortalRightId) {
        recordIssue(
          codeTag,
          'RIGHT_GROUP_MISMATCH',
          'Nhóm quyền lợi của hồ sơ mâu thuẫn với danh mục gốc của portal',
          `${baseLoc}.portalRightId <-> public/data/issue-groups.json#items[${catalogItemEntry.itemIndex}].rightId`
        );
      }

      if (validPortalRight && Object.hasOwn(story, 'portalRightLabel')) {
        const rightEntry = catalogIndex.rightsByPortalId.get(story.portalRightId);
        if (rightEntry && story.portalRightLabel !== rightEntry.portalRightLabel) {
          recordIssue(
            codeTag,
            'RIGHT_LABEL_MISMATCH',
            'Nhãn nhóm quyền lợi không khớp danh mục portal',
            `${baseLoc}.portalRightLabel <-> public/data/issue-groups.json#groups[${rightEntry.groupIndex}].shortVi`
          );
        }
      }
    }

    for (const key of ['topicLabel', 'short', 'title', 'lead', 'impact', 'explainTitle', 'gap', 'nextAction']) {
      if (Object.hasOwn(story, key)) {
        runCheck(codeTag, () => assertCleanCopy(story[key], `${baseLoc}.${key}`));
      }
    }

    if (Object.hasOwn(story, 'docs')) {
      if (!Array.isArray(story.docs) || story.docs.length < 1) {
        recordIssue(codeTag, 'ARRAY_EXPECTED', 'Danh sách phải có tối thiểu 1 phần tử', `${baseLoc}.docs`);
      } else {
        story.docs.forEach((docPair, dIdx) => {
          if (!Array.isArray(docPair) || docPair.length !== 2) {
            recordIssue(
              codeTag,
              'INVALID_DOC_PAIR',
              'Mỗi mục docs phải gồm đúng [tên tài liệu, câu hỏi đối chiếu]',
              `${baseLoc}.docs[${dIdx}]`
            );
            return;
          }
          runCheck(codeTag, () => assertCleanCopy(docPair[0], `${baseLoc}.docs[${dIdx}][0]`));
          runCheck(codeTag, () => assertCleanCopy(docPair[1], `${baseLoc}.docs[${dIdx}][1]`));
        });
      }
    }

    const sources = Array.isArray(story.sources) ? story.sources : null;
    let hasInvalidSourceRef = false;
    if (Object.hasOwn(story, 'sources')) {
      if (!sources || sources.length < 1) {
        recordIssue(codeTag, 'ARRAY_EXPECTED', 'Danh sách phải có tối thiểu 1 phần tử', `${baseLoc}.sources`);
      } else {
        sources.forEach((src, srcIdx) => {
          const srcLoc = `${baseLoc}.sources[${srcIdx}]`;
          if (!src || typeof src !== 'object' || Array.isArray(src)) {
            recordIssue(codeTag, 'OBJECT_EXPECTED', 'Dữ liệu phải là đối tượng JSON', srcLoc);
            return;
          }
          runCheck(codeTag, () => assertExactKeys(src, SOURCE_KEYS, srcLoc));
          if (Object.hasOwn(src, 'displayName')) runCheck(codeTag, () => assertCleanCopy(src.displayName, `${srcLoc}.displayName`));
          if (Object.hasOwn(src, 'docType')) runCheck(codeTag, () => assertCleanCopy(src.docType, `${srcLoc}.docType`));
          if (Object.hasOwn(src, 'docDate')) {
            if (runCheck(codeTag, () => assertCleanCopy(src.docDate, `${srcLoc}.docDate`))) {
              const parsedDocDate = parseFullCalendarDate(src.docDate);
              if (parsedDocDate.status === 'invalid') {
                recordIssue(
                  codeTag,
                  'INVALID_CALENDAR_DATE',
                  `Ngày lịch không tồn tại: ${parsedDocDate.value}`,
                  `${srcLoc}.docDate`,
                  'sll.rule.evidenceStage'
                );
              } else if (parsedDocDate.status === 'valid' && validAsOf && parsedDocDate.iso === validAsOf) {
                recordIssue(
                  codeTag,
                  'SOURCE_USES_AS_OF_DATE',
                  'Ngày tài liệu nguồn trùng ngày chốt rà soát asOf (cần xác nhận căn cứ độc lập — báo BLOCKED khi thiếu trường xác nhận ngày sự kiện)',
                  `${srcLoc}.docDate`,
                  'sll.rule.crossOutput'
                );
              } else if (parsedDocDate.status === 'valid' && validAsOf && parsedDocDate.iso > validAsOf) {
                recordIssue(
                  codeTag,
                  'SOURCE_AFTER_AS_OF',
                  'Ngày tài liệu nguồn sau ngày chốt rà soát asOf — chặn kết quả và trả AM kiểm tra ngày chứng từ',
                  `${srcLoc}.docDate`,
                  'sll.rule.evidenceStage'
                );
              }
            }
          }
          if (Object.hasOwn(src, 'note')) {
            if (typeof src.note !== 'string') {
              recordIssue(codeTag, 'INVALID_SOURCE_NOTE', 'Ghi chú nguồn phải là chuỗi ký tự', `${srcLoc}.note`);
            } else if (src.note !== '') {
              runCheck(codeTag, () => assertCleanCopy(src.note, `${srcLoc}.note`));
            }
          }
        });
      }
    }

    const scheduledDeliveryRecordSet = new Set();
    const nonScheduledRecordSet = new Set();
    const markNonScheduled = (idx) => {
      if (Number.isInteger(idx)) nonScheduledRecordSet.add(idx);
    };
    for (const listKey of ['events', 'explained', 'follow']) {
      if (Array.isArray(story[listKey])) {
        for (const idx of story[listKey]) markNonScheduled(idx);
      }
    }
    if (Array.isArray(story.figures)) {
      for (const fig of story.figures) {
        if (fig && typeof fig === 'object') markNonScheduled(fig.recordIndex);
      }
    }
    if (Array.isArray(story.requests)) {
      for (const req of story.requests) {
        if (!req || typeof req !== 'object') continue;
        markNonScheduled(req.recordIndex);
        markNonScheduled(req.answerRecordIndex);
        if (Number.isInteger(req.deliveryRecordIndex)) {
          if (req.delivery === 'scheduled') {
            scheduledDeliveryRecordSet.add(req.deliveryRecordIndex);
          } else {
            nonScheduledRecordSet.add(req.deliveryRecordIndex);
          }
        }
      }
    }
    const isScheduledOnlyRecord = (rIdx) =>
      scheduledDeliveryRecordSet.has(rIdx) && !nonScheduledRecordSet.has(rIdx);

    const records = Array.isArray(story.records) ? story.records : null;
    const recordDates = [];
    if (Object.hasOwn(story, 'records')) {
      if (!records || records.length < 1) {
        recordIssue(codeTag, 'ARRAY_EXPECTED', 'Danh sách phải có tối thiểu 1 phần tử', `${baseLoc}.records`);
      } else {
        records.forEach((rec, rIdx) => {
          const recLoc = `${baseLoc}.records[${rIdx}]`;
          if (!rec || typeof rec !== 'object' || Array.isArray(rec)) {
            recordIssue(codeTag, 'OBJECT_EXPECTED', 'Dữ liệu phải là đối tượng JSON', recLoc);
            return;
          }
          runCheck(codeTag, () => assertExactKeys(rec, RECORD_KEYS, recLoc));
          if (Object.hasOwn(rec, 'pageLabel')) runCheck(codeTag, () => assertCleanCopy(rec.pageLabel, `${recLoc}.pageLabel`));
          if (Object.hasOwn(rec, 'dateLabel')) {
            if (runCheck(codeTag, () => assertCleanCopy(rec.dateLabel, `${recLoc}.dateLabel`))) {
              const parsedRecDate = parseFullCalendarDate(rec.dateLabel);
              recordDates[rIdx] = parsedRecDate;
              if (parsedRecDate.status === 'invalid') {
                recordIssue(
                  codeTag,
                  'INVALID_CALENDAR_DATE',
                  `Ngày lịch không tồn tại: ${parsedRecDate.value}`,
                  `${recLoc}.dateLabel`,
                  'sll.rule.evidenceStage'
                );
              } else if (parsedRecDate.status === 'valid' && validAsOf && parsedRecDate.iso === validAsOf) {
                recordIssue(
                  codeTag,
                  'EVENT_USES_AS_OF_DATE',
                  'Ngày bản ghi trùng ngày chốt rà soát asOf (cần xác nhận căn cứ độc lập — báo BLOCKED khi thiếu trường xác nhận ngày sự kiện)',
                  `${recLoc}.dateLabel`,
                  'sll.rule.crossOutput'
                );
              } else if (
                parsedRecDate.status === 'valid' &&
                validAsOf &&
                parsedRecDate.iso > validAsOf &&
                !isScheduledOnlyRecord(rIdx)
              ) {
                recordIssue(
                  codeTag,
                  'EVENT_AFTER_AS_OF',
                  'Ngày sự kiện đã xảy ra sau ngày chốt rà soát asOf — chặn kết quả và trả AM kiểm tra (chỉ cho phép ngày sau asOf với lịch hẹn scheduled)',
                  `${recLoc}.dateLabel`,
                  'sll.rule.evidenceStage'
                );
              }
            }
          }
          if (Object.hasOwn(rec, 'text')) runCheck(codeTag, () => assertCleanCopy(rec.text, `${recLoc}.text`));
          if (Object.hasOwn(rec, 'sourceIndex') && sources && !isValidIndex(rec.sourceIndex, sources)) {
            hasInvalidSourceRef = true;
            recordIssue(codeTag, 'SOURCE_INDEX_OUT_OF_RANGE', 'Tham chiếu nguồn ngoài phạm vi', `${recLoc}.sourceIndex`);
          }
          if (Object.hasOwn(rec, 'quote') && typeof rec.quote !== 'boolean') {
            recordIssue(codeTag, 'INVALID_QUOTE_FLAG', 'Trường quote phải là kiểu boolean', `${recLoc}.quote`);
          }
        });
      }
    }

    let hasInvalidRecordRef = false;
    const figures = Array.isArray(story.figures) ? story.figures : null;
    if (Object.hasOwn(story, 'figures')) {
      if (!figures || figures.length < 1) {
        recordIssue(codeTag, 'ARRAY_EXPECTED', 'Danh sách phải có tối thiểu 1 phần tử', `${baseLoc}.figures`);
      } else {
        figures.forEach((fig, fIdx) => {
          const figLoc = `${baseLoc}.figures[${fIdx}]`;
          if (!fig || typeof fig !== 'object' || Array.isArray(fig)) {
            recordIssue(codeTag, 'OBJECT_EXPECTED', 'Dữ liệu phải là đối tượng JSON', figLoc);
            return;
          }
          runCheck(codeTag, () => assertExactKeys(fig, FIGURE_KEYS, figLoc));
          if (Object.hasOwn(fig, 'label')) runCheck(codeTag, () => assertCleanCopy(fig.label, `${figLoc}.label`));
          if (Object.hasOwn(fig, 'valueText')) runCheck(codeTag, () => assertCleanCopy(fig.valueText, `${figLoc}.valueText`));
          if (Object.hasOwn(fig, 'note')) runCheck(codeTag, () => assertCleanCopy(fig.note, `${figLoc}.note`));
          if (Object.hasOwn(fig, 'recordIndex') && records && !isValidIndex(fig.recordIndex, records)) {
            hasInvalidRecordRef = true;
            recordIssue(codeTag, 'FIGURE_RECORD_OUT_OF_RANGE', 'Tham chiếu bản ghi số liệu ngoài phạm vi', `${figLoc}.recordIndex`);
          }
        });
      }
    }

    for (const listKey of ['explained', 'events', 'follow', 'context']) {
      if (!Object.hasOwn(story, listKey)) continue;
      const minItems = listKey === 'explained' || listKey === 'events' ? 1 : 0;
      const indices = story[listKey];
      if (!Array.isArray(indices) || indices.length < minItems) {
        recordIssue(codeTag, 'ARRAY_EXPECTED', `Danh sách phải có tối thiểu ${minItems} phần tử`, `${baseLoc}.${listKey}`);
      } else if (records) {
        indices.forEach((recIdx, pos) => {
          if (!isValidIndex(recIdx, records)) {
            hasInvalidRecordRef = true;
            recordIssue(codeTag, 'RECORD_INDEX_OUT_OF_RANGE', `Chỉ số bản ghi ngoài phạm vi tại ${listKey}`, `${baseLoc}.${listKey}[${pos}]`);
          }
        });
      }
    }

    const requests = Array.isArray(story.requests) ? story.requests : null;
    if (Object.hasOwn(story, 'requests')) {
      if (!requests) {
        recordIssue(codeTag, 'ARRAY_EXPECTED', 'Danh sách phải có tối thiểu 0 phần tử', `${baseLoc}.requests`);
      } else {
        requests.forEach((req, qIdx) => {
          const reqLoc = `${baseLoc}.requests[${qIdx}]`;
          if (!req || typeof req !== 'object' || Array.isArray(req)) {
            recordIssue(codeTag, 'OBJECT_EXPECTED', 'Dữ liệu phải là đối tượng JSON', reqLoc);
            return;
          }

          runCheck(codeTag, () => assertKeysWithOptional(req, REQUEST_REQUIRED_KEYS, REQUEST_OPTIONAL_KEYS, reqLoc));
          if (Object.hasOwn(req, 'question')) runCheck(codeTag, () => assertCleanCopy(req.question, `${reqLoc}.question`));
          if (Object.hasOwn(req, 'result')) runCheck(codeTag, () => assertCleanCopy(req.result, `${reqLoc}.result`));

          // R3 (sll.rule.requestTrace): resident question must trace to a valid direct quote record
          if (Object.hasOwn(req, 'recordIndex') && records) {
            if (!isValidIndex(req.recordIndex, records) || records[req.recordIndex]?.quote !== true) {
              hasInvalidRecordRef = true;
              recordIssue(
                codeTag,
                'REQUEST_RECORD_INVALID',
                'Ý hỏi của cư dân phải trỏ tới bản ghi trích dẫn trực tiếp hợp lệ — trả AM kiểm tra nguồn câu hỏi',
                `${reqLoc}.recordIndex`,
                'sll.rule.requestTrace'
              );
            }
          }

          const answerValid = Object.hasOwn(req, 'answer') && VALID_ANSWERS.has(req.answer);
          if (Object.hasOwn(req, 'answer') && !answerValid) {
            recordIssue(codeTag, 'INVALID_REQUEST_ANSWER', 'Trạng thái trả lời không hợp lệ', `${reqLoc}.answer`);
          }

          const deliveryValid = Object.hasOwn(req, 'delivery') && VALID_DELIVERIES.has(req.delivery);
          if (Object.hasOwn(req, 'delivery') && !deliveryValid) {
            recordIssue(codeTag, 'INVALID_REQUEST_DELIVERY', 'Trạng thái tiếp cận hồ sơ không hợp lệ', `${reqLoc}.delivery`);
          }

          // R4 (sll.rule.responseAndDelivery): independent answerRecordIndex & deliveryRecordIndex
          const hasAnswerIdx = req.answerRecordIndex !== undefined && req.answerRecordIndex !== null;
          const hasDeliveryIdx = req.deliveryRecordIndex !== undefined && req.deliveryRecordIndex !== null;
          if (
            records &&
            isValidIndex(req.recordIndex, records) &&
            isMissingConcreteDateStatus(recordDates[req.recordIndex]?.status) &&
            (hasAnswerIdx || hasDeliveryIdx || (answerValid && ANSWER_EVIDENCE_REQUIRED.has(req.answer)) || (deliveryValid && DELIVERY_EVIDENCE_REQUIRED.has(req.delivery)))
          ) {
            recordIssue(
              codeTag,
              'MISSING_QUESTION_DATE',
              'Ngày hỏi chưa rõ hoặc thiếu định dạng hợp lệ (YYYY-MM-DD hoặc DD/MM/YYYY) nên không thể kiểm chứng trình tự phản hồi/giao hồ sơ — báo BLOCKED và trả AM xác minh',
              `${reqLoc}.recordIndex`,
              'sll.rule.requestTrace'
            );
          }
          if (answerValid && req.answer === 'unconfirmed' && hasAnswerIdx) {
            hasInvalidRecordRef = true;
            recordIssue(
              codeTag,
              'UNCONFIRMED_ANSWER_HAS_EVIDENCE',
              'Trạng thái trả lời chưa xác nhận nhưng vẫn gắn answerRecordIndex — báo AM đối chiếu mâu thuẫn',
              `${reqLoc}.answerRecordIndex`,
              'sll.rule.responseAndDelivery'
            );
          } else if (answerValid && ANSWER_EVIDENCE_REQUIRED.has(req.answer) && !hasAnswerIdx) {
            recordIssue(
              codeTag,
              'MISSING_ANSWER_EVIDENCE',
              `Kết quả trả lời "${STORY_REPLY_LABELS[req.answer]}" thiếu chứng cứ answerRecordIndex độc lập — chặn kết quả và trả AM xác nhận nguồn phản hồi`,
              `${reqLoc}.answerRecordIndex`,
              'sll.rule.responseAndDelivery'
            );
          } else if (hasAnswerIdx && records) {
            if (!isValidIndex(req.answerRecordIndex, records)) {
              hasInvalidRecordRef = true;
              recordIssue(
                codeTag,
                'ANSWER_RECORD_OUT_OF_RANGE',
                'Tham chiếu chứng cứ phản hồi ngoài phạm vi — trả AM kiểm tra',
                `${reqLoc}.answerRecordIndex`,
                'sll.rule.responseAndDelivery'
              );
            } else if (req.answerRecordIndex === req.recordIndex) {
              recordIssue(
                codeTag,
                'ANSWER_USES_QUESTION_RECORD',
                'Không được dùng bản ghi câu hỏi thay cho nguồn phản hồi — chặn kết quả và trả AM xác nhận nguồn phản hồi độc lập',
                `${reqLoc}.answerRecordIndex`,
                'sll.rule.responseAndDelivery'
              );
            } else {
              const qDate = isValidIndex(req.recordIndex, records) ? recordDates[req.recordIndex] : null;
              const aDate = recordDates[req.answerRecordIndex];
              if (isMissingConcreteDateStatus(aDate?.status)) {
                recordIssue(
                  codeTag,
                  'MISSING_ANSWER_DATE',
                  'Phản hồi đã nhận nhưng thiếu ngày cụ thể hợp lệ (YYYY-MM-DD hoặc DD/MM/YYYY) — báo BLOCKED và trả AM xác minh ngày phản hồi',
                  `${reqLoc}.answerRecordIndex`,
                  'sll.rule.responseAndDelivery'
                );
              }
              if (aDate?.status === 'valid' && validAsOf && aDate.iso > validAsOf) {
                recordIssue(
                  codeTag,
                  'ANSWER_AFTER_AS_OF',
                  'Ngày phản hồi sau ngày chốt rà soát asOf — chặn kết quả và trả AM kiểm tra ngày chứng cứ',
                  `${reqLoc}.answerRecordIndex`,
                  'sll.rule.responseAndDelivery'
                );
              }
              if (aDate?.status === 'valid' && qDate?.status === 'valid' && aDate.iso < qDate.iso) {
                recordIssue(
                  codeTag,
                  'ANSWER_BEFORE_QUESTION',
                  'Ngày phản hồi trước ngày hỏi — chặn kết quả và trả AM kiểm tra trình tự chứng cứ',
                  `${reqLoc}.answerRecordIndex`,
                  'sll.rule.responseAndDelivery'
                );
              }
            }
          }

          if (deliveryValid && req.delivery === 'not_applicable' && hasDeliveryIdx) {
            hasInvalidRecordRef = true;
            recordIssue(
              codeTag,
              'INVALID_DELIVERY_EVIDENCE',
              'Trạng thái not_applicable không được gắn chứng cứ giao hồ sơ — trả AM kiểm tra',
              `${reqLoc}.deliveryRecordIndex`,
              'sll.rule.responseAndDelivery'
            );
          } else if (deliveryValid && req.delivery === 'unconfirmed' && hasDeliveryIdx) {
            hasInvalidRecordRef = true;
            recordIssue(
              codeTag,
              'UNCONFIRMED_DELIVERY_HAS_EVIDENCE',
              'Trạng thái hồ sơ chưa xác nhận nhưng vẫn gắn deliveryRecordIndex — báo AM đối chiếu mâu thuẫn',
              `${reqLoc}.deliveryRecordIndex`,
              'sll.rule.responseAndDelivery'
            );
          } else if (deliveryValid && DELIVERY_EVIDENCE_REQUIRED.has(req.delivery) && !hasDeliveryIdx) {
            recordIssue(
              codeTag,
              'MISSING_DELIVERY_EVIDENCE',
              `Trạng thái hồ sơ "${STORY_DELIVERY_LABELS[req.delivery]}" thiếu chứng cứ deliveryRecordIndex độc lập — chặn kết quả và trả AM xác nhận nguồn giao hồ sơ`,
              `${reqLoc}.deliveryRecordIndex`,
              'sll.rule.responseAndDelivery'
            );
          } else if (hasDeliveryIdx && records) {
            if (!isValidIndex(req.deliveryRecordIndex, records)) {
              hasInvalidRecordRef = true;
              recordIssue(
                codeTag,
                'DELIVERY_RECORD_OUT_OF_RANGE',
                'Tham chiếu chứng cứ giao hồ sơ ngoài phạm vi — trả AM kiểm tra',
                `${reqLoc}.deliveryRecordIndex`,
                'sll.rule.responseAndDelivery'
              );
            } else if (req.deliveryRecordIndex === req.recordIndex) {
              recordIssue(
                codeTag,
                'DELIVERY_USES_QUESTION_RECORD',
                'Không được dùng bản ghi câu hỏi thay cho nguồn giao hồ sơ — chặn kết quả và trả AM xác nhận nguồn giao hồ sơ độc lập',
                `${reqLoc}.deliveryRecordIndex`,
                'sll.rule.responseAndDelivery'
              );
            } else {
              const qDate = isValidIndex(req.recordIndex, records) ? recordDates[req.recordIndex] : null;
              const dDate = recordDates[req.deliveryRecordIndex];
              if (req.delivery !== 'scheduled' && isMissingConcreteDateStatus(dDate?.status)) {
                recordIssue(
                  codeTag,
                  'MISSING_DELIVERY_DATE',
                  'Hồ sơ đã xem/đã nhận nhưng thiếu ngày cụ thể hợp lệ (YYYY-MM-DD hoặc DD/MM/YYYY) — báo BLOCKED và trả AM xác minh ngày giao hồ sơ',
                  `${reqLoc}.deliveryRecordIndex`,
                  'sll.rule.responseAndDelivery'
                );
              }
              // Scheduled appointments (delivery === 'scheduled') are allowed to be after asOf.
              if (req.delivery !== 'scheduled' && dDate?.status === 'valid' && validAsOf && dDate.iso > validAsOf) {
                recordIssue(
                  codeTag,
                  'DELIVERY_AFTER_AS_OF',
                  'Ngày đã giao/xem hồ sơ sau ngày chốt rà soát asOf — chặn kết quả và trả AM kiểm tra (chỉ cho phép ngày sau asOf khi trạng thái là đã hẹn)',
                  `${reqLoc}.deliveryRecordIndex`,
                  'sll.rule.responseAndDelivery'
                );
              }
              if (dDate?.status === 'valid' && qDate?.status === 'valid' && dDate.iso < qDate.iso) {
                recordIssue(
                  codeTag,
                  'DELIVERY_BEFORE_QUESTION',
                  'Ngày giao/hẹn hồ sơ trước ngày hỏi — chặn kết quả và trả AM kiểm tra trình tự chứng cứ',
                  `${reqLoc}.deliveryRecordIndex`,
                  'sll.rule.responseAndDelivery'
                );
              }
            }
          }
        });
      }
    }

    if (
      records &&
      records.length > 0 &&
      Array.isArray(story.events) &&
      Array.isArray(story.explained) &&
      Array.isArray(story.follow) &&
      Array.isArray(story.context) &&
      figures &&
      requests
    ) {
      const requestRecordRefs = requests.flatMap((q) => {
        if (!q || typeof q !== 'object') return [];
        const refsOut = [];
        if (isValidIndex(q.recordIndex, records)) refsOut.push(q.recordIndex);
        if (ANSWER_EVIDENCE_REQUIRED.has(q.answer) && isValidIndex(q.answerRecordIndex, records)) {
          refsOut.push(q.answerRecordIndex);
        }
        if (DELIVERY_EVIDENCE_REQUIRED.has(q.delivery) && isValidIndex(q.deliveryRecordIndex, records)) {
          refsOut.push(q.deliveryRecordIndex);
        }
        return refsOut;
      });
      const directRecordIndices = [
        ...story.events.filter((idx) => isValidIndex(idx, records)),
        ...story.explained.filter((idx) => isValidIndex(idx, records)),
        ...story.follow.filter((idx) => isValidIndex(idx, records)),
        ...requestRecordRefs,
        ...figures.map((f) => f?.recordIndex).filter((idx) => isValidIndex(idx, records))
      ];
      const directSet = new Set(directRecordIndices);
      if (story.context.some((idx) => directSet.has(idx))) {
        recordIssue(
          codeTag,
          'CONTEXT_EVENTS_OVERLAP',
          'Bản ghi trong context bị trùng với events/explained/follow/requests/figures',
          `${baseLoc}.context`
        );
      }

      if (!hasInvalidRecordRef) {
        const usedRecords = new Set([
          ...directRecordIndices,
          ...story.context.filter((idx) => isValidIndex(idx, records))
        ]);
        if (usedRecords.size !== records.length) {
          recordIssue(codeTag, 'UNUSED_RECORDS', 'Có bản ghi trong records không được tham chiếu', `${baseLoc}.records`);
        }
      }

      if (sources && sources.length > 0 && !hasInvalidSourceRef) {
        const usedSources = new Set(
          records.map((r) => r?.sourceIndex).filter((idx) => isValidIndex(idx, sources))
        );
        if (usedSources.size !== sources.length) {
          recordIssue(codeTag, 'UNUSED_SOURCES', 'Có tài liệu trong sources không được tham chiếu', `${baseLoc}.sources`);
        }
      }
    }
  });

  return Object.freeze(issues);
}

export function validateStoryPayload(payload, issueGroups) {
  const issues = collectStoryContractIssues(payload, issueGroups);
  if (issues.length > 0) {
    const first = issues[0];
    fail(first.code, first.message, first.location, first.ruleId);
  }
  return payload;
}

export function parseReceiptSha256(rawInput) {
  if (typeof rawInput !== 'string' || !rawInput.trim()) {
    fail('RECEIPT_MISSING', 'Cần cung cấp mã băm SHA-256 từ biên nhận độc lập trước khi nạp', 'receipt');
  }
  const trimmed = rawInput.trim();
  if (SHA256_HEX_RE.test(trimmed)) {
    return trimmed.toLowerCase();
  }

  if (trimmed.startsWith('{')) {
    let parsed = null;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      fail('RECEIPT_JSON_INVALID', 'Biên nhận JSON không hợp lệ', 'receipt');
    }
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      (parsed.schemaVersion === STORY_SCHEMA_VERSION || Array.isArray(parsed.stories))
    ) {
      fail('RECEIPT_NOT_INDEPENDENT', 'Không được dùng chính tệp gói dữ liệu làm biên nhận mã băm', 'receipt');
    }
    const candidate = parsed?.sha256 || parsed?.expectedSha256 || parsed?.bundleSha256 || '';
    if (typeof candidate === 'string' && SHA256_HEX_RE.test(candidate.trim())) {
      return candidate.trim().toLowerCase();
    }
    fail('RECEIPT_HASH_NOT_FOUND', 'Không tìm thấy trường sha256 64 ký tự hex hợp lệ trong biên nhận JSON', 'receipt');
  }

  const lineMatch = trimmed.match(/^([a-f0-9]{64})(?:\s+\*?[^\r\n]+)?$/im);
  if (lineMatch) {
    return lineMatch[1].toLowerCase();
  }

  fail('RECEIPT_FORMAT_INVALID', 'Mã băm biên nhận phải gồm đúng 64 ký tự thập lục phân (SHA-256)', 'receipt');
}

function toUint8Array(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  if (typeof input === 'string') {
    return new TextEncoder().encode(input);
  }
  fail('BYTES_EXPECTED', 'Đầu vào nạp gói phải là dãy byte hoặc chuỗi JSON thô', 'bytes');
}

export async function computeBytesSha256(inputBytes) {
  if (!globalThis.crypto?.subtle) {
    fail('WEB_CRYPTO_UNAVAILABLE', 'Môi trường hiện tại không hỗ trợ Web Crypto SHA-256', 'crypto.subtle');
  }
  const bytes = toUint8Array(inputBytes);
  const digestBuffer = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digestBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function buildDiscrepancies(payload, reviewDate, catalogIndex) {
  const diffs = [];
  if (catalogIndex.asOf && catalogIndex.asOf !== reviewDate) {
    diffs.push(
      Object.freeze({
        issueCode: 'GLOBAL',
        field: 'asOf',
        publicLocation: 'public/data/issue-groups.json#asOf',
        privateLocation: 'ownerPreview.json#asOf',
        publicValue: catalogIndex.asOf,
        privateValue: `${payload.asOf} (${reviewDate})`
      })
    );
  }

  payload.stories.forEach((story, sIdx) => {
    const catEntry = catalogIndex.itemsByIssueCode.get(story.issueCode);
    const pubItem = catEntry.item;
    const itemLoc = `public/data/issue-groups.json#items[${catEntry.itemIndex}]`;
    const privLoc = `ownerPreview.json#stories[${sIdx}]`;

    if (String(pubItem.title || '').trim() !== story.title.trim()) {
      diffs.push(
        Object.freeze({
          issueCode: story.issueCode,
          field: 'title',
          publicLocation: `${itemLoc}.title`,
          privateLocation: `${privLoc}.title`,
          publicValue: pubItem.title,
          privateValue: story.title
        })
      );
    }

    const primaryFigText = `${story.figures[0].label}: ${story.figures[0].valueText}`;
    if (String(pubItem.amount || '').trim() !== story.figures[0].valueText.trim()) {
      diffs.push(
        Object.freeze({
          issueCode: story.issueCode,
          field: 'amount / figures[0]',
          publicLocation: `${itemLoc}.amount`,
          privateLocation: `${privLoc}.figures[0]`,
          publicValue: pubItem.amount,
          privateValue: `${primaryFigText} (${story.figures[0].note})`
        })
      );
    }
  });

  return Object.freeze(diffs);
}

function deepFreezeStory(story) {
  const cloned = structuredClone(story);
  cloned.docs.forEach((pair) => Object.freeze(pair));
  Object.freeze(cloned.docs);
  cloned.sources.forEach((src) => Object.freeze(src));
  Object.freeze(cloned.sources);
  cloned.records.forEach((rec) => Object.freeze(rec));
  Object.freeze(cloned.records);
  cloned.figures.forEach((fig) => Object.freeze(fig));
  Object.freeze(cloned.figures);
  cloned.requests.forEach((req) => Object.freeze(req));
  Object.freeze(cloned.requests);
  Object.freeze(cloned.events);
  Object.freeze(cloned.explained);
  Object.freeze(cloned.follow);
  Object.freeze(cloned.context);
  return Object.freeze(cloned);
}

export function resolveStoryRequests(story, prebuiltRefs = null) {
  if (!story || !Array.isArray(story.requests) || story.requests.length === 0) {
    return Object.freeze([]);
  }
  const sources = Array.isArray(story.sources) ? story.sources : [];
  const records = Array.isArray(story.records) ? story.records : [];
  const refs =
    prebuiltRefs ||
    records.map((rec, id) =>
      Object.freeze({
        ...rec,
        id,
        source: sources[rec.sourceIndex] || null
      })
    );

  return Object.freeze(
    story.requests.map((req, qIdx) => {
      const reqLoc = `${story.issueCode || 'story'}.requests[${qIdx}]`;
      if (!isValidIndex(req.recordIndex, refs) || refs[req.recordIndex].quote !== true) {
        fail(
          'REQUEST_RECORD_INVALID',
          'Ý hỏi của cư dân phải trỏ tới bản ghi trích dẫn trực tiếp hợp lệ',
          `${reqLoc}.recordIndex`,
          'sll.rule.requestTrace'
        );
      }
      const questionRecord = refs[req.recordIndex];

      const hasAnswerIdx = req.answerRecordIndex !== undefined && req.answerRecordIndex !== null;
      if (req.answer === 'unconfirmed' && hasAnswerIdx) {
        fail(
          'UNCONFIRMED_ANSWER_HAS_EVIDENCE',
          'Trạng thái trả lời chưa xác nhận nhưng vẫn gắn answerRecordIndex — báo AM đối chiếu mâu thuẫn',
          `${reqLoc}.answerRecordIndex`,
          'sll.rule.responseAndDelivery'
        );
      }
      if (ANSWER_EVIDENCE_REQUIRED.has(req.answer) && !hasAnswerIdx) {
        fail(
          'MISSING_ANSWER_EVIDENCE',
          `Kết quả trả lời "${STORY_REPLY_LABELS[req.answer] || req.answer}" thiếu chứng cứ answerRecordIndex độc lập`,
          `${reqLoc}.answerRecordIndex`,
          'sll.rule.responseAndDelivery'
        );
      }
      let answerRecord = null;
      if (ANSWER_EVIDENCE_REQUIRED.has(req.answer) && hasAnswerIdx) {
        if (!isValidIndex(req.answerRecordIndex, refs) || req.answerRecordIndex === req.recordIndex) {
          fail(
            req.answerRecordIndex === req.recordIndex ? 'ANSWER_USES_QUESTION_RECORD' : 'ANSWER_RECORD_OUT_OF_RANGE',
            'Nguồn chứng cứ phản hồi không hợp lệ hoặc trùng nguồn câu hỏi',
            `${reqLoc}.answerRecordIndex`,
            'sll.rule.responseAndDelivery'
          );
        }
        answerRecord = refs[req.answerRecordIndex];
      }

      const deliveryVisible = req.delivery !== 'not_applicable';
      const hasDeliveryIdx = req.deliveryRecordIndex !== undefined && req.deliveryRecordIndex !== null;
      if (!deliveryVisible && hasDeliveryIdx) {
        fail(
          'INVALID_DELIVERY_EVIDENCE',
          'Trạng thái not_applicable không được gắn chứng cứ giao hồ sơ',
          `${reqLoc}.deliveryRecordIndex`,
          'sll.rule.responseAndDelivery'
        );
      }
      if (req.delivery === 'unconfirmed' && hasDeliveryIdx) {
        fail(
          'UNCONFIRMED_DELIVERY_HAS_EVIDENCE',
          'Trạng thái hồ sơ chưa xác nhận nhưng vẫn gắn deliveryRecordIndex — báo AM đối chiếu mâu thuẫn',
          `${reqLoc}.deliveryRecordIndex`,
          'sll.rule.responseAndDelivery'
        );
      }
      if (DELIVERY_EVIDENCE_REQUIRED.has(req.delivery) && !hasDeliveryIdx) {
        fail(
          'MISSING_DELIVERY_EVIDENCE',
          `Trạng thái hồ sơ "${STORY_DELIVERY_LABELS[req.delivery] || req.delivery}" thiếu chứng cứ deliveryRecordIndex độc lập`,
          `${reqLoc}.deliveryRecordIndex`,
          'sll.rule.responseAndDelivery'
        );
      }
      let deliveryRecord = null;
      if (DELIVERY_EVIDENCE_REQUIRED.has(req.delivery) && hasDeliveryIdx) {
        if (!isValidIndex(req.deliveryRecordIndex, refs) || req.deliveryRecordIndex === req.recordIndex) {
          fail(
            req.deliveryRecordIndex === req.recordIndex ? 'DELIVERY_USES_QUESTION_RECORD' : 'DELIVERY_RECORD_OUT_OF_RANGE',
            'Nguồn chứng cứ giao hồ sơ không hợp lệ hoặc trùng nguồn câu hỏi',
            `${reqLoc}.deliveryRecordIndex`,
            'sll.rule.responseAndDelivery'
          );
        }
        deliveryRecord = refs[req.deliveryRecordIndex];
      }

      return Object.freeze({
        index: qIdx,
        question: req.question,
        result: req.result,
        answer: req.answer,
        answerLabel: STORY_REPLY_LABELS[req.answer] || '',
        delivery: req.delivery,
        deliveryVisible,
        deliveryLabel: deliveryVisible ? (STORY_DELIVERY_LABELS[req.delivery] || '') : '',
        questionRecordIndex: req.recordIndex,
        questionRecord,
        answerRecordIndex: answerRecord ? req.answerRecordIndex : null,
        answerRecord,
        deliveryRecordIndex: deliveryRecord ? req.deliveryRecordIndex : null,
        deliveryRecord
      });
    })
  );
}

export function summarizeStoryRequestStatuses(requestEntries = []) {
  const answers = {
    answered: 0,
    partial: 0,
    explicit_refusal: 0,
    unconfirmed: 0
  };
  const deliveries = {
    scheduled: 0,
    viewed: 0,
    partial: 0,
    complete: 0,
    unconfirmed: 0,
    not_applicable: 0
  };

  for (const entry of requestEntries || []) {
    if (Object.hasOwn(answers, entry.answer)) {
      answers[entry.answer] += 1;
    }
    if (Object.hasOwn(deliveries, entry.delivery)) {
      deliveries[entry.delivery] += 1;
    }
  }

  return Object.freeze({
    totalRequests: (requestEntries || []).length,
    confirmedAnswers: answers.answered + answers.partial + answers.explicit_refusal,
    answers: Object.freeze(answers),
    deliveries: Object.freeze(deliveries)
  });
}

export function adaptStoryBundle(payload, issueGroups, verifiedSha256 = '') {
  const catalogIndex = buildCatalogIndex(issueGroups);
  validateStoryPayload(payload, catalogIndex);

  const reviewDate = formatReviewDate(payload.asOf);
  const byCode = new Map();
  const adaptedList = [];

  payload.stories.forEach((rawStory) => {
    const story = deepFreezeStory(rawStory);
    const catEntry = catalogIndex.itemsByIssueCode.get(story.issueCode);
    const refs = story.records.map((rec, id) =>
      Object.freeze({
        ...rec,
        id,
        source: story.sources[rec.sourceIndex]
      })
    );
    const primaryFig = story.figures[0];
    const primaryFigure = Object.freeze({
      label: primaryFig.label,
      valueText: primaryFig.valueText,
      note: primaryFig.note,
      recordIndex: primaryFig.recordIndex
    });

    const explainedEntries = Object.freeze(story.explained.map((idx) => refs[idx]));
    const followEntries = Object.freeze(story.follow.map((idx) => refs[idx]));
    const eventEntries = Object.freeze(story.events.map((idx) => refs[idx]));
    const contextEntries = Object.freeze(story.context.map((idx) => refs[idx]));
    const requestEntries = resolveStoryRequests(story, refs);

    const closingSection =
      requestEntries.length > 0
        ? Object.freeze({
            mode: 'requests',
            heading: 'Việc cần làm tiếp',
            docs: Object.freeze([]),
            requests: requestEntries,
            nextAction: story.nextAction
          })
        : Object.freeze({
            mode: 'docs_check',
            heading: 'Điểm cần đối chiếu',
            docs: Object.freeze(
              story.docs.map(([docTitle, question]) => Object.freeze({ docTitle, question }))
            ),
            requests: Object.freeze([]),
            nextAction: story.nextAction
          });

    const anchorSummaryFigure = `${primaryFigure.label}: ${primaryFigure.valueText}`;
    const slideAnchor = Object.freeze({
      code: story.issueCode,
      title: story.title,
      titleEn: story.title,
      amount: anchorSummaryFigure,
      amountEn: anchorSummaryFigure,
      note: primaryFigure.note,
      pl: catEntry.item.pl,
      hasStory: true
    });

    const searchParts = [
      story.issueCode,
      catEntry.item.chapter,
      catEntry.item.pl,
      story.portalRightLabel,
      story.topicLabel,
      story.short,
      story.title,
      story.lead,
      story.impact,
      story.explainTitle,
      story.gap,
      story.nextAction,
      ...story.figures.flatMap((f) => [f.label, f.valueText, f.note]),
      ...story.docs.flatMap(([docTitle, q]) => [docTitle, q]),
      ...story.requests.flatMap((r) => [r.question, r.result]),
      ...story.sources.flatMap((src) => [src.displayName, src.docType, src.docDate, src.note]),
      ...story.records.flatMap((rec) => [rec.pageLabel, rec.dateLabel, rec.text])
    ];
    const searchIndexText = searchParts
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const adapted = Object.freeze({
      issueCode: story.issueCode,
      rawRightId: catEntry.rawRightId,
      portalRightId: story.portalRightId,
      portalRightLabel: story.portalRightLabel,
      asOf: payload.asOf,
      reviewDate,
      language: 'vi',
      primaryFigure,
      summary: Object.freeze({
        topicLabel: story.topicLabel,
        short: story.short,
        title: story.title,
        lead: story.lead,
        impact: story.impact,
        explainTitle: story.explainTitle,
        gap: story.gap,
        nextAction: story.nextAction
      }),
      explainedEntries,
      followEntries,
      eventEntries,
      contextEntries,
      requestEntries,
      closingSection,
      slideAnchor,
      searchIndexText,
      story
    });

    byCode.set(story.issueCode, adapted);
    adaptedList.push(adapted);
  });

  const discrepancies = buildDiscrepancies(payload, reviewDate, catalogIndex);

  return Object.freeze({
    schemaVersion: payload.schemaVersion,
    audience: payload.audience,
    asOf: payload.asOf,
    reviewDate,
    sha256: verifiedSha256 ? String(verifiedSha256).toLowerCase() : '',
    stories: Object.freeze(adaptedList),
    byCode,
    discrepancies
  });
}

export async function loadVerifiedStoryBundle(rawBytes, expectedReceiptInput, issueGroups) {
  const expectedSha256 = parseReceiptSha256(expectedReceiptInput);
  const bytes = toUint8Array(rawBytes);
  const actualSha256 = await computeBytesSha256(bytes);

  if (actualSha256 !== expectedSha256) {
    fail(
      'SHA256_MISMATCH',
      `Mã băm SHA-256 của tệp (${actualSha256.slice(0, 12)}…) không khớp biên nhận độc lập (${expectedSha256.slice(0, 12)}…)`,
      'sha256'
    );
  }

  let parsedPayload = null;
  try {
    const jsonText = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    parsedPayload = JSON.parse(jsonText);
  } catch {
    fail('JSON_PARSE_ERROR', 'Tệp đầu vào không phải JSON UTF-8 hợp lệ', 'json');
  }

  return adaptStoryBundle(parsedPayload, issueGroups, actualSha256);
}

export function createAsyncLoadGuard() {
  let activeSeq = 0;
  return Object.freeze({
    begin() {
      activeSeq += 1;
      return activeSeq;
    },
    invalidate() {
      activeSeq += 1;
      return activeSeq;
    },
    isCurrent(token) {
      return Number.isInteger(token) && token > 0 && token === activeSeq;
    }
  });
}

export function getAdaptedStory(storyRegistry, issueCode) {
  if (!storyRegistry?.byCode || !issueCode) return null;
  return storyRegistry.byCode.get(String(issueCode).trim().toUpperCase()) || null;
}

export function getAnchorItemView(catalogItem, storyRegistry = null) {
  if (!catalogItem) return null;
  const adapted = getAdaptedStory(storyRegistry, catalogItem.code);
  if (adapted) {
    return adapted.slideAnchor;
  }
  return {
    code: catalogItem.code,
    title: catalogItem.title,
    titleEn: catalogItem.titleEn || catalogItem.title,
    amount: catalogItem.amount,
    amountEn: catalogItem.amountEn || catalogItem.amount,
    pl: catalogItem.pl,
    hasStory: false
  };
}

export function getListItemView(catalogItem, storyRegistry = null, lang = 'vi') {
  if (!catalogItem) return null;
  const adapted = getAdaptedStory(storyRegistry, catalogItem.code);
  if (!adapted) {
    return {
      mode: 'legacy',
      hasStory: false,
      code: catalogItem.code,
      item: catalogItem
    };
  }
  return {
    mode: 'story',
    hasStory: true,
    code: adapted.issueCode,
    rightId: adapted.rawRightId,
    portalRightId: adapted.portalRightId,
    portalRightLabel: adapted.portalRightLabel,
    level: catalogItem.level,
    pl: catalogItem.pl,
    chapter: catalogItem.chapter,
    topicLabel: adapted.summary.topicLabel,
    title: adapted.summary.title,
    lead: adapted.summary.lead,
    impact: adapted.summary.impact,
    primaryFigure: adapted.primaryFigure,
    explainTitle: adapted.summary.explainTitle,
    explainedEntries: adapted.explainedEntries,
    gap: adapted.summary.gap,
    followEntries: adapted.followEntries,
    requestEntries: adapted.requestEntries,
    closingSection: adapted.closingSection,
    nextAction: adapted.summary.nextAction,
    reviewDate: adapted.reviewDate,
    sourceCount: adapted.story.sources.length,
    languageNoticeNeeded: lang !== 'vi',
    adaptedStory: adapted
  };
}

export function matchesPortalItemQuery(catalogItem, rawQuery, storyRegistry = null) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return true;
  if (!catalogItem) return false;

  const adapted = getAdaptedStory(storyRegistry, catalogItem.code);
  if (adapted) {
    return adapted.searchIndexText.includes(q);
  }

  return (
    catalogItem.code.toLowerCase().includes(q) ||
    catalogItem.title.toLowerCase().includes(q) ||
    Boolean(catalogItem.titleEn && catalogItem.titleEn.toLowerCase().includes(q)) ||
    catalogItem.chapter.toLowerCase().includes(q) ||
    catalogItem.pl.toLowerCase().includes(q) ||
    catalogItem.amount.toLowerCase().includes(q) ||
    Boolean(catalogItem.amountEn && catalogItem.amountEn.toLowerCase().includes(q)) ||
    Boolean(catalogItem.fund && catalogItem.fund.toLowerCase().includes(q)) ||
    Boolean(catalogItem.agency && catalogItem.agency.toLowerCase().includes(q)) ||
    Boolean(catalogItem.verified && catalogItem.verified.toLowerCase().includes(q)) ||
    Boolean(catalogItem.verifiedEn && catalogItem.verifiedEn.toLowerCase().includes(q)) ||
    Boolean(catalogItem.legalBasis && catalogItem.legalBasis.toLowerCase().includes(q)) ||
    Boolean(catalogItem.legalBasisEn && catalogItem.legalBasisEn.toLowerCase().includes(q))
  );
}
