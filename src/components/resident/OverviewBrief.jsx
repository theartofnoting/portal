import React from 'react';

/**
 * Opening of the overview route (D-029): situation, fund balances, then known / unclear / requested.
 * Copy lives in overview-metrics.json under `brief`; without it only the title and step strip remain.
 */
export default function OverviewBrief({ lang, overview, timeline, formatOverviewText, onNavigateTab }) {
  const isVi = lang === 'vi';
  const pick = (obj, key) => obj?.[`${key}${isVi ? 'Vi' : 'En'}`];
  const { brief } = overview;
  const funds = brief?.funds;

  const stages = timeline.stages || [];
  const now = stages.findIndex((s) => s.status === 'active');
  const steps = now < 0 ? [] : stages.slice(now, now + 2);
  const statusLabel = (status) => pick((timeline.legend || []).find((l) => l.key === status), 'label');

  return (
    <>
      <header className="rx-brief" data-testid="overview-brief">
        <div className="rx-brief-text">
          <h1 data-testid="hero-heading">{isVi ? 'Tổng quan' : 'Overview'}</h1>
          {brief && <p className="rx-brief-lead">{pick(brief, 'lead')}</p>}
          <p className="rx-note">
            {formatOverviewText(
              isVi
                ? 'Số liệu cập nhật đến {asOf}, chưa phải kết luận của cơ quan nhà nước.'
                : 'Figures as of {asOf}; not an official government conclusion.'
            )}
          </p>
        </div>
        {funds && (
          <div className="rx-funds" data-testid="overview-funds">
            <p>{pick(funds, 'label')}</p>
            <strong>{pick(funds, 'total')}</strong>
            <div className="rx-funds-bar" aria-hidden="true">
              {funds.parts.map((part) => <i key={part.id} style={{ flexGrow: part.amount }} />)}
            </div>
            <ul>
              {funds.parts.map((part) => (
                <li key={part.id}>
                  <b>{pick(part, 'value')}</b>
                  <span>{pick(part, 'label')}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </header>

      {brief && (
        <div className="rx-points3" data-testid="overview-points">
          {brief.columns.map((col) => (
            <section key={col.id} data-column={col.id} aria-labelledby={`rx-col-${col.id}`}>
              <h2 id={`rx-col-${col.id}`}>{pick(col, 'title')}</h2>
              <ul>
                {pick(col, 'items').map((line) => <li key={line}>{line}</li>)}
              </ul>
            </section>
          ))}
        </div>
      )}

      {steps.length > 0 && (
        <section className="rx-now" aria-label={isVi ? 'Kiến nghị đang ở bước nào' : 'Where the petitions stand'}>
          <ol data-testid="overview-steps">
            {steps.map((s) => (
              <li key={s.id} aria-current={s.status === 'active' ? 'step' : undefined}>
                <small>{statusLabel(s.status)} · {pick(s, 'date')}</small>
                <span>{pick(s, 'title')}</span>
              </li>
            ))}
          </ol>
          <button type="button" className="rx-link" onClick={() => onNavigateTab('roadmap')}>
            {isVi ? 'Xem toàn bộ diễn biến' : 'See the full timeline'}
          </button>
        </section>
      )}
    </>
  );
}
