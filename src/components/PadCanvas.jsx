import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Link2,
  MessageSquare,
  MapPin,
  ArrowUpRight,
  Plus,
  Minus,
  Maximize2,
  X,
  CheckCircle2,
  Radio,
  Sparkles,
  Users,
  Cpu,
  Hand,
  ShieldAlert,
  Globe,
  FolderOpen,
  Mic,
  MicOff,
  Shuffle,
  Play,
  Terminal,
} from 'lucide-react';
import RichText from './RichText';

const CARD_W = 318;
const CARD_H = 266;

function cleanHost(url) {
  if (!url) return 'vm://open-hop';
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function shortHarness(id) {
  if (!id || id === 'open-hop-native') return 'native';
  return id.replace(/-ts$/, '');
}

function extractYouTubeId(rawUrl) {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
      if (m) return m[1];
    }
  } catch {
    // ignore malformed URL
  }
  return null;
}

function MiniBrowserPreview({ thread, onSelectHandle }) {
  const browser = thread.browser;
  const activeUrl = browser?.url || thread.contextUrl || '';
  const ytId = extractYouTubeId(activeUrl);

  if (thread.specimenId === 'tutorial-guide') {
    return (
      <div className="mini-page mini-page--tutorial">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--red">START HERE · 3 EASY STEPS</span>
        </div>
        <ol className="mini-steps">
          <li><strong>1</strong> Tap any box to open &amp; play</li>
          <li><strong>2</strong> Ask the AI inside any box</li>
          <li><strong>3</strong> Try Voice, Stranger 3+3 &amp; Profile</li>
        </ol>
      </div>
    );
  }

  if (ytId || thread.specimenId === 'youtube-live') {
    const thumbId = ytId || 'jfKfPfyJRdk';
    return (
      <div className="mini-page mini-page--youtube">
        <img
          src={`https://i.ytimg.com/vi/${thumbId}/hqdefault.jpg`}
          alt={browser?.title || thread.title}
          className="mini-yt-thumb"
          loading="lazy"
        />
        <span className="mini-yt-play" aria-hidden="true">
          <Play size={16} fill="currentColor" />
        </span>
        <span className="mini-yt-badge">YOUTUBE · CLICK TO WATCH</span>
      </div>
    );
  }

  if (thread.specimenId === 'hangout-demo' || thread.specimenId === 'browser-rail') {
    return (
      <div className="mini-page mini-page--hangout">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--sage">FREE VOICE</span>
          <span className="mini-pill mini-pill--cobalt">STRANGER 3+3</span>
          <span className="mini-pill mini-pill--violet">FACETIME · PRO</span>
        </div>
        <div className="mini-avatar-row">
          <span className="mini-avatar-chip" style={{ '--av': '#2563eb' }}>@maya</span>
          <span className="mini-avatar-chip" style={{ '--av': '#16a34a' }}>@devon</span>
          <span className="mini-avatar-chip" style={{ '--av': '#a855f7' }}>@aria</span>
        </div>
        <div className="mini-page__sub">
          Talk free with live avatars, match 3+3 boards with strangers, or preview Pro FaceTime.
        </div>
      </div>
    );
  }

  if (thread.specimenId === 'terminal-tab') {
    return (
      <div className="mini-page mini-page--terminal">
        <div className="mini-term-head">
          <Terminal size={11} /> <span>jsh · live browser shell</span>
        </div>
        <pre className="mini-term-code">{`$ ls\nREADME.md  notes.md\n$ echo "Open Hop ready"\nOpen Hop ready_`}</pre>
      </div>
    );
  }

  if (thread.specimenId === 'doordash-utility') {
    return (
      <div className="mini-page mini-page--food">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--red">GROUP CART UTILITY</span>
          <span className="mini-pill">$24.50</span>
        </div>
        <div className="mini-food-list">
          <div><span>Spicy Ramen</span><strong>$13.50</strong></div>
          <div><span>Crispy Tacos</span><strong>$6.50</strong></div>
          <div><span>Brown Sugar Boba</span><strong>$4.50</strong></div>
        </div>
      </div>
    );
  }

  if (thread.specimenId === 'inspo-board' || thread.specimenId === 'token-sheet') {
    const dots = ['#f5efe2', '#e03c31', '#2563eb', '#22c55e', '#a855f7', '#38bdf8'];
    return (
      <div className="mini-page mini-page--linen">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--cobalt">90s CLAY × ARCADE</span>
        </div>
        <div className="mini-swatches">
          {dots.map((hex) => (
            <span key={hex} className="mini-swatch" style={{ background: hex }} title={hex} />
          ))}
        </div>
        <div className="mini-page__sub">
          Click to copy palette hex codes, compare Light Clay vs Dark Arcade, or ask AI for vibes.
        </div>
      </div>
    );
  }

  if (thread.specimenId === 'study-coach') {
    return (
      <div className="mini-page mini-page--study">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--cobalt">STUDY UTILITY</span>
          <span className="mini-pill mini-pill--sage">QUIZ AI</span>
        </div>
        <div className="mini-check-list">
          <div className="mini-check-done">✓ Read chapter summary (5m)</div>
          <div className="mini-check-done">✓ Write 3 bullet takeaways</div>
          <div>○ Hit “Quiz Me” inside this box</div>
        </div>
      </div>
    );
  }

  if (thread.specimenId === 'ai-orchestrator') {
    return (
      <div className="mini-page mini-page--ai">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--violet">OPEN-SOURCE AI CREW</span>
        </div>
        <div className="mini-pipe-row">
          <span>OpenMOSS<br /><em>Planner</em></span>
          <span>→</span>
          <span>Muse<br /><em>Executor</em></span>
          <span>→</span>
          <span>Grok / Ollama<br /><em>Reviewer</em></span>
        </div>
        <div className="mini-page__sub">
          Free open-source agent pipeline — works now locally &amp; upgrades to Groq/Grok/Ollama.
        </div>
      </div>
    );
  }

  const hasLiveFetch =
    browser &&
    browser.url?.startsWith('http') &&
    (browser.snapshotId > 1 || (browser.refs?.length || 0) > 2);

  if (hasLiveFetch) {
    return (
      <div className="mini-page mini-page--live">
        <div className="mini-page__live-head">
          <span className="mini-pill mini-pill--cobalt">
            <Globe size={10} /> HTTP {browser.statusCode || 200} · SNAP #{browser.snapshotId || 1}
          </span>
          <span className="mini-pill">{(browser.refs || []).length} refs</span>
        </div>
        <div className="mini-page__h">{browser.title || thread.title}</div>
        <p className="mini-page__extract">
          {(browser.textPreview || browser.description || '').slice(0, 145)}
        </p>
      </div>
    );
  }

  if (thread.specimenId === 'lamp-hero') {
    return (
      <div className="mini-page mini-page--cream">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--sage">2700K DESK BRIDGE</span>
          <span className="mini-pill">SCREEN-AWARE AI</span>
        </div>
        <div className="mini-page__h">
          Agents have rooms. <em>Give one a desk.</em>
        </div>
        <div className="mini-page__sub">
          Open this box for live controls, real terminal commands, and screen-aware AI chat.
        </div>
      </div>
    );
  }

  if (thread.specimenId === 'memory-gate') {
    return (
      <div className="mini-page mini-page--sage">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--sage">SAFETY APPROVAL GATE</span>
        </div>
        <div className="mini-page__h">
          “Allow this bot to run a shell command?”
        </div>
        <div className="mini-page__sub">
          Pauses risky agent actions until a human clicks Allow or Deny.
        </div>
      </div>
    );
  }

  return (
    <div className="mini-page mini-page--cream">
      <div className="mini-page__tags">
        <span className="mini-pill mini-pill--cobalt">
          {activeUrl.startsWith('http') ? 'LIVE WEB DEMO' : 'INTERACTIVE DEMO'}
        </span>
      </div>
      <div className="mini-page__h">{thread.title}</div>
      <div className="mini-page__sub">
        <RichText
          text={
            thread.summary ||
            thread.messages?.[0]?.body ||
            'Click Open to explore this box, test the AI, or run commands.'
          }
          onSelectHandle={onSelectHandle}
        />
      </div>
    </div>
  );
}

/**
 * Computes an organic mind-map cubic Bezier path between two agentic computer cards,
 * anchoring cleanly on the side facing the partner card.
 */
function buildCurve(a, b) {
  const ax = (a.x ?? 0) + CARD_W / 2;
  const ay = (a.y ?? 0) + CARD_H / 2;
  const bx = (b.x ?? 0) + CARD_W / 2;
  const by = (b.y ?? 0) + CARD_H / 2;
  const dx = bx - ax;
  const dy = by - ay;

  let sx = ax;
  let sy = ay;
  let tx = bx;
  let ty = by;

  if (Math.abs(dx) >= Math.abs(dy) * 0.75) {
    sx = dx >= 0 ? a.x + CARD_W : a.x;
    tx = dx >= 0 ? b.x : b.x + CARD_W;
  } else {
    sy = dy >= 0 ? a.y + CARD_H : a.y;
    ty = dy >= 0 ? b.y : b.y + CARD_H;
  }

  const c1x = sx + (tx - sx) * 0.45;
  const c1y = sy;
  const c2x = tx - (tx - sx) * 0.45;
  const c2y = ty;

  const d = `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tx} ${ty}`;
  const mx = 0.125 * sx + 0.375 * c1x + 0.375 * c2x + 0.125 * tx;
  const my = 0.125 * sy + 0.375 * c1y + 0.375 * c2y + 0.125 * ty;

  return { d, sx, sy, tx, ty, mx, my };
}

export default function PadCanvas({
  threads,
  lanes,
  links,
  pins,
  approvals = [],
  room,
  maxComputers = 20,
  user,
  activeThreadId,
  showGroupCursors = true,
  remoteCursors = {},
  searchQuery = '',
  strangerActive = false,
  strangerMyIds = [],
  strangerPeer = null,
  voiceOn = false,
  voiceSpeaking = false,
  onToggleVoice,
  onToggleStranger,
  onSelectHandle,
  onPointerWorldMove,
  onOpenThread,
  onMoveThreadPos,
  onCreateLink,
  onDeleteLink,
  onDoubleClickPaper,
  onPingGroup,
  onVotePoll,
}) {
  const stageRef = useRef(null);
  const [pan, setPan] = useState({ x: 32, y: 24 });
  const [zoom, setZoom] = useState(1);
  const [localPos, setLocalPos] = useState({});
  const [draggingId, setDraggingId] = useState(null);
  const [panning, setPanning] = useState(false);
  const [connectFromId, setConnectFromId] = useState(null);
  const [cursorWorld, setCursorWorld] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [showPulse, setShowPulse] = useState(false);

  const dragRef = useRef(null);
  const panRef = useRef(null);
  const lastBroadcastRef = useRef(0);

  // Clear stale drag overrides when thread set changes (e.g., template reload)
  const threadSignature = useMemo(() => threads.map((t) => t.id).join(','), [threads]);
  useEffect(() => {
    setLocalPos({});
  }, [threadSignature]);

  const waitingByThread = useMemo(() => {
    const map = {};
    for (const a of approvals || []) {
      if (a.status === 'waiting' && a.threadId) {
        map[a.threadId] = (map[a.threadId] || 0) + 1;
      }
    }
    return map;
  }, [approvals]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const positionedThreads = useMemo(() => {
    if (strangerActive) {
      const myPicked = threads
        .filter((t) => strangerMyIds.includes(t.id))
        .slice(0, 3)
        .map((t, idx) => ({
          ...t,
          isStrangerCard: false,
          x: 72 + (idx % 2) * 348,
          y: 120 + Math.floor(idx / 2) * 296,
        }));
      const peerCards = (strangerPeer?.boards || []).slice(0, 3).map((b, idx) => ({
        ...b,
        id: b.id || `stranger-b-${idx}`,
        isStrangerCard: true,
        strangerHandle: strangerPeer.handle,
        strangerColor: strangerPeer.color || '#2563eb',
        messages: b.messages || [],
        files: b.files || {},
        x: 820 + (idx % 2) * 348,
        y: 120 + Math.floor(idx / 2) * 296,
      }));
      return [...myPicked, ...peerCards];
    }

    return threads.map((t, idx) => {
      const override = localPos[t.id];
      return {
        ...t,
        isStrangerCard: false,
        x: override ? override.x : Number.isFinite(t.x) ? t.x : 140 + (idx % 3) * 380,
        y: override ? override.y : Number.isFinite(t.y) ? t.y : 140 + Math.floor(idx / 3) * 290,
      };
    });
  }, [threads, localPos, strangerActive, strangerMyIds, strangerPeer]);

  const threadById = useMemo(() => {
    const map = {};
    for (const t of positionedThreads) map[t.id] = t;
    return map;
  }, [positionedThreads]);

  const toWorld = (clientX, clientY) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  const handleStagePointerDown = (e) => {
    if (e.target.closest('.pad-card') || e.target.closest('.pad-edge-pill')) return;
    if (connectFromId) {
      setConnectFromId(null);
      setCursorWorld(null);
      return;
    }
    setPanning(true);
    panRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleStagePointerMove = (e) => {
    const worldPt = toWorld(e.clientX, e.clientY);
    if (connectFromId) {
      setCursorWorld(worldPt);
    }
    if (onPointerWorldMove) {
      const now = Date.now();
      if (now - lastBroadcastRef.current > 70) {
        lastBroadcastRef.current = now;
        onPointerWorldMove(Math.round(worldPt.x), Math.round(worldPt.y));
      }
    }
    if (panning && panRef.current) {
      const dx = e.clientX - panRef.current.startX;
      const dy = e.clientY - panRef.current.startY;
      setPan({ x: panRef.current.originX + dx, y: panRef.current.originY + dy });
      return;
    }
    if (dragRef.current) {
      const d = dragRef.current;
      const dx = (e.clientX - d.startX) / zoom;
      const dy = (e.clientY - d.startY) / zoom;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) d.moved = true;
      setLocalPos((prev) => ({
        ...prev,
        [d.id]: { x: Math.round(d.origX + dx), y: Math.round(d.origY + dy) },
      }));
    }
  };

  const handleStagePointerUp = (e) => {
    if (panning) {
      setPanning(false);
      panRef.current = null;
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    }
    if (dragRef.current) {
      const d = dragRef.current;
      dragRef.current = null;
      setDraggingId(null);
      if (d.moved) {
        const finalPos = localPos[d.id];
        if (finalPos) {
          onMoveThreadPos(d.id, finalPos.x, finalPos.y);
        }
      }
    }
  };

  const handleStageWheel = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      setZoom((z) => Math.max(0.55, Math.min(1.5, Number((z * factor).toFixed(2)))));
    }
  };

  const handleStageDoubleClick = (e) => {
    if (e.target.closest('.pad-card') || e.target.closest('.pad-edge-pill')) return;
    const pt = toWorld(e.clientX, e.clientY);
    onDoubleClickPaper(Math.round(pt.x - CARD_W / 2), Math.round(pt.y - 80));
  };

  const startCardDrag = (e, thread) => {
    if (e.target.closest('button')) return;
    if (connectFromId) {
      e.stopPropagation();
      if (connectFromId !== thread.id) {
        onCreateLink(connectFromId, thread.id);
      }
      setConnectFromId(null);
      setCursorWorld(null);
      return;
    }
    e.stopPropagation();
    setDraggingId(thread.id);
    dragRef.current = {
      id: thread.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: thread.x,
      origY: thread.y,
      moved: false,
    };
  };

  const fitMap = () => {
    if (!positionedThreads.length || !stageRef.current) {
      setPan({ x: 32, y: 24 });
      setZoom(1);
      return;
    }
    const rect = stageRef.current.getBoundingClientRect();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const t of positionedThreads) {
      minX = Math.min(minX, t.x);
      minY = Math.min(minY, t.y);
      maxX = Math.max(maxX, t.x + CARD_W);
      maxY = Math.max(maxY, t.y + CARD_H);
    }
    const padMargin = 88;
    const mapW = Math.max(400, maxX - minX);
    const mapH = Math.max(300, maxY - minY);
    const nextZoom = Math.max(
      0.62,
      Math.min(1.04, Math.min((rect.width - padMargin * 2) / mapW, (rect.height - padMargin * 2) / mapH))
    );
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.round(rect.width / 2 - cx * nextZoom),
      y: Math.round(rect.height / 2 - cy * nextZoom),
    });
  };

  const connectSource = connectFromId ? threadById[connectFromId] : null;

  return (
    <div
      ref={stageRef}
      className={`pad-stage ${panning ? 'pad-stage--panning' : ''} ${connectFromId ? 'pad-stage--linking' : ''}`}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onWheel={handleStageWheel}
      onDoubleClick={handleStageDoubleClick}
      aria-label="Visual Mind-Map Browser Pad"
    >
      <div
        className="pad-world"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        }}
      >
        {/* Organic Curved Mind-Map Connectors */}
        <svg className="pad-edges" width="4000" height="3000" aria-hidden="true">
          {(links || []).map((link) => {
            const a = threadById[link.from];
            const b = threadById[link.to];
            if (!a || !b) return null;
            const curve = buildCurve(a, b);
            const active =
              hoveredId === link.from ||
              hoveredId === link.to ||
              activeThreadId === link.from ||
              activeThreadId === link.to;
            return (
              <g key={link.id}>
                <path
                  d={curve.d}
                  className={`pad-edge-path ${active ? 'pad-edge-path--active' : ''}`}
                />
                <circle cx={curve.sx} cy={curve.sy} r="3.5" className="pad-edge-dot" />
                <circle cx={curve.tx} cy={curve.ty} r="3.5" className="pad-edge-dot" />
              </g>
            );
          })}

          {connectSource && cursorWorld && (
            <path
              d={`M ${connectSource.x + CARD_W / 2} ${connectSource.y + CARD_H / 2} Q ${(connectSource.x + CARD_W / 2 + cursorWorld.x) / 2} ${connectSource.y + CARD_H / 2}, ${cursorWorld.x} ${cursorWorld.y}`}
              className="pad-edge-draft"
            />
          )}
        </svg>

        {/* Connector Midpoint Labels */}
        {(links || []).map((link) => {
          const a = threadById[link.from];
          const b = threadById[link.to];
          if (!a || !b) return null;
          const curve = buildCurve(a, b);
          return (
            <div
              key={`${link.id}-label`}
              className="pad-edge-pill"
              style={{ left: curve.mx, top: curve.my }}
            >
              <span>{link.label || 'linked'}</span>
              {user && (
                <button
                  type="button"
                  className="pad-edge-pill__del"
                  title="Unlink computers"
                  aria-label={`Remove link ${link.label}`}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    onDeleteLink(link.id);
                  }}
                >
                  <X size={11} />
                </button>
              )}
            </div>
          );
        })}

        {/* Stranger Mode 3+3 Desk Headers */}
        {strangerActive && (
          <>
            <div className="stranger-zone-label" style={{ left: 72, top: 72 }}>
              <span className="mono-tag mono-tag--sage">YOUR SHARED DESK (MAX 3)</span>
            </div>
            <div className="stranger-zone-label" style={{ left: 820, top: 72 }}>
              <button
                type="button"
                className="mono-tag mono-tag--cobalt"
                style={{ cursor: 'pointer' }}
                onClick={() => strangerPeer?.handle && onSelectHandle?.(strangerPeer.handle)}
              >
                {strangerPeer?.handle ? `@${strangerPeer.handle}’S DESK (MAX 3)` : 'WAITING FOR STRANGER…'}
              </button>
            </div>
          </>
        )}

        {/* Agentic Computer Cards on the Pad (max 20, or 3+3 in Stranger Mode) */}
        {positionedThreads.map((t, idx) => {
          const pinCount = pins.filter((p) => p.threadId === t.id).length;
          const fileCount = Object.keys(t.files || {}).length;
          const isSelected = activeThreadId === t.id;
          const isConnectSource = connectFromId === t.id;
          const vmTag = t.computerId || `VM-${String(idx + 1).padStart(2, '0')}`;
          const isStopped = t.computerState === 'stopped';
          const isHumanWheel = t.control?.holder === 'human';
          const waitingCount = waitingByThread[t.id] || 0;
          const haystack = `${t.title || ''} ${t.browser?.url || ''} ${t.contextUrl || ''} ${t.summary || ''} ${vmTag}`.toLowerCase();
          const searchDimmed = Boolean(normalizedQuery) && !haystack.includes(normalizedQuery);
          const searchMatch = Boolean(normalizedQuery) && haystack.includes(normalizedQuery);
          const dotClass = isStopped
            ? 'pad-vm-dot--stopped'
            : waitingCount > 0 || isHumanWheel
              ? 'pad-vm-dot--warn'
              : t.agentStatus === 'co-pilot'
                ? 'pad-vm-dot--co-pilot'
                : 'pad-vm-dot--running';

          return (
            <article
              key={t.id}
              data-inspect={`pad-card-${t.specimenId || 'tab'}`}
              className={`pad-card ${draggingId === t.id ? 'pad-card--dragging' : ''} ${isSelected ? 'pad-card--selected' : ''} ${isConnectSource ? 'pad-card--connecting' : ''} ${waitingCount > 0 ? 'pad-card--attention' : ''} ${searchDimmed ? 'pad-card--dimmed' : ''} ${searchMatch ? 'pad-card--match' : ''} ${t.isStrangerCard ? 'pad-card--stranger' : ''}`}
              style={{ left: t.x, top: t.y, width: CARD_W }}
              onPointerDown={(e) => {
                if (t.isStrangerCard) return;
                startCardDrag(e, t);
              }}
              onPointerEnter={() => setHoveredId(t.id)}
              onPointerLeave={() => setHoveredId((prev) => (prev === t.id ? null : prev))}
              onDoubleClick={(e) => {
                e.stopPropagation();
                if (!t.isStrangerCard) onOpenThread(t.id);
              }}
            >
              {/* Tactile Instrument Chrome Bar */}
              <div className="pad-card__bar">
                <span className="pad-vm-badge" title={`${vmTag} · ${t.harnessId || 'open-hop-native'}`}>
                  <i className={`pad-vm-dot ${dotClass}`} />
                  {t.isStrangerCard ? `@${t.strangerHandle}` : vmTag}
                </span>
                <span className="pad-card__url" title={t.browser?.url || t.contextUrl || 'vm://open-hop'}>
                  {cleanHost(t.browser?.url || t.contextUrl)}
                </span>
                {waitingCount > 0 ? (
                  <span className="pad-card__state-chip pad-card__state-chip--warn" title="Approval required">
                    <ShieldAlert size={11} /> Gate
                  </span>
                ) : isHumanWheel ? (
                  <span className="pad-card__state-chip pad-card__state-chip--warn" title="Human holds the wheel">
                    <Hand size={11} /> Wheel
                  </span>
                ) : (
                  <span className="pad-card__harness-tag" title={`Harness: ${t.harnessId || 'open-hop-native'}`}>
                    {t.isStrangerCard ? 'live peer' : shortHarness(t.harnessId)}
                  </span>
                )}
                {!t.isStrangerCard && (
                  <button
                    type="button"
                    className={`pad-card__icon-btn ${isConnectSource ? 'pad-card__icon-btn--active' : ''}`}
                    title={connectFromId ? 'Click another computer to wire a branch' : 'Wire to another computer'}
                    aria-label={`Connect ${t.title}`}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      if (connectFromId && connectFromId !== t.id) {
                        onCreateLink(connectFromId, t.id);
                        setConnectFromId(null);
                        setCursorWorld(null);
                      } else if (connectFromId === t.id) {
                        setConnectFromId(null);
                        setCursorWorld(null);
                      } else {
                        setConnectFromId(t.id);
                      }
                    }}
                  >
                    <Link2 size={12} />
                  </button>
                )}
              </div>

              {/* Miniature Visual Browser Engine Viewport */}
              <div className="pad-card__viewport">
                <MiniBrowserPreview thread={t} onSelectHandle={onSelectHandle} />
              </div>

              {/* Calm Instrument Footer */}
              <div className="pad-card__foot">
                <div className="pad-card__title-row">
                  <span className="pad-card__title">{t.title}</span>
                  {t.state === 'RESOLVED' && (
                    <span className="pad-card__verified" title="Resolved">
                      <CheckCircle2 size={13} />
                    </span>
                  )}
                </div>
                <div className="pad-card__harness-line" title={t.lastAction || ''}>
                  <Cpu size={11} />
                  <span>{t.lastAction || 'Screen-aware AI + browser engine ready'}</span>
                </div>
                <div className="pad-card__meta">
                  <span className="pad-card__stats">
                    <span title="Notes">
                      <MessageSquare size={11} /> {t.messages.length}
                    </span>
                    <span title="Workspace files">
                      <FolderOpen size={11} /> {fileCount}
                    </span>
                    {pinCount > 0 && (
                      <span title="Spatial pins">
                        <MapPin size={11} /> {pinCount}
                      </span>
                    )}
                  </span>
                  {t.isStrangerCard ? (
                    <button
                      type="button"
                      className="pad-card__open-btn"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onSelectHandle?.(t.strangerHandle);
                      }}
                    >
                      Profile <ArrowUpRight size={12} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="pad-card__open-btn"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onOpenThread(t.id);
                      }}
                    >
                      Open <ArrowUpRight size={12} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}

        {/* Live Multiplayer Group Cursors (clickable @handle pills) */}
        {showGroupCursors &&
          [...(room?.members || []), ...Object.values(remoteCursors || {})].map((m) => (
            <button
              key={m.id || m.handle}
              type="button"
              className="group-cursor group-cursor--btn"
              style={{ left: m.x ?? 620, top: m.y ?? 240 }}
              title={`Open @${m.handle}'s profile`}
              onClick={(ev) => {
                ev.stopPropagation();
                if (m.handle) onSelectHandle?.(m.handle);
              }}
            >
              <span className="group-cursor__arrow" style={{ background: m.color || '#2563eb' }} />
              <span className="group-cursor__tag" style={{ background: m.color || '#2563eb' }}>
                @{m.handle}
              </span>
            </button>
          ))}

        {/* Live Multiplayer "Hop Here" Sync Beacon */}
        {room?.activeBeacon && Date.now() - room.activeBeacon.createdAt < 45000 && (
          <button
            type="button"
            className="group-beacon group-beacon--btn"
            style={{ left: room.activeBeacon.x, top: room.activeBeacon.y }}
            aria-label={`Live group beacon by ${room.activeBeacon.by}`}
            onClick={(ev) => {
              ev.stopPropagation();
              if (room.activeBeacon.by) onSelectHandle?.(room.activeBeacon.by);
            }}
          >
            <span className="group-beacon__ring" style={{ borderColor: room.activeBeacon.color || '#e03c31' }} />
            <span className="group-beacon__pill" style={{ background: room.activeBeacon.color || '#e03c31' }}>
              @{room.activeBeacon.by}: {room.activeBeacon.note}
            </span>
          </button>
        )}
      </div>

      {/* Linking Mode Banner */}
      {connectFromId && (
        <div className="pad-toast" role="status">
          Click another computer card to wire a branch ·{' '}
          <button
            type="button"
            className="pad-toast__cancel"
            onClick={() => {
              setConnectFromId(null);
              setCursorWorld(null);
            }}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Compact Multiplayer Group Pulse Popover */}
      {showPulse && room?.activePoll && (
        <div className="group-pulse-popover" data-overlay-ui="true" role="dialog" aria-label="Multiplayer Group Pulse">
          <div className="group-pulse__head">
            <span className="mono-tag mono-tag--cobalt">
              <Sparkles size={11} /> GROUP PULSE
            </span>
            <button
              type="button"
              className="pad-icon-close"
              aria-label="Close group pulse"
              onClick={() => setShowPulse(false)}
            >
              <X size={13} />
            </button>
          </div>
          <h4>{room.activePoll.question}</h4>
          <div className="group-pulse__opts">
            {(() => {
              const totalVotes = room.activePoll.options.reduce((s, o) => s + o.votes.length, 0) || 1;
              const voterKey = user?.id || 'guest-voter';
              return room.activePoll.options.map((opt) => {
                const voted = opt.votes.includes(voterKey);
                const pct = Math.round((opt.votes.length / totalVotes) * 100);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`group-pulse__opt ${voted ? 'group-pulse__opt--voted' : ''}`}
                    onClick={() => onVotePoll?.(opt.id)}
                  >
                    <span className="group-pulse__bar" style={{ width: `${pct}%` }} />
                    <span className="group-pulse__label">{opt.label}</span>
                    <span className="group-pulse__count">{opt.votes.length}</span>
                  </button>
                );
              });
            })()}
          </div>
          <div className="group-pulse__foot">
            <span>
              <Users size={12} /> {(room.members?.length || 0) + (user ? 1 : 0)} live in {room.name}
            </span>
          </div>
        </div>
      )}

      {/* Tactile Bottom-Left Pad Controls + Free Voice + Stranger Mode */}
      <div className="pad-controls" data-overlay-ui="true" aria-label="Pad view controls">
        <button
          type="button"
          className="pad-ctrl-btn"
          aria-label="Zoom out"
          onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
        >
          <Minus size={13} />
        </button>
        <span className="pad-ctrl-zoom">{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          className="pad-ctrl-btn"
          aria-label="Zoom in"
          onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
        >
          <Plus size={13} />
        </button>
        <span className="pad-ctrl-sep" aria-hidden="true" />
        <button type="button" className="pad-ctrl-btn pad-ctrl-btn--text" onClick={fitMap} title="Fit all computers in view">
          <Maximize2 size={12} /> Fit
        </button>
        <span className="pad-ctrl-sep" aria-hidden="true" />
        <span
          className="pad-vm-meter"
          title={`${threads.length} of ${maxComputers} live agentic computers`}
        >
          <Cpu size={12} /> {threads.length}/{maxComputers}
        </span>
        <span className="pad-ctrl-sep" aria-hidden="true" />
        <button
          type="button"
          className="pad-ctrl-btn pad-ctrl-btn--text"
          title="Ping everyone in this group pad to hop to your center view"
          onClick={() => {
            const rect = stageRef.current?.getBoundingClientRect();
            const center = rect
              ? toWorld(rect.left + rect.width / 2, rect.top + rect.height / 2)
              : { x: 640, y: 320 };
            onPingGroup?.(Math.round(center.x), Math.round(center.y));
          }}
        >
          <Radio size={12} /> Ping
        </button>
        <button
          type="button"
          className={`pad-ctrl-btn pad-ctrl-btn--text ${showPulse ? 'pad-ctrl-btn--active' : ''}`}
          title="Live multiplayer Group Pulse poll"
          onClick={() => setShowPulse((v) => !v)}
        >
          <Sparkles size={12} /> Pulse
        </button>
        <span className="pad-ctrl-sep" aria-hidden="true" />
        <button
          type="button"
          className={`pad-ctrl-btn pad-ctrl-btn--text ${voiceOn ? 'pad-ctrl-btn--voice' : ''}`}
          title="Free live WebRTC spatial voice"
          onClick={() => onToggleVoice?.()}
        >
          {voiceOn ? <Mic size={12} /> : <MicOff size={12} />}{' '}
          {voiceOn ? (voiceSpeaking ? 'Live' : 'Voice ON') : 'Voice'}
        </button>
        <button
          type="button"
          className={`pad-ctrl-btn pad-ctrl-btn--text ${strangerActive ? 'pad-ctrl-btn--active' : ''}`}
          title="Stranger Mode: match with another pad (max 3+3 boards)"
          onClick={() => onToggleStranger?.()}
        >
          <Shuffle size={12} /> Stranger
        </button>
      </div>
    </div>
  );
}
