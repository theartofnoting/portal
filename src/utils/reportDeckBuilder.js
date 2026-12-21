import { getAnchorItemView } from './storyAdapter.js';

function buildDeckForRight(right, allItems, overview, storyRegistry = null) {
  const items = allItems.filter((it) => it.rightId === right.id);
  const level1Items = items.filter((it) => it.level === 1);
  const accent = right.accent || 'gold';
  const coverFactsVi = right.coverFactsVi || [];
  const coverFactsEn = right.coverFactsEn || [];
  const zalo = right.zaloCard || {};
  const asOf = overview?.asOf || '';

  const anchorItems = (level1Items.length > 0 ? level1Items : items)
    .slice(0, 4)
    .map((it) => getAnchorItemView(it, storyRegistry));

  const slides = [
    {
      index: 0,
      type: 'summary',
      kickerVi: zalo.kickerVi || right.shortVi,
      kickerEn: zalo.kickerEn || right.shortEn,
      statVi: zalo.bigVi || right.metricVi,
      statEn: zalo.bigEn || right.metricEn,
      headlineVi: zalo.headlineVi || right.titleVi,
      headlineEn: zalo.headlineEn || right.titleEn,
      bodyVi: right.whyCareVi,
      bodyEn: right.whyCareEn,
      factsVi: coverFactsVi,
      factsEn: coverFactsEn,
      footVi: zalo.footVi || `Dữ liệu đối chiếu đến ${asOf} · Đã ẩn danh 100% PII.`,
      footEn: zalo.footEn || `Records verified as of ${asOf} · 100% PII-anonymized.`
    },
    {
      index: 1,
      type: 'records',
      kickerVi: right.leftLabelVi || 'HỒ SƠ VÀ GIẢI TRÌNH ĐÃ NÊU',
      kickerEn: right.leftLabelEn || 'RECORDS & EXPLANATIONS',
      titleVi: 'Hồ sơ và Giải trình đã nêu',
      titleEn: 'Submitted Schedules & Notices',
      bodyVi: right.leftTextVi,
      bodyEn: right.leftTextEn,
      footVi: `Phạm vi: ${right.rootCount} nội dung chính${right.childCount ? ` + ${right.childCount} tiểu mục chi tiết` : ''} · Cập nhật ${asOf}`,
      footEn: `Scope: ${right.rootCount} main${right.childCount ? ` + ${right.childCount} sub-items` : ' items'} · As of ${asOf}`
    },
    {
      index: 2,
      type: 'evidence',
      kickerVi: right.rightLabelVi || 'SAO KÊ VÀ CHỨNG TỪ ĐỐI CHIẾU',
      kickerEn: right.rightLabelEn || 'STATEMENTS & CROSS-CHECKS',
      titleVi: 'Sao kê và Chứng từ đối chiếu',
      titleEn: 'Statements & Cross-Checks',
      bodyVi: right.rightTextVi,
      bodyEn: right.rightTextEn,
      footVi: 'Đối chiếu 2 chiều · Tách bạch dữ kiện đã ghi nhận với nội dung cần làm rõ.',
      footEn: 'Two-sided verification separating recorded facts from items requiring clarification.'
    },
    {
      index: 3,
      type: 'anchors',
      kickerVi: 'NỘI DUNG TRỌNG YẾU',
      kickerEn: 'PRIMARY PETITION ITEMS',
      titleVi: 'Các nội dung kiến nghị chính cần kiểm chứng',
      titleEn: 'Key Primary Petition Items',
      anchorItems,
      totalCount: items.length,
      level1Count: level1Items.length,
      footVi: 'Bấm vào từng mã để mở thẳng hồ sơ chứng từ 4 phần tại Kho tra cứu.',
      footEn: 'Select any code pill to jump directly to its 4-part dossier in the Verifier.'
    },
    {
      index: 4,
      type: 'action',
      kickerVi: 'KIẾN NGHỊ VÀ CƠ QUAN TIẾP NHẬN',
      kickerEn: 'ACTION & CHANNELS',
      titleVi: 'Hướng xử lý hợp pháp cho cư dân',
      titleEn: 'Lawful Next Steps for Residents',
      bodyVi: right.actionNowVi,
      bodyEn: right.actionNowEn,
      channelsVi: right.channelsVi,
      channelsEn: right.channelsEn,
      footVi: zalo.footVi || 'Không tự quy kết trách nhiệm trước kết luận của cơ quan nhà nước.',
      footEn: zalo.footEn || 'Zero premature accusations prior to official authority findings.'
    }
  ];

  return {
    id: right.id,
    right,
    accent,
    items,
    level1Count: level1Items.length,
    coverFactsVi,
    coverFactsEn,
    slides
  };
}

export function buildReportCategories(issueGroups, overview, storyRegistry = null) {
  const categories = issueGroups?.categories || [];
  const groups = issueGroups?.groups || [];
  const allItems = issueGroups?.items || [];
  const deckMap = {};
  for (const g of groups) {
    deckMap[g.id] = buildDeckForRight(g, allItems, overview, storyRegistry);
  }

  return categories
    .map((cat) => ({
      ...cat,
      decks: (cat.rightIds || []).map((rid) => deckMap[rid]).filter(Boolean)
    }))
    .filter((cat) => cat.decks.length > 0);
}

export function getRightDeck(issueGroups, rightId, overview, storyRegistry = null) {
  const groups = issueGroups?.groups || [];
  const allItems = issueGroups?.items || [];
  const target = groups.find((g) => g.id === rightId) || groups[0];
  if (!target) return null;
  return buildDeckForRight(target, allItems, overview, storyRegistry);
}
