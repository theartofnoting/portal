import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeFileSha256 } from '../utils/sha256.js';
import { RichInline } from '../utils/renderRichText.jsx';

export default function VerificationHub({
  lang,
  accountability,
  issueData,
  documentsData,
  initialPetFilter = 'ALL',
  initialQuery = '',
  standalone = false
}) {
  const isVi = lang === 'vi';
  const [query, setQuery] = useState(initialQuery || '');
  const [rightFilter, setRightFilter] = useState('ALL');
  const [petFilter, setPetFilter] = useState(initialPetFilter || 'ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [expandedCode, setExpandedCode] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hashResult, setHashResult] = useState(null);
  const [hashError, setHashError] = useState('');
  const [expanded, setExpanded] = useState(
    Boolean(standalone || (initialPetFilter && initialPetFilter !== 'ALL') || initialQuery)
  );

  const explorerHeadingRef = useRef(null);
  const rowRefs = useRef({});

  useEffect(() => {
    if (initialPetFilter) {
      setPetFilter(initialPetFilter);
      setRoleFilter('ALL');
    }
  }, [initialPetFilter]);

  useEffect(() => {
    if (initialQuery !== undefined) {
      setQuery(initialQuery);
      const upper = initialQuery.trim().toUpperCase();
      const exact = issueData.items.find((it) => it.code === upper);
      if (exact) {
        setExpandedCode(exact.code);
        window.setTimeout(() => {
          rowRefs.current[exact.code]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 120);
      }
    }
  }, [initialQuery, issueData.items]);

  useEffect(() => {
    if (standalone || (initialPetFilter && initialPetFilter !== 'ALL') || initialQuery) {
      setExpanded(true);
    }
  }, [standalone, initialPetFilter, initialQuery]);

  const petitionLabelMap = useMemo(() => {
    const map = {};
    for (const p of accountability.petitions || []) {
      const shortVi = p.viName.split('·')[0].trim();
      const shortEn = p.enName.split('·')[0].trim();
      map[p.id] = isVi ? shortVi : shortEn;
    }
    return map;
  }, [accountability.petitions, isVi]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return issueData.items.filter((it) => {
      if (rightFilter !== 'ALL' && it.rightId !== rightFilter) return false;
      if (levelFilter !== 'ALL' && String(it.level) !== levelFilter) return false;
      if (petFilter === 'INTERNAL' && it.level !== 3) return false;
      if (petFilter !== 'ALL' && petFilter !== 'INTERNAL') {
        const roleVal = it.roles?.[petFilter] || 0;
        if (!roleVal) return false;
        if (roleFilter !== 'ALL' && String(roleVal) !== roleFilter) return false;
      }
      if (!q) return true;
      return (
        it.code.toLowerCase().includes(q) ||
        it.title.toLowerCase().includes(q) ||
        it.chapter.toLowerCase().includes(q) ||
        it.pl.toLowerCase().includes(q) ||
        it.amount.toLowerCase().includes(q) ||
        (it.fund && it.fund.toLowerCase().includes(q)) ||
        (it.agency && it.agency.toLowerCase().includes(q)) ||
        (it.verified && it.verified.toLowerCase().includes(q)) ||
        (it.legalBasis && it.legalBasis.toLowerCase().includes(q))
      );
    });
  }, [issueData.items, query, rightFilter, petFilter, roleFilter, levelFilter]);

  function handleSelectPetition(pid) {
    const nextPet = petFilter === pid ? 'ALL' : pid;
    setPetFilter(nextPet);
    setRoleFilter('ALL');
    window.setTimeout(() => {
      explorerHeadingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }

  function handleJumpToCodeRef(code) {
    const target = issueData.items.find((it) => it.code === code);
    if (!target) return;
    setQuery('');
    setRightFilter('ALL');
    setPetFilter('ALL');
    setRoleFilter('ALL');
    setLevelFilter('ALL');
    setExpanded(true);
    setExpandedCode(code);
    window.setTimeout(() => {
      rowRefs.current[code]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  }

  function formatPetitionsCell(it) {
    if (!it.activePetitions || it.activePetitions.length === 0) {
      return isVi ? 'Nội bộ HNNCC (Mức 3)' : 'Internal AGM (Level 3)';
    }
    return it.activePetitions
      .map((ap) => `${ap.id} (Vai tro ${ap.role})`)
      .join('; ');
  }

  function exportFilteredCsv() {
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
      'Phan_tuyen_Don'
    ];
    const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
    const lines = [headers.join(',')].concat(
      filteredItems.map((it) =>
        [
          it.code,
          it.rightId,
          it.chapter,
          it.title,
          it.fund,
          it.agency,
          it.pl,
          it.levelLabel,
          it.amount,
          it.verified,
          it.verification,
          it.action,
          it.legalBasis,
          formatPetitionsCell(it)
        ]
          .map(esc)
          .join(',')
      )
    );
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TheVista_Verification_${filteredItems.length}_items.csv`;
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

  const roleBadgeLabel = (roleNum) => {
    if (roleNum === 1) return isVi ? 'Chính' : 'Primary';
    if (roleNum === 2) return isVi ? 'Phụ lục' : 'Annex';
    return isVi ? 'Phối hợp' : 'Coord.';
  };

  return (
    <section id="sec-verify" className={standalone ? 'section-block' : 'section-block section-divider'}>
      <details
        className="details-card"
        open={expanded}
        onToggle={(e) => setExpanded(e.currentTarget.open)}
      >
        <summary>
          <div>
            <div className="kicker">
              {isVi
                ? 'Phụ lục kỹ thuật (Nạp động 100% từ JSON nguồn chuẩn)'
                : 'Technical Verification Hub (Dynamically loaded from SSOT JSON)'}
            </div>
            <div style={{ marginTop: '3px', fontSize: '0.96rem' }}>
              {isVi
                ? 'Dành cho Kiểm toán viên, Luật sư & Cơ quan chức năng: 06 Kênh đơn · Tra cứu đủ 130 mã gốc + 3 mã con · Kiểm chứng SHA-256'
                : 'For Auditors, Lawyers & Authorities: 6 Petition Channels · Full 130 Root + 3 Child Explorer · Local SHA-256 Verifier'}
            </div>
          </div>
          <span className="tone-navy" style={{ fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
            {expanded ? (isVi ? 'Thu gọn ▲' : 'Collapse ▲') : (isVi ? 'Bấm mở ▼' : 'Expand ▼')}
          </span>
        </summary>

        <div className="details-body" style={{ whiteSpace: 'normal', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* 1. DYNAMIC INTERACTIVE 06 PETITIONS ROUTING */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="badge-row">
              <div className="box-kicker tone-navy" style={{ margin: 0 }}>
                {isVi
                  ? '1 · Số liệu phân tuyến thực tế 06 Kênh đơn (bấm từng thẻ để lọc nhanh · tách 20 mã Nội bộ HNNCC)'
                  : '1 · Verified 6-Petition Routing Counts (click any card to filter · 20 Internal HNNCC codes excluded)'}
              </div>
              {petFilter !== 'ALL' && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm no-print"
                  onClick={() => { setPetFilter('ALL'); setRoleFilter('ALL'); }}
                >
                  {isVi ? 'Hiện lại tất cả kênh' : 'Show All Channels'}
                </button>
              )}
            </div>

            <div className="petitions-grid">
              {accountability.petitions.map((p) => {
                const isActive = petFilter === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`pet-card ${isActive ? 'active' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => handleSelectPetition(p.id)}
                  >
                    <div className="pet-card-head">
                      <strong style={{ color: 'var(--ink)' }}>{isVi ? p.viName : p.enName}</strong>
                      <span className="pet-card-cta">
                        {isActive ? (isVi ? 'Đang lọc ✓' : 'Filtered ✓') : (isVi ? 'Lọc mã →' : 'Filter →')}
                      </span>
                    </div>
                    <div className="badges">
                      <span className="badge badge-navy">{isVi ? `Chính: ${p.role1}` : `Primary: ${p.role1}`}</span>
                      <span className="badge badge-teal">{isVi ? `Phụ lục: ${p.role2}` : `Annex: ${p.role2}`}</span>
                      <span className="badge badge-bronze">{isVi ? `Phối hợp: ${p.role3}` : `Coord.: ${p.role3}`}</span>
                    </div>
                    {(isVi ? p.role1NoteVi : p.role1NoteEn) && (
                      <div className="tone-amber" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                        * {isVi ? p.role1NoteVi : p.role1NoteEn}
                      </div>
                    )}
                    <div style={{ color: 'var(--muted)' }}>{isVi ? p.viDesc : p.enDesc}</div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className={`avg-household-bar pet-internal-btn ${petFilter === 'INTERNAL' ? 'active' : ''}`}
              aria-pressed={petFilter === 'INTERNAL'}
              onClick={() => handleSelectPetition('INTERNAL')}
            >
              <strong>{isVi ? '20 mã Nội bộ HNNCC / Dân sự (Mức 3 — KHÔNG gửi cơ quan nhà nước):' : '20 Internal AGM / Civil Codes (Level 3 — Excluded from Government Petitions):'}</strong>{' '}
              {isVi
                ? 'Tự động lọc khỏi cả 06 bộ đơn theo quy tắc CR-101; bấm vào đây để lọc nhanh 20 mã thảo luận và biểu quyết tại Hội nghị nhà chung cư.'
                : 'Automatically excluded from all 6 petitions per CR-101; click here to filter all 20 AGM discussion & voting codes below.'}
            </button>
          </div>

          {/* 2. FULL 133-ROW INTERACTIVE EXPLORER WITH 4-PART DOSSIER */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div id="explorer-heading" ref={explorerHeadingRef} className="badge-row">
              <div className="box-kicker tone-navy" style={{ margin: 0 }}>
                {isVi
                  ? `2 · Bảng tra cứu toàn bộ ${issueData.rootTotal} mã gốc + ${issueData.childTotal} mã con (đang hiện ${filteredItems.length}/${issueData.rowTotal} dòng · bấm từng dòng mở hồ sơ 4 phần)`
                  : `2 · Full ${issueData.rootTotal} Root + ${issueData.childTotal} Child Code Explorer (showing ${filteredItems.length}/${issueData.rowTotal} · click any row for 4-part dossier)`}
              </div>
              <button type="button" className="btn btn-outline btn-sm no-print" onClick={exportFilteredCsv}>
                {isVi ? 'Xuất CSV đầy đủ cột' : 'Export Full Filtered CSV'}
              </button>
            </div>

            {!isVi && (
              <div className="en-provenance-note">
                <strong>Documentary Fidelity Notice:</strong> Individual issue descriptions and statutory citations below preserve original Vietnamese wording from the 133-row audit ledger to ensure zero translation drift in legal proceedings.
              </div>
            )}

            <div className="filter-bar no-print">
              <input
                type="text"
                className="input-ctrl"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isVi ? 'Tìm mã (BT04, NH04, CQ01...), chứng từ, luật hoặc từ khóa...' : 'Search code (BT04, NH04, CQ01...), records, law, or keyword...'}
              />
              <select className="input-ctrl" value={rightFilter} onChange={(e) => setRightFilter(e.target.value)}>
                <option value="ALL">{isVi ? 'Tất cả 05 Quyền lợi' : 'All 5 Rights'}</option>
                {issueData.groups.map((g) => (
                  <option key={g.id} value={g.id}>{isVi ? g.shortVi : g.shortEn}</option>
                ))}
              </select>
              <select
                className="input-ctrl"
                value={petFilter}
                onChange={(e) => {
                  setPetFilter(e.target.value);
                  setRoleFilter('ALL');
                }}
              >
                <option value="ALL">{isVi ? 'Tất cả Kênh đơn' : 'All Channels'}</option>
                {accountability.petitions.map((p) => (
                  <option key={p.id} value={p.id}>{isVi ? p.viName.split('·')[0].trim() : p.enName.split('·')[0].trim()}</option>
                ))}
                <option value="INTERNAL">{isVi ? 'Nội bộ HNNCC (20)' : 'Internal AGM (20)'}</option>
              </select>
              <select className="input-ctrl" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
                <option value="ALL">{isVi ? 'Tất cả Mức (1–3)' : 'All Levels (1–3)'}</option>
                <option value="1">{isVi ? 'Mức 1 · Chính' : 'Level 1 · Primary'}</option>
                <option value="2">{isVi ? 'Mức 2 · Phụ lục' : 'Level 2 · Annex'}</option>
                <option value="3">{isVi ? 'Mức 3 · Nội bộ' : 'Level 3 · Internal'}</option>
              </select>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setQuery('');
                  setRightFilter('ALL');
                  setPetFilter('ALL');
                  setRoleFilter('ALL');
                  setLevelFilter('ALL');
                }}
              >
                {isVi ? 'Xóa lọc' : 'Reset'}
              </button>
            </div>

            {petFilter !== 'ALL' && petFilter !== 'INTERNAL' && (
              <div className="role-pills no-print" role="group" aria-label={isVi ? 'Lọc theo vai trò trong đơn' : 'Filter by petition role'}>
                <span className="disclaimer-note" style={{ fontWeight: 700 }}>
                  {isVi ? `Vai trò trong ${petitionLabelMap[petFilter] || petFilter}:` : `Role in ${petitionLabelMap[petFilter] || petFilter}:`}
                </span>
                {[
                  { id: 'ALL', vi: 'Tất cả vai trò', en: 'All roles' },
                  { id: '1', vi: 'Vai trò 1 · Chính', en: 'Role 1 · Primary' },
                  { id: '2', vi: 'Vai trò 2 · Phụ lục', en: 'Role 2 · Annex' },
                  { id: '3', vi: 'Vai trò 3 · Phối hợp', en: 'Role 3 · Coord.' }
                ].map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`role-pill ${roleFilter === r.id ? 'active' : ''}`}
                    onClick={() => setRoleFilter(r.id)}
                  >
                    {isVi ? r.vi : r.en}
                  </button>
                ))}
              </div>
            )}

            <div className="table-wrap" style={{ maxHeight: '480px', overflowY: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{isVi ? 'Mã' : 'Code'}</th>
                    <th>{isVi ? 'Vấn đề & Chương gốc' : 'Issue & Chapter'}</th>
                    <th>{isVi ? 'Mức / PL' : 'Level / PL'}</th>
                    <th>{isVi ? 'Giá trị liên quan' : 'Amount / Scope'}</th>
                    <th>{isVi ? 'Cần làm rõ & Hồ sơ' : 'Clarification & Dossier'}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((it) => {
                    const isRowExpanded = expandedCode === it.code;
                    return (
                      <React.Fragment key={it.code}>
                        <tr
                          ref={(el) => { rowRefs.current[it.code] = el; }}
                          className={`issue-row ${isRowExpanded ? 'expanded' : ''}`}
                          onClick={() => setExpandedCode(isRowExpanded ? null : it.code)}
                        >
                          <td>
                            <code>{it.code}</code>
                            <div style={{ fontSize: '0.72rem', color: 'var(--muted)', marginTop: '3px' }}>{it.rightId}</div>
                          </td>
                          <td>
                            <strong style={{ color: 'var(--ink)' }}>{it.title}</strong>
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>{it.chapter}</div>
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span className={`badge ${it.level === 1 ? 'badge-navy' : it.level === 2 ? 'badge-bronze' : 'badge-teal'}`}>
                              M{it.level}
                            </span>
                            <div style={{ fontSize: '0.72rem', marginTop: '4px' }}><code>{it.pl}</code></div>
                          </td>
                          <td style={{ color: 'var(--ink)' }}>
                            <RichInline text={it.amount} onCodeRef={handleJumpToCodeRef} />
                          </td>
                          <td>
                            <div><RichInline text={it.action} onCodeRef={handleJumpToCodeRef} /></div>
                            <div style={{ marginTop: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>{it.fund}</span>
                              <button
                                type="button"
                                className="row-expand-btn"
                                aria-expanded={isRowExpanded}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedCode(isRowExpanded ? null : it.code);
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
                                    <strong>{isVi ? 'Phân tuyến:' : 'Routing:'}</strong>
                                    {it.activePetitions && it.activePetitions.length > 0 ? (
                                      it.activePetitions.map((ap) => (
                                        <span key={ap.id} className={`badge ${ap.role === 1 ? 'badge-navy' : ap.role === 2 ? 'badge-teal' : 'badge-bronze'}`}>
                                          {(petitionLabelMap[ap.id] || ap.id)} · {roleBadgeLabel(ap.role)}
                                        </span>
                                      ))
                                    ) : (
                                      <span className="badge badge-teal">{isVi ? 'Nội bộ HNNCC (Mức 3)' : 'Internal AGM (Level 3)'}</span>
                                    )}
                                  </div>
                                </div>

                                <div className="dossier-grid">
                                  <div className="dossier-box dossier-teal">
                                    <div className="box-kicker tone-teal">
                                      {isVi ? '1 · Đã ghi nhận trên chứng từ' : '1 · Documented in Records'}
                                    </div>
                                    <div><RichInline text={it.verified} onCodeRef={handleJumpToCodeRef} /></div>
                                  </div>

                                  <div className="dossier-box dossier-bronze">
                                    <div className="box-kicker tone-amber">
                                      {isVi ? '2 · Ranh giới chứng cứ & Cần làm rõ' : '2 · Evidentiary Limits & Clarifications'}
                                    </div>
                                    <div><RichInline text={it.verification} onCodeRef={handleJumpToCodeRef} /></div>
                                  </div>

                                  <div className="dossier-box dossier-navy">
                                    <div className="box-kicker tone-navy">
                                      {isVi ? '3 · Kiến nghị xử lý' : '3 · Recommended Action'}
                                    </div>
                                    <div><RichInline text={it.action} onCodeRef={handleJumpToCodeRef} /></div>
                                  </div>

                                  <div className="dossier-box dossier-slate">
                                    <div className="box-kicker" style={{ color: 'var(--muted)' }}>
                                      {isVi ? '4 · Căn cứ pháp lý đối chiếu' : '4 · Statutory Reference'}
                                    </div>
                                    <div><RichInline text={it.legalBasis} onCodeRef={handleJumpToCodeRef} /></div>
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
          </div>

          {/* 3. OFFICIAL DOCUMENT MANIFEST + DRAG-AND-DROP SHA-256 VERIFIER */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="box-kicker tone-navy" style={{ margin: 0 }}>
              {isVi
                ? '3 · Danh mục PDF chuẩn & Công cụ kiểm chứng toàn vẹn tệp bằng SHA-256 (chạy 100% trên trình duyệt)'
                : '3 · Summary PDF Manifest & Browser-Local SHA-256 File Integrity Verifier (Zero Server Upload)'}
            </div>
            <p className="disclaimer-note">{isVi ? documentsData.noteVi : documentsData.noteEn}</p>

            <div className="doc-manifest">
              {(documentsData.documents || []).map((doc) => {
                const isPublished = doc.status !== 'pending_release' && Boolean(doc.sha256);
                return (
                  <div key={doc.id} className="doc-row">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <code>{doc.id}</code>
                        <strong style={{ color: 'var(--ink)' }}>{isVi ? doc.titleVi : doc.titleEn}</strong>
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
                  ? 'Kéo & thả tệp PDF vào khung này hoặc chọn tệp từ máy để kiểm tra mã SHA-256 cục bộ'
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
                <div style={{ marginTop: '12px', textAlign: 'left', fontSize: '0.78rem' }}>
                  <div><strong>{hashResult.name}</strong> ({(hashResult.size / 1024).toFixed(1)} KB)</div>
                  <div style={{ wordBreak: 'break-all', marginTop: '4px' }}>SHA-256: <code>{hashResult.digest}</code></div>
                  <div style={{ marginTop: '4px' }} className={hashResult.matched ? 'tone-teal' : 'tone-amber'}>
                    {hashResult.matched
                      ? (isVi ? `Khớp 100% bản phát hành chuẩn: ${hashResult.matched.titleVi}` : `Exact match with official release: ${hashResult.matched.titleEn}`)
                      : (isVi ? 'Chưa có mã SHA-256 khớp trong danh mục công khai (các tệp PDF tóm tắt đang chờ chốt phát hành).' : 'No matching published hash yet (summary PDFs pending final release).')}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </details>
    </section>
  );
}
