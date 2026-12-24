import React from 'react';

export default function OverviewTab({
  lang,
  overview,
  issueGroups,
  communityFund,
  allReportDecks,
  heroCfg,
  formatOverviewText,
  heroQuery,
  onHeroQueryChange,
  onHeroSearchSubmit,
  sampleHeroCodes,
  totalActions,
  totalRights,
  slidesPerDeck,
  calcEstimate,
  onAreaChange,
  onFeeRateChange,
  tlCompletedOrCurrent,
  tlTotalStages,
  stakeholderTiers,
  activeTier,
  activeTierObj,
  onSelectTier,
  onOpenLightbox,
  onNavigateTab
}) {
  const isVi = lang === 'vi';
  const pad2 = (n) => String(n).padStart(2, '0');
  const commonFundLabel = isVi ? calcEstimate.commonFundLabelVi : calcEstimate.commonFundLabelEn;

  return (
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
              <form className="hero-search-pill" onSubmit={onHeroSearchSubmit}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--muted)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="hero-search-icon"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  type="search"
                  value={heroQuery}
                  onChange={(e) => onHeroQueryChange(e.target.value)}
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

              <button type="button" className="btn btn-secondary" onClick={() => onNavigateTab('actions')}>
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
                {calcEstimate.presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`soft-chip ${Number(calcEstimate.effectiveArea) === preset ? 'active' : ''}`}
                    onClick={() => onAreaChange(preset)}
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
                    value={calcEstimate.effectiveArea}
                    onChange={(e) => onAreaChange(e.target.value)}
                  />
                </label>
                <label className="calc-field">
                  <span>{isVi ? 'Đơn giá phí quản lý vận hành (đ/m²/tháng)' : 'Service fee rate (VND/m²/mo)'}</span>
                  <select
                    className="input-ctrl"
                    value={calcEstimate.effectiveFeeRate}
                    onChange={(e) => onFeeRateChange(Number(e.target.value))}
                  >
                    {calcEstimate.feeRates.map((rate) => (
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
                <div className="unit-stat-val tone-accent">~{calcEstimate.shareOfFundM.toFixed(1)} {isVi ? 'triệu đ' : 'M VND'}</div>
              </div>
              <div>
                <div className="unit-stat-label">{isVi ? 'Phí quản lý đóng 01 năm' : 'Annual service fee'}</div>
                <div className="unit-stat-val">~{calcEstimate.yearlyFeeM.toFixed(1)} {isVi ? 'triệu đ/năm' : 'M/yr'}</div>
              </div>
              <div>
                <div className="unit-stat-label">{isVi ? 'Góp quỹ qua 01 nhiệm kỳ (3 năm)' : 'Over 3-year Board term'}</div>
                <div className="unit-stat-val tone-amber">~{calcEstimate.threeYearFeeM.toFixed(1)} {isVi ? 'triệu đ' : 'M VND'}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5-COLUMN CORE RIGHTS DIRECTORY */}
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
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigateTab('reports')}>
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
                  onClick={() => onOpenLightbox(r.id, 0)}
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

      {/* HAIRLINE ARCHITECTURAL 4-LAYER LEDGER + STAKEHOLDERS */}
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
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigateTab('roadmap')}>
              {isVi
                ? `Xem Diễn biến kiến nghị (${tlCompletedOrCurrent}/${tlTotalStages}) →`
                : `View Petition Timeline (${tlCompletedOrCurrent}/${tlTotalStages}) →`}
            </button>
          </div>

          <div className="index-list">
            {overview.exposureTiers.map((tier, idx) => (
              <div key={tier.id} className="index-row">
                <span className="index-row-code">{isVi ? `Nhóm 0${idx + 1}` : `Group 0${idx + 1}`}</span>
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

          <div className="disclaimer-note avg-unit-note">
            {isVi ? overview.avgPerUnit.viLine : overview.avgPerUnit.enLine}
          </div>

          <div className="stakeholder-wrap">
            <div className="stakeholder-strip panel" aria-label={isVi ? 'Góc nhìn cho 3 đối tượng' : '3-Stakeholder View'}>
              <div className="stakeholder-tabs" role="tablist">
                {stakeholderTiers.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTier === tier.id}
                    className={`stakeholder-tab ${activeTier === tier.id ? 'active' : ''}`}
                    onClick={() => onSelectTier(tier.id)}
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
                  onClick={() => onNavigateTab(activeTierObj.tab)}
                >
                  {isVi ? activeTierObj.ctaVi : activeTierObj.ctaEn}
                </button>
              </div>
            </div>
          </div>

          {communityFund?.enabled && (
            <div className="panel community-fund-card">
              <div className="kicker">{isVi ? 'Minh bạch Quỹ Cộng đồng (Tùy chọn)' : 'Community Transparency Fund'}</div>
              <h3 className="index-row-title community-fund-title">{isVi ? communityFund.titleVi : communityFund.titleEn}</h3>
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
  );
}
