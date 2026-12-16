import React from 'react';

const INLINE_TOKEN_RE = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(#[a-zA-Z0-9_-]+\))/g;
const ISSUE_CODE_RE = /\b((?:QT|HN|CQ|HS|BT|DT|PB|VH|NH|TH|AT|NS)\d{2}[A-C]?)\b/g;

export function RichInline({ text, onCodeRef }) {
  if (!text) return null;
  const parts = String(text).split(INLINE_TOKEN_RE);

  const renderPlainWithCodeLinks = (segment, keyPrefix) => {
    if (!onCodeRef) {
      return <React.Fragment key={keyPrefix}>{segment}</React.Fragment>;
    }
    const subParts = segment.split(ISSUE_CODE_RE);
    return (
      <React.Fragment key={keyPrefix}>
        {subParts.map((sub, j) => {
          if (!sub) return null;
          if (j % 2 === 1) {
            const targetCode = sub.toUpperCase();
            return (
              <button
                key={`${keyPrefix}-code-${j}`}
                type="button"
                className="inline-code-link"
                onClick={(e) => {
                  e.stopPropagation();
                  onCodeRef(targetCode);
                }}
                title={targetCode}
              >
                {sub}
              </button>
            );
          }
          return <React.Fragment key={`${keyPrefix}-txt-${j}`}>{sub}</React.Fragment>;
        })}
      </React.Fragment>
    );
  };

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;

        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return <strong key={idx}>{part.slice(2, -2)}</strong>;
        }

        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return <em key={idx}>{part.slice(1, -1)}</em>;
        }

        const linkMatch = part.match(/^\[([^\]]+)\]\(#([a-zA-Z0-9_-]+)\)$/);
        if (linkMatch) {
          const label = linkMatch[1];
          const targetCode = linkMatch[2].toUpperCase();
          if (onCodeRef) {
            return (
              <button
                key={idx}
                type="button"
                className="inline-code-link"
                onClick={(e) => {
                  e.stopPropagation();
                  onCodeRef(targetCode);
                }}
                title={targetCode}
              >
                {label}
              </button>
            );
          }
          return <code key={idx}>{label}</code>;
        }

        return renderPlainWithCodeLinks(part, idx);
      })}
    </>
  );
}

export default function RichText({ text, className = 'rich-text', onCodeRef }) {
  if (!text) return null;
  const rawLines = String(text).split('\n');
  const blocks = [];
  let listBuffer = [];

  const flushList = () => {
    if (listBuffer.length > 0) {
      blocks.push({ type: 'ul', items: listBuffer });
      listBuffer = [];
    }
  };

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      continue;
    }
    if (trimmed.startsWith('- ')) {
      listBuffer.push(trimmed.slice(2).trim());
    } else {
      flushList();
      blocks.push({ type: 'p', text: trimmed });
    }
  }
  flushList();

  return (
    <div className={className}>
      {blocks.map((block, idx) =>
        block.type === 'ul' ? (
          <ul key={idx} className="rich-list">
            {block.items.map((item, j) => (
              <li key={j}>
                <RichInline text={item} onCodeRef={onCodeRef} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={idx}>
            <RichInline text={block.text} onCodeRef={onCodeRef} />
          </p>
        )
      )}
    </div>
  );
}
