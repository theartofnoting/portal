import React from 'react';
import RichText from '../utils/renderRichText.jsx';

export default function TopicCardFace({
  deck,
  slideIndex = 0,
  mode = 'cover',
  lang = 'vi',
  asOf = '',
  siteName = '',
  onJumpCode,
  onOpenFullReport,
  onDownloadZalo
}) {
  if (!deck) return null;
  const isVi = lang === 'vi';
  const slide = deck.slides?.[slideIndex] || deck.slides?.[0];
  if (!slide) return null;

  const right = deck.right;
  const totalSlides = deck.slides?.length || 0;
  const countLabel = isVi
    ? `${right.rootCount} mã${right.childCount ? ` + ${right.childCount}` : ''}`
    : `${right.rootCount} codes${right.childCount ? ` + ${right.childCount}` : ''}`;

  if (mode === 'cover') {
    const summary = deck.slides[0];
    const facts = isVi ? deck.coverFactsVi : deck.coverFactsEn;
    const footerBrand = [siteName, asOf].filter(Boolean).join(' · ');
    return (
      <div className={`card-face card-face-cover accent-${deck.accent}`}>
        <div className="cf-top">
          <div className="cf-top-row">
            <div className="cf-kicker">{isVi ? summary.kickerVi : summary.kickerEn}</div>
            <span className="cf-pages-pill">
              {totalSlides} {isVi ? 'trang' : 'slides'}
            </span>
          </div>
          <div className="cf-stat">{isVi ? summary.statVi : summary.statEn}</div>
          <div className="cf-headline">{isVi ? summary.headlineVi : summary.headlineEn}</div>
        </div>

        <div className="cf-facts" aria-label={isVi ? 'Số liệu chính' : 'Key facts'}>
          {(facts || []).map((fact, idx) => (
            <div key={idx} className="cf-fact-row">
              <span className="cf-fact-label">{fact.label}</span>
              <span className={`cf-fact-val tone-fact-${fact.tone || 'gold'}`}>{fact.value}</span>
            </div>
          ))}
        </div>

        <div className="cf-foot">
          <span className="cf-brand">{footerBrand}</span>
          <span className="cf-count-chip">{countLabel} · →</span>
        </div>
      </div>
    );
  }

  // Full readable slide mode inside Lightbox
  return (
    <div className={`card-face card-face-slide accent-${deck.accent}`}>
      <div className="cf-slide-header">
        <span className="cf-kicker">{isVi ? slide.kickerVi : slide.kickerEn}</span>
        <span className="cf-slide-badge">
          {slideIndex + 1} / {deck.slides.length}
        </span>
      </div>

      {slide.type === 'summary' && (
        <div className="cf-slide-body">
          <div className="cf-stat cf-stat-lg">{isVi ? slide.statVi : slide.statEn}</div>
          <h3 className="cf-slide-title">{isVi ? slide.headlineVi : slide.headlineEn}</h3>
          <p className="cf-slide-copy">{isVi ? slide.bodyVi : slide.bodyEn}</p>
          <div className="cf-facts cf-facts-lg">
            {(isVi ? slide.factsVi : slide.factsEn).map((fact, idx) => (
              <div key={idx} className="cf-fact-row">
                <span className="cf-fact-label">{fact.label}</span>
                <span className={`cf-fact-val tone-fact-${fact.tone || 'gold'}`}>{fact.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {(slide.type === 'records' || slide.type === 'evidence') && (
        <div className="cf-slide-body">
          <h3 className="cf-slide-title cf-slide-title-lg">
            {isVi ? slide.titleVi : slide.titleEn}
          </h3>
          <div className={`cf-callout-panel cf-callout-${slide.type}`}>
            <RichText text={isVi ? slide.bodyVi : slide.bodyEn} className="cf-rich-copy" />
          </div>
        </div>
      )}

      {slide.type === 'anchors' && (
        <div className="cf-slide-body">
          <h3 className="cf-slide-title cf-slide-title-lg">
            {isVi ? slide.titleVi : slide.titleEn}
          </h3>
          <div className="cf-anchor-list">
            {(slide.anchorItems || []).map((item) => (
              <button
                key={item.code}
                type="button"
                className="cf-anchor-item"
                onClick={() => onJumpCode && onJumpCode(item.code)}
              >
                <div className="cf-anchor-head">
                  <code className="cf-anchor-code">{item.code}</code>
                  <span className="cf-anchor-pl">{item.pl}</span>
                </div>
                <div className="cf-anchor-title">{(!isVi && item.titleEn) ? item.titleEn : item.title}</div>
                <div className="cf-anchor-amt">{(!isVi && item.amountEn) ? item.amountEn : item.amount}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {slide.type === 'action' && (
        <div className="cf-slide-body">
          <h3 className="cf-slide-title cf-slide-title-lg">
            {isVi ? slide.titleVi : slide.titleEn}
          </h3>
          <div className="cf-callout-panel cf-callout-action">
            <RichText text={isVi ? slide.bodyVi : slide.bodyEn} className="cf-rich-copy" />
          </div>
          <div className="cf-channels-note">
            <strong>{isVi ? 'Kênh tiếp nhận:' : 'Channels:'}</strong>{' '}
            {isVi ? slide.channelsVi : slide.channelsEn}
          </div>
          <div className="cf-slide-actions">
            {onOpenFullReport && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenFullReport(deck.id)}
              >
                {isVi ? 'Mở Báo cáo đầy đủ →' : 'Open Full Report →'}
              </button>
            )}
            {onDownloadZalo && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => onDownloadZalo(right)}
              >
                {isVi ? 'Tải ảnh Zalo 4:5' : 'Download 4:5 PNG'}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="cf-foot cf-foot-slide">
        <span>{isVi ? slide.footVi : slide.footEn}</span>
      </div>
    </div>
  );
}
