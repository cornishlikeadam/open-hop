import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Search,
  Sparkles,
  Video,
  Gamepad2,
  UtensilsCrossed,
  Share2,
  Check,
  Copy,
  Users,
  BookOpen,
  Pin,
  Link2,
  Send,
  Mic,
  MicOff,
  Camera,
  CameraOff,
  PhoneOff,
  AlertTriangle,
  WifiOff,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Trash2,
  ExternalLink,
  HardDrive,
  Compass,
  Clock,
  CheckCircle2,
  ListTree,
  ListChecks,
  Plus,
} from 'lucide-react';
import PadCanvas from './PadCanvas';
import SessionRecapDialog from './SessionRecapDialog';
import PanelShell from './PanelShell';
import { pickFirstWin, isStarterNode } from '../lib/first-win';
import {
  createStudyRoom,
  fetchStudyRoom,
  updateStudyRoom,
  createStudyRoomInvite,
  joinStudyRoomByInvite,
  addStudyRoomNode,
  updateStudyRoomNode,
  deleteStudyRoomNode,
  addStudyRoomLink,
  deleteStudyRoomLink,
  askStudyRoomAi,
  fetchStudyRoomAiEngines,
  decideStudyRoomAiApproval,
  postStudyRoomChat,
  updateStudyRoomCall,
  playStudyRoomGame,
  searchStudySources,
  fetchLocalKiwix,
  getSavedRoomToken,
  getRecentRoomTokenBackup,
  saveRoomToken,
} from '../lib/api';
import { joinScopedStudyRealtime } from '../lib/supabase';
import { createVoiceMesh } from '../lib/voiceRtc';

// Card size used by PadCanvas; the landing pan centres on the middle of the card.
const PAD_CARD_W = 318;
const PAD_CARD_H = 266;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const TOOL_DEFS = [
  { id: 'watch', label: 'Watch', icon: Play },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'ai', label: 'AI', icon: Sparkles },
  { id: 'call', label: 'Call & Chat', icon: Video },
  { id: 'play', label: 'Play', icon: Gamepad2 },
  { id: 'food', label: 'Food', icon: UtensilsCrossed, optional: true },
];

const FOOD_MENU_ITEMS = [
  { id: 'boba', name: 'Matcha / Brown Sugar Boba', estPrice: 6.5 },
  { id: 'poke', name: 'Salmon Avocado Study Bowl', estPrice: 14.0 },
  { id: 'fries', name: 'Shared Garlic Waffle Fries', estPrice: 7.0 },
  { id: 'wrap', name: 'Crispy Veggie Falafel Wrap', estPrice: 11.5 },
];

function loadRoomJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

function saveRoomJson(key, val) {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
}

export default function StudyRoomWorkspace({
  initialRoomId = '',
  initialInviteToken = '',
  user = null,
  byok = null,
  onRoomUrlChange,
  onOpenMemberProfile,
  onRoomMembersChange,
  onExitToPad,
}) {
  const clientIdRef = useRef(`study-tab-${Math.random().toString(36).slice(2, 9)}`);
  const rtRef = useRef(null);
  const voiceMeshRef = useRef(null);
  const localVideoStreamRef = useRef(null);
  const localCamPreviewRef = useRef(null);
  const ytIframeRef = useRef(null);
  const html5VideoRef = useRef(null);

  const [room, setRoom] = useState(null);
  const [viewerMember, setViewerMember] = useState(null);
  const [inviteToken, setInviteToken] = useState(initialInviteToken || '');
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState(null); // { status, code, message }
  const [statusAnnouncement, setStatusAnnouncement] = useState('');
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );
  const [isMobileViewport, setIsMobileViewport] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 860 : false
  );

  // Mobile active view ('map' | 'watch' | 'search' | 'ai' | 'call' | 'play' | 'food')
  const [mobileView, setMobileView] = useState('watch');

  // Panel states (persisted per room so refresh restores exact panel layout & focus)
  const [focusedPanel, setFocusedPanel] = useState('watch');
  const [openPanels, setOpenPanels] = useState({
    watch: true,
    search: true,
    ai: true,
    call: true,
    play: true,
    food: false,
  });
  const [minimizedPanels, setMinimizedPanels] = useState({});

  // Mind-map & Outline selection + connect mode
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [outlineLinkFromId, setOutlineLinkFromId] = useState(null);

  // Persisted drafts (survive panel focus switches, minimize/close, network errors & page reloads)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHasRun, setSearchHasRun] = useState(false);
  const [noteBusy, setNoteBusy] = useState(false);
  const [localLibBusy, setLocalLibBusy] = useState(false);
  const [foodCopied, setFoodCopied] = useState('');
  const roomHeadingRef = useRef(null);
  const [aiQuestion, setAiQuestion] = useState('');
  const [chatDraft, setChatDraft] = useState('');
  const [manualNoteTitle, setManualNoteTitle] = useState('');
  const [manualNoteBody, setManualNoteBody] = useState('');
  const addNoteDetailsRef = useRef(null);

  // Watch tool state
  const [useLocalPlayerFallback, setUseLocalPlayerFallback] = useState(false);
  const [mediaPlaying, setMediaPlaying] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);

  // Search & Local Kiwix state
  const [searchResults, setSearchResults] = useState([]);
  const [searchIntegration, setSearchIntegration] = useState({
    status: 'live',
    label: 'LIVE · Wikipedia + OpenAlex Search',
  });
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinningUrl, setPinningUrl] = useState('');
  // Pin landing: the node that just arrived and a pan target for the embedded map.
  const [landedNodeId, setLandedNodeId] = useState(null);
  const [mapFocus, setMapFocus] = useState(null);
  const landedTimerRef = useRef(null);
  const outlineListRef = useRef(null);
  const [retryPinPayload, setRetryPinPayload] = useState(null);
  const [openKiwixArticle, setOpenKiwixArticle] = useState(null);

  // AI tool state
  const [aiSourceNodeId, setAiSourceNodeId] = useState('');
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiIntegration, setAiIntegration] = useState(null);
  const [aiRateRemaining, setAiRateRemaining] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [saveNoteBusy, setSaveNoteBusy] = useState(false);
  const [saveNoteError, setSaveNoteError] = useState('');
  // Coach engine choice. Shown only when the server says OpenWorker can run.
  const [aiEngines, setAiEngines] = useState(null);
  const [aiEngine, setAiEngine] = useState('legacy');
  const [aiCompare, setAiCompare] = useState(null);
  const [aiApproval, setAiApproval] = useState(null);
  const [approvalBusy, setApprovalBusy] = useState(false);
  const [approvalError, setApprovalError] = useState('');
  const saveNoteTextRef = useRef('');

  // Call & Chat tool state (strictly opt-in mic/camera!)
  const [callJoined, setCallJoined] = useState(false);
  const [callMode, setCallMode] = useState('jitsi'); // 'jitsi' | 'webrtc'
  const [micPermissionState, setMicPermissionState] = useState('prompt'); // 'prompt' | 'granted' | 'denied'
  const [callError, setCallError] = useState('');
  const [jitsiEmbedBlocked, setJitsiEmbedBlocked] = useState(false);
  const [localMicMuted, setLocalMicMuted] = useState(false);
  const [localCamOn, setLocalCamOn] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState('');
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  // Play tool state
  const [gameError, setGameError] = useState('');

  // Invite bar state
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [recapOpen, setRecapOpen] = useState(false);
  const [firstWinBusy, setFirstWinBusy] = useState(false);
  const [firstWinError, setFirstWinError] = useState('');
  // Shown when the clipboard is blocked, so the link can still be selected and shared.
  const [inviteLinkVisible, setInviteLinkVisible] = useState(false);
  // Room bootstrap bookkeeping: skip re-fetching the room this tab just made, share
  // one request across double calls, and retry on its own when the server is unreachable.
  const loadedRoomIdRef = useRef('');
  const bootstrapPromiseRef = useRef(null);
  const retryAttemptRef = useRef(0);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [manualInviteInput, setManualInviteInput] = useState('');

  // Food optional tool state
  const [selectedFoodIds, setSelectedFoodIds] = useState(['boba', 'fries']);

  const announce = useCallback((msg) => {
    setStatusAnnouncement(msg);
  }, []);

  // Track viewport width for desktop split vs mobile active dock
  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth <= 860);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Track browser online/offline transitions for network-loss recovery
  useEffect(() => {
    const goOffline = () => {
      setIsOffline(true);
      announce('Network connection lost. Your drafts and notes are preserved locally until connection returns.');
    };
    const goOnline = () => {
      setIsOffline(false);
      announce('Network connection restored.');
    };
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, [announce]);

  // Restore saved layout & drafts once room.id is known
  const hydratedRoomIdRef = useRef('');
  useEffect(() => {
    if (!room?.id || hydratedRoomIdRef.current === room.id) return;
    hydratedRoomIdRef.current = room.id;
    const savedLayout = loadRoomJson(`openhop_study_layout_${room.id}`, null);
    if (savedLayout) {
      if (savedLayout.focusedPanel) setFocusedPanel(savedLayout.focusedPanel);
      if (savedLayout.mobileView) setMobileView(savedLayout.mobileView);
      if (savedLayout.openPanels) setOpenPanels((prev) => ({ ...prev, ...savedLayout.openPanels }));
      if (savedLayout.minimizedPanels) setMinimizedPanels(savedLayout.minimizedPanels);
      if (savedLayout.selectedNodeId) setSelectedNodeId(savedLayout.selectedNodeId);
    }
    const savedDrafts = loadRoomJson(`openhop_study_drafts_${room.id}`, null);
    if (savedDrafts) {
      if (typeof savedDrafts.searchQuery === 'string') setSearchQuery(savedDrafts.searchQuery);
      if (typeof savedDrafts.aiQuestion === 'string') setAiQuestion(savedDrafts.aiQuestion);
      if (typeof savedDrafts.aiAnswer === 'string') setAiAnswer(savedDrafts.aiAnswer);
      if (typeof savedDrafts.chatDraft === 'string') setChatDraft(savedDrafts.chatDraft);
      if (typeof savedDrafts.manualNoteTitle === 'string') setManualNoteTitle(savedDrafts.manualNoteTitle);
      if (typeof savedDrafts.manualNoteBody === 'string') setManualNoteBody(savedDrafts.manualNoteBody);
    }
  }, [room?.id]);

  // Persist layout & drafts continuously so page refresh never loses place or drafts
  useEffect(() => {
    if (!room?.id) return;
    saveRoomJson(`openhop_study_layout_${room.id}`, {
      focusedPanel,
      mobileView,
      openPanels,
      minimizedPanels,
      selectedNodeId,
    });
  }, [room?.id, focusedPanel, mobileView, openPanels, minimizedPanels, selectedNodeId]);

  useEffect(() => {
    if (!room?.id) return;
    saveRoomJson(`openhop_study_drafts_${room.id}`, {
      searchQuery,
      aiQuestion,
      aiAnswer,
      chatDraft,
      manualNoteTitle,
      manualNoteBody,
    });
  }, [room?.id, searchQuery, aiQuestion, aiAnswer, chatDraft, manualNoteTitle, manualNoteBody]);

  // Notify parent of real room members so ProfileModal prioritizes them
  useEffect(() => {
    onRoomMembersChange?.(room?.members || []);
  }, [room?.members, onRoomMembersChange]);

  // Ask the server once per room which coach engines it can run.
  useEffect(() => {
    if (!room?.id) return undefined;
    let cancelled = false;
    setAiEngines(null);
    fetchStudyRoomAiEngines(room.id)
      .then((res) => {
        if (!cancelled) setAiEngines(res);
      })
      .catch(() => {
        if (!cancelled) setAiEngines(null);
      });
    return () => {
      cancelled = true;
    };
  }, [room?.id]);
  const openWorkerAvailable = Boolean(aiEngines?.openworker?.available);
  const activeAiEngine = openWorkerAvailable ? aiEngine : 'legacy';

  // Keep selectedNodeId & aiSourceNodeId sensibly defaulted
  useEffect(() => {
    if (!room?.nodes?.length) return;
    if (!selectedNodeId || !room.nodes.some((n) => n.id === selectedNodeId)) {
      setSelectedNodeId(room.nodes[0].id);
    }
    const latestSource = [...room.nodes].reverse().find((n) => n.kind === 'source') || room.nodes[0];
    if (!aiSourceNodeId || !room.nodes.some((n) => n.id === aiSourceNodeId)) {
      setAiSourceNodeId(latestSource.id);
    }
  }, [room?.nodes, selectedNodeId, aiSourceNodeId]);

  // Bootstrap Study Room: join by invite, reconnect existing member session, or create fresh guest room
  const bootstrapRoom = useCallback(async ({ force = false } = {}) => {
    // The room this tab just created or joined is already loaded; the URL update
    // that follows must not trigger a second fetch of it.
    if (!force && !initialInviteToken && initialRoomId && loadedRoomIdRef.current === initialRoomId) return;
    if (bootstrapPromiseRef.current) return bootstrapPromiseRef.current;
    const run = bootstrapRoomOnce();
    bootstrapPromiseRef.current = run;
    try {
      await run;
    } finally {
      bootstrapPromiseRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRoomId, initialInviteToken, user?.displayName, user?.handle, onRoomUrlChange, announce]);

  async function bootstrapRoomOnce() {
    setLoading(true);
    setAccessError(null);
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error('The room took too long to answer.'), { status: 0 })), 15000);
    });
    try {
      await Promise.race([bootstrapRoomSteps(), timeout]);
      retryAttemptRef.current = 0;
    } catch (err) {
      reportBootstrapError(err);
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }

  async function bootstrapRoomSteps() {
    {
      if (initialRoomId && initialInviteToken) {
        const joined = await joinStudyRoomByInvite(initialRoomId, {
          inviteToken: initialInviteToken,
          guestName: user?.displayName || user?.handle || undefined,
        });
        loadedRoomIdRef.current = joined.room.id;
        setRoom(joined.room);
        setViewerMember(joined.member || joined.room?.viewerMember);
        setInviteToken(initialInviteToken);
        onRoomUrlChange?.(joined.room.id, '');
        announce(`Joined shared study room "${joined.room.title}" as @${(joined.member || joined.room?.viewerMember)?.handle}.`);
        return;
      }

      if (initialRoomId) {
        const fetched = await fetchStudyRoom(initialRoomId);
        loadedRoomIdRef.current = fetched.room.id;
        setRoom(fetched.room);
        setViewerMember(fetched.room?.viewerMember || null);
        // Mint or reuse an invite link for easy sharing
        const savedInv = window.sessionStorage.getItem(`openhop_inv_${initialRoomId}`) || '';
        if (savedInv) {
          setInviteToken(savedInv);
        } else {
          const inv = await createStudyRoomInvite(initialRoomId).catch(() => null);
          if (inv?.inviteToken) {
            setInviteToken(inv.inviteToken);
            window.sessionStorage.setItem(`openhop_inv_${initialRoomId}`, inv.inviteToken);
          }
        }
        announce(`Reconnected to study room "${fetched.room.title}".`);
        return;
      }

      // No roomId in URL -> Public "Try a Study Room" creates a fresh guest room immediately!
      const created = await createStudyRoom({
        guestName: user?.displayName || user?.handle || undefined,
      });
      loadedRoomIdRef.current = created.room.id;
      setRoom(created.room);
      setViewerMember(created.member);
      if (created.inviteToken) {
        setInviteToken(created.inviteToken);
        try {
          window.sessionStorage.setItem(`openhop_inv_${created.room.id}`, created.inviteToken);
        } catch {
          // ignore
        }
      }
      onRoomUrlChange?.(created.room.id, '');
      announce(`Opened new guest study room "${created.room.title}". No account required.`);
    }
  }

  function reportBootstrapError(err) {
    {
      // No status means the request never reached the server; 5xx is the server or
      // its storage. Both are temporary and retry on their own. 404, 403 and 410 are
      // answers about the room and each gets its own screen.
      const status = typeof err.status === 'number' ? err.status : 0;
      const transient = status === 0 || status >= 500;
      setAccessError({
        status,
        transient,
        code: err.code || (transient ? 'ROOM_UNREACHABLE' : status === 404 ? 'ROOM_NOT_FOUND' : 'ROOM_FORBIDDEN'),
        message: transient
          ? 'We could not reach your study room just now. Trying again…'
          : err.message || 'Could not open this study room.',
      });
      announce(transient ? 'Study room unreachable. Retrying.' : err.message || 'Could not open this study room.');
    }
  }

  // Unreachable rooms retry with backoff (1.5s, 3s, 6s, 8s, 8s), then wait for the Retry button.
  useEffect(() => {
    if (!accessError?.transient || retryAttemptRef.current >= 5) return undefined;
    const delay = Math.min(8000, 1500 * 2 ** retryAttemptRef.current);
    const t = setTimeout(() => {
      retryAttemptRef.current += 1;
      bootstrapRoom({ force: true });
    }, delay);
    return () => clearTimeout(t);
  }, [accessError, bootstrapRoom]);

  useEffect(() => {
    bootstrapRoom();
  }, [bootstrapRoom]);

  // Run initial search once room loads so visitor sees real pin-ready results immediately
  const initialSearchDoneRef = useRef(false);
  useEffect(() => {
    if (!room?.id || initialSearchDoneRef.current) return;
    initialSearchDoneRef.current = true;
    searchStudySources('cellular respiration ATP', { localLibrary: Boolean(room.localLibraryEnabled) })
      .then((res) => {
        setSearchResults(res.results || []);
        setSearchHasRun(true);
        if (res.integration) setSearchIntegration(res.integration);
      })
      .catch((err) => setSearchError(err?.message || 'Search is unavailable right now. Try again.'));
  }, [room?.id, room?.localLibraryEnabled]);

  // Page title names the room; focus lands on its heading once it opens.
  useEffect(() => {
    if (!room?.title) return;
    document.title = `${room.title} · Study Room · Open Hop`;
    roomHeadingRef.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.id]);

  // Connect private room-scoped Realtime + periodic sync poll for multi-user resilience
  const refreshRoomQuietly = useCallback(async (targetId) => {
    const rid = targetId || room?.id;
    if (!rid || !getSavedRoomToken(rid)) return;
    try {
      const res = await fetchStudyRoom(rid);
      if (res?.room) {
        setRoom(res.room);
        if (res.room.viewerMember) setViewerMember(res.room.viewerMember);
      }
    } catch {
      // ignore background poll glitches
    }
  }, [room?.id]);

  useEffect(() => {
    if (!room?.id || !room?.realtimeTopic) return undefined;
    const rt = joinScopedStudyRealtime({
      realtimeTopic: room.realtimeTopic,
      clientId: clientIdRef.current,
      member: viewerMember,
      onRoomSync: () => {
        refreshRoomQuietly(room.id);
      },
      onChat: ({ message }) => {
        if (message) {
          setRoom((prev) => {
            if (!prev || prev.messages.some((m) => m.id === message.id)) return prev;
            return { ...prev, messages: [...prev.messages, message] };
          });
          if (focusedPanel !== 'call' && mobileView !== 'call') {
            setUnreadChatCount((c) => c + 1);
          }
        }
      },
      onGame: ({ gameState }) => {
        if (gameState) {
          setRoom((prev) => (prev ? { ...prev, gameState } : prev));
        }
      },
      onSignal: (sig) => {
        voiceMeshRef.current?.handleSignal(sig);
      },
    });
    rtRef.current = rt;

    const pollTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      refreshRoomQuietly(room.id);
    }, 3500);

    return () => {
      clearInterval(pollTimer);
      rt.leave();
      rtRef.current = null;
    };
  }, [room?.id, room?.realtimeTopic, viewerMember, refreshRoomQuietly, focusedPanel, mobileView]);

  // Clean up camera/mic streams on unmount
  useEffect(() => {
    return () => {
      voiceMeshRef.current?.stop();
      if (localVideoStreamRef.current) {
        localVideoStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Clear unread chat badge when focusing Call & Chat
  useEffect(() => {
    if (focusedPanel === 'call' || mobileView === 'call') {
      setUnreadChatCount(0);
    }
  }, [focusedPanel, mobileView]);

  const handleFocusPanel = (panelId) => {
    setOpenPanels((prev) => ({ ...prev, [panelId]: true }));
    setMinimizedPanels((prev) => ({ ...prev, [panelId]: false }));
    setFocusedPanel(panelId);
    if (isMobileViewport) setMobileView(panelId);
    requestAnimationFrame(() => {
      const panel = document.getElementById(`study-panel-${panelId}`);
      if (!panel) return;
      if (isMobileViewport) panel.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      panel.querySelector('h3')?.setAttribute('tabindex', '-1');
      if (document.activeElement?.closest?.('.study-reopen-strip')) panel.querySelector('h3')?.focus({ preventScroll: true });
    });
  };

  const handleToggleMinimize = (panelId) => {
    setMinimizedPanels((prev) => ({ ...prev, [panelId]: !prev[panelId] }));
  };

  const handleClosePanel = (panelId) => {
    setOpenPanels((prev) => ({ ...prev, [panelId]: false }));
    if (focusedPanel === panelId) {
      const nextOpen = TOOL_DEFS.find((t) => t.id !== panelId && openPanels[t.id]);
      if (nextOpen) setFocusedPanel(nextOpen.id);
    }
  };

  // Convert Study Room nodes into PadCanvas cards so we reuse the tactile Mind-Map Pad directly!
  const padThreads = useMemo(() => {
    if (!room?.nodes) return [];
    return room.nodes.map((n, idx) => ({
      id: n.id,
      computerId:
        n.kind === 'video'
          ? 'VIDEO'
          : n.kind === 'source'
            ? 'SOURCE'
            : n.kind === 'ai-note'
              ? 'AI NOTE'
              : `NOTE-${idx + 1}`,
      title: n.title,
      summary: n.body,
      contextUrl: n.sourceUrl || 'hop://study-note',
      specimenId: n.kind === 'video' ? 'youtube-live' : 'custom-note',
      state: 'open',
      status: 'running',
      harness: n.kind,
      x: n.x,
      y: n.y,
      messages: [
        {
          id: `m-${n.id}`,
          body: n.body || n.title,
          author: { handle: n.createdByHandle || 'scholar', color: '#2563eb' },
        },
      ],
      browser: {
        url: n.sourceUrl || '',
        title: n.title,
        description: n.body || '',
        textPreview: n.body || '',
      },
    }));
  }, [room?.nodes]);

  const inviteUrl = useMemo(() => {
    if (!room?.id || !inviteToken || typeof window === 'undefined') return '';
    const u = new URL(window.location.origin);
    u.searchParams.set('room', room.id);
    u.searchParams.set('invite', inviteToken);
    return u.toString();
  }, [room?.id, inviteToken]);

  const handleCopyInvite = async () => {
    let tokenToCopy = inviteToken;
    if (!tokenToCopy && room?.id) {
      setInviteBusy(true);
      try {
        const res = await createStudyRoomInvite(room.id);
        tokenToCopy = res.inviteToken;
        setInviteToken(tokenToCopy);
      } catch (err) {
        announce(err.message);
      } finally {
        setInviteBusy(false);
      }
    }
    if (!tokenToCopy || !room?.id) return;
    const u = new URL(window.location.origin);
    u.searchParams.set('room', room.id);
    u.searchParams.set('invite', tokenToCopy);
    try {
      await navigator.clipboard.writeText(u.toString());
      setCopiedInvite(true);
      announce('Copied private invite link to clipboard.');
      setTimeout(() => setCopiedInvite(false), 2600);
    } catch {
      // Clipboard blocked: show the link so it can be selected and shared by hand.
      setInviteLinkVisible(true);
      announce('Copying is blocked in this browser. The invite link is shown so you can copy it yourself.');
    }
  };

  // Toggle Lamp Bunny Mini Local Library Mode
  const handleToggleLocalLibrary = async () => {
    if (!room?.id || localLibBusy) return;
    const nextVal = !room.localLibraryEnabled;
    setLocalLibBusy(true);
    try {
      const res = await updateStudyRoom(room.id, { localLibraryEnabled: nextVal });
      setRoom(res.room);
      setUseLocalPlayerFallback(nextVal);
      rtRef.current?.broadcastRoomSync({ reason: 'local-library' });
      // Refresh search panel from local Kiwix pack or live search
      const sRes = await searchStudySources(searchQuery, { localLibrary: nextVal });
      setSearchResults(sRes.results || []);
      if (sRes.integration) setSearchIntegration(sRes.integration);
      announce(
        nextVal
          ? 'Lamp Bunny Mini Local Library enabled: using local Kiwix ZIM articles and locally stored captioned video.'
          : 'Returned to live cloud YouTube and web search mode.'
      );
    } catch (err) {
      announce(err.message);
      setSearchError(err.message || 'Could not switch the library. Try again.');
    } finally {
      setLocalLibBusy(false);
    }
  };

  // YouTube PostMessage seek/play helper (official YouTube IFrame API command format)
  const sendYouTubeCommand = (func, args = []) => {
    const win = ytIframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    } catch {
      // ignore cross-origin races
    }
  };

  const handleSeekVideo = (seconds) => {
    if (room?.localLibraryEnabled || useLocalPlayerFallback) {
      if (html5VideoRef.current) {
        html5VideoRef.current.currentTime = seconds;
        html5VideoRef.current.play().catch(() => {});
        setMediaPlaying(true);
      }
    } else {
      sendYouTubeCommand('seekTo', [seconds, true]);
      sendYouTubeCommand('playVideo', []);
      setMediaPlaying(true);
    }
  };

  // Search handler
  const handleSearchSubmit = async (e) => {
    e?.preventDefault();
    if (!searchQuery.trim()) {
      setSearchError('Type a topic to search, for example “photosynthesis”.');
      return;
    }
    setSearchBusy(true);
    setSearchError('');
    try {
      const res = await searchStudySources(searchQuery, {
        localLibrary: Boolean(room?.localLibraryEnabled),
      });
      setSearchResults(res.results || []);
      setSearchHasRun(true);
      if (res.integration) setSearchIntegration(res.integration);
      announce(`Found ${(res.results || []).length} study sources for "${searchQuery}".`);
    } catch (err) {
      setSearchError(err.message || 'Search temporarily unavailable. Check connection and retry.');
    } finally {
      setSearchBusy(false);
    }
  };

  const handleOpenKiwixReader = async (slug) => {
    try {
      const res = await fetchLocalKiwix({ slug });
      if (res?.article) {
        setOpenKiwixArticle(res.article);
        announce(`Opened local Kiwix article: ${res.article.title}`);
      }
    } catch (err) {
      setSearchError(err.message);
    }
  };

  // Pin a search result or video timestamp quote onto the Mind Map
  const handlePinSource = async (item) => {
    if (!room?.id || pinningUrl) return false;
    setPinError('');
    setPinningUrl(item.url || item.title);
    const payload = {
      kind: 'source',
      title: item.title,
      body: item.snippet || '',
      sourceUrl: item.url || '',
      sourceMeta: {
        source: item.source || 'Search',
        integrationStatus: item.integrationStatus || 'live',
      },
      parentNodeId: room.nodes[0]?.id || null,
      linkLabel: 'pinned source',
    };
    try {
      const res = await addStudyRoomNode(room.id, payload);
      setRoom(res.room);
      setSelectedNodeId(res.node.id);
      setAiSourceNodeId(res.node.id);
      setRetryPinPayload(null);
      rtRef.current?.broadcastRoomSync({ reason: 'node-pinned' });
      showLanding(res.node, res.room);
      return true;
    } catch (err) {
      setRetryPinPayload(item);
      setPinError(err.message || 'Could not pin source right now. Retry when ready.');
      return false;
    } finally {
      setPinningUrl('');
    }
  };

  // Show where a pinned source landed: pan the map to it, mark the card and its
  // wire, light its outline row, and say it out loud. The search panel is untouched,
  // so the visitor keeps their results and can pin the next one.
  function showLanding(node, nextRoom) {
    if (!node?.id) return;
    const parentLink = (nextRoom?.links || []).find((l) => l.to === node.id || l.from === node.id);
    const parentId = parentLink ? (parentLink.from === node.id ? parentLink.to : parentLink.from) : null;
    const parent = (nextRoom?.nodes || []).find((n) => n.id === parentId);
    setLandedNodeId(node.id);
    if (Number.isFinite(node.x) && Number.isFinite(node.y)) {
      setMapFocus({ x: node.x + PAD_CARD_W / 2, y: node.y + PAD_CARD_H / 2, nonce: `${node.id}-${Date.now()}` });
    }
    if (isMobileViewport && mobileView === 'map') setMobileView('search');
    clearTimeout(landedTimerRef.current);
    landedTimerRef.current = setTimeout(() => setLandedNodeId(null), 4200);
    requestAnimationFrame(() => {
      outlineListRef.current
        ?.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`)
        ?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    });
    announce(parent ? `Pinned "${node.title}" to the map, linked to "${parent.title}".` : `Pinned "${node.title}" to the map.`);
  }

  // Ask Rate-Limited AI about the selected source node
  const handleAskAi = async (e, presetPrompt = '') => {
    e?.preventDefault();
    if (!room?.id) return;
    const promptToSend = (presetPrompt || aiQuestion).trim();
    if (!promptToSend) return;
    if (presetPrompt) setAiQuestion(presetPrompt);
    setAiBusy(true);
    setAiError('');
    try {
      const res = await askStudyRoomAi(room.id, {
        sourceNodeId: aiSourceNodeId || selectedNodeId,
        question: promptToSend,
        byok,
        engine: activeAiEngine,
      });
      if (res.status === 'waiting' && res.approval) {
        setAiApproval(res.approval);
        setApprovalError('');
        setAiAnswer('');
        setAiCompare(null);
        announce(res.approval.label || 'The coach wants to change the map.');
        return;
      }
      setAiApproval(null);
      setAiAnswer(res.answer || '');
      setAiIntegration(res.integration || null);
      setAiCompare(res.compare || null);
      if (res.room) setRoom(res.room);
      if (res.rateLimit) setAiRateRemaining(res.rateLimit.remaining);
      announce(
        res.compare
          ? 'Two answers ready side by side. Save the one you like as a linked note.'
          : 'AI study synthesis ready. Save it as a linked note on your mind map.'
      );
    } catch (err) {
      setAiError(err.message || 'AI request failed. Your question draft is preserved so you can retry.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleApproval = async (decision) => {
    if (!room?.id || !aiApproval?.id) return;
    setApprovalBusy(true);
    setApprovalError('');
    try {
      const res = await decideStudyRoomAiApproval(room.id, aiApproval.id, decision);
      if (res.status === 'waiting' && res.approval) {
        setAiApproval(res.approval);
        announce(res.approval.label || 'The coach wants to change the map.');
        return;
      }
      setAiApproval(null);
      if (res.room) setRoom(res.room);
      setAiAnswer(res.answer || '');
      setAiIntegration(res.integration || null);
      setAiCompare(null);
      announce(decision === 'allow' ? 'Allowed. The coach finished.' : 'Denied. The map was not changed.');
    } catch (err) {
      setApprovalError(err.message || 'Could not send that answer.');
    } finally {
      setApprovalBusy(false);
    }
  };

  // Save AI's answer as a Linked Note connected to the source node on the Mind Map
  // Saves `text` when given (one side of a comparison); a retry saves the last
  // text it tried; otherwise the main answer.
  const handleSaveAiLinkedNote = async (text) => {
    const noteBody = typeof text === 'string' ? text : saveNoteTextRef.current || aiAnswer;
    if (!room?.id || !noteBody.trim()) return;
    saveNoteTextRef.current = noteBody;
    setSaveNoteBusy(true);
    setSaveNoteError('');
    const parentNode =
      room.nodes.find((n) => n.id === aiSourceNodeId) ||
      room.nodes.find((n) => n.id === selectedNodeId) ||
      room.nodes[0];
    try {
      const res = await addStudyRoomNode(room.id, {
        kind: 'ai-note',
        title: `Study Note: ${(aiQuestion || parentNode?.title || 'AI Synthesis').slice(0, 64)}`,
        body: noteBody,
        sourceUrl: parentNode?.sourceUrl || null,
        parentNodeId: parentNode?.id || null,
        linkLabel: 'AI linked note',
        x: (parentNode?.x ?? 200) + 356,
        y: (parentNode?.y ?? 140) + 48,
      });
      saveNoteTextRef.current = '';
      setRoom(res.room);
      setSelectedNodeId(res.node.id);
      rtRef.current?.broadcastRoomSync({ reason: 'ai-note-saved' });
      announce(`Saved linked study note connected to "${parentNode?.title || 'source'}".`);
    } catch (err) {
      setSaveNoteError(err.message || 'Save failed — your AI answer is still safe here. Click Retry.');
    } finally {
      setSaveNoteBusy(false);
    }
  };

  // Add manual note from Outline or Pad double-click
  const handleAddManualNote = async (e) => {
    e?.preventDefault();
    if (!room?.id || !manualNoteTitle.trim() || noteBusy) return;
    setSaveNoteError('');
    setNoteBusy(true);
    try {
      const res = await addStudyRoomNode(room.id, {
        kind: 'note',
        title: manualNoteTitle.trim(),
        body: manualNoteBody.trim(),
        parentNodeId: selectedNodeId || room.nodes[0]?.id || null,
        linkLabel: 'note',
      });
      setRoom(res.room);
      setSelectedNodeId(res.node.id);
      setManualNoteTitle('');
      setManualNoteBody('');
      if (addNoteDetailsRef.current) addNoteDetailsRef.current.open = false;
      rtRef.current?.broadcastRoomSync({ reason: 'manual-note' });
      announce(`Added note "${res.node.title}" to mind map.`);
    } catch (err) {
      setSaveNoteError(err.message || 'Could not save the note. Your draft is still here.');
    } finally {
      setNoteBusy(false);
    }
  };

  // Explicit Opt-In Video/Voice Call Join (NEVER asks mic/camera until visitor clicks Join!)
  const handleJoinCall = async ({ withCamera = true, simulateDenied = false } = {}) => {
    if (!room?.id) return;
    setCallError('');
    if (simulateDenied) {
      setMicPermissionState('denied');
      setCallError(
        'Camera/Microphone permission was denied by the browser. Allow access in your browser site permissions and click Retry Join—or continue chatting below.'
      );
      announce('Microphone or camera permission denied. Recovery instructions shown.');
      return;
    }

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: withCamera,
        });
        localVideoStreamRef.current = stream;
        if (localCamPreviewRef.current && withCamera) {
          localCamPreviewRef.current.srcObject = stream;
        }
        setMicPermissionState('granted');
        setLocalCamOn(withCamera);
        setLocalMicMuted(false);
      }
    } catch (err) {
      // If user denied mic/camera or headless device lacks media hardware, show honest recovery UI
      // while still allowing Jitsi listen-only or retry!
      setMicPermissionState('denied');
      setCallError(
        `Media permission or device error (${err.name || 'blocked'}): ${err.message || 'Permission denied'}. You can retry permissions, switch to listen-only Jitsi, or use live Room Chat.`
      );
      if (callMode === 'webrtc') return;
    }

    if (callMode === 'webrtc') {
      try {
        const mesh = createVoiceMesh({
          clientId: clientIdRef.current,
          sendSignal: (sig) => rtRef.current?.sendSignal(sig),
          onSpeakingChange: () => {},
          onPeersChange: () => {},
        });
        voiceMeshRef.current = mesh;
        await mesh.start();
      } catch (err) {
        setCallError(err.message || 'Could not start WebRTC audio.');
        return;
      }
    }

    setCallJoined(true);
    try {
      const res = await updateStudyRoomCall(room.id, {
        action: 'join',
        provider: callMode,
        cameraOn: withCamera,
        micOn: true,
      });
      setRoom(res.room);
      rtRef.current?.broadcastRoomSync({ reason: 'call-join' });
      announce('Joined study room call.');
    } catch {
      // keep call active locally
    }
  };

  const handleLeaveCall = async () => {
    voiceMeshRef.current?.stop();
    voiceMeshRef.current = null;
    if (localVideoStreamRef.current) {
      localVideoStreamRef.current.getTracks().forEach((t) => t.stop());
      localVideoStreamRef.current = null;
    }
    setCallJoined(false);
    setLocalCamOn(false);
    if (room?.id) {
      const res = await updateStudyRoomCall(room.id, { action: 'leave' }).catch(() => null);
      if (res?.room) setRoom(res.room);
      rtRef.current?.broadcastRoomSync({ reason: 'call-leave' });
    }
    announce('Left study room call.');
  };

  const handleToggleCallMic = () => {
    const nextMuted = !localMicMuted;
    setLocalMicMuted(nextMuted);
    voiceMeshRef.current?.setMuted(nextMuted);
    if (localVideoStreamRef.current) {
      localVideoStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
    }
  };

  const handleSendChat = async (e) => {
    e?.preventDefault();
    if (!room?.id || !chatDraft.trim()) return;
    setChatBusy(true);
    setChatError('');
    const text = chatDraft.trim();
    try {
      const res = await postStudyRoomChat(room.id, text);
      setRoom(res.room);
      setChatDraft('');
      rtRef.current?.broadcastChat(res.message);
      announce('Sent chat message.');
    } catch (err) {
      setChatError(err.message || 'Message failed to send. Your draft is safe—click Retry.');
    } finally {
      setChatBusy(false);
    }
  };

  const handlePlayAction = async (payload) => {
    if (!room?.id) return;
    setGameError('');
    try {
      const res = await playStudyRoomGame(room.id, payload);
      setRoom(res.room);
      rtRef.current?.broadcastGame(res.gameState);
    } catch (err) {
      setGameError(err.message || 'Could not apply game move.');
    }
  };

  // Step completion tracker for self-guided solo + 2-user onboarding
  const completedSteps = useMemo(() => {
    const nodes = room?.nodes || [];
    // The room ships with a starter video; pinning means the viewer kept their
    // own source, so the starter node never ticks this box.
    const hasPinnedSource = nodes.some((n) => (n.kind === 'source' || n.kind === 'video') && !isStarterNode(n, room));
    const hasLinkedAiNote = nodes.some((n) => n.kind === 'ai-note');
    const realCount = (room?.members || []).filter((m) => !m.isSample).length;
    const realChatCount = (room?.messages || []).filter((m) => !m.isSystem).length;
    const gamePlayed = (room?.gameState?.movesCount || 0) > 0 || Object.keys(room?.gameState?.trivia?.answersByRound || {}).length > 0;
    return {
      watched: mediaPlaying,
      pinned: hasPinnedSource,
      aiSaved: hasLinkedAiNote,
      partnerJoined: realCount >= 2 && realChatCount >= 1,
      played: gamePlayed,
    };
  }, [room, mediaPlaying]);

  // First win: one tap turns the room into a finished artifact. The picker is
  // pure, so what the card promises is exactly what the button does.
  const firstWin = useMemo(
    () =>
      pickFirstWin({
        room,
        completedSteps,
        searchAvailable: searchIntegration?.status !== 'unavailable',
      }),
    [room, completedSteps, searchIntegration],
  );

  const handleFirstWin = async () => {
    if (!room?.id || !firstWin || !firstWin.available || firstWinBusy) return;
    setFirstWinError('');
    setFirstWinBusy(true);
    try {
      const res = await searchStudySources(firstWin.query, {
        localLibrary: Boolean(room?.localLibraryEnabled),
      });
      const results = res.results || [];
      if (res.integration) setSearchIntegration(res.integration);
      if (!results.length) {
        setFirstWinError(`Live search returned no sources for “${firstWin.query}”. Nothing was pinned. Try the Search panel with different words.`);
        return;
      }
      // Persist the same results the Search panel shows, so the pin is traceable.
      setSearchQuery(firstWin.query);
      setSearchResults(results);
      setSearchHasRun(true);
      const top = results[0];
      const pinned = await handlePinSource(top);
      if (!pinned) return;
      announce(`Pinned “${top.title}” from ${top.source || 'live search'}. This is your first finished source.`);
      setRecapOpen(true);
    } catch (err) {
      setFirstWinError(err.message || 'Could not reach live search. Nothing was pinned.');
    } finally {
      setFirstWinBusy(false);
    }
  };

  // ============================================================
  // Loading & Scoped Access / Expired Invite Recovery Screens
  // ============================================================
  if (loading) {
    return (
      <main className="study-room-shell study-room-shell--center" aria-busy="true">
        <div className="dialog-card study-access-card study-access-card--loading">
          <h2 className="study-access-card__title">Opening your study room…</h2>
          <p className="study-access-card__body">Setting up the map, a captioned video, search and the study coach.</p>
        </div>
      </main>
    );
  }

  if (accessError) {
    const isExpired = accessError.status === 410 || accessError.code === 'INVITE_EXPIRED';
    const isMissing = !isExpired && (accessError.status === 404 || accessError.code === 'ROOM_NOT_FOUND');
    const isUnreachable = Boolean(accessError.transient);
    const isPrivate = !isExpired && !isMissing && !isUnreachable;
    const backupToken = initialRoomId ? getRecentRoomTokenBackup(initialRoomId) : '';
    const screen = isUnreachable
      ? { badge: 'Connection', cls: 'status-badge--sample', title: 'We can’t reach your room right now' }
      : isMissing
        ? { badge: 'Not found', cls: 'status-badge--unavailable', title: 'This room is no longer available' }
        : isExpired
          ? { badge: 'Expired invite', cls: 'status-badge--sample', title: 'This invite link has expired' }
          : { badge: 'Private room', cls: 'status-badge--unavailable', title: 'This room is private' };
    return (
      <main className="study-room-shell study-room-shell--center">
        <div className="dialog-card study-access-card" role="alert">
          <span className={`status-badge ${screen.cls}`}>{screen.badge}</span>
          <h2 className="study-access-card__title">{screen.title}</h2>
          <p className="study-access-card__body">
            {isPrivate
              ? 'Only members can open it. Paste the invite link a member sent you, or start your own room.'
              : accessError.message}
          </p>

          {isUnreachable && (
            <button
              type="button"
              className="btn btn-primary btn-sm study-access-card__retry"
              onClick={() => {
                retryAttemptRef.current = 0;
                bootstrapRoom({ force: true });
              }}
            >
              <RefreshCw size={13} /> Try again now
            </button>
          )}

          {initialRoomId && (isPrivate || isExpired) && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!manualInviteInput.trim()) return;
                let extracted = manualInviteInput.trim();
                try {
                  const u = new URL(extracted);
                  extracted = u.searchParams.get('invite') || extracted;
                } catch {
                  // raw token
                }
                setLoading(true);
                try {
                  const joined = await joinStudyRoomByInvite(initialRoomId, { inviteToken: extracted });
                  setRoom(joined.room);
                  setViewerMember(joined.member);
                  setAccessError(null);
                  onRoomUrlChange?.(joined.room.id, '');
                } catch (err2) {
                  setAccessError({ status: err2.status || 403, code: err2.code, message: err2.message });
                } finally {
                  setLoading(false);
                }
              }}
              style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-5)', flexWrap: 'wrap' }}
            >
              <input
                type="text"
                className="field-input"
                style={{ flex: 1, minWidth: 200 }}
                placeholder="Paste a fresh invite URL or inv_... token"
                aria-label="Fresh invite link or token"
                value={manualInviteInput}
                onChange={(e) => setManualInviteInput(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Join with invite
              </button>
            </form>
          )}

          <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {backupToken && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={async () => {
                  saveRoomToken(initialRoomId, backupToken);
                  await bootstrapRoom({ force: true });
                }}
              >
                <RefreshCw size={13} /> Reconnect my saved session
              </button>
            )}
            <button
              type="button"
              className={`btn btn-sm ${isMissing ? 'btn-primary' : ''}`}
              onClick={async () => {
                onRoomUrlChange?.('', '');
                setLoading(true);
                const created = await createStudyRoom({
                  guestName: user?.displayName || user?.handle || undefined,
                });
                loadedRoomIdRef.current = created.room.id;
                setRoom(created.room);
                setViewerMember(created.member);
                setInviteToken(created.inviteToken || '');
                setAccessError(null);
                onRoomUrlChange?.(created.room.id, '');
                setLoading(false);
              }}
            >
              <Plus size={14} /> Start a new study room
            </button>
            <button type="button" className="btn btn-sm" onClick={onExitToPad}>
              Back to the Pad
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!room) return null;

  const realParticipants = (room.members || []).filter((m) => !m.isSample);
  // Desktop and phone both show one tool at a time beside the map. Other open tools
  // stay mounted (video, call and drafts keep running) and switch from the dock.
  const activeTool = isMobileViewport ? mobileView : focusedPanel;
  const FirstWinPanel = isMobileViewport ? 'details' : 'aside';
  const closedTools = TOOL_DEFS.filter((t) => !openPanels[t.id]);
  const activeYtVideo = room.activeVideo || room.starterVideos?.[0];
  const localVideo = room.localVideos?.[0] || {
    title: 'Active Recall & Cellular Energy Overview (Local Captioned MP4)',
    videoUrl: '/local-library/study-sprint-intro.mp4',
    captionsUrl: '/local-library/study-sprint-intro.vtt',
  };

  return (
    <div className="study-room-shell" data-room-id={room.id}>
      {/* Screen-Reader Live Status Region */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {statusAnnouncement}
      </div>

      {/* Network Loss Recovery Banner */}
      {isOffline && (
        <div className="recovery-banner recovery-banner--offline" role="alert">
          <WifiOff size={15} />
          <span>
            <strong>Offline / Network Lost:</strong> All mind-map notes, AI questions, and chat drafts are saved locally in this tab. You can also enable <strong>Lamp Bunny Mini Local Library</strong> to study offline.
          </span>
        </div>
      )}

      {/* Top Room Header: Title, Real Participants (Visual Priority!), Private Invite, Local Library Toggle */}
      <section className="study-room-bar" aria-label="Study Room Participants and Controls">
        <div className="study-room-bar__left">
          <button
            type="button"
            className="btn btn-sm"
            onClick={onExitToPad}
            title="Return to Open Hop full Pad"
          >
            <Compass size={13} /> Back to the Pad
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
              <h1 className="study-room-bar__title" ref={roomHeadingRef} tabIndex={-1}>
                {room.title}
              </h1>
              <span className="status-badge status-badge--live">Private room</span>
            </div>
            <div className="study-room-steps" aria-label="Self-guided study checklist">
              <span className={`step-pill ${completedSteps.watched ? 'step-pill--done' : ''}`}>
                <CheckCircle2 size={11} /> Watch
              </span>
              <span className={`step-pill ${completedSteps.pinned ? 'step-pill--done' : ''}`}>
                <CheckCircle2 size={11} /> Pin a source
              </span>
              <span className={`step-pill ${completedSteps.aiSaved ? 'step-pill--done' : ''}`}>
                <CheckCircle2 size={11} /> Ask and save a note
              </span>
              <span className={`step-pill ${completedSteps.partnerJoined ? 'step-pill--done' : ''}`}>
                <CheckCircle2 size={11} /> Invite a partner
              </span>
              <span className={`step-pill ${completedSteps.played ? 'step-pill--done' : ''}`}>
                <CheckCircle2 size={11} /> Play a round
              </span>
            </div>
          </div>
        </div>

        {/* Real Room Participants Roster (Visually Prioritized, Clickable Profiles) */}
        <div className="study-room-bar__right">
          <div className="study-participants-list" role="list" aria-label="Real room participants">
            {realParticipants.map((m) => (
              <button
                key={m.id}
                type="button"
                role="listitem"
                className="participant-chip participant-chip--live"
                onClick={() => onOpenMemberProfile?.(m.handle)}
                title={`Open @${m.handle}'s live participant profile`}
              >
                <span className="pad-avatar" style={{ background: m.color }}>
                  {m.handle.slice(0, 2).toUpperCase()}
                </span>
                <span>@{m.handle}</span>
                {m.id === viewerMember?.id && <em>(You)</em>}
                {m.inCall && <Video size={11} aria-label="In call" />}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setRecapOpen(true)}
            title="Session recap: what this room finished, with sources kept"
          >
            <ListChecks size={13} />
            <span>Recap</span>
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={inviteBusy}
            onClick={handleCopyInvite}
            title={inviteUrl || 'Copy private invite link for a second visitor'}
          >
            {copiedInvite ? <Check size={13} /> : <Share2 size={13} />}
            <span>{copiedInvite ? 'Invite link copied' : 'Invite a partner'}</span>
          </button>
          {inviteLinkVisible && inviteUrl && (
            <label className="study-invite-link">
              <span>Invite link (copy it yourself)</span>
              <input
                type="text"
                readOnly
                value={inviteUrl}
                onFocus={(e) => e.target.select()}
                className="field-input"
              />
            </label>
          )}

          <button
            type="button"
            className={`btn btn-sm ${room.localLibraryEnabled ? 'btn-ink--active' : ''}`}
            aria-pressed={Boolean(room.localLibraryEnabled)}
            onClick={handleToggleLocalLibrary}
            title="Lamp Bunny Mini Local Library: local Kiwix ZIM articles + local captioned MP4 (works with upstream internet disabled)"
          >
            <HardDrive size={13} />
            <span>{room.localLibraryEnabled ? 'Local Library ON' : 'Lamp Bunny Local'}</span>
          </button>
        </div>
      </section>

      {/* Reopen Bar for Closed / Optional Panels (e.g. Food or any closed tool) */}
      {!isMobileViewport && closedTools.length > 0 && (
        <div className="study-reopen-strip" aria-label="Reopen closed or optional tools">
          <span className="study-reopen-strip__label">Closed tools</span>
          {closedTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                className="chip"
                onClick={() => handleFocusPanel(tool.id)}
              >
                <Icon size={12} /> {tool.label}
                {tool.id === 'food' && <span className="study-reopen-strip__ext">external</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* MAIN SPLIT WORKSPACE (Desktop: Left Mind-Map + Outline / Right Concurrent Tools; Mobile: Focused View + Dock) */}
      <div className={`study-split-grid ${isMobileViewport ? 'study-split-grid--mobile' : ''}`}>
        {/* LEFT COLUMN: Shared Mind-Map Pad + Synchronized Keyboard Outline */}
        <section
          className={`study-map-column ${isMobileViewport && mobileView === 'map' ? 'study-map-column--full' : ''}`}
          aria-label="Shared Study Mind Map and Synchronized Outline"
        >
          {firstWin && (
            <FirstWinPanel className="first-win" aria-labelledby="first-win-title">
              {isMobileViewport && <summary className="first-win__summary" id="first-win-title">{firstWin.headline}</summary>}
              <div className="first-win__copy">
                {!isMobileViewport && <h2 id="first-win-title" className="first-win__title">{firstWin.headline}</h2>}
                <p className="first-win__body">{firstWin.body}</p>
                {firstWinError && (
                  <p className="first-win__error" role="alert">{firstWinError}</p>
                )}
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm first-win__action"
                onClick={handleFirstWin}
                disabled={!firstWin.available || firstWinBusy}
                aria-busy={firstWinBusy}
                title={firstWin.unavailableReason || `Search live sources for “${firstWin.query}” and pin the top result`}
              >
                <Pin size={13} />
                <span>{firstWinBusy ? 'Pinning the top result…' : firstWin.actionLabel}</span>
              </button>
            </FirstWinPanel>
          )}
          <div className="study-map-canvas-wrap">
            <PadCanvas
              embeddedMode
              threads={padThreads}
              lanes={[]}
              links={room.links || []}
              pins={[]}
              approvals={[]}
              room={{ id: room.id, name: room.title, members: [] }}
              maxComputers={30}
              user={viewerMember}
              activeThreadId={selectedNodeId}
              landedThreadId={landedNodeId}
              pingFocus={mapFocus}
              showGroupCursors={false}
              onSelectHandle={(h) => onOpenMemberProfile?.(h)}
              onOpenThread={(nodeId) => {
                setSelectedNodeId(nodeId);
                const clicked = room.nodes.find((n) => n.id === nodeId);
                if (clicked?.kind === 'source' || clicked?.kind === 'video') {
                  setAiSourceNodeId(nodeId);
                }
              }}
              onMoveThreadPos={async (nodeId, x, y) => {
                setRoom((prev) => ({
                  ...prev,
                  nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, x, y } : n)),
                }));
                const res = await updateStudyRoomNode(room.id, nodeId, { x, y }).catch(() => null);
                if (res?.room) {
                  setRoom(res.room);
                  rtRef.current?.broadcastRoomSync({ reason: 'node-move' });
                }
              }}
              onCreateLink={async (from, to) => {
                const res = await addStudyRoomLink(room.id, { from, to, label: 'linked' }).catch(() => null);
                if (res?.room) {
                  setRoom(res.room);
                  rtRef.current?.broadcastRoomSync({ reason: 'link-add' });
                  announce('Connected mind-map nodes.');
                }
              }}
              onDeleteLink={async (linkId) => {
                const res = await deleteStudyRoomLink(room.id, linkId).catch(() => null);
                if (res?.room) {
                  setRoom(res.room);
                  rtRef.current?.broadcastRoomSync({ reason: 'link-del' });
                }
              }}
              onReorderThread={async (nodeId, dir) => {
                const res = await updateStudyRoomNode(room.id, nodeId, { reorderDirection: dir }).catch(() => null);
                if (res?.room) setRoom(res.room);
              }}
              onDoubleClickPaper={() => {
                if (addNoteDetailsRef.current) addNoteDetailsRef.current.open = true;
              }}
            />
          </div>

          {/* Synchronized Keyboard-Accessible Outline */}
          <div className="study-sync-outline" role="region" aria-label="Synchronized Mind-Map Outline">
            <details ref={addNoteDetailsRef} className="study-add-note-disclosure">
              <summary className="study-sync-outline__head">
                <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <ListTree size={14} />
                  <strong>Mind-Map Outline ({room.nodes.length})</strong>
                </span>
                <span className="btn btn-sm">
                  <Plus size={12} /> Add Note
                </span>
              </summary>

              <form className="study-inline-note-form" onSubmit={handleAddManualNote}>
                <input
                  type="text"
                  className="field-input"
                  placeholder="Note title…"
                  aria-label="New mind-map note title"
                  value={manualNoteTitle}
                  onChange={(e) => setManualNoteTitle(e.target.value)}
                  required
                />
                <textarea
                  className="field-textarea"
                  style={{ minHeight: 54 }}
                  placeholder="Write your note (linked automatically to selected node)…"
                  aria-label="New mind-map note body"
                  value={manualNoteBody}
                  onChange={(e) => setManualNoteBody(e.target.value)}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      if (addNoteDetailsRef.current) addNoteDetailsRef.current.open = false;
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-sm" aria-busy={noteBusy} disabled={noteBusy}>
                    {noteBusy ? 'Saving…' : 'Save note'}
                  </button>
                </div>
                {saveNoteError && (
                  <p className="form-status form-status--error" role="alert">
                    {saveNoteError}
                  </p>
                )}
              </form>
            </details>

            <ul className="study-outline-items" ref={outlineListRef}>
              {room.nodes.map((node, idx) => {
                const isSelected = selectedNodeId === node.id;
                const connectedLinks = (room.links || []).filter(
                  (l) => l.from === node.id || l.to === node.id
                );
                return (
                  <li
                    key={node.id}
                    data-node-id={node.id}
                    className={`study-outline-row ${isSelected ? 'study-outline-row--selected' : ''} ${landedNodeId === node.id ? 'study-outline-row--landed' : ''}`}
                  >
                    <div className="study-outline-row__top">
                      <button
                        type="button"
                        className="study-outline-row__select"
                        aria-current={isSelected ? 'true' : undefined}
                        onClick={() => {
                          setSelectedNodeId(node.id);
                          if (node.kind === 'source' || node.kind === 'video') {
                            setAiSourceNodeId(node.id);
                          }
                        }}
                      >
                        <span className={`node-kind-pill node-kind-pill--${node.kind}`}>
                          {node.kind === 'ai-note' ? 'Linked note' : node.kind.charAt(0).toUpperCase() + node.kind.slice(1)}
                        </span>
                        <strong>{node.title}</strong>
                      </button>
                      <span className="study-outline-row__links-badge">
                        {connectedLinks.length} link{connectedLinks.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    {node.body && (
                      <p className="study-outline-row__snippet">{node.body.slice(0, 180)}</p>
                    )}

                    <div className="study-outline-row__actions">
                      {(node.kind === 'source' || node.kind === 'video') && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setAiSourceNodeId(node.id);
                            handleFocusPanel('ai');
                          }}
                        >
                          <Sparkles size={11} /> Ask AI
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={async () => {
                          if (outlineLinkFromId && outlineLinkFromId !== node.id) {
                            const res = await addStudyRoomLink(room.id, {
                              from: outlineLinkFromId,
                              to: node.id,
                              label: 'linked',
                            }).catch(() => null);
                            if (res?.room) {
                              setRoom(res.room);
                              rtRef.current?.broadcastRoomSync({ reason: 'outline-link' });
                              announce('Connected nodes via keyboard outline.');
                            }
                            setOutlineLinkFromId(null);
                          } else {
                            setOutlineLinkFromId(outlineLinkFromId === node.id ? null : node.id);
                          }
                        }}
                      >
                        <Link2 size={11} />{' '}
                        {outlineLinkFromId === node.id
                          ? 'Cancel Link'
                          : outlineLinkFromId
                            ? 'Connect Here'
                            : 'Link'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={idx === 0}
                        aria-label={`Move ${node.title} up`}
                        onClick={async () => {
                          const res = await updateStudyRoomNode(room.id, node.id, {
                            reorderDirection: 'up',
                          }).catch(() => null);
                          if (res?.room) setRoom(res.room);
                        }}
                      >
                        <ArrowUp size={11} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={idx === room.nodes.length - 1}
                        aria-label={`Move ${node.title} down`}
                        onClick={async () => {
                          const res = await updateStudyRoomNode(room.id, node.id, {
                            reorderDirection: 'down',
                          }).catch(() => null);
                          if (res?.room) setRoom(res.room);
                        }}
                      >
                        <ArrowDown size={11} />
                      </button>
                      {room.nodes.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          aria-label={`Delete ${node.title}`}
                          onClick={async () => {
                            const res = await deleteStudyRoomNode(room.id, node.id).catch(() => null);
                            if (res?.room) {
                              setRoom(res.room);
                              rtRef.current?.broadcastRoomSync({ reason: 'node-del' });
                            }
                          }}
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* RIGHT COLUMN: 5 Concurrent Tools + Optional Food (All kept mounted so active media/call/drafts never reset!) */}
        <div className="study-tools-column" aria-label="Concurrent Study Tools">
        {/* Tool dock: tabs above the active tool on desktop, a bottom bar on phones. Dots mark tools with something running. */}
          <nav className="study-mobile-dock" aria-label="Study tools">
            {isMobileViewport && (
            <button
              type="button"
              className={`study-mobile-dock__btn ${mobileView === 'map' ? 'study-mobile-dock__btn--active' : ''}`}
              aria-current={mobileView === 'map' ? 'page' : undefined}
              onClick={() => setMobileView('map')}
            >
              <Compass size={15} />
              <span>Map ({room.nodes.length})</span>
            </button>
            )}
            {TOOL_DEFS.map((tool) => {
              const Icon = tool.icon;
              if (!openPanels[tool.id] && tool.optional) return null;
              const active = activeTool === tool.id;
              const showDot =
                (tool.id === 'watch' && mediaPlaying) ||
                (tool.id === 'call' && (callJoined || unreadChatCount > 0)) ||
                (tool.id === 'ai' && Boolean(aiQuestion.trim()));
              return (
                <button
                  key={tool.id}
                  type="button"
                  className={`study-mobile-dock__btn ${active ? 'study-mobile-dock__btn--active' : ''}`}
                  aria-pressed={active}
                  onClick={() => handleFocusPanel(tool.id)}
                >
                  <Icon size={15} />
                  <span>{tool.id === 'call' ? 'Call' : tool.label}</span>
                  {showDot && <span className="study-mobile-dock__dot" aria-hidden="true" />}
                </button>
              );
            })}
          </nav>
          {/* 1. WATCH PANEL */}
          <PanelShell
            id="watch"
            title="Watch"
            icon={Play}
            integrationStatus="live"
            integrationDetail={
              room.localLibraryEnabled || useLocalPlayerFallback
                ? 'Lamp Bunny Mini Local HTML5 MP4 + WebVTT Captions (Zero Upstream Internet)'
                : 'Official YouTube IFrame Player API · Closed Captions Enabled'
            }
            isOpen={openPanels.watch}
            isMinimized={Boolean(minimizedPanels.watch)}
            isFocused={focusedPanel === 'watch'}
            liveActivityBadge={mediaPlaying ? 'Playing' : null}
            hiddenVisually={activeTool !== 'watch'}
            onFocus={handleFocusPanel}
            onToggleMinimize={handleToggleMinimize}
            onClose={handleClosePanel}
          >
            <div className="watch-tool">
              <div className="watch-tool__switcher">
                {!room.localLibraryEnabled && (
                  <select
                    className="field-select"
                    aria-label="Choose captioned study video"
                    value={activeYtVideo?.id || ''}
                    onChange={async (e) => {
                      const picked = (room.starterVideos || []).find((v) => v.id === e.target.value);
                      if (!picked) return;
                      setUseLocalPlayerFallback(false);
                      const res = await updateStudyRoom(room.id, { activeVideo: picked }).catch(() => null);
                      if (res?.room) setRoom(res.room);
                    }}
                  >
                    {(room.starterVideos || []).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.title}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setUseLocalPlayerFallback((v) => !v)}
                  title="Switch between YouTube embed and locally stored captioned MP4 fallback"
                >
                  {room.localLibraryEnabled || useLocalPlayerFallback
                    ? 'Use YouTube Embed'
                    : 'Use the local captioned video'}
                </button>
              </div>

              {room.localLibraryEnabled || useLocalPlayerFallback ? (
                <div className="watch-player-frame">
                  <video
                    ref={html5VideoRef}
                    controls
                    preload="metadata"
                    className="watch-local-video"
                    src={localVideo.videoUrl}
                    aria-label={`Locally stored captioned study video: ${localVideo.title}`}
                    onPlay={() => setMediaPlaying(true)}
                    onPause={() => setMediaPlaying(false)}
                  >
                    <track
                      kind="captions"
                      srcLang="en"
                      label="English study captions"
                      src={localVideo.captionsUrl}
                      default={captionsEnabled}
                    />
                  </video>
                </div>
              ) : (
                <div className="watch-player-frame">
                  <iframe
                    credentialless=""
                    ref={ytIframeRef}
                    className="watch-yt-iframe"
                    title={`Captioned YouTube Study Video: ${activeYtVideo?.title || 'Study Lecture'}`}
                    src={`https://www.youtube.com/embed/${activeYtVideo?.youtubeId || '00jbG_cfGuQ'}?enablejsapi=1&cc_load_policy=1&cc_lang_pref=en&rel=0`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                  <div className="watch-yt-controls">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        sendYouTubeCommand('playVideo', []);
                        setMediaPlaying(true);
                        announce('Started captioned study video.');
                      }}
                    >
                      <Play size={12} /> Play Video (CC)
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        sendYouTubeCommand('pauseVideo', []);
                        setMediaPlaying(false);
                      }}
                    >
                      Pause
                    </button>
                  </div>
                </div>
              )}

              {/* Interactive Captions / Transcript Rail */}
              <div className="watch-captions-box" aria-label="Interactive video captions">
                <div className="watch-captions-box__head">
                  <strong>Interactive Captions</strong>
                  <span className="mono-tag">Click timestamp to jump or pin</span>
                </div>
                {(room.localLibraryEnabled || useLocalPlayerFallback
                  ? [
                      { start: 0, label: '0:00', text: 'Lamp Bunny Mini Local Library: Active Recall & Cellular Energy Overview.' },
                      { start: 4, label: '0:04', text: 'Step 1: Pin a primary source from Kiwix or search onto your shared Mind-Map Pad.' },
                      { start: 8, label: '0:08', text: 'Step 2: Ask a focused synthesis question and save the answer as a linked study note.' },
                    ]
                  : activeYtVideo?.transcript || []
                ).map((line, i) => (
                  <div key={i} className="watch-caption-row">
                    <button
                      type="button"
                      className="watch-caption-time"
                      onClick={() => handleSeekVideo(line.start || 0)}
                    >
                      {line.label || line.start}
                    </button>
                    <span className="watch-caption-text">{line.text}</span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        handlePinSource({
                          title: `${(room.localLibraryEnabled ? localVideo.title : activeYtVideo?.title || 'Video').slice(0, 48)} @ ${line.label || line.start}`,
                          snippet: line.text,
                          url: room.localLibraryEnabled ? localVideo.videoUrl : activeYtVideo?.url,
                          source: 'Video Caption Quote',
                          integrationStatus: 'live',
                        })
                      }
                    >
                      <Pin size={11} /> Pin
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </PanelShell>

          {/* 2. SEARCH PANEL */}
          <PanelShell
            id="search"
            title="Search"
            icon={Search}
            integrationStatus={searchIntegration.status || 'live'}
            integrationDetail={searchIntegration.label}
            isOpen={openPanels.search}
            isMinimized={Boolean(minimizedPanels.search)}
            isFocused={focusedPanel === 'search'}
            recoveryError={searchError || pinError}
            onRetryRecovery={
              retryPinPayload
                ? () => handlePinSource(retryPinPayload)
                : searchError
                  ? handleSearchSubmit
                  : null
            }
            onDismissRecovery={() => {
              setSearchError('');
              setPinError('');
              setRetryPinPayload(null);
            }}
            hiddenVisually={activeTool !== 'search'}
            onFocus={handleFocusPanel}
            onToggleMinimize={handleToggleMinimize}
            onClose={handleClosePanel}
          >
            <form className="study-search-form" onSubmit={handleSearchSubmit}>
              <input
                type="search"
                className="field-input"
                placeholder={
                  room.localLibraryEnabled
                    ? 'Search local Kiwix ZIM library (ATP, active recall, photosynthesis, WebRTC)…'
                    : 'Search Wikipedia & OpenAlex scholarly works…'
                }
                aria-label="Search study sources"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-sm" disabled={searchBusy}>
                <Search size={13} /> {searchBusy ? 'Searching…' : 'Search'}
              </button>
            </form>

            {openKiwixArticle && (
              <article className="kiwix-reader-card" aria-label={`Local Kiwix Article: ${openKiwixArticle.title}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-4)' }}>
                  <div>
                    <h4 style={{ margin: '0 0 var(--space-2)' }}>{openKiwixArticle.title}</h4>
                    <span className="status-badge status-badge--live">Kiwix local ZIM, offline</span>
                  </div>
                  <button type="button" className="btn btn-sm" onClick={() => setOpenKiwixArticle(null)}>
                    Close Reader
                  </button>
                </div>
                <p style={{ fontSize: 'var(--fs-sm)', margin: 'var(--space-3) 0' }}>{openKiwixArticle.summary}</p>
                {(openKiwixArticle.sections || []).map((sec, idx) => (
                  <div key={idx} style={{ marginTop: 'var(--space-4)' }}>
                    <strong style={{ fontSize: 'var(--fs-sm)' }}>{sec.heading}</strong>
                    <p style={{ margin: 'var(--space-1) 0', fontSize: 'var(--fs-sm)', color: 'var(--color-ink-2)' }}>{sec.body}</p>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ marginTop: 'var(--space-4)' }}
                  onClick={() =>
                    handlePinSource({
                      title: openKiwixArticle.title,
                      snippet: `${openKiwixArticle.summary} ${openKiwixArticle.sections?.[0]?.body || ''}`,
                      url: openKiwixArticle.url,
                      source: `Kiwix Local (${openKiwixArticle.zimArchive})`,
                      integrationStatus: 'live',
                    })
                  }
                >
                  <Pin size={12} /> Pin Kiwix Article to Mind Map
                </button>
              </article>
            )}

            {searchHasRun && !searchResults.length && !searchError && (
              <p className="empty-note" role="status">
                No sources match{searchQuery ? ` “${searchQuery}”` : ''}. Try fewer or different words.
              </p>
            )}
            <div className="study-search-results" role="list" aria-label="Search results">
              {searchResults.map((item) => (
                <div key={item.id} role="listitem" className="study-search-item">
                  <div className="study-search-item__top">
                    <strong>{item.title}</strong>
                    <span
                      className={`status-badge ${item.integrationStatus === 'sample' ? 'status-badge--sample' : 'status-badge--live'}`}
                    >
                      {(() => { const st = item.integrationStatus || 'live'; return st.charAt(0).toUpperCase() + st.slice(1); })()}
                    </span>
                  </div>
                  <span className="study-search-item__src">{item.source}</span>
                  <p className="study-search-item__snippet">{item.snippet}</p>
                  <div className="study-search-item__actions">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handlePinSource(item)}
                      disabled={Boolean(pinningUrl)}
                      aria-busy={pinningUrl === (item.url || item.title)}
                    >
                      <Pin size={12} />{' '}
                      {pinningUrl === (item.url || item.title) ? 'Pinning…' : 'Pin Source to Mind Map'}
                    </button>
                    {item.kiwixSlug ? (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleOpenKiwixReader(item.kiwixSlug)}
                      >
                        <BookOpen size={12} /> Read Local Kiwix Article
                      </button>
                    ) : (
                      item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm"
                        >
                          Source <ExternalLink size={11} />
                        </a>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          </PanelShell>

          {/* 3. AI STUDY COACH PANEL */}
          <PanelShell
            id="ai"
            title="AI Study Coach"
            icon={Sparkles}
            integrationStatus={aiIntegration?.status || room.integrations?.ai?.status || 'sample'}
            integrationDetail={
              aiIntegration?.label ||
              room.integrations?.ai?.label ||
              'Server-Side Rate-Limited Study AI'
            }
            isOpen={openPanels.ai}
            isMinimized={Boolean(minimizedPanels.ai)}
            isFocused={focusedPanel === 'ai'}
            liveActivityBadge={aiRateRemaining !== null ? `${aiRateRemaining} left/min` : null}
            recoveryError={aiError || saveNoteError}
            onRetryRecovery={
              saveNoteError
                ? handleSaveAiLinkedNote
                : aiError
                  ? (e) => handleAskAi(e)
                  : null
            }
            onDismissRecovery={() => {
              setAiError('');
              setSaveNoteError('');
            }}
            hiddenVisually={activeTool !== 'ai'}
            onFocus={handleFocusPanel}
            onToggleMinimize={handleToggleMinimize}
            onClose={handleClosePanel}
          >
            <div className="study-ai-tool">
              <label className="field-label" htmlFor="study-ai-source">
                Grounded Mind-Map Source
              </label>
              <select
                id="study-ai-source"
                className="field-select"
                value={aiSourceNodeId}
                onChange={(e) => setAiSourceNodeId(e.target.value)}
              >
                {room.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    [{n.kind.toUpperCase()}] {n.title}
                  </option>
                ))}
              </select>

              {openWorkerAvailable && (
                <div className="study-ai-engine">
                  <span className="field-label" id="study-ai-engine-label">
                    Coach engine
                  </span>
                  <div className="study-ai-presets" role="group" aria-labelledby="study-ai-engine-label">
                    {[
                      { id: 'legacy', label: 'Current' },
                      { id: 'openworker', label: 'OpenWorker' },
                      { id: 'compare', label: 'Compare' },
                      { id: 'openworker-tools', label: 'Tools' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`chip ${aiEngine === opt.id ? 'chip--active' : ''}`}
                        aria-pressed={aiEngine === opt.id}
                        disabled={aiBusy}
                        onClick={() => setAiEngine(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {aiEngine === 'compare' && (
                    <p className="study-ai-engine__hint">Compare asks both coaches the same question. It counts as one question.</p>
                  )}
                  {aiEngine === 'openworker-tools' && (
                    <p className="study-ai-engine__hint">This coach can look at the map and search. Pinning a source or adding a note asks you first.</p>
                  )}
                </div>
              )}

              <div className="study-ai-presets" aria-label="Quick study prompts">
                {[
                  'Summarize the key mechanism in 3 bullets and quiz me.',
                  'Create 2 active-recall flashcards from this source.',
                  'How does this connect to cellular energy transfer?',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="chip"
                    onClick={(e) => handleAskAi(e, preset)}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <form onSubmit={(e) => handleAskAi(e)} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <label className="field-label" htmlFor="study-ai-prompt">
                  Ask about this source (draft auto-saved)
                </label>
                <textarea
                  id="study-ai-prompt"
                  className="field-textarea"
                  style={{ minHeight: 68 }}
                  placeholder="Ask how the concept works, request an analogy, or test your understanding…"
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-sm" disabled={aiBusy || approvalBusy || Boolean(aiApproval) || !aiQuestion.trim()}>
                    <Sparkles size={13} /> {aiBusy ? 'Thinking…' : 'Ask Study AI'}
                  </button>
                </div>
              </form>

              {aiApproval && (
                <div className="study-ai-approval" role="region" aria-label="Coach wants to change the map">
                  <p className="study-ai-approval__label">{aiApproval.label}</p>
                  <dl className="study-ai-approval__preview">
                    {aiApproval.preview?.title ? (
                      <>
                        <dt>Title</dt>
                        <dd>{aiApproval.preview.title}</dd>
                      </>
                    ) : null}
                    {aiApproval.preview?.url ? (
                      <>
                        <dt>Address</dt>
                        <dd>{aiApproval.preview.url}</dd>
                      </>
                    ) : null}
                    {aiApproval.preview?.note ? (
                      <>
                        <dt>Note</dt>
                        <dd>{aiApproval.preview.note}</dd>
                      </>
                    ) : null}
                    {aiApproval.preview?.body ? (
                      <>
                        <dt>Text</dt>
                        <dd>{aiApproval.preview.body}</dd>
                      </>
                    ) : null}
                  </dl>
                  {approvalError ? (
                    <p className="study-ai-approval__error" role="alert">{approvalError}</p>
                  ) : null}
                  <div className="study-ai-approval__actions">
                    <button type="button" className="btn btn-sm" disabled={approvalBusy} onClick={() => handleApproval('allow')}>
                      {approvalBusy ? 'Sending…' : 'Allow once'}
                    </button>
                    <button type="button" className="btn btn-sm" disabled={approvalBusy} onClick={() => handleApproval('deny')}>
                      Deny
                    </button>
                  </div>
                </div>
              )}

              {aiCompare && (
                <div className="study-ai-compare" role="region" aria-label="Two coach answers side by side">
                  {[
                    { key: 'legacy', name: 'Current coach', side: aiCompare.legacy },
                    { key: 'openworker', name: 'OpenWorker coach', side: aiCompare.openworker },
                  ].map(({ key, name, side }) => (
                    <div key={key} className="study-ai-answer">
                      <div className="study-ai-answer__head">
                        <strong>{name}</strong>
                        <span>
                          {side?.integration?.label || ''}
                          {typeof side?.ms === 'number' ? ` · ${(side.ms / 1000).toFixed(1)} s` : ''}
                        </span>
                      </div>
                      <div className="study-ai-answer__body">
                        {side?.answer || side?.error || 'No answer.'}
                      </div>
                      {side?.answer && (
                        <div className="study-ai-answer__foot">
                          <button
                            type="button"
                            className="btn btn-sm"
                            disabled={saveNoteBusy}
                            onClick={() => handleSaveAiLinkedNote(side.answer)}
                          >
                            <Link2 size={12} /> {saveNoteBusy ? 'Saving…' : 'Save this answer as a note'}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {aiAnswer && !aiCompare && (
                <div className="study-ai-answer" role="region" aria-label="AI Study Answer">
                  <div className="study-ai-answer__body">{aiAnswer}</div>
                  <div className="study-ai-answer__foot">
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={saveNoteBusy}
                      onClick={() => handleSaveAiLinkedNote(aiAnswer)}
                    >
                      <Link2 size={12} />{' '}
                      {saveNoteBusy ? 'Saving…' : 'Save Answer as Linked Note'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </PanelShell>

          {/* 4. CALL & ROOM CHAT PANEL */}
          <PanelShell
            id="call"
            title="Call & Room Chat"
            icon={Video}
            integrationStatus="live"
            integrationDetail="Opt-in Jitsi Meet / WebRTC Video & Voice + Scoped Room Chat"
            isOpen={openPanels.call}
            isMinimized={Boolean(minimizedPanels.call)}
            isFocused={focusedPanel === 'call'}
            liveActivityBadge={
              callJoined
                ? 'In Call'
                : unreadChatCount > 0
                  ? `${unreadChatCount} unread`
                  : null
            }
            recoveryError={callError || chatError}
            onRetryRecovery={
              chatError
                ? handleSendChat
                : callError
                  ? () => handleJoinCall({ withCamera: false })
                  : null
            }
            onDismissRecovery={() => {
              setCallError('');
              setChatError('');
            }}
            hiddenVisually={activeTool !== 'call'}
            onFocus={handleFocusPanel}
            onToggleMinimize={handleToggleMinimize}
            onClose={handleClosePanel}
          >
            <div className="study-call-tool">
              {/* Opt-In Video Call Section — NEVER requests camera/mic until user clicks Join! */}
              {!callJoined ? (
                <div className="call-prejoin-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
                    <strong>Shared Study Video &amp; Voice Call</strong>
                    <select
                      className="field-select"
                      style={{ width: 'auto' }}
                      aria-label="Call provider"
                      value={callMode}
                      onChange={(e) => setCallMode(e.target.value)}
                    >
                      <option value="jitsi">Jitsi Meet Embed (Open Source)</option>
                      <option value="webrtc">Browser WebRTC Mesh</option>
                    </select>
                  </div>
                  <p style={{ margin: 'var(--space-3) 0 var(--space-4)', fontSize: 'var(--fs-sm)', color: 'var(--color-ink-2)' }}>
                    Camera and microphone access are requested <strong>only after</strong> you choose to join below. Your call stays active even while you browse other panels.
                  </p>
                  <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleJoinCall({ withCamera: true })}
                    >
                      <Video size={13} /> Join Video Call
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleJoinCall({ withCamera: false })}
                    >
                      <Mic size={13} /> Join Voice Only
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleJoinCall({ simulateDenied: true })}
                      title="Verify denied-permission recovery UI"
                    >
                      Test Permission Denied Recovery
                    </button>
                  </div>
                </div>
              ) : (
                <div className="call-active-stage">
                  {callMode === 'jitsi' && !jitsiEmbedBlocked ? (
                    <div className="jitsi-frame-wrap">
                      <iframe
                    credentialless=""
                        className="jitsi-iframe"
                        title={`Jitsi Video Call for ${room.title}`}
                        src={`https://meet.jit.si/${encodeURIComponent(room.jitsiRoomName)}#userInfo.displayName="${encodeURIComponent(viewerMember?.displayName || viewerMember?.handle || 'Scholar')}"&config.prejoinPageEnabled=false`}
                        allow="camera; microphone; fullscreen; display-capture; autoplay"
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--space-3)', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setJitsiEmbedBlocked(true)}
                        >
                          Embed Blocked? Switch to Built-In WebRTC Stage
                        </button>
                        <button type="button" className="btn btn-sm" onClick={handleLeaveCall}>
                          <PhoneOff size={12} /> Leave Call
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="webrtc-stage-card">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
                        <video
                          ref={localCamPreviewRef}
                          autoPlay
                          playsInline
                          muted
                          className="webrtc-self-video"
                          aria-label="Your local camera preview"
                          hidden={!localCamOn}
                        />
                        <div>
                          <strong>Connected to Study Room Audio/Video</strong>
                          <p style={{ margin: 'var(--space-2) 0 0', fontSize: 'var(--fs-xs)', color: 'var(--color-ink-2)' }}>
                            Active participants in call: {realParticipants.filter((m) => m.inCall).length || 1}
                          </p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)', flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-sm" onClick={handleToggleCallMic}>
                          {localMicMuted ? <MicOff size={12} /> : <Mic size={12} />}{' '}
                          {localMicMuted ? 'Unmute Mic' : 'Mute Mic'}
                        </button>
                        {jitsiEmbedBlocked && (
                          <button type="button" className="btn btn-sm" onClick={() => setJitsiEmbedBlocked(false)}>
                            Retry Jitsi Embed
                          </button>
                        )}
                        <button type="button" className="btn btn-sm" onClick={handleLeaveCall}>
                          <PhoneOff size={12} /> Leave Call
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Live Scoped Room Chat */}
              <div className="study-chat-box" aria-label="Room Chat Messages">
                <div className="study-chat-messages">
                  {!(room.messages || []).length && (
                    <p className="empty-note">No messages yet. Say hi, or invite a partner first.</p>
                  )}
                  {(room.messages || []).map((msg) => (
                    <div
                      key={msg.id}
                      className={`study-chat-msg ${msg.isSystem ? 'study-chat-msg--system' : ''}`}
                    >
                      {!msg.isSystem && (
                        <button
                          type="button"
                          className="study-chat-author"
                          style={{ color: msg.authorColor || 'var(--color-focus)' }}
                          onClick={() => onOpenMemberProfile?.(msg.authorHandle)}
                        >
                          @{msg.authorHandle}
                        </button>
                      )}
                      <span>{msg.body}</span>
                    </div>
                  ))}
                </div>
                <form className="study-chat-form" onSubmit={handleSendChat}>
                  <input
                    type="text"
                    className="field-input"
                    placeholder="Message your study room…"
                    aria-label="Room chat message"
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                  />
                  <button type="submit" className="btn btn-sm" aria-busy={chatBusy} disabled={chatBusy || !chatDraft.trim()}>
                    <Send size={12} /> {chatBusy ? 'Sending…' : 'Send'}
                  </button>
                </form>
              </div>
            </div>
          </PanelShell>

          {/* 5. PLAY PANEL (2-Player Study 4-in-a-Row + Co-op Study Trivia Blitz) */}
          <PanelShell
            id="play"
            title="Play Break"
            icon={Gamepad2}
            integrationStatus="live"
            integrationDetail="Real-Time 2-Player Room Game (4-in-a-Row & Co-op Study Blitz)"
            isOpen={openPanels.play}
            isMinimized={Boolean(minimizedPanels.play)}
            isFocused={focusedPanel === 'play'}
            recoveryError={gameError}
            onDismissRecovery={() => setGameError('')}
            hiddenVisually={activeTool !== 'play'}
            onFocus={handleFocusPanel}
            onToggleMinimize={handleToggleMinimize}
            onClose={handleClosePanel}
          >
            <div className="study-game-tool">
              <div className="study-game-head">
                <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                  <button
                    type="button"
                    className={`chip ${room.gameState?.mode !== 'trivia' ? 'chip--active' : ''}`}
                    onClick={() => handlePlayAction({ action: 'switch-mode', mode: 'connect4' })}
                  >
                    4-in-a-Row
                  </button>
                  <button
                    type="button"
                    className={`chip ${room.gameState?.mode === 'trivia' ? 'chip--active' : ''}`}
                    onClick={() => handlePlayAction({ action: 'switch-mode', mode: 'trivia' })}
                  >
                    Co-op Study Blitz
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => handlePlayAction({ action: 'reset' })}
                >
                  <RefreshCw size={11} /> Rematch / Reset
                </button>
              </div>

              <div className="study-game-scores">
                {(room.gameState?.players || []).map((p, idx) => {
                  const isTurn =
                    !room.gameState?.winner &&
                    room.gameState?.mode !== 'trivia' &&
                    (room.gameState?.turnSlot ?? 0) % 2 === idx;
                  return (
                    <span
                      key={p.handle}
                      className={`game-player-pill ${isTurn ? 'game-player-pill--turn' : ''}`}
                    >
                      <span className="pad-avatar" style={{ background: p.color }}>
                        {p.handle.slice(0, 2).toUpperCase()}
                      </span>
                      @{p.handle}: <strong>{room.gameState?.scores?.[p.handle] || 0}</strong>
                      {isTurn && <em> · Turn</em>}
                    </span>
                  );
                })}
                {(room.gameState?.players || []).length < 2 && (
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--color-ink-2)' }}>
                    (Practice solo now — when a 2nd visitor joins via invite, they automatically take Slot 2!)
                  </span>
                )}
              </div>

              {room.gameState?.mode === 'trivia' ? (
                <div className="study-trivia-card">
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--color-ink-2)' }}>
                    Round {(room.gameState.currentTrivia?.roundIndex || 0) + 1} of {room.gameState.triviaDeckLength || 3}
                  </div>
                  <strong style={{ display: 'block', margin: 'var(--space-2) 0 var(--space-4)' }}>
                    {room.gameState.currentTrivia?.prompt}
                  </strong>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    {(room.gameState.currentTrivia?.options || []).map((opt, idx) => {
                      const roundAnswers =
                        room.gameState.trivia?.answersByRound?.[room.gameState.currentTrivia.roundIndex] || {};
                      const myChoice = viewerMember ? roundAnswers[viewerMember.handle] : undefined;
                      const revealed = myChoice !== undefined;
                      const isCorrect = idx === room.gameState.currentTrivia.correctIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`btn btn-sm ${revealed && isCorrect ? 'btn-primary' : ''}`}
                          style={{ justifyContent: 'space-between', textAlign: 'left' }}
                          onClick={() => handlePlayAction({ action: 'answer-trivia', choiceIndex: idx })}
                        >
                          <span>{opt}</span>
                          {revealed && isCorrect && <span>✓ Correct</span>}
                        </button>
                      );
                    })}
                  </div>
                  {viewerMember &&
                    room.gameState.trivia?.answersByRound?.[room.gameState.currentTrivia?.roundIndex]?.[
                      viewerMember.handle
                    ] !== undefined && (
                      <div style={{ marginTop: 'var(--space-4)' }}>
                        <p style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--fs-xs)', color: 'var(--color-ink-2)' }}>
                          {room.gameState.currentTrivia?.explanation}
                        </p>
                        {!room.gameState.trivia?.completed && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => handlePlayAction({ action: 'next-trivia' })}
                          >
                            Next question
                          </button>
                        )}
                      </div>
                    )}
                </div>
              ) : (
                <div className="connect4-wrap">
                  {room.gameState?.winner && (
                    <div className="connect4-winner-banner" role="status">
                      {room.gameState.winner === 'draw'
                        ? "It's a draw! Click Rematch for another round."
                        : `🎉 @${room.gameState.winner} connected 4 in a row!`}
                    </div>
                  )}
                  <div className="connect4-col-btns" role="group" aria-label="Drop disc into column 1 through 7">
                    {[0, 1, 2, 3, 4, 5, 6].map((col) => (
                      <button
                        key={col}
                        type="button"
                        className="btn btn-sm connect4-drop-btn"
                        disabled={Boolean(room.gameState?.winner)}
                        aria-label={`Drop disc in column ${col + 1}`}
                        onClick={() => handlePlayAction({ action: 'drop-disc', col })}
                      >
                        ↓ {col + 1}
                      </button>
                    ))}
                  </div>
                  <div className="connect4-grid" role="grid" aria-label="4-in-a-Row game board">
                    {(room.gameState?.board || []).map((row, rIdx) => (
                      <div key={rIdx} className="connect4-row" role="row">
                        {row.map((cellOwner, cIdx) => {
                          const p0 = room.gameState?.players?.[0]?.handle;
                          const isSlot1 = cellOwner && cellOwner === p0;
                          return (
                            <div
                              key={cIdx}
                              role="gridcell"
                              aria-label={
                                cellOwner
                                  ? `Row ${rIdx + 1} Column ${cIdx + 1}: ${cellOwner}`
                                  : `Row ${rIdx + 1} Column ${cIdx + 1}: empty`
                              }
                              className={`connect4-cell ${cellOwner ? (isSlot1 ? 'connect4-cell--p1' : 'connect4-cell--p2') : ''}`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </PanelShell>

          {/* 6. OPTIONAL FOOD PANEL (Explicit EXTERNAL Ordering Handoff) */}
          <PanelShell
            id="food"
            title="Study Fuel (Optional)"
            icon={UtensilsCrossed}
            integrationStatus="external"
            integrationDetail="EXTERNAL · Builds a local checklist here, then hands off to external delivery apps"
            isOpen={openPanels.food}
            isMinimized={Boolean(minimizedPanels.food)}
            isFocused={focusedPanel === 'food'}
            hiddenVisually={activeTool !== 'food'}
            onFocus={handleFocusPanel}
            onToggleMinimize={handleToggleMinimize}
            onClose={handleClosePanel}
          >
            <div className="study-food-tool">
              <p style={{ margin: '0 0 var(--space-4)', fontSize: 'var(--fs-sm)', color: 'var(--color-ink-2)' }}>
                Pick group study snacks to estimate a split, then continue on an <strong>external ordering website</strong> (checkout is handled outside Open Hop).
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                {FOOD_MENU_ITEMS.map((item) => {
                  const checked = selectedFoodIds.includes(item.id);
                  return (
                    <label key={item.id} className="food-item-row">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedFoodIds((prev) =>
                            checked ? prev.filter((id) => id !== item.id) : [...prev, item.id]
                          )
                        }
                      />
                      <span style={{ flex: 1 }}>{item.name}</span>
                      <strong>${item.estPrice.toFixed(2)}</strong>
                    </label>
                  );
                })}
              </div>
              <div className="food-handoff-footer">
                <span>
                  Est. total:{' '}
                  <strong>
                    $
                    {FOOD_MENU_ITEMS.filter((i) => selectedFoodIds.includes(i.id))
                      .reduce((s, i) => s + i.estPrice, 0)
                      .toFixed(2)}
                  </strong>{' '}
                  ({Math.max(1, realParticipants.length)}-way split)
                </span>
                <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={!selectedFoodIds.length}
                    onClick={async () => {
                      const items = FOOD_MENU_ITEMS.filter((i) => selectedFoodIds.includes(i.id));
                      const total = items.reduce((sum, i) => sum + i.estPrice, 0);
                      const ways = Math.max(1, realParticipants.length);
                      const text = `Study room order\n${items.map((i) => `${i.name}: about $${i.estPrice.toFixed(2)}`).join('\n')}\nEstimated total $${total.toFixed(2)}, $${(total / ways).toFixed(2)} each for ${ways}`;
                      try {
                        await navigator.clipboard.writeText(text);
                        setFoodCopied('copied');
                        announce('Order copied. Paste it into the delivery site.');
                      } catch {
                        setFoodCopied('blocked');
                        announce('Copying is blocked. The list above is your order.');
                      }
                    }}
                  >
                    {foodCopied === 'copied' ? 'Order copied' : 'Copy order'}
                  </button>
                  <a
                    href="https://www.doordash.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm"
                  >
                    Open DoorDash (External) <ExternalLink size={11} />
                  </a>
                  <a
                    href="https://www.ubereats.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm"
                  >
                    Open Uber Eats (External) <ExternalLink size={11} />
                  </a>
                </div>
                <p className="form-status form-status--ok" role="status">
                  {foodCopied === 'copied'
                    ? 'Order copied. Open a delivery site and paste it into your cart or group chat.'
                    : foodCopied === 'blocked'
                      ? 'Copying is blocked in this browser. The list above is your order.'
                      : 'Prices are estimates. Ordering and payment happen on the delivery site.'}
                </p>
              </div>
            </div>
          </PanelShell>
        </div>
      </div>

      {recapOpen && (
        <SessionRecapDialog
          room={room}
          completedSteps={completedSteps}
          onClose={() => setRecapOpen(false)}
        />
      )}

    </div>
  );
}
