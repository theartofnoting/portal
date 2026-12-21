import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeFileSha256 } from '../utils/sha256.js';
import { RichInline } from '../utils/renderRichText.jsx';
import { getListItemView, matchesPortalItemQuery } from '../utils/storyAdapter.js';

export default function VerificationHub({
  lang,
  siteName = '',
  accountability,
  issueData,
  documentsData,
  storyRegistry = null,
  viewState = null,
  onViewStateChange = null,
  onOpenStory = null,
  privateExportLocked = false,
  onBlockedExport = null,
  pendingScrollCode = null,
  onClearPendingScroll = null,
  initialPetFilter = 'ALL',
  initialRightFilter = 'ALL',
  initialQuery = '',
  standalone = true
}) {
  const isVi = lang === 'vi';
  const [localQuery, setLocalQuery] = useState(initialQuery || '');
  const [localRightFilter, setLocalRightFilter] = useState(initialRightFilter || 'ALL');
  const [localPetFilter, setLocalPetFilter] = useState(initialPetFilter || 'ALL');
  const [localRoleFilter, setLocalRoleFilter] = useState('ALL');
  const [localLevelFilter, setLocalLevelFilter] = useState('ALL');
  const [localAdvFiltersOpen, setLocalAdvFiltersOpen] = useState(false);
  const [localExpandedCode, setLocalExpandedCode] = useState(null);
  const [localShowAllRows, setLocalShowAllRows] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [hashResult, setHashResult] = useState(null);
  const [hashError, setHashError] = useState('');

  const explorerHeadingRef = useRef(null);
  const rowRefs = useRef({});

  const query = viewState ? viewState.query : localQuery;
  const rightFilter = viewState ? viewState.rightFilter : localRightFilter;
  const petFilter = viewState ? viewState.petFilter : localPetFilter;
  const roleFilter = viewState ? viewState.roleFilter : localRoleFilter;
  const levelFilter = viewState ? viewState.levelFilter : localLevelFilter;
  const advFiltersOpen = viewState ? viewState.advFiltersOpen : localAdvFiltersOpen;
  const expandedCode = viewState ? viewState.expandedCode : localExpandedCode;
  const showAllRows = viewState ? viewState.showAllRows : localShowAllRows;

  function updateView(patch) {
    if (onViewStateChange) {
      onViewStateChange(patch);
      return;
    }
    if ('query' in patch) setLocalQuery(patch.query);
    if ('rightFilter' in patch) setLocalRightFilter(patch.rightFilter);
    if ('petFilter' in patch) setLocalPetFilter(patch.petFilter);
    if ('roleFilter' in patch) setLocalRoleFilter(patch.roleFilter);
    if ('levelFilter' in patch) setLocalLevelFilter(patch.levelFilter);
    if ('advFiltersOpen' in patch) setLocalAdvFiltersOpen(patch.advFiltersOpen);
    if ('expandedCode' in patch) setLocalExpandedCode(patch.expandedCode);
    if ('showAllRows' in patch) setLocalShowAllRows(patch.showAllRows);
  }

  useEffect(() => {
    if (viewState) return;
    if (initialPetFilter) {
      setLocalPetFilter(initialPetFilter);
      setLocalRoleFilter('ALL');
    }
  }, [initialPetFilter, viewState]);

  useEffect(() => {
    if (viewState) return;
    if (initialRightFilter) {
      setLocalRightFilter(initialRightFilter);
    }
  }, [initialRightFilter, viewState]);

  useEffect(() => {
    if (viewState) return;
    if (initialQuery !== undefined) {
      setLocalQuery(initialQuery);
      const upper = initialQuery.trim().toUpperCase();
      const exact = issueData.items.find((it) => it.code === upper);
      if (exact) {
        setLocalExpandedCode(exact.code);
        setLocalShowAllRows(true);
        window.setTimeout(() => {
          rowRefs.current[exact.code]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 120);
      }
    }
  }, [initialQuery, issueData.items, viewState]);

  useEffect(() => {
    if (!pendingScrollCode) return undefined;
    const timer = window.setTimeout(() => {
      rowRefs.current[pendingScrollCode]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      if (onClearPendingScroll) onClearPendingScroll();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [pendingScrollCode, onClearPendingScroll]);

  const petitionLabelMap = useMemo(() => {
    const map = {};
    for (const p of accountability.petitions || []) {
      const shortVi = p.viName.split('·')[0].trim();
      const shortEn = p.enName.split('·')[0].trim();
      map[p.id] = isVi ? shortVi : shortEn;
    }
    return map;
  }, [accountability.petitions, isVi]);

  const activePetitionObj = useMemo(() => {
    if (petFilter === 'ALL' || petFilter === 'INTERNAL') return null;
    return (accountability.petitions || []).find((p) => p.id === petFilter) || null;
  }, [accountability.petitions, petFilter]);

  const filteredItems = useMemo(() => {
    return issueData.items.filter((it) => {
      if (rightFilter !== 'ALL' && it.rightId !== rightFilter) return false;
      if (levelFilter !== 'ALL' && String(it.level) !== levelFilter) return false;
      if (petFilter === 'INTERNAL' && it.level !== 3) return false;
      if (petFilter !== 'ALL' && petFilter !== 'INTERNAL') {
        const roleVal = it.roles?.[petFilter] || 0;
        if (!roleVal) return false;
        if (roleFilter !== 'ALL' && String(roleVal) !== roleFilter) return false;
      }
      return matchesPortalItemQuery(it, query, storyRegistry);
    });
  }, [issueData.items, query, rightFilter, petFilter, roleFilter, levelFilter, storyRegistry]);

  const isFiltered =
    Boolean(query.trim()) ||
    rightFilter !== 'ALL' ||
    petFilter !== 'ALL' ||
    roleFilter !== 'ALL' ||
    levelFilter !== 'ALL';

  const visibleItems = useMemo(() => {
    if (isFiltered || showAllRows || filteredItems.length <= 25) return filteredItems;
    return filteredItems.slice(0, 25);
  }, [filteredItems, isFiltered, showAllRows]);

  function handleSelectPetition(pid) {
    const nextPet = petFilter === pid ? 'ALL' : pid;
    updateView({ petFilter: nextPet, roleFilter: 'ALL' });
  }

  function handleJumpToCodeRef(code) {
    const target = issueData.items.find((it) => it.code === code);
    if (!target) return;
    updateView({
      query: '',
      rightFilter: 'ALL',
      petFilter: 'ALL',
      roleFilter: 'ALL',
      levelFilter: 'ALL',
      showAllRows: true,
      expandedCode: code
    });
    window.setTimeout(() => {
      rowRefs.current[code]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  }

  const roleBadgeLabel = (roleNum) => {
    if (roleNum === 1) return isVi ? 'Nội dung kiến nghị chính' : 'Primary petition items';
    if (roleNum === 2) return isVi ? 'Chứng cứ và thông tin bổ sung' : 'Supporting evidence & details';
    return isVi ? 'Nội dung cần phối hợp xác minh' : 'Coordinated verification';
  };

  function formatPetitionsCell(it) {
    if (!it.activePetitions || it.activePetitions.length === 0) {
      return isVi ? 'Nội bộ Hội nghị nhà chung cư / Dân sự' : 'Condominium Meeting / Civil';
    }
    return it.activePetitions
      .map((ap) => `${petitionLabelMap[ap.id] || ap.id} (${roleBadgeLabel(ap.role)})`)
      .join('; ');
  }

  function exportFilteredCsv() {
    if (privateExportLocked || storyRegistry) {
      if (onBlockedExport) onBlockedExport('csv');
      return;
    }
    const headers = [
      'Ma',
      'Nhom_quyen',
      'Chuong',
      'Van_de',
      'Quy',
      'Co_quan_chinh',
      'PL_chinh',
      'Muc_do',
      'So_tien_lien_quan',
      'Da_ghi_nhan',
      'Can_lam_ro',
      'Yeu_cau_xu_ly',
      'Can_cu_phap_ly',
      'Phan_loai_theo_co_quan'
    ];
    const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
    const lines = [headers.join(',')].concat(
      filteredItems.map((it) =>
        [
          it.code,
          it.rightId,
          it.chapter,
          (!isVi && it.titleEn) ? it.titleEn : it.title,
          it.fund,
          it.agency,
          it.pl,
          it.levelLabel,
          (!isVi && it.amountEn) ? it.amountEn : it.amount,
          (!isVi && it.verifiedEn) ? it.verifiedEn : it.verified,
          (!isVi && it.verificationEn) ? it.verificationEn : it.verification,
          (!isVi && it.actionEn) ? it.actionEn : it.action,
          (!isVi && it.legalBasisEn) ? it.legalBasisEn : it.legalBasis,
          formatPetitionsCell(it)
        ]
          .map(esc)
          .join(',')
      )
    );
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const rawPrefix = (siteName || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
      .join('');
    const csvPrefix = rawPrefix || 'Portal';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${csvPrefix}_Verification_${filteredItems.length}_items.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function processFile(file) {
    if (!file) return;
    setHashError('');
    if (!window.crypto?.subtle) {
      setHashError(
        isVi
          ? 'Trình duyệt hoặc kết nối hiện tại chưa hỗ trợ Web Crypto SHA-256.'
          : 'Web Crypto SHA-256 is not available in this browser context.'
      );
      return;
    }
    try {
      const digest = await computeFileSha256(file);
      const matched = documentsData.documents.find(
        (d) => d.sha256 && d.sha256.toLowerCase() === digest.toLowerCase()
      );
      setHashResult({ name: file.name, size: file.size, digest, matched });
    } catch {
      setHashError(
        isVi
          ? 'Không thể đọc tệp để tính mã SHA-256. Vui lòng thử lại với tệp PDF/tài liệu hợp lệ.'
          : 'Could not read this file to compute SHA-256. Please try another file.'
      );
    }
  }

  function handleFileHash(e) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }

  const getShortChannelLabel = (p) => {
    const full = isVi ? p.viName : p.enName;
    return full.replace(/\s*\([^)]*\)\s*$/, '').trim();
  };

  const pad2 = (n) => String(n).padStart(2, '0');
  const rowTotal = issueData.rowTotal || (issueData.items || []).length;
  const petitionCount = (accountability.petitions || []).length;
  const rightsCount = (issueData.groups || []).length;
  const internalCount = accountability.internalOnlyCodes ?? (issueData.items || []).filter((it) => it.level === 3).length;
  const sampleCodes = (issueData.items || []).slice(0, 3).map((x) => x.code).filter(Boolean).join(', ');

  return (
    <section id="sec-verify" className={standalone ? 'section-block' : 'section-block section-divider'}>
      {/* Editorial Header */}
      <div className="page-hero-bar">
        <div className="box-kicker tone-muted">
          {isVi
            ? `Kho dữ liệu đối chiếu · ${issueData.rootTotal} nội dung chính và ${issueData.childTotal} tiểu mục chi tiết`
            : `VERIFICATION ARCHIVE · ${issueData.rootTotal} MAIN ITEMS & ${issueData.childTotal} SUB-ITEMS`}
        </div>
        <h1 className="page-hero-title">
          {isVi ? `Kho tra cứu ${rowTotal} mã và Kiểm chứng SHA-256` : `${rowTotal}-Code Verification Archive & Local SHA-256`}
        </h1>
        <p className="page-hero-lead">
          {isVi
            ? `Dành cho Cư dân, Kiểm toán viên, Luật sư và Cơ quan chức năng: lọc nhanh theo ${pad2(petitionCount)} nhóm kiến nghị, đọc hồ sơ chứng từ 4 phần từng mã và kiểm chứng SHA-256 cục bộ.`
            : `For Residents, Auditors, Lawyers & Authorities: filter across ${petitionCount} petition groups, inspect 4-part evidentiary dossiers, and verify PDF SHA-256 hashes locally.`}
        </p>
      </div>

      {/* 1. CLEAN CHANNEL FILTER CHIP BAR */}
      <div className="channel-bar">
        <div className="badge-row">
          <div className="box-kicker tone-accent" style={{ margin: 0 }}>
            {isVi ? '1 · Lọc nhanh theo Nhóm kiến nghị và Nội bộ Hội nghị' : '1 · Quick Filter by Petition Group & Internal Matters'}
          </div>
          {petFilter !== 'ALL' && (
            <button
              type="button"
              className="btn btn-outline btn-sm no-print"
              onClick={() => updateView({ petFilter: 'ALL', roleFilter: 'ALL' })}
            >
              {isVi ? 'Hiện lại tất cả nhóm' : 'Show All Groups'}
            </button>
          )}
        </div>

        <div className="channel-chips" role="group" aria-label={isVi ? 'Lọc theo nhóm kiến nghị' : 'Filter by petition group'}>
          <button
            type="button"
            className={`channel-chip ${petFilter === 'ALL' ? 'active' : ''}`}
            aria-pressed={petFilter === 'ALL'}
            onClick={() => handleSelectPetition('ALL')}
          >
            <span>{isVi ? 'Tất cả mã' : 'All codes'}</span>
            <span className="chip-count">{issueData.rowTotal}</span>
          </button>

          {(accountability.petitions || []).map((p) => {
            const totalRows = (p.role1 || 0) + (p.role2 || 0) + (p.role3 || 0);
            const isActive = petFilter === p.id;
            return (
              <button
                key={p.id}
                type="button"
                data-petition-chip={p.id}
                className={`channel-chip ${isActive ? 'active' : ''}`}
                aria-pressed={isActive}
                onClick={() => handleSelectPetition(p.id)}
              >
                <span>{getShortChannelLabel(p)}</span>
                <span className="chip-count">{totalRows}</span>
              </button>
            );
          })}

          <button
            type="button"
            data-petition-chip="INTERNAL"
            className={`channel-chip ${petFilter === 'INTERNAL' ? 'active' : ''}`}
            aria-pressed={petFilter === 'INTERNAL'}
            onClick={() => handleSelectPetition('INTERNAL')}
          >
            <span>{isVi ? 'Nội bộ Hội nghị nhà chung cư' : 'Internal Meeting'}</span>
            <span className="chip-count">{accountability.internalOnlyCodes}</span>
          </button>
        </div>

        {/* Single Contextual Banner when a specific channel or INTERNAL is selected */}
        {activePetitionObj && (
          <div className="channel-context-banner" data-testid="channel-context">
            <div className="badge-row">
              <div className="badges">
                <span className="badge badge-gold">{isVi ? activePetitionObj.statusVi : activePetitionObj.statusEn}</span>
                <span className="badge badge-teal">{isVi ? `Kiến nghị chính: ${activePetitionObj.role1}` : `Primary items: ${activePetitionObj.role1}`}</span>
                <span className="badge badge-bronze">{isVi ? `Chứng cứ bổ sung: ${activePetitionObj.role2}` : `Supporting: ${activePetitionObj.role2}`}</span>
                <span className="badge badge-neutral">{isVi ? `Phối hợp xác minh: ${activePetitionObj.role3}` : `Coordinated: ${activePetitionObj.role3}`}</span>
              </div>
              <span className="disclaimer-note" style={{ fontWeight: 700 }}>
                {isVi ? activePetitionObj.deadlineVi : activePetitionObj.deadlineEn}
              </span>
            </div>
            <div className="channel-context-desc">
              {isVi ? activePetitionObj.viDesc : activePetitionObj.enDesc}
            </div>
            {(isVi ? activePetitionObj.role1NoteVi : activePetitionObj.role1NoteEn) && (
              <div className="tone-amber" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                * {isVi ? activePetitionObj.role1NoteVi : activePetitionObj.role1NoteEn}
              </div>
            )}
            <div className="role-pills no-print" role="group" aria-label={isVi ? 'Lọc theo nhóm nội dung trong đơn' : 'Filter by petition item classification'}>
              <span className="disclaimer-note" style={{ fontWeight: 700 }}>
                {isVi ? `Phân loại trong ${petitionLabelMap[petFilter] || petFilter}:` : `Classification in ${petitionLabelMap[petFilter] || petFilter}:`}
              </span>
              {[
                { id: 'ALL', vi: 'Tất cả nhóm nội dung', en: 'All categories' },
                { id: '1', vi: 'Nội dung kiến nghị chính', en: 'Primary petition items' },
                { id: '2', vi: 'Chứng cứ và thông tin bổ sung', en: 'Supporting evidence & details' },
                { id: '3', vi: 'Nội dung cần phối hợp xác minh', en: 'Coordinated verification' }
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`role-pill ${roleFilter === r.id ? 'active' : ''}`}
                  onClick={() => updateView({ roleFilter: r.id })}
                >
                  {isVi ? r.vi : r.en}
                </button>
              ))}
            </div>
          </div>
        )}

        {petFilter === 'INTERNAL' && (
          <div className="channel-context-banner" data-testid="channel-context">
            <strong>
              {isVi
                ? `${internalCount} nội dung thuộc phạm vi Hội nghị nhà chung cư hoặc quan hệ dân sự (không gửi cơ quan nhà nước):`
                : `${internalCount} Condominium Meeting or Civil Matters (Excluded from Government Petitions):`}
            </strong>{' '}
            <span>
              {isVi
                ? `Tách riêng khỏi cả ${pad2(petitionCount)} nhóm kiến nghị hành chính để chủ sở hữu trực tiếp thảo luận và biểu quyết tại Hội nghị nhà chung cư.`
                : `Separated from all ${petitionCount} formal petitions for direct discussion and voting at the Condominium Meeting.`}
            </span>
          </div>
        )}
      </div>

      {/* 2. FULL 133-ROW INTERACTIVE EXPLORER WITH 4-PART DOSSIER */}
      <div className="section-block section-divider" style={{ paddingTop: '32px' }}>
        <div id="explorer-heading" ref={explorerHeadingRef} className="badge-row">
          <div>
            <div className="box-kicker tone-accent" style={{ margin: 0 }}>
              {isVi
                ? `2 · Bảng tra cứu ${issueData.rootTotal} nội dung chính + ${issueData.childTotal} tiểu mục chi tiết (đang khớp ${filteredItems.length}/${issueData.rowTotal} dòng)`
                : `2 · Full ${issueData.rootTotal} Main Items & ${issueData.childTotal} Sub-Items Explorer (${filteredItems.length}/${issueData.rowTotal} matching)`}
            </div>
            <p className="disclaimer-note" style={{ marginTop: '4px' }}>
              {isVi
                ? 'Bấm vào từng dòng để mở đủ Hồ sơ chứng từ 4 phần và nhóm kiến nghị.'
                : 'Click any row to open its full 4-part evidentiary dossier and petition routing.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm no-print"
            aria-disabled={Boolean(privateExportLocked || storyRegistry)}
            data-testid="verify-export-csv-btn"
            onClick={exportFilteredCsv}
          >
            {isVi ? 'Xuất CSV đầy đủ cột' : 'Export Full Filtered CSV'}
          </button>
        </div>

        {!isVi && (
          <div className="en-provenance-note">
            <strong>Documentary Fidelity Notice:</strong> Individual issue descriptions and statutory citations below preserve original Vietnamese wording from the {rowTotal}-row audit ledger to ensure zero translation drift in legal proceedings.
          </div>
        )}

        <div className="filter-bar no-print">
          <div className="verify-search-wrap">
            <input
              type="text"
              className="input-ctrl"
              style={{ minHeight: '46px' }}
              value={query}
              onChange={(e) => updateView({ query: e.target.value })}
              placeholder={
                isVi
                  ? (sampleCodes ? `Tìm mã (${sampleCodes}...), chứng từ, luật hoặc từ khóa...` : 'Tìm mã, chứng từ, luật hoặc từ khóa...')
                  : (sampleCodes ? `Search code (${sampleCodes}...), records, law, or keyword...` : 'Search code, records, law, or keyword...')
              }
            />
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            aria-expanded={advFiltersOpen || rightFilter !== 'ALL' || levelFilter !== 'ALL'}
            onClick={() => updateView({ advFiltersOpen: !advFiltersOpen })}
          >
            {isVi ? 'Bộ lọc nâng cao (Quyền lợi / Phân loại)' : 'Advanced Filters'}
            {(advFiltersOpen || rightFilter !== 'ALL' || levelFilter !== 'ALL') ? ' ▲' : ' ▾'}
          </button>
          {isFiltered && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                updateView({
                  query: '',
                  rightFilter: 'ALL',
                  petFilter: 'ALL',
                  roleFilter: 'ALL',
                  levelFilter: 'ALL'
                });
              }}
            >
              {isVi ? 'Xóa lọc' : 'Reset'}
            </button>
          )}
        </div>

        {(advFiltersOpen || rightFilter !== 'ALL' || levelFilter !== 'ALL') && (
          <div className="adv-filters-panel no-print">
            <label className="calc-field">
              <span>{isVi ? 'Nhóm quyền lợi' : 'Resident Right'}</span>
              <select className="input-ctrl" value={rightFilter} onChange={(e) => updateView({ rightFilter: e.target.value })}>
                <option value="ALL">{isVi ? `Tất cả ${pad2(rightsCount)} Quyền lợi` : `All ${rightsCount} Rights`}</option>
                {issueData.groups.map((g) => (
                  <option key={g.id} value={g.id}>{isVi ? g.shortVi : g.shortEn}</option>
                ))}
              </select>
            </label>
            <label className="calc-field">
              <span>{isVi ? 'Phân loại nội dung' : 'Item Classification'}</span>
              <select className="input-ctrl" value={levelFilter} onChange={(e) => updateView({ levelFilter: e.target.value })}>
                <option value="ALL">{isVi ? 'Tất cả phân loại' : 'All Classifications'}</option>
                <option value="1">{isVi ? 'Nội dung kiến nghị chính' : 'Primary petition items'}</option>
                <option value="2">{isVi ? 'Chứng cứ và thông tin bổ sung' : 'Supporting evidence & details'}</option>
                <option value="3">{isVi ? 'Nội bộ Hội nghị nhà chung cư' : 'Condominium Meeting Only'}</option>
              </select>
            </label>
          </div>
        )}

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{isVi ? 'Mã' : 'Code'}</th>
                <th>{isVi ? 'Vấn đề và Chương gốc' : 'Issue & Chapter'}</th>
                <th>{isVi ? 'Phân loại / PL' : 'Class / PL'}</th>
                <th>{isVi ? 'Giá trị liên quan' : 'Amount / Scope'}</th>
                <th>{isVi ? 'Cần làm rõ và Hồ sơ' : 'Clarification & Dossier'}</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((it) => {
                const isRowExpanded = expandedCode === it.code;
                const rowView = getListItemView(it, storyRegistry, lang);

                if (rowView.hasStory) {
                  return (
                    <React.Fragment key={rowView.code}>
                      <tr
                        ref={(el) => { rowRefs.current[rowView.code] = el; }}
                        className={`issue-row ${isRowExpanded ? 'expanded' : ''}`}
                        data-story-row={rowView.code}
                        onClick={() => updateView({ expandedCode: isRowExpanded ? null : rowView.code })}
                      >
                        <td>
                          <code>{rowView.code}</code>
                          <div className="disclaimer-note" style={{ marginTop: '3px' }}>{rowView.portalRightLabel}</div>
                          {rowView.languageNoticeNeeded && (
                            <div className="disclaimer-note" lang="en" style={{ marginTop: '3px' }}>
                              VI only
                            </div>
                          )}
                        </td>
                        <td>
                          <strong>{rowView.title}</strong>
                          <div className="disclaimer-note">{rowView.topicLabel}</div>
                          <div className="story-row-lead">{rowView.lead}</div>
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <span className={`badge ${rowView.level === 1 ? 'badge-gold' : rowView.level === 2 ? 'badge-bronze' : 'badge-teal'}`}>
                            M{rowView.level}
                          </span>
                          <div style={{ fontSize: '0.72rem', marginTop: '4px' }}><code>{rowView.pl}</code></div>
                        </td>
                        <td>
                          <div className="story-fig-label">{rowView.primaryFigure.label}</div>
                          <strong className="story-fig-val">{rowView.primaryFigure.valueText}</strong>
                          <div className="disclaimer-note">{rowView.primaryFigure.note}</div>
                        </td>
                        <td>
                          <div>{rowView.impact}</div>
                          <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span className="disclaimer-note">Mốc rà · {rowView.reviewDate}</span>
                            <div className="story-row-actions">
                              <button
                                type="button"
                                className="btn btn-primary btn-sm story-open-btn"
                                data-story-open={rowView.code}
                                data-story-slot="row"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onOpenStory) {
                                    onOpenStory(rowView.code, 'row', e.currentTarget);
                                  }
                                }}
                              >
                                {isVi ? 'Xem câu chuyện' : 'Open Story (VI)'}
                              </button>
                              <button
                                type="button"
                                className="row-expand-btn"
                                aria-expanded={isRowExpanded}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateView({ expandedCode: isRowExpanded ? null : rowView.code });
                                }}
                              >
                                {isRowExpanded
                                  ? (isVi ? 'Thu gọn ▲' : 'Hide ▲')
                                  : (isVi ? 'Tóm tắt ▼' : 'Summary ▼')}
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>

                      {isRowExpanded && (
                        <tr className="dossier-row">
                          <td colSpan={5}>
                            <div className="dossier-panel" lang="vi">
                              <div className="dossier-meta">
                                <span><strong>Nhóm:</strong> {rowView.portalRightLabel}</span>
                                <span><strong>Mốc rà soát:</strong> {rowView.reviewDate}</span>
                                <span><strong>Nguồn đối chiếu:</strong> {rowView.sourceCount} tài liệu</span>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm story-open-btn"
                                  data-story-open={rowView.code}
                                  data-story-slot="expanded"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (onOpenStory) {
                                      onOpenStory(rowView.code, 'expanded', e.currentTarget);
                                    }
                                  }}
                                >
                                  {isVi ? 'Xem câu chuyện →' : 'Open Story (VI) →'}
                                </button>
                              </div>
                              {rowView.languageNoticeNeeded && (
                                <div className="en-provenance-note" lang="en">
                                  <strong>Vietnamese Story Record:</strong> Displayed in original Vietnamese as of{' '}
                                  {rowView.reviewDate}; legacy English summary fields are not mixed.
                                </div>
                              )}
                              <div className="dossier-grid">
                                <div className="dossier-box dossier-teal">
                                  <div className="box-kicker tone-teal">{rowView.explainTitle}</div>
                                  {rowView.explainedEntries.map((entry) => (
                                    <p key={entry.id} style={{ margin: '4px 0' }}>{entry.text}</p>
                                  ))}
                                </div>
                                <div className="dossier-box dossier-bronze">
                                  <div className="box-kicker tone-amber">Vì sao cư dân vẫn cần làm rõ?</div>
                                  <p style={{ margin: '4px 0' }}>{rowView.gap}</p>
                                  {rowView.followEntries.map((entry) => (
                                    <p key={entry.id} style={{ margin: '6px 0 0' }}>
                                      <strong>{entry.dateLabel}:</strong> {entry.text}
                                    </p>
                                  ))}
                                </div>
                                <div className="dossier-box dossier-navy" style={{ gridColumn: '1 / -1' }}>
                                  {rowView.requestEntries && rowView.requestEntries.length > 0 && (
                                    <div style={{ marginBottom: '12px' }}>
                                      <div className="box-kicker tone-accent">
                                        Cư dân đã hỏi gì và nhận được phản hồi nào?
                                      </div>
                                      {rowView.requestEntries.map((reqEntry) => {
                                        const showAnswerDate = reqEntry.answer !== 'unconfirmed' && Boolean(reqEntry.answerRecord);
                                        const showDeliveryDate =
                                          reqEntry.deliveryVisible &&
                                          reqEntry.delivery !== 'unconfirmed' &&
                                          Boolean(reqEntry.deliveryRecord);
                                        return (
                                          <div
                                            key={reqEntry.index}
                                            data-testid={`verify-summary-req-${reqEntry.index}`}
                                            style={{ margin: '6px 0 8px' }}
                                          >
                                            <strong>
                                              {reqEntry.question} ({`Câu hỏi · ${reqEntry.questionRecord.dateLabel}`})
                                            </strong>
                                            <div style={{ marginTop: '2px' }}>{reqEntry.result}</div>
                                            <div className="disclaimer-note" style={{ marginTop: '3px' }}>
                                              {reqEntry.answerLabel}
                                              {showAnswerDate ? ` · Phản hồi ${reqEntry.answerRecord.dateLabel}` : ''}
                                              {reqEntry.deliveryVisible
                                                ? ` | ${reqEntry.deliveryLabel}${showDeliveryDate ? ` · Hồ sơ ${reqEntry.deliveryRecord.dateLabel}` : ''}`
                                                : ''}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                  <div className="box-kicker tone-accent">{rowView.closingSection.heading}</div>
                                  {rowView.closingSection.docs.map((docItem, dIdx) => (
                                    <p key={dIdx} style={{ margin: '4px 0' }}>
                                      <strong>{docItem.docTitle}:</strong> {docItem.question}
                                    </p>
                                  ))}
                                  <p style={{ margin: '6px 0 0' }}>{rowView.nextAction}</p>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                }

                return (
                  <React.Fragment key={it.code}>
                    <tr
                      ref={(el) => { rowRefs.current[it.code] = el; }}
                      className={`issue-row ${isRowExpanded ? 'expanded' : ''}`}
                      onClick={() => updateView({ expandedCode: isRowExpanded ? null : it.code })}
                    >
                      <td>
                        <code>{it.code}</code>
                        <div className="disclaimer-note" style={{ marginTop: '3px' }}>{it.rightId}</div>
                      </td>
                      <td>
                        <strong>{(!isVi && it.titleEn) ? it.titleEn : it.title}</strong>
                        <div className="disclaimer-note">{it.chapter}</div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span className={`badge ${it.level === 1 ? 'badge-gold' : it.level === 2 ? 'badge-bronze' : 'badge-teal'}`}>
                          M{it.level}
                        </span>
                        <div style={{ fontSize: '0.72rem', marginTop: '4px' }}><code>{it.pl}</code></div>
                      </td>
                      <td>
                        <RichInline text={(!isVi && it.amountEn) ? it.amountEn : it.amount} onCodeRef={handleJumpToCodeRef} />
                      </td>
                      <td>
                        <div><RichInline text={(!isVi && it.actionEn) ? it.actionEn : it.action} onCodeRef={handleJumpToCodeRef} /></div>
                        <div style={{ marginTop: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <span className="disclaimer-note">{it.fund}</span>
                          <button
                            type="button"
                            className="row-expand-btn"
                            aria-expanded={isRowExpanded}
                            onClick={(e) => {
                              e.stopPropagation();
                              updateView({ expandedCode: isRowExpanded ? null : it.code });
                            }}
                          >
                            {isRowExpanded
                              ? (isVi ? 'Thu gọn ▲' : 'Hide ▲')
                              : (isVi ? 'Hồ sơ 4 phần ▼' : '4-Part Dossier ▼')}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {isRowExpanded && (
                      <tr className="dossier-row">
                        <td colSpan={5}>
                          <div className="dossier-panel">
                            <div className="dossier-meta">
                              <span>
                                <strong>{isVi ? 'Quỹ / Nguồn:' : 'Fund:'}</strong> {it.fund || '—'}
                              </span>
                              <span>
                                <strong>{isVi ? 'Cơ quan chính:' : 'Primary Agency:'}</strong> {it.agency || '—'}
                              </span>
                              <div className="dossier-petitions">
                                <strong>{isVi ? 'Phân loại theo cơ quan:' : 'Classification:'}</strong>
                                {it.activePetitions && it.activePetitions.length > 0 ? (
                                  it.activePetitions.map((ap) => (
                                    <span key={ap.id} className={`badge ${ap.role === 1 ? 'badge-gold' : ap.role === 2 ? 'badge-teal' : 'badge-bronze'}`}>
                                      {(petitionLabelMap[ap.id] || ap.id)} · {roleBadgeLabel(ap.role)}
                                    </span>
                                  ))
                                ) : (
                                  <span className="badge badge-teal">{isVi ? 'Nội bộ Hội nghị nhà chung cư / Dân sự' : 'Condominium Meeting / Civil'}</span>
                                )}
                              </div>
                            </div>

                            <div className="dossier-grid">
                              <div className="dossier-box dossier-teal">
                                <div className="box-kicker tone-teal">
                                  {isVi ? '1 · Đã ghi nhận trên chứng từ' : '1 · Documented in Records'}
                                </div>
                                <div><RichInline text={(!isVi && it.verifiedEn) ? it.verifiedEn : it.verified} onCodeRef={handleJumpToCodeRef} /></div>
                              </div>

                              <div className="dossier-box dossier-bronze">
                                <div className="box-kicker tone-amber">
                                  {isVi ? '2 · Phạm vi chứng từ và Nội dung cần làm rõ' : '2 · Evidentiary Scope & Clarifications'}
                                </div>
                                <div><RichInline text={(!isVi && it.verificationEn) ? it.verificationEn : it.verification} onCodeRef={handleJumpToCodeRef} /></div>
                              </div>

                              <div className="dossier-box dossier-navy">
                                <div className="box-kicker tone-accent">
                                  {isVi ? '3 · Kiến nghị xử lý' : '3 · Recommended Action'}
                                </div>
                                <div><RichInline text={(!isVi && it.actionEn) ? it.actionEn : it.action} onCodeRef={handleJumpToCodeRef} /></div>
                              </div>

                              <div className="dossier-box dossier-slate">
                                <div className="box-kicker tone-muted">
                                  {isVi ? '4 · Căn cứ pháp lý đối chiếu' : '4 · Statutory Reference'}
                                </div>
                                <div><RichInline text={(!isVi && it.legalBasisEn) ? it.legalBasisEn : it.legalBasis} onCodeRef={handleJumpToCodeRef} /></div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '24px' }}>
                    {isVi ? 'Không tìm thấy mã nào khớp bộ lọc hiện tại.' : 'No codes match your current filter.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {!isFiltered && filteredItems.length > 25 && (
          <div className="btn-row no-print" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => updateView({ showAllRows: !showAllRows })}
            >
              {showAllRows
                ? (isVi ? 'Thu gọn danh sách về 25 dòng đầu ▲' : 'Collapse back to first 25 rows ▲')
                : (isVi
                    ? `Xem toàn bộ ${filteredItems.length} dòng (còn lại ${filteredItems.length - 25} dòng) ▼`
                    : `Show all ${filteredItems.length} rows (${filteredItems.length - 25} more) ▼`)}
            </button>
          </div>
        )}
      </div>

      {/* 3. OFFICIAL DOCUMENT MANIFEST + DRAG-AND-DROP SHA-256 VERIFIER */}
      <div className="section-block section-divider" style={{ paddingTop: '32px' }}>
        <div>
          <div className="box-kicker tone-accent" style={{ margin: 0 }}>
            {isVi
              ? '3 · Danh mục PDF chuẩn và Công cụ kiểm chứng toàn vẹn tệp bằng SHA-256 (chạy 100% trên trình duyệt)'
              : '3 · Summary PDF Manifest & Browser-Local SHA-256 File Integrity Verifier (Zero Server Upload)'}
          </div>
          <p className="disclaimer-note" style={{ marginTop: '6px' }}>{isVi ? documentsData.noteVi : documentsData.noteEn}</p>
        </div>

        <div className="doc-manifest">
          {(documentsData.documents || []).map((doc) => {
            const isPublished = doc.status !== 'pending_release' && Boolean(doc.sha256);
            return (
              <div key={doc.id} className="doc-row">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <code>{doc.id}</code>
                    <strong>{isVi ? doc.titleVi : doc.titleEn}</strong>
                  </div>
                  <div className="disclaimer-note" style={{ marginTop: '4px', wordBreak: 'break-all' }}>
                    SHA-256: <code>{doc.sha256 || (isVi ? 'Chờ chốt mã khi công bố' : 'Pending public release hash')}</code>
                  </div>
                </div>
                <span className={`badge ${isPublished ? 'badge-teal' : 'badge-bronze'}`}>
                  {isPublished
                    ? (isVi ? 'Đã công bố' : 'Published')
                    : (isVi ? 'Chờ chốt phát hành' : 'Pending release')}
                </span>
              </div>
            );
          })}
        </div>

        <div
          className={`dropzone no-print ${isDragging ? 'dragging' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer?.files?.[0];
            if (file) processFile(file);
          }}
        >
          <p style={{ margin: '0 0 10px', color: 'var(--muted)' }}>
            {isVi
              ? 'Kéo và thả tệp PDF vào khung này hoặc chọn tệp từ máy để kiểm tra mã SHA-256 cục bộ'
              : 'Drag & drop a PDF file here, or choose a file from your device to compute its local SHA-256 hash'}
          </p>
          <label style={{ cursor: 'pointer', display: 'inline-block' }}>
            <span className="btn btn-outline btn-sm">
              {isVi ? 'Chọn tệp PDF trên máy để tính mã SHA-256' : 'Choose a local PDF to compute SHA-256'}
            </span>
            <input type="file" accept=".pdf,.md,.json,.csv" onChange={handleFileHash} style={{ display: 'none' }} />
          </label>

          {hashError && (
            <div style={{ marginTop: '10px', fontSize: '0.8rem' }} className="tone-rust">
              {hashError}
            </div>
          )}

          {hashResult && (
            <div className="sha-trust-banner" data-testid="sha-trust-banner">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <strong>{hashResult.name} ({(hashResult.size / 1024).toFixed(1)} KB)</strong>
                <span className={`badge ${hashResult.matched ? 'badge-teal' : 'badge-gold'}`}>
                  {hashResult.matched
                    ? (isVi ? '✓ Toàn vẹn 100% · Khớp bản chuẩn' : '✓ 100% Verified Official Release')
                    : (isVi ? '✓ Đã tính SHA-256 cục bộ trên thiết bị' : '✓ Computed Locally (Zero Upload)')}
                </span>
              </div>
              <div style={{ wordBreak: 'break-all', marginTop: '6px' }}>SHA-256: <code>{hashResult.digest}</code></div>
              <div style={{ marginTop: '6px' }} className={hashResult.matched ? 'tone-teal' : 'tone-amber'}>
                {hashResult.matched
                  ? (isVi ? `Khớp 100% bản phát hành chuẩn: ${hashResult.matched.titleVi}` : `Exact match with official release: ${hashResult.matched.titleEn}`)
                  : (isVi ? 'Chưa có mã SHA-256 khớp trong danh mục công khai (các tệp PDF tóm tắt đang chờ chốt phát hành).' : 'No matching published hash yet (summary PDFs pending final release).')}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
