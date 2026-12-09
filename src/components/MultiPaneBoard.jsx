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
import PaneVideoChat from './PaneVideoChat';
import { SearchPane, ReaderPane, AudioPane, DocPane, CodePane, HelperBar, searchQueryOf } from './PaneTypes';
import { extractYouTubeId, normalizeWebAddress } from '../lib/web-address.js';
import { layoutPanes, phoneDeckHeight, MAX_PANES } from '../lib/pane-layout';
import { checkFrame, suggestSplit, splitBoard, removePane, updateThread,
  closeRemoteSession, fetchRemoteStatus, openRemoteSession } from '../lib/api';

const ROLE_LABELS = {
  search: 'Search',
  browser: 'Browser',
  prices: 'Price checker',
  reviews: 'Review reader',
  video: 'Video',
  reader: 'Reader',
  audio: 'Audio',
  doc: 'Document',
  code: 'Code',
  'video-call': 'Hop Call',
  facetime: 'Hop Call', // legacy pane role name
};

function kindOf(thread) {
  if (searchQueryOf(thread)) return 'search';
  return thread?.paneRole || (thread?.specimenId === 'youtube-live' ? 'video' : 'browser');
}

function roleOf(thread) {
  const k = thread?.paneRole || kindOf(thread);
  return ROLE_LABELS[k] || k || 'Board';
}

const ADDABLE = [
  ['search', 'Search'],
  ['browser', 'Browser'],
  ['video-call', 'Hop Call'],
  ['reader', 'Reader'],
  ['audio', 'Audio'],
  ['doc', 'Document'],
  ['code', 'Code'],
  ['prices', 'Price checker'],
  ['reviews', 'Review reader'],
];
const HELPER_KINDS = new Set(['search', 'browser', 'prices', 'reviews', 'reader', 'video']);

function PaneContent({ thread, active, remoteConfigured, onNavigate }) {
  const url = normalizeWebAddress(thread.contextUrl || thread.browser?.url);
  const youtubeId = extractYouTubeId(url);
  const [draft, setDraft] = useState(url);
  const [frame, setFrame] = useState(null);
  const [remote, setRemote] = useState(null);
  const [remoteError, setRemoteError] = useState('');
  const [navigationError, setNavigationError] = useState('');
  const [opening, setOpening] = useState(false);
  const remoteRef = useRef(null);
  const mounted = useRef(false);
  const embeddedUrl = frame?.finalUrl || url;
  const ownOrigin = embeddedUrl && new URL(embeddedUrl).origin === window.location.origin;
  const blocked = frame && (!frame.embeddable || ownOrigin);
  const autoStarted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (remoteRef.current) closeRemoteSession(remoteRef.current.sessionId);
    };
  }, []);

  useEffect(() => {
    if (!url || youtubeId) return undefined;
    let live = true;
    checkFrame(url)
      .then((result) => { if (live) setFrame(result); })
      .catch((error) => {
        if (live) setFrame({ embeddable: false, reason: error.message, rejected: [400, 403].includes(error.status) });
      });
    return () => { live = false; };
  }, [url, youtubeId]);

  const startRemote = React.useCallback(async () => {
    setRemoteError('');
    setOpening(true);
    try {
      const session = await openRemoteSession(url);
      if (!mounted.current) {
        await closeRemoteSession(session.sessionId);
        return;
      }
      remoteRef.current = session;
      setRemote(session);
    } catch (error) {
      if (mounted.current) setRemoteError(error.message);
    } finally {
      if (mounted.current) setOpening(false);
    }
  }, [url]);

  useEffect(() => {
    if (blocked && !frame.rejected && remoteConfigured && active && !autoStarted.current) {
      autoStarted.current = true;
      startRemote();
    }
  }, [blocked, frame, remoteConfigured, active, startRemote]);

  useEffect(() => {
    if (!remote) return undefined;
    const timeout = setTimeout(() => {
      remoteRef.current = null;
      closeRemoteSession(remote.sessionId);
      setRemote(null);
      setRemoteError('The remote browser session expired. Reopen it to continue.');
    }, remote.expiresIn * 1000);
    return () => clearTimeout(timeout);
  }, [remote]);

  const navigate = async (event) => {
    event.preventDefault();
    const address = normalizeWebAddress(draft);
    setNavigationError('');
    if (!address) {
      setNavigationError('Enter a website address, such as example.com.');
      return;
    }
    if (address === url) return;
    try {
      await onNavigate(thread.id, address);
    } catch (error) {
      setNavigationError(error.message);
    }
  };

  return (
    <div className="pane-browser">
      <form className="pane-browser__address" onSubmit={navigate}>
        <input value={draft} onChange={(event) => setDraft(event.target.value)} aria-label={`Address for ${thread.title}`} placeholder="Enter a website address" />
        <button className="btn btn-sm" type="submit">Go</button>
        {url && <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-sm" aria-label="Open page in new tab"><ExternalLink size={13} /></a>}
      </form>
      {navigationError && <p role="alert" className="panes-blocked">{navigationError}</p>}
      {!url ? (
        <div className="panes-brief"><strong>{thread.title}</strong><p>{thread.body || 'Enter an address above to open a page.'}</p></div>
      ) : youtubeId ? (
        <iframe credentialless="" className="panes-frame" src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`} title={`YouTube video in ${thread.title}`} allow="encrypted-media; picture-in-picture" allowFullScreen />
      ) : !frame ? (
        <div className="panes-loading" role="status"><ScanLine size={16} /> Checking page…</div>
      ) : remote ? (
        <iframe credentialless="" className="panes-frame" src={remote.viewUrl} title={`Remote browser for ${thread.title}`} referrerPolicy="no-referrer" />
      ) : blocked ? (
        <div className="panes-blocked" role="status" aria-live="polite">
          <AlertTriangle size={16} />
          <strong>{frame.title || url}</strong>
          <p className="panes-blocked__reason">
            {opening
              ? 'Starting remote browser…'
              : remoteError
              || frame.reason
              || (frame.rejected ? 'This address cannot be opened here.' : 'This page does not allow in-pane display.')}
          </p>
          {frame.header ? <p className="panes-blocked__detail">Blocked by: <code>{frame.header}</code></p> : null}
          <div className="panes-blocked__actions">
            {!frame.rejected && <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-primary"><ExternalLink size={13} /> Open in a new tab</a>}
            {remoteConfigured && !frame.rejected && !opening && <button type="button" className="btn btn-sm" onClick={startRemote}>Open remote browser</button>}
          </div>
          {frame.status ? <p className="panes-blocked__detail">Frame check: HTTP {frame.status}{frame.finalUrl && frame.finalUrl !== url ? ` → ${frame.finalUrl}` : ''}</p> : null}
        </div>
      ) : (
        <iframe credentialless="" className="panes-frame" src={embeddedUrl} title={frame.title || thread.title} referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-presentation" allowFullScreen />
      )}
    </div>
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
  onOpenStudy,
  lobby,
  signedIn,
}) {
  const byId = useMemo(() => new Map(threads.map((t) => [t.id, t])), [threads]);
  const clicked = byId.get(rootId);
  const root = byId.get(clicked?.paneOf) || clicked;
  const group = useMemo(() => {
    if (!root) return [];
    return [root, ...threads.filter((t) => t.paneOf === root.id).sort((a, b) => (a.paneIndex || 0) - (b.paneIndex || 0))];
  }, [threads, root]);

  const stageRef = useRef(null);
  const [size, setSize] = useState({ w: 1200, h: 700 });
  const [mode, setMode] = useState('front');
  const [focus, setFocus] = useState(() => Math.max(0, group.findIndex((thread) => thread.id === rootId)));
  const [text, setText] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [reason, setReason] = useState('');
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [remoteConfigured, setRemoteConfigured] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const measure = () => {
      const bounds = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      setSize({
        w: Math.max(1, bounds.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)),
        h: Math.max(240, el.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)),
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (focus > group.length - 1) setFocus(0);
  }, [group.length, focus]);

  useEffect(() => {
    let live = true;
    fetchRemoteStatus().then(({ configured }) => {
      if (live) setRemoteConfigured(configured);
    }).catch(() => {});
    return () => { live = false; };
  }, []);

  const navigate = async (id, contextUrl) => {
    const { board } = await updateThread(id, { contextUrl });
    onBoardChange?.(board);
  };

  const phone = size.w > 0 && size.w < 700 && mode !== 'all' && group.length > 1;
  const stageHeight = phone ? phoneDeckHeight(group.length, size.w) : size.h;
  const boxes = useMemo(
    () => layoutPanes(group.length, size.w, Math.max(size.h, stageHeight), focus, mode),
    [group.length, size.w, size.h, stageHeight, focus, mode]
  );
  const remaining = Math.max(0, MAX_PANES - group.length);
  const reports = (root?.messages || []).filter((m) => m.author?.role === 'AI helper');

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

  const handleAdd = async (newPanes) => {
    if (!root || !newPanes.length || busy || !remaining) return;
    setBusy(true);
    setError('');
    try {
      const panes = newPanes.slice(0, remaining);
      const res = await splitBoard(root.id, panes);
      onBoardChange?.(res.board);
      setFocus(group.length);
      setSuggestions([]);
      setPicked([]);
      setReason('');
      setText('');
      const opened = res.panes?.length ?? panes.length;
      onNotice?.(
        res.notice
          ? res.notice
          : `Added ${opened} pane${opened === 1 ? '' : 's'} to this board.`,
      );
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
            <select
              className="btn btn-sm panes-add"
              value=""
              disabled={busy || !remaining}
              aria-label="Add a pane"
              onChange={(e) => {
                const role = e.target.value;
                if (!role) return;
                const label = ADDABLE.find(([r]) => r === role)?.[1] || 'Pane';
                const topic = root.title || 'this';
                handleAdd([role === 'search' ? { role: 'search', title: `Search · ${topic}` } : { role, title: role === 'video-call' ? 'Hop Call' : `${label} · ${topic}` }]);
              }}
            >
              <option value="">+ Add pane</option>
              {ADDABLE.map(([r, label]) => <option key={r} value={r}>{label}</option>)}
            </select>
            <button type="button" className="btn btn-sm" onClick={onOpenStudy}>Study Room</button>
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
            <button type="button" className="btn btn-sm btn-primary" disabled={busy || !picked.length || !remaining} onClick={() => handleAdd(picked.map((i) => suggestions[i]).filter(Boolean))}>
              <Plus size={12} /> Add {Math.min(picked.length, remaining)} pane{Math.min(picked.length, remaining) === 1 ? '' : 's'}
            </button>
          </div>
        )}
        {reason && !suggestions.length && <p className="panes-reason">{reason}</p>}
        {error && <p className="form-status form-status--error" role="alert">{error}</p>}

        {reports.length > 0 && (
          <details className="panes-reports">
            <summary>Helper reports ({reports.length})</summary>
            {reports.slice(-6).reverse().map((m) => <p key={m.id}>{m.body}</p>)}
          </details>
        )}
        <div ref={stageRef} className="panes-stage-wrap">
          <div
            className={`panes-stage ${mode === 'all' ? 'panes-stage--wall' : ''}`}
            style={{ height: stageHeight }}
            onClick={(e) => {
              // Chrome can drop clicks on tilted panes that hold iframes; the click then lands
              // on the stage. Find the pane under the pointer and bring it forward.
              if (e.target !== e.currentTarget) return;
              const r = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - r.left;
              const y = e.clientY - r.top;
              let hit = -1;
              boxes.forEach((b, i) => {
                if (group[i] && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h && (hit < 0 || b.z > boxes[hit].z)) hit = i;
              });
              if (hit >= 0) setFocus(hit);
            }}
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
                    // The focused pane lies flat with no 3D transform: Chrome mis-hit-tests clicks inside tilted panes that hold iframes.
                    transform: box.rotateY && i !== focus ? `perspective(900px) rotateY(${box.rotateY}deg)` : 'none',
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
                    {(() => {
                      const kind = kindOf(thread);
                      if (kind === 'facetime' || kind === 'video-call') return <PaneVideoChat lobby={lobby} signedIn={signedIn} />;
                      if (kind === 'search') return <SearchPane thread={thread} onOpenResult={(r) => handleAdd([{ role: r.kind === 'video' ? 'video' : r.kind === 'audio' ? 'audio' : 'browser', url: r.url, title: r.title }])} />;
                      if (kind === 'reader') return <ReaderPane thread={thread} />;
                      if (kind === 'audio') return <AudioPane thread={thread} />;
                      if (kind === 'doc') return <DocPane thread={thread} reports={reports} />;
                      if (kind === 'code') return <CodePane thread={thread} />;
                      return <PaneContent key={thread.contextUrl || thread.browser?.url || ''} thread={thread} active={i === focus} remoteConfigured={remoteConfigured} onNavigate={navigate} />;
                    })()}
                    {!isRoot && HELPER_KINDS.has(kindOf(thread)) && <HelperBar thread={thread} onBoardChange={onBoardChange} />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <p className="panes-footnote">
          Click any pane to bring it forward. Suggested panes are added only after you approve them.
        </p>
      </div>
    </NativeDialog>
  );
}
