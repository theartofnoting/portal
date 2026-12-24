import React from 'react';
import { selectFeatured } from '../utils/quickRead.js';
import IssueCard from './resident/IssueCard.jsx';
import IssueSearch from './resident/IssueSearch.jsx';
import OverviewBrief from './resident/OverviewBrief.jsx';

const HOME_ISSUES = 6;

export default function OverviewTab({
  lang,
  overview,
  issueGroups,
  timeline,
  communityFund,
  heroCfg,
  formatOverviewText,
  priorityAction,
  showQuickRead,
  calcEstimate,
  onAreaChange,
  onFeeRateChange,
  tlCompletedOrCurrent,
  tlTotalStages,
  stakeholderTiers,
  activeTier,
  activeTierObj,
  onSelectTier,
  onOpenIssue,
  onOpenDeep,
  onOpenTopic,
  onNavigateTab
}) {
  const isVi = lang === 'vi';
  const commonFundLabel = isVi ? calcEstimate.commonFundLabelVi : calcEstimate.commonFundLabelEn;
  const million = isVi ? 'triệu đ' : 'M VND';
  const featured = showQuickRead ? selectFeatured(issueGroups.items, lang, HOME_ISSUES) : [];

  return (
    <div className="container rx-page rx-home">
      <OverviewBrief
        lang={lang}
        overview={overview}
        timeline={timeline}
        formatOverviewText={formatOverviewText}
        onNavigateTab={onNavigateTab}
      />

      {featured.length > 0 && (
        <section className="rx-issues" aria-labelledby="rx-issues">
          <div className="rx-head">
            <h2 id="rx-issues">{isVi ? 'Những việc cư dân cần được làm rõ' : 'What residents need clarified'}</h2>
            <p>{isVi ? 'Đọc tóm tắt trước, mở chứng cứ khi cần.' : 'Read the summary first, then open the evidence.'}</p>
          </div>
          <div className="rx-featured" data-testid="featured-issues">
            {featured.map((quick) => (
              <IssueCard key={quick.code} lang={lang} quick={quick} heading="h3" onOpen={onOpenIssue} />
            ))}
          </div>
          <button type="button" className="rx-link" onClick={() => onNavigateTab('reports')}>
            {isVi ? 'Xem toàn bộ danh sách' : 'See the full list'}
          </button>
        </section>
      )}

      <section aria-labelledby="rx-topics">
        <h2 id="rx-topics">{isVi ? 'Đọc theo chủ đề' : 'Read by topic'}</h2>
        <ul className="rx-topics" data-testid="topic-list">
          {issueGroups.groups.map((g) => (
            <li key={g.id}>
              <button type="button" className="soft-chip" data-topic-id={g.id} onClick={() => onOpenTopic(g.id)}>
                {String(isVi ? g.shortVi : g.shortEn).replace(/^\d+\.\s*/, '')}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <IssueSearch
        lang={lang}
        items={issueGroups.items}
        showQuickRead={showQuickRead}
        onOpenIssue={onOpenIssue}
        onOpenDeep={onOpenDeep}
      />

      <div className="rx-pair">
        {priorityAction && (
          <section className="rx-panel" aria-labelledby="rx-act">
            <h2 id="rx-act">{isVi ? 'Bạn có thể làm gì' : 'What you can do'}</h2>
            <p>{(isVi ? overview.brief?.actionVi : overview.brief?.actionEn) || (isVi ? priorityAction.titleVi : priorityAction.titleEn)}</p>
            <p className="rx-note">{isVi ? priorityAction.timeVi : priorityAction.timeEn}</p>
            <button type="button" className="btn btn-primary" onClick={() => onNavigateTab('actions')}>
              {isVi ? 'Xem cách thực hiện' : 'See how'}
            </button>
          </section>
        )}

        <section className="rx-panel calc-panel" aria-labelledby="rx-calc">
          <h2 id="rx-calc">{isVi ? 'Căn hộ của bạn' : 'Your apartment'}</h2>
          <div className="rx-chips" role="group" aria-label={isVi ? 'Diện tích phổ biến' : 'Preset floor areas'}>
            {calcEstimate.presets.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`soft-chip ${Number(calcEstimate.effectiveArea) === preset ? 'active' : ''}`}
                aria-pressed={Number(calcEstimate.effectiveArea) === preset}
                onClick={() => onAreaChange(preset)}
              >
                {preset} m²
              </button>
            ))}
          </div>
          <dl className="rx-estimate calc-results">
            <div>
              <dt>{isVi ? 'Phí quản lý đóng 01 năm' : 'Annual service fee'}</dt>
              <dd>~{calcEstimate.yearlyFeeM.toFixed(1)} {million}</dd>
            </div>
            <div>
              <dt>{isVi ? 'Phí quản lý trong 3 năm' : 'Service fee over 3 years'}</dt>
              <dd>~{calcEstimate.threeYearFeeM.toFixed(1)} {million}</dd>
            </div>
            <div>
              <dt>{isVi ? `Tỷ trọng quỹ chung (${commonFundLabel})` : `Share of common funds (${commonFundLabel})`}</dt>
              <dd>~{calcEstimate.shareOfFundM.toFixed(1)} {million}</dd>
            </div>
          </dl>
          <details className="rx-more" data-testid="calc-more">
            <summary>{isVi ? 'Đổi diện tích hoặc đơn giá' : 'Change area or fee rate'}</summary>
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
          </details>
        </section>
      </div>

      <details className="rx-more rx-ledger" data-testid="home-ledger">
        <summary>{isVi ? 'Số liệu tổng hợp và nguyên tắc đọc' : 'Aggregate figures and reading principles'}</summary>
        <div className="rx-ledger-body">
          <h2>
            {isVi ? heroCfg.titleLine1Vi : heroCfg.titleLine1En} {isVi ? heroCfg.titleLine2Vi : heroCfg.titleLine2En}
          </h2>
          <p>{formatOverviewText(isVi ? heroCfg.leadVi : heroCfg.leadEn)}</p>
          <p className="rx-note">{formatOverviewText(isVi ? heroCfg.metaVi : heroCfg.metaEn)}</p>

          <h2>{isVi ? 'Bốn nhóm thông tin tài chính độc lập' : 'Four Independent Financial Information Groups'}</h2>
          <p>
            {isVi
                  ? 'Các nhóm số liệu dưới đây có bản chất pháp lý khác nhau nên không cộng gộp thành một con số.'
                  : 'These four financial groups represent distinct legal categories and are never summed together.'}
          </p>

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

          <button type="button" className="rx-link" onClick={() => onNavigateTab('roadmap')}>
            {isVi
              ? `Xem Diễn biến kiến nghị (${tlCompletedOrCurrent}/${tlTotalStages})`
              : `View Petition Timeline (${tlCompletedOrCurrent}/${tlTotalStages})`}
          </button>
        </div>
      </details>
    </div>
  );
}
