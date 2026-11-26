import React from 'react';

/**
 * Clean-room inline rich-text renderer (no innerHTML / XSS-safe).
 * Formats @handles, **bold**, and `inline code` into tactile Pop-Clay spans.
 */
export default function RichText({ text }) {
  const input = String(text || '');
  const tokenRe = /(@[a-zA-Z0-9_-]+|\*\*[^*]+\*\*|`[^`]+`)/g;
  const parts = input.split(tokenRe);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('@') && part.length > 1) {
      return (
        <span key={idx} className="mention-pill">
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
