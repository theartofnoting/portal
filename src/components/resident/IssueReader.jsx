import React, { useEffect, useRef, useState } from 'react';
import { IssueAmount } from './IssueCard.jsx';

export default function IssueReader({ lang, quick, item, accountability, timeline, onBack, onOpenDeep }) {
  const isVi = lang === 'vi';
  const [panel, setPanel] = useState(null);
  const headingRef = useRef(null);
  const panelRef = useRef(null);
  const pending = isVi ? 'Chưa có nội dung được duyệt.' : 'No approved content yet.';

  useEffect(() => {
    setPanel(null);
    headingRef.current?.focus({ preventScroll: true });
  }, [quick.code]);

  useEffect(() => {
    if (panel) panelRef.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [panel]);

  const petitions = [...(item.activePetitions || [])]
    .sort((a, b) => a.role - b.role)
    .map((ap) => accountability.petitions.find((p) => p.id === ap.id))
    .filter(Boolean);
  const nextStage = (timeline.stages || []).find((s) => s.status === 'planned');

  const rows = [
    ['unclear', isVi ? 'Điều cần làm rõ' : 'What needs clarifying', quick.unclear],
    ['request', isVi ? 'Đề nghị' : 'Request', quick.request],
    ['impact', isVi ? 'Ảnh hưởng đến cư dân' : 'What it means for residents', quick.impact]
  ];
  const panels = [
    ['evidence', isVi ? 'Xem chứng cứ' : 'See the evidence'],
    ['responses', isVi ? 'Xem phản hồi' : 'See responses'],
    ['tracking', isVi ? 'Theo dõi kiến nghị' : 'Track the petition']
  ];
  const evidence = [
    [isVi ? 'Điều đã ghi nhận trên chứng từ' : 'What the records show', quick.recorded],
    [isVi ? 'Giới hạn của chứng từ' : 'What the records do not show', quick.limits]
  ];

  return (
    <article className="rx-page rx-reader" data-testid="issue-reader" data-issue-code={quick.code}>
      <button type="button" className="rx-link" data-testid="issue-back" onClick={onBack}>
        {isVi ? 'Quay lại' : 'Back'}
      </button>

      <div className="rx-sheet">
        <h1 ref={headingRef} tabIndex={-1}>{quick.title}</h1>
        <IssueAmount amount={quick.amount} />

        <dl className="rx-points" data-testid="issue-points">
          {rows.map(([id, label, value]) => (
            <div key={id} data-point={id}>
              <dt>{label}</dt>
              <dd className={value ? undefined : 'rx-pending'}>{value || pending}</dd>
            </div>
          ))}
        </dl>

        <div className="rx-actions">
          {panels.map(([id, label], idx) => (
            <button
              key={id}
              type="button"
              className={`btn ${idx === 0 ? 'btn-primary' : 'btn-outline'}`}
              aria-expanded={panel === id}
              aria-controls="rx-disclosure"
              data-disclosure={id}
              onClick={() => setPanel(panel === id ? null : id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div id="rx-disclosure" ref={panelRef} className="rx-disclosure">
          {panel === 'evidence' && (
            <>
              {evidence.map(([label, value]) => (
                <section key={label}>
                  <h2>{label}</h2>
                  <p className={value ? undefined : 'rx-pending'}>{value || pending}</p>
                </section>
              ))}
              <button type="button" className="rx-link" onClick={() => onOpenDeep(quick.code)}>
                {isVi ? `Mở hồ sơ kiểm chứng đầy đủ (${quick.code})` : `Open the full verification record (${quick.code})`}
              </button>
            </>
          )}
          {panel === 'responses' && (
            <section>
              <h2>{isVi ? 'Phản hồi đã ghi nhận' : 'Recorded responses'}</h2>
              <p className={quick.responses ? undefined : 'rx-pending'}>{quick.responses || pending}</p>
            </section>
          )}
          {panel === 'tracking' && (
            <section>
              <h2>{isVi ? 'Kiến nghị liên quan' : 'Related petitions'}</h2>
              <ul className="rx-petitions">
                {petitions.map((p) => (
                  <li key={p.id}>
                    <strong>{isVi ? p.viName : p.enName}</strong>
                    <span>{isVi ? p.statusVi : p.statusEn}</span>
                  </li>
                ))}
              </ul>
              {nextStage && (
                <p>
                  {isVi
                    ? `Bước kế tiếp trong lộ trình: ${nextStage.titleVi} (${nextStage.dateVi}).`
                    : `Next step on the timeline: ${nextStage.titleEn} (${nextStage.dateEn}).`}
                </p>
              )}
            </section>
          )}
        </div>
      </div>
    </article>
  );
}
