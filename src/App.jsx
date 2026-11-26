import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'framer-motion';
import {
  Globe,
  Plus,
  LogOut,
  UserCheck,
  User,
  X,
  Compass,
  Sparkles,
  Info,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import {
  fetchSession,
  signInHandle,
  signOutHandle,
  fetchBoard,
  fetchHealth,
  fetchHarnesses,
  createThread,
  updateThread,
  postMessage,
  deleteMessage,
  toggleReaction,
  createPin,
  createLink,
  deleteLink,
  applyTemplate,
  runComputerTask,
  controlComputerLifecycle,
  updateComputerPermissions,
  controlComputerWheel,
  runComputerAction,
  handoffComputer,
  decideApproval,
  createSkill,
  runComputerSkill,
  sendPresence,
  triggerRoomBeacon,
  voteRoomPoll,
  broadcastCursor,
  onSync,
} from './lib/api';
import PadCanvas from './components/PadCanvas';
import HopLabView from './components/HopLabView';
import AboutView from './components/AboutView';
import ThreadSplitModal from './components/ThreadSplitModal';
import DesignOverlay from './components/DesignOverlay';

const AVATAR_SWATCHES = ['#b82914', '#1254a1', '#2b7a57', '#7c3f1c', '#5b3a82'];

const SITE_TABS = [
  { id: 'pad', label: 'Pad', icon: Compass },
  { id: 'lab', label: 'Hop Lab', icon: Sparkles },
  { id: 'about', label: 'About', icon: Info },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('pad'); // 'pad' | 'lab' | 'about'
  const [user, setUser] = useState(null);
  const [board, setBoard] = useState({
    maxComputers: 20,
    room: null,
    lanes: [],
    threads: [],
    links: [],
    pins: [],
    approvals: [],
    audit: [],
    skills: [],
  });
  const [health, setHealth] = useState(null);
  const [harnesses, setHarnesses] = useState([]);
  const [notice, setNotice] = useState('');
  const [activeThreadId, setActiveThreadId] = useState(null);

  // Multiplayer group cursor visibility & multi-tab/cross-device cursors
  const [showGroupCursors, setShowGroupCursors] = useState(true);
  const [remoteCursors, setRemoteCursors] = useState({});
  const clientIdRef = useRef(`tab-${Math.random().toString(36).slice(2, 9)}`);
  const lastPointerRef = useRef({ x: 640, y: 280 });

  // Lamp Bunny Mini Extra Effects state
  const [bunnyEffects, setBunnyEffects] = useState({
    glow2700k: false,
    earCues: true,
    consentGuard: true,
  });
  const [earPulseTick, setEarPulseTick] = useState(0);

  // Simple browser-pad omnibar
  const [omniInput, setOmniInput] = useState('');

  // Compact handle popover (top-right)
  const [showAuthPop, setShowAuthPop] = useState(false);
  const [handleInput, setHandleInput] = useState('');
  const [roleInput, setRoleInput] = useState('Designer');
  const [colorInput, setColorInput] = useState('#b82914');

  // Drop-on-paper modal (triggered by double-clicking paper)
  const [dropPrompt, setDropPrompt] = useState(null);
  const [dropTitle, setDropTitle] = useState('');
  const [dropUrl, setDropUrl] = useState('');
  const [dropBody, setDropBody] = useState('');
  const [dropSpecimen, setDropSpecimen] = useState('custom-note');

  const triggerEarCue = useCallback(() => {
    setEarPulseTick((t) => t + 1);
  }, []);

  const mergeLivePeers = useCallback((livePeers) => {
    if (!livePeers || typeof livePeers !== 'object') return;
    setRemoteCursors((prev) => {
      const next = { ...prev };
      for (const [id, peer] of Object.entries(livePeers)) {
        if (!id || id === clientIdRef.current) continue;
        next[id] = {
          id,
          handle: peer.handle || 'teammate',
          color: peer.color || '#1254a1',
          x: peer.x ?? 640,
          y: peer.y ?? 280,
          at: peer.at || Date.now(),
        };
      }
      return next;
    });
  }, []);

  const loadAll = useCallback(async () => {
    const [sess, b, h, hReg] = await Promise.all([
      fetchSession(),
      fetchBoard(),
      fetchHealth().catch(() => null),
      fetchHarnesses().catch(() => null),
    ]);
    setUser(sess.user);
    setBoard({
      maxComputers: 20,
      room: null,
      lanes: [],
      threads: [],
      links: [],
      pins: [],
      approvals: [],
      audit: [],
      skills: [],
      ...b,
    });
    if (h) setHealth(h);
    if (hReg?.harnesses) setHarnesses(hReg.harnesses);
    mergeLivePeers(b?.room?.livePeers);
  }, [mergeLivePeers]);

  useEffect(() => {
    loadAll().catch((e) => setNotice(e.message));
    const unsub = onSync((msg) => {
      if (msg?.type === 'session' || msg?.type === 'board') {
        loadAll().catch(() => {});
      } else if (msg?.type === 'cursor' && msg.clientId && msg.clientId !== clientIdRef.current) {
        setRemoteCursors((prev) => ({
          ...prev,
          [msg.clientId]: {
            id: msg.clientId,
            handle: msg.handle || 'teammate',
            color: msg.color || '#1254a1',
            x: msg.x,
            y: msg.y,
            at: Date.now(),
          },
        }));
      }
    });
    const prune = setInterval(() => {
      const now = Date.now();
      setRemoteCursors((prev) => {
        const next = {};
        let changed = false;
        for (const [k, v] of Object.entries(prev)) {
          if (now - v.at < 18000) next[k] = v;
          else changed = true;
        }
        return changed ? next : prev;
      });
    }, 3000);
    return () => {
      unsub();
      clearInterval(prune);
    };
  }, [loadAll]);

  // Lightweight cross-device presence & board sync (for multi-user live sessions on Vercel)
  useEffect(() => {
    const syncTick = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const p = await sendPresence({
          clientId: clientIdRef.current,
          handle: user?.handle || 'guest',
          color: user?.color || '#1254a1',
          x: lastPointerRef.current.x,
          y: lastPointerRef.current.y,
          activeThreadId,
        });
        if (p?.livePeers) mergeLivePeers(p.livePeers);
      } catch {
        // ignore transient network glitches
      }
    };
    const timer = setInterval(syncTick, 4500);
    return () => clearInterval(timer);
  }, [user, activeThreadId, mergeLivePeers]);

  // Reset scroll to top when switching between scrollable tabs
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);

  // Auto-fade quiet status toasts
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 3800);
    return () => clearTimeout(t);
  }, [notice]);

  const activeThread = useMemo(
    () => board.threads.find((t) => t.id === activeThreadId) || null,
    [board.threads, activeThreadId]
  );

  const waitingApprovals = useMemo(
    () => (board.approvals || []).filter((a) => a.status === 'waiting'),
    [board.approvals]
  );

  const toggleBunnyEffect = (key) => {
    setBunnyEffects((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (next[key]) triggerEarCue();
      return next;
    });
  };

  const toggleAllBunnyMode = () => {
    const turningOn = !bunnyEffects.glow2700k;
    setBunnyEffects((prev) => ({
      ...prev,
      glow2700k: turningOn,
      earCues: true,
    }));
    triggerEarCue();
    setNotice(
      turningOn
        ? 'Lamp Bunny Mini extra effects active · 2700K desk glow ON'
        : 'Returned to standalone Open Hop mode'
    );
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setNotice('');
    try {
      const res = await signInHandle({ handle: handleInput, role: roleInput, color: colorInput });
      setUser(res.user);
      setHandleInput('');
      setShowAuthPop(false);
      triggerEarCue();
      setNotice(`Hopped in as @${res.user.handle}`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleSignOut = async () => {
    await signOutHandle();
    setUser(null);
    setShowAuthPop(false);
    setNotice('Signed out');
  };

  const handleOmniSubmit = async (e) => {
    e.preventDefault();
    const raw = omniInput.trim();
    if (board.threads.length >= (board.maxComputers || 20)) {
      setNotice(`This pad is at capacity (${board.maxComputers || 20} live agentic computers).`);
      return;
    }
    if (!raw) {
      setDropPrompt({ x: 340, y: 455 });
      return;
    }
    if (!user) {
      setShowAuthPop(true);
      setNotice('Pick a quick handle first to spawn an agentic computer on the pad.');
      return;
    }

    const looksLikeUrl = /^(https?:\/\/|[a-z0-9-]+\.[a-z]{2,})/i.test(raw);
    const contextUrl = looksLikeUrl
      ? raw.startsWith('http')
        ? raw
        : `https://${raw}`
      : 'vm://open-hop-agent';
    const title = looksLikeUrl
      ? raw.replace(/^https?:\/\//, '').replace(/\/.*$/, '')
      : raw.slice(0, 80);
    const body = looksLikeUrl
      ? `Spawned live agentic computer on ${contextUrl} — open to co-pilot, run tasks, or drop pins together.`
      : 'Live agentic computer booted on the Open Computer Agent Harness — open to run commands or co-pilot with your group.';

    const hub = board.threads[0];
    const extraCount = Math.max(0, board.threads.length - 4);
    try {
      const res = await createThread({
        laneId: 'lane-open',
        title,
        body,
        contextUrl,
        specimenId: 'custom-note',
        x: 75 + (extraCount % 2) * 465,
        y: 470 + Math.floor(extraCount / 2) * 280,
        connectToId: hub?.id,
        linkLabel: looksLikeUrl ? 'browser vm' : 'agent task',
      });
      setBoard(res.board);
      setOmniInput('');
      triggerEarCue();
      setNotice(`Spawned ${res.thread?.computerId || 'VM'} "${title}" onto Open Hop`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleCreateDroppedTab = async (e) => {
    e.preventDefault();
    if (!user) {
      setShowAuthPop(true);
      setNotice('Pick a quick handle first to spawn an agentic computer.');
      return;
    }
    const hub = board.threads[0];
    try {
      const res = await createThread({
        laneId: 'lane-open',
        title: dropTitle,
        body: dropBody || `Agentic computer session for ${dropTitle}`,
        contextUrl: dropUrl || 'vm://open-hop-agent',
        specimenId: dropSpecimen,
        x: dropPrompt?.x ?? 320,
        y: dropPrompt?.y ?? 455,
        connectToId: hub?.id,
        linkLabel: 'vm branch',
      });
      setBoard(res.board);
      setDropPrompt(null);
      setDropTitle('');
      setDropUrl('');
      setDropBody('');
      triggerEarCue();
      setNotice(`Spawned ${res.thread?.computerId || 'VM'} "${res.thread.title}" onto Open Hop`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleMoveThreadPos = async (threadId, x, y) => {
    setBoard((prev) => ({
      ...prev,
      threads: prev.threads.map((t) => (t.id === threadId ? { ...t, x, y } : t)),
    }));
    if (!user) return;
    try {
      const res = await updateThread(threadId, { x, y });
      setBoard(res.board);
    } catch {
      // keep local position smoothly
    }
  };

  const handleCreateLink = async (from, to) => {
    if (!user) {
      setShowAuthPop(true);
      setNotice('Pick a quick handle first to save mind-map branches.');
      return;
    }
    try {
      const res = await createLink({ from, to, label: 'linked' });
      setBoard(res.board);
      triggerEarCue();
      setNotice('Connected browser cards');
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleDeleteLink = async (linkId) => {
    if (!user) return;
    try {
      const res = await deleteLink(linkId);
      setBoard(res.board);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleLoadTemplate = async (templateId) => {
    try {
      const res = await applyTemplate(templateId);
      setBoard({ maxComputers: 20, room: null, lanes: [], threads: [], links: [], pins: [], ...res.board });
      setActiveTab('pad');
      triggerEarCue();
      setNotice('Loaded agentic group pad template onto Open Hop');
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handlePointerWorldMove = useCallback(
    (x, y) => {
      lastPointerRef.current = { x, y };
      broadcastCursor({
        clientId: clientIdRef.current,
        handle: user?.handle || 'guest',
        color: user?.color || '#1254a1',
        x,
        y,
      });
    },
    [user]
  );

  const handlePingGroup = async (x, y) => {
    try {
      const res = await triggerRoomBeacon({
        x,
        y,
        note: 'Hop here — watch this computer live!',
      });
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      setNotice(`Pinged ${board.room?.name || 'group pad'} to your view`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleVotePoll = async (optionId) => {
    try {
      const res = await voteRoomPoll(optionId, user?.id || 'guest-voter');
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleRunComputer = async (threadId, command) => {
    try {
      const res = await runComputerTask(threadId, command);
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      if (res.waitingApproval) {
        setNotice(
          `${res.thread?.computerId || 'VM'} paused — approval required for ${res.waitingApproval.action}`
        );
      } else {
        setNotice(`${res.thread?.computerId || 'VM'} executed: ${command.slice(0, 48)}`);
      }
      return res;
    } catch (err) {
      setNotice(err.message);
      return null;
    }
  };

  const handleComputerLifecycle = async (threadId, mode) => {
    try {
      const res = await controlComputerLifecycle(threadId, mode);
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      setNotice(`${res.status?.computerId || 'VM'} ${mode} complete`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleUpdatePermissions = async (threadId, patch) => {
    try {
      const res = await updateComputerPermissions(threadId, patch);
      setBoard((prev) => ({ ...prev, ...res.board }));
      setNotice(`Updated ${res.status?.computerId || 'VM'} policy & harness`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleComputerControl = async (threadId, mode) => {
    try {
      const res = await controlComputerWheel(threadId, mode);
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      setNotice(
        mode === 'take'
          ? `You took the wheel of ${res.status?.computerId || 'VM'}`
          : `Released ${res.status?.computerId || 'VM'} back to bot`
      );
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleComputerAction = async (threadId, action, input = {}, actor = 'owner') => {
    try {
      const res = await runComputerAction(threadId, action, input, actor);
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      if (res.waiting) {
        setNotice(`Approval gate paused ${action} on ${res.status?.computerId || 'VM'}`);
      } else {
        setNotice(`${res.status?.computerId || 'VM'} ran ${action}`);
      }
      return res;
    } catch (err) {
      setNotice(err.message);
      return null;
    }
  };

  const handleHandoffComputer = async (fromThreadId, payload) => {
    try {
      const res = await handoffComputer(fromThreadId, payload);
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      setNotice(`Handed off ${res.from?.computerId} → ${res.to?.computerId}`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleDecideApproval = async (approvalId, decision) => {
    try {
      const res = await decideApproval(approvalId, decision);
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      setNotice(`Approval ${decision.replace('_', ' ')} applied`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleCreateSkill = async (payload) => {
    try {
      const res = await createSkill(payload);
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      setNotice(`Taught new skill "${res.skill?.name}"`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleRunSkill = async (threadId, skillId) => {
    try {
      const res = await runComputerSkill(threadId, skillId);
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      setNotice(`Ran skill "${res.skill?.name}" on ${res.thread?.computerId || 'VM'}`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handlePostVariantThread = async (variant) => {
    if (!user) {
      setShowAuthPop(true);
      setNotice('Pick a handle first to pin variants onto the pad.');
      return;
    }
    try {
      const tokenLines = Object.entries(variant.tokens)
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n');
      const hub = board.threads[0];
      const res = await createThread({
        laneId: 'lane-crit',
        title: `Study: ${variant.name}`,
        body: `${variant.rationale}\n\nWCAG AA: body ${variant.audit.bodyContrast}:1 · CTA ${variant.audit.ctaContrast}:1\n\nTokens:\n${tokenLines}`,
        contextUrl: 'hop://design-overlay',
        specimenId: 'token-sheet',
        x: 75,
        y: 470,
        connectToId: hub?.id,
        linkLabel: 'style study',
      });
      setBoard(res.board);
      setActiveTab('pad');
      triggerEarCue();
      setNotice(`Spawned "${variant.name}" onto Open Hop`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const isPadMode = activeTab === 'pad';

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`hop-shell ${isPadMode ? 'hop-shell--pad' : 'hop-shell--scroll'} ${bunnyEffects.glow2700k ? 'hop-shell--bunny-glow' : ''}`}
      >
        {/* Warm 2700K Lamp Bunny Mini Ambient Desk Glow Layer */}
        {bunnyEffects.glow2700k && <div className="bunny-2700k-halo" aria-hidden="true" />}

        {/* Quiet Floating Top Navigation Chrome */}
        <header className="pad-topbar" data-overlay-ui="true">
          <button
            type="button"
            className="pad-brand"
            data-inspect="pad-brand"
            onClick={() => setActiveTab('pad')}
            title="Open Hop by Robotic Discipline"
          >
            <motion.span
              key={earPulseTick}
              className="pad-brand__dot"
              animate={
                bunnyEffects.earCues && earPulseTick > 0
                  ? { scale: [1, 1.18, 0.94, 1], rotate: [0, -8, 6, 0] }
                  : { scale: 1, rotate: 0 }
              }
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden="true"
            >
              OH
            </motion.span>
            <span className="pad-brand__stack">
              <span className="pad-brand__name">
                Open <em>Hop</em>
              </span>
              <span className="pad-brand__by">by Robotic Discipline</span>
            </span>
          </button>

          {/* Animated Framer Motion Tab Switcher */}
          <nav className="hop-nav" aria-label="Open Hop sections">
            {SITE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`hop-nav__tab ${active ? 'hop-nav__tab--active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {active && (
                    <motion.span
                      layoutId="hop-nav-pill"
                      className="hop-nav__bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="hop-nav__label">
                    <Icon size={14} /> {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Compact Right Controls: Approvals Alert + Lamp Bunny Mini indicator + Handle Pill */}
          <div className="pad-right-group">
            {waitingApprovals.length > 0 && (
              <button
                type="button"
                className="approvals-chip"
                onClick={() => {
                  const first = waitingApprovals[0];
                  if (first?.threadId) setActiveThreadId(first.threadId);
                  else setActiveTab('lab');
                }}
                title="Pending OpenBot approvals awaiting human review"
              >
                <ShieldAlert size={13} />
                <span>{waitingApprovals.length} Approval{waitingApprovals.length === 1 ? '' : 's'}</span>
              </button>
            )}

            {bunnyEffects.consentGuard && (
              <button
                type="button"
                className={`bunny-chip ${bunnyEffects.glow2700k ? 'bunny-chip--lit' : ''}`}
                onClick={toggleAllBunnyMode}
                title="Toggle Lamp Bunny Mini 2700K extra desk effects"
              >
                <ShieldCheck size={13} />
                <span>{bunnyEffects.glow2700k ? 'Bunny 2700K' : 'Local Safe'}</span>
              </button>
            )}

            <div className="pad-auth-wrap">
              <button
                type="button"
                className="pad-handle-pill"
                aria-expanded={showAuthPop}
                onClick={() => setShowAuthPop((v) => !v)}
              >
                {user ? (
                  <>
                    <span className="pad-avatar" style={{ background: user.color }}>
                      {user.handle.slice(0, 2).toUpperCase()}
                    </span>
                    <span>@{user.handle}</span>
                  </>
                ) : (
                  <>
                    <User size={14} />
                    <span>Pick Handle</span>
                  </>
                )}
              </button>

              <AnimatePresence>
                {showAuthPop && (
                  <motion.div
                    className="pad-popover"
                    role="dialog"
                    aria-label="Session handle"
                    initial={{ opacity: 0, y: -8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.97 }}
                    transition={{ duration: 0.18 }}
                  >
                    {user ? (
                      <div style={{ display: 'grid', gap: '0.6rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                          <span className="avatar-dot" style={{ background: user.color }}>
                            {user.handle.slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>@{user.handle}</div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--color-muted)' }}>
                              {user.role} · signed cookie
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                          <span className="mono-tag mono-tag--sage">
                            <UserCheck size={12} /> ACTIVE
                          </span>
                          <button type="button" className="btn btn-sm" onClick={handleSignOut}>
                            <LogOut size={13} /> Sign Out
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleSignIn} style={{ display: 'grid', gap: '0.55rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="brand-eyebrow">OPEN HOP HANDLE</span>
                          <button
                            type="button"
                            className="pad-icon-close"
                            onClick={() => setShowAuthPop(false)}
                            aria-label="Close handle popover"
                          >
                            <X size={13} />
                          </button>
                        </div>
                        <input
                          className="field-input"
                          style={{ minHeight: '38px' }}
                          placeholder="your-handle (e.g. kendren)"
                          value={handleInput}
                          onChange={(e) => setHandleInput(e.target.value)}
                          autoFocus
                          required
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                          <div style={{ display: 'flex', gap: '0.3rem' }}>
                            {AVATAR_SWATCHES.map((hex) => (
                              <button
                                key={hex}
                                type="button"
                                aria-label={`Avatar color ${hex}`}
                                onClick={() => setColorInput(hex)}
                                style={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: '50%',
                                  background: hex,
                                  border: colorInput === hex ? '2.5px solid var(--color-ink)' : '1px solid var(--color-line-med)',
                                  cursor: 'pointer',
                                }}
                              />
                            ))}
                          </div>
                          <select
                            aria-label="Role"
                            className="field-select"
                            style={{ width: 'auto', minHeight: '32px', padding: '0.15rem 0.5rem', fontSize: '0.78rem' }}
                            value={roleInput}
                            onChange={(e) => setRoleInput(e.target.value)}
                          >
                            <option value="Designer">Designer</option>
                            <option value="Builder">Builder</option>
                            <option value="Guest">Guest</option>
                          </select>
                        </div>
                        <button type="submit" className="btn btn-ink btn-sm" style={{ width: '100%' }}>
                          Join Open Hop
                        </button>
                      </form>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Quiet Floating Agentic Computer Omnibar (only on the Pad tab) */}
        {isPadMode && (
          <div className="pad-omnibar-dock" data-overlay-ui="true">
            <form className="pad-omnibar" onSubmit={handleOmniSubmit} data-inspect="pad-omnibar">
              <Globe size={15} className="pad-omnibar__icon" aria-hidden="true" />
              <input
                type="text"
                className="pad-omnibar__input"
                placeholder={`Spawn an agentic computer (URL, task, or tool) · ${board.threads.length}/${board.maxComputers || 20} live…`}
                value={omniInput}
                onChange={(e) => setOmniInput(e.target.value)}
                aria-label="Spawn an agentic computer onto the Open Hop pad"
              />
              <button
                type="submit"
                className="pad-omnibar__btn"
                disabled={board.threads.length >= (board.maxComputers || 20)}
                title={
                  board.threads.length >= (board.maxComputers || 20)
                    ? 'Pad reached max 20 live agentic computers'
                    : 'Spawn a new agentic computer'
                }
              >
                <Plus size={14} /> Spawn
              </button>
            </form>
          </div>
        )}

        {/* Subtle Floating Status Toast */}
        <AnimatePresence>
          {notice && (
            <motion.div
              className="pad-status-pill"
              role="status"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.18 }}
            >
              <span>{notice}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TAB 1: FULL-BLEED MULTIPLAYER AGENTIC COMPUTER PAD */}
        {activeTab === 'pad' && (
          <PadCanvas
            threads={board.threads}
            lanes={board.lanes}
            links={board.links}
            pins={board.pins}
            approvals={board.approvals || []}
            room={board.room}
            maxComputers={board.maxComputers || 20}
            user={user}
            activeThreadId={activeThreadId}
            showGroupCursors={showGroupCursors}
            remoteCursors={remoteCursors}
            onPointerWorldMove={handlePointerWorldMove}
            onOpenThread={(id) => setActiveThreadId(id)}
            onMoveThreadPos={handleMoveThreadPos}
            onCreateLink={handleCreateLink}
            onDeleteLink={handleDeleteLink}
            onPingGroup={handlePingGroup}
            onVotePoll={handleVotePoll}
            onDoubleClickPaper={(x, y) => {
              if (!user) {
                setShowAuthPop(true);
                setNotice('Pick a quick handle first to spawn an agentic computer on the pad.');
                return;
              }
              if (board.threads.length >= (board.maxComputers || 20)) {
                setNotice(`This pad is at capacity (${board.maxComputers || 20} live agentic computers).`);
                return;
              }
              setDropPrompt({ x, y });
            }}
          />
        )}

        {/* TAB 2: HOP LAB (20-SLOT COMPUTE RACK, APPROVALS, SKILLS, AUDIT, LAMP BUNNY MINI BRIDGE) */}
        {activeTab === 'lab' && (
          <HopLabView
            computerCount={board.threads.length}
            maxComputers={board.maxComputers || 20}
            threads={board.threads}
            room={board.room}
            health={health}
            approvals={board.approvals || []}
            audit={board.audit || []}
            skills={board.skills || []}
            showGroupCursors={showGroupCursors}
            onToggleGroupCursors={() => setShowGroupCursors((v) => !v)}
            bunnyEffects={bunnyEffects}
            onToggleEffect={toggleBunnyEffect}
            onLoadTemplate={handleLoadTemplate}
            onDecideApproval={handleDecideApproval}
            onCreateSkill={handleCreateSkill}
            onRunSkill={handleRunSkill}
            onOpenComputer={(id) => {
              setActiveTab('pad');
              setActiveThreadId(id);
            }}
            onGoPad={() => setActiveTab('pad')}
          />
        )}

        {/* TAB 3: ABOUT (ROBOTIC DISCIPLINE · SCROLL-LINKED FRAMER MOTION & 3D SHOWCASE) */}
        {activeTab === 'about' && (
          <AboutView
            onGoPad={() => setActiveTab('pad')}
            onGoLab={() => setActiveTab('lab')}
            bunnyMode={bunnyEffects.glow2700k}
            onToggleBunnyMode={toggleAllBunnyMode}
          />
        )}

        {/* Side-by-Side Split Sheet (OpenBot Computer Workbench + Group Thread) */}
        <ThreadSplitModal
          thread={activeThread}
          allThreads={board.threads}
          lanes={board.lanes}
          pins={board.pins}
          harnesses={harnesses}
          approvals={board.approvals || []}
          audit={board.audit || []}
          skills={board.skills || []}
          user={user}
          onClose={() => setActiveThreadId(null)}
          onMoveLane={async (threadId, laneId) => {
            const res = await updateThread(threadId, { laneId });
            setBoard(res.board);
          }}
          onTogglePinThread={async (threadId, pinned) => {
            const res = await updateThread(threadId, { pinned });
            setBoard(res.board);
          }}
          onToggleStar={async (threadId) => {
            const res = await updateThread(threadId, { toggleStar: true });
            setBoard(res.board);
          }}
          onToggleState={async (threadId, state) => {
            const res = await updateThread(threadId, { state });
            setBoard(res.board);
          }}
          onMarkResolution={async (threadId, msgId) => {
            const res = await updateThread(threadId, { resolutionId: msgId });
            setBoard(res.board);
          }}
          onPostReply={async (threadId, body) => {
            const res = await postMessage(threadId, { body });
            setBoard(res.board);
            triggerEarCue();
          }}
          onRunComputer={handleRunComputer}
          onComputerLifecycle={handleComputerLifecycle}
          onUpdatePermissions={handleUpdatePermissions}
          onComputerControl={handleComputerControl}
          onComputerAction={handleComputerAction}
          onHandoffComputer={handleHandoffComputer}
          onDecideApproval={handleDecideApproval}
          onRunSkill={handleRunSkill}
          onDeleteMessage={async (threadId, msgId) => {
            const res = await deleteMessage(threadId, msgId);
            setBoard(res.board);
            if (res.threadDeleted) setActiveThreadId(null);
          }}
          onToggleReaction={async (threadId, msgId, emoji) => {
            const res = await toggleReaction(threadId, msgId, emoji);
            setBoard(res.board);
          }}
          onDropPin={async (payload) => {
            const res = await createPin(payload);
            setBoard(res.board);
            triggerEarCue();
          }}
        />

        {/* Quick Spawn Agentic Computer Dialog (on double-clicking empty paper) */}
        {dropPrompt && (
          <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setDropPrompt(null)}>
            <form className="dialog-card" onClick={(e) => e.stopPropagation()} onSubmit={handleCreateDroppedTab}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Spawn an Agentic Computer on Open Hop</h2>
              <div>
                <label className="field-label" htmlFor="drop-title">Computer name or mission</label>
                <input
                  id="drop-title"
                  className="field-input"
                  placeholder="e.g., Live Browser Synth · Co-Build VM"
                  value={dropTitle}
                  onChange={(e) => setDropTitle(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div>
                  <label className="field-label" htmlFor="drop-url">App / Browser URL (optional)</label>
                  <input
                    id="drop-url"
                    className="field-input"
                    placeholder="https://…"
                    value={dropUrl}
                    onChange={(e) => setDropUrl(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="drop-spec">Browser engine view</label>
                  <select
                    id="drop-spec"
                    className="field-select"
                    value={dropSpecimen}
                    onChange={(e) => setDropSpecimen(e.target.value)}
                  >
                    <option value="custom-note">General Agentic Computer</option>
                    <option value="lamp-hero">Lamp Bunny Mini Bridge VM</option>
                    <option value="browser-rail">Multiplayer Co-Pilot Stage</option>
                    <option value="memory-gate">Harness Consent Gate</option>
                    <option value="token-sheet">Pop-Clay QA & Token VM</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="field-label" htmlFor="drop-body">Initial agent instruction or group note</label>
                <textarea
                  id="drop-body"
                  className="field-textarea"
                  style={{ minHeight: '72px' }}
                  placeholder="Tell this agentic computer what to run or @mention a teammate…"
                  value={dropBody}
                  onChange={(e) => setDropBody(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" className="btn btn-sm" onClick={() => setDropPrompt(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Spawn Computer
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Floating AI Design Overlay (bottom-right, Cmd/Ctrl + .) */}
        <DesignOverlay user={user} onPostVariantThread={handlePostVariantThread} />
      </div>
    </MotionConfig>
  );
}
