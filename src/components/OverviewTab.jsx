import React from 'react';
import packet from 'virtual:overview-packet';
import { HOME_PRIORITY } from '../homeOrder.js';
import { selectFeatured } from '../utils/quickRead.js';
import IssueCard from './resident/IssueCard.jsx';
import IssueSearch from './resident/IssueSearch.jsx';
import PrivateOverview, { speak } from './resident/PrivateOverview.jsx';
import PublicOverview from './resident/PublicOverview.jsx';

export default function OverviewTab({
  lang,
  overview,
  issueGroups,
  communityFund,
  heroCfg,
  formatOverviewText,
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
  const say = packet && speak(packet, lang);
  const million = isVi ? 'triệu đ' : 'M VND';
  const featured = showQuickRead ? selectFeatured(issueGroups.items, lang, packet ? 6 : 3, HOME_PRIORITY) : [];

  return (
    <div className="container rx-page rx-home">
      {packet ? (
        <>
          <PrivateOverview
            packet={packet}
            say={say}
            formatOverviewText={formatOverviewText}
            onOpenDeep={onOpenDeep}
            onNavigateTab={onNavigateTab}
          />
          {featured.length > 0 && (
            <section className="rx-issues" aria-labelledby="rx-issues">
              <div className="rx-head">
                <h2 id="rx-issues">{say('issues.heading')}</h2>
                <p>{isVi ? 'Đọc tóm tắt trước, mở chứng cứ khi cần.' : 'Read the summary first, then open the evidence.'}</p>
              </div>
              <div className="rx-featured" data-testid="featured-issues">
                {featured.map((quick) => (
                  <IssueCard key={quick.code} lang={lang} quick={quick} heading="h3" onOpen={onOpenIssue} />
                ))}
              </div>
              <button type="button" className="rx-link" onClick={() => onNavigateTab('reports')}>{say('issues.all')}</button>
            </section>
          )}
          <section aria-labelledby="rx-topics">
            <h2 id="rx-topics">{say('topics.heading')}</h2>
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
        </>
      ) : (
        <PublicOverview
          lang={lang}
          quicks={featured}
          asOf={overview.asOf}
          onOpenIssue={onOpenIssue}
          onNavigateTab={onNavigateTab}
        />
      )}

      <IssueSearch
        lang={lang}
        items={issueGroups.items}
        showQuickRead={showQuickRead}
        onOpenIssue={onOpenIssue}
        onOpenDeep={onOpenDeep}
      />

      <div className="rx-pair">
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
              <dt>{isVi ? 'Phí quản lý một năm, tính theo diện tích và đơn giá bạn chọn. Đây không phải số đã thu.' : 'Service fee for one year, from the area and rate you choose. This is not an amount collected.'}</dt>
              <dd>~{calcEstimate.yearlyFeeM.toLocaleString(isVi ? 'vi-VN' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} {million}</dd>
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

      {!packet && (
        <section aria-labelledby="rx-topics">
          <h2 id="rx-topics">{isVi ? 'Xem theo chủ đề' : 'Browse by topic'}</h2>
          <ul className="rx-topics" data-testid="topic-list">
            {issueGroups.groups.map((g) => (
              <li key={g.id}>
                <button type="button" className="soft-chip" data-topic-id={g.id} onClick={() => onOpenTopic(g.id)}>
                  {String(isVi ? g.shortVi : g.shortEn).replace(/^\d+\.\s*/, '')}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="rx-link" onClick={() => onNavigateTab('verify')}>
            {isVi ? 'Mở chế độ kiểm chứng chuyên sâu' : 'Open full verification'}
          </button>
        </section>
      )}

      {!packet && <p className="rx-note">{isVi ? overview.notice.vi : overview.notice.en}</p>}

      {/* Aggregate copy has no editorial approval, so only a private preview shows it (D-029). */}
      {packet && <details className="rx-more rx-ledger" data-testid="home-ledger">
        <summary>{isVi ? 'Số liệu tổng hợp và nguyên tắc đọc' : 'Aggregate figures and reading principles'}</summary>
        <div className="rx-ledger-body">
          <h2>
            {say('ledger.title')} {isVi ? heroCfg.titleLine2Vi : heroCfg.titleLine2En}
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
                  <h3 className="index-row-title">{tier.id === 'L1' ? say('ledger.deposits.title') : isVi ? tier.titleVi : tier.titleEn}</h3>
                  <p className="index-row-desc">{tier.id === 'L1' ? say('ledger.deposits.text') : isVi ? tier.descVi : tier.descEn}</p>
                </div>
                <div className={`exposure-val tone-${tier.tone}`}>
                  {isVi ? tier.valueVi : tier.valueEn}
                </div>
              </div>
            ))}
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
                  <p className="stakeholder-desc">{activeTierObj.id === 'resident' ? say('ledger.resident.text') : isVi ? activeTierObj.bodyVi : activeTierObj.bodyEn}</p>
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
      </details>}
    </div>
  );
}
