import React from 'react';
import { splitAmount } from '../../utils/quickRead.js';
import IssueCard from './IssueCard.jsx';

/**
 * Public overview layout (D-029). Every sentence about the building comes from a quick read, that is
 * from copy that passed the editorial gate. Only labels and navigation text are written here.
 */
export default function PublicOverview({ lang, quicks, asOf, onOpenIssue, onNavigateTab }) {
  const isVi = lang === 'vi';
  const [lead, ...others] = quicks;
  const amount = splitAmount(lead?.amount);
  const steps = lead
    ? [
        ['known', isVi ? 'Số liệu hiện có' : 'Figures so far', amount.lead, amount.rest],
        ['open', isVi ? 'Cần làm rõ' : 'To be clarified', null, lead.unclear],
        ['waiting', isVi ? 'Bước tiếp theo' : 'Next step', null, lead.request]
      ].filter(([, , strong, text]) => strong || text)
    : [];

  return (
    <>
      <div className="rx-opening" data-testid="featured-issues">
        <header className="rx-hero">
          <h1 data-testid="hero-heading">
            {isVi ? 'Những việc cư dân đang cần được làm rõ' : 'What residents need clarified'}
          </h1>
          {lead && (
            <>
              <h2 className="rx-hero-question">
                <button type="button" data-issue-open={lead.code} onClick={() => onOpenIssue(lead.code)}>{lead.title}</button>
              </h2>
              <ol className="rx-track" data-testid="public-track">
                {steps.map(([state, label, strong, text]) => (
                  <li key={state} data-state={state}>
                    <b>{label}</b>
                    {strong && <strong>{strong}</strong>}
                    {text && <span>{text}</span>}
                  </li>
                ))}
              </ol>
            </>
          )}
          <p className="rx-hero-note">
            {isVi ? `Dữ liệu đến ${asOf}.` : `Data to ${asOf}.`}{' '}
            <button type="button" onClick={() => onNavigateTab('roadmap')}>{isVi ? 'Xem diễn biến' : 'See the timeline'}</button>
          </p>
        </header>

        {others.length > 0 && (
          <div className="rx-duo">
            {others.map((quick) => (
              <IssueCard key={quick.code} lang={lang} quick={quick} request={quick.request} onOpen={onOpenIssue} />
            ))}
          </div>
        )}
      </div>

      <section className="rx-ask" aria-labelledby="rx-act">
        <h2 id="rx-act">{isVi ? 'Bạn có thể làm gì' : 'What you can do'}</h2>
        <div className="rx-ask-cta">
          <button type="button" className="btn btn-primary" onClick={() => onNavigateTab('reports')}>
            {isVi ? 'Đọc các việc đã có hồ sơ' : 'Read the documented issues'}
          </button>
          <p>
            {isVi
              ? 'Mỗi việc có phần chứng từ đã ghi nhận và phần chứng từ chưa cho biết.'
              : 'Each issue shows what the records say and what they do not.'}
          </p>
        </div>
      </section>
    </>
  );
}
