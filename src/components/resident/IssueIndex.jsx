import React, { useState } from 'react';
import { getQuickRead, listQuickReads } from '../../utils/quickRead.js';
import IssueCard from './IssueCard.jsx';
import IssueSearch from './IssueSearch.jsx';
import ModeSwitch from './ModeSwitch.jsx';

const FIRST_ROWS = 6;

export default function IssueIndex({ lang, issueGroups, topicId, linkClosed, onTopicChange, onOpenIssue, onOpenDeep, onNavigateTab }) {
  const isVi = lang === 'vi';
  const [shown, setShown] = useState(FIRST_ROWS);
  const inTopic = issueGroups.items.filter((it) => !topicId || it.rightId === topicId);
  const quickReads = listQuickReads(inTopic, lang);
  const others = inTopic.filter((it) => !getQuickRead(it, lang));

  const pick = (id) => {
    setShown(FIRST_ROWS);
    onTopicChange(id);
  };

  return (
    <div id="sec-reports" className="rx-page" data-testid="issue-index">
      <header className="rx-head rx-head-row">
        <h1>{isVi ? 'Các việc cần làm rõ' : 'Matters needing clarification'}</h1>
        <ModeSwitch lang={lang} mode="quick" onNavigateTab={onNavigateTab} />
      </header>

      {linkClosed && (
        <p className="rx-panel" role="status" data-testid="link-closed">
          {isVi
            ? 'Liên kết này không có bản đọc nhanh. Bạn có thể chọn một việc bên dưới.'
            : 'This link has no quick read. You can pick a matter below.'}
        </p>
      )}

      <div className="rx-chips rx-filter" role="group" aria-label={isVi ? 'Lọc theo chủ đề' : 'Filter by topic'}>
        <button type="button" className={`soft-chip ${!topicId ? 'active' : ''}`} aria-pressed={!topicId} onClick={() => pick(null)}>
          {isVi ? 'Tất cả' : 'All'}
        </button>
        {issueGroups.groups.map((g) => (
          <button
            key={g.id}
            type="button"
            className={`soft-chip ${topicId === g.id ? 'active' : ''}`}
            aria-pressed={topicId === g.id}
            data-topic-id={g.id}
            onClick={() => pick(g.id)}
          >
            {isVi ? g.shortVi : g.shortEn}
          </button>
        ))}
      </div>

      {quickReads.length > 0 && (
        <div className="rx-list">
          {quickReads.map((quick) => (
            <IssueCard key={quick.code} lang={lang} quick={quick} onOpen={onOpenIssue} />
          ))}
        </div>
      )}

      {topicId && (
        <div>
          <button type="button" className="btn btn-outline" data-testid="open-topic-report" onClick={() => onNavigateTab('reports', topicId)}>
            {isVi ? 'Mở báo cáo đầy đủ của chủ đề này' : 'Open the full report for this topic'}
          </button>
        </div>
      )}

      <IssueSearch lang={lang} items={issueGroups.items} onOpenIssue={onOpenIssue} onOpenDeep={onOpenDeep} />

      {others.length > 0 && (
        <section aria-labelledby="rx-others">
          <h2 id="rx-others">
            {isVi ? `${others.length} hồ sơ chưa có bản đọc nhanh` : `${others.length} records without a quick read yet`}
          </h2>
          <ul className="rx-rows">
            {others.slice(0, shown).map((it) => (
              <li key={it.code}>
                <button type="button" onClick={() => onOpenDeep(it.code)}>
                  <span lang={isVi || it.titleEn ? undefined : 'vi'}>{isVi ? it.title : it.titleEn || it.title}</span>
                  <small>{isVi ? 'Hồ sơ đầy đủ' : 'Full record'}</small>
                </button>
              </li>
            ))}
          </ul>
          {others.length > shown && (
            <button type="button" className="rx-link" onClick={() => setShown((n) => n + 12)}>
              {isVi ? 'Xem thêm hồ sơ' : 'Show more records'}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
