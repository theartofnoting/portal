const CATEGORY_DEFS = [
  {
    id: 'finance_gov',
    labelVi: 'TÀI CHÍNH & QUẢN TRỊ',
    labelEn: 'FINANCE & GOVERNANCE',
    descVi: 'Bảo toàn tiền quỹ, phân định chi phí 5 khối chức năng và minh bạch hồ sơ kiểm toán.',
    descEn: 'Fund preservation, 5-block cost allocation fairness, and independent audit transparency.',
    rightIds: ['R1', 'R2', 'R4']
  },
  {
    id: 'democracy_safety',
    labelVi: 'DÂN CHỦ & AN TOÀN CÔNG TRÌNH',
    labelEn: 'GOVERNANCE & BUILDING SAFETY',
    descVi: 'Kiện toàn Ban quản trị hợp pháp đủ 5 tháp và bảo đảm an toàn PCCC, thang máy, nước sạch.',
    descEn: 'Lawful 5-tower Board election and fire safety, elevator, and water-tank compliance.',
    rightIds: ['R3', 'R5']
  }
];

const TOPIC_META = {
  R1: {
    accent: 'gold',
    coverFactsVi: [
      { label: 'QBT liệt kê (03/12/2026)', value: '50,80 tỷ', tone: 'gold' },
      { label: 'Giao dịch HSBC cần đối ứng', value: '98 GD · 3,49 tỷ', tone: 'crimson' },
      { label: 'Hạng mục trùng hai dự toán', value: '09 mục (NS01–09)', tone: 'teal' }
    ],
    coverFactsEn: [
      { label: 'Listed Maintenance Fund', value: '50.80B', tone: 'gold' },
      { label: 'HSBC Entries to Match', value: '98 · 3.49B', tone: 'crimson' },
      { label: 'Dual-Budget Overlap Items', value: '09 (NS01–09)', tone: 'teal' }
    ]
  },
  R2: {
    accent: 'teal',
    coverFactsVi: [
      { label: 'HĐ 9554 Camera (QBT đã chi)', value: '1,36 tỷ', tone: 'teal' },
      { label: 'Hồ bơi & Sauna (BT11)', value: '1,97 tỷ', tone: 'gold' },
      { label: 'Công nợ khai thác quá hạn', value: '493,2 tr', tone: 'crimson' }
    ],
    coverFactsEn: [
      { label: 'CCTV Contract 9554 Paid', value: '1.36B', tone: 'teal' },
      { label: 'Pool & Sauna (BT11)', value: '1.97B', tone: 'gold' },
      { label: 'Overdue Exploitation Debt', value: '493.2M', tone: 'crimson' }
    ]
  },
  R3: {
    accent: 'crimson',
    coverFactsVi: [
      { label: 'Nhiệm kỳ BQT 2023–2026', value: 'Hết 22/11/2026', tone: 'crimson' },
      { label: 'Đại diện Tháp 4 (từ QĐ 210)', value: 'Đang khuyết', tone: 'gold' },
      { label: 'Biên bản HNNCC 2026', value: '32,80% vs 34,02%', tone: 'teal' }
    ],
    coverFactsEn: [
      { label: '2023–2026 Board Term', value: 'Ended 22/11/2026', tone: 'crimson' },
      { label: 'Tower 4 Seat (Dec. 210)', value: 'Vacant', tone: 'gold' },
      { label: '2026 AGM Vote Ratio', value: '32.80% vs 34.02%', tone: 'teal' }
    ]
  },
  R4: {
    accent: 'gold',
    coverFactsVi: [
      { label: 'Phí quản lý 750 căn hộ', value: '24,84 tỷ/năm', tone: 'gold' },
      { label: 'BCKT Quỹ vận hành 2025', value: 'Thiếu bản gốc', tone: 'crimson' },
      { label: 'Hồ sơ còn thiếu chứng từ', value: '21 hạng mục', tone: 'teal' }
    ],
    coverFactsEn: [
      { label: '750-Unit Service Fees', value: '24.84B/yr', tone: 'gold' },
      { label: '2025 Operating Audit', value: 'Missing Original', tone: 'crimson' },
      { label: 'Items Lacking Full Files', value: '21 Items', tone: 'teal' }
    ]
  },
  R5: {
    accent: 'crimson',
    coverFactsVi: [
      { label: 'Bình PCCC vs báo giá', value: '871 bình · 702 tr', tone: 'crimson' },
      { label: 'Bảo hiểm cháy nổ bắt buộc', value: '756,13 tr', tone: 'gold' },
      { label: 'HĐ thang máy Schindler', value: '8,79 tỷ (thiếu tr.12)', tone: 'teal' }
    ],
    coverFactsEn: [
      { label: 'Extinguishers vs Quote', value: '871 · 702M', tone: 'crimson' },
      { label: 'Mandatory Fire Insurance', value: '756.13M', tone: 'gold' },
      { label: 'Schindler Contract', value: '8.79B (p.12 miss)', tone: 'teal' }
    ]
  }
};

function buildDeckForRight(right, allItems, overview) {
  const items = allItems.filter((it) => it.rightId === right.id);
  const level1Items = items.filter((it) => it.level === 1);
  const meta = TOPIC_META[right.id] || TOPIC_META.R1;
  const zalo = right.zaloCard || {};
  const asOf = overview?.asOf || '15/12/2026';

  const anchorItems = (level1Items.length > 0 ? level1Items : items)
    .slice(0, 4)
    .map((it) => ({
      code: it.code,
      title: it.title,
      amount: it.amount,
      pl: it.pl
    }));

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
      factsVi: meta.coverFactsVi,
      factsEn: meta.coverFactsEn,
      footVi: zalo.footVi || `Dữ liệu đối chiếu đến ${asOf} · Đã ẩn danh 100% PII.`,
      footEn: zalo.footEn || `Records verified as of ${asOf} · 100% PII-anonymized.`
    },
    {
      index: 1,
      type: 'records',
      kickerVi: right.leftLabelVi || 'HỒ SƠ / GIẢI TRÌNH ĐÃ NÊU',
      kickerEn: right.leftLabelEn || 'RECORDS & EXPLANATIONS',
      titleVi: 'Hồ sơ & Giải trình đã nêu',
      titleEn: 'Submitted Schedules & Notices',
      bodyVi: right.leftTextVi,
      bodyEn: right.leftTextEn,
      footVi: `Phạm vi: ${right.rootCount} mã gốc${right.childCount ? ` + ${right.childCount} mã con` : ''} · Cập nhật ${asOf}`,
      footEn: `Scope: ${right.rootCount} root${right.childCount ? ` + ${right.childCount} child` : ''} codes · As of ${asOf}`
    },
    {
      index: 2,
      type: 'evidence',
      kickerVi: right.rightLabelVi || 'SAO KÊ & CHỨNG TỪ ĐỐI CHIẾU',
      kickerEn: right.rightLabelEn || 'STATEMENTS & CROSS-CHECKS',
      titleVi: 'Sao kê & Chứng từ đối chiếu',
      titleEn: 'Statements & Cross-Checks',
      bodyVi: right.rightTextVi,
      bodyEn: right.rightTextEn,
      footVi: 'Đối chiếu 2 chiều · Tách bạch dữ kiện đã ghi nhận với nội dung cần làm rõ.',
      footEn: 'Two-sided verification separating recorded facts from items requiring clarification.'
    },
    {
      index: 3,
      type: 'anchors',
      kickerVi: 'MÃ HỒ SƠ TRỌNG YẾU',
      kickerEn: 'ANCHOR AUDIT CODES',
      titleVi: 'Các mã tiêu biểu Mức 1 cần kiểm chứng',
      titleEn: 'Key Primary-Level Codes',
      anchorItems,
      totalCount: items.length,
      level1Count: level1Items.length,
      footVi: 'Bấm vào từng mã để mở thẳng hồ sơ chứng từ 4 phần tại Kho tra cứu.',
      footEn: 'Select any code pill to jump directly to its 4-part dossier in the Verifier.'
    },
    {
      index: 4,
      type: 'action',
      kickerVi: 'KIẾN NGHỊ & KÊNH TIẾP NHẬN',
      kickerEn: 'ACTION & CHANNELS',
      titleVi: 'Hướng xử lý hợp pháp cho cư dân',
      titleEn: 'Lawful Next Steps for Residents',
      bodyVi: right.actionNowVi,
      bodyEn: right.actionNowEn,
      channelsVi: right.channelsVi,
      channelsEn: right.channelsEn,
      footVi: zalo.footVi || 'Không tự quy kết trách nhiệm trước kết luận của cơ quan nhà nước.',
      footEn: zalo.footEn || 'Zero premature accusations prior to statutory findings.'
    }
  ];

  return {
    id: right.id,
    right,
    accent: meta.accent,
    items,
    level1Count: level1Items.length,
    coverFactsVi: meta.coverFactsVi,
    coverFactsEn: meta.coverFactsEn,
    slides
  };
}

export function buildReportCategories(issueGroups, overview) {
  const groups = issueGroups?.groups || [];
  const allItems = issueGroups?.items || [];
  const deckMap = {};
  for (const g of groups) {
    deckMap[g.id] = buildDeckForRight(g, allItems, overview);
  }

  return CATEGORY_DEFS.map((cat) => ({
    ...cat,
    decks: cat.rightIds.map((rid) => deckMap[rid]).filter(Boolean)
  })).filter((cat) => cat.decks.length > 0);
}

export function getRightDeck(issueGroups, rightId, overview) {
  const groups = issueGroups?.groups || [];
  const allItems = issueGroups?.items || [];
  const target = groups.find((g) => g.id === rightId) || groups[0];
  if (!target) return null;
  return buildDeckForRight(target, allItems, overview);
}
