import { extractYouTubeId } from '../lib/web-address.js';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  ListTree,
  Send,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import RichText from './RichText';
import PromptEngineer from './PromptEngineer';
import RealTerminal from './RealTerminal';
import { pickLiveEmbeds } from '../lib/live-embeds';
import { normalizeLook } from '../lib/board-looks';
import {
  FAMILY_BOARD_H,
  FAMILY_BOARD_W,
  applyFamilyWorld,
  defaultNodes,
  familyCaption,
  gatherFamilyWorld,
  paperViewOf,
  resizeNodes,
  spreadFamilyWorld,
} from '../lib/prompt-map';
import {
  PAN_MARGIN_X,
  PAN_MARGIN_Y,
  MIN_ZOOM,
  MAX_ZOOM,
  CARD_W,
  CARD_H,
  scrollSize,
  clampZoom,
  clampFitZoom,
  viewCenterWorld,
  fieldShift,
  cardBounds,
  clampCardPos,
  clampCardSize,
  cardSizeOf,
  visibleWorldRect,
  rectVisible,
  rectsIntersect,
  rectOf,
  pinchZoom,
} from '../lib/pad-field';

function cleanHost(url) {
  if (!url) return 'vm://open-hop';
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function shortHarness(id) {
  if (!id || id === 'open-hop-native') return 'native';
  return id.replace(/-ts$/, '');
}

function isYoutubeThread(thread) {
  if (!thread || thread.isStrangerCard) return false;
  return Boolean(extractYouTubeId(thread.browser?.url || thread.contextUrl || '') || thread.specimenId === 'youtube-live');
}

function MiniBrowserPreview({ thread, onSelectHandle, embed = false, liveTerminal = false, onExecFallback, promptExpanded, promptNodes, promptActiveId, promptFamilyCount, onPromptStretch, onPromptShrink, onPromptDoc, onPromptSeed, onPromptFamilyCount, phoneLayout }) {
  const browser = thread.browser;
  const activeUrl = browser?.url || thread.contextUrl || '';
  const ytId = extractYouTubeId(activeUrl);

  if (thread.specimenId === 'prompt-engineer') {
    return (
      <PromptEngineer
        thread={thread}
        phoneLayout={phoneLayout}
        expanded={promptExpanded}
        nodes={promptNodes}
        activeId={promptActiveId}
        familyCount={promptFamilyCount}
        onStretch={onPromptStretch}
        onShrink={onPromptShrink}
        onOpenDoc={onPromptDoc}
        onSeedChange={onPromptSeed}
        onFamilyCount={onPromptFamilyCount}
      />
    );
  }

  if (thread.specimenId === 'tutorial-guide') {
    return (
      <div className="mini-page mini-page--tutorial">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--red">Start here, 3 easy steps</span>
        </div>
        <ol className="mini-steps">
          <li><strong>1</strong> Tap a video to keep it playing here</li>
          <li><strong>2</strong> Ask the AI inside any box</li>
          <li><strong>3</strong> Try Voice, Stranger 3+3 &amp; Profile</li>
        </ol>
      </div>
    );
  }

  if (ytId || thread.specimenId === 'youtube-live') {
    const thumbId = ytId || '00jbG_cfGuQ';
    if (embed) {
      return (
        <div className="mini-page mini-page--youtube mini-page--youtube-live">
          <iframe
            className="mini-yt-frame"
            title={browser?.title || thread.title || 'YouTube'}
            src={`https://www.youtube-nocookie.com/embed/${thumbId}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      );
    }
    return (
      <div className="mini-page mini-page--youtube">
        <img
          src={`https://i.ytimg.com/vi/${thumbId}/hqdefault.jpg`}
          alt={browser?.title || thread.title}
          className="mini-yt-thumb"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <span className="mini-yt-play" aria-hidden="true">
          <Play size={16} fill="currentColor" />
        </span>
        <span className="mini-yt-badge">Tap to play here</span>
      </div>
    );
  }

  if (thread.specimenId === 'hangout-demo' || thread.specimenId === 'browser-rail') {
    return (
      <div className="mini-page mini-page--hangout">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--sage">Free voice</span>
          <span className="mini-pill mini-pill--cobalt">Stranger 3+3</span>
        </div>
        <div className="mini-page__sub">
          Talk with voice, or meet another Pad and show three boxes each.
        </div>
      </div>
    );
  }

  if (thread.specimenId === 'terminal-tab') {
    if (liveTerminal) {
      return (
        <div className="mini-page mini-page--terminal mini-page--terminal-live">
          <div className="real-term-inline" onPointerDown={(e) => e.stopPropagation()}>
            <RealTerminal thread={thread} onExecFallback={onExecFallback} />
          </div>
        </div>
      );
    }
    return (
      <div className="mini-page mini-page--terminal">
        <div className="mini-term-head">
          <Terminal size={11} /> <span>jsh · live browser shell</span>
        </div>
        <pre className="mini-term-code">{`$ ls\nREADME.md  notes.md\n$ echo "Open Hop ready"\nOpen Hop ready_`}</pre>
        <span className="mini-yt-badge">Tap to run the shell here</span>
      </div>
    );
  }

  if (thread.specimenId === 'doordash-utility') {
    return (
      <div className="mini-page mini-page--food">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--red">Group cart utility</span>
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
      <div className="mini-page mini-page--paper">
        <div className="mini-page__tags">
          <span className="mini-pill mini-pill--cobalt">90s clay × arcade</span>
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
          <span className="mini-pill mini-pill--cobalt">Study utility</span>
          <span className="mini-pill mini-pill--sage">Quiz AI</span>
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
          <span className="mini-pill mini-pill--violet">Open-source AI crew</span>
        </div>
        <div className="mini-pipe-row">
          <span>Planner<br /><em>picks a worker</em></span>
          <span>→</span>
          <span>Worker<br /><em>runs locally or free</em></span>
          <span>→</span>
          <span>Check<br /><em>measures the reply</em></span>
        </div>
        <div className="mini-page__sub">
          Runs locally now, upgrades to a free cloud key when you add one.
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
          <span className="mini-pill mini-pill--sage">2700K desk bridge</span>
          <span className="mini-pill">Screen-aware AI</span>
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
          <span className="mini-pill mini-pill--sage">Safety approval gate</span>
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
  const aSize = cardSizeOf(a);
  const bSize = cardSizeOf(b);
  const ax = (a.x ?? 0) + aSize.w / 2;
  const ay = (a.y ?? 0) + aSize.h / 2;
  const bx = (b.x ?? 0) + bSize.w / 2;
  const by = (b.y ?? 0) + bSize.h / 2;
  const dx = bx - ax;
  const dy = by - ay;

  let sx = ax;
  let sy = ay;
  let tx = bx;
  let ty = by;

  if (Math.abs(dx) >= Math.abs(dy) * 0.75) {
    sx = dx >= 0 ? a.x + aSize.w : a.x;
    tx = dx >= 0 ? b.x : b.x + bSize.w;
  } else {
    sy = dy >= 0 ? a.y + aSize.h : a.y;
    ty = dy >= 0 ? b.y : b.y + bSize.h;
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
  phoneLayout = false,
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
  voiceError = '',
  onClearVoiceError,
  onToggleVoice,
  onToggleStranger,
  onQuickPost,
  onReorderThread,
  embeddedMode = false,
  onSelectHandle,
  onPointerWorldMove,
  onOpenThread,
  onMoveThreadPos,
  onCreateLink,
  onDeleteLink,
  onDoubleClickPaper,
  onPingGroup,
  pingFocus = null,
  revealFocus = null,
  landedThreadId = null,
  onVotePoll,
  boardLooks = {},
  onSpawnPromptDoc,
  onUpdateThread,
  onComputerAction,
}) {
  const stageRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [viewOrigin, setViewOrigin] = useState({ x: 0, y: 0 });
  const [localPos, setLocalPos] = useState({});
  const [draggingId, setDraggingId] = useState(null);
  const [connectFromId, setConnectFromId] = useState(null);
  const [cursorWorld, setCursorWorld] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [showOutline, setShowOutline] = useState(false);
  const [promptRoom, setPromptRoom] = useState(null);
  const [peNodes, setPeNodes] = useState(() => defaultNodes(6));
  const [peActiveId, setPeActiveId] = useState('tone');
  const [peSpread, setPeSpread] = useState(false);
  const sizeDragRef = useRef(null);
  const autoPeRef = useRef(false);
  const postPopoverRef = useRef(null);
  const postBtnRef = useRef(null);
  const voicePopoverRef = useRef(null);
  const voiceBtnRef = useRef(null);
  const [postTitle, setPostTitle] = useState(() => {
    try {
      return window.localStorage.getItem('openhop_quick_post_title') || '';
    } catch {
      return '';
    }
  });
  const [postBody, setPostBody] = useState(() => {
    try {
      return window.localStorage.getItem('openhop_quick_post_body') || '';
    } catch {
      return '';
    }
  });
  const [postBusy, setPostBusy] = useState(false);
  const [postError, setPostError] = useState('');

  const dragRef = useRef(null);
  const panRef = useRef(null);
  // Two-finger gestures: every live pointer on the stage, keyed by pointerId.
  const pointersRef = useRef(new Map());
  const pinchRef = useRef(null);
  // Touch on a card: pending until long-press (drag) or 10px swipe (pan).
  const pendingDragRef = useRef(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [lasso, setLasso] = useState(null);
  const lassoRef = useRef(null);
  const searchFlyRef = useRef('');
  const flingRef = useRef(0);
  const placedRef = useRef(false);
  const lastBroadcastRef = useRef(0);
  const lastTapRef = useRef({ id: null, at: 0 });
  const [pinnedLive, setPinnedLive] = useState([]);
  // One live shell at a time on the paper; tap the terminal card to toggle it.
  const [liveTermId, setLiveTermId] = useState(null);
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 });

  const openPopoverAnchored = (popoverEl, sourceEl) => {
    if (!popoverEl?.showPopover) return;
    try {
      popoverEl.showPopover(sourceEl ? { source: sourceEl } : undefined);
    } catch {
      try {
        popoverEl.showPopover();
      } catch {
        // already open or detached
      }
    }
  };

  useEffect(() => {
    if (voiceError && voicePopoverRef.current && !voicePopoverRef.current.matches?.(':popover-open')) {
      openPopoverAnchored(voicePopoverRef.current, voiceBtnRef.current);
    }
  }, [voiceError]);

  useEffect(() => {
    try {
      window.localStorage.setItem('openhop_quick_post_title', postTitle);
      window.localStorage.setItem('openhop_quick_post_body', postBody);
    } catch {
      // ignore storage quota errors
    }
  }, [postTitle, postBody]);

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
        x: override && Number.isFinite(override.x) ? override.x : Number.isFinite(t.x) ? t.x : 140 + (idx % 3) * 380,
        y: override && Number.isFinite(override.y) ? override.y : Number.isFinite(t.y) ? t.y : 140 + Math.floor(idx / 3) * 290,
        w: override && Number.isFinite(override.w) ? override.w : t.w,
        h: override && Number.isFinite(override.h) ? override.h : t.h,
      };
    });
  }, [threads, localPos, strangerActive, strangerMyIds, strangerPeer]);

  const threadById = useMemo(() => {
    const map = {};
    for (const t of positionedThreads) map[t.id] = t;
    return map;
  }, [positionedThreads]);

  const peSeed = useMemo(
    () => positionedThreads.find((t) => t.specimenId === 'prompt-engineer' && !t.isStrangerCard) || null,
    [positionedThreads],
  );

  const layoutFamilyBoards = (spread, seed = peSeed, nodes = peNodes) => {
    if (!seed) return nodes;
    const view = paperViewOf(positionedThreads);
    return spread ? spreadFamilyWorld(seed, nodes, view) : gatherFamilyWorld(seed, nodes);
  };

  const toWorld = (clientX, clientY) => {
    const el = stageRef.current;
    const rect = el?.getBoundingClientRect();
    if (!rect || !el) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left + el.scrollLeft) / zoom - PAN_MARGIN_X,
      y: (clientY - rect.top + el.scrollTop) / zoom - PAN_MARGIN_Y,
    };
  };

  const pendingScrollRef = useRef(null);

  const applyScroll = (el, job) => {
    const ax = Number.isFinite(job.anchorX) ? job.anchorX : el.clientWidth / 2;
    const ay = Number.isFinite(job.anchorY) ? job.anchorY : el.clientHeight / 2;
    el.scrollTo({
      left: Math.max(0, (job.worldX + PAN_MARGIN_X) * job.zoom - ax),
      top: Math.max(0, (job.worldY + PAN_MARGIN_Y) * job.zoom - ay),
    });
  };

  const scrollToWorld = (worldX, worldY, nextZoom = zoom, anchor) => {
    const job = {
      worldX,
      worldY,
      zoom: nextZoom,
      anchorX: anchor?.x,
      anchorY: anchor?.y,
    };
    pendingScrollRef.current = job;
    const el = stageRef.current;
    if (el && nextZoom === zoom) {
      applyScroll(el, job);
      pendingScrollRef.current = null;
    }
  };

  const zoomAround = (nextZoom, anchor) => {
    const el = stageRef.current;
    const clamped = clampZoom(nextZoom);
    if (!el || clamped === zoom) {
      pendingScrollRef.current = null;
      if (!el) setZoom(clamped);
      return;
    }
    const ax = anchor?.x ?? el.clientWidth / 2;
    const ay = anchor?.y ?? el.clientHeight / 2;
    pendingScrollRef.current = {
      worldX: (el.scrollLeft + ax) / zoom - PAN_MARGIN_X,
      worldY: (el.scrollTop + ay) / zoom - PAN_MARGIN_Y,
      zoom: clamped,
      anchorX: ax,
      anchorY: ay,
    };
    setZoom(clamped);
  };

  // Register pointers in capture phase, before card handlers, so a second
  // finger can claim the gesture before either finger starts a card drag.
  const handleStagePointerDownCapture = (e) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2 && !pinchRef.current) {
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = {
        d0: Math.hypot(a.x - b.x, a.y - b.y),
        zoom0: zoom,
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
      };
      // Pinch wins: an in-flight drag/resize is committed once, never resumed.
      if (pendingDragRef.current) {
        clearTimeout(pendingDragRef.current.timer);
        pendingDragRef.current = null;
      }
      const inFlight = dragRef.current;
      if (inFlight?.moved && inFlight.kind !== 'family') {
        if (inFlight.group?.length > 1) {
          for (const g of inFlight.group) {
            if (Number.isFinite(g.x) && Number.isFinite(g.y)) onMoveThreadPos(g.id, g.x, g.y);
          }
        } else if (Number.isFinite(inFlight.x) && Number.isFinite(inFlight.y)) {
          onMoveThreadPos(inFlight.id, inFlight.x, inFlight.y);
        }
      }
      if (sizeDragRef.current?.next) onUpdateThread?.(sizeDragRef.current.id, sizeDragRef.current.next);
      dragRef.current = null;
      panRef.current = null;
      sizeDragRef.current = null;
      setDraggingId(null);
      stopFling();
    }
  };

  const endPointer = (e) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
  };

  const isInteractiveOverlayTarget = (target) =>
    Boolean(
      target?.closest?.(
        '.pad-card, .pad-edge-pill, .pad-controls, .group-pulse-popover, .group-beacon, .group-cursor, [data-overlay-ui="true"], button, a, input, textarea, select'
      )
    );

  const stopFling = () => {
    if (flingRef.current) cancelAnimationFrame(flingRef.current);
    flingRef.current = 0;
  };

  const beginViewPan = (e, cardId) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    if (localX > el.clientWidth - 18 || localY > el.clientHeight - 18) return;
    stopFling();
    e.stopPropagation();
    panRef.current = {
      cardId,
      startX: e.clientX,
      startY: e.clientY,
      left: el.scrollLeft,
      top: el.scrollTop,
      moved: false,
      lastX: e.clientX,
      lastY: e.clientY,
      lastT: performance.now(),
      vx: 0,
      vy: 0,
    };
    try {
      el.setPointerCapture?.(e.pointerId);
    } catch {
      // Untrusted events and a lost pointer cannot be captured.
    }
  };

  const noteCardTap = (thread) => {
    if (!thread || thread.isStrangerCard) return;
    const now = Date.now();
    const last = lastTapRef.current;
    if (last.id === thread.id && now - last.at < 400) {
      lastTapRef.current = { id: null, at: 0 };
      onOpenThread?.(thread.id);
    } else {
      lastTapRef.current = { id: thread.id, at: now };
      if (isYoutubeThread(thread)) {
        setPinnedLive((prev) => (prev.includes(thread.id) ? prev.filter((id) => id !== thread.id) : [...prev, thread.id].slice(-6)));
      }
      if (thread.specimenId === 'terminal-tab') {
        setLiveTermId((prev) => (prev === thread.id ? null : thread.id));
      }
    }
  };

  const handleStagePointerDown = (e) => {
    if (isInteractiveOverlayTarget(e.target)) return;
    if (pointersRef.current.size >= 2) return;
    if (connectFromId) {
      setConnectFromId(null);
      setCursorWorld(null);
      return;
    }
    if (e.shiftKey) {
      stopFling();
      const start = toWorld(e.clientX, e.clientY);
      lassoRef.current = { startX: start.x, startY: start.y };
      setLasso({ minX: start.x, minY: start.y, maxX: start.x, maxY: start.y });
      return;
    }
    beginViewPan(e, null);
  };

  const handleStagePointerMove = (e) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pinchRef.current && pointersRef.current.size >= 2) {
      const el = stageRef.current;
      const [a, b] = [...pointersRef.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      if (el) {
        const rect = el.getBoundingClientRect();
        zoomAround(pinchZoom(pinchRef.current.zoom0, pinchRef.current.d0, dist), {
          x: midX - rect.left,
          y: midY - rect.top,
        });
        el.scrollLeft -= midX - pinchRef.current.midX;
        el.scrollTop -= midY - pinchRef.current.midY;
      }
      pinchRef.current.midX = midX;
      pinchRef.current.midY = midY;
      return;
    }
    if (lassoRef.current) {
      const cur = toWorld(e.clientX, e.clientY);
      const s = lassoRef.current;
      setLasso({
        minX: Math.min(s.startX, cur.x),
        minY: Math.min(s.startY, cur.y),
        maxX: Math.max(s.startX, cur.x),
        maxY: Math.max(s.startY, cur.y),
      });
      return;
    }
    const pending = pendingDragRef.current;
    if (pending && pending.pointerId === e.pointerId) {
      pending.curX = e.clientX;
      pending.curY = e.clientY;
      if (Math.hypot(e.clientX - pending.startX, e.clientY - pending.startY) > 10) {
        // Swipe won: hand off to pan, anchored at the original touch point.
        clearTimeout(pending.timer);
        pendingDragRef.current = null;
        const el = stageRef.current;
        if (el) {
          panRef.current = {
            cardId: null,
            startX: pending.startX,
            startY: pending.startY,
            left: el.scrollLeft,
            top: el.scrollTop,
            moved: true,
            lastX: e.clientX,
            lastY: e.clientY,
            lastT: performance.now(),
            vx: 0,
            vy: 0,
          };
        }
        // fall through: the pan branch below handles this same move
      } else {
        return;
      }
    }
    if (dragRef.current) {
      const d = dragRef.current;
      const dx = (e.clientX - d.startX) / zoom;
      const dy = (e.clientY - d.startY) / zoom;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) d.moved = true;
      const next = clampCardPos(d.origX + dx, d.origY + dy);
      d.x = next.x;
      d.y = next.y;
      if (d.kind === 'family') {
        const seed = peSeed;
        setPeNodes((prev) => prev.map((n) => (n.id === d.id && seed ? applyFamilyWorld(n, next.x, next.y, seed) : n)));
      } else if (d.group?.length > 1) {
        setLocalPos((prev) => {
          const merged = { ...prev };
          for (const g of d.group) {
            const gp = clampCardPos(g.origX + dx, g.origY + dy);
            g.x = gp.x;
            g.y = gp.y;
            merged[g.id] = { ...merged[g.id], ...gp };
          }
          return merged;
        });
      } else {
        setLocalPos((prev) => ({
          ...prev,
          [d.id]: {
            ...prev[d.id],
            ...next,
          },
        }));
      }
    } else if (panRef.current) {
      const p = panRef.current;
      const el = stageRef.current;
      const dx = e.clientX - p.startX;
      const dy = e.clientY - p.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) p.moved = true;
      if (el && p.moved) {
        el.scrollLeft = p.left - dx;
        el.scrollTop = p.top - dy;
      }
      const now = performance.now();
      const dt = Math.max(8, now - p.lastT);
      p.vx = (e.clientX - p.lastX) / dt;
      p.vy = (e.clientY - p.lastY) / dt;
      p.lastX = e.clientX;
      p.lastY = e.clientY;
      p.lastT = now;
    }
    const worldPt = toWorld(e.clientX, e.clientY);
    if (connectFromId) setCursorWorld(worldPt);
    if (onPointerWorldMove) {
      const now = Date.now();
      if (now - lastBroadcastRef.current > 70) {
        lastBroadcastRef.current = now;
        onPointerWorldMove(Math.round(worldPt.x), Math.round(worldPt.y));
      }
    }
  };

  const releaseFling = (vx, vy) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let x = vx * 16;
    let y = vy * 16;
    const step = () => {
      const el = stageRef.current;
      if (!el) return;
      el.scrollLeft -= x;
      el.scrollTop -= y;
      x *= 0.9;
      y *= 0.9;
      if (Math.hypot(x, y) > 0.6) flingRef.current = requestAnimationFrame(step);
      else flingRef.current = 0;
    };
    flingRef.current = requestAnimationFrame(step);
  };

  const handleStagePointerUp = (e) => {
    const wasPinching = Boolean(pinchRef.current);
    endPointer(e);
    if (lassoRef.current) {
      const rect = lasso;
      lassoRef.current = null;
      setLasso(null);
      if (rect) {
        setSelectedIds(
          positionedThreads
            .filter((t) => !t.isStrangerCard && rectsIntersect(rect, rectOf(t.x, t.y, cardSizeOf(t).w, cardSizeOf(t).h)))
            .map((t) => t.id),
        );
      }
      e.currentTarget.releasePointerCapture?.(e.pointerId);
      return;
    }
    if (wasPinching) {
      dragRef.current = null;
      panRef.current = null;
      setDraggingId(null);
      // The finger still down becomes a pan, re-anchored here: no jump, no fling, no tap.
      if (pointersRef.current.size === 1) {
        const rem = [...pointersRef.current.values()][0];
        const el = stageRef.current;
        if (el && rem) {
          panRef.current = {
            cardId: null,
            startX: rem.x,
            startY: rem.y,
            left: el.scrollLeft,
            top: el.scrollTop,
            moved: true,
            lastX: rem.x,
            lastY: rem.y,
            lastT: performance.now(),
            vx: 0,
            vy: 0,
          };
        }
      }
      e.currentTarget.releasePointerCapture?.(e.pointerId);
      return;
    }
    const pendingUp = pendingDragRef.current;
    if (pendingUp && pendingUp.pointerId === e.pointerId) {
      clearTimeout(pendingUp.timer);
      pendingDragRef.current = null;
      if (Math.hypot(e.clientX - pendingUp.startX, e.clientY - pendingUp.startY) <= 10) {
        noteCardTap(threadById[pendingUp.id]);
      }
      e.currentTarget.releasePointerCapture?.(e.pointerId);
      return;
    }
    if (dragRef.current) {
      const d = dragRef.current;
      dragRef.current = null;
      setDraggingId(null);
      if (d.kind === 'family') {
        if (!d.moved) setPeActiveId(d.id);
      } else if (d.moved && d.group?.length > 1) {
        for (const g of d.group) {
          if (Number.isFinite(g.x) && Number.isFinite(g.y)) onMoveThreadPos(g.id, g.x, g.y);
        }
      } else if (d.moved) {
        if (d.moved && Number.isFinite(d.x) && Number.isFinite(d.y)) {
          onMoveThreadPos(d.id, d.x, d.y);
        }
      } else {
        noteCardTap(threadById[d.id]);
      }
      e.currentTarget.releasePointerCapture?.(e.pointerId);
      return;
    }
    if (!panRef.current) return;
    const p = panRef.current;
    panRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (!p.moved && p.cardId) noteCardTap(threadById[p.cardId]);
    else if (p.moved && Math.hypot(p.vx, p.vy) > 0.35) releaseFling(p.vx, p.vy);
  };

  // OS-cancelled gestures (palm rejection, incoming call): commit what moved,
  // never tap, never fling, never leave a stuck drag.
  const handleStagePointerCancel = (e) => {
    endPointer(e);
    const pending = pendingDragRef.current;
    if (pending?.pointerId === e.pointerId) {
      clearTimeout(pending.timer);
      pendingDragRef.current = null;
    }
    lassoRef.current = null;
    setLasso(null);
    const d = dragRef.current;
    if (d?.moved && d.kind !== 'family') {
      if (d.group?.length > 1) {
        for (const g of d.group) {
          if (Number.isFinite(g.x) && Number.isFinite(g.y)) onMoveThreadPos(g.id, g.x, g.y);
        }
      } else if (Number.isFinite(d.x) && Number.isFinite(d.y)) {
        onMoveThreadPos(d.id, d.x, d.y);
      }
    }
    if (sizeDragRef.current?.next) onUpdateThread?.(sizeDragRef.current.id, sizeDragRef.current.next);
    dragRef.current = null;
    panRef.current = null;
    sizeDragRef.current = null;
    setDraggingId(null);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  // One view-origin commit per frame, not one full-tree render per scroll tick.
  const scrollRafRef = useRef(0);
  const handleStageScroll = (e) => {
    const el = e.currentTarget;
    if (scrollRafRef.current) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = 0;
      setViewOrigin({ x: el.scrollLeft, y: el.scrollTop });
    });
  };

  const handleStageWheel = (e) => {
    stopFling();
    const el = stageRef.current;
    const rect = el?.getBoundingClientRect();
    const anchor = rect ? { x: e.clientX - rect.left, y: e.clientY - rect.top } : undefined;
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    zoomAround(zoom * factor, anchor);
  };

  const handleStageDoubleClick = (e) => {
    if (isInteractiveOverlayTarget(e.target)) return;
    const pt = toWorld(e.clientX, e.clientY);
    onDoubleClickPaper?.(Math.round(pt.x - CARD_W / 2), Math.round(pt.y - 80));
  };

  const handleStageKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;
    const step = e.shiftKey ? 96 : 44;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      e.currentTarget.scrollBy({ left: -step });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      e.currentTarget.scrollBy({ left: step });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.currentTarget.scrollBy({ top: -step });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.currentTarget.scrollBy({ top: step });
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      zoomAround(zoom + 0.1);
    } else if (e.key === '-') {
      e.preventDefault();
      zoomAround(zoom - 0.1);
    } else if (e.key === '0') {
      e.preventDefault();
      fitMap();
    } else if (e.key === 'Escape' && connectFromId) {
      setConnectFromId(null);
      setCursorWorld(null);
    } else if (e.key === 'Escape' && selectedIds.length) {
      setSelectedIds([]);
    }
  };

  const focusNodeInView = (thread) => {
    if (!thread) return;
    const size = cardSizeOf(thread);
    scrollToWorld(thread.x + size.w / 2, thread.y + size.h / 2);
  };

  const outlineDrawerRef = useRef(null);
  const outlineBtnRef = useRef(null);
  useEffect(() => {
    if (showOutline) outlineDrawerRef.current?.querySelector('button, [tabindex]')?.focus();
  }, [showOutline]);

  // A teammate's ping pans this Pad so the beacon sits in the middle of the view.
  useEffect(() => {
    if (!pingFocus || !stageRef.current) return;
    scrollToWorld(pingFocus.x, pingFocus.y);
    // zoom intentionally omitted: only a new ping should move the view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pingFocus?.nonce]);

  // Search flies the paper to the first match (bar itself is untouched, per
  // DESIGN.md). Refires only when the first-match board changes.
  useEffect(() => {
    if (!normalizedQuery) {
      searchFlyRef.current = '';
      return;
    }
    const match = positionedThreads.find((t) =>
      `${t.title || ''} ${t.browser?.url || ''} ${t.contextUrl || ''} ${t.summary || ''}`.toLowerCase().includes(normalizedQuery),
    );
    if (!match) return;
    const key = `${normalizedQuery}:${match.id}`;
    if (searchFlyRef.current === key) return;
    searchFlyRef.current = key;
    const size = cardSizeOf(match);
    const targetZoom = Math.min(1.05, Math.max(zoom, 0.7));
    scrollToWorld(match.x + size.w / 2, match.y + size.h / 2, targetZoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalizedQuery, threadSignature]);

  const handleSubmitQuickPost = async (e) => {
    e.preventDefault();
    const cleanTitle = postTitle.trim() || postBody.trim().slice(0, 48);
    const cleanBody = postBody.trim() || postTitle.trim();
    if (!cleanTitle || !onQuickPost) return;
    setPostBusy(true);
    setPostError('');
    try {
      const rect = stageRef.current?.getBoundingClientRect();
      const center = rect
        ? toWorld(rect.left + rect.width / 2, rect.top + rect.height / 2)
        : { x: 460, y: 280 };
      await onQuickPost({
        title: cleanTitle,
        body: cleanBody,
        x: Math.round(center.x - CARD_W / 2),
        y: Math.round(center.y - 80),
        parentId: activeThreadId || positionedThreads[0]?.id || null,
      });
      setPostTitle('');
      setPostBody('');
      postPopoverRef.current?.hidePopover?.();
    } catch (err) {
      setPostError(err.message || 'Save failed — your draft is kept safely here so you can retry.');
    } finally {
      setPostBusy(false);
    }
  };

  const startCardDrag = (e, thread) => {
    if (pointersRef.current.size >= 2) return;
    if (e.target.closest('button, a, input, textarea, select, .pad-card__resize, .prompt-map, .real-term-inline, .xterm, .real-term-wrap')) return;
    if (e.shiftKey && !thread.isStrangerCard) {
      e.stopPropagation();
      setSelectedIds((prev) => (prev.includes(thread.id) ? prev.filter((id) => id !== thread.id) : [...prev, thread.id]));
      return;
    }
    if (connectFromId && !thread.isStrangerCard) {
      e.stopPropagation();
      if (connectFromId !== thread.id) {
        onCreateLink(connectFromId, thread.id);
      }
      setConnectFromId(null);
      setCursorWorld(null);
      return;
    }
    if (!thread.isStrangerCard) {
      const beginCardDrag = (clientX, clientY) => {
        setDraggingId(thread.id);
        const group =
          selectedIds.includes(thread.id) && selectedIds.length > 1
            ? selectedIds
                .map((id) => positionedThreads.find((t) => t.id === id && !t.isStrangerCard))
                .filter(Boolean)
                .map((t) => ({ id: t.id, origX: t.x, origY: t.y, x: t.x, y: t.y }))
            : null;
        dragRef.current = {
          id: thread.id,
          group,
          startX: clientX,
          startY: clientY,
          origX: thread.x,
          origY: thread.y,
          moved: false,
        };
        try {
          stageRef.current?.setPointerCapture?.(e.pointerId);
        } catch {
          // Pointer capture is optional. The move still tracks while the finger stays down.
        }
      };
      stopFling();
      e.stopPropagation();
      if (e.pointerType === 'touch') {
        // Long-press wins the card; a swipe starting on the card pans instead.
        const pending = {
          id: thread.id,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          curX: e.clientX,
          curY: e.clientY,
          timer: null,
        };
        pending.timer = setTimeout(() => {
          if (pendingDragRef.current !== pending) return;
          pendingDragRef.current = null;
          try {
            navigator.vibrate?.(10);
          } catch {
            // Haptics are a nicety, never a blocker.
          }
          beginCardDrag(pending.curX, pending.curY);
        }, 380);
        pendingDragRef.current = pending;
        try {
          stageRef.current?.setPointerCapture?.(e.pointerId);
        } catch {
          // Pointer capture is optional. The move still tracks while the finger stays down.
        }
        return;
      }
      beginCardDrag(e.clientX, e.clientY);
      return;
    }
    beginViewPan(e, thread.isStrangerCard ? null : thread.id);
  };

  const startFamilyDrag = (e, node) => {
    if (e.target.closest('button, a, input, textarea, select')) return;
    stopFling();
    e.stopPropagation();
    setPeActiveId(node.id);
    setDraggingId(`pe-family-${node.id}`);
    dragRef.current = {
      id: node.id,
      kind: 'family',
      startX: e.clientX,
      startY: e.clientY,
      origX: node.wx,
      origY: node.wy,
      moved: false,
    };
    try {
      stageRef.current?.setPointerCapture?.(e.pointerId);
    } catch {
      // Pointer capture is optional. The move still tracks while the finger stays down.
    }
  };

  const fitMap = () => {
    const el = stageRef.current;
    if (!positionedThreads.length || !el) {
      setZoom(1);
      el?.scrollTo({ left: 0, top: 0 });
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const t of positionedThreads) {
      const size = cardSizeOf(t);
      minX = Math.min(minX, t.x);
      minY = Math.min(minY, t.y);
      maxX = Math.max(maxX, t.x + size.w);
      maxY = Math.max(maxY, t.y + size.h);
    }
    for (const n of peNodes) {
      if (!Number.isFinite(n.wx) || !Number.isFinite(n.wy)) continue;
      minX = Math.min(minX, n.wx);
      minY = Math.min(minY, n.wy);
      maxX = Math.max(maxX, n.wx + FAMILY_BOARD_W);
      maxY = Math.max(maxY, n.wy + FAMILY_BOARD_H);
    }
    const padMargin = embeddedMode ? 44 : 88;
    const mapW = Math.max(400, maxX - minX);
    const mapH = Math.max(300, maxY - minY);
    const zoomed = clampFitZoom(
      Math.min((el.clientWidth - padMargin * 2) / mapW, (el.clientHeight - padMargin * 2) / mapH),
    );
    setZoom(zoomed);
    scrollToWorld((minX + maxX) / 2, (minY + maxY) / 2, zoomed);
  };

  const worldSize = useMemo(() => {
    let maxX = 1680;
    let maxY = 980;
    // On a phone the add bar covers the bottom of the scroller. Extra room
    // below the last card lets that card scroll up above the bar.
    const slack = stageSize.w > 0 && stageSize.w <= 820 ? 520 : 180;
    for (const t of positionedThreads) {
      const size = cardSizeOf(t);
      maxX = Math.max(maxX, (t.x || 0) + size.w + 180);
      maxY = Math.max(maxY, (t.y || 0) + size.h + slack);
    }
    for (const n of peNodes) {
      if (!Number.isFinite(n.wx) || !Number.isFinite(n.wy)) continue;
      maxX = Math.max(maxX, n.wx + FAMILY_BOARD_W + 180);
      maxY = Math.max(maxY, n.wy + FAMILY_BOARD_H + slack);
    }
    return { w: maxX, h: maxY };
  }, [positionedThreads, stageSize.w, peNodes]);

  useLayoutEffect(() => {
    const el = stageRef.current;
    const job = pendingScrollRef.current;
    if (!el || !job || job.zoom !== zoom) return;
    applyScroll(el, job);
    pendingScrollRef.current = null;
  }, [zoom, worldSize.w, worldSize.h]);

  useLayoutEffect(() => {
    if (placedRef.current) return;
    const el = stageRef.current;
    if (!el || el.clientWidth < 40 || !positionedThreads.length) return;
    placedRef.current = true;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const t of positionedThreads) {
      const size = cardSizeOf(t);
      minX = Math.min(minX, t.x);
      minY = Math.min(minY, t.y);
      maxX = Math.max(maxX, t.x + size.w);
      maxY = Math.max(maxY, t.y + size.h);
    }
    scrollToWorld((minX + maxX) / 2, (minY + maxY) / 2, zoom, {
      x: el.clientWidth / 2,
      y: Math.round(el.clientHeight * 0.42),
    });
    setViewOrigin({ x: el.scrollLeft, y: el.scrollTop });
  }, [positionedThreads, zoom]);

  // A box just added on a phone. The anchor keeps the card under the header
  // and above the add bar. worldSize.h is a dependency so the pan runs again
  // once the extra scroll room below the card exists.
  useEffect(() => {
    if (!revealFocus || !stageRef.current) return;
    const el = stageRef.current;
    // Left-align the new box so the next column still peeks in from the right.
    scrollToWorld(revealFocus.x, revealFocus.y, zoom, {
      x: Math.max(150, Math.min(190, el.clientWidth * 0.34)),
      y: Math.min(260, Math.max(200, el.clientHeight * 0.36)),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealFocus?.nonce, worldSize.h]);

  const wheelHandlerRef = useRef(handleStageWheel);
  wheelHandlerRef.current = handleStageWheel;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      setStageSize({ w: rect.width, h: rect.height });
    };
    measure();
    const onWheel = (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      wheelHandlerRef.current(event);
    };
    const onTouchMove = (event) => {
      if (panRef.current || dragRef.current) event.preventDefault();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchmove', onTouchMove);
      observer?.disconnect();
    };
  }, []);

  const spreadPromptFamilies = (seed = peSeed) => {
    if (!seed) return;
    setPeSpread(true);
    setPromptRoom({ id: seed.id, w: CARD_W, h: CARD_H });
    setPeNodes((prev) => layoutFamilyBoards(true, seed, prev));
  };

  const gatherPromptFamilies = (seed = peSeed) => {
    if (!seed) return;
    setPeSpread(false);
    setPromptRoom(null);
    setPeNodes((prev) => layoutFamilyBoards(false, seed, prev));
  };

  useEffect(() => {
    if (autoPeRef.current || stageSize.w < 240) return;
    const pe = positionedThreads.find((t) => t.specimenId === 'prompt-engineer' && !t.isStrangerCard);
    if (!pe) return;
    autoPeRef.current = true;
    const nextSize = { w: CARD_W, h: CARD_H };
    if ((pe.w || 0) > CARD_W + 40 || (pe.h || 0) > CARD_H + 40) {
      setLocalPos((prev) => ({ ...prev, [pe.id]: { ...prev[pe.id], x: pe.x, y: pe.y, ...nextSize } }));
      onUpdateThread?.(pe.id, nextSize);
    }
    setPromptRoom(null);
    setPeSpread(false);
    setPeNodes(gatherFamilyWorld(pe, defaultNodes(6)));
    // Family boards start around the seed. Stretch grows them over VIDEO/FOOD.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadSignature, stageSize.w]);

  const beginCardResize = (e, thread) => {
    if (pointersRef.current.size >= 2) return;
    e.stopPropagation();
    e.preventDefault();
    const current = promptRoom?.id === thread.id ? { w: promptRoom.w, h: promptRoom.h } : cardSizeOf(thread);
    sizeDragRef.current = {
      id: thread.id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      w: current.w,
      h: current.h,
      pe: thread.specimenId === 'prompt-engineer',
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onCardResizeMove = (e) => {
    const start = sizeDragRef.current;
    if (!start || e.pointerId !== start.pointerId) return;
    const next = clampCardSize(start.w + (e.clientX - start.startX) / (zoom || 1), start.h + (e.clientY - start.startY) / (zoom || 1));
    start.next = next;
    if (start.pe) setPromptRoom({ id: start.id, ...next });
    setLocalPos((prev) => ({ ...prev, [start.id]: { ...prev[start.id], ...next } }));
  };

  const onCardResizeUp = (e) => {
    const start = sizeDragRef.current;
    if (!start || (e.pointerId != null && e.pointerId !== start.pointerId)) return;
    sizeDragRef.current = null;
    if (start.next) onUpdateThread?.(start.id, start.next);
  };

  const embeddedIds = useMemo(() => {
    const ids = pickLiveEmbeds({
      threads: positionedThreads.map((t) => ({
        id: t.id,
        x: t.x,
        y: t.y,
        isYoutube: isYoutubeThread(t),
        isStrangerCard: Boolean(t.isStrangerCard),
      })),
      pinnedIds: pinnedLive,
      pan: { x: PAN_MARGIN_X * zoom - viewOrigin.x, y: PAN_MARGIN_Y * zoom - viewOrigin.y },
      zoom,
      stageW: stageSize.w,
      stageH: stageSize.h,
      cardW: CARD_W,
      cardH: CARD_H,
      limit: 6,
    });
    return new Set(ids);
  }, [positionedThreads, pinnedLive, viewOrigin, zoom, stageSize]);

  const connectSource = connectFromId ? threadById[connectFromId] : null;
  const extent = scrollSize(worldSize.w, worldSize.h, zoom);
  const visibleRect = useMemo(
    () => visibleWorldRect(viewOrigin.x, viewOrigin.y, stageSize.w, stageSize.h, zoom),
    [viewOrigin, stageSize, zoom],
  );
  const paperShift = useMemo(() => {
    const bounds = cardBounds(positionedThreads, CARD_W, CARD_H);
    const center = viewCenterWorld(viewOrigin.x, viewOrigin.y, stageSize.w, stageSize.h, zoom);
    return fieldShift(center, bounds);
  }, [positionedThreads, viewOrigin, stageSize, zoom]);
  const hasMoreSheet = phoneLayout && !embeddedMode;

  return (
    <div
      className={`pad-stage ${embeddedMode ? 'pad-stage--embedded' : ''} ${connectFromId ? 'pad-stage--linking' : ''}`}
    >
      <div
        ref={stageRef}
        tabIndex={0}
        role="region"
        className={`pad-scroller${paperShift > 0.08 ? ' pad-scroller--shifted' : ''}`}
        style={{ '--pad-shift': paperShift.toFixed(3), '--pad-zoom': zoom }}
        onPointerDownCapture={handleStagePointerDownCapture}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={handleStagePointerCancel}
        onScroll={handleStageScroll}
        onDoubleClick={handleStageDoubleClick}
        onKeyDown={handleStageKeyDown}
        aria-label="Visual Mind-Map Browser Pad. Grab a board anywhere and pull it across the empty paper. Stretch it from the bottom-right corner. Arrow keys scroll, plus or minus zoom, 0 fits. Tap a video to keep it playing here. Double-tap or Open for the full view."
      >
      <div
        className="pad-scroll-size"
        style={{ width: extent.w, height: extent.h }}
      >
      <div
        className="pad-world"
        style={{
          width: worldSize.w,
          height: worldSize.h,
          transform: `translate(${PAN_MARGIN_X * zoom}px, ${PAN_MARGIN_Y * zoom}px) scale(${zoom})`,
        }}
      >
        {/* Organic Curved Mind-Map Connectors */}
        <svg className="pad-edges" width={worldSize.w} height={worldSize.h} aria-hidden="true">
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
                  className={`pad-edge-path ${active ? 'pad-edge-path--active' : ''} ${landedThreadId && (link.from === landedThreadId || link.to === landedThreadId) ? 'pad-edge-path--landed' : ''}`}
                />
                <circle cx={curve.sx} cy={curve.sy} r="3.5" className="pad-edge-dot" />
                <circle cx={curve.tx} cy={curve.ty} r="3.5" className="pad-edge-dot" />
              </g>
            );
          })}

          {peSeed &&
            peNodes.map((n) => {
              if (!Number.isFinite(n.wx) || !Number.isFinite(n.wy)) return null;
              const size = cardSizeOf(peSeed);
              const sx = peSeed.x + size.w / 2;
              const sy = peSeed.y + size.h / 2;
              const tx = n.wx + FAMILY_BOARD_W / 2;
              const ty = n.wy + FAMILY_BOARD_H / 2;
              const active = n.id === peActiveId;
              return (
                <path
                  key={`pe-line-${n.id}`}
                  d={`M ${sx} ${sy} L ${tx} ${ty}`}
                  className={`pad-edge-path ${active ? 'pad-edge-path--active' : ''}`}
                />
              );
            })}

          {connectSource && cursorWorld && (
            <path
              d={`M ${connectSource.x + cardSizeOf(connectSource).w / 2} ${connectSource.y + cardSizeOf(connectSource).h / 2} Q ${(connectSource.x + cardSizeOf(connectSource).w / 2 + cursorWorld.x) / 2} ${connectSource.y + cardSizeOf(connectSource).h / 2}, ${cursorWorld.x} ${cursorWorld.y}`}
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
                  className="pad-edge-pill__x"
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
              <span className="mono-tag mono-tag--sage">Your shared desk (max 3)</span>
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
          const watching = embeddedIds.has(t.id);
          const kept = pinnedLive.includes(t.id);
          const poster = normalizeLook(boardLooks?.[t.id]);
          const size = cardSizeOf(t);
          const isPrompt = t.specimenId === 'prompt-engineer';
          const isPromptRoom = isPrompt && peSpread;
          const isGrouped = selectedIds.includes(t.id);
          // Off-screen boards unmount (halo in pad-field). Dragging, selected,
          // grouped, linking-source and search-match boards always stay.
          const culled =
            !rectVisible(visibleRect, t.x, t.y, size.w, size.h) &&
            draggingId !== t.id &&
            !isSelected &&
            !isGrouped &&
            connectFromId !== t.id &&
            liveTermId !== t.id &&
            !searchMatch;
          if (culled) {
            return (
              <article
                key={t.id}
                aria-hidden="true"
                className="pad-card pad-card--culled"
                style={{ left: t.x, top: t.y, width: size.w, height: size.h }}
              />
            );
          }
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
              data-poster={poster}
              className={`pad-card ${poster !== 'desk' ? `pad-card--poster-${poster}` : ''} ${isGrouped ? 'pad-card--grouped' : ''} ${draggingId === t.id ? 'pad-card--dragging' : ''} ${isSelected ? 'pad-card--selected' : ''} ${isConnectSource ? 'pad-card--connecting' : ''} ${waitingCount > 0 ? 'pad-card--attention' : ''} ${searchDimmed ? 'pad-card--dimmed' : ''} ${searchMatch ? 'pad-card--match' : ''} ${t.isStrangerCard ? 'pad-card--stranger' : ''} ${landedThreadId === t.id ? 'pad-card--landed' : ''} ${watching ? 'pad-card--watching' : ''} ${isPrompt ? 'pad-card--prompt-seed' : ''}`}
              style={{
                left: t.x,
                top: t.y,
                width: size.w,
                height: size.h,
              }}
              onPointerDown={(e) => startCardDrag(e, t)}
              onPointerEnter={() => setHoveredId(t.id)}
              onPointerLeave={() => setHoveredId((prev) => (prev === t.id ? null : prev))}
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
                <MiniBrowserPreview
                  thread={t}
                  phoneLayout={phoneLayout}
                  onSelectHandle={onSelectHandle}
                  embed={watching}
                  liveTerminal={liveTermId === t.id}
                  onExecFallback={onComputerAction ? (cmd) => onComputerAction(t.id, 'exec', { command: cmd }, 'owner') : undefined}
                  promptExpanded={peSpread}
                  promptNodes={peNodes}
                  promptActiveId={peActiveId}
                  promptFamilyCount={peNodes.length}
                  onPromptStretch={() => spreadPromptFamilies(t)}
                  onPromptShrink={() => gatherPromptFamilies(t)}
                  onPromptDoc={onSpawnPromptDoc}
                  onPromptSeed={(id, seed) => onUpdateThread?.(id, { title: `Prompt Engineer · ${seed}`, contextUrl: `hop://prompts?q=${encodeURIComponent(seed)}` })}
                  onPromptFamilyCount={(n) => {
                    setPeNodes((prev) => {
                      const next = resizeNodes(prev, n);
                      return layoutFamilyBoards(peSpread, t, next);
                    });
                    setPeActiveId((id) => (n === 6 && (id === 'stakes' || id === 'voice') ? 'tone' : id));
                  }}
                />
              </div>
              {!t.isStrangerCard && (
                <button
                  type="button"
                  className="pad-card__resize"
                  aria-label={`Stretch ${t.title} bigger or smaller`}
                  onPointerDown={(ev) => beginCardResize(ev, t)}
                  onPointerMove={onCardResizeMove}
                  onPointerUp={onCardResizeUp}
                  onPointerCancel={onCardResizeUp}
                />
              )}

              {/* Calm Instrument Footer */}
              <div className="pad-card__foot">
                <div className="pad-card__title-row">
                  <span className="pad-card__title">{t.title}</span>
                  {watching && (
                    <span className="pad-card__live-chip" title={kept ? 'Kept playing in this box' : 'Playing in this box'}>
                      {kept ? 'Kept' : 'Live'}
                    </span>
                  )}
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
                      title={isPrompt ? 'Spread family boards over the Pad' : 'Open the full view'}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        if (isPrompt) {
                          if (peSpread) gatherPromptFamilies(t);
                          else spreadPromptFamilies(t);
                          return;
                        }
                        onOpenThread(t.id);
                      }}
                    >
                      {isPrompt ? (peSpread ? 'Shrink' : 'Stretch') : 'Open'} <ArrowUpRight size={12} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}

        {peSeed &&
          peNodes.map((n) => {
            if (!Number.isFinite(n.wx) || !Number.isFinite(n.wy)) return null;
            const cap = familyCaption(n);
            const dragging = draggingId === `pe-family-${n.id}`;
            if (!dragging && peActiveId !== n.id && !rectVisible(visibleRect, n.wx, n.wy, FAMILY_BOARD_W, FAMILY_BOARD_H)) return null;
            return (
              <article
                key={`pe-family-${n.id}`}
                data-inspect={`pad-card-prompt-family-${n.family}`}
                className={`pad-card pad-card--prompt-family pad-card--prompt-family-${n.family} ${n.id === peActiveId ? 'is-on' : ''} ${dragging ? 'pad-card--dragging' : ''}`}
                style={{ left: n.wx, top: n.wy, width: FAMILY_BOARD_W, height: FAMILY_BOARD_H }}
                onPointerDown={(e) => startFamilyDrag(e, n)}
              >
                <div className="pad-card__bar">
                  <span className="pad-vm-badge" title={`${cap.label} family board`}>
                    <i className="pad-vm-dot pad-vm-dot--running" />
                    {cap.label}
                  </span>
                  <span className="pad-card__url">hop://prompts/{n.family}</span>
                </div>
                <div className="pad-card__viewport">
                  <div className="prompt-family__body">
                    <b>{cap.label}</b>
                    <p>{cap.rung}</p>
                    <small>heat {cap.heat} · pull across the paper</small>
                  </div>
                </div>
              </article>
            );
          })}

        {/* Live Multiplayer Group Cursors (clickable @handle pills) */}
        {showGroupCursors &&
          [...(room?.members || []).filter((m) => !m.isSample), ...Object.values(remoteCursors || {})].map((m) => (
            <button
              key={m.id || m.handle}
              type="button"
              className="group-cursor group-cursor--btn"
              style={{ left: 0, top: 0, transform: `translate(${m.x ?? 620}px, ${m.y ?? 240}px)` }}
              title={`Open @${m.handle}'s profile`}
              onClick={(ev) => {
                ev.stopPropagation();
                if (m.handle) onSelectHandle?.(m.handle);
              }}
            >
              <span className="group-cursor__arrow" style={{ background: m.color || 'var(--color-focus)' }} />
              <span className="group-cursor__tag" style={{ background: m.color || 'var(--color-focus)' }}>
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
            <span className="group-beacon__ring" style={{ borderColor: room.activeBeacon.color || 'var(--color-accent)' }} />
            <span className="group-beacon__pill" style={{ background: room.activeBeacon.color || 'var(--color-accent)' }}>
              @{room.activeBeacon.by}: {room.activeBeacon.note}
            </span>
          </button>
        )}

        {/* Shift-drag lasso in world coords */}
        {lasso && (
          <div
            className="pad-lasso"
            aria-hidden="true"
            style={{
              left: lasso.minX,
              top: lasso.minY,
              width: Math.max(1, lasso.maxX - lasso.minX),
              height: Math.max(1, lasso.maxY - lasso.minY),
            }}
          />
        )}
      </div>
      </div>
      </div>

      {/* Linking Mode Banner */}
      {connectFromId && (
        <div
          className="pad-toast"
          role="status"
          aria-live="polite"
          data-overlay-ui="true"
          onPointerDown={(e) => e.stopPropagation()}
        >
          Select another mind-map card to wire a branch from <strong>{connectSource?.title || 'node'}</strong> ·{' '}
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

      {/* Synchronized Keyboard-Accessible Mind-Map Outline Drawer */}
      {showOutline && (
        <aside
          className="pad-outline-drawer"
          data-overlay-ui="true"
          aria-label="Synchronized Mind-Map Outline"
          ref={outlineDrawerRef}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              setShowOutline(false);
              outlineBtnRef.current?.focus();
            }
          }}
        >
          <div className="group-pulse__head">
            <span className="mono-tag mono-tag--cobalt">
              <ListTree size={11} /> Outline ({positionedThreads.length})
            </span>
            <button
              type="button"
              className="pad-icon-close"
              aria-label="Close mind-map outline"
              onClick={() => setShowOutline(false)}
            >
              <X size={13} />
            </button>
          </div>
          <p style={{ margin: 'var(--space-2) 0 var(--space-4)', fontSize: 'var(--fs-xs)', color: 'var(--color-ink-2)' }}>
            Keyboard-synchronized view of every card &amp; linked note on this pad.
          </p>
          <ul className="pad-outline-list">
            {positionedThreads.map((t, idx) => {
              const linkedCount = (links || []).filter((l) => l.from === t.id || l.to === t.id).length;
              return (
                <li
                  key={t.id}
                  className={`pad-outline-item ${activeThreadId === t.id ? 'pad-outline-item--active' : ''}`}
                >
                  <div className="pad-outline-item__main">
                    <button
                      type="button"
                      className="pad-outline-item__title"
                      onClick={() => {
                        focusNodeInView(t);
                        onOpenThread?.(t.id);
                      }}
                    >
                      <span className="mono-tag">{t.computerId || `#${idx + 1}`}</span>
                      <span>{t.title}</span>
                    </button>
                    <span className="pad-outline-item__meta">{linkedCount} link{linkedCount === 1 ? '' : 's'}</span>
                  </div>
                  <div className="pad-outline-item__actions">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => focusNodeInView(t)}
                      title="Center this card on the Pad"
                    >
                      Center
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        if (connectFromId && connectFromId !== t.id) {
                          onCreateLink?.(connectFromId, t.id);
                          setConnectFromId(null);
                        } else {
                          setConnectFromId(t.id);
                        }
                      }}
                    >
                      <Link2 size={11} /> {connectFromId === t.id ? 'Linking…' : connectFromId ? 'Connect Here' : 'Link'}
                    </button>
                    {onReorderThread && (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={idx === 0}
                          aria-label={`Move ${t.title} up in outline`}
                          onClick={() => onReorderThread(t.id, 'up')}
                        >
                          <ArrowUp size={11} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={idx === positionedThreads.length - 1}
                          aria-label={`Move ${t.title} down in outline`}
                          onClick={() => onReorderThread(t.id, 'down')}
                        >
                          <ArrowDown size={11} />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>
      )}

      {/* Quick Post Note / Source Composer (Native HTML Popover) */}
      {!embeddedMode && onQuickPost && (
        <form
          ref={postPopoverRef}
          id="pad-quick-post-popover"
          popover="auto"
          className="group-pulse-popover pad-quick-post-popover"
          data-overlay-ui="true"
          aria-label="Post a note or card to the Pad"
          onPointerDown={(e) => e.stopPropagation()}
          onSubmit={handleSubmitQuickPost}
        >
          <div className="group-pulse__head">
            <span className="mono-tag mono-tag--cobalt">
              <Send size={11} /> Quick post to Pad
            </span>
            <button
              type="button"
              className="pad-icon-close"
              aria-label="Close quick post composer"
              popoverTarget="pad-quick-post-popover"
              popoverTargetAction="hide"
            >
              <X size={13} />
            </button>
          </div>
          <label className="field-label" htmlFor="pad-quick-post-title" style={{ marginTop: 'var(--space-3)' }}>
            Card or note title
          </label>
          <input
            id="pad-quick-post-title"
            className="field-input"
            placeholder="e.g., Key takeaway on ATP hydrolysis"
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
            required
          />
          <label className="field-label" htmlFor="pad-quick-post-body" style={{ marginTop: 'var(--space-3)' }}>
            Note details (auto-saved locally while typing)
          </label>
          <textarea
            id="pad-quick-post-body"
            className="field-textarea"
            style={{ minHeight: 68 }}
            placeholder="Write a note, paste a link, or jot a study takeaway…"
            value={postBody}
            onChange={(e) => setPostBody(e.target.value)}
          />
          {postError && (
            <div className="recovery-banner recovery-banner--error" role="alert">
              <AlertTriangle size={13} />
              <span>{postError}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
            <button
              type="button"
              className="btn btn-sm"
              popoverTarget="pad-quick-post-popover"
              popoverTargetAction="hide"
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={postBusy}>
              <Send size={12} /> {postBusy ? 'Posting…' : postError ? 'Retry Post' : 'Post to Pad'}
            </button>
          </div>
        </form>
      )}

      {/* Explicit Voice Opt-In & Denied Microphone Recovery Popover */}
      {!embeddedMode && (
        <div
          ref={voicePopoverRef}
          id="pad-voice-popover"
          popover="auto"
          className="group-pulse-popover pad-voice-popover"
          data-overlay-ui="true"
          role="dialog"
          aria-label="Spatial Voice Controls and Recovery"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="group-pulse__head">
            <span className="mono-tag mono-tag--cobalt">
              <Mic size={11} /> Free spatial voice, live WebRTC
            </span>
            <button
              type="button"
              className="pad-icon-close"
              aria-label="Close voice panel"
              popoverTarget="pad-voice-popover"
              popoverTargetAction="hide"
              onClick={() => onClearVoiceError?.()}
            >
              <X size={13} />
            </button>
          </div>
          {voiceError ? (
            <div className="recovery-banner recovery-banner--error" role="alert" style={{ marginTop: 'var(--space-3)' }}>
              <AlertTriangle size={14} />
              <div>
                <strong>Microphone unavailable or permission denied:</strong> {voiceError}
                <p style={{ margin: 'var(--space-2) 0 0', fontSize: 'var(--fs-xs)' }}>
                  Recovery: allow Microphone in your browser address bar settings, then click Retry Mic, or use text Post / Study Room Chat without audio.
                </p>
              </div>
            </div>
          ) : (
            <p style={{ margin: 'var(--space-3) 0 var(--space-4)', fontSize: 'var(--fs-sm)', color: 'var(--color-ink-2)', lineHeight: 1.45 }}>
              Open Hop only requests microphone access after you click <strong>Connect Mic</strong> below. Everyone in this room hears live spatial audio.
            </p>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-4)', marginTop: 'var(--space-4)' }}>
            {voiceError && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  onClearVoiceError?.();
                  voicePopoverRef.current?.hidePopover?.();
                  openPopoverAnchored(postPopoverRef.current, postBtnRef.current);
                }}
              >
                Use Text Post Instead
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              popoverTarget="pad-voice-popover"
              popoverTargetAction="hide"
              onClick={async () => {
                onClearVoiceError?.();
                await onToggleVoice?.();
              }}
            >
              <Mic size={12} /> {voiceError ? 'Retry Mic' : 'Connect Mic'}
            </button>
          </div>
        </div>
      )}

      {/* Compact Multiplayer Group Pulse Popover */}
      {!embeddedMode && room?.activePoll && (
        <div
          id="pad-group-pulse-popover"
          popover="auto"
          className="group-pulse-popover"
          data-overlay-ui="true"
          role="dialog"
          aria-label="Multiplayer Group Pulse"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="group-pulse__head">
            <span className="mono-tag mono-tag--cobalt">
              <Sparkles size={11} /> Group pulse
            </span>
            <button
              type="button"
              className="pad-icon-close"
              aria-label="Close group pulse"
              popoverTarget="pad-group-pulse-popover"
              popoverTargetAction="hide"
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
                    <span className="group-pulse__bar" style={{ transform: `scaleX(${pct / 100})` }} />
                    <span className="group-pulse__label">{opt.label}</span>
                    <span className="group-pulse__count">{opt.votes.length}</span>
                  </button>
                );
              });
            })()}
          </div>
          <div className="group-pulse__foot">
            <span>
              <Users size={12} /> {(room.members || []).filter((m) => !m.isSample).length + 1} online in {room.name}
            </span>
          </div>
        </div>
      )}

      {/* Tactile Bottom-Left Pad Controls: Zoom · Fit · Outline · Ping · Post · Pulse · Voice · Stranger */}
      <div
        className={`pad-controls ${embeddedMode ? 'pad-controls--embedded' : ''}`}
        data-overlay-ui="true"
        aria-label="Pad view and collaboration controls"
        onPointerDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="pad-ctrl-btn"
          aria-label="Zoom out"
          title={`Zoom out, down to ${Math.round(MIN_ZOOM * 100)}%`}
          disabled={zoom <= MIN_ZOOM}
          onClick={() => zoomAround(zoom - 0.1)}
        >
          <Minus size={13} />
        </button>
        <span className="pad-ctrl-zoom">{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          className="pad-ctrl-btn"
          aria-label="Zoom in"
          disabled={zoom >= MAX_ZOOM}
          onClick={() => zoomAround(zoom + 0.1)}
        >
          <Plus size={13} />
        </button>
        <span className="pad-ctrl-sep" aria-hidden="true" />
        <button type="button" className="pad-ctrl-btn pad-ctrl-btn--text" onClick={fitMap} title="Fit all cards in view">
          <Maximize2 size={12} /> Fit
        </button>
        {hasMoreSheet && (
          <button type="button" className="pad-ctrl-btn pad-more__mobile" popoverTarget="pad-more" aria-haspopup="dialog">
            More
          </button>
        )}
        <div className="pad-more" id={hasMoreSheet ? 'pad-more' : undefined} popover={hasMoreSheet ? 'auto' : undefined} role={hasMoreSheet ? 'dialog' : undefined} aria-label={hasMoreSheet ? 'Pad tools' : undefined}>
        {hasMoreSheet && (
          <div className="pad-more__mobile pad-more__heading">
            <strong>Pad tools</strong>
            <button type="button" className="pad-icon-close" aria-label="Close Pad tools" popoverTarget="pad-more" popoverTargetAction="hide">
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )}
        {selectedIds.length > 0 && (
          <button
            type="button"
            className="pad-ctrl-btn pad-ctrl-btn--text pad-ctrl-btn--active"
            onClick={() => setSelectedIds([])}
            popoverTarget={hasMoreSheet ? 'pad-more' : undefined}
            popoverTargetAction="hide"
            title="Boards selected with Shift+click or Shift+drag lasso. Drag any selected board to move the group. Click to clear."
          >
            {selectedIds.length} selected
          </button>
        )}
        <button
          type="button"
          className={`pad-ctrl-btn pad-ctrl-btn--text ${showOutline ? 'pad-ctrl-btn--active' : ''}`}
          aria-expanded={showOutline}
          ref={outlineBtnRef}
          onClick={() => setShowOutline((v) => !v)}
          popoverTarget={hasMoreSheet ? 'pad-more' : undefined}
          popoverTargetAction="hide"
          title="Open keyboard-accessible Mind-Map Outline"
        >
          <ListTree size={12} /> Outline
        </button>
        {!embeddedMode && (
          <>
            {hasMoreSheet && (
              <button type="button" className="pad-ctrl-btn pad-more__mobile" popoverTarget="demo-menu-list">
                <Plus size={12} /> Add a demo box
              </button>
            )}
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
              popoverTarget={hasMoreSheet ? 'pad-more' : undefined}
              popoverTargetAction="hide"
              onClick={() => {
                const rect = stageRef.current?.getBoundingClientRect();
                const center = rect
                  ? toWorld(rect.left + rect.width / 2, rect.top + rect.height / 2)
                  : { x: 480, y: 260 };
                onPingGroup?.(Math.round(center.x), Math.round(center.y));
              }}
            >
              <Radio size={12} /> Ping
            </button>
            {onQuickPost && (
              <button
                ref={postBtnRef}
                type="button"
                className="pad-ctrl-btn pad-ctrl-btn--text"
                popoverTarget="pad-quick-post-popover"
                title="Quick-post a note or source card onto the Pad"
              >
                <Send size={12} /> Post
              </button>
            )}
            {room?.activePoll && (
              <button
                type="button"
                className="pad-ctrl-btn pad-ctrl-btn--text"
                popoverTarget="pad-group-pulse-popover"
                title="Live multiplayer Group Pulse poll"
              >
                <Sparkles size={12} /> Pulse
              </button>
            )}
            <span className="pad-ctrl-sep" aria-hidden="true" />
            <button
              ref={voiceBtnRef}
              type="button"
              className={`pad-ctrl-btn pad-ctrl-btn--text ${voiceOn ? 'pad-ctrl-btn--voice' : ''}`}
              popoverTarget={voiceOn ? (hasMoreSheet ? 'pad-more' : undefined) : 'pad-voice-popover'}
              popoverTargetAction={voiceOn && hasMoreSheet ? 'hide' : undefined}
              title="Free live WebRTC spatial voice"
              onClick={voiceOn ? () => onToggleVoice?.() : undefined}
            >
              {voiceOn ? <Mic size={12} /> : <MicOff size={12} />}{' '}
              {voiceOn ? (voiceSpeaking ? 'Live' : 'Voice ON') : 'Voice'}
            </button>
            <button
              type="button"
              className={`pad-ctrl-btn pad-ctrl-btn--text ${strangerActive ? 'pad-ctrl-btn--active' : ''}`}
              title="Stranger Mode: match with another pad (max 3+3 boards)"
              onClick={() => onToggleStranger?.()}
              popoverTarget={hasMoreSheet ? 'pad-more' : undefined}
              popoverTargetAction="hide"
            >
              <Shuffle size={12} /> Stranger
            </button>
          </>
        )}
        </div>
      </div>
    </div>
  );
}
