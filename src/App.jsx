import React, { useEffect, useState } from 'react';
import ActionModal from './components/ActionModal.jsx';
import VerificationHub from './components/VerificationHub.jsx';
import { downloadZaloCardPng } from './utils/zaloCardCanvas.js';

const STORAGE_KEY = 'thevista_portal_actions_v1';
const THEME_KEY = 'thevista_portal_theme_v1';

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [lang, setLang] = useState('vi');
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem(THEME_KEY) || 'light'; } catch { return 'light'; }
  });
  const [activeRight, setActiveRight] = useState('R1');
  const [modalType, setModalType] = useState(null);
  const [toast, setToast] = useState('');
  const [checked, setChecked] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    Promise.all([
      fetch('./data/overview-metrics.json').then((r) => r.json()),
      fetch('./data/timeline.json').then((r) => r.json()),
      fetch('./data/issue-groups.json').then((r) => r.json()),
      fetch('./data/accountability.json').then((r) => r.json()),
      fetch('./data/resident-actions.json').then((r) => r.json()),
      fetch('./data/documents.json').then((r) => r.json()),
      fetch('./config/site-config.json').then((r) => r.json())
    ])
      .then(([overview, timeline, issues, accountability, actions, documents, config]) => {
        setData({ overview, timeline, issues, accountability, actions, documents, config });
      })
      .catch((err) => setError(err.message || 'Failed to load portal data.'));
  }, []);

  function notify(msg) {
    setToast(msg);
    window.clearTimeout(window._vistaToast);
    window._vistaToast = window.setTimeout(() => setToast(''), 2600);
  }

  function handleCopy(text) {
    const doneMsg = lang === 'vi' ? 'Đã sao chép vào bộ nhớ tạm!' : 'Copied to clipboard!';
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => notify(doneMsg)).catch(() => notify(doneMsg));
    } else {
      notify(doneMsg);
    }
  }

  function toggleAction(id) {
    const next = { ...checked, [id]: !checked[id] };
    setChecked(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  }

  if (error) {
    return (
      <div className="container" style={{ padding: '48px 20px' }}>
        <div className="panel" style={{ padding: '24px' }}>
          <strong>Không tải được dữ liệu cổng thông tin / Failed to load portal data:</strong> {error}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container" style={{ padding: '48px 20px', color: 'var(--muted)' }}>
        Đang tải dữ liệu đối chiếu The Vista An Phú…
      </div>
    );
  }

  const isVi = lang === 'vi';
  const { overview, timeline, issues, accountability, actions, documents } = data;
  const currentRight = issues.groups.find((g) => g.id === activeRight) || issues.groups[0];
  const currentRightItems = issues.items.filter((it) => it.rightId === currentRight.id);
  const completedCount = actions.actions.filter((a) => checked[a.id]).length;

  return (
    <>
      {/* STICKY EDITORIAL HEADER */}
      <header className="site-header no-print">
        <div className="container header-inner">
          <a href="#top" className="brand">
            <span className="brand-mark">V</span>
            <span>
              THE VISTA AN PHÚ{' '}
              <span className="brand-sub">
                {isVi ? '· Giám sát của 750 hộ' : '· 750-Household Oversight'}
              </span>
            </span>
          </a>

          <nav className="header-nav" aria-label="Main navigation">
            <a className="nav-link" href="#sec-rights">{isVi ? '05 Quyền lợi' : '5 Core Rights'}</a>
            <a className="nav-link" href="#sec-actions">{isVi ? '05 Việc cần làm' : '5 Actions'}</a>
            <a className="nav-link" href="#sec-faq">{isVi ? 'Giải đáp (FAQ)' : 'FAQ'}</a>
            <a className="nav-link" href="#sec-verify">{isVi ? 'Kiểm chứng 130 mã' : '130-Code Audit'}</a>
          </nav>

          <div className="header-controls">
            <div className="seg-group" role="group" aria-label="Language">
              <button type="button" className={`seg-btn ${isVi ? 'active' : ''}`} onClick={() => setLang('vi')}>VI</button>
              <button type="button" className={`seg-btn ${!isVi ? 'active' : ''}`} onClick={() => setLang('en')}>EN</button>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              title={isVi ? 'Chuyển giao diện Sáng / Tối' : 'Toggle Light / Dark'}
            >
              {theme === 'light' ? '☾' : '☀'}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => window.print()}
              title={isVi ? 'In bản tóm tắt A4' : 'Print A4 Summary'}
            >
              {isVi ? 'In A4' : 'Print'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="container main-stack">
        {/* =============================================================== */}
        {/* BLOCK 1: 60-SECOND EXECUTIVE BRIEF                              */}
        {/* =============================================================== */}
        <section className="section-block">
          <div>
            <div className="hero-kicker">
              {isVi
                ? `Báo cáo Giám sát của Cư dân · Giai đoạn 2023–2026 · Cập nhật ${overview.asOf}`
                : `Resident Oversight Report · 2023–2026 · Updated ${overview.asOf}`}
            </div>
            <h1 className="hero-title">
              {isVi ? (
                <>
                  Ban quản trị đã hết nhiệm kỳ từ 22/11/2026 —{' '}
                  <span className="accent">57,58 tỷ đồng quỹ chung</span> và{' '}
                  <span className="accent">24,84 tỷ/năm tiền phí cư dân</span> cần được kiểm toán độc lập do cư dân trực tiếp lựa chọn.
                </>
              ) : (
                <>
                  The Management Board term ended on 22/11/2026 —{' '}
                  <span className="accent">57.58B VND in common funds</span> and{' '}
                  <span className="accent">24.84B/yr in resident fees</span> require an independent audit directly chosen by residents.
                </>
              )}
            </h1>
            <p className="hero-lead">
              {isVi
                ? 'Khi nhiệm kỳ đã kết thúc, Tháp 4 khuyết người đại diện và tính đến 15/12/2026 bộ hồ sơ cư dân tiếp cận được vẫn thiếu nhiều chứng từ gốc năm 2025–2026, các gói chào giá lớn (702 triệu – 4,6 tỷ) cùng 09 hạng mục xuất hiện ở cả hai dự toán vẫn có nguy cơ tiếp tục giải ngân nếu 750 hộ không đồng thuận hành động kịp thời.'
                : 'With the board term expired, Tower 4 unrepresented, and key 2025–2026 originals still missing from received files as of 15/12/2026, large quotes (702M–4.6B VND) and 9 dual-budget items remain exposed unless the 750 households act together promptly.'}
            </p>
          </div>

          <div className="btn-row no-print">
            <a className="btn btn-primary" href="#sec-actions">
              {isVi ? 'Xem 05 việc gia đình bạn làm được ngay ↓' : 'See 5 Concrete Steps You Can Take Today ↓'}
            </a>
            <a className="btn btn-outline" href="#sec-rights">
              {isVi ? 'Kiểm tra 05 nhóm quyền lợi bị ảnh hưởng ↓' : 'Inspect the 5 Affected Household Rights ↓'}
            </a>
          </div>

          {/* 4-LAYER FINANCIAL EXPOSURE + 1-LINE HOUSEHOLD EQUIVALENT */}
          <div className="panel exposure-panel">
            <div className="box-kicker tone-navy" style={{ margin: 0 }}>
              {isVi
                ? 'Quy mô tiền của 750 hộ đang liên quan (tách 04 lớp độc lập — tuyệt đối không cộng thành tổng thiệt hại)'
                : 'Financial Exposure of 750 Households (4 Separate Layers — Never Summed as Losses)'}
            </div>
            <div className="exposure-grid">
              {overview.exposureTiers.map((tier) => (
                <div key={tier.id} className="exposure-item">
                  <div>
                    <div className={`exposure-label tone-${tier.tone}`}>
                      {isVi ? tier.titleVi : tier.titleEn}
                    </div>
                    <div className="exposure-desc">{isVi ? tier.descVi : tier.descEn}</div>
                  </div>
                  <div className={`exposure-val tone-${tier.tone}`}>
                    {isVi ? tier.valueVi : tier.valueEn}
                  </div>
                </div>
              ))}
            </div>

            <div className="avg-household-bar">
              <strong>{isVi ? 'Quy đổi dễ nhớ cho mỗi gia đình: ' : 'What this means per home: '}</strong>
              {isVi ? overview.avgPerUnit.viLine : overview.avgPerUnit.enLine}
            </div>

            <p className="disclaimer-note">
              {isVi ? overview.notice.vi : overview.notice.en}
            </p>
          </div>

          {/* 6-MILESTONE CONTEXT TIMELINE */}
          <div>
            <div className="box-kicker" style={{ color: 'var(--muted)', marginBottom: '10px' }}>
              {isVi ? 'Toàn cảnh 15 giây theo dòng thời gian (11/2023 → 12/2026)' : '15-Second Context Timeline (11/2023 → 12/2026)'}
            </div>
            <div className="timeline-grid">
              {timeline.milestones.map((m) => (
                <div key={m.date} className={`tl-card ${m.current ? 'current' : ''}`}>
                  <div className="tl-date">{m.date}</div>
                  <div className="tl-title">{isVi ? m.titleVi : m.titleEn}</div>
                  <div className="tl-desc">{isVi ? m.descVi : m.descEn}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =============================================================== */}
        {/* BLOCK 2: 05 CORE HOUSEHOLD RIGHTS                               */}
        {/* =============================================================== */}
        <section id="sec-rights" className="section-block section-divider">
          <div>
            <div className="kicker">{isVi ? '05 Nhóm quyền lợi cốt lõi của 750 hộ' : '5 Core Rights of 750 Households'}</div>
            <h2 className="section-title">
              {isVi
                ? 'Chọn 1 quyền lợi để xem: Vì sao đáng lo — Bằng chứng gì — Làm gì để chặn?'
                : 'Select a right to see: Why it matters — Verified records — How to act'}
            </h2>
            <p className="section-sub">
              {isVi
                ? 'Toàn bộ 130 mã gốc + 3 mã con được gom gọn vào 05 quyền lợi thiết thân thay vì liệt kê tràn lan.'
                : 'All 130 root codes + 3 child codes are synthesized into 5 direct household rights with zero clutter.'}
            </p>
          </div>

          <div className="rights-tabs" role="tablist">
            {issues.groups.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={activeRight === g.id}
                className={`right-tab ${activeRight === g.id ? 'active' : ''}`}
                onClick={() => setActiveRight(g.id)}
              >
                <div className="right-tab-title">{isVi ? g.shortVi : g.shortEn}</div>
                <div className="right-tab-metric">{isVi ? g.metricVi : g.metricEn}</div>
              </button>
            ))}
          </div>

          <div className="panel right-detail">
            <div className="badge-row">
              <div className="badges">
                <span className="badge badge-teal">● {isVi ? 'Đã ghi nhận trên chứng từ' : 'Documented in records'}</span>
                <span className="badge badge-bronze">● {isVi ? 'Đang đề nghị làm rõ' : 'Under clarification'}</span>
                <span className="badge badge-navy">
                  {isVi
                    ? `${currentRight.rootCount} mã gốc${currentRight.childCount ? ` + ${currentRight.childCount} mã con` : ''}`
                    : `${currentRight.rootCount} root${currentRight.childCount ? ` + ${currentRight.childCount} child` : ''} codes`}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-soft no-print"
                onClick={() => {
                  downloadZaloCardPng({ right: currentRight, lang });
                  notify(isVi ? 'Đã tải thẻ ảnh Zalo (4:5 PNG)!' : 'Downloaded 4:5 Zalo PNG card!');
                }}
              >
                {isVi ? 'Tải thẻ ảnh Zalo (PNG 4:5)' : 'Download Shareable PNG Card'}
              </button>
            </div>

            <div className="why-box">
              <div className="box-kicker tone-amber">
                {isVi ? 'Vì sao gia đình bạn phải quan tâm?' : 'Why should your family care?'}
              </div>
              <div style={{ fontWeight: 500 }}>
                {isVi ? currentRight.whyCareVi : currentRight.whyCareEn}
              </div>
            </div>

            <div className="compare-grid">
              <div className="compare-col">
                <div className="box-kicker" style={{ color: 'var(--muted)' }}>
                  {isVi ? currentRight.leftLabelVi : currentRight.leftLabelEn}
                </div>
                <div>{isVi ? currentRight.leftTextVi : currentRight.leftTextEn}</div>
              </div>
              <div className="compare-col">
                <div className="box-kicker tone-teal">
                  {isVi ? currentRight.rightLabelVi : currentRight.rightLabelEn}
                </div>
                <div>{isVi ? currentRight.rightTextVi : currentRight.rightTextEn}</div>
              </div>
            </div>

            <div className="action-callout">
              <div className="box-kicker tone-navy">
                {isVi ? 'Hành động cụ thể để chặn rủi ro này' : 'Concrete action to mitigate this risk'}
              </div>
              <div style={{ fontWeight: 600 }}>
                {isVi ? currentRight.actionNowVi : currentRight.actionNowEn}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '6px' }}>
                <strong>{isVi ? 'Kênh xử lý đúng thẩm quyền:' : 'Competent channels:'}</strong>{' '}
                {isVi ? currentRight.channelsVi : currentRight.channelsEn}
              </div>
            </div>

            <details className="details-card">
              <summary style={{ padding: '12px 15px', fontSize: '0.84rem' }}>
                <span>
                  {isVi
                    ? `▸ Xem danh sách ${currentRightItems.length} mã đối chiếu thuộc quyền lợi này (dành cho Kiểm toán / Luật sư / CQNN)`
                    : `▸ View all ${currentRightItems.length} verification codes in this cluster (for Auditors / Lawyers / Officials)`}
                </span>
                <span className="tone-navy">{isVi ? 'Mở ▼' : 'Expand ▼'}</span>
              </summary>
              <div className="details-body" style={{ whiteSpace: 'normal' }}>
                <div className="table-wrap" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>{isVi ? 'Mã' : 'Code'}</th>
                        <th>{isVi ? 'Vấn đề' : 'Issue'}</th>
                        <th>{isVi ? 'Mức' : 'Lvl'}</th>
                        <th>{isVi ? 'Giá trị liên quan' : 'Amount / Scope'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentRightItems.map((it) => (
                        <tr key={it.code}>
                          <td><code>{it.code}</code></td>
                          <td><strong style={{ color: 'var(--ink)' }}>{it.title}</strong></td>
                          <td>M{it.level}</td>
                          <td>{it.amount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </details>
          </div>
        </section>

        {/* =============================================================== */}
        {/* BLOCK 3: 05 ACTIONABLE ITEMS (PERSISTED IN LOCALSTORAGE)        */}
        {/* =============================================================== */}
        <section id="sec-actions" className="section-block section-divider">
          <div className="badge-row">
            <div>
              <div className="kicker">{isVi ? 'Actionable Items · Làm được ngay hôm nay' : 'Actionable Items · Ready Today'}</div>
              <h2 className="section-title">
                {isVi
                  ? '05 việc cụ thể mỗi chủ hộ có thể làm ngay (tự lưu trên máy bạn)'
                  : '5 concrete steps every owner can take now (saved locally)'}
              </h2>
            </div>
            <span className="badge badge-navy">
              {isVi ? `Đã đánh dấu: ${completedCount}/${actions.actions.length} việc` : `Completed: ${completedCount}/${actions.actions.length}`}
            </span>
          </div>

          <div className="action-list">
            {actions.actions.map((a, idx) => {
              const isDone = !!checked[a.id];
              return (
                <div key={a.id} className={`action-card ${isDone ? 'done' : ''}`}>
                  <button
                    type="button"
                    className="check-box"
                    onClick={() => toggleAction(a.id)}
                    aria-pressed={isDone}
                    aria-label={`Toggle ${a.id}`}
                  >
                    {isDone ? '✓' : idx + 1}
                  </button>
                  <div className="action-body">
                    <div className="action-meta">
                      <span className="badge badge-navy">{isVi ? a.tagVi : a.tagEn}</span>
                      <span>{isVi ? a.timeVi : a.timeEn}</span>
                    </div>
                    <h3 className="action-title">{isVi ? a.titleVi : a.titleEn}</h3>
                    <p className="action-desc">{isVi ? a.descVi : a.descEn}</p>
                    <p className="action-impact">
                      <strong className="tone-teal">{isVi ? 'Kết quả đạt được:' : 'Outcome:'}</strong>{' '}
                      {isVi ? a.impactVi : a.impactEn}
                    </p>
                    <div className="btn-row no-print" style={{ marginTop: '6px' }}>
                      <button type="button" className="btn btn-soft" onClick={() => setModalType(a.modalType)}>
                        {isVi ? a.btnVi : a.btnEn} →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* =============================================================== */}
        {/* BLOCK 4: 08 REAL RESIDENT FAQS + LEGAL SAFEGUARDS               */}
        {/* =============================================================== */}
        <section id="sec-faq" className="section-block section-divider">
          <div>
            <div className="kicker">{isVi ? 'Tháo gỡ băn khoăn trước khi đồng thuận' : 'Clear Answers Before You Sign'}</div>
            <h2 className="section-title">
              {isVi ? 'Giải đáp 08 câu hỏi thường gặp của cư dân The Vista' : '8 Frequently Asked Questions from Residents'}
            </h2>
          </div>

          <div className="action-list">
            {overview.faqs.map((f) => (
              <details key={f.id} className="details-card">
                <summary>
                  <span>{isVi ? f.qVi : f.qEn}</span>
                  <span className="tone-navy" style={{ fontSize: '0.78rem', flexShrink: 0 }}>▼</span>
                </summary>
                <div className="details-body">{isVi ? f.aVi : f.aEn}</div>
              </details>
            ))}
          </div>

          <div className="guardrail-grid">
            <div className="guardrail-box">
              <div className="box-kicker tone-teal">
                {isVi ? 'Ký đồng thuận là đồng ý điều gì?' : 'What am I agreeing to when signing?'}
              </div>
              <p style={{ margin: 0, color: 'var(--muted)' }}>
                {isVi
                  ? 'Yêu cầu UBND Phường An Khánh tổ chức HNNCC bầu BQT mới trong 30 ngày, yêu cầu bảo toàn hồ sơ/tài khoản, đưa việc chọn kiểm toán độc lập từ cư dân ra HNNCC và đề nghị cơ quan chức năng kiểm tra khách quan đúng thẩm quyền.'
                  : 'Requesting An Khanh Ward to convene a new election within 30 days, preserve accounts/records, put an AGM-selected independent audit to a vote, and request objective official inspections.'}
              </p>
            </div>
            <div className="guardrail-box">
              <div className="box-kicker tone-amber">
                {isVi ? 'Ranh giới pháp lý bảo vệ người ký' : 'Legal safeguards protecting signatories'}
              </div>
              <p style={{ margin: 0, color: 'var(--muted)' }}>
                {isVi
                  ? 'Không quy kết sớm: Ký tên không đồng nghĩa khẳng định đã có vi phạm hình sự hay dân sự. Tách bạch ủy quyền: Nếu ủy quyền nộp đơn sẽ lập Giấy ủy quyền riêng ghi rõ phạm vi và thời hạn.'
                  : 'No premature accusations: Signing does not assert proven civil or criminal liability. Separate Power of Attorney: Any filing mandate is executed in a separate document.'}
              </p>
            </div>
          </div>
        </section>

        {/* =============================================================== */}
        {/* BLOCK 5: COLLAPSED STAKEHOLDER VERIFICATION HUB                 */}
        {/* =============================================================== */}
        <VerificationHub
          lang={lang}
          accountability={accountability}
          issueData={issues}
          documentsData={documents}
        />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>{isVi ? 'The Vista An Phú · Cổng Giám sát Cư dân (2023–2026)' : 'The Vista An Phu · Resident Oversight Portal (2023–2026)'}</span>
          <span>{isVi ? 'Tổng hợp khách quan · Đã ẩn danh 100% thông tin cá nhân · Chưa có kết luận CQNN.' : 'Objective compilation · 100% PII-anonymized · No official conclusions yet.'}</span>
        </div>
      </footer>

      <ActionModal
        modalType={modalType}
        lang={lang}
        onClose={() => setModalType(null)}
        onCopy={handleCopy}
      />

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
