import React, { useId, useMemo, useState } from 'react';
import { getQuickRead } from '../../utils/quickRead.js';
import { searchIssues } from '../../utils/residentSearch.js';

const MAX_RESULTS = 6;

export default function IssueSearch({ lang, items, showQuickRead = true, onOpenIssue, onOpenDeep }) {
  const isVi = lang === 'vi';
  const [query, setQuery] = useState('');
  const inputId = useId();
  const results = useMemo(() => searchIssues(items, query), [items, query]);

  return (
    <section className="rx-panel rx-search">
      <label className="rx-search-label" htmlFor={inputId}>
        {isVi ? 'Bạn muốn hỏi về việc gì?' : 'What would you like to know about?'}
      </label>
      <input
        id={inputId}
        type="search"
        className="input-ctrl rx-search-input"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={isVi ? 'Gõ có dấu hoặc không dấu đều được' : 'Search in Vietnamese or English'}
        autoComplete="off"
      />
      <div aria-live="polite">
        {query.trim() !== '' && (
          <>
            <p className="rx-note" data-testid="search-count">
              {results.length > 0
                ? (isVi ? `${results.length} hồ sơ liên quan` : `${results.length} matching records`)
                : (isVi ? 'Không có hồ sơ nào khớp. Hãy thử từ khác ngắn hơn.' : 'No matching records. Try a shorter term.')}
            </p>
            <ul className="rx-rows">
              {results.slice(0, MAX_RESULTS).map((item) => {
                const quick = showQuickRead ? getQuickRead(item, lang) : null;
                return (
                  <li key={item.code}>
                    <button
                      type="button"
                      data-result-code={item.code}
                      onClick={() => (quick ? onOpenIssue(item.code) : onOpenDeep(item.code))}
                    >
                      <span lang={quick || isVi ? undefined : 'vi'}>{quick?.title || (isVi ? item.title : item.titleEn || item.title)}</span>
                      <small>
                        {quick ? (isVi ? 'Đọc nhanh' : 'Quick read') : (isVi ? 'Hồ sơ đầy đủ' : 'Full record')}
                      </small>
                    </button>
                  </li>
                );
              })}
            </ul>
            {results.length > MAX_RESULTS && (
              <button type="button" className="rx-link" onClick={() => onOpenDeep(query)}>
                {isVi ? 'Tìm trong kho kiểm chứng' : 'Search the verification archive'}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
