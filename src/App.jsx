import React, { useEffect, useMemo, useRef, useState } from 'react';
import ActionModal from './components/ActionModal.jsx';
import CardStackLightbox from './components/CardStackLightbox.jsx';
import PrintableConsentSheet from './components/PrintableConsentSheet.jsx';
import ReportsHub from './components/ReportsHub.jsx';
import RoadmapTab from './components/RoadmapTab.jsx';
import VerificationHub from './components/VerificationHub.jsx';
import RichText from './utils/renderRichText.jsx';
import { buildReportCategories, getRightDeck } from './utils/reportDeckBuilder.js';
import { downloadZaloCardPng } from './utils/zaloCardCanvas.js';

const TAB_ROUTES = {
  overview: '#/tong-quan',
  reports: '#/bao-cao',
  roadmap: '#/lo-trinh',
  actions: '#/hanh-dong',
  verify: '#/kiem-chung'
};

function parseRouteFromHash() {
  const raw = window.location.hash || '';
  const lower = raw.toLowerCase();
  if (lower.startsWith('#/bao-cao')) {
    const match = raw.match(/^#\/bao-cao\/(r[1-5])/i);
    return {
      tab: 'reports',
      rightId: match ? match[1].toUpperCase() : null
    };
  }
  if (lower.startsWith('#/lo-trinh')) return { tab: 'roadmap', rightId: null };
  if (lower.startsWith('#/hanh-dong')) return { tab: 'actions', rightId: null };
  if (lower.startsWith('#/kiem-chung')) return { tab: 'verify', rightId: null };
  return { tab: 'overview', rightId: null };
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
    badgeVi: 'Tầng 2 · Tổ Tháp / Kiểm toán',
    badgeEn: 'Tier 2 · Tower Leads & Auditors',
    titleVi: 'Đối chiếu 130 mã gốc + 3 mã con theo chứng từ 1 chiều',
    titleEn: 'Trace all 130 root + 3 child codes cleanly',
    bodyVi: 'Toàn bộ 133 dòng đã ẩn danh 100% PII, tách bạch 20 mã Nội bộ HNNCC, kiểm soát ngôn từ trung lập và đi kèm bộ công cụ HNNCC chống ủy quyền vượt trần.',
    bodyEn: 'All 133 rows are PII-anonymized, separated from 20 internal AGM items, checked for neutral language, and paired with a Zero-PII proxy cap tool.',
    ctaVi: 'Mở Kho tra cứu 133 mã →',
    ctaEn: 'Open 133-Code Verifier →',
    tab: 'verify'
  },
  {
    id: 'authority',
    badgeVi: 'Tầng 3 · 06 Cơ quan chức năng',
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
  const initialRoute = parseRouteFromHash();
  const [lang, setLang] = useState('vi');
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('vista_theme') || 'light';
    } catch {
      return 'light';
    }
  });
  const [activeTab, setActiveTab] = useState(initialRoute.tab);
  const [reportRightId, setReportRightId] = useState(initialRoute.rightId);
  const [activeTier, setActiveTier] = useState('resident');
  const [lightboxState, setLightboxState] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalType, setModalType] = useState(null);
  const [toast, setToast] = useState('');
  const [heroQuery, setHeroQuery] = useState('');
  const toastTimerRef = useRef(null);

  // Calculator inputs ("Quy đổi về Chính căn hộ của tôi")
  const [areaM2, setAreaM2] = useState(101.5);
  const [feeRate, setFeeRate] = useState(22000);

  // Verification tab deep-link filters
  const [verifyPetFilter, setVerifyPetFilter] = useState('ALL');
  const [verifyRightFilter, setVerifyRightFilter] = useState('ALL');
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
    const onHash = () => {
      const parsed = parseRouteFromHash();
      setActiveTab(parsed.tab);
      setReportRightId(parsed.rightId);
      setMobileMenuOpen(false);
    };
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
    if (!mobileMenuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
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
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2500);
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

  function navigateTab(tabKey, subRightId = null) {
    let hash = TAB_ROUTES[tabKey] || TAB_ROUTES.overview;
    if (tabKey === 'reports' && subRightId) {
      hash = `${TAB_ROUTES.reports}/${subRightId}`;
    }
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    setActiveTab(tabKey);
    setReportRightId(tabKey === 'reports' ? subRightId : null);
    setMobileMenuOpen(false);
    window.scrollTo(0, 0);
  }

  function handleHeroSearchSubmit(e) {
    e.preventDefault();
    setVerifyPetFilter('ALL');
    setVerifyRightFilter('ALL');
    setVerifyQuery(heroQuery.trim());
    navigateTab('verify');
  }

  function handleNavigateTarget(target = {}) {
    setLightboxState(null);

    if (target.rightId && target.targetTab !== 'verify') {
      navigateTab('reports', target.rightId);
      return;
    }

    if (target.targetTab === 'verify') {
      setVerifyPetFilter(target.petId || 'ALL');
      setVerifyRightFilter(target.rightId || 'ALL');
      setVerifyQuery(target.issueId || '');
      navigateTab('verify');
      return;
    }

    if (target.targetTab === 'reports') {
      navigateTab('reports', target.rightId || null);
      return;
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
      if (next[id]) {
        showToast(isVi ? `Đã đánh dấu hoàn thành ${id}` : `Marked ${id} as done`);
      }
      return next;
    });
  }

  function handleDownloadZalo(rightObj) {
    if (!rightObj || !overview) return;
    downloadZaloCardPng({ right: rightObj, lang, asOf: overview.asOf });
    showToast(isVi ? 'Đã tạo ảnh 4:5 chia sẻ Zalo!' : 'Downloaded 4:5 share image!');
  }

  const reportCategories = useMemo(() => {
    if (!issueGroups || !overview) return [];
    return buildReportCategories(issueGroups, overview);
  }, [issueGroups, overview]);

  const allReportDecks = useMemo(() => {
    return reportCategories.flatMap((c) => c.decks);
  }, [reportCategories]);

  const activeLightboxDeck = useMemo(() => {
    if (!lightboxState || !issueGroups || !overview) return null;
    return getRightDeck(issueGroups, lightboxState.rightId, overview);
  }, [lightboxState, issueGroups, overview]);

  const activeTierObj = useMemo(
    () => STAKEHOLDER_TIERS.find((t) => t.id === activeTier) || STAKEHOLDER_TIERS[0],
    [activeTier]
  );

  // Household calculator calculations (strictly client-side proportions)
  const numericArea = Math.max(20, Math.min(600, Number(areaM2) || 101.5));
  const votingSqmBase = siteConfig?.votingBaseSqm || 95422;
  const monthlyFeeM = (numericArea * feeRate) / 1e6;
  const yearlyFeeM = monthlyFeeM * 12;
  const threeYearFeeM = yearlyFeeM * 3;
  const shareOfFundM = (numericArea / votingSqmBase) * 57584.179;

  const doneCount = useMemo(() => {
    const acts = residentActions?.actions || [];
    return acts.filter((a) => doneActions[a.id]).length;
  }, [residentActions, doneActions]);

  if (loadError) {
    return (
      <div className="container main-stack">
        <div className="panel" style={{ padding: '24px' }}>
          <h2 className="section-title">{isVi ? 'Không thể tải dữ liệu cổng thông tin' : 'Unable to load portal data'}</h2>
          <p className="section-sub">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!overview || !timeline || !issueGroups || !accountability || !residentActions || !documents) {
    return (
      <div className="container main-stack" aria-busy="true">
        <div className="skeleton-card" />
        <div className="skeleton-card" style={{ height: '240px' }} />
        <p className="disclaimer-note">{isVi ? 'Đang nạp dữ liệu giám sát đã ẩn danh (133 dòng)...' : 'Loading anonymized audit portal data...'}</p>
      </div>
    );
  }

  const totalActions = (residentActions.actions || []).length;
  const endowedActionPct = doneCount === 0 ? 12 : Math.round((doneCount / Math.max(1, totalActions)) * 100);

  const navItems = [
    { key: 'overview', href: TAB_ROUTES.overview, vi: 'Tổng quan', en: 'Overview' },
    { key: 'reports', href: TAB_ROUTES.reports, vi: 'Báo cáo phản ánh', en: 'Issue Reports' },
    { key: 'roadmap', href: TAB_ROUTES.roadmap, vi: 'Diễn biến kiến nghị', en: 'Petition Timeline' },
    {
      key: 'actions',
      href: TAB_ROUTES.actions,
      vi: `Việc làm ngay (${doneCount}/${totalActions})`,
      en: `Actions (${doneCount}/${totalActions})`
    },
    { key: 'verify', href: TAB_ROUTES.verify, vi: 'Tra cứu 133 mã', en: '133-Code Verifier' }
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
              The Vista An Phú
            </a>

            <nav className="header-nav" aria-label={isVi ? 'Điều hướng chính' : 'Primary navigation'}>
              {navItems.map((item) => (
                <a
                  key={item.key}
                  href={item.href}
                  className={`nav-link-item ${activeTab === item.key ? 'active' : ''}`}
                  aria-current={activeTab === item.key ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    if (item.key === 'verify') {
                      setVerifyPetFilter('ALL');
                      setVerifyRightFilter('ALL');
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
              <div className="lang-segmented hide-mobile-ctrl" role="group" aria-label="Toggle language">
                <button
                  type="button"
                  data-lang="vi"
                  aria-pressed={lang === 'vi'}
                  className={`lang-seg-btn ${lang === 'vi' ? 'active' : ''}`}
                  onClick={() => setLang('vi')}
                >
                  Tiếng Việt
                </button>
                <button
                  type="button"
                  data-lang="en"
                  aria-pressed={lang === 'en'}
                  className={`lang-seg-btn ${lang === 'en' ? 'active' : ''}`}
                  onClick={() => setLang('en')}
                >
                  English
                </button>
              </div>

              <button
                type="button"
                className="theme-icon-btn hide-mobile-ctrl"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                aria-label="Toggle theme"
                title={theme === 'dark' ? (isVi ? 'Chuyển sang giao diện Sáng' : 'Switch to Light') : (isVi ? 'Chuyển sang giao diện Tối' : 'Switch to Dark')}
              >
                {theme === 'dark' ? '☀' : '☾'}
              </button>

              <button
                type="button"
                className="mobile-menu-btn"
                aria-label={isVi ? 'Mở menu điều hướng' : 'Toggle navigation menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
              >
                {mobileMenuOpen ? '✕' : '☰'}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div id="mobile-nav-drawer" className="mobile-nav-drawer">
              <div className="container mobile-drawer-inner">
                <div className="mobile-drawer-links">
                  {navItems.map((item) => (
                    <a
                      key={item.key}
                      href={item.href}
                      className={`mobile-drawer-link ${activeTab === item.key ? 'active' : ''}`}
                      onClick={(e) => {
                        e.preventDefault();
                        if (item.key === 'verify') {
                          setVerifyPetFilter('ALL');
                          setVerifyRightFilter('ALL');
                          setVerifyQuery('');
                        }
                        navigateTab(item.key);
                      }}
                    >
                      {isVi ? item.vi : item.en}
                    </a>
                  ))}
                </div>

                <div className="mobile-drawer-prefs">
                  <button
                    type="button"
                    className="ctrl-pill"
                    onClick={() => setLang((l) => (l === 'vi' ? 'en' : 'vi'))}
                  >
                    {lang === 'vi' ? 'Ngôn ngữ: Tiếng Việt → EN' : 'Language: English → VI'}
                  </button>
                  <button
                    type="button"
                    className="ctrl-pill"
                    onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  >
                    {theme === 'dark'
                      ? (isVi ? 'Giao diện: Tối → Sáng' : 'Theme: Dark → Light')
                      : (isVi ? 'Giao diện: Sáng → Tối' : 'Theme: Light → Dark')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </header>

        <main className={activeTab === 'overview' ? 'main-stack overview-stack' : 'container main-stack'}>
          {activeTab === 'overview' && (
            <>
              {/* CENTERED SERENE HERO + SEARCH + IMMEDIATE PEAK UNIT STRIP */}
              <section className="hero-band">
                <div className="container">
                  <div className="hero-center">
                    <h1 className="hero-title">
                      {isVi ? (
                        <>
                          <span>Quỹ chung 57,58 tỷ · BQT hết nhiệm kỳ 22/11/2026</span>
                          <span>Cư dân cần biết &amp; hành động thế nào?</span>
                        </>
                      ) : (
                        <>
                          <span>57.58B VND common funds · Board term ended 22 Nov 2026</span>
                          <span>What residents need to know &amp; do next</span>
                        </>
                      )}
                    </h1>

                    <p className="hero-lead">
                      {isVi
                        ? 'Tổng hợp trung lập từ 130 mã gốc + 3 mã con đã ẩn danh 100% thông tin cá nhân: tra cứu tác động tới từng căn hộ, xem 05 chủ đề phản ánh và theo dõi 06 kênh kiến nghị.'
                        : 'Neutral, 100% PII-anonymized synthesis across 130 root + 3 child codes: see unit-level financial impact, browse 5 visual briefing decks, and track all 6 statutory petitions.'}
                    </p>

                    <div className="hero-search-row">
                      <form className="hero-search-pill" onSubmit={handleHeroSearchSubmit}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: '10px', flexShrink: 0 }} aria-hidden="true">
                          <circle cx="11" cy="11" r="8" />
                          <path d="m21 21-4.3-4.3" />
                        </svg>
                        <input
                          type="search"
                          value={heroQuery}
                          onChange={(e) => setHeroQuery(e.target.value)}
                          aria-label={isVi ? 'Tìm kiếm nhanh trong 133 mã hồ sơ' : 'Search 133 audit codes'}
                          placeholder={isVi ? 'Tìm mã BT01, NH04, CQ01 hoặc nội dung...' : 'Search BT01, NH04, CQ01 or keywords...'}
                        />
                        <button type="submit" className="btn btn-primary hero-search-cta">
                          {isVi ? 'Tra cứu hồ sơ' : 'Search Records'}
                        </button>
                      </form>

                      <button type="button" className="btn btn-secondary" onClick={() => navigateTab('actions')}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="10" />
                          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                        </svg>
                        <span>{isVi ? '05 Việc làm ngay' : '05 Resident Actions'}</span>
                      </button>
                    </div>

                    <div className="hero-meta-strip">
                      {isVi
                        ? `${overview.scope} · 57,58 tỷ quỹ chung · 750 căn hộ · Cập nhật ${overview.asOf}`
                        : `130 root + 3 child codes · 57.58B common fund · 750 units · Updated ${overview.asOf}`}
                    </div>
                  </div>

                  {/* Peak Moment Immediately Visible: Household Calculator */}
                  <div className="unit-strip calc-panel" aria-label={isVi ? 'Quy đổi về chính căn hộ của tôi' : 'Estimate for my apartment'}>
                    <div className="unit-strip-left">
                      <div>
                        <div className="kicker">{isVi ? 'Quy đổi về chính căn hộ của tôi' : 'Estimate for my own apartment'}</div>
                        <h2 className="unit-strip-title">
                          {isVi ? 'Ước tính tỷ trọng quỹ & phí quản lý theo m²' : 'Estimate fund share & service fees by floor area'}
                        </h2>
                      </div>

                      <div className="unit-presets-row" role="group" aria-label={isVi ? 'Diện tích phổ biến' : 'Preset floor areas'}>
                        {[71, 101.5, 142.2, 173].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            className={`soft-chip ${Number(areaM2) === preset ? 'active' : ''}`}
                            onClick={() => setAreaM2(preset)}
                          >
                            {preset} m²
                          </button>
                        ))}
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
                    </div>

                    <div className="unit-outputs calc-results">
                      <div>
                        <div className="unit-stat-label">{isVi ? 'Tỷ trọng quỹ chung (57,58 tỷ)' : 'Share of common funds'}</div>
                        <div className="unit-stat-val tone-accent">~{shareOfFundM.toFixed(1)} {isVi ? 'triệu đ' : 'M VND'}</div>
                      </div>
                      <div>
                        <div className="unit-stat-label">{isVi ? 'Phí quản lý đóng 01 năm' : 'Annual service fee'}</div>
                        <div className="unit-stat-val">~{yearlyFeeM.toFixed(1)} {isVi ? 'triệu đ/năm' : 'M/yr'}</div>
                      </div>
                      <div>
                        <div className="unit-stat-label">{isVi ? 'Góp quỹ qua 01 nhiệm kỳ (3 năm)' : 'Over 3-year Board term'}</div>
                        <div className="unit-stat-val tone-amber">~{threeYearFeeM.toFixed(1)} {isVi ? 'triệu đ' : 'M VND'}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 5-COLUMN CORE RIGHTS DIRECTORY (Matches theartofnoting.com 5-card directory rhythm) */}
              <section className="band-section" aria-labelledby="dir-heading">
                <div className="container">
                  <div className="band-head">
                    <div>
                      <h2 id="dir-heading" className="section-title">
                        {isVi ? 'Khám phá 05 Quyền lợi Cốt lõi' : 'Explore the 05 Core Resident Rights'}
                      </h2>
                      <p className="section-sub">
                        {isVi
                          ? 'Toàn bộ 130 mã gốc + 3 mã con được sắp xếp thành 05 chủ đề. Chạm để lật xem nhanh 5 trang hoặc mở Báo cáo đầy đủ.'
                          : 'All 130 root + 3 child codes organized into 05 themes. Tap any card to flip through its 5-slide briefing or view the full report.'}
                      </p>
                    </div>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => navigateTab('reports')}>
                      {isVi ? 'Xem tất cả Báo cáo →' : 'All Issue Reports →'}
                    </button>
                  </div>

                  <div className="dir-grid">
                    {allReportDecks.map((deck, idx) => {
                      const r = deck.right;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          className="dir-card"
                          onClick={() => setLightboxState({ rightId: r.id, slideIndex: 0 })}
                        >
                          <div>
                            <span className="dir-idx">0{idx + 1}</span>
                            <h3 className="dir-title">{isVi ? r.shortVi : r.shortEn}</h3>
                            <div className="dir-stat">{isVi ? r.metricVi : r.metricEn}</div>
                            <p className="dir-desc">{isVi ? r.titleVi : r.titleEn}</p>
                          </div>
                          <div className="dir-foot">
                            <span>
                              {r.rootCount} {isVi ? 'mã gốc' : 'root'}
                              {r.childCount ? ` + ${r.childCount}` : ''}
                            </span>
                            <span>→</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* HAIRLINE ARCHITECTURAL 4-LAYER LEDGER + STAKEHOLDERS (No nested boxes) */}
              <section className="band-section band-section-surface" aria-labelledby="ledger-heading">
                <div className="container">
                  <div className="band-head">
                    <div>
                      <h2 id="ledger-heading" className="section-title">
                        {isVi ? 'Bốn tầng số liệu độc lập' : 'Four Independent Exposure Layers'}
                      </h2>
                      <p className="section-sub">
                        {isVi
                          ? 'Các lớp tiền dưới đây có bản chất pháp lý khác nhau nên tuyệt đối không cộng gộp thành một con số.'
                          : 'These four financial layers represent distinct legal categories and are never summed together.'}
                      </p>
                    </div>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => navigateTab('roadmap')}>
                      {isVi ? 'Xem Diễn biến kiến nghị (6/8) →' : 'View Petition Timeline (6/8) →'}
                    </button>
                  </div>

                  <div className="index-list">
                    {overview.exposureTiers.map((tier, idx) => (
                      <div key={tier.id} className="index-row">
                        <span className="index-row-code">LỚP 0{idx + 1}</span>
                        <div>
                          <h3 className="index-row-title">{isVi ? tier.titleVi : tier.titleEn}</h3>
                          <p className="index-row-desc">{isVi ? tier.descVi : tier.descEn}</p>
                        </div>
                        <div className={`exposure-val tone-${tier.tone}`}>
                          {isVi ? tier.valueVi : tier.valueEn}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="disclaimer-note" style={{ marginTop: '16px', fontSize: '0.86rem' }}>
                    {isVi ? overview.avgPerUnit.viLine : overview.avgPerUnit.enLine}
                  </div>

                  <div style={{ marginTop: '28px' }}>
                    <div className="stakeholder-strip panel" aria-label={isVi ? 'Góc nhìn cho 3 đối tượng' : '3-Stakeholder View'}>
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
                          className="btn btn-outline btn-sm"
                          onClick={() => navigateTab(activeTierObj.tab)}
                        >
                          {isVi ? activeTierObj.ctaVi : activeTierObj.ctaEn}
                        </button>
                      </div>
                    </div>
                  </div>

                  {communityFund?.enabled && (
                    <div className="panel" style={{ padding: '20px', marginTop: '20px' }}>
                      <div className="kicker">{isVi ? 'Minh bạch Quỹ Cộng đồng (Tùy chọn)' : 'Community Transparency Fund'}</div>
                      <h3 className="index-row-title" style={{ margin: '6px 0 8px' }}>{isVi ? communityFund.titleVi : communityFund.titleEn}</h3>
                      <p className="section-sub">{isVi ? communityFund.noteVi : communityFund.noteEn}</p>
                    </div>
                  )}

                  <p className="hero-neutrality">
                    <strong>{isVi ? 'Nguyên tắc đọc trung lập:' : 'Neutrality Principle:'}</strong>{' '}
                    {isVi ? overview.notice.vi : overview.notice.en}
                  </p>
                </div>
              </section>
            </>
          )}

          {activeTab === 'reports' && (
            <ReportsHub
              lang={lang}
              issueGroups={issueGroups}
              overview={overview}
              selectedRightId={reportRightId}
              onSelectRight={(rid) => navigateTab('reports', rid)}
              onOpenDeck={(rid, idx) => setLightboxState({ rightId: rid, slideIndex: idx })}
              onNavigateTarget={handleNavigateTarget}
              onDownloadZalo={handleDownloadZalo}
            />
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
              <div className="actions-header-row">
                <div className="page-hero-bar">
                  <div className="box-kicker tone-muted">
                    {isVi ? '05 VIỆC CỤ THỂ CHO 750 CHỦ SỞ HỮU & KHÁCH THUÊ HỢP LỆ' : '05 CONCRETE ACTIONS FOR OWNERS & VALID TENANTS'}
                  </div>
                  <h1 className="page-hero-title">
                    {isVi ? 'Cư dân làm gì ngay hôm nay?' : 'What can residents do today?'}
                  </h1>
                  <p className="page-hero-lead">
                    {isVi
                      ? 'Ưu tiên thực hiện Bước A2 (Ký Phiếu Đồng thuận — chỉ mất 3 phút). Đánh dấu từng bước để theo dõi tiến độ trên thiết bị của bạn.'
                      : 'Start with priority action A2 (3 minutes). Track your completed steps locally on your device.'}
                  </p>
                </div>

                {/* Goal-Gradient Progress Strip with Endowed Progress */}
                <div className="progress-card">
                  <div className="progress-top">
                    <div>
                      <span className="badge badge-teal">
                        {doneCount} / {totalActions} {isVi ? 'việc đã đánh dấu' : 'completed'}
                      </span>
                      <div className="goal-gradient-sub" style={{ marginTop: '6px' }}>
                        {doneCount === 0
                          ? (isVi ? 'Bạn đã hoàn thành bước 0 (Xem số liệu căn hộ) · Hãy bắt đầu ngay Bước A2.' : 'Step 0 complete · Start with priority Action A2.')
                          : doneCount < totalActions
                            ? (isVi ? `Còn ${totalActions - doneCount} bước nữa để hoàn tất trọn bộ đóng góp của chủ hộ.` : `${totalActions - doneCount} steps remaining to complete your homeowner checklist.`)
                            : (isVi ? 'Bạn đã đánh dấu đầy đủ cả 05 bước hành động cho chủ sở hữu.' : 'You have completed all 05 resident actions.')}
                      </div>
                    </div>
                  </div>
                  <div className="progress-track" aria-hidden="true">
                    <div className="progress-fill" style={{ width: `${endowedActionPct}%` }} />
                  </div>
                </div>
              </div>

              {/* Peak-End Completion Appreciation Banner (Shown at 5/5) */}
              {doneCount === totalActions && totalActions > 0 && (
                <div className="peak-end-banner" data-testid="actions-peak-end">
                  <span className="badge badge-teal" style={{ width: 'fit-content' }}>
                    ✓ {isVi ? `Hoàn tất ${totalActions} / ${totalActions} bước đóng góp` : `Completed ${totalActions} / ${totalActions} Actions`}
                  </span>
                  <h2 className="peak-end-title">
                    {isVi
                      ? 'Cảm ơn bạn đã chung tay bảo vệ minh bạch cho 750 hộ dân The Vista An Phú'
                      : 'Thank you for helping protect transparency across 750 households'}
                  </h2>
                  <p className="action-desc">
                    {isVi
                      ? 'Mỗi lá phiếu đồng thuận và kiểm đếm minh bạch giúp rút ngắn thời gian tổ chức HNNCC bất thường bầu đủ 05 tháp. Bước tiếp theo tốt nhất là chia sẻ bản tóm tắt tới nhóm cư dân cùng tháp.'
                      : 'Every consensus signature and verified tally accelerates the lawful 5-tower AGM. Consider sharing the 5-right summary with neighbors in your tower.'}
                  </p>
                  <div className="btn-row">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setModalType('zalo')}
                    >
                      {isVi ? 'Sao chép tin nhắn mời hàng xóm cùng tháp' : 'Copy Neutral Neighbor Share Message'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => navigateTab('verify')}
                    >
                      {isVi ? 'Tự kiểm chứng 133 mã & SHA-256' : 'Verify 133 Codes & SHA-256'}
                    </button>
                  </div>
                </div>
              )}

              {/* Von Restorff Checklist: ONLY A2 uses .btn-primary */}
              <div className="action-list">
                {(residentActions.actions || []).map((act) => {
                  const isDone = Boolean(doneActions[act.id]);
                  const isPriority = act.id === 'A2';
                  return (
                    <article
                      key={act.id}
                      id={`action-${act.id}`}
                      className={`action-card ${isPriority ? 'is-priority' : ''} ${isDone ? 'done' : ''}`}
                    >
                      <button
                        type="button"
                        className="check-box-hit"
                        aria-pressed={isDone}
                        aria-label={isVi ? `Đánh dấu xong ${act.id}` : `Toggle ${act.id}`}
                        onClick={() => toggleActionDone(act.id)}
                      >
                        <span className="check-box" aria-hidden="true">{isDone ? '✓' : ''}</span>
                      </button>
                      <div className="action-body">
                        <div className="action-meta">
                          <span className={`badge ${isPriority ? 'badge-teal' : 'badge-neutral'}`}>{act.id}</span>
                          <span>{isVi ? act.timeVi : act.timeEn}</span>
                          <span>·</span>
                          <span className={isPriority ? 'tone-accent' : 'tone-amber'} style={{ fontWeight: 500 }}>
                            {isVi ? act.tagVi : act.tagEn}
                          </span>
                        </div>
                        <h2 className="action-title">{isVi ? act.titleVi : act.titleEn}</h2>
                        <p className="action-desc">{isVi ? act.descVi : act.descEn}</p>
                        <p className="action-impact">
                          <strong>{isVi ? 'Tác động:' : 'Impact:'}</strong> {isVi ? act.impactVi : act.impactEn}
                        </p>
                        <div className="btn-row" style={{ marginTop: '8px' }}>
                          <button
                            type="button"
                            className={`btn btn-sm action-cta ${isPriority ? 'btn-primary' : 'btn-outline'}`}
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
                  <div className="kicker">{isVi ? 'GIẢI ĐÁP NHANH 08 BĂN KHOĂN PHỔ BIẾN' : '8 QUICK RESIDENT FAQS'}</div>
                  <h2 className="section-title">{isVi ? 'Hiểu đúng quyền hạn trước khi ký đồng thuận' : 'Clear Answers Before You Sign'}</h2>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(overview.faqs || []).map((faq) => (
                    <details key={faq.id} className="details-card">
                      <summary>
                        <span>{isVi ? faq.qVi : faq.qEn}</span>
                        <span className="faq-toggle-icon" aria-hidden="true">+</span>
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
                    <div className="box-kicker tone-accent">{isVi ? 'Bảo vệ dữ liệu cá nhân (Zero-PII)' : 'Zero-PII Architecture'}</div>
                    <p style={{ margin: 0, color: 'var(--secondary)' }}>
                      {isVi
                        ? 'Cổng web hoàn toàn tĩnh, không máy chủ lưu CCCD/Sổ hồng/số điện thoại, kiểm tra SHA-256 chạy 100% trên trình duyệt.'
                        : 'Static architecture storing zero IDs, titles, or phone numbers; SHA-256 verification runs 100% locally in your browser.'}
                    </p>
                  </div>
                  <div className="guardrail-box">
                    <div className="box-kicker tone-amber">{isVi ? 'Ranh giới chứng cứ & Chống bắt bẻ' : 'Evidentiary Guardrails'}</div>
                    <p style={{ margin: 0, color: 'var(--secondary)' }}>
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
              initialRightFilter={verifyRightFilter}
              initialQuery={verifyQuery}
              standalone={true}
            />
          )}
        </main>

        <footer className="site-footer">
          <div className="container footer-inner">
            <div className="footer-copy">
              <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>{isVi ? 'Miễn trừ trách nhiệm:' : 'Disclaimer:'}</strong>{' '}
              {isVi
                ? `Cổng Giám sát Cư dân The Vista An Phú (phiên bản ${overview.asOf}, tĩnh 100% Zero-PII) tổng hợp dữ liệu khách quan từ chứng từ 2023–2026 đã ẩn danh thông tin cá nhân và không thay thế kết luận chính thức của cơ quan nhà nước.`
                : `The Vista An Phu Resident Oversight Portal (release ${overview.asOf}, 100% static Zero-PII) compiles anonymized 2023–2026 records objectively and does not replace official government conclusions.`}
            </div>
            <div className="btn-row">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => navigateTab('reports')}>
                {isVi ? 'Báo cáo phản ánh' : 'Reports'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => navigateTab('roadmap')}>
                {isVi ? 'Diễn biến kiến nghị' : 'Timeline'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => navigateTab('verify')}>
                {isVi ? 'Tra cứu 133 mã' : 'Verify 133'}
              </button>
              <button type="button" className="btn btn-outline btn-sm no-print" onClick={() => triggerPrint('summary')}>
                {isVi ? 'In A4' : 'Print A4'}
              </button>
            </div>
          </div>
        </footer>

        {/* Mobile Thumb-Zone Sticky Bottom Bar (Fitts's Law on <960px) */}
        <nav className="mobile-bottom-bar no-print" aria-label={isVi ? 'Điều hướng nhanh di động' : 'Mobile quick navigation'}>
          <button
            type="button"
            className={`mobile-bottom-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => navigateTab('overview')}
          >
            {isVi ? 'Tổng quan' : 'Overview'}
          </button>
          <button
            type="button"
            className={`mobile-bottom-btn ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => navigateTab('reports')}
          >
            {isVi ? 'Báo cáo' : 'Reports'}
          </button>
          <button
            type="button"
            className={`mobile-bottom-btn ${activeTab === 'verify' ? 'active' : ''}`}
            onClick={() => navigateTab('verify')}
          >
            {isVi ? '133 mã' : '133 Codes'}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ padding: '6px 14px' }}
            onClick={() => navigateTab('actions')}
          >
            {isVi ? `Làm ngay (${doneCount}/5)` : `Actions (${doneCount}/5)`}
          </button>
        </nav>

        <CardStackLightbox
          deck={activeLightboxDeck}
          slideIndex={lightboxState?.slideIndex || 0}
          lang={lang}
          asOf={overview.asOf}
          onChangeSlide={(idx) => setLightboxState((prev) => (prev ? { ...prev, slideIndex: idx } : prev))}
          onClose={() => setLightboxState(null)}
          onOpenFullReport={(rid) => {
            setLightboxState(null);
            navigateTab('reports', rid);
          }}
          onJumpCode={(code) => handleNavigateTarget({ targetTab: 'verify', issueId: code })}
          onDownloadZalo={handleDownloadZalo}
        />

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
