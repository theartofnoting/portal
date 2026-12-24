import React, { useEffect, useMemo, useRef, useState } from 'react';
import ActionModal from './components/ActionModal.jsx';
import ActionsTab from './components/ActionsTab.jsx';
import CardStackLightbox from './components/CardStackLightbox.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import FooterBar from './components/FooterBar.jsx';
import HeaderNav from './components/HeaderNav.jsx';
import OverviewTab from './components/OverviewTab.jsx';
import IssueIndex from './components/resident/IssueIndex.jsx';
import IssueReader from './components/resident/IssueReader.jsx';
import { getQuickRead } from './utils/quickRead.js';
import PrintableConsentSheet from './components/PrintableConsentSheet.jsx';
import PrivatePreviewBar from './components/PrivatePreviewBar.jsx';
import ReportsHub from './components/ReportsHub.jsx';
import RoadmapTab from './components/RoadmapTab.jsx';
import Story from './components/Story.jsx';
import VerificationHub from './components/VerificationHub.jsx';
import {
  TAB_ROUTES,
  INITIAL_REPORTS_VIEW,
  INITIAL_VERIFY_VIEW,
  parseRouteFromHash,
  buildRouteHash,
  getRouteDocumentTitle,
  computeApartmentEstimate
} from './utils/portalLogic.js';
import { buildReportCategories, getRightDeck } from './utils/reportDeckBuilder.js';
import {
  createAsyncLoadGuard,
  getAdaptedStory,
  loadVerifiedStoryBundle,
  parseReceiptSha256
} from './utils/storyAdapter.js';
import { downloadZaloCardPng } from './utils/zaloCardCanvas.js';

export default function App({ privateSession = false }) {
  const isPrivateSession = Boolean(privateSession && import.meta.env?.VITE_PRIVATE_PREVIEW === '1');
  const initialRoute = parseRouteFromHash(window.location.hash || '');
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
  const [issueCode, setIssueCode] = useState(initialRoute.issueCode || null);
  const [topicId, setTopicId] = useState(null);
  const [linkClosed, setLinkClosed] = useState(false);
  const issueOriginRef = useRef(null);
  const [activeTier, setActiveTier] = useState('resident');
  const [lightboxState, setLightboxState] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalType, setModalType] = useState(null);
  const [toast, setToast] = useState('');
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

  // Private sessions keep their own story flow; quick reads are public approved copy only.
  const quickIssue = useMemo(() => {
    if (isPrivateSession || !issueCode) return null;
    return getQuickRead((issueGroups?.items || []).find((it) => it.code === issueCode), lang);
  }, [isPrivateSession, issueCode, issueGroups, lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (!overview || !issueGroups) return;
    document.title = getRouteDocumentTitle({
      tab: activeTab,
      rightId: reportRightId,
      lang,
      siteName: siteConfig?.siteName || '',
      scopeLabel: siteConfig?.scope || overview?.scope || '',
      groups: issueGroups.groups || [],
      issueTitle: quickIssue?.title || ''
    });
  }, [activeTab, reportRightId, lang, siteConfig, overview, issueGroups, quickIssue]);

  // A deep link opens only approved codes. Anything else falls back to the list without echoing the code.
  useEffect(() => {
    if (!issueGroups || !issueCode || quickIssue) return;
    window.history.replaceState(null, '', TAB_ROUTES.reports);
    setIssueCode(null);
    setLinkClosed(!isPrivateSession);
  }, [issueGroups, issueCode, quickIssue, isPrivateSession]);

  // Opening an issue starts at the top; Back returns to the same card and scroll position.
  useEffect(() => {
    if (issueCode) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const origin = issueOriginRef.current;
    if (!origin) return;
    issueOriginRef.current = null;
    if (origin.hash !== window.location.hash) return;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: origin.scrollY, behavior: 'instant' });
      document.querySelector(`[data-issue-open="${origin.code}"]`)?.focus({ preventScroll: true });
    });
  }, [issueCode]);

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
      const parsed = parseRouteFromHash(window.location.hash || '');
      setActiveStoryNav(null);
      pendingReturnFocusRef.current = null;
      if (parsed.tab !== 'verify') {
        setVerifyViewState(INITIAL_VERIFY_VIEW);
        setPendingVerifyScrollCode(null);
      }
      setActiveTab(parsed.tab);
      setIssueCode(parsed.issueCode || null);
      if (parsed.tab !== 'reports') setTopicId(null);
      if (parsed.issueCode || parsed.tab !== 'reports') setLinkClosed(false);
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
        const requiredFiles = [
          './data/overview-metrics.json',
          './data/timeline.json',
          './data/issue-groups.json',
          './data/accountability.json',
          './data/resident-actions.json',
          './data/documents.json',
          './config/site-config.json'
        ];
        const [responses, cf] = await Promise.all([
          Promise.all(requiredFiles.map((u) => fetch(u))),
          fetch('./data/community-fund.json')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
        ]);
        for (const r of responses) {
          if (!r.ok) throw new Error(`HTTP ${r.status} loading ${r.url}`);
        }
        const [ov, tl, ig, acc, act, docs, cfg] = await Promise.all(responses.map((r) => r.json()));
        if (!alive) return;
        setOverview(ov);
        setTimeline(tl);
        setIssueGroups(ig);
        setAccountability(acc);
        setResidentActions(act);
        setDocuments(docs);
        setSiteConfig(cfg);
        if (cf?.enabled === true) setCommunityFund(cf);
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
      ta.className = 'sr-copy-buffer';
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
    const hash = buildRouteHash(tabKey, subRightId);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    issueOriginRef.current = null;
    setIssueCode(null);
    setTopicId(null);
    setLinkClosed(false);
    setActiveTab(tabKey);
    setReportRightId(nextRightId);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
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

  function openIssue(code) {
    issueOriginRef.current = { code, hash: window.location.hash, scrollY: window.scrollY };
    // One history entry, so the browser Back button returns straight to the origin screen.
    window.location.hash = buildRouteHash('reports', code);
  }

  function closeIssue() {
    if (issueOriginRef.current) window.history.back();
    else navigateTab('reports');
  }

  function openDeep(queryText) {
    applyVerifyNavigation({ queryText });
    navigateTab('verify');
  }

  function openTopic(rid) {
    navigateTab('reports');
    setTopicId(rid);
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

    if (target.targetTab) {
      navigateTab(target.targetTab);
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

  const knownCodes = useMemo(
    () => (issueGroups?.items || []).map((item) => item.code).filter(Boolean),
    [issueGroups]
  );

  const stakeholderTiers = useMemo(() => overview?.stakeholderTiers || [], [overview]);
  const activeTierObj = useMemo(
    () => stakeholderTiers.find((t) => t.id === activeTier) || stakeholderTiers[0] || {},
    [stakeholderTiers, activeTier]
  );

  const calcEstimate = useMemo(
    () => computeApartmentEstimate({ areaM2, feeRate, overview, siteConfig }),
    [areaM2, feeRate, overview, siteConfig]
  );

  const doneCount = useMemo(() => {
    const acts = residentActions?.actions || [];
    return acts.filter((a) => doneActions[a.id]).length;
  }, [residentActions, doneActions]);

  if (loadError) {
    return (
      <div className="container main-stack">
        <div className="panel panel-padded">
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
        <div className="skeleton-card skeleton-tall" />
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
  const actionProgressPct = Math.round((doneCount / Math.max(1, totalActions)) * 100);
  const towersCount = Number(siteConfig?.towers) || 0;
  const totalRights = allReportDecks.length;
  const priorityAction = (residentActions.actions || []).find((a) => a.modalType === 'consent');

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
    <ErrorBoundary lang={lang}>
      <div className="screen-app">
        <HeaderNav
          siteName={siteName}
          lang={lang}
          theme={theme}
          activeTab={activeTab}
          navItems={navItems}
          mobileMenuOpen={mobileMenuOpen}
          onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
          onSelectLang={setLang}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onNavigateOverview={() => navigateTab('overview')}
          onSelectNav={(key) => {
            if (key === 'verify') {
              setVerifyViewState(INITIAL_VERIFY_VIEW);
              setPendingVerifyScrollCode(null);
            }
            navigateTab(key);
          }}
        />

        {isPrivateSession && (
          <PrivatePreviewBar
            lang={lang}
            storyRegistry={storyRegistry}
            receiptInput={receiptInput}
            receiptFileName={receiptFileName}
            privateBundleError={privateBundleError}
            showDiscrepancies={showDiscrepancies}
            privateJsonInputRef={privateJsonInputRef}
            privateReceiptInputRef={privateReceiptInputRef}
            onReceiptInputChange={(val) => {
              receiptLoadGuardRef.current.invalidate();
              setReceiptInput(val);
              setReceiptFileName('');
              setPrivateBundleError('');
            }}
            onReceiptFileSelect={handleReceiptFileSelect}
            onPrivateBundleFileSelect={handlePrivateBundleFileSelect}
            onToggleDiscrepancies={() => setShowDiscrepancies((prev) => !prev)}
            onUnloadPrivateBundle={handleUnloadPrivateBundle}
          />
        )}

        <main className={activeTab === 'overview' ? 'main-stack overview-stack' : 'container main-stack'}>
          {activeTab === 'overview' && (
            <OverviewTab
              lang={lang}
              overview={overview}
              issueGroups={issueGroups}
              timeline={timeline}
              communityFund={communityFund}
              heroCfg={heroCfg}
              formatOverviewText={formatOverviewText}
              priorityAction={priorityAction}
              showQuickRead={!isPrivateSession}
              calcEstimate={calcEstimate}
              onAreaChange={setAreaM2}
              onFeeRateChange={setFeeRate}
              tlCompletedOrCurrent={tlCompletedOrCurrent}
              tlTotalStages={tlTotalStages}
              stakeholderTiers={stakeholderTiers}
              activeTier={activeTier}
              activeTierObj={activeTierObj}
              onSelectTier={setActiveTier}
              onOpenIssue={openIssue}
              onOpenDeep={openDeep}
              onOpenTopic={openTopic}
              onNavigateTab={navigateTab}
            />
          )}

          {activeTab === 'reports' && (
            activeStoryRecord && activeStoryNav?.originTab === 'reports' ? (
              <Story
                storyRecord={activeStoryRecord}
                lang={lang}
                onBack={handleCloseStory}
                backLabel={isVi ? 'Quay lại Báo cáo phản ánh' : 'Back to Issue Reports'}
              />
            ) : quickIssue ? (
              <IssueReader
                lang={lang}
                quick={quickIssue}
                item={issueGroups.items.find((it) => it.code === quickIssue.code)}
                accountability={accountability}
                timeline={timeline}
                onBack={closeIssue}
                onOpenDeep={openDeep}
              />
            ) : !reportRightId && !isPrivateSession ? (
              <IssueIndex
                lang={lang}
                issueGroups={issueGroups}
                topicId={topicId}
                linkClosed={linkClosed}
                onTopicChange={setTopicId}
                onOpenIssue={openIssue}
                onOpenDeep={openDeep}
                onNavigateTab={navigateTab}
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
            <ActionsTab
              lang={lang}
              siteName={siteName}
              householdsCount={householdsCount}
              towersCount={towersCount}
              totalRights={totalRights}
              rowTotal={issueGroups.rowTotal}
              residentActions={residentActions}
              overview={overview}
              doneActions={doneActions}
              doneCount={doneCount}
              totalActions={totalActions}
              actionProgressPct={actionProgressPct}
              knownCodes={knownCodes}
              onToggleActionDone={toggleActionDone}
              onOpenModal={setModalType}
              onNavigateTab={navigateTab}
            />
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
                onNavigateTab={isPrivateSession ? null : navigateTab}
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

        <FooterBar
          lang={lang}
          siteName={siteName}
          siteNameEn={siteNameEn}
          scopeLabel={scopeLabel}
          asOf={overview.asOf}
          rowTotal={issueGroups.rowTotal}
          activeTab={activeTab}
          onNavigateTab={navigateTab}
          onTriggerPrint={triggerPrint}
        />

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
    </ErrorBoundary>
  );
}
