import React from 'react';

export default function FooterBar({
  lang,
  siteName,
  siteNameEn,
  scopeLabel,
  asOf,
  rowTotal,
  activeTab,
  doneCount,
  totalActions,
  onNavigateTab,
  onTriggerPrint
}) {
  const isVi = lang === 'vi';

  return (
    <>
      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-copy">
            <strong className="footer-disclaimer-label">{isVi ? 'Miễn trừ trách nhiệm:' : 'Disclaimer:'}</strong>{' '}
            {isVi
              ? `Cổng Thông tin Cư dân ${siteName} (dữ liệu chốt chứng từ ${asOf}, trang tĩnh không thu thập dữ liệu cá nhân) tổng hợp khách quan từ chứng từ ${scopeLabel} đã loại bỏ thông tin cá nhân nhạy cảm và không thay thế kết luận chính thức của cơ quan nhà nước.`
              : `${siteNameEn} Resident Information Portal (records as of ${asOf}, static site collecting no personal data) compiles anonymized ${scopeLabel} records objectively and does not replace official government conclusions.`}
          </div>
          <div className="btn-row">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigateTab('reports')}>
              {isVi ? 'Báo cáo phản ánh' : 'Reports'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigateTab('roadmap')}>
              {isVi ? 'Diễn biến kiến nghị' : 'Timeline'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigateTab('verify')}>
              {isVi ? `Tra cứu ${rowTotal} mã` : `Verify ${rowTotal}`}
            </button>
            <button type="button" className="btn btn-outline btn-sm no-print" onClick={() => onTriggerPrint('summary')}>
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
          onClick={() => onNavigateTab('overview')}
        >
          {isVi ? 'Tổng quan' : 'Overview'}
        </button>
        <button
          type="button"
          className={`mobile-bottom-btn ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => onNavigateTab('reports')}
        >
          {isVi ? 'Báo cáo' : 'Reports'}
        </button>
        <button
          type="button"
          className={`mobile-bottom-btn ${activeTab === 'verify' ? 'active' : ''}`}
          onClick={() => onNavigateTab('verify')}
        >
          {isVi ? `${rowTotal} mã` : `${rowTotal} Codes`}
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm mobile-bottom-cta"
          onClick={() => onNavigateTab('actions')}
        >
          {isVi ? `Làm ngay (${doneCount}/${totalActions})` : `Actions (${doneCount}/${totalActions})`}
        </button>
      </nav>
    </>
  );
}
