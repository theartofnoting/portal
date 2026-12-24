import React from 'react';
import { parseRichBlocks, tokenizeRichInline } from './portalLogic.js';

export function RichInline({ text, onCodeRef, knownCodes = null }) {
  if (!text) return null;
  const tokens = tokenizeRichInline(text, {
    enableCodeLinks: Boolean(onCodeRef),
    knownCodes
  });

  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.type === 'strong') {
          return <strong key={idx}>{tok.text}</strong>;
        }
        if (tok.type === 'em') {
          return <em key={idx}>{tok.text}</em>;
        }
        if (tok.type === 'link') {
          if (onCodeRef) {
            return (
              <button
                key={idx}
                type="button"
                className="inline-code-link"
                onClick={(e) => {
                  e.stopPropagation();
                  onCodeRef(tok.targetCode);
                }}
                title={tok.targetCode}
              >
                {tok.label}
              </button>
            );
          }
          return <code key={idx}>{tok.label}</code>;
        }
        if (tok.type === 'codeLink') {
          return (
            <button
              key={idx}
              type="button"
              className="inline-code-link"
              onClick={(e) => {
                e.stopPropagation();
                onCodeRef(tok.targetCode);
              }}
              title={tok.targetCode}
            >
              {tok.label}
            </button>
          );
        }
        return <React.Fragment key={idx}>{tok.text}</React.Fragment>;
      })}
    </>
  );
}

export default function RichText({ text, className = 'rich-text', onCodeRef, knownCodes = null }) {
  if (!text) return null;
  const blocks = parseRichBlocks(text);

  return (
    <div className={className}>
      {blocks.map((block, idx) =>
        block.type === 'ul' ? (
          <ul key={idx} className="rich-list">
            {block.items.map((item, j) => (
              <li key={j}>
                <RichInline text={item} onCodeRef={onCodeRef} knownCodes={knownCodes} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={idx}>
            <RichInline text={block.text} onCodeRef={onCodeRef} knownCodes={knownCodes} />
          </p>
        )
      )}
    </div>
  );
}
