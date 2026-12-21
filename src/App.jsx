import React, { useEffect, useMemo, useRef, useState } from 'react';
import ActionModal from './components/ActionModal.jsx';
import CardStackLightbox from './components/CardStackLightbox.jsx';
import PrintableConsentSheet from './components/PrintableConsentSheet.jsx';
import ReportsHub from './components/ReportsHub.jsx';
import RoadmapTab from './components/RoadmapTab.jsx';
import Story from './components/Story.jsx';
import VerificationHub from './components/VerificationHub.jsx';
import RichText from './utils/renderRichText.jsx';
import { buildReportCategories, getRightDeck } from './utils/reportDeckBuilder.js';
import {
  createAsyncLoadGuard,
  getAdaptedStory,
  loadVerifiedStoryBundle,
  parseReceiptSha256
} from './utils/storyAdapter.js';
import { downloadZaloCardPng } from './utils/zaloCardCanvas.js';

const TAB_ROUTES = {
  overview: '#/tong-quan',
  reports: '#/bao-cao',
  roadmap: '#/lo-trinh',
  actions: '#/hanh-dong',
  verify: '#/kiem-chung'
};

const INITIAL_REPORTS_VIEW = Object.freeze({
  levelFilter: 'ALL',
  expandedCode: null,
  showAllReportRows: false
});

const INITIAL_VERIFY_VIEW = Object.freeze({
  query: '',
  rightFilter: 'ALL',
  petFilter: 'ALL',
  roleFilter: 'ALL',
  levelFilter: 'ALL',
  advFiltersOpen: false,
  expandedCode: null,
  showAllRows: false
});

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

export default function App({ privateSession = false }) {
  const isPrivateSession = Boolean(privateSession && import.meta.env?.VITE_PRIVATE_PREVIEW === '1');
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
  const [areaM2, setAreaM2] = useState('');
  const [feeRate, setFeeRate] = useState(null);

  // Preserved view states across Story open/close on Reports & Verifier screens
  const [reportsViewState, setReportsViewState] = useState(INITIAL_REPORTS_VIEW);
  const [verifyViewState, setVerifyViewState] = useState(INITIAL_VERIFY_VIEW);
  const [pendingVerifyScrollCode, setPendingVerifyScrollCode] = useState(null);

  // Private ownerPreview session state (strictly in React memory, never persisted)
  const [storyRegistry, setStoryRegistry] = useState(null);
  const [receiptInput, setReceiptInput] = useState('');
  const [receiptFileName, setReceiptFileName] = useState('');
  const [privateBundleError, setPrivateBundleError] = useState('');
  const [showDiscrepancies, setShowDiscrepancies] = useState(false);
  const [activeStoryNav, setActiveStoryNav] = useState(null);
  const pendingReturnFocusRef = useRef(null);
  const privateJsonInputRef = useRef(null);
  const privateReceiptInputRef = useRef(null);
  const bundleLoadGuardRef = useRef(null);
  if (!bundleLoadGuardRef.current) bundleLoadGuardRef.current = createAsyncLoadGuard();
  const receiptLoadGuardRef = useRef(null);
  if (!receiptLoadGuardRef.current) receiptLoadGuardRef.current = createAsyncLoadGuard();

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
  const privateExportLocked = Boolean(isPrivateSession || storyRegistry);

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
    if (privateExportLocked) {
      document.documentElement.setAttribute('data-private-session', 'true');
    } else {
      document.documentElement.removeAttribute('data-private-session');
    }
    return () => {
      document.documentElement.removeAttribute('data-private-session');
    };
  }, [privateExportLocked]);

  useEffect(() => {
    const onAfterPrint = () => document.documentElement.removeAttribute('data-print-mode');
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, []);

  useEffect(() => {
    const onHash = () => {
      const parsed = parseRouteFromHash();
      setActiveStoryNav(null);
      pendingReturnFocusRef.current = null;
      if (parsed.tab !== 'verify') {
        setVerifyViewState(INITIAL_VERIFY_VIEW);
        setPendingVerifyScrollCode(null);
      }
      setActiveTab(parsed.tab);
      setReportRightId((prevRightId) => {
        if (parsed.tab !== 'reports' || parsed.rightId !== prevRightId) {
          setReportsViewState(INITIAL_REPORTS_VIEW);
        }
        return parsed.rightId;
      });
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
    if (activeStoryNav !== null || !pendingReturnFocusRef.current) return;
    const savedReturn = pendingReturnFocusRef.current;
    pendingReturnFocusRef.current = null;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: savedReturn.scrollY || 0, behavior: 'instant' });
      const selectorExact = `[data-story-open="${savedReturn.issueCode}"][data-story-slot="${savedReturn.slot}"]`;
      const selectorFallback = `[data-story-open="${savedReturn.issueCode}"]`;
      const targetBtn =
        document.querySelector(selectorExact) || document.querySelector(selectorFallback);
      if (targetBtn && typeof targetBtn.focus === 'function') {
        targetBtn.focus({ preventScroll: true });
      }
    });
  }, [activeStoryNav]);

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
      bundleLoadGuardRef.current.invalidate();
      receiptLoadGuardRef.current.invalidate();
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
        const [responses, cf, cfg] = await Promise.all([
          Promise.all(files.map((u) => fetch(u))),
          fetch('./data/community-fund.json')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch('./config/site-config.json')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
        ]);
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
        if (cf?.enabled === true) setCommunityFund(cf);
        if (cfg) setSiteConfig(cfg);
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

  function resetSessionStoryState() {
    setStoryRegistry(null);
    setActiveStoryNav(null);
    setShowDiscrepancies(false);
    setLightboxState(null);
    setHeroQuery('');
    setPendingVerifyScrollCode(null);
    pendingReturnFocusRef.current = null;
    setReportsViewState(INITIAL_REPORTS_VIEW);
    setVerifyViewState(INITIAL_VERIFY_VIEW);
  }

  async function handleReceiptFileSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const receiptToken = receiptLoadGuardRef.current.begin();
    setPrivateBundleError('');
    try {
      const rawText = await file.text();
      if (!receiptLoadGuardRef.current.isCurrent(receiptToken)) return;
      const digest = parseReceiptSha256(rawText);
      setReceiptInput(digest);
      setReceiptFileName(file.name);
    } catch (err) {
      if (!receiptLoadGuardRef.current.isCurrent(receiptToken)) return;
      setReceiptFileName('');
      setPrivateBundleError(err?.message || 'Biên nhận mã băm không hợp lệ.');
    }
  }

  async function handlePrivateBundleFileSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !issueGroups) return;
    const loadToken = bundleLoadGuardRef.current.begin();
    const expectedReceipt = receiptInput;
    resetSessionStoryState();
    setPrivateBundleError('');
    try {
      const rawBuffer = await file.arrayBuffer();
      if (!bundleLoadGuardRef.current.isCurrent(loadToken)) return;
      const verifiedRegistry = await loadVerifiedStoryBundle(rawBuffer, expectedReceipt, issueGroups);
      if (!bundleLoadGuardRef.current.isCurrent(loadToken)) return;
      setStoryRegistry(verifiedRegistry);
      showToast(
        isVi
          ? `Đã nạp ${verifiedRegistry.stories.length} hồ sơ xem riêng vào bộ nhớ.`
          : `Loaded ${verifiedRegistry.stories.length} private preview records in memory.`
      );
    } catch (err) {
      if (!bundleLoadGuardRef.current.isCurrent(loadToken)) return;
      setStoryRegistry(null);
      setPrivateBundleError(err?.message || 'Không thể nạp gói xem riêng.');
    }
  }

  function handleUnloadPrivateBundle() {
    bundleLoadGuardRef.current.invalidate();
    receiptLoadGuardRef.current.invalidate();
    resetSessionStoryState();
    setReceiptInput('');
    setReceiptFileName('');
    setPrivateBundleError('');
    if (privateJsonInputRef.current) privateJsonInputRef.current.value = '';
    if (privateReceiptInputRef.current) privateReceiptInputRef.current.value = '';
    window.scrollTo({ top: 0, behavior: 'instant' });
    showToast(isVi ? 'Đã gỡ gói xem riêng và xóa trạng thái phiên.' : 'Cleared private bundle and session state.');
  }

  function handleOpenStory(issueCode, slot = 'row') {
    const adapted = getAdaptedStory(storyRegistry, issueCode);
    if (!adapted) return;
    setActiveStoryNav({
      issueCode: adapted.issueCode,
      originTab: activeTab,
      rightId: reportRightId,
      slot,
      scrollY: window.scrollY
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function handleCloseStory() {
    if (!activeStoryNav) return;
    pendingReturnFocusRef.current = activeStoryNav;
    setActiveStoryNav(null);
  }

  async function handleCopy(text) {
    if (privateExportLocked) {
      showToast(
        isVi
          ? 'Chức năng sao chép và chia sẻ đang khóa trong phiên xem riêng.'
          : 'Copy and sharing are locked during private preview.'
      );
      return;
    }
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
    if (privateExportLocked) {
      showToast(
        isVi
          ? 'Chức năng in ấn đang khóa trong phiên xem riêng.'
          : 'Printing is locked during private preview.'
      );
      return;
    }
    document.documentElement.setAttribute('data-print-mode', mode);
    window.print();
  }

  function navigateTab(tabKey, subRightId = null) {
    setActiveStoryNav(null);
    pendingReturnFocusRef.current = null;
    const nextRightId = tabKey === 'reports' ? subRightId : null;
    if (tabKey !== 'verify') {
      setVerifyViewState(INITIAL_VERIFY_VIEW);
      setPendingVerifyScrollCode(null);
    }
    if (tabKey !== 'reports' || nextRightId !== reportRightId) {
      setReportsViewState(INITIAL_REPORTS_VIEW);
    }
    let hash = TAB_ROUTES[tabKey] || TAB_ROUTES.overview;
    if (tabKey === 'reports' && subRightId) {
      hash = `${TAB_ROUTES.reports}/${subRightId}`;
    }
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    setActiveTab(tabKey);
    setReportRightId(nextRightId);
    setMobileMenuOpen(false);
    window.scrollTo(0, 0);
  }

  function applyVerifyNavigation({ petId = 'ALL', rightId = 'ALL', queryText = '' } = {}) {
    const trimmed = String(queryText || '').trim();
    const upper = trimmed.toUpperCase();
    const exact = trimmed ? (issueGroups?.items || []).find((it) => it.code === upper) : null;
    setVerifyViewState({
      ...INITIAL_VERIFY_VIEW,
      petFilter: petId || 'ALL',
      rightFilter: rightId || 'ALL',
      roleFilter: 'ALL',
      levelFilter: 'ALL',
      query: trimmed,
      expandedCode: exact ? exact.code : null,
      showAllRows: Boolean(exact)
    });
    setPendingVerifyScrollCode(exact ? exact.code : null);
  }

  function handleHeroSearchSubmit(e) {
    e.preventDefault();
    applyVerifyNavigation({ petId: 'ALL', rightId: 'ALL', queryText: heroQuery });
    navigateTab('verify');
  }

  function handleNavigateTarget(target = {}) {
    setLightboxState(null);

    if (target.rightId && target.targetTab !== 'verify') {
      navigateTab('reports', target.rightId);
      return;
    }

    if (target.targetTab === 'verify') {
      applyVerifyNavigation({
        petId: target.petId || 'ALL',
        rightId: target.rightId || 'ALL',
        queryText: target.issueId || ''
      });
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

  const pad2 = (n) => String(n).padStart(2, '0');
  const siteName = siteConfig?.siteName || '';
  const siteNameEn =
    siteConfig?.siteNameEn ||
    siteName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  const scopeLabel = siteConfig?.scope || overview?.scope || '';

  function handleDownloadZalo(rightObj) {
    if (privateExportLocked) {
      showToast(
        isVi
          ? 'Chức năng tạo ảnh chia sẻ đang khóa trong phiên xem riêng.'
          : 'Share image export is locked during private preview.'
      );
      return;
    }
    if (!rightObj || !overview) return;
    downloadZaloCardPng({ right: rightObj, lang, asOf: overview.asOf, siteName, scope: scopeLabel });
    showToast(isVi ? 'Đã tạo ảnh 4:5 chia sẻ Zalo!' : 'Downloaded 4:5 share image!');
  }

  const reportCategories = useMemo(() => {
    if (!issueGroups || !overview) return [];
    return buildReportCategories(issueGroups, overview, storyRegistry);
  }, [issueGroups, overview, storyRegistry]);

  const allReportDecks = useMemo(() => {
    const deckById = new Map(reportCategories.flatMap((c) => c.decks).map((d) => [d.right?.id, d]));
    const ordered = (issueGroups?.groups || []).map((g) => deckById.get(g.id)).filter(Boolean);
    return ordered.length > 0 ? ordered : reportCategories.flatMap((c) => c.decks);
  }, [reportCategories, issueGroups]);

  const activeLightboxDeck = useMemo(() => {
    if (!lightboxState || !issueGroups || !overview) return null;
    return getRightDeck(issueGroups, lightboxState.rightId, overview, storyRegistry);
  }, [lightboxState, issueGroups, overview, storyRegistry]);

  const activeStoryRecord = useMemo(() => {
    if (!activeStoryNav || !storyRegistry) return null;
    return getAdaptedStory(storyRegistry, activeStoryNav.issueCode);
  }, [activeStoryNav, storyRegistry]);

  const stakeholderTiers = useMemo(() => overview?.stakeholderTiers || [], [overview]);
  const activeTierObj = useMemo(
    () => stakeholderTiers.find((t) => t.id === activeTier) || stakeholderTiers[0] || {},
    [stakeholderTiers, activeTier]
  );

  // Household calculator calculations (strictly client-side proportions from overview.calculator & site-config)
  const calcCfg = overview?.calculator || {};
  const calcPresets = calcCfg.presets || [];
  const calcFeeRates = calcCfg.feeRates || [];
  const commonFundTotalM = Number(calcCfg.commonFundTotalM) || 0;
  const commonFundLabel = isVi ? (calcCfg.commonFundLabelVi || '') : (calcCfg.commonFundLabelEn || '');
  const defaultArea = Number(calcCfg.defaultAreaM2) || Number(calcPresets[0]) || 0;
  const defaultFeeRate = Number(calcCfg.defaultFeeRate) || Number(calcFeeRates[0]?.value) || 0;
  const effectiveArea = areaM2 === '' ? defaultArea : areaM2;
  const effectiveFeeRate = feeRate === null ? defaultFeeRate : Number(feeRate);
  const numericArea = Math.max(20, Math.min(600, Number(effectiveArea) || defaultArea));
  const votingSqmBase = Number(siteConfig?.votingBaseSqm) || 0;
  const monthlyFeeM = (numericArea * effectiveFeeRate) / 1e6;
  const yearlyFeeM = monthlyFeeM * 12;
  const threeYearFeeM = yearlyFeeM * 3;
  const shareOfFundM = votingSqmBase > 0 ? (numericArea / votingSqmBase) * commonFundTotalM : 0;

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
        <p className="disclaimer-note">{isVi ? 'Đang nạp dữ liệu giám sát đã ẩn danh...' : 'Loading anonymized audit portal data...'}</p>
      </div>
    );
  }

  const heroCfg = overview.hero || {};
  const householdsCount = siteConfig?.households || overview.avgPerUnit?.households || '';
  const formatOverviewText = (tpl) =>
    String(tpl || '')
      .replace(/\{scope\}/g, overview.scope || '')
      .replace(/\{households\}/g, String(householdsCount))
      .replace(/\{asOf\}/g, overview.asOf || '')
      .replace(/\{rootTotal\}/g, String(issueGroups.rootTotal || ''))
      .replace(/\{childTotal\}/g, String(issueGroups.childTotal || ''));

  const tlStages = timeline.stages || [];
  const tlActiveIdx = tlStages.findIndex((s) => s.status === 'active' || s.isHere);
  const tlCompletedOrCurrent = tlActiveIdx >= 0 ? tlActiveIdx + 1 : tlStages.length;
  const tlTotalStages = Math.max(1, tlStages.length);

  const totalActions = (residentActions.actions || []).length;
  const endowedActionPct = doneCount === 0 ? 12 : Math.round((doneCount / Math.max(1, totalActions)) * 100);
  const towersCount = Number(siteConfig?.towers) || 0;
  const totalRights = allReportDecks.length;
  const slidesPerDeck = allReportDecks[0]?.slides?.length || 0;
  const totalFaqs = (overview.faqs || []).length;
  const sampleHeroCodes = (issueGroups.items || [])
    .filter((x) => x.level === 1)
    .slice(0, 3)
    .map((x) => x.code)
    .filter(Boolean)
    .join(', ');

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
    { key: 'verify', href: TAB_ROUTES.verify, vi: `Tra cứu ${issueGroups.rowTotal} mã`, en: `${issueGroups.rowTotal}-Code Verifier` }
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
              {siteName}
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
                      setVerifyViewState(INITIAL_VERIFY_VIEW);
                      setPendingVerifyScrollCode(null);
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
                          setVerifyViewState(INITIAL_VERIFY_VIEW);
                          setPendingVerifyScrollCode(null);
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

        {isPrivateSession && (
          <aside
            className="private-session-bar no-print"
            aria-label={isVi ? 'Phiên xem riêng cục bộ' : 'Local private preview session'}
            data-testid="private-preview-bar"
          >
            <div className="container">
              <div className="private-session-inner">
                <div>
                  <span className="badge badge-gold">
                    {storyRegistry
                      ? (isVi
                          ? `Xem riêng cục bộ · ${storyRegistry.stories.length} hồ sơ (${storyRegistry.reviewDate})`
                          : `Local Private Preview · ${storyRegistry.stories.length} records (${storyRegistry.reviewDate})`)
                      : (isVi ? 'Phiên xem riêng cục bộ · Chưa nạp gói' : 'Local Private Preview · Unloaded')}
                  </span>
                  {receiptFileName && (
                    <span className="disclaimer-note" style={{ marginLeft: '8px' }}>
                      {isVi ? `Biên nhận: ${receiptFileName}` : `Receipt: ${receiptFileName}`}
                    </span>
                  )}
                </div>

                <div className="private-session-controls">
                  <input
                    type="text"
                    className="input-ctrl private-sha-input"
                    data-testid="private-sha-input"
                    value={receiptInput}
                    onChange={(e) => {
                      receiptLoadGuardRef.current.invalidate();
                      setReceiptInput(e.target.value);
                      setReceiptFileName('');
                      setPrivateBundleError('');
                    }}
                    placeholder={
                      isVi
                        ? 'Mã SHA-256 (64 ký tự hex từ biên nhận độc lập)...'
                        : 'Expected 64-hex SHA-256 from independent receipt...'
                    }
                    aria-label={isVi ? 'Mã băm SHA-256 biên nhận độc lập' : 'Independent receipt SHA-256'}
                  />

                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    {isVi ? 'Chọn tệp biên nhận' : 'Receipt File'}
                    <input
                      ref={privateReceiptInputRef}
                      type="file"
                      accept=".sha256,.txt,.json"
                      data-testid="private-receipt-file-input"
                      onChange={handleReceiptFileSelect}
                      style={{ display: 'none' }}
                    />
                  </label>

                  <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                    {storyRegistry
                      ? (isVi ? 'Đổi gói JSON cục bộ' : 'Replace Local JSON')
                      : (isVi ? 'Nạp JSON xem riêng' : 'Load Private JSON')}
                    <input
                      ref={privateJsonInputRef}
                      type="file"
                      accept=".json,application/json"
                      data-testid="private-bundle-file-input"
                      onChange={handlePrivateBundleFileSelect}
                      style={{ display: 'none' }}
                    />
                  </label>

                  {storyRegistry && (
                    <>
                      {storyRegistry.discrepancies.length > 0 && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          data-testid="private-diff-toggle"
                          onClick={() => setShowDiscrepancies((prev) => !prev)}
                        >
                          {isVi
                            ? `Đối chiếu bản công khai (${storyRegistry.discrepancies.length})`
                            : `Public vs Private Diff (${storyRegistry.discrepancies.length})`}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        data-testid="private-unload-btn"
                        onClick={handleUnloadPrivateBundle}
                      >
                        {isVi ? 'Gỡ gói riêng' : 'Unload Bundle'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {privateBundleError && (
                <div
                  className="tone-rust"
                  role="alert"
                  data-testid="private-bundle-error"
                  style={{ marginTop: '8px', fontSize: '0.8rem', fontWeight: 600 }}
                >
                  {privateBundleError}
                </div>
              )}

              {storyRegistry && showDiscrepancies && storyRegistry.discrepancies.length > 0 && (
                <div className="private-diff-panel" data-testid="private-diff-panel">
                  <strong>
                    {isVi
                      ? 'Báo cáo đối chiếu trường và vị trí giữa bản công khai hiện hành và gói xem riêng (dữ liệu gốc công khai được giữ nguyên):'
                      : 'Field & path comparison between public dataset and private preview bundle (public source kept untouched):'}
                  </strong>
                  {storyRegistry.discrepancies.map((diff, idx) => (
                    <div key={`${diff.issueCode}-${diff.field}-${idx}`} className="private-diff-item">
                      <code>{diff.issueCode}</code> · <strong>{diff.field}</strong> —{' '}
                      <span>{diff.publicLocation}: &ldquo;{diff.publicValue}&rdquo;</span> {' ↔ '}
                      <span>{diff.privateLocation}: &ldquo;{diff.privateValue}&rdquo;</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}

        <main className={activeTab === 'overview' ? 'main-stack overview-stack' : 'container main-stack'}>
          {activeTab === 'overview' && (
            <>
              {/* CENTERED SERENE HERO + SEARCH + IMMEDIATE PEAK UNIT STRIP */}
              <section className="hero-band">
                <div className="container">
                  <div className="hero-center">
                    <h1 className="hero-title" data-testid="hero-heading">
                      <span>{isVi ? heroCfg.titleLine1Vi : heroCfg.titleLine1En}</span>
                      <span>{isVi ? heroCfg.titleLine2Vi : heroCfg.titleLine2En}</span>
                    </h1>

                    <p className="hero-lead">
                      {formatOverviewText(isVi ? heroCfg.leadVi : heroCfg.leadEn)}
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
                          aria-label={isVi ? `Tìm kiếm nhanh trong ${issueGroups.rowTotal} mã hồ sơ` : `Search ${issueGroups.rowTotal} audit codes`}
                          placeholder={
                            isVi
                              ? (sampleHeroCodes ? `Tìm mã ${sampleHeroCodes} hoặc nội dung...` : 'Tìm mã hồ sơ hoặc nội dung...')
                              : (sampleHeroCodes ? `Search ${sampleHeroCodes} or keywords...` : 'Search audit codes or keywords...')
                          }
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
                        <span>{isVi ? `${pad2(totalActions)} Việc làm ngay` : `${pad2(totalActions)} Resident Actions`}</span>
                      </button>
                    </div>

                    <div className="hero-meta-strip">
                      {formatOverviewText(isVi ? heroCfg.metaVi : heroCfg.metaEn)}
                    </div>
                  </div>

                  {/* Peak Moment Immediately Visible: Household Calculator */}
                  <div className="unit-strip calc-panel" aria-label={isVi ? 'Quy đổi về chính căn hộ của tôi' : 'Estimate for my apartment'}>
                    <div className="unit-strip-left">
                      <div>
                        <div className="kicker">{isVi ? 'Quy đổi về chính căn hộ của tôi' : 'Estimate for my own apartment'}</div>
                        <h2 className="unit-strip-title">
                          {isVi ? 'Ước tính tỷ trọng quỹ và phí quản lý theo m²' : 'Estimate fund share & service fees by floor area'}
                        </h2>
                      </div>

                      <div className="unit-presets-row" role="group" aria-label={isVi ? 'Diện tích phổ biến' : 'Preset floor areas'}>
                        {calcPresets.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            className={`soft-chip ${Number(effectiveArea) === preset ? 'active' : ''}`}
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
                            value={effectiveArea}
                            onChange={(e) => setAreaM2(e.target.value)}
                          />
                        </label>
                        <label className="calc-field">
                          <span>{isVi ? 'Đơn giá phí quản lý vận hành (đ/m²/tháng)' : 'Service fee rate (VND/m²/mo)'}</span>
                          <select
                            className="input-ctrl"
                            value={effectiveFeeRate}
                            onChange={(e) => setFeeRate(Number(e.target.value))}
                          >
                            {calcFeeRates.map((rate) => (
                              <option key={rate.value} value={rate.value}>
                                {isVi ? rate.labelVi : rate.labelEn}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>

                    <div className="unit-outputs calc-results">
                      <div>
                        <div className="unit-stat-label">
                          {isVi ? `Tỷ trọng quỹ chung (${commonFundLabel})` : `Share of common funds (${commonFundLabel})`}
                        </div>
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
                        {isVi ? `Khám phá ${pad2(totalRights)} Quyền lợi Cốt lõi` : `Explore the ${pad2(totalRights)} Core Resident Rights`}
                      </h2>
                      <p className="section-sub">
                        {isVi
                          ? `Toàn bộ ${issueGroups.rootTotal} nội dung chính + ${issueGroups.childTotal} tiểu mục chi tiết được sắp xếp thành ${pad2(totalRights)} chủ đề. Chạm để lật xem nhanh ${slidesPerDeck} trang hoặc mở Báo cáo đầy đủ.`
                          : `All ${issueGroups.rootTotal} main issues and ${issueGroups.childTotal} related sub-items organized into ${pad2(totalRights)} themes. Tap any card to flip through its ${slidesPerDeck}-slide briefing or view the full report.`}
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
                            <span className="dir-idx">{pad2(idx + 1)}</span>
                            <h3 className="dir-title">{isVi ? r.shortVi : r.shortEn}</h3>
                            <div className="dir-stat">{isVi ? r.metricVi : r.metricEn}</div>
                            <p className="dir-desc">{isVi ? r.titleVi : r.titleEn}</p>
                          </div>
                          <div className="dir-foot">
                            <span>
                              {r.rootCount} {isVi ? 'nội dung chính' : 'main'}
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
                        {isVi ? 'Bốn nhóm thông tin tài chính độc lập' : 'Four Independent Financial Information Groups'}
                      </h2>
                      <p className="section-sub">
                        {isVi
                          ? 'Các nhóm số liệu dưới đây có bản chất pháp lý khác nhau nên không cộng gộp thành một con số.'
                          : 'These four financial groups represent distinct legal categories and are never summed together.'}
                      </p>
                    </div>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => navigateTab('roadmap')}>
                      {isVi
                        ? `Xem Diễn biến kiến nghị (${tlCompletedOrCurrent}/${tlTotalStages}) →`
                        : `View Petition Timeline (${tlCompletedOrCurrent}/${tlTotalStages}) →`}
                    </button>
                  </div>

                  <div className="index-list">
                    {overview.exposureTiers.map((tier, idx) => (
                      <div key={tier.id} className="index-row">
                        <span className="index-row-code">{isVi ? `NHÓM 0${idx + 1}` : `GROUP 0${idx + 1}`}</span>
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
                        {stakeholderTiers.map((tier) => (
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
            activeStoryRecord && activeStoryNav?.originTab === 'reports' ? (
              <Story
                storyRecord={activeStoryRecord}
                lang={lang}
                onBack={handleCloseStory}
                backLabel={isVi ? 'Quay lại Báo cáo phản ánh' : 'Back to Issue Reports'}
              />
            ) : (
              <ReportsHub
                lang={lang}
                issueGroups={issueGroups}
                overview={overview}
                selectedRightId={reportRightId}
                siteName={siteName}
                storyRegistry={storyRegistry}
                viewState={reportsViewState}
                onViewStateChange={(patch) =>
                  setReportsViewState((prev) => ({ ...prev, ...patch }))
                }
                onOpenStory={handleOpenStory}
                onSelectRight={(rid) => navigateTab('reports', rid)}
                onOpenDeck={(rid, idx) => setLightboxState({ rightId: rid, slideIndex: idx })}
                onNavigateTarget={handleNavigateTarget}
                onDownloadZalo={handleDownloadZalo}
              />
            )
          )}

          {activeTab === 'roadmap' && (
            <RoadmapTab
              lang={lang}
              timeline={timeline}
              accountability={accountability}
              config={siteConfig}
              totalActions={totalActions}
              rowTotal={issueGroups.rowTotal}
              onNavigateTarget={handleNavigateTarget}
            />
          )}

          {activeTab === 'actions' && (
            <section id="sec-actions" className="section-block">
              <div className="actions-header-row">
                <div className="page-hero-bar">
                  <div className="box-kicker tone-muted">
                    {isVi
                      ? `${pad2(totalActions)} việc cụ thể cho ${householdsCount} chủ sở hữu và khách thuê hợp lệ`
                      : `${pad2(totalActions)} CONCRETE ACTIONS FOR OWNERS & VALID TENANTS`}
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
                            ? (isVi ? `Còn ${totalActions - doneCount} bước nữa để hoàn tất bộ nội dung dành cho chủ sở hữu căn hộ.` : `${totalActions - doneCount} steps remaining to complete your apartment owner checklist.`)
                            : (isVi ? `Bạn đã đánh dấu đầy đủ cả ${pad2(totalActions)} nội dung thực hiện cho chủ sở hữu căn hộ.` : `You have completed all ${pad2(totalActions)} owner actions.`)}
                      </div>
                    </div>
                  </div>
                  <div className="progress-track" aria-hidden="true">
                    <div className="progress-fill" style={{ width: `${endowedActionPct}%` }} />
                  </div>
                </div>
              </div>

              {/* Peak-End Completion Appreciation Banner (Shown at N/N) */}
              {doneCount === totalActions && totalActions > 0 && (
                <div className="peak-end-banner" data-testid="actions-peak-end">
                  <span className="badge badge-teal" style={{ width: 'fit-content' }}>
                    ✓ {isVi ? `Hoàn tất ${totalActions} / ${totalActions} bước đóng góp` : `Completed ${totalActions} / ${totalActions} Actions`}
                  </span>
                  <h2 className="peak-end-title">
                    {isVi
                      ? `Cảm ơn bạn đã chung tay bảo vệ minh bạch cho ${householdsCount} căn hộ ${siteName}`
                      : `Thank you for helping protect transparency across ${householdsCount} apartment units`}
                  </h2>
                  <p className="action-desc">
                    {isVi
                      ? `Mỗi chữ ký đồng thuận và bảng đối chiếu minh bạch giúp đẩy nhanh tiến độ tổ chức Hội nghị nhà chung cư bất thường bầu đủ ${pad2(towersCount)} tháp. Bước tiếp theo tốt nhất là chia sẻ bản tóm tắt tới nhóm cư dân cùng tháp.`
                      : `Every consensus signature and verified tally supports the extraordinary ${towersCount}-tower Condominium Meeting. Consider sharing the ${totalRights}-right summary with neighbors in your tower.`}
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
                      {isVi ? `Tự kiểm chứng ${issueGroups.rowTotal} mã và SHA-256` : `Verify ${issueGroups.rowTotal} Codes & SHA-256`}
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

              {/* Dynamic Quick FAQs */}
              <div className="section-block section-divider">
                <div>
                  <div className="kicker">{isVi ? `GIẢI ĐÁP NHANH ${pad2(totalFaqs)} BĂN KHOĂN PHỔ BIẾN` : `${totalFaqs} QUICK RESIDENT FAQS`}</div>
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
                    <div className="box-kicker tone-accent">{isVi ? 'Bảo vệ thông tin cá nhân' : 'Privacy-First Static Architecture'}</div>
                    <p style={{ margin: 0, color: 'var(--secondary)' }}>
                      {isVi
                        ? 'Cổng thông tin hoàn toàn tĩnh, không máy chủ lưu số CCCD, Sổ hồng hay số điện thoại; kiểm tra mã băm SHA-256 chạy trực tiếp trên trình duyệt.'
                        : 'Static architecture storing no personal IDs, ownership certificates, or phone numbers; SHA-256 verification runs locally in your browser.'}
                    </p>
                  </div>
                  <div className="guardrail-box">
                    <div className="box-kicker tone-amber">{isVi ? 'Phạm vi chứng từ và nội dung cần làm rõ' : 'Evidentiary Scope & Clarifications'}</div>
                    <p style={{ margin: 0, color: 'var(--secondary)' }}>
                      {isVi
                        ? 'Chỉ nêu dữ kiện có chứng từ đối chiếu 2 cột; không tự quy kết tội danh hình sự và không thay thế kết luận của cơ quan nhà nước.'
                        : 'Presents documented side-by-side records only; strictly avoids criminal allegations or pre-judging official authority findings.'}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'verify' && (
            activeStoryRecord && activeStoryNav?.originTab === 'verify' ? (
              <Story
                storyRecord={activeStoryRecord}
                lang={lang}
                onBack={handleCloseStory}
                backLabel={isVi ? 'Quay lại Kho tra cứu' : 'Back to Verification Archive'}
              />
            ) : (
              <VerificationHub
                lang={lang}
                siteName={siteName}
                accountability={accountability}
                issueData={issueGroups}
                documentsData={documents}
                storyRegistry={storyRegistry}
                viewState={verifyViewState}
                onViewStateChange={(patch) =>
                  setVerifyViewState((prev) => ({ ...prev, ...patch }))
                }
                onOpenStory={handleOpenStory}
                privateExportLocked={privateExportLocked}
                onBlockedExport={() =>
                  showToast(
                    isVi
                      ? 'Chức năng xuất CSV đang khóa trong phiên xem riêng.'
                      : 'CSV export is locked during private preview.'
                  )
                }
                pendingScrollCode={pendingVerifyScrollCode}
                onClearPendingScroll={() => setPendingVerifyScrollCode(null)}
                standalone={true}
              />
            )
          )}
        </main>

        <footer className="site-footer">
          <div className="container footer-inner">
            <div className="footer-copy">
              <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>{isVi ? 'Miễn trừ trách nhiệm:' : 'Disclaimer:'}</strong>{' '}
              {isVi
                ? `Cổng Thông tin Cư dân ${siteName} (dữ liệu chốt chứng từ ${overview.asOf}, trang tĩnh không thu thập dữ liệu cá nhân) tổng hợp khách quan từ chứng từ ${scopeLabel} đã loại bỏ thông tin cá nhân nhạy cảm và không thay thế kết luận chính thức của cơ quan nhà nước.`
                : `${siteNameEn} Resident Information Portal (records as of ${overview.asOf}, static site collecting no personal data) compiles anonymized ${scopeLabel} records objectively and does not replace official government conclusions.`}
            </div>
            <div className="btn-row">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => navigateTab('reports')}>
                {isVi ? 'Báo cáo phản ánh' : 'Reports'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => navigateTab('roadmap')}>
                {isVi ? 'Diễn biến kiến nghị' : 'Timeline'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => navigateTab('verify')}>
                {isVi ? `Tra cứu ${issueGroups.rowTotal} mã` : `Verify ${issueGroups.rowTotal}`}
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
            {isVi ? `${issueGroups.rowTotal} mã` : `${issueGroups.rowTotal} Codes`}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm mobile-bottom-cta"
            onClick={() => navigateTab('actions')}
          >
            {isVi ? `Làm ngay (${doneCount}/${totalActions})` : `Actions (${doneCount}/${totalActions})`}
          </button>
        </nav>

        <CardStackLightbox
          deck={activeLightboxDeck}
          slideIndex={lightboxState?.slideIndex || 0}
          lang={lang}
          asOf={overview.asOf}
          siteName={siteName}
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
          modals={residentActions.modals}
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

      <PrintableConsentSheet
        lang={lang}
        config={siteConfig}
        asOf={overview.asOf}
        consentSheet={residentActions.modals?.consentSheet}
      />
    </>
  );
}
