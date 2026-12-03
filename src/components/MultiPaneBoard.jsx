import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Layers,
  LayoutGrid,
  Monitor,
  Sparkles,
  Globe,
  ExternalLink,
  Check,
  Plus,
  AlertTriangle,
  ScanLine,
} from 'lucide-react';
import NativeDialog from './NativeDialog';
import { layoutPanes, phoneDeckHeight, MAX_PANES } from '../lib/pane-layout';
import { checkFrame, suggestSplit, splitBoard, removePane } from '../lib/api';

const ROLE_LABELS = {
  browser: 'Browser',
  prices: 'Price checker',
  reviews: 'Review reader',
  video: 'Video',
  reader: 'Reader',
  audio: 'Audio',
  doc: 'Document',
  code: 'Code',
  facetime: 'FaceTime',
};

function roleOf(thread) {
  return ROLE_LABELS[thread?.paneRole] || thread?.paneRole || 'Board';
}

function safeHttpUrl(raw) {
  const value = String(raw || '').trim();
  return /^https?:\/\//i.test(value) ? value : '';
}

function PaneContent({ thread, frame }) {
  const url = safeHttpUrl(thread.contextUrl || thread.browser?.url);
  if (!url) {
    return (
      <div className="panes-brief">
        <span className="mono-tag mono-tag--cobalt">HELPER BRIEF</span>
        <strong>{thread.title}</strong>
        <p>{thread.body || 'This helper is ready for a task.'}</p>
        <span className="panes-brief__hint">Open the box to run its tools.</span>
      </div>
    );
  }
  if (!frame) {
    return (
      <div className="panes-loading">
        <ScanLine size={16} /> Checking if this page can live inside a pane…
      </div>
    );
  }
  if (!frame.embeddable) {
    return (
      <div className="panes-blocked">
        <AlertTriangle size={16} />
        <strong>{frame.title || url}</strong>
        <p>{frame.reason || 'This site does not allow being shown inside another page.'}</p>
        <a href={url} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
          <ExternalLink size={12} /> Open in a new tab
        </a>
      </div>
    );
  }
  return (
    <iframe
      className="panes-frame"
      src={frame.finalUrl || url}
      title={frame.title || thread.title || 'Live pane'}
      credentialless=""
      referrerPolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
    />
  );
}

/**
 * A board split into up to 15 panes. The layout is a pure function of the pane
 * count and stage size; this component only renders it and owns the approval
 * gate — nothing is added to the board until the owner presses Add panes.
 */
export default function MultiPaneBoard({
  threads = [],
  rootId,
  onClose,
  onBoardChange,
  onNotice,
}) {
  const byId = useMemo(() => new Map(threads.map((t) => [t.id, t])), [threads]);
  const root = byId.get(rootId) || threads[0];
  const group = useMemo(() => {
    if (!root) return [];
    return [root, ...threads.filter((t) => t.paneOf === root.id).sort((a, b) => (a.paneIndex || 0) - (b.paneIndex || 0))];
  }, [threads, root]);

  const stageRef = useRef(null);
  const [size, setSize] = useState({ w: 1200, h: 700 });
  const [mode, setMode] = useState('front');
  const [focus, setFocus] = useState(0);
  const [text, setText] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [reason, setReason] = useState('');
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [frames, setFrames] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const measure = () => setSize({ w: el.clientWidth || 1200, h: el.clientHeight || 700 });
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (focus > group.length - 1) setFocus(0);
  }, [group.length, focus]);

  const urls = useMemo(
    () => group.map((t) => safeHttpUrl(t.contextUrl || t.browser?.url)).filter(Boolean),
    [group]
  );
  useEffect(() => {
    let live = true;
    urls.forEach((url) => {
      if (frames[url]) return;
      checkFrame(url)
        .then((frame) => { if (live) setFrames((prev) => ({ ...prev, [url]: frame })); })
        .catch(() => { if (live) setFrames((prev) => ({ ...prev, [url]: { embeddable: false, title: url } })); });
    });
    return () => { live = false; };
  }, [urls.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps

  const boxes = useMemo(
    () => layoutPanes(group.length, size.w, size.h, focus, mode),
    [group.length, size.w, size.h, focus, mode]
  );
  const stageHeight = size.w < 700 && mode !== 'all' ? phoneDeckHeight(group.length, size.w, size.h) : size.h;
  const remaining = Math.max(0, MAX_PANES - group.length);

  const togglePicked = (i) =>
    setPicked((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));

  const handleSuggest = async (e) => {
    e?.preventDefault?.();
    if (!root || !text.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await suggestSplit({ threadId: root.id, text });
      setSuggestions(res.suggestions || []);
      setReason(res.reason || '');
      setPicked((res.suggestions || []).map((_, i) => i));
    } catch (err) {
      setError(err.message || 'Could not suggest panes. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = async () => {
    if (!root || !picked.length || busy) return;
    setBusy(true);
    setError('');
    try {
      const panes = picked.map((i) => suggestions[i]).filter(Boolean).slice(0, remaining);
      const res = await splitBoard(root.id, panes);
      onBoardChange?.(res.board);
      setSuggestions([]);
      setPicked([]);
      setReason('');
      setText('');
      onNotice?.(`Added ${panes.length} pane${panes.length === 1 ? '' : 's'} to this board.`);
    } catch (err) {
      setError(err.message || 'The panes were not added. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleMerge = async (thread) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await removePane(thread.id);
      onBoardChange?.(res.board);
      onNotice?.(`Merged ${roleOf(thread)} back into the board.`);
    } catch (err) {
      setError(err.message || 'Could not merge that pane.');
    } finally {
      setBusy(false);
    }
  };

  if (!root) return null;

  return (
    <NativeDialog label="Split board" onClose={onClose} className="modal-backdrop panes-dialog">
      <div className="panes-shell">
        <header className="panes-topbar">
          <div className="panes-topbar__id">
            <span className="mono-tag mono-tag--cobalt"><Layers size={12} /> SPLIT BOARD</span>
            <h2>{root.title}</h2>
            <span className="mono-tag">{group.length}/{MAX_PANES} panes</span>
          </div>
          <div className="panes-topbar__tools" role="group" aria-label="Pane view">
            <button type="button" className={`btn btn-sm ${mode === 'front' ? 'btn-ink' : ''}`} aria-pressed={mode === 'front'} onClick={() => setMode('front')}>
              <Monitor size={12} /> Front
            </button>
            <button type="button" className={`btn btn-sm ${mode === 'all' ? 'btn-ink' : ''}`} aria-pressed={mode === 'all'} onClick={() => setMode('all')}>
              <LayoutGrid size={12} /> All
            </button>
            <button type="button" className="btn btn-sm panes-close" onClick={onClose} aria-label="Close split board">
              <X size={15} />
            </button>
          </div>
        </header>

        <form className="panes-suggest" onSubmit={handleSuggest}>
          <input
            className="field-input panes-suggest__input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. compare prices for AirPods Pro and read reviews"
            aria-label="What should the helpers open?"
            data-autofocus
          />
          <button type="submit" className="btn btn-sm btn-primary" disabled={busy || !text.trim() || !remaining}>
            <Sparkles size={12} /> {busy ? 'Thinking…' : 'Suggest panes'}
          </button>
        </form>

        {suggestions.length > 0 && (
          <div className="panes-approvals" role="group" aria-label="Approve suggested panes">
            <div className="panes-approvals__head">
              <strong>Approve helpers</strong>
              <span className="mono-tag">{picked.length} selected · {remaining} free</span>
            </div>
            <div className="panes-approvals__list">
              {suggestions.map((s, i) => (
                <button
                  key={`${s.role}-${i}`}
                  type="button"
                  className={`panes-suggestion ${picked.includes(i) ? 'panes-suggestion--on' : ''}`}
                  aria-pressed={picked.includes(i)}
                  onClick={() => togglePicked(i)}
                >
                  <span className="panes-suggestion__check">{picked.includes(i) ? <Check size={12} /> : null}</span>
                  <span className="panes-suggestion__body">
                    <strong>{s.title}</strong>
                    <em>{s.task}</em>
                  </span>
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-sm btn-primary" disabled={busy || !picked.length || !remaining} onClick={handleAdd}>
              <Plus size={12} /> Add {Math.min(picked.length, remaining)} pane{Math.min(picked.length, remaining) === 1 ? '' : 's'}
            </button>
          </div>
        )}
        {reason && !suggestions.length && <p className="panes-reason">{reason}</p>}
        {error && <p className="form-status form-status--error" role="alert">{error}</p>}

        <div className="panes-stage-wrap">
          <div
            ref={stageRef}
            className={`panes-stage ${mode === 'all' ? 'panes-stage--wall' : ''}`}
            style={{ height: stageHeight }}
          >
            {boxes.map((box, i) => {
              const thread = group[i];
              if (!thread) return null;
              const isRoot = !thread.paneOf;
              return (
                <div
                  key={thread.id}
                  className={`panes-pane panes-pane--${box.tier} ${i === focus ? 'panes-pane--focus' : ''}`}
                  style={{
                    left: box.x,
                    top: box.y,
                    width: box.w,
                    height: box.h,
                    zIndex: box.z,
                    opacity: box.opacity,
                    transform: `perspective(900px) rotateY(${box.rotateY}deg)`,
                    '--panes-delay': `${i * 55}ms`,
                  }}
                  onClick={() => setFocus(i)}
                >
                  <div className="panes-pane__bar">
                    <button type="button" className="panes-pane__title" onClick={() => setFocus(i)} title="Bring this pane to the front">
                      {isRoot ? <Globe size={12} /> : <Layers size={12} />}
                      <span>{thread.title}</span>
                    </button>
                    <span className="mono-tag">{roleOf(thread)}</span>
                    {!isRoot && (
                      <button
                        type="button"
                        className="panes-pane__merge"
                        disabled={busy}
                        onClick={(e) => { e.stopPropagation(); handleMerge(thread); }}
                        title="Merge this pane back into the board"
                        aria-label={`Merge ${thread.title}`}
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  <div className="panes-pane__content">
                    <PaneContent thread={thread} frame={frames[safeHttpUrl(thread.contextUrl || thread.browser?.url)]} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <p className="panes-footnote">
          Click any pane to bring it forward. Suggestions are only added after you approve them. Nothing here runs on a site that blocks framing.
        </p>
      </div>
    </NativeDialog>
  );
}
