import React from 'react';

/**
 * Clean-room inline rich-text renderer (no innerHTML / XSS-safe).
 * Makes @handles clickable profile links when onSelectHandle is provided.
 */
export default function RichText({ text, onSelectHandle }) {
  const input = String(text || '');
  const tokenRe = /(@[a-zA-Z0-9_-]+|\*\*[^*]+\*\*|`[^`]+`)/g;
  const parts = input.split(tokenRe);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('@') && part.length > 1) {
      const handle = part.slice(1);
      if (onSelectHandle) {
        return (
          <button
            key={idx}
            type="button"
            className="mention mention--clickable"
            onClick={(ev) => {
              ev.stopPropagation();
              onSelectHandle(handle);
            }}
            title={`View @${handle}'s profile`}
          >
            {part}
          </button>
        );
      }
      return (
        <span key={idx} className="mention">
          {part}
        </span>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className="inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}
