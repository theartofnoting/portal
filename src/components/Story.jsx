import React, { useEffect, useRef, useState } from 'react';
import { STORY_DELIVERY_LABELS, STORY_REPLY_LABELS } from '../utils/storyAdapter.js';

const ICON_PATHS = {
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 15v2',
  page: 'M6 3h8l5 5v13H5V3z M14 3v6h5 M9 13h6 M9 17h4',
  ask: 'M21 11a9 8 0 0 1-9 8 10 8 0 0 1-4-1l-5 2 1.5-5A9 8 0 1 1 21 11Z M8 11h.2m3.8 0h.2m3.8 0h.2',
  back: 'M20 12H4m7-7-7 7 7 7',
  next: 'M4 12h16m-7-7 7 7-7 7',
  cross: 'M6 6l12 12M6 18 18 6'
};

function Icon({ name }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

function Skyline() {
  return (
    <svg className="bp-art" aria-hidden="true" viewBox="0 0 360 148" fill="none" stroke="currentColor" strokeWidth=".8">
      <circle cx="254" cy="96" r="83" opacity=".6" />
      <circle cx="254" cy="96" r="72" opacity=".4" />
      {[
        [12, 113, 40],
        [63, 101, 56],
        [137, 70, 41],
        [199, 44, 43],
        [275, 8, 41],
        [336, 65, 34]
      ].map(([x, y, w]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={`M0 148V12L${w} 0l22 9v139M${w} 148V0M4 11V7L${w - 3} -3l20 8v2`} />
          {Array.from({ length: Math.ceil((148 - y) / 7) }, (_, i) => (
            <path key={i} d={`M1 ${16 + 7 * i}l${w - 1} -11 22 8`} />
          ))}
          {[5, 10, 20, 25, 35, w + 6, w + 12, w + 16].map((j) => (
            <path key={j} d={`M${j} ${j < w ? 13 - (j * 11) / w : 1 + (j - w) * 0.4}V148`} />
          ))}
        </g>
      ))}
    </svg>
  );
}

const formatIndex = (i) => String(i + 1).padStart(2, '0');

export default function Story({
  storyRecord = null,
  s: rawStoryProp = null,
  review: rawReviewProp = '',
  lang = 'vi',
  onBack = null,
  backLabel = ''
}) {
  const s = storyRecord?.story || rawStoryProp;
  const review = storyRecord?.reviewDate || rawReviewProp || '';

  const [tab, setTab] = useState(0);
  const [src, setSrc] = useState(null);
  const dialogRef = useRef(null);
  const navRef = useRef(null);
  const headingRef = useRef(null);
  const sourceRestoreRef = useRef(null);

  useEffect(() => {
    setTab(0);
    setSrc(null);
    headingRef.current?.focus({ preventScroll: true });
  }, [s?.issueCode]);

  const sources = s?.sources || [];
  const activeSource = src != null ? sources[src.sourceIndex] : null;

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (activeSource && !dlg.open) {
      if (typeof dlg.showModal === 'function') {
        dlg.showModal();
      } else {
        dlg.setAttribute('open', '');
      }
      dlg.scrollTop = 0;
    }
  }, [activeSource, src]);

  if (!s) return null;

  const { figures: fig, docs: miss } = s;
  const refs = s.records.map((rec, id) => ({ ...rec, id }));
  const ev = s.events.map((idx) => refs[idx]);
  const mg = s.explained.map((idx) => refs[idx]);
  const primaryFig = fig[0];
  const valueParts = String(primaryFig.valueText || '').trim().split(/\s+/);
  const primaryNumber = valueParts[0] || '';
  const primaryUnit = valueParts.slice(1).join(' ');

  const tabs = [
    ['Câu chuyện'],
    ['Hồ sơ cần xem'],
    ['Diễn biến', ev.length],
    ['Số liệu', fig.length],
    ['Nguồn', sources.length]
  ];

  const resolvedBackLabel =
    backLabel || (lang === 'vi' ? 'Quay lại danh sách' : 'Back to list');

  function openSource(target, triggerEl) {
    sourceRestoreRef.current = {
      scrollY: typeof window !== 'undefined' ? window.scrollY : 0,
      triggerEl: triggerEl || (typeof document !== 'undefined' ? document.activeElement : null)
    };
    setSrc(target);
  }

  function closeSourceDialog() {
    const dlg = dialogRef.current;
    if (dlg?.open) {
      if (typeof dlg.close === 'function') {
        dlg.close();
        return;
      }
      dlg.removeAttribute('open');
    }
    handleDialogClosed();
  }

  function handleDialogClosed() {
    const saved = sourceRestoreRef.current;
    sourceRestoreRef.current = null;
    setSrc(null);
    if (typeof window !== 'undefined' && saved) {
      window.requestAnimationFrame(() => {
        if (saved.triggerEl && typeof saved.triggerEl.focus === 'function' && saved.triggerEl.isConnected) {
          saved.triggerEl.focus({ preventScroll: true });
        }
        if (typeof saved.scrollY === 'number') {
          window.scrollTo({ top: saved.scrollY, behavior: 'instant' });
        }
      });
    }
  }

  function selectTab(nextIdx, jump = false) {
    setTab(nextIdx);
    const bar = navRef.current;
    if (!bar) return;
    bar.children[nextIdx]?.focus({ preventScroll: true });
    if (jump || bar.getBoundingClientRect().top < 68) {
      window.requestAnimationFrame(() => {
        bar.scrollIntoView({ block: 'start', behavior: 'instant' });
      });
    }
  }

  function renderCite(rec, label) {
    if (!rec || !sources[rec.sourceIndex]) return null;
    return (
      <button
        type="button"
        className="bp-cite"
        onClick={(e) => openSource(rec, e.currentTarget)}
        title={sources[rec.sourceIndex].displayName}
      >
        <Icon name="page" />
        {label || `Nguồn ${formatIndex(rec.sourceIndex)} · ${rec.pageLabel}`}
      </button>
    );
  }

  function renderLinks(items) {
    return (
      <div className="bp-links">
        {items.map((item) => (
          <React.Fragment key={item.id}>
            {renderCite(item, `${sources[item.sourceIndex].docType} · ${item.pageLabel}`)}
          </React.Fragment>
        ))}
      </div>
    );
  }

  function renderEvent(item) {
    return (
      <div key={item.id} className="bp-entry">
        <strong>
          {item.dateLabel} · {sources[item.sourceIndex].docType}
        </strong>
        <p>{item.text}</p>
        {renderCite(item)}
      </div>
    );
  }

  const dedupedExplained = mg.filter(
    (item, idx, arr) =>
      idx === arr.findIndex((t) => item.sourceIndex === t.sourceIndex && item.pageLabel === t.pageLabel)
  );

  return (
    <article className="bp" lang="vi" data-testid="story-reader" data-issue-code={s.issueCode}>
      <div className="bp-bar">
        {onBack && (
          <button
            type="button"
            className="bp-back-btn"
            data-testid="story-back-btn"
            onClick={onBack}
          >
            <Icon name="back" />
            <span>{resolvedBackLabel}</span>
          </button>
        )}
        <div className="bp-bar-meta">
          <strong>
            {s.portalRightLabel} · {s.issueCode}
          </strong>
          <small>
            <Icon name="lock" />
            Xem riêng · {review}
          </small>
        </div>
      </div>

      {lang !== 'vi' && (
        <div className="bp-lang-note" role="note" lang="en" data-testid="story-lang-note">
          <strong>Vietnamese Source Record:</strong> This Story dossier is currently available in Vietnamese only
          (verified as of {review}) to preserve exact evidentiary wording; legacy English summaries are not substituted.
        </div>
      )}

      <section className="bp-paper bp-intro">
        <div className="bp-copy">
          <div className="bp-eyebrow">{s.topicLabel}</div>
          <h1 ref={headingRef} tabIndex={-1}>
            {s.title}
          </h1>
        </div>
        <aside className="bp-money">
          <Skyline />
          <span>{primaryFig.label}</span>
          <div>
            {primaryNumber}
            {primaryUnit ? (
              <>
                {' '}
                <b>{primaryUnit}</b>
              </>
            ) : null}
          </div>
          <p>{primaryFig.note}</p>
          {renderCite(refs[primaryFig.recordIndex], 'Xem nguồn')}
        </aside>
        <div className="bp-lead">{s.lead}</div>
        <div className="bp-question">
          <div className="bp-label">
            <Icon name="ask" />
            Vì sao cư dân cần quan tâm?
          </div>
          <div>{s.impact}</div>
        </div>
      </section>

      <nav
        ref={navRef}
        className="bp-tabs"
        aria-label="Các phần hồ sơ"
        role="tablist"
        onKeyDown={(e) => {
          const nextMap = {
            ArrowRight: (tab + 1) % tabs.length,
            ArrowLeft: (tab + tabs.length - 1) % tabs.length,
            Home: 0,
            End: tabs.length - 1
          };
          const nextIdx = nextMap[e.key];
          if (nextIdx != null) {
            e.preventDefault();
            selectTab(nextIdx);
          }
        }}
      >
        {tabs.map(([label, count], idx) => (
          <button
            key={label}
            type="button"
            id={`bp-tab-${idx}`}
            role="tab"
            tabIndex={idx === tab ? 0 : -1}
            aria-controls="bp-content"
            aria-selected={tab === idx}
            onClick={() => selectTab(idx)}
          >
            {label}
            {count != null && <small>{count}</small>}
          </button>
        ))}
      </nav>

      <section id="bp-content" role="tabpanel" aria-labelledby={`bp-tab-${tab}`} tabIndex={0}>
        {tab === 0 && (
          <>
            <div className="bp-compare">
              <div className="bp-paper bp-block">
                <h2>{s.explainTitle}</h2>
                {mg.map((item) => (
                  <p key={item.id}>{item.text}</p>
                ))}
                {renderLinks(dedupedExplained)}
              </div>
              <div className="bp-paper bp-block">
                <h2>Vì sao cư dân vẫn cần làm rõ?</h2>
                <p>{s.gap}</p>
                {s.follow.map((idx) => renderEvent(refs[idx]))}
              </div>
            </div>

            {s.requests.length > 0 ? (
              <>
                <div className="bp-paper bp-block bp-extra" data-testid="story-requests-section">
                  <div className="bp-eyebrow">Đối chiếu đến {review}</div>
                  <h2>Cư dân đã hỏi gì và nhận được phản hồi nào?</h2>
                  {s.requests.map((req, idx) => (
                    <div className="bp-doc" key={idx}>
                      <span>{formatIndex(idx)}</span>
                      <div>
                        <h3>{req.question}</h3>
                        <p>{req.result}</p>
                        <div className="statuses">
                          <small className="bp-status-date">{refs[req.recordIndex].dateLabel}</small>
                          <small>{STORY_REPLY_LABELS[req.answer]}</small>
                          {req.delivery !== 'not_applicable' && (
                            <small>{STORY_DELIVERY_LABELS[req.delivery]}</small>
                          )}
                        </div>
                        {renderCite(refs[req.recordIndex], `Xem lời cư dân · ${refs[req.recordIndex].dateLabel}`)}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="bp-paper bp-block bp-extra" data-testid="story-next-action-section">
                  <h2>Việc cần làm tiếp</h2>
                  <p>{s.nextAction}</p>
                </div>
              </>
            ) : (
              <div className="bp-paper bp-block bp-extra" data-testid="story-empty-requests-check">
                <h2>Điểm cần đối chiếu</h2>
                {miss.map(([docTitle, question], idx) => (
                  <div className="bp-doc" key={idx}>
                    <span>{formatIndex(idx)}</span>
                    <div>
                      <h3>{docTitle}</h3>
                      <p>{question}</p>
                    </div>
                  </div>
                ))}
                <div className="bp-reply" data-testid="story-closing-next-action">
                  <p>{s.nextAction}</p>
                </div>
              </div>
            )}
          </>
        )}

        {tab === 1 && (
          <div className="bp-paper bp-block">
            <h2>Hồ sơ nào giúp trả lời từng câu hỏi?</h2>
            {miss.map(([docTitle, question], idx) => (
              <div className="bp-doc" key={idx}>
                <span>{formatIndex(idx)}</span>
                <div>
                  <h3>{docTitle}</h3>
                  <p>{question}</p>
                </div>
              </div>
            ))}
            <div className="bp-reply">
              <p>{s.nextAction}</p>
            </div>
          </div>
        )}

        {tab === 2 && (
          <div className="bp-paper bp-block bp-history">
            <h2>Diễn biến theo hồ sơ</h2>
            {ev.map(renderEvent)}
            {s.context.length > 0 && (
              <>
                <h3 className="bp-sub">Yêu cầu khác về việc tiếp cận hồ sơ</h3>
                {s.context.map((idx) => renderEvent(refs[idx]))}
              </>
            )}
          </div>
        )}

        {tab === 3 && (
          <div className="bp-compare">
            {fig.map((item, idx) => (
              <div className="bp-paper bp-block" key={idx}>
                <div className="bp-label">{item.label}</div>
                <h2 className="bp-value">{item.valueText}</h2>
                <p className="bp-by">{item.note}</p>
                <p>{refs[item.recordIndex].text}</p>
                {renderCite(refs[item.recordIndex])}
              </div>
            ))}
          </div>
        )}

        {tab === 4 && (
          <div className="bp-block bp-paper">
            <h2>Nguồn đối chiếu</h2>
            <p className="bp-by">Mốc rà soát · {review}</p>
            {sources.map((item, idx) => (
              <button
                type="button"
                className="bp-source"
                key={idx}
                onClick={(e) => openSource({ sourceIndex: idx }, e.currentTarget)}
              >
                <span>{formatIndex(idx)}</span>
                <div>
                  {item.displayName}
                  <small>
                    {item.docType} · {item.docDate}
                  </small>
                </div>
                <Icon name="next" />
              </button>
            ))}
          </div>
        )}

        {tab < 4 && (
          <div className="bp-next">
            <button type="button" className="btn btn-primary" onClick={() => selectTab(tab + 1, true)}>
              {tabs[tab + 1][0]} <Icon name="next" />
            </button>
          </div>
        )}
      </section>

      {onBack && (
        <div className="bp-return">
          <button type="button" onClick={onBack}>
            <Icon name="back" />
            <span>{resolvedBackLabel}</span>
          </button>
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="bp-source-title"
        onClose={handleDialogClosed}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            closeSourceDialog();
          }
        }}
      >
        {activeSource && (
          <div className="bp-block">
            <div className="bp-bar">
              <div className="bp-label">
                Nguồn {formatIndex(src.sourceIndex)} · {activeSource.docDate}
              </div>
              <button type="button" onClick={closeSourceDialog} aria-label="Đóng">
                <Icon name="cross" />
              </button>
            </div>
            <h2 id="bp-source-title">{activeSource.displayName}</h2>
            {activeSource.note && <small className="bp-source-note">{activeSource.note}</small>}
            <p className="bp-by">
              {refs.some((t) => t.quote && t.sourceIndex === src.sourceIndex)
                ? 'Trích thư và tóm tắt theo trang'
                : 'Tóm tắt theo trang'}
            </p>
            {refs
              .filter((r) => r.sourceIndex === src.sourceIndex)
              .sort((a, b) => Number(b.id === src.id) - Number(a.id === src.id))
              .map((r) => (
                <div key={r.id} className="bp-entry">
                  <strong>{r.pageLabel}</strong>
                  <p>{r.quote ? `“${r.text}”` : r.text}</p>
                </div>
              ))}
            <button type="button" className="bp-go" onClick={closeSourceDialog}>
              <Icon name="back" />
              Trở lại vị trí đang đọc
            </button>
          </div>
        )}
      </dialog>
    </article>
  );
}
