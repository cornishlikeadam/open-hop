import React, { useMemo, useRef, useState } from 'react';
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
} from 'lucide-react';
import RichText from './RichText';

const CARD_W = 316;
const CARD_H = 244;

function cleanHost(url) {
  if (!url) return 'vm://open-hop-engine';
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function MiniBrowserPreview({ thread }) {
  if (thread.specimenId === 'lamp-hero') {
    return (
      <div className="mini-page mini-page--cream">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--sage">LIVE ENGINE</span>
          <span className="mini-pill">2700K LAMP</span>
        </div>
        <div className="mini-page__h">
          Agents have rooms. <em>Give one a desk.</em>
        </div>
        <div className="mini-page__btns">
          <span className="mini-btn mini-btn--cta">Control Studio</span>
          <span className="mini-btn">Blueprint</span>
        </div>
      </div>
    );
  }

  if (thread.specimenId === 'memory-gate') {
    return (
      <div className="mini-page mini-page--sage">
        <span className="mini-pill mini-pill--sage" style={{ width: 'fit-content' }}>
          HARNESS CONSENT GATE
        </span>
        <div className="mini-page__h" style={{ fontSize: '0.88rem' }}>
          “Allow VM-03 to sync lighting state?”
        </div>
        <div className="mini-page__btns">
          <span className="mini-btn mini-btn--cta">Approve</span>
          <span className="mini-btn">Keep Local</span>
        </div>
      </div>
    );
  }

  if (thread.specimenId === 'browser-rail') {
    return (
      <div className="mini-page mini-page--sky">
        <span className="mini-pill mini-pill--cobalt" style={{ width: 'fit-content' }}>
          MULTIPLAYER CO-PILOT ENGINE
        </span>
        <div className="mini-split-sketch">
          <div className="mini-split-box mini-split-box--warm">
            <strong>Browser OS</strong>
            <span>Live full apps</span>
          </div>
          <div className="mini-split-box mini-split-box--sky">
            <strong>Group Sight</strong>
            <span>3 watching live</span>
          </div>
        </div>
      </div>
    );
  }

  if (thread.specimenId === 'token-sheet') {
    const dots = ['#f4e9cf', '#fffdf6', '#090406', '#b82914', '#1254a1', '#2b7a57'];
    return (
      <div className="mini-page mini-page--linen">
        <span className="mini-pill" style={{ width: 'fit-content' }}>
          WCAG AA QA ENGINE
        </span>
        <div className="mini-swatches">
          {dots.map((hex) => (
            <span key={hex} className="mini-swatch" style={{ background: hex }} title={hex} />
          ))}
        </div>
        <div style={{ fontSize: '0.73rem', color: 'var(--color-ink-2)', lineHeight: 1.35 }}>
          <RichText text={thread.summary} />
        </div>
      </div>
    );
  }

  return (
    <div className="mini-page mini-page--cream">
      <span className="mini-pill" style={{ width: 'fit-content' }}>
        {thread.contextUrl?.startsWith('http') ? 'AGENTIC BROWSER VM' : 'AGENTIC COMPUTER'}
      </span>
      <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-2)', lineHeight: 1.42 }}>
        <RichText text={thread.summary || 'Open this agentic computer to run tasks, browse live, or co-pilot with your group.'} />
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
  room,
  maxComputers = 20,
  user,
  activeThreadId,
  showGroupCursors = true,
  remoteCursors = {},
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

  const laneAccentMap = useMemo(() => {
    const map = {};
    for (const l of lanes || []) map[l.id] = l.accent || '#fbf3cc';
    return map;
  }, [lanes]);

  const positionedThreads = useMemo(
    () =>
      threads.map((t, idx) => {
        const override = localPos[t.id];
        return {
          ...t,
          x: override ? override.x : Number.isFinite(t.x) ? t.x : 140 + (idx % 3) * 380,
          y: override ? override.y : Number.isFinite(t.y) ? t.y : 140 + Math.floor(idx / 3) * 280,
        };
      }),
    [threads, localPos]
  );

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
    const padMargin = 96;
    const mapW = Math.max(400, maxX - minX);
    const mapH = Math.max(300, maxY - minY);
    const nextZoom = Math.max(
      0.65,
      Math.min(1.05, Math.min((rect.width - padMargin * 2) / mapW, (rect.height - padMargin * 2) / mapH))
    );
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.round(rect.width / 2 - cx * nextZoom),
      y: Math.round(rect.height / 2 - cy * nextZoom + 14),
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
                <circle cx={curve.sx} cy={curve.sy} r="4.5" className="pad-edge-dot" />
                <circle cx={curve.tx} cy={curve.ty} r="4.5" className="pad-edge-dot" />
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
                  title="Unlink cards"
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

        {/* Agentic Computer Cards on the Pad (max 20) */}
        {positionedThreads.map((t, idx) => {
          const pinCount = pins.filter((p) => p.threadId === t.id).length;
          const chromeBg = laneAccentMap[t.laneId] || '#fbf3cc';
          const isSelected = activeThreadId === t.id;
          const isConnectSource = connectFromId === t.id;
          const vmTag = t.computerId || `VM-${String(idx + 1).padStart(2, '0')}`;
          const status = t.agentStatus || 'running';

          return (
            <article
              key={t.id}
              data-inspect={`pad-card-${t.specimenId || 'tab'}`}
              className={`pad-card ${draggingId === t.id ? 'pad-card--dragging' : ''} ${isSelected ? 'pad-card--selected' : ''} ${isConnectSource ? 'pad-card--connecting' : ''}`}
              style={{ left: t.x, top: t.y, width: CARD_W }}
              onPointerDown={(e) => startCardDrag(e, t)}
              onPointerEnter={() => setHoveredId(t.id)}
              onPointerLeave={() => setHoveredId((prev) => (prev === t.id ? null : prev))}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onOpenThread(t.id);
              }}
            >
              {/* Browser Engine Interface Chrome + Agentic Computer Badge */}
              <div className="pad-card__bar" style={{ background: chromeBg }}>
                <span className="pad-vm-badge" title={t.engineLabel || 'Browser Engine · Full OS'}>
                  <i className={`pad-vm-dot pad-vm-dot--${status}`} />
                  {vmTag}
                </span>
                <span className="pad-card__url" title={t.contextUrl || 'vm://open-hop-engine'}>
                  {cleanHost(t.contextUrl)}
                </span>
                <button
                  type="button"
                  className={`pad-card__icon-btn ${isConnectSource ? 'pad-card__icon-btn--active' : ''}`}
                  title={connectFromId ? 'Click another computer to connect' : 'Connect to another computer'}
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
                  <Link2 size={13} />
                </button>
              </div>

              {/* Miniature Visual Browser Engine Viewport */}
              <div className="pad-card__viewport">
                <MiniBrowserPreview thread={t} />
              </div>

              {/* Quiet Computer Card Footer */}
              <div className="pad-card__foot">
                <div className="pad-card__title-row">
                  <span className="pad-card__title">{t.title}</span>
                  {t.state === 'RESOLVED' && (
                    <span className="pad-card__verified" title="Verified run">
                      <CheckCircle2 size={13} />
                    </span>
                  )}
                </div>
                <div className="pad-card__harness-line" title={t.lastAction || ''}>
                  <Cpu size={11} />
                  <span>{t.lastAction || 'Browser engine harness ready'}</span>
                </div>
                <div className="pad-card__meta">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <MessageSquare size={12} /> {t.messages.length}
                    </span>
                    {pinCount > 0 && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <MapPin size={12} /> {pinCount}
                      </span>
                    )}
                    <span style={{ opacity: 0.72 }}>@{t.author?.handle}</span>
                  </span>
                  <button
                    type="button"
                    className="pad-card__open-btn"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onOpenThread(t.id);
                    }}
                  >
                    Open <ArrowUpRight size={13} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}

        {/* Live Multiplayer Group Cursors (Room Teammates + Sibling Tabs) */}
        {showGroupCursors &&
          [...(room?.members || []), ...Object.values(remoteCursors || {})].map((m) => (
            <div
              key={m.id || m.handle}
              className="group-cursor"
              style={{ left: m.x ?? 620, top: m.y ?? 240 }}
              aria-hidden="true"
            >
              <span className="group-cursor__arrow" style={{ background: m.color || '#1254a1' }} />
              <span className="group-cursor__tag" style={{ background: m.color || '#1254a1' }}>
                @{m.handle}
              </span>
            </div>
          ))}

        {/* Live Multiplayer "Hop Here" Sync Beacon */}
        {room?.activeBeacon && Date.now() - room.activeBeacon.createdAt < 45000 && (
          <div
            className="group-beacon"
            style={{ left: room.activeBeacon.x, top: room.activeBeacon.y }}
            aria-label={`Live group beacon by ${room.activeBeacon.by}`}
          >
            <span className="group-beacon__ring" style={{ borderColor: room.activeBeacon.color || '#b82914' }} />
            <span className="group-beacon__pill" style={{ background: room.activeBeacon.color || '#b82914' }}>
              @{room.activeBeacon.by}: {room.activeBeacon.note}
            </span>
          </div>
        )}
      </div>

      {/* Subtle Linking Hint */}
      {connectFromId && (
        <div className="pad-toast" role="status">
          Click any other agentic computer to wire a branch ·{' '}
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

      {/* Compact Multiplayer Group Pulse Popover (Utility & Fun) */}
      {showPulse && room?.activePoll && (
        <div className="group-pulse-popover" data-overlay-ui="true" role="dialog" aria-label="Multiplayer Group Pulse">
          <div className="group-pulse__head">
            <span className="mono-tag mono-tag--cobalt">
              <Sparkles size={11} /> GROUP PULSE · LIVE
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

      {/* Minimal Bottom-Left Pad Controls + Multiplayer Group Utility */}
      <div className="pad-controls" data-overlay-ui="true" aria-label="Pad view controls">
        <button
          type="button"
          className="pad-ctrl-btn"
          aria-label="Zoom out"
          onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
        >
          <Minus size={14} />
        </button>
        <span className="pad-ctrl-zoom">{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          className="pad-ctrl-btn"
          aria-label="Zoom in"
          onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
        >
          <Plus size={14} />
        </button>
        <span className="pad-ctrl-sep" aria-hidden="true" />
        <button type="button" className="pad-ctrl-btn pad-ctrl-btn--text" onClick={fitMap}>
          <Maximize2 size={13} /> Fit
        </button>
        <span className="pad-ctrl-sep" aria-hidden="true" />
        <span
          className="pad-vm-meter"
          title={`Up to ${maxComputers} live agentic computers per pad`}
        >
          <Cpu size={12} /> {threads.length}/{maxComputers} VMs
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
          <Radio size={13} /> Ping Group
        </button>
        <button
          type="button"
          className={`pad-ctrl-btn pad-ctrl-btn--text ${showPulse ? 'pad-ctrl-btn--active' : ''}`}
          title="Live multiplayer Group Pulse utility & fun poll"
          onClick={() => setShowPulse((v) => !v)}
        >
          <Sparkles size={13} /> Group Pulse
        </button>
      </div>
    </div>
  );
}
