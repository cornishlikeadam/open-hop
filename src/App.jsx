import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'framer-motion';
import {
  Globe,
  Plus,
  User,
  X,
  Compass,
  Sparkles,
  Info,
  ShieldCheck,
  ShieldAlert,
  Sun,
  Moon,
  Search,
  Youtube,
  Terminal,
  ShoppingBag,
  Crown,
  Video,
  Mic,
  Shuffle,
  Users,
  BookOpen,
  Cpu,
  FolderOpen,
} from 'lucide-react';
import {
  fetchSession,
  signInHandle,
  signOutHandle,
  fetchBoard,
  fetchHealth,
  fetchHarnesses,
  fetchAiEngines,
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
  askScreenAwareAi,
  updateMyActivity,
} from './lib/api';
import { joinRoomRealtime } from './lib/supabase';
import { createVoiceMesh } from './lib/voiceRtc';
import PadCanvas from './components/PadCanvas';
import HopLabView from './components/HopLabView';
import AboutView from './components/AboutView';
import ThreadSplitModal from './components/ThreadSplitModal';
import ProfileModal from './components/ProfileModal';
import StrangerModePanel from './components/StrangerModePanel';
import StudyRoomWorkspace from './components/StudyRoomWorkspace';
import DesignOverlay, { clearTokensFromRoot } from './components/DesignOverlay';

const SITE_TABS = [
  { id: 'pad', label: 'Pad', icon: Compass },
  { id: 'study', label: 'Study Room', icon: BookOpen },
  { id: 'profiles', label: 'Profiles', icon: Users },
  { id: 'lab', label: 'Hop Lab', icon: Sparkles },
  { id: 'about', label: 'About', icon: Info },
];

function readUrlStudyParams() {
  if (typeof window === 'undefined') return { active: false, roomId: '', inviteToken: '' };
  try {
    const sp = new URLSearchParams(window.location.search);
    const roomId = sp.get('room') || '';
    const inviteToken = sp.get('invite') || '';
    const isStudyPath = window.location.pathname.startsWith('/study') || Boolean(roomId);
    return { active: isStudyPath, roomId, inviteToken };
  } catch {
    return { active: false, roomId: '', inviteToken: '' };
  }
}

const PREPARED_DEMOS = [
  {
    id: 'youtube',
    label: 'YouTube',
    icon: Youtube,
    title: 'YouTube · Lo-Fi Beats & Study Live',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    specimenId: 'youtube-live',
    body: 'Play this video right inside the box and ask the AI below for a quick breakdown or study notes.',
  },
  {
    id: 'hangout',
    label: 'Hangout',
    icon: Users,
    title: 'Hangout · Free Voice, Stranger 3+3 & FaceTime',
    url: 'hop://hangout-live',
    specimenId: 'hangout-demo',
    body: 'Try Free Voice with live avatars, match 3+3 boards in Stranger Mode, or preview Pro FaceTime bubbles.',
  },
  {
    id: 'terminal',
    label: 'Terminal',
    icon: Terminal,
    title: 'Live Terminal · Interactive Shell',
    url: 'vm://webcontainer-shell',
    specimenId: 'terminal-tab',
    body: 'Real interactive shell right in your browser. Type ls, cat README.md, or help.',
  },
  {
    id: 'errand',
    label: 'DoorDash',
    icon: ShoppingBag,
    title: 'DoorDash · Group Lunch Picker Utility',
    url: 'https://www.doordash.com',
    specimenId: 'doordash-utility',
    body: 'Tap items to build a group order, split the total 2 ways, or ask AI for picks under $20.',
  },
  {
    id: 'inspo',
    label: 'Inspo',
    icon: Sparkles,
    title: '90s Clay & Arcade Moodboard',
    url: 'https://www.are.na/explore',
    specimenId: 'inspo-board',
    body: 'Tap any color swatch to copy its hex code and compare Clay Light vs Dark Arcade palettes.',
  },
  {
    id: 'study',
    label: 'Study',
    icon: BookOpen,
    title: 'Study Coach · 15-Min Sprint Utility',
    url: 'hop://study-coach',
    specimenId: 'study-coach',
    body: 'Check off your 3 quick study steps and hit Quiz Me for a 10-second AI practice question.',
  },
  {
    id: 'ai',
    label: 'AI Crew',
    icon: Cpu,
    title: 'Open-Source AI Crew · OpenMOSS + Muse + Grok',
    url: 'hop://ai-orchestrator',
    specimenId: 'ai-orchestrator',
    body: 'See how OpenMOSS (Planner) + Muse (Local Ollama / Free Cloud) + Grokbot (Reviewer) work together.',
  },
  {
    id: 'tutorial',
    label: 'Guide',
    icon: Compass,
    title: 'Start Here · How Open Hop Works',
    url: 'hop://start-here',
    specimenId: 'tutorial-guide',
    body: 'Super easy 3-step guide: click any box, ask AI inside, and try Voice, Stranger 3+3, or Profile & Libraries.',
  },
];

const QUICK_SPAWN_PRESETS = PREPARED_DEMOS.slice(0, 7);

function readSavedTheme() {
  try {
    const t = window.localStorage.getItem('openhop_theme');
    return t === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function readSavedByok() {
  try {
    const raw = window.localStorage.getItem('openhop_byok');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const initialStudyUrl = useMemo(() => readUrlStudyParams(), []);
  const [activeTab, setActiveTab] = useState(() => (initialStudyUrl.active ? 'study' : 'pad')); // 'pad' | 'study' | 'profiles' | 'lab' | 'about'
  const [studyRoomParams, setStudyRoomParams] = useState(() => ({
    roomId: initialStudyUrl.roomId,
    inviteToken: initialStudyUrl.inviteToken,
  }));
  const [studyRoomMembers, setStudyRoomMembers] = useState([]);
  const [theme, setTheme] = useState(readSavedTheme); // 'light' (Direction A Clay) | 'dark' (Direction B Arcade CRT)
  const [user, setUser] = useState(null);
  const [byok, setByok] = useState(readSavedByok);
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
  const [aiEngines, setAiEngines] = useState([]);
  const demoCycleRef = useRef(0);
  const [notice, setNotice] = useState('');
  const [activeThreadId, setActiveThreadId] = useState(null);

  // Multiplayer group cursor visibility, Supabase Realtime & WebRTC Voice
  const [showGroupCursors, setShowGroupCursors] = useState(true);
  const [remoteCursors, setRemoteCursors] = useState({});
  const clientIdRef = useRef(`tab-${Math.random().toString(36).slice(2, 9)}`);
  const lastPointerRef = useRef({ x: 640, y: 280 });
  const rtRef = useRef(null);
  const voiceRef = useRef(null);
  const [voiceOn, setVoiceOn] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceSpeaking, setVoiceSpeaking] = useState(false);
  const [voicePeers, setVoicePeers] = useState([]);
  const [voiceError, setVoiceError] = useState('');
  // Set when a teammate pings: the Pad pans to this world point ("hop here").
  const [pingFocus, setPingFocus] = useState(null);

  // Stranger Mode (max 3 boards per person = 6 visible together)
  const [strangerActive, setStrangerActive] = useState(false);
  const [strangerStatus, setStrangerStatus] = useState('idle'); // 'idle' | 'searching' | 'matched'
  const [strangerPeer, setStrangerPeer] = useState(null);
  const [strangerMyIds, setStrangerMyIds] = useState([]);
  const [showProGate, setShowProGate] = useState(false);
  // Pad front door: a first-visit card with one primary action, plus two menus that
  // replace the row of mode pills and the row of demo chips.
  const [padIntroDismissed, setPadIntroDismissed] = useState(() => {
    try {
      return window.localStorage.getItem('openhop_pad_intro_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [showTogetherMenu, setShowTogetherMenu] = useState(false);
  const [showDemoMenu, setShowDemoMenu] = useState(false);
  const dismissPadIntro = useCallback(() => {
    setPadIntroDismissed(true);
    try {
      window.localStorage.setItem('openhop_pad_intro_dismissed', '1');
    } catch {
      // storage blocked: the card simply returns next visit
    }
  }, []);
  // Close either menu on Escape or a click outside it.
  useEffect(() => {
    if (!showTogetherMenu && !showDemoMenu) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setShowTogetherMenu(false);
        setShowDemoMenu(false);
      }
    };
    const onDown = (e) => {
      if (!e.target.closest?.('.together-menu, .demo-menu')) {
        setShowTogetherMenu(false);
        setShowDemoMenu(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [showTogetherMenu, showDemoMenu]);

  // Lamp Bunny Mini Extra Effects state
  const [bunnyEffects, setBunnyEffects] = useState({
    glow2700k: false,
    earCues: true,
    consentGuard: true,
  });
  const [earPulseTick, setEarPulseTick] = useState(0);

  // Search + Spawn browser-pad omnibar
  const [omniInput, setOmniInput] = useState('');
  const [omniMode, setOmniMode] = useState('spawn'); // 'spawn' | 'search'

  // Unified Profile Modal ('onboarding' | 'view' | null) + Inline Profiles Tab Handle
  const [profileModal, setProfileModal] = useState({ mode: null, handle: null });
  const [profilesTabHandle, setProfilesTabHandle] = useState('kendren');

  // Drop-on-paper modal (triggered by double-clicking paper)
  const [dropPrompt, setDropPrompt] = useState(null);
  const [dropTitle, setDropTitle] = useState('');
  const [dropUrl, setDropUrl] = useState('');
  const [dropBody, setDropBody] = useState('');
  const [dropSpecimen, setDropSpecimen] = useState('custom-note');

  const triggerEarCue = useCallback(() => {
    setEarPulseTick((t) => t + 1);
  }, []);

  // Sync browser back/forward navigation with Study Room URL params
  useEffect(() => {
    const onPopState = () => {
      const next = readUrlStudyParams();
      setStudyRoomParams({ roomId: next.roomId, inviteToken: next.inviteToken });
      if (next.active) setActiveTab('study');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleOpenTryStudyRoom = useCallback((roomId = '', inviteToken = '') => {
    const rid = roomId || studyRoomParams.roomId || '';
    setStudyRoomParams({ roomId: rid, inviteToken: inviteToken || '' });
    setActiveTab('study');
    try {
      const nextUrl = rid
        ? `/?room=${encodeURIComponent(rid)}${inviteToken ? `&invite=${encodeURIComponent(inviteToken)}` : ''}`
        : '/study';
      window.history.pushState({}, '', nextUrl);
    } catch {
      // ignore history errors
    }
  }, [studyRoomParams.roomId]);

  const handleStudyRoomUrlChange = useCallback((roomId, inviteToken = '') => {
    setStudyRoomParams({ roomId: roomId || '', inviteToken: inviteToken || '' });
    try {
      const nextUrl = roomId
        ? `/?room=${encodeURIComponent(roomId)}${inviteToken ? `&invite=${encodeURIComponent(inviteToken)}` : ''}`
        : '/study';
      window.history.replaceState({}, '', nextUrl);
    } catch {
      // ignore history errors
    }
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
    // The session call issues this browser's Pad cookie; everything after it then
    // reads the same Pad instead of each parallel call minting its own.
    const sess = await fetchSession();
    const [b, h, hReg, engRes] = await Promise.all([
      fetchBoard(),
      fetchHealth().catch(() => null),
      fetchHarnesses().catch(() => null),
      fetchAiEngines().catch(() => null),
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
    if (engRes?.engines) setAiEngines(engRes.engines);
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

  // Sync Direction A (light) / Direction B (dark) theme to root
  useEffect(() => {
    clearTokensFromRoot();
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage.setItem('openhop_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Keep up to 3 default boards pre-selected for Stranger Mode
  useEffect(() => {
    setStrangerMyIds((prev) => {
      const valid = prev.filter((id) => board.threads.some((t) => t.id === id));
      if (valid.length > 0) return valid.slice(0, 3);
      return board.threads.slice(0, 3).map((t) => t.id);
    });
  }, [board.threads]);

  // Live Supabase Realtime + local BroadcastChannel mirror (Cursors, Ping, Pulse, WebRTC Voice, Stranger Mode)
  const strangerStateRef = useRef({ active: false, status: 'idle', myIds: [], threads: [] });
  useEffect(() => {
    strangerStateRef.current = {
      active: strangerActive,
      status: strangerStatus,
      myIds: strangerMyIds,
      threads: board.threads,
    };
  }, [strangerActive, strangerStatus, strangerMyIds, board.threads]);

  const buildMySharedBoards = useCallback(() => {
    const st = strangerStateRef.current;
    const picked = st.threads.filter((t) => st.myIds.includes(t.id)).slice(0, 3);
    return picked.map((t) => ({
      id: t.id,
      computerId: t.computerId,
      title: t.title,
      contextUrl: t.contextUrl,
      specimenId: t.specimenId,
      summary: t.summary,
      lastAction: t.lastAction,
      browser: t.browser ? { url: t.browser.url, title: t.browser.title, description: t.browser.description, statusCode: t.browser.statusCode, snapshotId: t.browser.snapshotId, refs: (t.browser.refs || []).slice(0, 4), textPreview: (t.browser.textPreview || '').slice(0, 180) } : null,
    }));
  }, []);

  useEffect(() => {
    const rt = joinRoomRealtime({
      roomId: board.room?.id || 'open-hop-main',
      clientId: clientIdRef.current,
      user,
      onCursor: (p) => {
        setRemoteCursors((prev) => ({
          ...prev,
          [p.clientId]: {
            id: p.clientId,
            handle: p.handle || 'teammate',
            color: p.color || '#2563eb',
            x: p.x,
            y: p.y,
            at: Date.now(),
          },
        }));
      },
      onPing: (beacon) => {
        setBoard((prev) => ({
          ...prev,
          room: prev.room
            ? { ...prev.room, activeBeacon: beacon }
            : { id: 'open-hop-main', name: 'Open Hop Pad', activeBeacon: beacon, members: [] },
        }));
        setPingFocus({ x: beacon.x, y: beacon.y, nonce: beacon.packetId || Date.now() });
        triggerEarCue();
        setNotice(`@${beacon.by || 'teammate'} pinged you — hopped to their spot on the Pad`);
      },
      onPoll: (poll) => {
        setBoard((prev) => ({
          ...prev,
          room: prev.room ? { ...prev.room, activePoll: poll } : prev.room,
        }));
      },
      onSignal: (sig) => {
        voiceRef.current?.handleSignal(sig);
      },
      onStrangerPacket: (pkt) => {
        const st = strangerStateRef.current;
        if (!st.active) return;
        if (pkt.kind === 'stranger-seek' && (st.status === 'searching' || st.status === 'idle')) {
          setStrangerPeer({
            clientId: pkt.clientId,
            handle: pkt.handle || 'stranger',
            color: pkt.color || '#2563eb',
            vibe: pkt.vibe || 'Live on Open Hop',
            boards: (pkt.boards || []).slice(0, 3),
          });
          setStrangerStatus('matched');
          rt.sendStranger({
            kind: 'stranger-offer',
            to: pkt.clientId,
            handle: user?.handle || 'guest',
            color: user?.color || '#e03c31',
            vibe: user?.vibe || 'Browsing live on Open Hop',
            boards: buildMySharedBoards(),
          });
          setNotice(`Matched with @${pkt.handle || 'stranger'} in Stranger Mode!`);
        } else if (pkt.kind === 'stranger-offer' && (!pkt.to || pkt.to === clientIdRef.current)) {
          setStrangerPeer({
            clientId: pkt.clientId,
            handle: pkt.handle || 'stranger',
            color: pkt.color || '#2563eb',
            vibe: pkt.vibe || 'Live on Open Hop',
            boards: (pkt.boards || []).slice(0, 3),
          });
          setStrangerStatus('matched');
          setNotice(`Matched with @${pkt.handle || 'stranger'} in Stranger Mode!`);
        } else if (pkt.kind === 'stranger-leave') {
          setStrangerPeer((curr) => {
            if (curr?.clientId === pkt.clientId) {
              setStrangerStatus('searching');
              setNotice(`@${curr.handle} hopped to the next desk — searching…`);
              return null;
            }
            return curr;
          });
        }
      },
    });
    rtRef.current = rt;
    return () => {
      rt.leave();
      rtRef.current = null;
    };
  }, [board.room?.id, user?.handle, user?.color, user?.vibe, triggerEarCue, buildMySharedBoards]);

  // Clean up WebRTC voice on unmount
  useEffect(() => {
    return () => {
      voiceRef.current?.stop();
    };
  }, []);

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

  // Dynamic Live Activity automatically reflects what the user is doing on Open Hop
  const liveActivity = useMemo(() => {
    if (strangerActive) {
      return {
        kind: 'stranger',
        label: strangerPeer ? `Stranger Mode with @${strangerPeer.handle}` : 'Matching in Stranger Mode (3+3)',
        detail: `${strangerMyIds.length} shared boards · ${voiceOn ? 'Live Voice on' : 'Spatial desk live'}`,
        tabId: activeThread?.id || null,
        url: null,
        updatedAt: Date.now(),
      };
    }
    if (activeThread) {
      const u = activeThread.browser?.url || activeThread.contextUrl || '';
      const isYt = /youtube\.com|youtu\.be/i.test(u);
      const isTerm = activeThread.specimenId === 'terminal-tab' || u.startsWith('terminal://');
      return {
        kind: isYt ? 'watching' : isTerm ? 'terminal' : 'browsing',
        label: isYt
          ? `Watching · ${activeThread.title}`
          : isTerm
            ? `Running Shell · ${activeThread.title}`
            : `Exploring · ${activeThread.title}`,
        detail: voiceOn
          ? `Live Voice active · ${activeThread.computerId || 'Tab'}`
          : `${activeThread.computerId || 'Open Hop Tab'} · ${u ? u.replace(/^https?:\/\//, '').slice(0, 48) : 'Spatial canvas'}`,
        tabId: activeThread.id,
        url: u || null,
        updatedAt: Date.now(),
      };
    }
    if (voiceOn) {
      return {
        kind: 'voice',
        label: 'Hanging out in Free Spatial Voice',
        detail: `${board.threads.length} tabs open on pad`,
        tabId: null,
        url: null,
        updatedAt: Date.now(),
      };
    }
    if (activeTab === 'lab') {
      return {
        kind: 'building',
        label: 'Inspecting Hop Lab & Harness Telemetry',
        detail: `${board.threads.length}/20 agentic tabs live`,
        tabId: null,
        url: null,
        updatedAt: Date.now(),
      };
    }
    return {
      kind: 'browsing',
      label: 'On Open Hop Spatial Pad',
      detail: `${board.threads.length} active tabs · ${theme === 'dark' ? 'Arcade CRT Dark' : 'Clay Light'}`,
      tabId: null,
      url: null,
      updatedAt: Date.now(),
    };
  }, [strangerActive, strangerPeer, strangerMyIds.length, activeThread, voiceOn, activeTab, board.threads.length, theme]);

  useEffect(() => {
    if (!user?.handle || !liveActivity) return;
    const t = setTimeout(() => {
      updateMyActivity({ currentActivity: liveActivity });
      rtRef.current?.trackState({ activityLabel: liveActivity.label, activityKind: liveActivity.kind });
    }, 600);
    return () => clearTimeout(t);
  }, [user?.handle, liveActivity.label, liveActivity.kind, liveActivity.tabId]);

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

  const handleSaveByok = (cfg) => {
    setByok(cfg);
    try {
      window.localStorage.setItem('openhop_byok', JSON.stringify(cfg));
    } catch {
      // ignore
    }
    setNotice(`Saved ${cfg.provider.toUpperCase()} key locally for Screen-Aware AI`);
  };

  const handleSignIn = async (payload) => {
    setNotice('');
    const res = await signInHandle(payload);
    setUser(res.user);
    triggerEarCue();
    setNotice(`Hopped in as @${res.user.handle}`);
    return res;
  };

  const handleSignOut = async () => {
    await signOutHandle();
    setUser(null);
    setNotice('Signed out');
  };

  const handleSelectHandle = (handle) => {
    if (!handle) return;
    setProfileModal({ mode: 'view', handle: String(handle).replace(/^@+/, '') });
  };

  // Free WebRTC Spatial Voice toggle (strictly opt-in; surfaces denied-mic recovery)
  const handleToggleVoice = async () => {
    setVoiceError('');
    if (voiceOn) {
      voiceRef.current?.stop();
      voiceRef.current = null;
      setVoiceOn(false);
      setVoiceMuted(false);
      setVoiceSpeaking(false);
      setVoicePeers([]);
      rtRef.current?.trackState({ voiceOn: false });
      setNotice('Left live voice');
      return;
    }
    try {
      const mesh = createVoiceMesh({
        clientId: clientIdRef.current,
        sendSignal: (sig) => rtRef.current?.sendSignal(sig),
        onSpeakingChange: (speaking) => setVoiceSpeaking(speaking),
        onPeersChange: (list) => setVoicePeers(list),
      });
      voiceRef.current = mesh;
      await mesh.start();
      setVoiceOn(true);
      setVoiceMuted(false);
      rtRef.current?.trackState({ voiceOn: true });
      triggerEarCue();
      setNotice('Free WebRTC spatial voice live · teammates in this room can hear you');
    } catch (err) {
      voiceRef.current = null;
      const msg = err.message || 'Microphone permission denied.';
      setVoiceError(msg);
      setNotice(msg);
    }
  };

  const handleToggleMute = () => {
    const next = !voiceMuted;
    setVoiceMuted(next);
    voiceRef.current?.setMuted(next);
  };

  // Stranger Mode (max 3 boards per person = 6 shared)
  const startStrangerSearch = () => {
    setStrangerActive(true);
    setStrangerStatus('searching');
    setStrangerPeer(null);
    rtRef.current?.sendStranger({
      kind: 'stranger-seek',
      handle: user?.handle || 'guest',
      color: user?.color || '#e03c31',
      vibe: user?.vibe || 'Browsing live on Open Hop',
      boards: buildMySharedBoards(),
    });
    setNotice('Stranger Mode active · searching live pads (or click Match Study Buddy (SAMPLE) to preview 3+3 now)');
  };

  const handleMatchSampleBuddy = () => {
    setStrangerActive(true);
    setStrangerStatus('matched');
    setStrangerPeer({
      clientId: 'sample-buddy-maya',
      handle: 'maya',
      color: '#2563eb',
      vibe: 'Sample Study Partner · Active Recall & Bio',
      isSample: true,
      boards: [
        {
          id: 'sample-b1',
          computerId: 'SAMPLE-01',
          title: 'Cellular Respiration · ATP Synthase Notes',
          contextUrl: 'https://en.wikipedia.org/wiki/Adenosine_triphosphate',
          specimenId: 'study-coach',
          summary: 'Sample study card: proton gradient drives ATP synthesis across inner mitochondrial membrane.',
          lastAction: 'SAMPLE · Shared study card',
        },
        {
          id: 'sample-b2',
          computerId: 'SAMPLE-02',
          title: 'YouTube · CrashCourse ATP & Respiration (CC)',
          contextUrl: 'https://www.youtube.com/watch?v=00jbG_cfGuQ',
          specimenId: 'youtube-live',
          summary: 'Sample captioned lecture video for group study.',
          lastAction: 'SAMPLE · Captioned video',
        },
        {
          id: 'sample-b3',
          computerId: 'SAMPLE-03',
          title: 'Testing Effect · Flashcard Self-Quiz',
          contextUrl: 'https://en.wikipedia.org/wiki/Testing_effect',
          specimenId: 'custom-note',
          summary: 'Sample active-recall deck: retrieval practice beats passive rereading.',
          lastAction: 'SAMPLE · Flashcard deck',
        },
      ],
    });
    triggerEarCue();
    setNotice('Matched with @maya (SAMPLE Study Buddy) — sharing 3+3 boards!');
  };

  const handleToggleStranger = () => {
    if (strangerActive) {
      rtRef.current?.sendStranger({ kind: 'stranger-leave' });
      setStrangerActive(false);
      setStrangerStatus('idle');
      setStrangerPeer(null);
      setNotice('Exited Stranger Mode — full pad restored');
    } else {
      startStrangerSearch();
    }
  };

  const handleSkipStranger = () => {
    rtRef.current?.sendStranger({ kind: 'stranger-leave' });
    startStrangerSearch();
  };

  const handleAddStrangerToGroup = () => {
    if (!strangerPeer) return;
    setNotice(`Invited @${strangerPeer.handle} to stay in your group pad — keeping both desks synced!`);
  };

  const handleToggleBoardShare = (threadId) => {
    setStrangerMyIds((prev) => {
      if (prev.includes(threadId)) {
        return prev.length > 1 ? prev.filter((id) => id !== threadId) : prev;
      }
      if (prev.length >= 3) {
        setNotice('Stranger Mode caps each person at 3 shared boards (6 total visible).');
        return prev;
      }
      return [...prev, threadId];
    });
  };

  const handleQuickPost = async ({ title, body }) => {
    const hubId = activeThreadId || board.threads[0]?.id;
    const extraCount = Math.max(0, board.threads.length - 6);
    const res = await createThread({
      laneId: 'lane-open',
      title,
      body: body || `Posted note: ${title}`,
      contextUrl: 'hop://quick-post',
      specimenId: 'custom-note',
      x: 92 + (extraCount % 3) * 352,
      y: 650 + Math.floor(extraCount / 3) * 292,
      connectToId: hubId,
      linkLabel: 'note',
    });
    setBoard(res.board);
    triggerEarCue();
    setNotice(`Posted "${res.thread?.title || title}" onto the Pad!`);
    return res;
  };

  const spawnPresetOrUrl = async ({ title, contextUrl, body, specimenId = 'ai-orchestrator', linkLabel = 'demo box' }) => {
    if (board.threads.length >= (board.maxComputers || 20)) {
      setNotice(`This pad is full (${board.maxComputers || 20} live boxes max).`);
      return;
    }
    const hub = board.threads[0];
    const extraCount = Math.max(0, board.threads.length - 6);
    try {
      const res = await createThread({
        laneId: 'lane-open',
        title,
        body,
        contextUrl,
        specimenId,
        x: 64 + (extraCount % 3) * 356,
        y: 660 + Math.floor(extraCount / 3) * 296,
        connectToId: hub?.id,
        linkLabel,
      });
      setBoard(res.board);
      triggerEarCue();
      setNotice(`Added "${title}" — open & ready!`);
      if (res.thread?.id) setActiveThreadId(res.thread.id);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleSpawnNextDemo = async () => {
    const preset = PREPARED_DEMOS[demoCycleRef.current % PREPARED_DEMOS.length];
    demoCycleRef.current += 1;
    await spawnPresetOrUrl({
      title: preset.title,
      contextUrl: preset.url,
      body: preset.body,
      specimenId: preset.specimenId,
      linkLabel: preset.id,
    });
  };

  const handleOmniSubmit = async (e) => {
    e.preventDefault();
    if (omniMode === 'search') return;
    const raw = omniInput.trim();
    if (!raw) {
      await handleSpawnNextDemo();
      return;
    }
    const looksLikeUrl = /^(https?:\/\/|[a-z0-9-]+\.[a-z]{2,})/i.test(raw);
    const contextUrl = looksLikeUrl
      ? raw.startsWith('http')
        ? raw
        : `https://${raw}`
      : 'hop://ai-orchestrator';
    const isYt = /youtube\.com|youtu\.be/i.test(contextUrl);
    const title = looksLikeUrl
      ? raw.replace(/^https?:\/\//, '').replace(/\/.*$/, '')
      : raw.slice(0, 80);
    const body = looksLikeUrl
      ? `Live demo tab on ${contextUrl} — open to watch, explore, or ask the screen-aware AI.`
      : `AI Crew box for "${raw}" — open to run our OpenMOSS + Muse + Grok specialist workers.`;
    setOmniInput('');
    await spawnPresetOrUrl({
      title,
      contextUrl,
      body,
      specimenId: isYt ? 'youtube-live' : looksLikeUrl ? 'custom-note' : 'ai-orchestrator',
      linkLabel: looksLikeUrl ? 'web box' : 'ai box',
    });
  };

  const handleQuickSpawn = async (preset) => {
    await spawnPresetOrUrl({
      title: preset.title,
      contextUrl: preset.url,
      body: preset.body,
      specimenId: preset.specimenId,
      linkLabel: preset.id,
    });
  };

  const handleCreateDroppedTab = async (e) => {
    e.preventDefault();
    const hub = board.threads[0];
    try {
      const res = await createThread({
        laneId: 'lane-open',
        title: dropTitle,
        body: dropBody || `Live demo box for ${dropTitle}`,
        contextUrl: dropUrl || 'hop://ai-orchestrator',
        specimenId: dropSpecimen,
        x: dropPrompt?.x ?? 320,
        y: dropPrompt?.y ?? 455,
        connectToId: hub?.id,
        linkLabel: 'box',
      });
      setBoard(res.board);
      setDropPrompt(null);
      setDropTitle('');
      setDropUrl('');
      setDropBody('');
      triggerEarCue();
      setNotice(`Added "${res.thread.title}" onto Open Hop`);
      if (res.thread?.id) setActiveThreadId(res.thread.id);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleMoveThreadPos = async (threadId, x, y) => {
    setBoard((prev) => ({
      ...prev,
      threads: prev.threads.map((t) => (t.id === threadId ? { ...t, x, y } : t)),
    }));
    try {
      const res = await updateThread(threadId, { x, y });
      setBoard(res.board);
    } catch {
      // keep local position smoothly
    }
  };

  const handleCreateLink = async (from, to) => {
    try {
      const res = await createLink({ from, to, label: 'linked' });
      setBoard(res.board);
      triggerEarCue();
      setNotice('Connected mind-map cards');
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleDeleteLink = async (linkId) => {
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
        color: user?.color || '#2563eb',
        x,
        y,
      });
      rtRef.current?.sendCursor(x, y);
    },
    [user]
  );

  const handlePingGroup = async (x, y) => {
    const optimisticBeacon = {
      id: `bcn-${Date.now().toString(36)}`,
      x: Math.round(Number(x) || 640),
      y: Math.round(Number(y) || 320),
      note: 'Hop here — watch this live!',
      by: user?.handle || 'guest',
      color: user?.color || '#e03c31',
      createdAt: Date.now(),
    };
    setBoard((prev) => ({
      ...prev,
      room: prev.room
        ? { ...prev.room, activeBeacon: optimisticBeacon }
        : { id: 'open-hop-main', name: 'Open Hop Pad', activeBeacon: optimisticBeacon, members: [] },
    }));
    rtRef.current?.sendPing(optimisticBeacon);
    triggerEarCue();
    setNotice(`Ping sent to ${board.room?.name || 'group pad'}!`);
    try {
      const res = await triggerRoomBeacon({
        x: optimisticBeacon.x,
        y: optimisticBeacon.y,
        note: optimisticBeacon.note,
      });
      if (res?.board) setBoard((prev) => ({ ...prev, ...res.board }));
      if (res?.beacon) rtRef.current?.sendPing(res.beacon);
    } catch {
      // Keep the optimistic local + realtime beacon visible even if serverless storage hiccups
    }
  };

  const handleVotePoll = async (optionId) => {
    try {
      const res = await voteRoomPoll(optionId, user?.id || 'guest-voter');
      setBoard((prev) => ({ ...prev, ...res.board }));
      if (res.poll) rtRef.current?.sendPoll(res.poll);
      triggerEarCue();
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleAskTabAi = async (threadId, question, terminalOutput = '') => {
    try {
      const thread = board.threads.find((t) => t.id === threadId) || null;
      const res = await askScreenAwareAi({
        threadId,
        question,
        terminalOutput,
        byok,
        tabContext: thread,
      });
      triggerEarCue();
      return res;
    } catch (err) {
      setNotice(err.message);
      return null;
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
        specimenId: 'inspo-board',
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
        data-theme={theme}
        className={`hop-shell ${isPadMode ? 'hop-shell--pad' : 'hop-shell--scroll'} ${bunnyEffects.glow2700k ? 'hop-shell--bunny-glow' : ''}`}
      >
        {/* Warm 2700K Lamp Bunny Mini Ambient Desk Glow Layer */}
        {bunnyEffects.glow2700k && <div className="bunny-2700k-halo" aria-hidden="true" />}

        {/* Tactile Floating Top Navigation Chrome */}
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
                  onClick={() => {
                    if (tab.id === 'study') {
                      handleOpenTryStudyRoom();
                    } else {
                      setActiveTab(tab.id);
                      try {
                        if (window.location.pathname.startsWith('/study') || window.location.search.includes('room=')) {
                          window.history.pushState({}, '', '/');
                        }
                      } catch {
                        // ignore
                      }
                    }
                  }}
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

          {/* Unmistakable Action Bar: Try a Study Room · Free Voice · Stranger 3+3 · FaceTime Pro · Profile · Dark/Light */}
          <div className="pad-right-group">
            {activeTab !== 'study' && (
              <button
                type="button"
                className="top-mode-pill top-study-cta"
                onClick={() => handleOpenTryStudyRoom()}
                title="Open a live shared Study Room immediately — no account required"
              >
                <BookOpen size={13} />
                <span>Try a Study Room</span>
              </button>
            )}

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
                <span>{waitingApprovals.length}</span>
              </button>
            )}

            <div className="together-menu">
              <button
                type="button"
                className={`top-mode-pill ${voiceOn || strangerActive ? 'top-mode-pill--active' : ''}`}
                aria-expanded={showTogetherMenu}
                aria-controls="together-menu-list"
                onClick={() => {
                  setShowDemoMenu(false);
                  setShowTogetherMenu((v) => !v);
                }}
                title="Talk or meet someone new on this Pad"
              >
                <Users size={13} />
                <span>Together</span>
                {(voiceOn || strangerActive) && <span className="together-menu__live">on</span>}
              </button>
              {showTogetherMenu && (
                <div className="together-menu__list" id="together-menu-list" role="group" aria-label="Together">
                  <button
                    type="button"
                    className="together-menu__item"
                    aria-pressed={voiceOn}
                    onClick={() => {
                      setShowTogetherMenu(false);
                      handleToggleVoice();
                    }}
                  >
                    <Mic size={15} />
                    <span>
                      <strong>{voiceOn ? (voiceSpeaking ? 'Voice is on, talking' : 'Voice is on') : 'Join voice'}</strong>
                      <small>Talk with everyone on this Pad. Asks for your mic first.</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="together-menu__item"
                    aria-pressed={strangerActive}
                    onClick={() => {
                      setShowTogetherMenu(false);
                      setActiveTab('pad');
                      handleToggleStranger();
                    }}
                  >
                    <Shuffle size={15} />
                    <span>
                      <strong>{strangerActive ? 'Leave Stranger 3+3' : 'Stranger 3+3'}</strong>
                      <small>Meet another Pad. You each show up to three boxes.</small>
                    </span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className={`pad-handle-pill ${activeTab === 'profiles' ? 'pad-handle-pill--active' : ''}`}
              onClick={() => {
                if (!user) {
                  setProfileModal({ mode: 'onboarding', handle: null });
                  return;
                }
                setProfilesTabHandle(user.handle);
                setActiveTab('profiles');
              }}
              title="Open Tabbed Profile Studio: Public & Friends-Only Libraries + Live Activity"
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
                  <FolderOpen size={13} />
                  <span>Claim your @handle</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="theme-chip"
              aria-pressed={theme === 'dark'}
              onClick={() => {
                const next = theme === 'light' ? 'dark' : 'light';
                setTheme(next);
                setNotice(next === 'dark' ? 'Switched to Dark Mode' : 'Switched to Light Mode');
              }}
              title={
                theme === 'light'
                  ? 'Switch to Dark Arcade Mode'
                  : 'Switch to Clay Light Mode'
              }
              aria-label="Toggle light and dark theme"
            >
              {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
          </div>
        </header>

        {/* Stranger Mode Live Hangout Bar (when active) */}
        {isPadMode && (
          <StrangerModePanel
            strangerActive={strangerActive}
            strangerStatus={strangerStatus}
            strangerPeer={strangerPeer}
            mySharedIds={strangerMyIds}
            allThreads={board.threads}
            voiceOn={voiceOn}
            voiceMuted={voiceMuted}
            voiceSpeaking={voiceSpeaking}
            voicePeersCount={voicePeers.length}
            onStartStranger={startStrangerSearch}
            onMatchSampleBuddy={handleMatchSampleBuddy}
            onSkipStranger={handleSkipStranger}
            onAddStrangerToGroup={handleAddStrangerToGroup}
            onLeaveStranger={handleToggleStranger}
            onToggleBoardShare={handleToggleBoardShare}
            onToggleVoice={handleToggleVoice}
            onToggleMute={handleToggleMute}
            onClickProVideo={() => setShowProGate(true)}
            onSelectHandle={handleSelectHandle}
          />
        )}

        {/* Prominent Search + Spawn Arcade Omnibar + Self-Guided Study Room Entry + 8 Prepared Demos (Pad tab) */}
        {isPadMode && (
          <div className="pad-omnibar-dock" data-overlay-ui="true">
            <form className="pad-omnibar" onSubmit={handleOmniSubmit} data-inspect="pad-omnibar">
              <div className="omni-mode-pills" role="group" aria-label="Omnibar mode">
                <button
                  type="button"
                  className={`omni-mode-pill ${omniMode === 'spawn' ? 'omni-mode-pill--active' : ''}`}
                  onClick={() => setOmniMode('spawn')}
                  title="Add a YouTube link, website, or AI demo box"
                >
                  <Globe size={12} /> Add Box
                </button>
                <button
                  type="button"
                  className={`omni-mode-pill ${omniMode === 'search' ? 'omni-mode-pill--active' : ''}`}
                  onClick={() => setOmniMode('search')}
                  title="Filter open boxes on your pad"
                >
                  <Search size={12} /> Find
                </button>
              </div>
              <input
                type="text"
                className="pad-omnibar__input"
                placeholder={
                  omniMode === 'search'
                    ? `Find any of your ${board.threads.length} boxes…`
                    : `Paste YouTube link, website, or leave blank for +Demo (${board.threads.length}/${board.maxComputers || 20})…`
                }
                value={omniInput}
                onChange={(e) => setOmniInput(e.target.value)}
                aria-label="Search or add a demo box onto the Open Hop pad"
              />
              {omniInput && (
                <button
                  type="button"
                  className="pad-icon-close"
                  aria-label="Clear input"
                  onClick={() => setOmniInput('')}
                >
                  <X size={13} />
                </button>
              )}
              {omniMode === 'spawn' && (
                <button
                  type="submit"
                  className="pad-omnibar__btn"
                  disabled={board.threads.length >= (board.maxComputers || 20)}
                  title={
                    board.threads.length >= (board.maxComputers || 20)
                      ? 'Pad reached max 20 live boxes'
                      : 'Add a live working demo box'
                  }
                >
                  <Plus size={14} /> Add
                </button>
              )}
            </form>

            {/* Prepared demo boxes live in one menu so the Pad's first screen has one clear action */}
            <div className="demo-menu">
              <button
                type="button"
                className="demo-menu__toggle"
                aria-expanded={showDemoMenu}
                aria-controls="demo-menu-list"
                onClick={() => {
                  setShowTogetherMenu(false);
                  setShowDemoMenu((v) => !v);
                }}
              >
                <Plus size={13} /> Add a demo box
              </button>
              {showDemoMenu && (
                <div className="demo-menu__list" id="demo-menu-list" role="group" aria-label="Demo boxes">
                  {QUICK_SPAWN_PRESETS.map((preset) => {
                    const Icon = preset.icon;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        className="demo-menu__item"
                        onClick={() => {
                          setShowDemoMenu(false);
                          handleQuickSpawn(preset);
                        }}
                        disabled={board.threads.length >= (board.maxComputers || 20)}
                      >
                        <Icon size={14} /> {preset.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    className="demo-menu__item"
                    onClick={() => {
                      setShowDemoMenu(false);
                      handleSpawnNextDemo();
                    }}
                    disabled={board.threads.length >= (board.maxComputers || 20)}
                  >
                    <Plus size={14} /> Next demo
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Pad front door: shown until the visitor picks one of the two actions */}
        {isPadMode && !padIntroDismissed && (
          <section className="pad-welcome" data-overlay-ui="true" aria-labelledby="pad-welcome-title">
            <h2 id="pad-welcome-title">Study together on a shared map</h2>
            <p>Bring in a source, pin it to the map, and work through it with a friend.</p>
            <div className="pad-welcome__actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  dismissPadIntro();
                  handleOpenTryStudyRoom();
                }}
              >
                <BookOpen size={15} /> Try a Study Room
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  dismissPadIntro();
                  document.querySelector('.pad-stage')?.focus();
                }}
              >
                <Compass size={15} /> Explore the Pad
              </button>
            </div>
            <p className="pad-welcome__note">No account needed.</p>
          </section>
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
            searchQuery={omniMode === 'search' ? omniInput : ''}
            strangerActive={strangerActive}
            strangerMyIds={strangerMyIds}
            strangerPeer={strangerPeer}
            voiceOn={voiceOn}
            voiceSpeaking={voiceSpeaking}
            voiceError={voiceError}
            onClearVoiceError={() => setVoiceError('')}
            onToggleVoice={handleToggleVoice}
            onToggleStranger={handleToggleStranger}
            onQuickPost={handleQuickPost}
            onSelectHandle={handleSelectHandle}
            onPointerWorldMove={handlePointerWorldMove}
            onOpenThread={(id) => setActiveThreadId(id)}
            onMoveThreadPos={handleMoveThreadPos}
            onCreateLink={handleCreateLink}
            onDeleteLink={handleDeleteLink}
            onPingGroup={handlePingGroup}
            pingFocus={pingFocus}
            onVotePoll={handleVotePoll}
            onDoubleClickPaper={(x, y) => {
              if (board.threads.length >= (board.maxComputers || 20)) {
                setNotice(`This pad is full (${board.maxComputers || 20} live boxes max).`);
                return;
              }
              setDropPrompt({ x, y });
            }}
          />
        )}

        {/* TAB 1B: PUBLIC SELF-GUIDED SHARED STUDY ROOM WORKSPACE */}
        {activeTab === 'study' && (
          <StudyRoomWorkspace
            initialRoomId={studyRoomParams.roomId}
            initialInviteToken={studyRoomParams.inviteToken}
            user={user}
            byok={byok}
            onRoomUrlChange={handleStudyRoomUrlChange}
            onOpenMemberProfile={(h) => handleSelectHandle(h)}
            onRoomMembersChange={setStudyRoomMembers}
            onExitToPad={() => {
              setActiveTab('pad');
              try {
                window.history.pushState({}, '', '/');
              } catch {
                // ignore
              }
            }}
          />
        )}

        {/* TAB 2: PROFILES (DEDICATED TABBED PROFILE STUDIO — IMPOSSIBLE TO MISS ON DESKTOP & MOBILE) */}
        {activeTab === 'profiles' && (
          <ProfileModal
            inline
            mode="view"
            viewHandle={profilesTabHandle || user?.handle || 'kendren'}
            user={user}
            byok={byok}
            threads={board.threads}
            roomMembers={studyRoomMembers}
            liveActivity={liveActivity}
            onSaveByok={handleSaveByok}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onOpenTab={(id) => {
              setActiveTab('pad');
              setActiveThreadId(id);
            }}
            onSpawnFromLibrary={(item) => {
              setActiveTab('pad');
              spawnPresetOrUrl({
                title: item.title,
                url: item.url,
                body: item.note || `Opened from curated library: ${item.title}`,
                specimenId: item.kind === 'terminal' ? 'terminal-tab' : undefined,
              });
            }}
            onSwitchProfile={(nextHandle) => {
              setProfilesTabHandle(nextHandle);
            }}
            onClose={() => setActiveTab('pad')}
          />
        )}

        {/* TAB 3: HOP LAB (20-SLOT COMPUTE RACK, APPROVALS, SKILLS, PHASE 2 PORTALS, LAMP BUNNY MINI BRIDGE) */}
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

        {/* TAB 4: ABOUT (ROBOTIC DISCIPLINE · SCROLL-LINKED FRAMER MOTION & 3D SHOWCASE) */}
        {activeTab === 'about' && (
          <AboutView
            onGoPad={() => setActiveTab('pad')}
            onGoLab={() => setActiveTab('lab')}
            bunnyMode={bunnyEffects.glow2700k}
            onToggleBunnyMode={toggleAllBunnyMode}
          />
        )}

        {/* Side-by-Side Split Sheet (Interactive Demos + YouTube + Real Terminal + Open-Source AI Crew + Group Thread) */}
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
          voiceOn={voiceOn}
          strangerActive={strangerActive}
          aiEngines={aiEngines}
          onClose={() => setActiveThreadId(null)}
          onToggleVoice={handleToggleVoice}
          onToggleStranger={handleToggleStranger}
          onOpenProGate={() => setShowProGate(true)}
          onOpenProfile={() => {
            setActiveThreadId(null);
            setProfilesTabHandle(user?.handle || 'kendren');
            setActiveTab('profiles');
          }}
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
            try {
              const res = await postMessage(threadId, { body });
              setBoard(res.board);
              triggerEarCue();
              setNotice('Note posted to thread!');
            } catch (err) {
              setNotice(err.message || 'Could not post note.');
            }
          }}
          onRunComputer={handleRunComputer}
          onAskTabAi={handleAskTabAi}
          onOpenAiSettings={() => setProfileModal({ mode: 'onboarding', handle: user?.handle || 'kendren' })}
          onSelectHandle={handleSelectHandle}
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
            try {
              const res = await createPin(payload);
              setBoard(res.board);
              triggerEarCue();
              setNotice('Pin saved & posted!');
            } catch (err) {
              setNotice(err.message || 'Could not save pin.');
            }
          }}
        />

        {/* Tabbed Profile Studio: Curated Libraries, Privacy, Friends & Dynamic Live Activity */}
        <ProfileModal
          mode={profileModal.mode}
          viewHandle={profileModal.handle}
          user={user}
          byok={byok}
          threads={board.threads}
          roomMembers={studyRoomMembers}
          liveActivity={liveActivity}
          onSaveByok={handleSaveByok}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onOpenTab={(id) => {
            setActiveTab('pad');
            setActiveThreadId(id);
          }}
          onSpawnFromLibrary={(item) => {
            setActiveTab('pad');
            spawnPresetOrUrl({
              title: item.title || 'Library Item',
              contextUrl: item.url || 'vm://open-hop-agent',
              body: item.note || `Opened from curated library: ${item.title}`,
              specimenId: item.kind === 'terminal' ? 'terminal-tab' : 'custom-note',
              linkLabel: 'library',
            });
          }}
          onSwitchProfile={(nextHandle) => {
            setProfileModal({ mode: 'view', handle: nextHandle });
          }}
          onClose={() => setProfileModal({ mode: null, handle: null })}
        />

        {/* Honest Pro Plan Gate Modal for Interactive FaceTime Video Bubbles */}
        {showProGate && (
          <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setShowProGate(false)}>
            <div className="dialog-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono-tag mono-tag--cobalt">
                  <Crown size={12} /> Open Hop Pro, coming soon
                </span>
                <button
                  type="button"
                  className="pad-icon-close"
                  onClick={() => setShowProGate(false)}
                  aria-label="Close Pro plan dialog"
                >
                  <X size={14} />
                </button>
              </div>
              <h2 style={{ margin: '0.25rem 0 0', fontSize: '1.18rem' }}>
                <Video size={17} style={{ verticalAlign: '-3px', marginRight: 6 }} />
                Interactive FaceTime Video Bubbles
              </h2>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--color-ink-2)', lineHeight: 1.55 }}>
                Floating circular FaceTime video bubbles on shared pads require an <strong>Open Hop Pro</strong> plan
                (WebRTC SFU video relay).
              </p>
              <div className="profile-vibe-pill">
                <Mic size={14} />
                <span>
                  <strong>Free right now:</strong> Live avatars, real-time cursors, Stranger Mode (3+3 boards), and live
                  WebRTC spatial voice are unlocked for everyone!
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                {!voiceOn && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setShowProGate(false);
                      handleToggleVoice();
                    }}
                  >
                    <Mic size={13} /> Join Free Voice Now
                  </button>
                )}
                <button type="button" className="btn btn-sm" onClick={() => setShowProGate(false)}>
                  Got it
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Spawn Agentic Computer Dialog (on double-clicking empty paper) */}
        {dropPrompt && (
          <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setDropPrompt(null)}>
            <form className="dialog-card" onClick={(e) => e.stopPropagation()} onSubmit={handleCreateDroppedTab}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Spawn an Agentic Tab on Open Hop</h2>
              <div>
                <label className="field-label" htmlFor="drop-title">Tab name or mission</label>
                <input
                  id="drop-title"
                  className="field-input"
                  placeholder="e.g., YouTube Research · Assignment · Terminal"
                  value={dropTitle}
                  onChange={(e) => setDropTitle(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div>
                  <label className="field-label" htmlFor="drop-url">YouTube / Web URL (optional)</label>
                  <input
                    id="drop-url"
                    className="field-input"
                    placeholder="https://youtube.com/watch?v=…"
                    value={dropUrl}
                    onChange={(e) => setDropUrl(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="drop-spec">Tab type</label>
                  <select
                    id="drop-spec"
                    className="field-select"
                    value={dropSpecimen}
                    onChange={(e) => setDropSpecimen(e.target.value)}
                  >
                    <option value="custom-note">Live Web / YouTube Tab</option>
                    <option value="terminal-tab">Interactive Dev Terminal</option>
                    <option value="lamp-hero">Lamp Bunny Mini Bridge VM</option>
                    <option value="browser-rail">Multiplayer Co-Pilot Stage</option>
                    <option value="memory-gate">Harness Consent Gate</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="field-label" htmlFor="drop-body">Initial note or AI instruction</label>
                <textarea
                  id="drop-body"
                  className="field-textarea"
                  style={{ minHeight: '72px' }}
                  placeholder="Tell this tab what you're exploring or @mention a teammate…"
                  value={dropBody}
                  onChange={(e) => setDropBody(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" className="btn btn-sm" onClick={() => setDropPrompt(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Spawn Tab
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
