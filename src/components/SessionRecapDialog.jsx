import React, { useMemo, useState } from 'react';
import { CheckCircle2, Copy, Download, ListChecks, Sparkles } from 'lucide-react';
import NativeDialog from './NativeDialog';
import { buildSessionRecap, recapMarkdown } from '../lib/desk-recap';

/**
 * Session recap: what this room actually finished, ranked by work — sources
 * pinned, notes saved, checklist steps done, real partners — never by time
 * spent or how often someone opened the page.
 *
 * Design rules: docs/research/legal-ethical-gamification.md §4.
 * No points, streaks or badges. Counts of real things, source attribution kept.
 */
export default function SessionRecapDialog({ room, completedSteps, onClose }) {
  const [copied, setCopied] = useState(false);
  const [announce, setAnnounce] = useState('');

  const recap = useMemo(
    () => buildSessionRecap({ room, completedSteps: completedSteps || {} }),
    [room, completedSteps],
  );
  const markdown = useMemo(() => recapMarkdown(recap), [recap]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setAnnounce('Recap copied as Markdown, with source links.');
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setAnnounce('Copy was blocked by the browser. Use Download instead.');
    }
  }

  function handleDownload() {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${recap.roomTitle.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'session'}-recap.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    setAnnounce('Recap downloaded as Markdown.');
  }

  return (
    <NativeDialog label="Session recap" onClose={onClose} className="modal-backdrop recap-dialog">
      <div className="recap-shell">
        <header className="recap-topbar">
          <div className="recap-topbar__id">
            <span className="mono-tag mono-tag--cobalt"><ListChecks size={12} /> SESSION RECAP</span>
            <h2>{recap.roomTitle}</h2>
          </div>
          <div className="recap-topbar__tools" role="group" aria-label="Recap tools">
            <button type="button" className="btn btn-sm" onClick={() => void handleCopy()}>
              {copied ? <CheckCircle2 size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button type="button" className="btn btn-sm" onClick={handleDownload}>
              <Download size={13} aria-hidden="true" /> Download
            </button>
            <button type="button" className="btn btn-sm" onClick={onClose}>Close</button>
          </div>
        </header>

        <p className="sr-only" role="status" aria-live="polite">{announce}</p>

        <div className="recap-body">
          <section aria-labelledby="recap-finished-label">
            <h3 id="recap-finished-label" className="recap-heading">Finished this session</h3>
            {recap.finished.length === 0 ? (
              <p className="recap-empty">
                Nothing saved yet. Watch something, pin a source, or ask the study coach and save the
                answer — this recap fills in from what you actually keep.
              </p>
            ) : (
              <ul className="recap-counts">
                {recap.finished.map((item) => (
                  <li key={item.label}>
                    <strong>{item.count}</strong>
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="recap-checklist-label">
            <h3 id="recap-checklist-label" className="recap-heading">Study checklist</h3>
            <ul className="recap-checklist">
              {recap.checklist.map((step) => (
                <li key={step.key} className={step.done ? 'recap-check recap-check--done' : 'recap-check'}>
                  <CheckCircle2 size={13} aria-hidden="true" />
                  <span>{step.label}</span>
                  <em>{step.done ? 'Done' : 'Not yet'}</em>
                </li>
              ))}
            </ul>
          </section>

          {recap.sources.length > 0 && (
            <section aria-labelledby="recap-sources-label">
              <h3 id="recap-sources-label" className="recap-heading">Sources you kept</h3>
              <ul className="recap-sources">
                {recap.sources.map((s) => (
                  <li key={s.id}>
                    {s.url ? (
                      <a href={s.url} target="_blank" rel="noreferrer noopener">{s.title}</a>
                    ) : (
                      <span>{s.title} <em>(local source)</em></span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="recap-next">
            <Sparkles size={13} aria-hidden="true" />
            <span><strong>Next step:</strong> {recap.nextStep}</span>
          </p>
        </div>
      </div>
    </NativeDialog>
  );
}
