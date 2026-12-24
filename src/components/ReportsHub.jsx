import React, { useMemo, useRef, useState } from 'react';
import TopicCardFace from './TopicCardFace.jsx';
import { RichInline } from '../utils/renderRichText.jsx';
import RichText from '../utils/renderRichText.jsx';
import { buildReportCategories, getRightDeck } from '../utils/reportDeckBuilder.js';
import { getListItemView } from '../utils/storyAdapter.js';
import { getPublicItemDisplay, getPublicLevelBadge } from '../utils/publicCopyAdapter.js';

export function TopicStackGrid({
  categories,
  lang = 'vi',
  asOf = '',
  siteName = '',
  onOpenDeck,
  onOpenReport
}) {
  const isVi = lang === 'vi';

  return (
    <div className="stack-categories">
      {categories.map((cat) => (
        <div key={cat.id} className="stack-category-block" data-category-id={cat.id}>
          <div className="stack-category-head">
            <span className="stack-category-title">
              {isVi ? cat.labelVi : cat.labelEn}
            </span>
            <span className="stack-category-count">
              {cat.decks.length} {isVi ? 'chủ đề' : 'topics'}
            </span>
          </div>

          <div className="stack-grid">
            {cat.decks.map((deck) => {
              const r = deck.right;
              return (
                <article
                  key={r.id}
                  className="topic-stack-item"
                  data-right-id={r.id}
                >
                  <button
                    type="button"
                    className="topic-stack-pile"
                    aria-label={
                      isVi
                        ? `Mở chồng thẻ xem nhanh ${deck.slides.length} trang: ${r.shortVi}`
                        : `Open ${deck.slides.length}-card quick view: ${r.shortEn}`
                    }
                    onClick={() => onOpenDeck && onOpenDeck(r.id, 0)}
                  >
                    <span className="stack-back stack-back-2" aria-hidden="true" />
                    <span className="stack-back stack-back-1" aria-hidden="true" />
                    <span className="stack-front">
                      <TopicCardFace
                        deck={deck}
                        slideIndex={0}
                        mode="cover"
                        lang={lang}
                        asOf={asOf}
                        siteName={siteName}
                      />
                    </span>
                  </button>

                  <div className="stack-meta">
                    <h3 className="stack-title">
                      {isVi ? r.shortVi : r.shortEn}
                    </h3>
                    <div className="stack-sub">
                      {r.rootCount} {isVi ? 'nội dung chính' : 'main'}
                      {r.childCount ? ` + ${r.childCount} ${isVi ? 'tiểu mục' : 'sub'}` : ''}
                      {' · '}
                      {isVi ? r.metricVi : r.metricEn}
                    </div>
                    <button
                      type="button"
                      className="stack-report-link"
                      onClick={() => onOpenReport && onOpenReport(r.id)}
                    >
                      {isVi ? 'Báo cáo đầy đủ →' : 'Full report →'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ReportsHub({
  lang = 'vi',
  issueGroups,
  overview,
  selectedRightId = null,
  siteName = '',
  storyRegistry = null,
  viewState = null,
  onViewStateChange = null,
  onOpenStory = null,
  onSelectRight,
  onOpenDeck,
  onNavigateTarget,
  onDownloadZalo
}) {
  const isVi = lang === 'vi';
  const asOf = overview?.asOf || issueGroups?.asOf || '';
  const pad2 = (n) => String(n).padStart(2, '0');
  const rowTotal = issueGroups?.rowTotal || 0;
  const [localLevelFilter, setLocalLevelFilter] = useState('ALL');
  const [localExpandedCode, setLocalExpandedCode] = useState(null);
  const [localShowAllReportRows, setLocalShowAllReportRows] = useState(false);
  const stripRef = useRef(null);

  const levelFilter = viewState ? viewState.levelFilter : localLevelFilter;
  const expandedCode = viewState ? viewState.expandedCode : localExpandedCode;
  const showAllReportRows = viewState ? viewState.showAllReportRows : localShowAllReportRows;

  function updateView(patch) {
    if (onViewStateChange) {
      onViewStateChange(patch);
      return;
    }
    if ('levelFilter' in patch) setLocalLevelFilter(patch.levelFilter);
    if ('expandedCode' in patch) setLocalExpandedCode(patch.expandedCode);
    if ('showAllReportRows' in patch) setLocalShowAllReportRows(patch.showAllReportRows);
  }

  const knownCodes = useMemo(
    () => (issueGroups?.items || []).map((item) => item.code).filter(Boolean),
    [issueGroups]
  );

  const categories = useMemo(
    () => buildReportCategories(issueGroups, overview, storyRegistry),
    [issueGroups, overview, storyRegistry]
  );

  const activeDeck = useMemo(() => {
    if (!selectedRightId) return null;
    return getRightDeck(issueGroups, selectedRightId, overview, storyRegistry);
  }, [issueGroups, selectedRightId, overview, storyRegistry]);

  const totalRights = (issueGroups?.groups || []).length || categories.reduce((acc, c) => acc + c.decks.length, 0);
  const slidesPerDeck = activeDeck?.slides?.length || categories[0]?.decks?.[0]?.slides?.length || 0;

  const filteredItems = useMemo(() => {
    if (!activeDeck) return [];
    if (levelFilter === 'ALL') return activeDeck.items;
    return activeDeck.items.filter((it) => String(it.level) === levelFilter);
  }, [activeDeck, levelFilter]);

  const visibleReportItems = useMemo(() => {
    if (levelFilter !== 'ALL' || showAllReportRows || filteredItems.length <= 15) {
      return filteredItems;
    }
    return filteredItems.slice(0, 15);
  }, [filteredItems, levelFilter, showAllReportRows]);

  function scrollStrip(dir) {
    if (!stripRef.current) return;
    stripRef.current.scrollBy({ left: dir * 280, behavior: 'smooth' });
  }

  function handleRowKeyDown(e, code, isOpen) {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      updateView({ expandedCode: isOpen ? null : code });
    }
  }

  // HUB INDEX VIEW (All Topic Card Stacks)
  if (!activeDeck) {
    return (
      <section id="sec-reports" className="section-block" aria-labelledby="reports-heading">
        <div className="page-hero-bar">
          <div className="box-kicker tone-muted">
            {isVi
              ? `Tổng hợp ${issueGroups.rootTotal} nội dung chính + ${issueGroups.childTotal} tiểu mục chi tiết · Cập nhật ${asOf}`
              : `${issueGroups.rootTotal} Main Items & ${issueGroups.childTotal} Sub-Items · As of ${asOf}`}
          </div>
          <h1 id="reports-heading" className="page-hero-title">
            {isVi ? `Báo cáo phản ánh theo ${pad2(totalRights)} chủ đề` : 'Resident Issue Reports'}
          </h1>
          <p className="page-hero-lead">
            {isVi
              ? `Tổng hợp toàn bộ ${rowTotal} dòng hồ sơ giám sát quy về ${pad2(totalRights)} chủ đề quyền lợi cốt lõi. Mỗi chủ đề là một chồng thẻ ${slidesPerDeck} trang: chạm vào chồng thẻ để lật xem nhanh, hoặc mở Báo cáo đầy đủ để đối chiếu hai cột.`
              : `All ${rowTotal} audit entries distilled into ${pad2(totalRights)} core resident rights. Tap any ${slidesPerDeck}-card stack for a quick visual briefing, or open the full report for side-by-side record verification.`}
          </p>
        </div>

        <TopicStackGrid
          categories={categories}
          lang={lang}
          asOf={asOf}
          siteName={siteName}
          onOpenDeck={(rid, idx) => onOpenDeck && onOpenDeck(rid, idx)}
          onOpenReport={(rid) => {
            updateView({ levelFilter: 'ALL', expandedCode: null, showAllReportRows: false });
            onSelectRight && onSelectRight(rid);
          }}
        />
      </section>
    );
  }

  // FULL REPORT DETAIL VIEW (Selected Right R1..R5)
  const right = activeDeck.right;

  return (
    <section id="sec-report-detail" className="section-block report-detail-wrap" aria-labelledby="report-detail-heading">
      <div className="report-topbar">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            updateView({ levelFilter: 'ALL', expandedCode: null, showAllReportRows: false });
            onSelectRight && onSelectRight(null);
          }}
        >
          {isVi ? '← Tất cả Báo cáo phản ánh' : '← All Issue Reports'}
        </button>

        <div className="report-switcher" role="tablist" aria-label={isVi ? 'Chuyển nhanh chủ đề' : 'Switch report topic'}>
          {(issueGroups.groups || []).map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={g.id === right.id}
              className={`report-switch-pill ${g.id === right.id ? 'active' : ''}`}
              onClick={() => {
                updateView({ levelFilter: 'ALL', expandedCode: null, showAllReportRows: false });
                onSelectRight && onSelectRight(g.id);
              }}
            >
              {isVi ? g.shortVi : g.shortEn}
            </button>
          ))}
        </div>
      </div>

      {/* Report Header */}
      <header className="report-header">
        <div className="badges">
          <span className="badge badge-gold">
            {isVi ? `Đối chiếu chứng từ · ${asOf}` : `Verified Records · ${asOf}`}
          </span>
          <span className="badge badge-teal">
            {right.rootCount} {isVi ? 'nội dung chính' : 'main'}
            {right.childCount ? ` + ${right.childCount} ${isVi ? 'tiểu mục' : 'sub'}` : ''}
          </span>
          <span className="badge badge-neutral">
            {activeDeck.level1Count} {isVi ? 'nội dung kiến nghị chính' : 'primary petition items'}
          </span>
        </div>

        <h1 id="report-detail-heading" className="report-detail-title">
          {isVi ? right.titleVi : right.titleEn}
        </h1>

        <p className="report-detail-lead">
          {isVi ? right.whyCareVi : right.whyCareEn}
        </p>

        <div className="btn-row">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onOpenDeck && onOpenDeck(right.id, 0)}
          >
            {isVi ? `Mở chồng thẻ xem nhanh (${activeDeck.slides.length} trang)` : `Open ${activeDeck.slides.length}-Card Quick View`}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onDownloadZalo && onDownloadZalo(right)}
          >
            {isVi ? 'Tải ảnh Zalo 4:5' : 'Download 4:5 Zalo PNG'}
          </button>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => onNavigateTarget && onNavigateTarget({ targetTab: 'verify', rightId: right.id })}
          >
            {isVi ? `Lọc ${activeDeck.items.length} mã tại Kho tra cứu →` : `Filter ${activeDeck.items.length} codes in Verifier →`}
          </button>
        </div>
      </header>

      {/* Quick-View 5-Card Horizontal Strip */}
      <div className="panel report-strip-panel">
        <div className="badge-row">
          <div>
            <div className="box-kicker tone-accent m-0">
              {isVi ? `Xem nhanh · ${activeDeck.slides.length} thẻ tóm tắt` : `Quick View · ${activeDeck.slides.length} Cards`}
            </div>
            <div className="disclaimer-note mt-3">
              {isVi ? 'Chạm vào thẻ bất kỳ để phóng to lật từng trang.' : 'Click any card to open fullscreen card view.'}
            </div>
          </div>
          <div className="btn-row">
            <button
              type="button"
              className="strip-arrow-btn"
              aria-label={isVi ? 'Cuộn trái' : 'Scroll left'}
              onClick={() => scrollStrip(-1)}
            >
              ‹
            </button>
            <button
              type="button"
              className="strip-arrow-btn"
              aria-label={isVi ? 'Cuộn phải' : 'Scroll right'}
              onClick={() => scrollStrip(1)}
            >
              ›
            </button>
          </div>
        </div>

        <div ref={stripRef} className="report-cards-strip">
          {activeDeck.slides.map((s, idx) => (
            <button
              key={s.type}
              type="button"
              className="strip-card-btn"
              onClick={() => onOpenDeck && onOpenDeck(right.id, idx)}
            >
              <div className="strip-card-head">
                <span className="strip-card-num">0{idx + 1}</span>
                <span className="strip-card-kicker">{isVi ? s.kickerVi : s.kickerEn}</span>
              </div>
              <div className="strip-card-title">
                {idx === 0
                  ? (isVi ? s.statVi : s.statEn)
                  : (isVi ? s.titleVi : s.titleEn)}
              </div>
              <div className="strip-card-excerpt">
                {idx === 0
                  ? (isVi ? s.headlineVi : s.headlineEn)
                  : idx === 3
                    ? (isVi ? `${s.anchorItems.length} nội dung kiến nghị chính (${s.totalCount} mã)` : `${s.anchorItems.length} primary petition items (${s.totalCount} total)`)
                    : (isVi ? s.bodyVi : s.bodyEn)}
              </div>
              <span className="strip-card-cta">{isVi ? 'Xem thẻ →' : 'View card →'}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Key Takeaways & Lawful Action */}
      <div className="report-takeaways">
        <div className="box-kicker tone-accent">
          {isVi ? 'Điều cư dân cần biết và hướng xử lý' : 'Key Takeaways & Lawful Action'}
        </div>
        <div className="compare-grid">
          <div className="report-callout-card report-callout-amber">
            <div className="box-kicker tone-amber">
              {isVi ? 'Vì sao chủ căn hộ cần quan tâm?' : 'Why this matters to homeowners'}
            </div>
            <p className="report-callout-text">{isVi ? right.whyCareVi : right.whyCareEn}</p>
          </div>

          <div className="report-callout-card report-callout-teal">
            <div className="box-kicker tone-teal">
              {isVi ? 'Đề xuất hành động và Cơ quan tiếp nhận' : 'Recommended Action & Petition Channels'}
            </div>
            <RichText text={isVi ? right.actionNowVi : right.actionNowEn} knownCodes={knownCodes} />
            <div className="disclaimer-note mt-10">
              <strong>{isVi ? 'Cơ quan tiếp nhận:' : 'Channels:'}</strong>{' '}
              {isVi ? right.channelsVi : right.channelsEn}
            </div>
          </div>
        </div>
      </div>

      {/* Two-Sided Evidence Comparison */}
      <div className="report-comparison">
        <div className="box-kicker tone-teal">
          {isVi ? 'Đối chiếu hai chiều (đặt cạnh nhau)' : 'Side-by-side record comparison'}
        </div>
        <div className="compare-grid">
          <div className="compare-col compare-col-neutral">
            <div className="box-kicker tone-muted">
              {isVi ? right.leftLabelVi : right.leftLabelEn}
            </div>
            <div className="compare-text">{isVi ? right.leftTextVi : right.leftTextEn}</div>
          </div>
          <div className="compare-col compare-col-verified">
            <div className="box-kicker tone-teal">
              {isVi ? right.rightLabelVi : right.rightLabelEn}
            </div>
            <div className="compare-text">{isVi ? right.rightTextVi : right.rightTextEn}</div>
          </div>
        </div>
      </div>

      {/* Embedded Topic Code Table with Inline 4-Part Dossier */}
      <div className="report-codes-section">
        <div className="badge-row">
          <div>
            <div className="box-kicker tone-accent m-0">
              {isVi
                ? `Danh sách mã hồ sơ thuộc chủ đề này (${filteredItems.length}/${activeDeck.items.length} dòng)`
                : `Issue codes in this report (${filteredItems.length}/${activeDeck.items.length} rows)`}
            </div>
            <p className="disclaimer-note mt-4">
              {isVi
                ? 'Bấm vào từng dòng để mở đủ Hồ sơ chứng từ 4 phần. Dữ liệu trích nguyên văn từ sổ theo dõi đã ẩn danh.'
                : 'Click any row to inspect the 4-part evidentiary dossier. Individual records preserve Vietnamese legal wording.'}
            </p>
          </div>

          <div className="role-pills">
            {[
              { id: 'ALL', vi: `Tất cả (${activeDeck.items.length})`, en: `All (${activeDeck.items.length})` },
              { id: '1', vi: 'Nội dung kiến nghị chính', en: 'Primary items' },
              { id: '2', vi: 'Chứng cứ và thông tin bổ sung', en: 'Supporting details' },
              { id: '3', vi: 'Nội bộ Hội nghị nhà chung cư', en: 'Internal Meeting' }
            ].map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                className={`role-pill ${levelFilter === lvl.id ? 'active' : ''}`}
                onClick={() => updateView({ levelFilter: lvl.id })}
              >
                {isVi ? lvl.vi : lvl.en}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{isVi ? 'Mã' : 'Code'}</th>
                <th>{isVi ? 'Vấn đề và Chương' : 'Issue & Chapter'}</th>
                <th>{isVi ? 'Phân loại / PL' : 'Class / PL'}</th>
                <th>{isVi ? 'Giá trị liên quan' : 'Scope / Amount'}</th>
                <th>{isVi ? 'Hồ sơ đối chiếu' : 'Dossier / Story'}</th>
              </tr>
            </thead>
            <tbody>
              {visibleReportItems.map((it) => {
                const isOpen = expandedCode === it.code;
                const rowView = getListItemView(it, storyRegistry, lang);
                const levelBadge = getPublicLevelBadge(it, lang);

                if (rowView.hasStory) {
                  return (
                    <React.Fragment key={rowView.code}>
                      <tr
                        className={`issue-row ${isOpen ? 'expanded' : ''}`}
                        data-story-row={rowView.code}
                        tabIndex={0}
                        onKeyDown={(e) => handleRowKeyDown(e, rowView.code, isOpen)}
                        onClick={() => updateView({ expandedCode: isOpen ? null : rowView.code })}
                      >
                        <td>
                          <code>{rowView.code}</code>
                          {rowView.languageNoticeNeeded && (
                            <div className="disclaimer-note mt-3" lang="en">
                              VI only
                            </div>
                          )}
                        </td>
                        <td>
                          <strong>{rowView.title}</strong>
                          <div className="disclaimer-note">{rowView.topicLabel}</div>
                          <div className="story-row-lead">{rowView.lead}</div>
                        </td>
                        <td className="cell-nowrap">
                          <span className={`badge ${levelBadge.badgeClass}`} title={levelBadge.fullLabel}>
                            {levelBadge.shortLabel}
                          </span>
                          <div className="cell-pl-code"><code>{rowView.pl}</code></div>
                        </td>
                        <td>
                          <div className="story-fig-label">{rowView.primaryFigure.label}</div>
                          <strong className="story-fig-val">{rowView.primaryFigure.valueText}</strong>
                          <div className="disclaimer-note">{rowView.primaryFigure.note}</div>
                        </td>
                        <td>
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
                              aria-expanded={isOpen}
                              onClick={(e) => {
                                e.stopPropagation();
                                updateView({ expandedCode: isOpen ? null : rowView.code });
                              }}
                            >
                              {isOpen ? (isVi ? 'Thu gọn ▲' : 'Hide ▲') : (isVi ? 'Tóm tắt ▼' : 'Summary ▼')}
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isOpen && (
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
                              <div className="dossier-box dossier-slate">
                                <div className="box-kicker tone-accent">Vì sao cư dân cần quan tâm?</div>
                                <div>{rowView.impact}</div>
                              </div>
                              <div className="dossier-grid">
                                <div className="dossier-box dossier-teal">
                                  <div className="box-kicker tone-teal">{rowView.explainTitle}</div>
                                  {rowView.explainedEntries.map((entry) => (
                                    <p key={entry.id} className="story-summary-p">{entry.text}</p>
                                  ))}
                                </div>
                                <div className="dossier-box dossier-bronze">
                                  <div className="box-kicker tone-amber">Vì sao cư dân vẫn cần làm rõ?</div>
                                  <p className="story-summary-p">{rowView.gap}</p>
                                  {rowView.followEntries.map((entry) => (
                                    <p key={entry.id} className="story-summary-follow">
                                      <strong>{entry.dateLabel}:</strong> {entry.text}
                                    </p>
                                  ))}
                                </div>
                                <div className="dossier-box dossier-navy dossier-span-full">
                                  {rowView.requestEntries && rowView.requestEntries.length > 0 && (
                                    <div className="story-summary-req-group">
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
                                            data-testid={`reports-summary-req-${reqEntry.index}`}
                                            className="story-summary-req-item"
                                          >
                                            <strong>
                                              {reqEntry.question} ({`Câu hỏi · ${reqEntry.questionRecord.dateLabel}`})
                                            </strong>
                                            <div className="mt-2">{reqEntry.result}</div>
                                            <div className="disclaimer-note mt-3">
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
                                    <p key={dIdx} className="story-summary-p">
                                      <strong>{docItem.docTitle}:</strong> {docItem.question}
                                    </p>
                                  ))}
                                  <p className="story-summary-follow">{rowView.nextAction}</p>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                }

                const pub = getPublicItemDisplay(it, lang);

                return (
                  <React.Fragment key={it.code}>
                    <tr
                      className={`issue-row ${isOpen ? 'expanded' : ''}`}
                      tabIndex={0}
                      onKeyDown={(e) => handleRowKeyDown(e, it.code, isOpen)}
                      onClick={() => updateView({ expandedCode: isOpen ? null : it.code })}
                    >
                      <td>
                        <code>{it.code}</code>
                      </td>
                      <td>
                        <strong>{pub.title}</strong>
                        <div className="disclaimer-note">{it.chapter}</div>
                      </td>
                      <td className="cell-nowrap">
                        <span className={`badge ${levelBadge.badgeClass}`} title={levelBadge.fullLabel}>
                          {levelBadge.shortLabel}
                        </span>
                        <div className="cell-pl-code"><code>{it.pl}</code></div>
                      </td>
                      <td>
                        <RichInline
                          text={pub.amount}
                          knownCodes={knownCodes}
                          onCodeRef={(code) => onNavigateTarget && onNavigateTarget({ targetTab: 'verify', issueId: code })}
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="row-expand-btn"
                          aria-expanded={isOpen}
                          onClick={(e) => {
                            e.stopPropagation();
                            updateView({ expandedCode: isOpen ? null : it.code });
                          }}
                        >
                          {isOpen ? (isVi ? 'Thu gọn ▲' : 'Hide ▲') : (isVi ? 'Hồ sơ 4 phần ▼' : '4-Part Dossier ▼')}
                        </button>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="dossier-row">
                        <td colSpan={5}>
                          <div className="dossier-panel">
                            <div className="dossier-meta">
                              <span><strong>{isVi ? 'Quỹ / Nguồn:' : 'Fund:'}</strong> {it.fund || '—'}</span>
                              <span><strong>{isVi ? 'Cơ quan chính:' : 'Primary Agency:'}</strong> {it.agency || '—'}</span>
                            </div>
                            <div className="dossier-grid">
                              <div className="dossier-box dossier-teal">
                                <div className="box-kicker tone-teal">{isVi ? '1 · Đã ghi nhận trên chứng từ' : '1 · Documented'}</div>
                                <RichInline
                                  text={pub.verified}
                                  knownCodes={knownCodes}
                                  onCodeRef={(code) => onNavigateTarget && onNavigateTarget({ targetTab: 'verify', issueId: code })}
                                />
                              </div>
                              <div className="dossier-box dossier-bronze">
                                <div className="box-kicker tone-amber">{isVi ? '2 · Phạm vi chứng từ và Nội dung cần làm rõ' : '2 · Clarifications'}</div>
                                <RichInline
                                  text={pub.verification}
                                  knownCodes={knownCodes}
                                  onCodeRef={(code) => onNavigateTarget && onNavigateTarget({ targetTab: 'verify', issueId: code })}
                                />
                              </div>
                              <div className="dossier-box dossier-navy">
                                <div className="box-kicker tone-accent">{isVi ? '3 · Kiến nghị xử lý' : '3 · Action'}</div>
                                <RichInline
                                  text={pub.action}
                                  knownCodes={knownCodes}
                                  onCodeRef={(code) => onNavigateTarget && onNavigateTarget({ targetTab: 'verify', issueId: code })}
                                />
                              </div>
                              <div className="dossier-box dossier-slate">
                                <div className="box-kicker tone-muted">{isVi ? '4 · Căn cứ pháp lý' : '4 · Legal Basis'}</div>
                                <RichInline
                                  text={pub.legalBasis}
                                  knownCodes={knownCodes}
                                  onCodeRef={(code) => onNavigateTarget && onNavigateTarget({ targetTab: 'verify', issueId: code })}
                                />
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="btn-row btn-row-between">
          {levelFilter === 'ALL' && filteredItems.length > 15 ? (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => updateView({ showAllReportRows: !showAllReportRows })}
            >
              {showAllReportRows
                ? (isVi ? 'Thu gọn về 15 dòng đầu ▲' : 'Show first 15 rows ▲')
                : (isVi ? `Xem toàn bộ ${filteredItems.length} mã trong chủ đề này ▼` : `Show all ${filteredItems.length} codes in this topic ▼`)}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onNavigateTarget && onNavigateTarget({ targetTab: 'verify', rightId: right.id })}
          >
            {isVi ? `Mở trọn bộ trong Kho tra cứu ${rowTotal} mã →` : `Open Full ${rowTotal}-Code Verifier →`}
          </button>
        </div>
      </div>
    </section>
  );
}
