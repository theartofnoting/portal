import React, { useEffect, useMemo, useState } from 'react';
import { computeFileSha256 } from '../utils/sha256.js';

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
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [hashResult, setHashResult] = useState(null);
  const [expanded, setExpanded] = useState(Boolean(standalone || (initialPetFilter && initialPetFilter !== 'ALL') || initialQuery));

  useEffect(() => {
    if (initialPetFilter) setPetFilter(initialPetFilter);
  }, [initialPetFilter]);

  useEffect(() => {
    if (initialQuery !== undefined) setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (standalone || (initialPetFilter && initialPetFilter !== 'ALL') || initialQuery) {
      setExpanded(true);
    }
  }, [standalone, initialPetFilter, initialQuery]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return issueData.items.filter((it) => {
      if (rightFilter !== 'ALL' && it.rightId !== rightFilter) return false;
      if (levelFilter !== 'ALL' && String(it.level) !== levelFilter) return false;
      if (petFilter === 'INTERNAL' && it.level !== 3) return false;
      if (petFilter !== 'ALL' && petFilter !== 'INTERNAL' && (!it.roles || !it.roles[petFilter])) return false;
      if (!q) return true;
      return (
        it.code.toLowerCase().includes(q) ||
        it.title.toLowerCase().includes(q) ||
        it.chapter.toLowerCase().includes(q) ||
        it.pl.toLowerCase().includes(q) ||
        it.amount.toLowerCase().includes(q)
      );
    });
  }, [issueData.items, query, rightFilter, petFilter, levelFilter]);

  function exportFilteredCsv() {
    const headers = ['Ma', 'Nhom_quyen', 'Chuong', 'Van_de', 'PL_chinh', 'Muc_do', 'So_tien_lien_quan', 'Yeu_cau_xu_ly'];
    const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
    const lines = [headers.join(',')].concat(
      filteredItems.map((it) =>
        [it.code, it.rightId, it.chapter, it.title, it.pl, it.levelLabel, it.amount, it.action].map(esc).join(',')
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

  async function handleFileHash(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const digest = await computeFileSha256(file);
    const matched = documentsData.documents.find((d) => d.sha256 && d.sha256.toLowerCase() === digest.toLowerCase());
    setHashResult({ name: file.name, size: file.size, digest, matched });
  }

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
                ? 'Phụ lục kỹ thuật (Gấp gọn mặc định · Nạp động 100% từ JSON nguồn chuẩn)'
                : 'Technical Verification Hub (Collapsed by default · Dynamically loaded from SSOT JSON)'}
            </div>
            <div style={{ marginTop: '3px', fontSize: '0.96rem' }}>
              {isVi
                ? 'Dành cho Kiểm toán viên, Luật sư & Cơ quan chức năng: 06 Kênh đơn · Tra cứu đủ 130 mã gốc + 3 mã con · Kiểm chứng SHA-256'
                : 'For Auditors, Lawyers & Authorities: 6 Petition Channels · Full 130 Root + 3 Child Explorer · Local SHA-256 Verifier'}
            </div>
          </div>
          <span className="tone-navy" style={{ fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
            {isVi ? 'Bấm mở ▼' : 'Expand ▼'}
          </span>
        </summary>

        <div className="details-body" style={{ whiteSpace: 'normal', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* 1. DYNAMIC 06 PETITIONS ROUTING */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="box-kicker tone-navy" style={{ margin: 0 }}>
              {isVi
                ? '1 · Số liệu phân tuyến thực tế 06 Kênh đơn (từ audit_issues_master.csv · Đã tách 20 mã Nội bộ HNNCC)'
                : '1 · Verified 6-Petition Routing Counts (from audit_issues_master.csv · 20 Internal HNNCC codes excluded)'}
            </div>
            <div className="petitions-grid">
              {accountability.petitions.map((p) => (
                <div key={p.id} className="pet-card">
                  <strong style={{ color: 'var(--ink)' }}>{isVi ? p.viName : p.enName}</strong>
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
                </div>
              ))}
            </div>
            <div className="avg-household-bar" style={{ fontSize: '0.82rem' }}>
              <strong>{isVi ? '20 mã Nội bộ HNNCC / Dân sự (Mức 3 — KHÔNG gửi cơ quan nhà nước):' : '20 Internal AGM / Civil Codes (Level 3 — Excluded from Government Petitions):'}</strong>{' '}
              {isVi
                ? 'Tự động lọc khỏi cả 06 bộ đơn theo quy tắc CR-101; được giữ đầy đủ trong bảng tra cứu bên dưới để cư dân thảo luận và biểu quyết tại Hội nghị nhà chung cư.'
                : 'Automatically excluded from all 6 petitions per CR-101; kept transparently below for direct AGM discussion and voting.'}
            </div>
          </div>

          {/* 2. FULL 133-ROW INTERACTIVE EXPLORER */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="badge-row">
              <div className="box-kicker tone-navy" style={{ margin: 0 }}>
                {isVi
                  ? `2 · Bảng tra cứu toàn bộ ${issueData.rootTotal} mã gốc + ${issueData.childTotal} mã con (đang hiện ${filteredItems.length}/${issueData.rowTotal} dòng)`
                  : `2 · Full ${issueData.rootTotal} Root + ${issueData.childTotal} Child Code Explorer (showing ${filteredItems.length}/${issueData.rowTotal})`}
              </div>
              <button type="button" className="btn btn-outline btn-sm no-print" onClick={exportFilteredCsv}>
                {isVi ? 'Xuất CSV kết quả lọc' : 'Export Filtered CSV'}
              </button>
            </div>

            <div className="filter-bar no-print">
              <input
                type="text"
                className="input-ctrl"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isVi ? 'Tìm mã (BT04, NH04, TH01, CQ01...) hoặc từ khóa...' : 'Search code (BT04, NH04, TH01, CQ01...) or keyword...'}
              />
              <select className="input-ctrl" value={rightFilter} onChange={(e) => setRightFilter(e.target.value)}>
                <option value="ALL">{isVi ? 'Tất cả 05 Quyền lợi' : 'All 5 Rights'}</option>
                {issueData.groups.map((g) => (
                  <option key={g.id} value={g.id}>{isVi ? g.shortVi : g.shortEn}</option>
                ))}
              </select>
              <select className="input-ctrl" value={petFilter} onChange={(e) => setPetFilter(e.target.value)}>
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
                onClick={() => { setQuery(''); setRightFilter('ALL'); setPetFilter('ALL'); setLevelFilter('ALL'); }}
              >
                {isVi ? 'Xóa lọc' : 'Reset'}
              </button>
            </div>

            <div className="table-wrap" style={{ maxHeight: '420px', overflowY: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{isVi ? 'Mã' : 'Code'}</th>
                    <th>{isVi ? 'Vấn đề & Chương gốc' : 'Issue & Chapter'}</th>
                    <th>{isVi ? 'Mức / PL' : 'Level / PL'}</th>
                    <th>{isVi ? 'Giá trị liên quan' : 'Amount / Scope'}</th>
                    <th>{isVi ? 'Cần làm rõ & Hành động' : 'Clarification & Action'}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((it) => (
                    <tr key={it.code}>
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
                      <td style={{ color: 'var(--ink)' }}>{it.amount}</td>
                      <td>
                        <div>{it.action}</div>
                        {it.verification && (
                          <div style={{ fontSize: '0.74rem', color: 'var(--muted)', marginTop: '4px' }}>
                            <em>{it.verification}</em>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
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

          {/* 3. CLIENT-SIDE SHA-256 INTEGRITY VERIFIER */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="box-kicker tone-navy" style={{ margin: 0 }}>
              {isVi ? '3 · Công cụ kiểm chứng toàn vẹn tệp PDF bằng SHA-256 (chạy 100% trên trình duyệt, không tải lên máy chủ)' : '3 · Browser-Local SHA-256 File Integrity Verifier (Zero Server Upload)'}
            </div>
            <p className="disclaimer-note">{isVi ? documentsData.noteVi : documentsData.noteEn}</p>
            <div className="dropzone no-print">
              <label style={{ cursor: 'pointer', display: 'inline-block' }}>
                <span className="btn btn-outline btn-sm">
                  {isVi ? 'Chọn tệp PDF trên máy để tính mã SHA-256' : 'Choose a local PDF to compute SHA-256'}
                </span>
                <input type="file" accept=".pdf,.md,.json,.csv" onChange={handleFileHash} style={{ display: 'none' }} />
              </label>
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
