import React, { useEffect, useMemo, useState } from 'react';
import ActionModal from './components/ActionModal.jsx';
import PrintableConsentSheet from './components/PrintableConsentSheet.jsx';
import RoadmapTab from './components/RoadmapTab.jsx';
import VerificationHub from './components/VerificationHub.jsx';
import RichText from './utils/renderRichText.jsx';
import { downloadZaloCardPng } from './utils/zaloCardCanvas.js';

const TAB_ROUTES = {
  overview: '#/tong-quan',
  roadmap: '#/lo-trinh',
  actions: '#/hanh-dong',
  verify: '#/kiem-chung'
};

function parseTabFromHash() {
  const h = (window.location.hash || '').toLowerCase();
  if (h.startsWith('#/lo-trinh')) return 'roadmap';
  if (h.startsWith('#/hanh-dong')) return 'actions';
  if (h.startsWith('#/kiem-chung')) return 'verify';
  return 'overview';
}

const STAKEHOLDER_TIERS = [
  {
    id: 'resident',
    badgeVi: 'Tầng 1 · Cư dân / Chủ hộ',
    badgeEn: 'Tier 1 · Homeowners & Tenants',
    titleVi: 'Ảnh hưởng gì tới nhà mình & làm gì ngay?',
    titleEn: 'How does this affect my unit & what do I do?',
    bodyVi: 'Quỹ 57,58 tỷ chưa có kiểm toán độc lập do cư dân chọn, Tháp 4 khuyết đại diện và nhiệm kỳ BQT đã kết thúc ngày 22/11/2026. Mỗi chủ hộ chỉ cần ký Phiếu đồng thuận & xác nhận trạng thái dự họp.',
    bodyEn: 'The 57.58B common fund awaits a resident-selected audit, Tower 4 has no Board seat, and the Board term ended on 22 Nov 2026. Sign the Consensus Sheet and confirm attendance.',
    ctaVi: 'Xem 05 Việc làm ngay →',
    ctaEn: 'Go to 5 Resident Actions →',
    tab: 'actions'
  },
  {
    id: 'working_group',
    badgeVi: 'Tầng 2 · Nhóm Phản biện / Tháp',
    badgeEn: 'Tier 2 · Tower Leads & Auditors',
    titleVi: 'Đối chiếu 130 mã gốc + 3 mã con theo chứng từ 1 chiều',
    titleEn: 'Trace all 130 root + 3 child codes cleanly',
    bodyVi: 'Toàn bộ 133 dòng đã ẩn danh 100% PII, tách bạch 20 mã Nội bộ HNNCC, kiểm soát 0 từ cấm và chuẩn bị bộ công cụ HNNCC chống ủy quyền khống vượt trần.',
    bodyEn: 'All 133 rows are PII-anonymized, separated from 20 internal AGM items, checked for neutral language, and paired with a Zero-PII proxy cap tool.',
    ctaVi: 'Mở Kiểm chứng 130 mã →',
    ctaEn: 'Open 130-Code Verifier →',
    tab: 'verify'
  },
  {
    id: 'authority',
    badgeVi: 'Tầng 3 · 06 Cơ quan Nhà nước',
    badgeEn: 'Tier 3 · 06 Statutory Agencies',
    titleVi: 'Phân tuyến đơn nhất — 0% trùng lặp thẩm quyền',
    titleEn: 'Single-remit routing — zero duplicate requests',
    bodyVi: 'UBND Phường giải quyết hết nhiệm kỳ & bầu mới 30 ngày; SXD kiểm tra QBT & 5 khối; Thuế đối ứng MST; PC07 kiểm tra PCCC; UBND TP giám sát 08 vận đơn 15/05/2025.',
    bodyEn: 'Ward oversees 30-day AGM election; Construction audits fund/5 blocks; Tax reviews filings; Fire Police checks PCCC; City Chairman tracks 2025 intake logs.',
    ctaVi: 'Xem Lộ trình & 06 Đơn →',
    ctaEn: 'View Roadmap & 06 Petitions →',
    tab: 'roadmap'
  }
];

export default function App() {
  const [lang, setLang] = useState('vi');
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('vista_theme') || 'light';
    } catch {
      return 'light';
    }
  });
  const [activeTab, setActiveTab] = useState(() => parseTabFromHash());
  const [activeTier, setActiveTier] = useState('resident');
  const [activeRightId, setActiveRightId] = useState('R1');
  const [modalType, setModalType] = useState(null);
  const [toast, setToast] = useState('');

  // Calculator inputs ("Quy đổi về Chính căn hộ của tôi")
  const [areaM2, setAreaM2] = useState(101.5);
  const [feeRate, setFeeRate] = useState(22000);

  // Verification tab deep-link filters
  const [verifyPetFilter, setVerifyPetFilter] = useState('ALL');
  const [verifyQuery, setVerifyQuery] = useState('');

  // Persisted completed checklist for A1..A5
  const [doneActions, setDoneActions] = useState(() => {
    try {
      const saved = localStorage.getItem('vista_done_actions_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Data bundles
  const [overview, setOverview] = useState(null);
  const [timeline, setTimeline] = useState(null);
  const [issueGroups, setIssueGroups] = useState(null);
  const [accountability, setAccountability] = useState(null);
  const [residentActions, setResidentActions] = useState(null);
  const [documents, setDocuments] = useState(null);
  const [communityFund, setCommunityFund] = useState(null);
  const [siteConfig, setSiteConfig] = useState(null);
  const [loadError, setLoadError] = useState('');

  const isVi = lang === 'vi';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('vista_theme', theme);
    } catch {
      // ignore storage failure
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onAfterPrint = () => document.documentElement.removeAttribute('data-print-mode');
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, []);

  useEffect(() => {
    const onHash = () => setActiveTab(parseTabFromHash());
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash) {
      try {
        window.history.replaceState(null, '', TAB_ROUTES.overview);
      } catch {
        window.location.hash = TAB_ROUTES.overview;
      }
    }
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    let alive = true;
    if (window.__PORTAL_BUNDLE__) {
      const b = window.__PORTAL_BUNDLE__;
      setOverview(b.overview);
      setTimeline(b.timeline);
      setIssueGroups(b.issues);
      setAccountability(b.accountability);
      setResidentActions(b.actions);
      setDocuments(b.documents);
      if (b.communityFund?.enabled === true) setCommunityFund(b.communityFund);
      if (b.config) setSiteConfig(b.config);
      return () => { alive = false; };
    }

    async function loadAll() {
      try {
        const files = [
          './data/overview-metrics.json',
          './data/timeline.json',
          './data/issue-groups.json',
          './data/accountability.json',
          './data/resident-actions.json',
          './data/documents.json'
        ];
        const responses = await Promise.all(files.map((u) => fetch(u)));
        for (const r of responses) {
          if (!r.ok) throw new Error(`HTTP ${r.status} loading ${r.url}`);
        }
        const [ov, tl, ig, acc, act, docs] = await Promise.all(responses.map((r) => r.json()));
        if (!alive) return;
        setOverview(ov);
        setTimeline(tl);
        setIssueGroups(ig);
        setAccountability(acc);
        setResidentActions(act);
        setDocuments(docs);

        // Optional community-fund.json & site-config.json
        try {
          const cfRes = await fetch('./data/community-fund.json');
          if (cfRes.ok) {
            const cf = await cfRes.json();
            if (alive && cf?.enabled === true) setCommunityFund(cf);
          }
        } catch {
          // optional file not present by default
        }
        try {
          const cfgRes = await fetch('./config/site-config.json');
          if (cfgRes.ok) {
            const cfg = await cfgRes.json();
            if (alive) setSiteConfig(cfg);
          }
        } catch {
          // optional config
        }
      } catch (err) {
        if (alive) setLoadError(err?.message || 'Failed to load portal datasets.');
      }
    }
    loadAll();
    return () => { alive = false; };
  }, []);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }

  async function handleCopy(text) {
    const doneMsg = isVi ? 'Đã sao chép vào bộ nhớ tạm!' : 'Copied to clipboard!';
    const failMsg = isVi ? 'Không thể tự sao chép — hãy chọn và Ctrl+C.' : 'Please select and press Ctrl+C.';
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(doneMsg);
        return;
      }
    } catch {
      // Fall through to textarea copy fallback
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(ok ? doneMsg : failMsg);
    } catch {
      showToast(failMsg);
    }
  }

  function triggerPrint(mode) {
    document.documentElement.setAttribute('data-print-mode', mode);
    window.print();
  }

  function navigateTab(tabKey) {
    const hash = TAB_ROUTES[tabKey] || TAB_ROUTES.overview;
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    setActiveTab(tabKey);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleNavigateTarget(target = {}) {
    if (target.rightId) setActiveRightId(target.rightId);
    if (target.petId) {
      setVerifyPetFilter(target.petId);
    } else if (target.targetTab === 'verify' && !target.petId) {
      setVerifyPetFilter('ALL');
    }
    if (target.issueId && target.targetTab === 'verify') {
      setVerifyQuery(target.issueId);
    } else if (target.targetTab === 'verify' && !target.issueId) {
      setVerifyQuery('');
    }

    const nextTab = target.targetTab || 'overview';
    navigateTab(nextTab);

    if (nextTab === 'actions' && target.actionId) {
      setTimeout(() => {
        const el = document.getElementById(`action-${target.actionId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    }
  }

  function toggleActionDone(id) {
    setDoneActions((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem('vista_done_actions_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  }

  const activeRight = useMemo(() => {
    const list = issueGroups?.groups || [];
    return list.find((g) => g.id === activeRightId) || list[0] || null;
  }, [issueGroups, activeRightId]);

  const activeTierObj = useMemo(
    () => STAKEHOLDER_TIERS.find((t) => t.id === activeTier) || STAKEHOLDER_TIERS[0],
    [activeTier]
  );

  // Household calculator calculations (strictly client-side proportions)
  const numericArea = Math.max(20, Math.min(600, Number(areaM2) || 101.5));
  const monthlyFeeM = (numericArea * feeRate) / 1e6;
  const yearlyFeeM = monthlyFeeM * 12;
  const threeYearFeeM = yearlyFeeM * 3;
  const votingBaseSqm = siteConfig?.votingBaseSqm || 95422;
  const shareOfFundM = (numericArea / votingBaseSqm) * 57584.179;

  const doneCount = useMemo(() => {
    const acts = residentActions?.actions || [];
    return acts.filter((a) => doneActions[a.id]).length;
  }, [residentActions, doneActions]);

  if (loadError) {
    return (
      <div className="container main-stack">
        <div className="panel" style={{ padding: '24px' }}>
          <h2>{isVi ? 'Không thể tải dữ liệu cổng thông tin' : 'Unable to load portal data'}</h2>
          <p className="section-sub">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!overview || !timeline || !issueGroups || !accountability || !residentActions || !documents) {
    return (
      <div className="container main-stack">
        <div className="panel" style={{ padding: '24px' }}>
          <p className="section-sub">{isVi ? 'Đang tải dữ liệu giám sát đã ẩn danh (133 dòng)...' : 'Loading anonymized audit portal data...'}</p>
        </div>
      </div>
    );
  }

  const navItems = [
    { key: 'overview', href: TAB_ROUTES.overview, vi: 'Tổng quan', en: 'Overview' },
    { key: 'roadmap', href: TAB_ROUTES.roadmap, vi: 'Lộ trình & 06 Đơn', en: 'Roadmap & Petitions' },
    { key: 'actions', href: TAB_ROUTES.actions, vi: 'Hành động (05)', en: 'Actions (05)' },
    { key: 'verify', href: TAB_ROUTES.verify, vi: 'Kiểm chứng 130 mã', en: 'Verify 130 Codes' }
  ];

  const activeModalAction = (residentActions?.actions || []).find((a) => a.modalType === modalType);

  return (
    <>
      <div className="screen-app">
      <header className="site-header">
        <div className="container header-inner">
          <a
            href={TAB_ROUTES.overview}
            className="brand"
            onClick={(e) => { e.preventDefault(); navigateTab('overview'); }}
          >
            <span className="brand-mark" aria-hidden="true">VA</span>
            <span className="brand-text">
              <span className="brand-title">The Vista An Phú</span>
              <span className="brand-sub">
                {isVi ? 'Giám sát 750 hộ · 15/12/2026' : 'Resident Oversight · 15/12/2026'}
              </span>
            </span>
          </a>

          <nav className="header-nav" aria-label={isVi ? 'Điều hướng chính' : 'Primary navigation'}>
            {navItems.map((item) => (
              <a
                key={item.key}
                href={item.href}
                className={`nav-pill ${activeTab === item.key ? 'active' : ''}`}
                aria-current={activeTab === item.key ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  if (item.key === 'verify') {
                    setVerifyPetFilter('ALL');
                    setVerifyQuery('');
                  }
                  navigateTab(item.key);
                }}
              >
                {isVi ? item.vi : item.en}
              </a>
            ))}
          </nav>

          <div className="header-controls">
            <button
              type="button"
              className="ctrl-pill"
              onClick={() => setLang((l) => (l === 'vi' ? 'en' : 'vi'))}
              aria-label="Toggle language"
            >
              {lang === 'vi' ? 'EN' : 'VI'}
            </button>
            <button
              type="button"
              className="ctrl-pill"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label="Toggle theme"
            >
              {theme === 'light' ? (isVi ? 'Tối' : 'Dark') : (isVi ? 'Sáng' : 'Light')}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm hide-xs"
              onClick={() => navigateTab('actions')}
            >
              {isVi ? 'Làm ngay' : 'Act Now'}
            </button>
          </div>
        </div>
      </header>

      <main className="container main-stack">
        {activeTab === 'overview' && (
          <>
            {/* HERO */}
            <section className="hero-section">
              <div className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                <span>{isVi ? `Cập nhật ${overview.asOf} · ${overview.scope}` : `Updated ${overview.asOf} · 130 Root + 3 Child Codes`}</span>
              </div>

              <h1 className="hero-title">
                {isVi ? (
                  <>
                    Quỹ chung <span className="accent">57,58 tỷ</span> · BQT đã{' '}
                    <span className="accent">hết nhiệm kỳ 22/11/2026</span> — Cư dân cần biết & làm gì?
                  </>
                ) : (
                  <>
                    <span className="accent">57.58B VND</span> in common funds · Board{' '}
                    <span className="accent">term expired 22 Nov 2026</span> — What happens next?
                  </>
                )}
              </h1>

              <p className="hero-lead">
                {isVi
                  ? 'Tổng hợp trung lập, đọc hiểu trong 30 giây cho toàn thể cư dân, nhóm đại diện Tháp và cơ quan chức năng: thấy rõ 05 nhóm quyền lợi gắn với từng căn hộ và 05 hành động hợp pháp ngay lúc này.'
                  : 'Clear 30-second briefing for homeowners, tower representatives, and oversight agencies: 5 household rights, side-by-side records, and 5 immediate lawful steps.'}
              </p>

              <div className="btn-row">
                <button type="button" className="btn btn-primary" onClick={() => navigateTab('roadmap')}>
                  {isVi ? 'Xem Lộ trình & 06 Đơn →' : 'View Roadmap & 06 Petitions →'}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => navigateTab('actions')}>
                  {isVi ? 'Đi tới 05 Việc cư dân làm ngay' : 'Open 5 Immediate Actions'}
                </button>
                <button type="button" className="btn btn-soft" onClick={() => navigateTab('verify')}>
                  {isVi ? 'Tra cứu 133 dòng & SHA-256' : 'Browse 133 Rows & SHA-256'}
                </button>
              </div>

              <div className="avg-household-bar" role="note">
                <strong>{isVi ? 'Nguyên tắc trung lập:' : 'Neutrality Principle:'}</strong>{' '}
                {isVi ? overview.notice.vi : overview.notice.en}
              </div>
            </section>

            {/* 3-STAKEHOLDER QUICK SWITCHER */}
            <section className="section-block" aria-label={isVi ? 'Góc nhìn cho 3 đối tượng' : '3-Stakeholder View'}>
              <div className="stakeholder-strip panel">
                <div className="stakeholder-tabs" role="tablist">
                  {STAKEHOLDER_TIERS.map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTier === tier.id}
                      className={`stakeholder-tab ${activeTier === tier.id ? 'active' : ''}`}
                      onClick={() => setActiveTier(tier.id)}
                    >
                      {isVi ? tier.badgeVi : tier.badgeEn}
                    </button>
                  ))}
                </div>
                <div className="stakeholder-body">
                  <div>
                    <div className="stakeholder-title">{isVi ? activeTierObj.titleVi : activeTierObj.titleEn}</div>
                    <p className="stakeholder-desc">{isVi ? activeTierObj.bodyVi : activeTierObj.bodyEn}</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => navigateTab(activeTierObj.tab)}
                  >
                    {isVi ? activeTierObj.ctaVi : activeTierObj.ctaEn}
                  </button>
                </div>
              </div>
            </section>

            {/* COMPACT TIMELINE RIBBON LINKING TO FULL ROADMAP */}
            <section className="section-block section-divider">
              <div className="badge-row">
                <div>
                  <div className="kicker">{isVi ? 'Bối cảnh nhanh 2023–2026' : 'Rapid 2023–2026 Context'}</div>
                  <h2 className="section-title">{isVi ? '06 mốc chốt dẫn tới thời điểm hiện tại' : '06 Milestones Leading to Today'}</h2>
                </div>
                <button type="button" className="btn btn-soft btn-sm" onClick={() => navigateTab('roadmap')}>
                  {isVi ? 'Mở Sơ đồ Lộ trình đầy đủ (8 bước) →' : 'Open Full 8-Stage Roadmap →'}
                </button>
              </div>
              <div className="timeline-grid">
                {timeline.milestones.map((m, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`tl-card ${m.current ? 'current' : ''}`}
                    onClick={() => handleNavigateTarget({ targetTab: 'verify', issueId: m.issueId })}
                    title={isVi ? `Mở hồ sơ đối chiếu mã ${m.issueId}` : `Inspect code ${m.issueId}`}
                  >
                    <div className="tl-top">
                      <span className="tl-date">{m.date}</span>
                      {m.issueId && <span className="tl-code-chip">{m.issueId} →</span>}
                    </div>
                    <div className="tl-title">{isVi ? m.titleVi : m.titleEn}</div>
                    <div className="tl-desc">{isVi ? m.descVi : m.descEn}</div>
                  </button>
                ))}
              </div>
            </section>

            {/* 4-LAYER EXPOSURE + CALCULATOR */}
            <section className="section-block section-divider">
              <div>
                <div className="kicker">{isVi ? 'Quy mô tài chính & Quy đổi từng căn hộ' : 'Financial Exposure & Unit Scale'}</div>
                <h2 className="section-title">
                  {isVi ? '04 tầng số liệu tách bạch — không cộng gộp' : '04 Separate Exposure Layers — Never Summed'}
                </h2>
              </div>

              <div className="panel exposure-panel">
                <div className="exposure-grid">
                  {overview.exposureTiers.map((tier) => (
                    <div key={tier.id} className="exposure-item">
                      <div>
                        <div className="exposure-label">{isVi ? tier.titleVi : tier.titleEn}</div>
                        <div className="exposure-desc">{isVi ? tier.descVi : tier.descEn}</div>
                      </div>
                      <div className={`exposure-val tone-${tier.tone}`}>
                        {isVi ? tier.valueVi : tier.valueEn}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="avg-household-bar">
                  {isVi ? overview.avgPerUnit.viLine : overview.avgPerUnit.enLine}
                </div>

                {/* Personal Unit Calculator */}
                <div className="calc-panel">
                  <div className="badge-row">
                    <div className="box-kicker tone-navy" style={{ margin: 0 }}>
                      {isVi ? 'Quy đổi về chính căn hộ của tôi' : 'Estimate for My Own Apartment'}
                    </div>
                    <div className="btn-row">
                      {[71, 101.5, 142.2, 173].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          className={`btn btn-sm ${Number(areaM2) === preset ? 'btn-primary' : 'btn-outline'}`}
                          onClick={() => setAreaM2(preset)}
                        >
                          {preset} m²
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="calc-controls">
                    <label className="calc-field">
                      <span>{isVi ? 'Diện tích căn hộ (m²)' : 'Floor area (m²)'}</span>
                      <input
                        type="number"
                        min="20"
                        max="600"
                        step="0.5"
                        className="input-ctrl"
                        value={areaM2}
                        onChange={(e) => setAreaM2(e.target.value)}
                      />
                    </label>
                    <label className="calc-field">
                      <span>{isVi ? 'Đơn giá phí QLVH (đ/m²/tháng)' : 'Service fee rate (VND/m²/mo)'}</span>
                      <select
                        className="input-ctrl"
                        value={feeRate}
                        onChange={(e) => setFeeRate(Number(e.target.value))}
                      >
                        <option value={21500}>21.500 đ/m²</option>
                        <option value={22000}>22.000 đ/m²</option>
                      </select>
                    </label>
                  </div>

                  <div className="calc-results">
                    <div className="calc-stat">
                      <span>{isVi ? 'Tỷ trọng quỹ chung (57,58 tỷ)' : 'Share of listed common funds'}</span>
                      <strong className="tone-navy">~{shareOfFundM.toFixed(1)} {isVi ? 'triệu đ' : 'M VND'}</strong>
                    </div>
                    <div className="calc-stat">
                      <span>{isVi ? 'Phí quản lý đóng 01 năm' : 'Annual service fee contribution'}</span>
                      <strong className="tone-teal">~{yearlyFeeM.toFixed(1)} {isVi ? 'triệu đ/năm' : 'M VND/yr'}</strong>
                    </div>
                    <div className="calc-stat">
                      <span>{isVi ? 'Góp quỹ qua 01 nhiệm kỳ (3 năm)' : 'Over one 3-year Board term'}</span>
                      <strong className="tone-amber">~{threeYearFeeM.toFixed(1)} {isVi ? 'triệu đ' : 'M VND'}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 05 HOUSEHOLD RIGHTS SPLIT VIEW */}
            <section className="section-block section-divider">
              <div>
                <div className="kicker">{isVi ? '100% vấn đề quy về 05 nhóm quyền lợi' : 'All 133 Rows Mapped to 05 Household Rights'}</div>
                <h2 className="section-title">
                  {isVi ? 'Bấm từng quyền lợi để xem chứng từ 2 cột & hướng xử lý' : 'Select Each Right to Compare Two-Column Evidence'}
                </h2>
              </div>

              <div className="rights-tabs" role="tablist">
                {issueGroups.groups.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={activeRight?.id === g.id}
                    className={`right-tab ${activeRight?.id === g.id ? 'active' : ''}`}
                    onClick={() => setActiveRightId(g.id)}
                  >
                    <div className="right-tab-title">{isVi ? g.shortVi : g.shortEn}</div>
                    <div className="right-tab-metric">{isVi ? g.metricVi : g.metricEn}</div>
                  </button>
                ))}
              </div>

              {activeRight && (
                <div className="panel right-detail">
                  <div className="badge-row">
                    <div className="badges">
                      <span className="badge badge-teal">{isVi ? 'Đã ghi nhận trên chứng từ' : 'Verified in records'}</span>
                      <span className="badge badge-bronze">{isVi ? 'Đang đề nghị làm rõ' : 'Open for clarification'}</span>
                      <span className="badge badge-navy">
                        {activeRight.rootCount} {isVi ? 'mã gốc' : 'root'}
                        {activeRight.childCount ? ` + ${activeRight.childCount} ${isVi ? 'con' : 'child'}` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        downloadZaloCardPng({ right: activeRight, lang, asOf: overview.asOf });
                        showToast(isVi ? 'Đã tạo ảnh 4:5 chia sẻ Zalo!' : 'Downloaded 4:5 share image!');
                      }}
                    >
                      {isVi ? 'Tải ảnh Zalo 4:5' : 'Download 4:5 Card'}
                    </button>
                  </div>

                  <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
                    {isVi ? activeRight.titleVi : activeRight.titleEn}
                  </h3>

                  <div className="why-box">
                    <div className="box-kicker tone-amber">
                      {isVi ? 'Vì sao chủ căn hộ cần quan tâm?' : 'Why does this matter to homeowners?'}
                    </div>
                    <div>{isVi ? activeRight.whyCareVi : activeRight.whyCareEn}</div>
                  </div>

                  <div className="compare-grid">
                    <div className="compare-col compare-col-neutral">
                      <div className="box-kicker tone-navy">{isVi ? activeRight.leftLabelVi : activeRight.leftLabelEn}</div>
                      <div>{isVi ? activeRight.leftTextVi : activeRight.leftTextEn}</div>
                    </div>
                    <div className="compare-col compare-col-verified">
                      <div className="box-kicker tone-rust">{isVi ? activeRight.rightLabelVi : activeRight.rightLabelEn}</div>
                      <div>{isVi ? activeRight.rightTextVi : activeRight.rightTextEn}</div>
                    </div>
                  </div>

                  <div className="action-callout">
                    <div className="box-kicker tone-navy">{isVi ? 'Đề xuất hành động & Kênh tiếp nhận' : 'Recommended Action & Agency Channels'}</div>
                    <div style={{ marginBottom: '8px' }}>
                      <RichText text={isVi ? activeRight.actionNowVi : activeRight.actionNowEn} />
                    </div>
                    <div className="disclaimer-note">
                      <strong>{isVi ? 'Kênh kiến nghị:' : 'Channels:'}</strong> {isVi ? activeRight.channelsVi : activeRight.channelsEn}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* OPTIONAL COMMUNITY FUND TRANSPARENCY MODULE (Default OFF) */}
            {communityFund?.enabled && (
              <section className="section-block section-divider">
                <div className="panel" style={{ padding: '20px' }}>
                  <div className="kicker">{isVi ? 'Minh bạch Quỹ Cộng đồng (Tùy chọn)' : 'Community Transparency Fund'}</div>
                  <h3 style={{ margin: '4px 0 8px' }}>{isVi ? communityFund.titleVi : communityFund.titleEn}</h3>
                  <p className="section-sub">{isVi ? communityFund.noteVi : communityFund.noteEn}</p>
                </div>
              </section>
            )}
          </>
        )}

        {activeTab === 'roadmap' && (
          <RoadmapTab
            lang={lang}
            timeline={timeline}
            accountability={accountability}
            onNavigateTarget={handleNavigateTarget}
          />
        )}

        {activeTab === 'actions' && (
          <section id="sec-actions" className="section-block">
            <div className="roadmap-banner">
              <div>
                <div className="box-kicker tone-amber">
                  {isVi ? '05 việc cụ thể cho 750 chủ sở hữu & khách thuê hợp lệ' : '05 Concrete Actions for Owners & Valid Tenants'}
                </div>
                <h1 className="section-title">
                  {isVi ? 'Cư dân làm gì ngay hôm nay?' : 'What Can Residents Do Today?'}
                </h1>
                <p className="section-sub">
                  {isVi
                    ? 'Đánh dấu từng bước đã hoàn thành (tự động lưu trên trình duyệt của bạn) và mở công cụ sẵn sàng bên trong từng thẻ.'
                    : 'Track completed steps locally on your device and launch built-in templates and Zero-PII tools.'}
                </p>
              </div>
              <div className="progress-summary">
                <div className="badge badge-teal">
                  {doneCount} / {(residentActions.actions || []).length} {isVi ? 'việc đã đánh dấu' : 'completed'}
                </div>
                <div className="progress-track" aria-hidden="true">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.round((doneCount / Math.max(1, (residentActions.actions || []).length)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="action-list">
              {(residentActions.actions || []).map((act) => {
                const isDone = Boolean(doneActions[act.id]);
                return (
                  <article key={act.id} id={`action-${act.id}`} className={`action-card ${isDone ? 'done' : ''}`}>
                    <button
                      type="button"
                      className="check-box"
                      aria-pressed={isDone}
                      aria-label={isVi ? `Đánh dấu xong ${act.id}` : `Toggle ${act.id}`}
                      onClick={() => toggleActionDone(act.id)}
                    >
                      {isDone ? '✓' : ''}
                    </button>
                    <div className="action-body">
                      <div className="action-meta">
                        <span className="badge badge-navy">{act.id}</span>
                        <span>{isVi ? act.timeVi : act.timeEn}</span>
                        <span>·</span>
                        <span className="tone-amber" style={{ fontWeight: 700 }}>{isVi ? act.tagVi : act.tagEn}</span>
                      </div>
                      <h2 className="action-title">{isVi ? act.titleVi : act.titleEn}</h2>
                      <p className="action-desc">{isVi ? act.descVi : act.descEn}</p>
                      <p className="action-impact">
                        <strong>{isVi ? 'Tác động:' : 'Impact:'}</strong> {isVi ? act.impactVi : act.impactEn}
                      </p>
                      <div className="btn-row" style={{ marginTop: '6px' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setModalType(act.modalType)}
                        >
                          {isVi ? act.btnVi : act.btnEn}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* 8 Quick FAQs */}
            <div className="section-block section-divider">
              <div>
                <div className="kicker">{isVi ? 'Giải đáp nhanh 08 băn khoăn phổ biến' : '8 Quick Resident FAQs'}</div>
                <h2 className="section-title">{isVi ? 'Hiểu đúng quyền hạn trước khi ký đồng thuận' : 'Clear Answers Before You Sign'}</h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(overview.faqs || []).map((faq) => (
                  <details key={faq.id} className="details-card">
                    <summary>
                      <span>{isVi ? faq.qVi : faq.qEn}</span>
                      <span aria-hidden="true">+</span>
                    </summary>
                    <div className="details-body">
                      <RichText text={isVi ? faq.aVi : faq.aEn} />
                    </div>
                  </details>
                ))}
              </div>
            </div>

            {/* Guardrails */}
            <div className="section-block section-divider">
              <div className="guardrail-grid">
                <div className="guardrail-box">
                  <div className="box-kicker tone-navy">{isVi ? 'Bảo vệ dữ liệu cá nhân (Zero-PII)' : 'Zero-PII Architecture'}</div>
                  <p style={{ margin: 0, color: 'var(--muted)' }}>
                    {isVi
                      ? 'Cổng web hoàn toàn tĩnh, không máy chủ lưu CCCD/Sổ hồng/số điện thoại, kiểm tra SHA-256 chạy 100% trên trình duyệt.'
                      : 'Static architecture storing zero IDs, titles, or phone numbers; SHA-256 verification runs 100% locally in your browser.'}
                  </p>
                </div>
                <div className="guardrail-box">
                  <div className="box-kicker tone-amber">{isVi ? 'Ranh giới chứng cứ & Chống bắt bẻ' : 'Evidentiary Guardrails'}</div>
                  <p style={{ margin: 0, color: 'var(--muted)' }}>
                    {isVi
                      ? 'Chỉ nêu dữ kiện có chứng từ đối chiếu 2 cột; không tự quy kết tội danh hình sự và không thay thế kết luận của cơ quan nhà nước.'
                      : 'Presents documented side-by-side records only; strictly avoids criminal allegations or pre-judging statutory findings.'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'verify' && (
          <VerificationHub
            lang={lang}
            accountability={accountability}
            issueData={issueGroups}
            documentsData={documents}
            initialPetFilter={verifyPetFilter}
            initialQuery={verifyQuery}
            standalone={true}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            {isVi
              ? `Cổng Giám sát Cư dân The Vista An Phú · Phiên bản ${overview.asOf} · Tĩnh 100% (Zero-PII)`
              : `The Vista An Phu Resident Oversight Portal · Release ${overview.asOf} · 100% Static (Zero-PII)`}
          </div>
          <div className="btn-row">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => navigateTab('roadmap')}>
              {isVi ? 'Lộ trình & 06 Đơn' : 'Roadmap'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => navigateTab('verify')}>
              {isVi ? 'Kiểm chứng 133 dòng' : 'Verify 133 Rows'}
            </button>
            <button type="button" className="btn btn-outline btn-sm no-print" onClick={() => triggerPrint('summary')}>
              {isVi ? 'In A4' : 'Print A4'}
            </button>
          </div>
        </div>
      </footer>

      <ActionModal
        modalType={modalType}
        lang={lang}
        config={siteConfig}
        asOf={overview.asOf}
        isDone={activeModalAction ? Boolean(doneActions[activeModalAction.id]) : false}
        onToggleDone={activeModalAction ? () => toggleActionDone(activeModalAction.id) : undefined}
        onPrintConsent={() => {
          setModalType(null);
          window.setTimeout(() => triggerPrint('consent'), 40);
        }}
        onClose={() => setModalType(null)}
        onCopy={handleCopy}
      />

      {toast && <div className="toast" role="status">{toast}</div>}
      </div>

      <PrintableConsentSheet lang={lang} config={siteConfig} asOf={overview.asOf} />
    </>
  );
}
