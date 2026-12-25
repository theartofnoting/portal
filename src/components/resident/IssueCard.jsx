import React from 'react';
import { splitAmount } from '../../utils/quickRead.js';

export function IssueAmount({ amount }) {
  if (!amount) return null;
  const { lead, rest } = splitAmount(amount);
  return (
    <div className="rx-figure">
      {lead && <strong>{lead}</strong>}
      {rest && <span className={lead ? undefined : 'rx-figure-text'}>{rest}</span>}
    </div>
  );
}

export default function IssueCard({ lang, quick, lead = false, heading: Heading = 'h2', request = null, onOpen }) {
  return (
    <article className={`rx-card ${lead ? 'rx-card-lead' : ''}`}>
      <Heading>
        <button type="button" className="rx-card-open" data-issue-open={quick.code} onClick={() => onOpen(quick.code)}>
          {quick.title}
        </button>
      </Heading>
      <IssueAmount amount={quick.amount} />
      <p className="rx-card-line">{quick.unclear}</p>
      {request && <p className="rx-card-request"><b>{lang === 'vi' ? 'Bước tiếp theo' : 'Next step'}</b> {request}</p>}
      <span className="rx-card-more" aria-hidden="true">{lang === 'vi' ? 'Đọc tiếp' : 'Read more'}</span>
    </article>
  );
}
