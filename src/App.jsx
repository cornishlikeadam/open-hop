import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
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
  Menu,
  RefreshCw,
  Video,
  Mic,
  Shuffle,
  Users,
  BookOpen,
  Cpu,
  FolderOpen,
  PenLine,
  ListTree,
  Layers,
} from 'lucide-react';

// Heavy tab-only views load on demand, not in the initial Pad chunk.
const TldrawCanvas = lazy(() => import('./components/TldrawCanvas'));
const StudyRoomWorkspace = lazy(() => import('./components/StudyRoomWorkspace'));
const HopLabView = lazy(() => import('./components/HopLabView'));
const AboutView = lazy(() => import('./components/AboutView'));
const ExploreView = lazy(() => import('./components/ExploreView'));

const tabLoadingFallback = (
  <div className="app-state-card app-state-card--loading" role="status" aria-busy="true">
    <div className="app-state-card__inner">
      <h2>Loading…</h2>
      <p>Opening this view.</p>
    </div>
  </div>
);
import {
  fetchSession,
  signInHandle,
  signOutHandle,
  fetchBoard,
  fetchProfile as fetchProfileForLobby,
  createSharedBoard,
  getSharedBoards,
  getActiveSharedBoard,
  setActiveSharedBoard,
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
import { normalizeWebAddress } from './lib/web-address.js';
import { createVoiceMesh } from './lib/voiceRtc';
import PadCanvas from './components/PadCanvas';
import ThreadSplitModal from './components/ThreadSplitModal';
import MultiPaneBoard from './components/MultiPaneBoard';
import ProfileModal from './components/ProfileModal';
import TaskRunsPanel from './components/TaskRunsPanel';
import StrangerModePanel from './components/StrangerModePanel';
import DesignOverlay, { clearTokensFromRoot } from './components/DesignOverlay';
import { loadBoardLooks, saveBoardLooks, withLook } from './lib/board-looks';
import NativeDialog from './components/NativeDialog';
import NavDrawer from './components/NavDrawer';
import CallDock from './components/CallDock';
import { useLobby } from './lib/useLobby';

// Phone columns match the seeded map (guide, video, hangout). A new box takes
// the next free cell to the right, then wraps to the next row, so a sideways
// swipe still reaches it.
const MOBILE_COLS = [90, 455, 820];
const MOBILE_ROW0 = 120;
const MOBILE_ROW_H = 305;

function nextMobileSlot(threads) {
  const taken = (x, y) =>
    threads.some((thread) => Math.abs((thread.x || 0) - x) < 160 && Math.abs((thread.y || 0) - y) < 150);
  for (let row = 0; row < 12; row += 1) {
    const y = MOBILE_ROW0 + row * MOBILE_ROW_H;
    for (const x of MOBILE_COLS) {
      if (!taken(x, y)) return { x, y };
    }
  }
  return { x: MOBILE_COLS[0], y: MOBILE_ROW0 + 12 * MOBILE_ROW_H };
}

const SITE_TABS = [
  { id: 'pad', label: 'Pad', icon: Compass },
  { id: 'canvas', label: 'Canvas', icon: Layers },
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
    url: 'https://www.youtube.com/watch?v=00jbG_cfGuQ',
    specimenId: 'youtube-live',
    body: 'Play this video right inside the box and ask the AI below for a quick breakdown or study notes.',
  },
  {
    id: 'hangout',
    label: 'Hangout',
    icon: Users,
    title: 'Hangout · Free Voice, Stranger 3+3 & Hop Call',
    url: 'hop://hangout-live',
    specimenId: 'hangout-demo',
    body: 'Try Free Voice with live avatars, match 3+3 boards in Stranger Mode, or preview Pro Hop Call bubbles.',
  },
  {
    id: 'prompts',
    label: 'Prompts',
    icon: PenLine,
    title: 'Prompt Engineer · Seed Map',
    url: 'hop://prompts?q=love',
    specimenId: 'prompt-engineer',
    body: 'Type a seed word. Drag family nodes farther for heat, toward each other to blend. Stretch covers the Pad. Copy or open as a doc.',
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
    title: 'AI Crew · Planner, Worker, Check',
    url: 'hop://ai-orchestrator',
    specimenId: 'ai-orchestrator',
    body: 'A planner picks a worker, the worker runs on Local Ollama or a free cloud key, and a check measures the reply.',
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

const QUICK_SPAWN_PRESETS = PREPARED_DEMOS.slice(0, 8);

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
  const [exploreOpen, setExploreOpen] = useState(false); // full-screen Explore data browser over the pad
  const openExplore = useCallback(() => setExploreOpen(true), []);
  const closeExplore = useCallback(() => setExploreOpen(false), []);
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
  const [notice, setNoticeText] = useState('');
  const [noticeTone, setNoticeTone] = useState('info');
  const setNotice = useCallback((msg) => {
    setNoticeTone('info');
    setNoticeText(msg);
  }, []);
  // Failures get the error style, stay longer, and are announced assertively.
  const notifyError = useCallback((msg) => {
    setNoticeTone('error');
    setNoticeText(msg || 'Something went wrong. Please try again.');
  }, []);
  const toastRef = useRef(null);
  // First load: 'loading' until the session and Pad arrive, 'error' if they fail.
  const [bootState, setBootState] = useState('loading');
  const [bootError, setBootError] = useState('');
  const [navOpen, setNavOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [phoneLayout, setPhoneLayout] = useState(() => window.matchMedia('(max-width: 780px)').matches);
  useEffect(() => {
    const phone = window.matchMedia('(max-width: 780px)');
    const syncLayout = () => setPhoneLayout(phone.matches);
    phone.addEventListener('change', syncLayout);
    syncLayout();
    return () => phone.removeEventListener('change', syncLayout);
  }, []);
  const [omniBusy, setOmniBusy] = useState(false);
  const [dropBusy, setDropBusy] = useState(false);
  const [dropError, setDropError] = useState('');
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [multiPaneRootId, setMultiPaneRootId] = useState(null);
  const [runsOpen, setRunsOpen] = useState(false);
  const videoSignalRef = useRef(null);
  const sendPaneVideoSignal = useCallback((signal) => rtRef.current?.sendSignal(signal), []);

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
  // Set after a box is added on a narrow screen, so the new card is on screen
  // instead of opening the workstation over the board.
  const [revealFocus, setRevealFocus] = useState(null);
  const [boardLooks, setBoardLooks] = useState(() => loadBoardLooks());
  const changeBoardLook = useCallback((threadId, look) => {
    setBoardLooks((prev) => {
      const next = withLook(prev, threadId, look);
      saveBoardLooks(next);
      return next;
    });
  }, []);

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
  const dismissPadIntro = useCallback(() => {
    setPadIntroDismissed(true);
    try {
      window.localStorage.setItem('openhop_pad_intro_dismissed', '1');
    } catch {
      // storage blocked: the card simply returns next visit
    }
  }, []);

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

  // Lobby: friends online, calls, Video match, duo matching, shared boards.
  const [friends, setFriends] = useState([]);
  const [sharedBoard, setSharedBoardState] = useState(() => getActiveSharedBoard());
  const [sharedBoards, setSharedBoards] = useState(() => getSharedBoards());
  const lobby = useLobby({ clientId: clientIdRef.current, user, friends });

  useEffect(() => {
    if (!user?.handle) {
      setFriends([]);
      return;
    }
    fetchProfileForLobby(user.handle)
      .then((res) => setFriends((res.profile || res)?.friends || []))
      .catch(() => setFriends([]));
  }, [user?.handle]);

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

  const bootLoad = useCallback(() => {
    setBootState('loading');
    setBootError('');
    return loadAll()
      .then(() => setBootState('ready'))
      .catch((e) => {
        setBootError(e?.message || 'The server did not answer.');
        setBootState('error');
      });
  }, [loadAll]);

  const enterSharedBoard = useCallback(async (shared) => {
    setActiveSharedBoard(shared);
    setSharedBoardState(shared);
    setSharedBoards(getSharedBoards());
    setMultiPaneRootId(null);
    setActiveThreadId(null);
    await loadAll().catch(() => {});
  }, [loadAll]);

  const handleShareBoard = async (handle) => {
    try {
      const res = await createSharedBoard(`@${user?.handle || 'you'} + @${handle}`);
      const shared = { key: res.key, title: res.title };
      lobby.inviteFriend(handle, shared);
      await enterSharedBoard(shared);
      setNotice(`Made "${res.title}". Waiting for @${handle} to join.`);
    } catch (err) {
      notifyError(err.message || 'Could not make a shared board.');
    }
  };

  // A shared board has two editors, so it refreshes every few seconds.
  useEffect(() => {
    if (!sharedBoard) return undefined;
    const t = setInterval(() => {
      fetchBoard().then((b) => setBoard((prev) => ({ ...prev, ...b }))).catch((err) => {
        if (err.code === 'SHARED_INVALID') enterSharedBoard(null);
      });
    }, 4000);
    return () => clearInterval(t);
  }, [sharedBoard, enterSharedBoard]);

  useEffect(() => {
    bootLoad();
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
        if (sig.scope === 'stranger-video') videoSignalRef.current?.(sig);
        else voiceRef.current?.handleSignal(sig);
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
          st.status = 'matched';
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
        } else if (pkt.kind === 'stranger-offer' && st.status === 'searching' && pkt.to === clientIdRef.current) {
          setStrangerPeer({
            clientId: pkt.clientId,
            handle: pkt.handle || 'stranger',
            color: pkt.color || '#2563eb',
            vibe: pkt.vibe || 'Live on Open Hop',
            boards: (pkt.boards || []).slice(0, 3),
          });
          st.status = 'matched';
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

  useEffect(() => {
    const el = toastRef.current;
    if (!el || typeof el.showPopover !== 'function') return;
    try {
      if (el.matches(':popover-open')) el.hidePopover();
      if (notice) el.showPopover();
    } catch {
      // popover unsupported: the element still renders in place
    }
  }, [notice, noticeTone]);

  // One title per screen (the Study Room adds its room name once it loads).
  useEffect(() => {
    const titles = {
      pad: 'Open Hop · Study together on a shared map',
      canvas: 'Canvas · Open Hop',
      study: 'Study Room · Open Hop',
      profiles: user?.handle ? `@${user.handle} · Open Hop` : 'Profiles · Open Hop',
      lab: 'Hop Lab · Open Hop',
      about: 'About Open Hop',
    };
    document.title = titles[activeTab] || 'Open Hop';
    // Private study rooms and their invite links are never indexed.
    let robots = document.querySelector('meta[name="robots"]');
    if (activeTab === 'study') {
      if (!robots) {
        robots = document.createElement('meta');
        robots.name = 'robots';
        document.head.appendChild(robots);
      }
      robots.content = 'noindex, nofollow';
    } else if (robots) {
      robots.remove();
    }
  }, [activeTab, user?.handle]);

  // Auto-fade quiet status toasts
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNoticeText(''), noticeTone === 'error' ? 7000 : 3800);
    return () => clearTimeout(t);
  }, [notice, noticeTone]);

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
    Object.assign(strangerStateRef.current, { active: true, status: 'searching' });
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

  const handleQuickPost = async ({ title, body, x, y, parentId }) => {
    const hubId = parentId || activeThreadId || board.threads[0]?.id;
    const extraCount = Math.max(0, board.threads.length - 6);
    const res = await createThread({
      laneId: 'lane-open',
      title,
      body: body || `Posted note: ${title}`,
      contextUrl: 'hop://quick-post',
      specimenId: 'custom-note',
      // Honor the view-center spot PadCanvas computed; grid slot only as fallback.
      x: Number.isFinite(Number(x)) ? Math.round(Number(x)) : 92 + (extraCount % 3) * 352,
      y: Number.isFinite(Number(y)) ? Math.round(Number(y)) : 650 + Math.floor(extraCount / 3) * 292,
      connectToId: hubId,
      linkLabel: 'note',
    });
    setBoard(res.board);
    triggerEarCue();
    setNotice(`Posted "${res.thread?.title || title}" onto the Pad!`);
    return res;
  };

  const spawnPresetOrUrl = async ({ title, contextUrl, body, specimenId = 'ai-orchestrator', linkLabel = 'demo box', openBrowser = false }) => {
    if (board.threads.length >= (board.maxComputers || 20)) {
      notifyError(`This Pad is full (${board.maxComputers || 20} boxes). Remove a box to add another.`);
      return false;
    }
    const hub = board.threads[0];
    const extraCount = Math.max(0, board.threads.length - 6);
    const narrowPad = typeof window !== 'undefined' && window.matchMedia('(max-width: 820px)').matches;
    // Phone keeps the same sideways map as the desk: columns you swipe across.
    // The next free cell is to the right of the last box, then the next row.
    const slot = narrowPad ? nextMobileSlot(board.threads) : null;
    const x = slot ? slot.x : 64 + (extraCount % 3) * 356;
    const y = slot ? slot.y : 660 + Math.floor(extraCount / 3) * 296;
    try {
      const res = await createThread({
        laneId: 'lane-open',
        title,
        body,
        contextUrl,
        specimenId,
        x,
        y,
        connectToId: hub?.id,
        linkLabel,
      });
      setBoard(res.board);
      triggerEarCue();
      setNotice(`Added "${title}" to your Pad.`);
      if (openBrowser && res.thread?.id) {
        dismissPadIntro();
        setMultiPaneRootId(res.thread.id);
      } else if (narrowPad) {
        dismissPadIntro();
        if (res.thread?.id) {
          setRevealFocus({
            x: (res.thread.x ?? x) + 159,
            y: (res.thread.y ?? y) + 150,
            nonce: `${res.thread.id}-${Date.now()}`,
          });
        }
      } else if (res.thread?.id) {
        setActiveThreadId(res.thread.id);
      }
      return true;
    } catch (err) {
      notifyError(err.message || 'Could not add that box. Try again.');
      return false;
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
    const raw = omniInput.trim();
    const address = normalizeWebAddress(raw);
    if (!raw) {
      setNotice('Paste a link or type a topic first, or pick a box from "Add a demo box".');
      e.currentTarget.querySelector('input')?.focus();
      return;
    }
    if (omniBusy) return;
    const looksLikeUrl = Boolean(address);
    // Plain words become a search pane: web results, or videos for "videos about…".
    const contextUrl = address || `hop://search?q=${encodeURIComponent(raw.slice(0, 200))}`;
    const hostname = address ? new URL(address).hostname : '';
    const isYt = /(^|\.)(youtube\.com|youtu\.be)$/.test(hostname);
    const title = hostname || raw.slice(0, 80);
    const body = looksLikeUrl
      ? `Live demo tab on ${contextUrl} — open to watch, explore, or ask the screen-aware AI.`
      : `Search the web for "${raw}". Tap a result to open it in a pane beside this one.`;
    setOmniBusy(true);
    const ok = await spawnPresetOrUrl({
      title,
      contextUrl,
      body,
      specimenId: isYt ? 'youtube-live' : looksLikeUrl ? 'custom-note' : 'pane-search',
      linkLabel: looksLikeUrl ? 'web box' : 'search',
      openBrowser: true,
    });
    setOmniBusy(false);
    if (ok) setOmniInput('');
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

  const handleSpawnPromptDoc = async (_thread, seed, prompt) => {
    const topic = String(seed || 'prompt').trim().slice(0, 48) || 'prompt';
    await spawnPresetOrUrl({
      title: `Prompt · ${topic}`,
      contextUrl: `hop://prompt-doc?q=${encodeURIComponent(topic)}`,
      body: prompt,
      specimenId: 'custom-note',
      linkLabel: 'prompt doc',
    });
  };

  // Per-thread dispatch sequence: a slow earlier PATCH response must never
  // overwrite a newer optimistic move/resize (snap-back). Failures retry once
  // and then say so instead of silently diverging.
  const threadSeqRef = useRef({});
  const dispatchThreadPatch = async (threadId, patch) => {
    const seq = (threadSeqRef.current[threadId] = (threadSeqRef.current[threadId] || 0) + 1);
    setBoard((prev) => ({
      ...prev,
      threads: prev.threads.map((t) => (t.id === threadId ? { ...t, ...patch } : t)),
    }));
    try {
      const res = await updateThread(threadId, patch);
      if (threadSeqRef.current[threadId] === seq) setBoard(res.board);
    } catch {
      if (threadSeqRef.current[threadId] !== seq) return;
      setTimeout(async () => {
        if (threadSeqRef.current[threadId] !== seq) return;
        try {
          const res = await updateThread(threadId, patch);
          if (threadSeqRef.current[threadId] === seq) setBoard(res.board);
        } catch {
          if (threadSeqRef.current[threadId] === seq) {
            setNotice('Could not save that board change — it is kept on this screen for now.');
          }
        }
      }, 2000);
    }
  };

  const handleUpdateThread = (threadId, patch) => dispatchThreadPatch(threadId, patch);

  const handleCreateDroppedTab = async (e) => {
    e.preventDefault();
    if (dropBusy) return;
    const hub = board.threads[0];
    setDropBusy(true);
    setDropError('');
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
      setNotice(`Added "${res.thread.title}" to your Pad.`);
      if (res.thread?.id) setActiveThreadId(res.thread.id);
    } catch (err) {
      setDropError(err.message || 'Could not add that box. Try again.');
    } finally {
      setDropBusy(false);
    }
  };

  const handleMoveThreadPos = (threadId, x, y) => dispatchThreadPatch(threadId, { x, y });

  const handleCreateLink = async (from, to) => {
    try {
      const res = await createLink({ from, to, label: 'linked' });
      setBoard(res.board);
      triggerEarCue();
      setNotice('Connected mind-map cards');
    } catch (err) {
      notifyError(err.message);
    }
  };

  const handleDeleteLink = async (linkId) => {
    try {
      const res = await deleteLink(linkId);
      setBoard(res.board);
    } catch (err) {
      notifyError(err.message);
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
      notifyError(err.message);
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
      notifyError(err.message);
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
      notifyError(err.message);
      throw err;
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
      notifyError(err.message);
      throw err;
    }
  };

  const handleComputerLifecycle = async (threadId, mode) => {
    try {
      const res = await controlComputerLifecycle(threadId, mode);
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      setNotice(`${res.status?.computerId || 'VM'} ${mode} complete`);
    } catch (err) {
      notifyError(err.message);
    }
  };

  const handleUpdatePermissions = async (threadId, patch) => {
    try {
      const res = await updateComputerPermissions(threadId, patch);
      setBoard((prev) => ({ ...prev, ...res.board }));
      setNotice(`Updated ${res.status?.computerId || 'VM'} policy & harness`);
    } catch (err) {
      notifyError(err.message);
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
      notifyError(err.message);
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
      notifyError(err.message);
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
      notifyError(err.message);
    }
  };

  const handleDecideApproval = async (approvalId, decision) => {
    try {
      const res = await decideApproval(approvalId, decision);
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      setNotice(`Approval ${decision.replace('_', ' ')} applied`);
    } catch (err) {
      notifyError(err.message);
    }
  };

  const handleCreateSkill = async (payload) => {
    try {
      const res = await createSkill(payload);
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      setNotice(`Taught new skill "${res.skill?.name}"`);
    } catch (err) {
      notifyError(err.message || 'Could not save the skill. Your entries are still there.');
      throw err;
    }
  };

  const handleRunSkill = async (threadId, skillId) => {
    try {
      const res = await runComputerSkill(threadId, skillId);
      setBoard((prev) => ({ ...prev, ...res.board }));
      triggerEarCue();
      setNotice(`Ran skill "${res.skill?.name}" on ${res.thread?.computerId || 'VM'}`);
    } catch (err) {
      notifyError(err.message);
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
      notifyError(err.message);
    }
  };

  const isPadMode = activeTab === 'pad';

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-theme={theme}
        className={`hop-shell ${isPadMode ? 'hop-shell--pad' : 'hop-shell--scroll'} ${bunnyEffects.glow2700k ? 'hop-shell--bunny-glow' : ''} ${exploreOpen ? 'hop-shell--explore' : ''}`}
      >
        <a className="skip-link" href="#main">
          Skip to content
        </a>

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

          {/* Unmistakable Action Bar: Try a Study Room · Free Voice · Stranger 3+3 · Hop Call Pro · Profile · Dark/Light */}
          <div className="pad-right-group">
            {activeTab !== 'study' && activeTab !== 'about' && !(isPadMode && !padIntroDismissed) && (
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
                aria-label={`${waitingApprovals.length} pending approval${waitingApprovals.length === 1 ? '' : 's'}`}
              >
                <ShieldAlert size={13} />
                <span>{waitingApprovals.length}</span>
              </button>
            )}

            <button
              type="button"
              className="top-mode-pill"
              onClick={() => setRunsOpen(true)}
              title="Task runs — every step of what the computers ran, ranked by finished work"
            >
              <ListTree size={13} />
              <span>Runs</span>
            </button>

            <button
              type="button"
              className="top-mode-pill"
              onClick={openExplore}
              title="Explore the data: measurements, math and furniture calculators over the pad"
            >
              <Compass size={13} />
              <span>Explore</span>
            </button>

            <div className="together-menu">
              <button
                type="button"
                className={`top-mode-pill ${voiceOn || strangerActive ? 'top-mode-pill--active' : ''}`}
                popoverTarget="together-menu-list"
                title="Talk or meet someone new on this Pad"
              >
                <Users size={13} />
                <span>Together</span>
                {(voiceOn || strangerActive) && <span className="together-menu__live">on</span>}
              </button>
              <div className="together-menu__list" id="together-menu-list" popover="auto" role="group" aria-label="Together">
                <button
                  type="button"
                  className="together-menu__item"
                  aria-pressed={voiceOn}
                  popoverTarget="together-menu-list"
                  popoverTargetAction="hide"
                  onClick={() => {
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
                  popoverTarget="together-menu-list"
                  popoverTargetAction="hide"
                  onClick={() => {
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

            <button
              type="button"
              className="top-mode-pill nav-menu-btn"
              aria-label="Menu"
              aria-expanded={navOpen}
              aria-controls="nav-drawer"
              onClick={() => setNavOpen(true)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
          </div>
        </header>

        {navOpen && (
          <NavDrawer
            tabs={SITE_TABS}
            activeTab={activeTab}
            onClose={() => setNavOpen(false)}
            onSelectTab={(id) => {
              if (id === 'study') handleOpenTryStudyRoom();
              else {
                setActiveTab(id);
                try {
                  if (window.location.pathname.startsWith('/study') || window.location.search.includes('room=')) {
                    window.history.pushState({}, '', '/');
                  }
                } catch {
                  // ignore
                }
              }
            }}
            onTryStudyRoom={() => handleOpenTryStudyRoom()}
            onOpenStudio={() => setStudioOpen(true)}
            user={user}
            onOpenProfile={() => {
              if (!user) setProfileModal({ mode: 'onboarding', handle: null });
              else {
                setProfilesTabHandle(user.handle);
                setActiveTab('profiles');
              }
            }}
            voiceOn={voiceOn}
            onToggleVoice={handleToggleVoice}
            strangerActive={strangerActive}
            onToggleStranger={() => {
              setActiveTab('pad');
              handleToggleStranger();
            }}
            theme={theme}
            onToggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          />
        )}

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
            voiceError={voiceError}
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
                    : 'Paste a link or type a topic'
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
              {(omniMode === 'spawn' || normalizeWebAddress(omniInput)) && (
                <button
                  type="submit"
                  className="pad-omnibar__btn"
                  aria-busy={omniBusy}
                  disabled={omniBusy || board.threads.length >= (board.maxComputers || 20)}
                  title={
                    board.threads.length >= (board.maxComputers || 20)
                      ? 'Pad reached max 20 live boxes'
                      : 'Add a live working demo box'
                  }
                >
                  <Plus size={14} /> {normalizeWebAddress(omniInput) ? 'Open' : 'Add'}
                </button>
              )}
            </form>

            {/* Prepared demo boxes live in one menu so the Pad's first screen has one clear action */}
            <div className="demo-menu">
              <button
                type="button"
                className="demo-menu__toggle"
                popoverTarget="demo-menu-list"
              >
                <Plus size={13} /> Add a demo box
              </button>
              <div className="demo-menu__list" id="demo-menu-list" popover="auto" role="group" aria-label="Demo boxes">
                {QUICK_SPAWN_PRESETS.map((preset) => {
                  const Icon = preset.icon;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className="demo-menu__item"
                      popoverTarget="demo-menu-list"
                      popoverTargetAction="hide"
                      onClick={() => {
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
                  popoverTarget="demo-menu-list"
                  popoverTargetAction="hide"
                  onClick={() => {
                    handleSpawnNextDemo();
                  }}
                  disabled={board.threads.length >= (board.maxComputers || 20)}
                >
                  <Plus size={14} /> Next demo
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Pad front door: shown until the visitor picks one of the two actions */}
        {isPadMode && !padIntroDismissed && bootState === 'ready' && (
          <section className="pad-welcome" data-overlay-ui="true" aria-labelledby="pad-welcome-title">
            <h1 id="pad-welcome-title">Study together on a shared map</h1>
            <p>Open Hop is a shared study desk: bring a source, pin it to a map, and work through it with a friend.</p>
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
                className="pad-welcome__link"
                onClick={() => {
                  dismissPadIntro();
                  openExplore();
                }}
              >
                Explore the Pad
              </button>
            </div>
            <button type="button" className="pad-icon-close pad-welcome__dismiss" aria-label="Dismiss welcome" onClick={dismissPadIntro}>
              <X size={15} aria-hidden="true" />
            </button>
          </section>
        )}

        {/* Subtle Floating Status Toast */}
        <div
          ref={toastRef}
          popover="manual"
          className={`pad-status-pill ${noticeTone === 'error' ? 'pad-status-pill--error' : ''}`}
          role={noticeTone === 'error' ? 'alert' : 'status'}
        >
          <span>{notice}</span>
        </div>

        {bootState !== 'ready' && activeTab !== 'study' && (
          <div className={`app-state-card ${bootState === 'loading' ? 'app-state-card--loading' : ''}`} role={bootState === 'error' ? 'alert' : 'status'} aria-busy={bootState === 'loading'}>
            <div className="app-state-card__inner">
              {bootState === 'loading' ? (
                <>
                  <h2>Connecting to your Pad…</h2>
                  <p>Loading your boxes and session.</p>
                </>
              ) : (
                <>
                  <h2>We can’t reach Open Hop right now</h2>
                  <p>{bootError} Check your connection, then try again.</p>
                  <button type="button" className="btn btn-primary" onClick={bootLoad}>
                    <RefreshCw size={15} aria-hidden="true" /> Try again
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        <main id="main" tabIndex={-1} key={activeTab} className="tab-panel">
        {activeTab === 'pad' && padIntroDismissed && <h1 className="sr-only">Your Pad</h1>}
        {activeTab === 'profiles' && <h1 className="sr-only">Profiles</h1>}

        {/* TAB 1: FULL-BLEED MULTIPLAYER AGENTIC COMPUTER PAD */}
        {activeTab === 'pad' && (
          <PadCanvas
            phoneLayout={phoneLayout}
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
            revealFocus={revealFocus}
            boardLooks={boardLooks}
            onVotePoll={handleVotePoll}
            onSpawnPromptDoc={handleSpawnPromptDoc}
            onUpdateThread={handleUpdateThread}
            onComputerAction={handleComputerAction}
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
        {activeTab === 'canvas' && (
          <Suspense fallback={<div className="tldraw-canvas__state">Loading canvas…</div>}>
            <TldrawCanvas threads={board.threads} links={board.links} roomId={board.room?.id || 'open-hop-main'} onSyncThread={handleUpdateThread} onComputerAction={handleComputerAction} />
          </Suspense>
        )}
        {activeTab === 'study' && (
          <Suspense fallback={tabLoadingFallback}>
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
          </Suspense>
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
          <Suspense fallback={tabLoadingFallback}>
          <HopLabView
            phoneLayout={phoneLayout}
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
          </Suspense>
        )}

        {/* TAB 4: ABOUT (ROBOTIC DISCIPLINE · SCROLL-LINKED FRAMER MOTION & 3D SHOWCASE) */}
        {activeTab === 'about' && (
          <Suspense fallback={tabLoadingFallback}>
          <AboutView
            phoneLayout={phoneLayout}
            onGoPad={() => setActiveTab('pad')}
            onTryStudyRoom={() => handleOpenTryStudyRoom()}
            onGoLab={() => setActiveTab('lab')}
            bunnyMode={bunnyEffects.glow2700k}
            onToggleBunnyMode={toggleAllBunnyMode}
          />
          </Suspense>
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
          onOpenMultiPane={(threadId) => {
            setActiveThreadId(null);
            setMultiPaneRootId(threadId);
          }}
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
            try {
              const res = await updateThread(threadId, { pinned });
              setBoard(res.board);
            } catch (err) {
              notifyError(err.message || 'That change did not save. Try again.');
              throw err;
            }
          }}
          onToggleStar={async (threadId) => {
            try {
              const res = await updateThread(threadId, { toggleStar: true });
              setBoard(res.board);
            } catch (err) {
              notifyError(err.message || 'That change did not save. Try again.');
              throw err;
            }
          }}
          onToggleState={async (threadId, state) => {
            try {
              const res = await updateThread(threadId, { state });
              setBoard(res.board);
            } catch (err) {
              notifyError(err.message || 'That change did not save. Try again.');
              throw err;
            }
          }}
          onMarkResolution={async (threadId, msgId) => {
            try {
              const res = await updateThread(threadId, { resolutionId: msgId });
              setBoard(res.board);
            } catch (err) {
              notifyError(err.message || 'That change did not save. Try again.');
              throw err;
            }
          }}
          onPostReply={async (threadId, body) => {
            try {
              const res = await postMessage(threadId, { body });
              setBoard(res.board);
              triggerEarCue();
              setNotice('Note posted to thread!');
            } catch (err) {
              notifyError(err.message || 'Could not post the note. Your draft is still there.');
              throw err;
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
            try {
              const res = await deleteMessage(threadId, msgId);
              setBoard(res.board);
              if (res.threadDeleted) setActiveThreadId(null);
            } catch (err) {
              notifyError(err.message || 'Could not delete that. Try again.');
              throw err;
            }
          }}
          onToggleReaction={async (threadId, msgId, emoji) => {
            try {
              const res = await toggleReaction(threadId, msgId, emoji);
              setBoard(res.board);
            } catch (err) {
              notifyError(err.message || 'That change did not save. Try again.');
              throw err;
            }
          }}
          onDropPin={async (payload) => {
            try {
              const res = await createPin(payload);
              setBoard(res.board);
              triggerEarCue();
              setNotice('Pin saved & posted!');
            } catch (err) {
              notifyError(err.message || 'Could not save pin.');
            }
          }}
        />

        {runsOpen && (
          <TaskRunsPanel
            onClose={() => setRunsOpen(false)}
            onError={(message) => notifyError(message)}
          />
        )}

        {multiPaneRootId && board.threads.some((t) => t.id === multiPaneRootId) && (
          <MultiPaneBoard
            threads={board.threads}
            rootId={multiPaneRootId}
            onClose={() => setMultiPaneRootId(null)}
            onBoardChange={(nextBoard) => setBoard(nextBoard)}
            onNotice={setNotice}
            onOpenStudy={() => {
              setMultiPaneRootId(null);
              handleOpenTryStudyRoom();
            }}
            lobby={lobby}
            signedIn={Boolean(user)}
          />
        )}

        <CallDock
          phoneLayout={phoneLayout}
          lobby={lobby}
          user={user}
          sharedBoard={sharedBoard}
          sharedBoards={sharedBoards}
          onShareBoard={handleShareBoard}
          onAcceptInvite={(inv) => {
            if (inv?.shared) enterSharedBoard(inv.shared);
          }}
          onOpenShared={(b) => enterSharedBoard(b)}
          onGoHome={() => {
            enterSharedBoard(null);
            setNotice('Back on your home board.');
          }}
          onSignIn={() => setProfileModal({ mode: 'onboarding', handle: null })}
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

        {/* Quick Spawn Agentic Computer Dialog (on double-clicking empty paper) */}
        {dropPrompt && (
          <NativeDialog labelledBy="drop-title-heading" onClose={() => setDropPrompt(null)}>
            <form className="dialog-card" onSubmit={handleCreateDroppedTab}>
              <h2 id="drop-title-heading" style={{ margin: 0, fontSize: 'var(--fs-lg)' }}>Add a box here</h2>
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
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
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
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-4)' }}>
                <button type="button" className="btn btn-sm" onClick={() => setDropPrompt(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" aria-busy={dropBusy} disabled={dropBusy}>
                  {dropBusy ? 'Adding…' : 'Add box'}
                </button>
              </div>
              {dropError && (
                <p className="form-status form-status--error" role="alert">
                  {dropError}
                </p>
              )}
            </form>
          </NativeDialog>
        )}

        </main>

        {/* Floating AI Design Overlay (bottom-right, Cmd/Ctrl + .) */}
        <DesignOverlay
          open={studioOpen}
          setOpen={setStudioOpen}
          phoneLayout={phoneLayout}
          user={user}
          threads={board.threads}
          boardLooks={boardLooks}
          onChangeBoardLook={changeBoardLook}
          onPostVariantThread={handlePostVariantThread}
        />

        {/* Explore: data browser over the pad, full screen, global tab bar hidden */}
        {exploreOpen && (
          <Suspense fallback={tabLoadingFallback}>
          <ExploreView
            onClose={closeExplore}
            board={board}
            voiceOn={voiceOn}
            voicePeers={voicePeers}
            strangerActive={strangerActive}
            strangerStatus={strangerStatus}
            strangerPeer={strangerPeer}
            strangerMyIds={strangerMyIds}
          />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}
