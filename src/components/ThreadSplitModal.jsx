import NativeDialog from './NativeDialog';
import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pin,
  Star,
  Trash2,
  X,
  Send,
  MapPin,
  Zap,
  Globe,
  FolderOpen,
  Terminal,
  ShieldAlert,
  Play,
  Square,
  RotateCcw,
  Hand,
  Bot,
  ArrowRightLeft,
  Sparkles,
  RefreshCw,
  FilePlus2,
  Save,
  ClipboardList,
  SlidersHorizontal,
  ExternalLink,
  KeyRound,
  Mic,
  Shuffle,
  Video,
  User,
  Check,
  BookOpen,
  Utensils,
  Palette,
  Cpu,
  Layers,
} from 'lucide-react';
import ContextStage from './ContextStage';
import RichText from './RichText';
import RealTerminal from './RealTerminal';

const QUICK_REACTIONS = ['+1', 'Seen', 'Ship'];

const QUICK_AI_PROMPTS = [
  { label: 'What’s here?', cmd: 'Explain what is inside this box in 3 simple bullet points.' },
  { label: 'Next ideas', cmd: 'Give me 3 fun things to try next in this box.' },
  { label: 'Help me', cmd: 'Help me use this box step by step like I am 14.' },
];

const QUICK_YT_PROMPTS = [
  { label: 'Video rundown', cmd: 'Give me a quick breakdown of this YouTube video and 3 things to look for.' },
  { label: 'Study notes', cmd: 'Turn this video into short notes I can save to my Library.' },
  { label: 'Build ideas', cmd: 'Give me 3 cool project ideas inspired by this video.' },
];

const QUICK_TOOL_PROMPTS = [
  { label: 'Snapshot', cmd: 'snapshot this page' },
  { label: 'List files', cmd: 'list workspace files' },
  { label: 'example.com', cmd: 'go to https://example.com' },
  { label: 'Shell ls', cmd: 'run ls' },
];

const QUICK_SHELL = ['ls', 'pwd', 'cat README.md', 'uname', 'env'];

const DEMO_FOOD_ITEMS = [
  { id: 'ramen', name: 'Spicy Ramen Bowl', price: 13.5, tag: 'Hot' },
  { id: 'tacos', name: 'Crispy Street Tacos (2)', price: 6.5, tag: 'Fast' },
  { id: 'boba', name: 'Brown Sugar Boba', price: 4.5, tag: 'Drink' },
  { id: 'dumplings', name: 'Crispy Veggie Dumplings', price: 5.5, tag: 'Share' },
  { id: 'cookie', name: 'Matcha Choco Cookie', price: 3.5, tag: 'Sweet' },
];

const DEMO_SWATCHES = [
  { hex: '#f5efe2', name: 'Clay Cream' },
  { hex: '#e03c31', name: 'Arcade Red' },
  { hex: '#2563eb', name: 'Cobalt Pop' },
  { hex: '#22c55e', name: 'Mint Signal' },
  { hex: '#a855f7', name: 'Neon Violet' },
  { hex: '#38bdf8', name: 'CRT Cyan' },
];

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

function formatAgo(ts) {
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diff < 1) return 'now';
  if (diff < 60) return `${diff}m`;
  const hrs = Math.floor(diff / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export default function ThreadSplitModal({
  thread,
  allThreads = [],
  lanes,
  pins,
  harnesses = [],
  approvals = [],
  audit = [],
  skills = [],
  user,
  voiceOn = false,
  strangerActive = false,
  aiEngines = [],
  onClose,
  onOpenMultiPane,
  onToggleVoice,
  onToggleStranger,
  onOpenProGate,
  onOpenProfile,
  onMoveLane,
  onTogglePinThread,
  onToggleStar,
  onToggleState,
  onMarkResolution,
  onPostReply,
  onRunComputer,
  onAskTabAi,
  onOpenAiSettings,
  onSelectHandle,
  onComputerLifecycle,
  onUpdatePermissions,
  onComputerControl,
  onComputerAction,
  onHandoffComputer,
  onDecideApproval,
  onRunSkill,
  onDeleteMessage,
  onToggleReaction,
  onDropPin,
}) {
  const [replyBody, setReplyBody] = useState('');
  const [cmdInput, setCmdInput] = useState('');
  const [barMode, setBarMode] = useState('ai'); // 'ai' | 'tool'
  const [aiReply, setAiReply] = useState(null);
  const [activePinId, setActivePinId] = useState(null);
  const [busy, setBusy] = useState(false);

  // 4-tab Computer Workbench state
  const [workbenchTab, setWorkbenchTab] = useState('browser'); // 'browser' | 'files' | 'shell' | 'audit'
  const [browserSubView, setBrowserSubView] = useState('live'); // 'live' | 'pins'
  const [urlInput, setUrlInput] = useState('');

  // Files state
  const [selectedFile, setSelectedFile] = useState('');
  const [fileDraft, setFileDraft] = useState('');
  const [newFileName, setNewFileName] = useState('');

  // Interactive demo box state (DoorDash cart, Moodboard hex copy, Study checklist)
  const [cartIds, setCartIds] = useState(['ramen', 'tacos', 'boba']);
  const [pendingAction, setPendingAction] = useState('');
  const [orderCopied, setOrderCopied] = useState('');
  const runAction = async (key, fn) => {
    if (pendingAction) return;
    setPendingAction(key);
    try {
      await fn();
    } catch {
      // the parent already reported the failure
    } finally {
      setPendingAction('');
    }
  };
  const [copiedHex, setCopiedHex] = useState('');
  const [studyDone, setStudyDone] = useState(['s1', 's2']);

  // Shell & Handoff state
  const [shellInput, setShellInput] = useState('ls');
  const [shellActor, setShellActor] = useState('owner'); // 'owner' | 'agent'
  const [shellOutput, setShellOutput] = useState('');
  const [terminalOutput, setTerminalOutput] = useState('');
  const [handoffTarget, setHandoffTarget] = useState('');
  const [handoffNote, setHandoffNote] = useState('');
  const [selectedSkillId, setSelectedSkillId] = useState('');

  const fileNames = useMemo(() => Object.keys(thread?.files || {}).sort(), [thread?.files]);

  const peerComputers = useMemo(
    () => allThreads.filter((t) => thread && t.id !== thread.id),
    [allThreads, thread]
  );

  useEffect(() => {
    if (!thread) return;
    setUrlInput(thread.browser?.url || thread.contextUrl || 'https://example.com');
    document.getElementById('card-meta-popover')?.hidePopover?.();
    setAiReply(null);
    setWorkbenchTab(thread.specimenId === 'terminal-tab' ? 'shell' : 'browser');
    const firstFile = Object.keys(thread.files || {}).sort()[0] || '';
    setSelectedFile((prev) => (prev && thread.files?.[prev] !== undefined ? prev : firstFile));
    setFileDraft((prev) => {
      const targetKey = selectedFile && thread.files?.[selectedFile] !== undefined ? selectedFile : firstFile;
      return targetKey ? thread.files?.[targetKey] || '' : prev;
    });
  }, [thread?.id, thread?.browser?.url]);

  useEffect(() => {
    if (!thread || !selectedFile) return;
    if (thread.files && selectedFile in thread.files) {
      setFileDraft(thread.files[selectedFile]);
    }
  }, [selectedFile, thread?.files]);

  useEffect(() => {
    if (!handoffTarget && peerComputers.length > 0) {
      setHandoffTarget(peerComputers[0].id);
    }
  }, [peerComputers, handoffTarget]);

  useEffect(() => {
    if (!selectedSkillId && skills.length > 0) {
      setSelectedSkillId(skills[0].id);
    }
  }, [skills, selectedSkillId]);

  if (!thread) return null;

  const activeUrl = thread.browser?.url || thread.contextUrl || '';
  const youtubeId = extractYouTubeId(activeUrl);
  const threadPins = pins.filter((p) => p.threadId === thread.id);
  const isStarred = user && thread.starredBy?.includes(user.id);
  const computerState = thread.computerState || 'running';
  const control = thread.control || { holder: 'bot', heldBy: null };
  const perms = {
    enabled: true,
    browser: true,
    files: true,
    shell: true,
    requireApprovalForShell: true,
    ...(thread.permissions || {}),
  };
  const pendingApprovals = approvals.filter(
    (a) => a.threadId === thread.id && a.status === 'waiting'
  );
  const computerAudit = audit
    .filter((a) => a.threadId === thread.id || a.computerId === thread.computerId)
    .slice(0, 25);

  const handleSubmitReply = async (e) => {
    e.preventDefault();
    if (!replyBody.trim()) return;
    setBusy(true);
    try {
      await onPostReply(thread.id, replyBody.trim());
      setReplyBody('');
    } catch {
      // The parent showed the error; the draft stays so it can be sent again.
    } finally {
      setBusy(false);
    }
  };

  const runBarQuery = async (text) => {
    const clean = text.trim();
    if (!clean) return;
    setBusy(true);
    try {
      if (barMode === 'ai' && onAskTabAi) {
        const res = await onAskTabAi(thread.id, clean, terminalOutput);
        if (res) {
          setAiReply({
            question: clean,
            answer: res.answer || res.reply,
            mode: res.mode,
            provider: res.provider,
            model: res.model,
            worker: res.worker || null,
            trace: res.trace || null,
            needsKey: Boolean(res.needsKey),
          });
        }
      } else if (onRunComputer) {
        await onRunComputer(thread.id, clean);
      }
      setCmdInput('');
    } catch {
      // The parent showed the error; the command stays in the bar.
    } finally {
      setBusy(false);
    }
  };

  const handleRunCommand = async (e) => {
    e.preventDefault();
    await runBarQuery(cmdInput);
  };

  const handleQuickPrompt = async (cmd) => {
    await runBarQuery(cmd);
  };

  const handleNavigate = async (e) => {
    e.preventDefault();
    if (!urlInput.trim() || !onComputerAction) return;
    setBusy(true);
    try {
      await onComputerAction(thread.id, 'navigate', { url: urlInput.trim() }, 'owner');
    } finally {
      setBusy(false);
    }
  };

  const handleSnapshot = async () => {
    if (!onComputerAction) return;
    setBusy(true);
    try {
      await onComputerAction(thread.id, 'snapshot', {}, 'owner');
    } finally {
      setBusy(false);
    }
  };

  const handleClickRef = async (ref) => {
    if (!onComputerAction) return;
    setBusy(true);
    try {
      await onComputerAction(thread.id, 'click', { ref }, 'owner');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveFile = async () => {
    if (!selectedFile || !onComputerAction) return;
    setBusy(true);
    try {
      await onComputerAction(
        thread.id,
        'files_write',
        { path: selectedFile, contents: fileDraft },
        'owner'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCreateNewFile = async (e) => {
    e.preventDefault();
    const clean = newFileName.trim().replace(/^\/+/, '');
    if (!clean || !onComputerAction) return;
    setBusy(true);
    try {
      await onComputerAction(
        thread.id,
        'files_write',
        { path: clean, contents: `# ${clean}\n\nCreated in ${thread.computerId} workspace.\n` },
        'owner'
      );
      setSelectedFile(clean);
      setNewFileName('');
    } finally {
      setBusy(false);
    }
  };

  const handleRunShell = async (e) => {
    e.preventDefault();
    if (!shellInput.trim() || !onComputerAction) return;
    setBusy(true);
    try {
      const res = await onComputerAction(
        thread.id,
        'exec',
        { command: shellInput.trim() },
        shellActor
      );
      if (res?.waiting) {
        setShellOutput(
          `PAUSED BY POLICY GATE (${res.approval?.id})\n${res.approval?.reason}\nReview in the approval bar above.`
        );
      } else if (res?.result) {
        const out = [res.result.stdout, res.result.stderr].filter(Boolean).join('\n');
        setShellOutput(`$ ${shellInput.trim()}\n${out || '(exit 0)'}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleHandoff = async (e) => {
    e.preventDefault();
    if (!handoffTarget || !onHandoffComputer) return;
    setBusy(true);
    try {
      await onHandoffComputer(thread.id, {
        toThreadId: handoffTarget,
        note: handoffNote.trim() || `Handed off live context from ${thread.computerId}`,
        includeFiles: true,
      });
      setHandoffNote('');
    } finally {
      setBusy(false);
    }
  };

  const handleRunSelectedSkill = async () => {
    if (!selectedSkillId || !onRunSkill) return;
    setBusy(true);
    try {
      await onRunSkill(thread.id, selectedSkillId);
    } finally {
      setBusy(false);
    }
  };

  return (
    <NativeDialog label={thread.title} onClose={onClose}>
      <div className="split-shell">
        {/* SINGLE CALM WORKSTATION HEADER */}
        <header className="split-topbar">
          <div className="split-topbar__id">
            <span className="pad-vm-badge">
              <i
                className={`pad-vm-dot ${
                  computerState === 'stopped'
                    ? 'pad-vm-dot--stopped'
                    : control.holder === 'human' || pendingApprovals.length > 0
                      ? 'pad-vm-dot--warn'
                      : 'pad-vm-dot--running'
                }`}
              />
              {thread.computerId || 'VM-01'}
            </span>
            <h2 className="split-topbar__title">{thread.title}</h2>
            <span className="mono-tag">{thread.harnessId || 'open-hop-native'}</span>
          </div>

          <div className="split-topbar__controls">
            {onComputerControl && (
              <button
                type="button"
                className={`btn btn-sm ${control.holder === 'human' ? 'btn-warn' : 'btn-ink'}`}
                disabled={busy}
                onClick={() =>
                  onComputerControl(thread.id, control.holder === 'human' ? 'release' : 'take')
                }
                title={
                  control.holder === 'human'
                    ? 'Release manual control back to the autonomous agent'
                    : 'Take manual control — pauses autonomous agent actions'
                }
              >
                {control.holder === 'human' ? <Bot size={13} /> : <Hand size={13} />}
                {control.holder === 'human' ? 'Release to Bot' : 'Take Wheel'}
              </button>
            )}

            {onComputerLifecycle && (
              <div className="segmented-mini" role="group" aria-label="Computer lifecycle">
                <button
                  type="button"
                  className="segmented-mini__btn"
                  disabled={busy}
                  onClick={() =>
                    onComputerLifecycle(thread.id, computerState === 'running' ? 'stop' : 'start')
                  }
                  title={computerState === 'running' ? 'Stop computer' : 'Start computer'}
                >
                  {computerState === 'running' ? <Square size={12} /> : <Play size={12} />}
                  <span>{computerState === 'running' ? 'Stop' : 'Start'}</span>
                </button>
                <button
                  type="button"
                  className="segmented-mini__btn"
                  disabled={busy}
                  onClick={() => onComputerLifecycle(thread.id, 'reset')}
                  title="Reset browser profile and workspace files"
                >
                  <RotateCcw size={12} />
                </button>
              </div>
            )}

            {onOpenMultiPane && (
              <button
                type="button"
                className="btn btn-sm btn-ink"
                onClick={() => onOpenMultiPane(thread.id)}
                title="Open this board as a bank of up to 15 live panes"
              >
                <Layers size={13} /> Split view
              </button>
            )}

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="btn btn-sm"
                popoverTarget="card-meta-popover"
                title="Card lane, pin, star & resolution"
              >
                <SlidersHorizontal size={13} />
              </button>

              <div id="card-meta-popover" popover="auto" className="pad-popover" style={{ width: 236 }}>
                <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
                  <span className="brand-eyebrow">Computer card details</span>
                  <select
                    aria-label="Move computer to lane"
                    className="field-select"
                    style={{ minHeight: '34px', fontSize: 'var(--fs-sm)' }}
                    value={thread.laneId}
                    disabled={!user}
                    onChange={(e) => onMoveLane(thread.id, e.target.value)}
                  >
                    {lanes.map((lane) => (
                      <option key={lane.id} value={lane.id}>
                        Lane: {lane.title}
                      </option>
                    ))}
                  </select>
                  <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={!user || pendingAction === 'pin'}
                      aria-busy={pendingAction === 'pin'}
                      aria-pressed={thread.pinned}
                      onClick={() => runAction('pin', () => onTogglePinThread(thread.id, !thread.pinned))}
                    >
                      <Pin size={12} /> {thread.pinned ? 'Pinned' : 'Pin'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={!user || pendingAction === 'star'}
                      aria-busy={pendingAction === 'star'}
                      aria-pressed={Boolean(isStarred)}
                      onClick={() => runAction('star', () => onToggleStar(thread.id))}
                    >
                      <Star size={12} /> {thread.starredBy?.length || 0}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={!user || pendingAction === 'state'}
                      aria-busy={pendingAction === 'state'}
                      onClick={() => runAction('state', () => onToggleState(thread.id, thread.state === 'OPEN' ? 'RESOLVED' : 'OPEN'))}
                    >
                      <CheckCircle2 size={12} /> {thread.state === 'OPEN' ? 'Resolve' : 'Reopen'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

          </div>

          <button type="button" className="btn btn-sm split-topbar__close" onClick={onClose} aria-label="Close computer sheet">
            <X size={15} />
          </button>
        </header>

        {/* FAIL-CLOSED APPROVAL GATE BANNER (only shown when human sign-off is required) */}
        {pendingApprovals.length > 0 && (
          <div className="approval-banner" role="alert">
            {pendingApprovals.map((apr) => (
              <div key={apr.id} className="approval-banner__row">
                <div className="approval-banner__info">
                  <span className="mono-tag mono-tag--warn">
                    <ShieldAlert size={12} /> APPROVAL GATE · {apr.action}
                  </span>
                  <strong>{apr.reason}</strong>
                  <code>{apr.argsPreview}</code>
                </div>
                <div className="approval-banner__actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={busy}
                    onClick={() => onDecideApproval?.(apr.id, 'allow_once')}
                  >
                    Allow Once
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={busy}
                    onClick={() => onDecideApproval?.(apr.id, 'allow_conversation')}
                  >
                    Allow Session
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={busy}
                    onClick={() => onDecideApproval?.(apr.id, 'done_by_human')}
                  >
                    Done by Human
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={busy}
                    onClick={() => onDecideApproval?.(apr.id, 'deny')}
                  >
                    Deny
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="split-body">
          {/* LEFT PANE: 4-TAB OPENBOT COMPUTER WORKBENCH + DOCKED AGENT COMMAND BAR */}
          <div className="workbench-pane">
            <div
              className="workbench-tabs"
              role="tablist"
              aria-label="Computer workbench"
              onKeyDown={(e) => {
                const tabs = [...e.currentTarget.querySelectorAll('[role="tab"]')];
                const i = tabs.indexOf(document.activeElement);
                if (i < 0) return;
                const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
                if (next === undefined) return;
                e.preventDefault();
                const t = tabs[(next + tabs.length) % tabs.length];
                t.focus();
                t.click();
              }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={workbenchTab === 'browser'}
                tabIndex={workbenchTab === 'browser' ? 0 : -1}
                className={`workbench-tab ${workbenchTab === 'browser' ? 'workbench-tab--active' : ''}`}
                onClick={() => setWorkbenchTab('browser')}
              >
                <Globe size={13} /> Browser
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workbenchTab === 'files'}
                tabIndex={workbenchTab === 'files' ? 0 : -1}
                className={`workbench-tab ${workbenchTab === 'files' ? 'workbench-tab--active' : ''}`}
                onClick={() => setWorkbenchTab('files')}
              >
                <FolderOpen size={13} /> Files ({fileNames.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workbenchTab === 'shell'}
                tabIndex={workbenchTab === 'shell' ? 0 : -1}
                className={`workbench-tab ${workbenchTab === 'shell' ? 'workbench-tab--active' : ''}`}
                onClick={() => setWorkbenchTab('shell')}
              >
                <Terminal size={13} /> Shell &amp; Policy
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workbenchTab === 'audit'}
                tabIndex={workbenchTab === 'audit' ? 0 : -1}
                className={`workbench-tab ${workbenchTab === 'audit' ? 'workbench-tab--active' : ''}`}
                onClick={() => setWorkbenchTab('audit')}
              >
                <ClipboardList size={13} /> Audit ({computerAudit.length})
              </button>
            </div>

            {/* TAB 1: LIVE BROWSER ENGINE + SPATIAL PINS */}
            {workbenchTab === 'browser' && (
              <div className="workbench-content">
                <form className="wb-urlbar" onSubmit={handleNavigate}>
                  <input
                    className="field-input wb-urlbar__input"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com"
                    aria-label="Browser URL"
                  />
                  <button type="submit" className="btn btn-sm btn-primary" disabled={busy || !perms.browser}>
                    Go
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={busy || !perms.browser}
                    onClick={handleSnapshot}
                    title="Capture live DOM snapshot"
                  >
                    <RefreshCw size={12} /> Snapshot
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${browserSubView === 'pins' ? 'btn-ink' : ''}`}
                    onClick={() => setBrowserSubView((v) => (v === 'live' ? 'pins' : 'live'))}
                  >
                    <MapPin size={12} /> {browserSubView === 'live' ? `Pins (${threadPins.length})` : 'Live DOM'}
                  </button>
                </form>

                {browserSubView === 'pins' ? (
                  <ContextStage
                    thread={thread}
                    pins={threadPins}
                    activePinId={activePinId}
                    onSelectPin={setActivePinId}
                    onDropPin={onDropPin}
                    canDropPin={true}
                  />
                ) : (
                  <div className="browser-viewport">
                    <div className="browser-viewport__meta">
                      <div>
                        <strong className="browser-viewport__title">
                          {thread.browser?.title || thread.title}
                        </strong>
                        <span className="browser-viewport__url">
                          {activeUrl}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}>
                        {activeUrl.startsWith('http') && (
                          <a
                            href={activeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-sm"
                            title="Open site in a new browser tab"
                          >
                            <ExternalLink size={12} /> Open
                          </a>
                        )}
                        <span className="mono-tag">HTTP {thread.browser?.statusCode || 200}</span>
                        <span className="mono-tag mono-tag--cobalt">
                          SNAP #{thread.browser?.snapshotId || 1}
                        </span>
                      </div>
                    </div>

                    {youtubeId && (
                      <div className="yt-embed-shell">
                        <iframe
                          className="yt-embed-frame"
                          credentialless=""
                          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`}
                          title={thread.browser?.title || thread.title || 'YouTube player'}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    )}

                    {/* INTERACTIVE DEMO STAGE 1: 10-YEAR-OLD TUTORIAL */}
                    {thread.specimenId === 'tutorial-guide' && (
                      <div className="demo-stage demo-stage--tutorial">
                        <div className="demo-stage__head">
                          <span className="mono-tag mono-tag--cobalt">Start here, super simple guide</span>
                          <span className="mono-tag mono-tag--sage">No sign-in needed</span>
                        </div>
                        <h3 className="demo-stage__title">Welcome to Open Hop, your live desk of playable boxes</h3>
                        <div className="demo-steps-grid">
                          <div className="demo-step-card">
                            <span className="demo-step-num">1</span>
                            <strong>Click &amp; drag any box</strong>
                            <p>Each box is its own mini-computer: watch YouTube, run terminal commands, pick lunch, or study.</p>
                          </div>
                          <div className="demo-step-card">
                            <span className="demo-step-num">2</span>
                            <strong>Ask the AI right inside</strong>
                            <p>Type anything in the Ask AI bar below. Our OpenMOSS + Muse + Grok AI crew sees what’s in this box.</p>
                          </div>
                          <div className="demo-step-card">
                            <span className="demo-step-num">3</span>
                            <strong>Hang out &amp; share Libraries</strong>
                            <p>Try Free Voice, Stranger 3+3 Mode (3 of your boxes + 3 of theirs), or build Public / Friends-Only Libraries.</p>
                          </div>
                        </div>
                        <div className="demo-action-row">
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => onToggleVoice?.()}>
                            <Mic size={13} /> {voiceOn ? 'Voice is ON' : 'Try Free Voice'}
                          </button>
                          <button type="button" className="btn btn-sm btn-ink" onClick={() => { onToggleStranger?.(); onClose(); }}>
                            <Shuffle size={13} /> {strangerActive ? 'Exit Stranger 3+3' : 'Try Stranger 3+3'}
                          </button>
                          <button type="button" className="btn btn-sm" onClick={() => { onOpenProfile?.(); onClose(); }}>
                            <User size={13} /> Open Profile &amp; Libraries
                          </button>
                        </div>
                      </div>
                    )}

                    {/* INTERACTIVE DEMO STAGE 2: HANGOUT VOICE + STRANGER 3+3 + FACETIME PRO */}
                    {(thread.specimenId === 'hangout-demo' || thread.specimenId === 'browser-rail') && (
                      <div className="demo-stage demo-stage--hangout">
                        <div className="demo-stage__head">
                          <span className="mono-tag mono-tag--sage">Free live voice + avatars</span>
                          <span className="mono-tag mono-tag--cobalt">Stranger 3+3</span>
                          <span className="mono-tag mono-tag--warn">FaceTime video, Pro</span>
                        </div>
                        <h3 className="demo-stage__title">Hang out on the same pad: talk, match 3+3, or preview Pro FaceTime</h3>
                        <div className="demo-roster">
                          {[
                            { handle: 'maya', role: 'Watching Lo-Fi YouTube', color: '#2563eb' },
                            { handle: 'devon', role: 'Running Live Terminal', color: '#15803d' },
                            { handle: 'aria', role: 'Curating Moodboard', color: '#a855f7' },
                          ].map((p) => (
                            <button
                              key={p.handle}
                              type="button"
                              className="demo-roster-card"
                              onClick={() => onSelectHandle?.(p.handle)}
                            >
                              <span className="avatar-dot" style={{ background: p.color }}>
                                {p.handle.slice(0, 2).toUpperCase()}
                              </span>
                              <div>
                                <strong>@{p.handle}</strong>
                                <span>{p.role}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                        <div className="demo-action-row">
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => onToggleVoice?.()}>
                            <Mic size={13} /> {voiceOn ? 'Leave Free Voice' : 'Join Free Voice'}
                          </button>
                          <button type="button" className="btn btn-sm btn-ink" onClick={() => { onToggleStranger?.(); onClose(); }}>
                            <Shuffle size={13} /> {strangerActive ? 'Leave Stranger 3+3' : 'Start Stranger 3+3'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* INTERACTIVE DEMO STAGE 3: GROUP LUNCH PICKER (example prices, external ordering handoff) */}
                    {thread.specimenId === 'doordash-utility' && (() => {
                      const picked = DEMO_FOOD_ITEMS.filter((it) => cartIds.includes(it.id));
                      const total = picked.reduce((s, it) => s + it.price, 0);
                      return (
                        <div className="demo-stage demo-stage--food">
                          <div className="demo-stage__head">
                            <span className="mono-tag mono-tag--cobalt"><Utensils size={11} /> Interactive group cart</span>
                            <span className="mono-tag mono-tag--sage">TOTAL ${total.toFixed(2)} · 2-WAY ${(total / 2).toFixed(2)} ea</span>
                          </div>
                          <h3 className="demo-stage__title">Tap items to add/remove from the group lunch cart</h3>
                          <div className="demo-food-grid">
                            {DEMO_FOOD_ITEMS.map((item) => {
                              const on = cartIds.includes(item.id);
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  className={`demo-food-btn ${on ? 'demo-food-btn--on' : ''}`}
                                  aria-pressed={on}
                                  onClick={() =>
                                    setCartIds((prev) =>
                                      prev.includes(item.id)
                                        ? prev.filter((x) => x !== item.id)
                                        : [...prev, item.id]
                                    )
                                  }
                                >
                                  <span>{on ? '✓ ' : '+ '}{item.name}</span>
                                  <strong>${item.price.toFixed(2)}</strong>
                                </button>
                              );
                            })}
                          </div>
                          <div className="demo-action-row">
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              disabled={busy}
                              onClick={() => handleQuickPrompt(`Our cart total is $${total.toFixed(2)}. Give us a tasty combo under $20 for 2 people.`)}
                            >
                              <Sparkles size={13} /> Ask AI: Keep it under $20
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm"
                              disabled={!picked.length}
                              onClick={async () => {
                                const lines = picked.map((it) => `${it.name}: $${it.price.toFixed(2)}`);
                                const text = `Group lunch order\n${lines.join('\n')}\nTotal $${total.toFixed(2)}, $${(total / 2).toFixed(2)} each for 2`;
                                try {
                                  await navigator.clipboard.writeText(text);
                                  setOrderCopied('copied');
                                } catch {
                                  setOrderCopied('blocked');
                                }
                                window.open('https://www.doordash.com/', '_blank', 'noopener,noreferrer');
                              }}
                            >
                              Copy order and open DoorDash
                            </button>
                          </div>
                          <p className="form-status form-status--ok" role="status">
                            {orderCopied === 'copied'
                              ? 'Order copied. Paste it into your DoorDash cart or group chat.'
                              : orderCopied === 'blocked'
                                ? 'Copying is blocked in this browser. The list above is your order.'
                                : 'Example prices. Ordering happens on DoorDash.'}
                          </p>
                        </div>
                      );
                    })()}

                    {/* INTERACTIVE DEMO STAGE 4: 90s CLAY & ARCADE MOODBOARD */}
                    {(thread.specimenId === 'inspo-board' || thread.specimenId === 'token-sheet') && (
                      <div className="demo-stage demo-stage--inspo">
                        <div className="demo-stage__head">
                          <span className="mono-tag mono-tag--cobalt"><Palette size={11} /> 90s clay × dark arcade</span>
                          {copiedHex && <span className="mono-tag mono-tag--sage">COPIED {copiedHex}</span>}
                        </div>
                        <h3 className="demo-stage__title">Tap any swatch to copy its color hex</h3>
                        <div className="demo-swatch-grid">
                          {DEMO_SWATCHES.map((sw) => (
                            <button
                              key={sw.hex}
                              type="button"
                              className="demo-swatch-card"
                              onClick={() => {
                                navigator.clipboard?.writeText(sw.hex).catch(() => {});
                                setCopiedHex(sw.hex);
                              }}
                            >
                              <span className="demo-swatch-chip" style={{ background: sw.hex }} />
                              <strong>{sw.name}</strong>
                              <code>{sw.hex}</code>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* INTERACTIVE DEMO STAGE 5: 10-SECOND STUDY COACH */}
                    {thread.specimenId === 'study-coach' && (
                      <div className="demo-stage demo-stage--study">
                        <div className="demo-stage__head">
                          <span className="mono-tag mono-tag--cobalt"><BookOpen size={11} /> Study utility</span>
                          <span className="mono-tag mono-tag--sage">{studyDone.length}/3 DONE</span>
                        </div>
                        <h3 className="demo-stage__title">Quick 15-Minute Homework Sprint</h3>
                        <div className="demo-check-grid">
                          {[
                            { id: 's1', label: '1. Skim the main headings (5 mins)' },
                            { id: 's2', label: '2. Write 3 bullet points in your own words' },
                            { id: 's3', label: '3. Hit “Quiz Me” below to test what stuck' },
                          ].map((task) => {
                            const done = studyDone.includes(task.id);
                            return (
                              <button
                                key={task.id}
                                type="button"
                                className={`demo-check-btn ${done ? 'demo-check-btn--done' : ''}`}
                                onClick={() =>
                                  setStudyDone((prev) =>
                                    prev.includes(task.id)
                                      ? prev.filter((x) => x !== task.id)
                                      : [...prev, task.id]
                                  )
                                }
                              >
                                <span className="demo-check-box">{done ? <Check size={12} /> : null}</span>
                                <span>{task.label}</span>
                              </button>
                            );
                          })}
                        </div>
                        <div className="demo-action-row">
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            disabled={busy}
                            onClick={() => handleQuickPrompt('Quiz me with 1 fun question on how the internet works, like I am 14!')}
                          >
                            <Sparkles size={13} /> Quiz Me Now
                          </button>
                        </div>
                      </div>
                    )}

                    {/* INTERACTIVE DEMO STAGE 6: OPEN-SOURCE AI CREW (OPENMOSS + MUSE + GROK/OLLAMA) */}
                    {thread.specimenId === 'ai-orchestrator' && (
                      <div className="demo-stage demo-stage--ai">
                        <div className="demo-stage__head">
                          <span className="mono-tag mono-tag--cobalt"><Cpu size={11} /> Open-source multi-agent crew</span>
                          <span className="mono-tag mono-tag--sage">Local + free cloud ready</span>
                        </div>
                        <h3 className="demo-stage__title">OpenMOSS Planner → Muse Executor → Grok / Ollama Reviewer</h3>
                        <div className="demo-pipe-cards">
                          <div><strong>1. Planner</strong><span>OpenMOSS pattern picks the best specialist worker for your box.</span></div>
                          <div><strong>2. Executor</strong><span>Muse local-first router runs Local Ollama or free Groq / Grok / OpenRouter.</span></div>
                          <div><strong>3. Reviewer</strong><span>Grokbot safety &amp; clarity check keeps answers crisp and teen-friendly.</span></div>
                        </div>
                        <div className="demo-engines-row">
                          {(aiEngines.length
                            ? aiEngines
                            : [
                                { id: 'ollama', label: 'Local Ollama', freeTier: true, configured: false },
                                { id: 'groq', label: 'Groq Free Llama 3.3', freeTier: true, configured: false },
                                { id: 'xai', label: 'xAI Grok', freeTier: false, configured: false },
                                { id: 'openrouter', label: 'OpenRouter :free', freeTier: true, configured: false },
                              ]
                          ).map((eng) => (
                            <span key={eng.id} className={`mono-tag ${eng.configured ? 'mono-tag--sage' : ''}`}>
                              {eng.configured ? '● ' : '○ '}{eng.label}
                            </span>
                          ))}
                        </div>
                        <div className="demo-action-row">
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            disabled={busy}
                            onClick={() => handleQuickPrompt('Show me how the OpenMOSS, Muse, and Grokbot workers help me build a cool project.')}
                          >
                            <Sparkles size={13} /> Run AI Crew Demo
                          </button>
                          {onOpenAiSettings && (
                            <button type="button" className="btn btn-sm" onClick={onOpenAiSettings}>
                              <KeyRound size={12} /> Connect Free Key / Local Ollama
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {thread.browser?.description && (
                      <p className="browser-viewport__desc">{thread.browser.description}</p>
                    )}

                    <div className="browser-viewport__section">
                      <span className="brand-eyebrow">
                        DOM REFS ({(thread.browser?.refs || []).length}) — CLICK TO INTERACT
                      </span>
                      <div className="dom-ref-grid">
                        {(thread.browser?.refs || []).length > 0 ? (
                          thread.browser.refs.slice(0, 18).map((item) => (
                            <button
                              key={item.ref}
                              type="button"
                              className="dom-ref-chip"
                              disabled={busy || !perms.browser}
                              onClick={() => handleClickRef(item.ref)}
                              title={item.href ? `Navigate to ${item.href}` : `Click [${item.ref}]`}
                            >
                              <code>[{item.ref}]</code>
                              <span>{item.label}</span>
                              <em>{item.role}</em>
                            </button>
                          ))
                        ) : (
                          <span className="browser-empty-hint">
                            Enter any public https:// URL above and click <strong>Go</strong> to inspect live DOM refs.
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="browser-viewport__section">
                      <span className="brand-eyebrow">Live page extract</span>
                      <pre className="browser-extract">
                        {thread.browser?.textPreview || 'No snapshot captured yet.'}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: WORKSPACE FILES */}
            {workbenchTab === 'files' && (
              <div className="workbench-content">
                <form className="files-newbar" onSubmit={handleCreateNewFile}>
                  <input
                    className="field-input"
                    style={{ minHeight: '34px', flex: 1 }}
                    placeholder="New file path (e.g., notes/audit.md)"
                    aria-label="New file path"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    disabled={busy || !perms.files}
                  />
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary"
                    disabled={busy || !perms.files || !newFileName.trim()}
                  >
                    <FilePlus2 size={13} /> New File
                  </button>
                </form>

                <div className="files-split">
                  <div className="files-list">
                    {fileNames.map((name) => (
                      <button
                        key={name}
                        type="button"
                        className={`file-row ${selectedFile === name ? 'file-row--active' : ''}`}
                        onClick={() => setSelectedFile(name)}
                      >
                        <span>{name}</span>
                        <code>{(thread.files?.[name] || '').length}B</code>
                      </button>
                    ))}
                    {fileNames.length === 0 && (
                      <span className="browser-empty-hint">No workspace files yet.</span>
                    )}
                  </div>

                  <div className="files-editor">
                    <div className="files-editor__head">
                      <code>{selectedFile || 'Select a file'}</code>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        disabled={busy || !perms.files || !selectedFile}
                        onClick={handleSaveFile}
                      >
                        <Save size={13} /> Save
                      </button>
                    </div>
                    <textarea
                      className="field-textarea files-editor__textarea"
                      value={fileDraft}
                      onChange={(e) => setFileDraft(e.target.value)}
                      disabled={!perms.files || !selectedFile}
                      placeholder="Workspace file contents…"
                    aria-label="File contents"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SHELL, POLICY, HARNESS, HANDOFF & SKILLS */}
            {workbenchTab === 'shell' && (
              <div className="workbench-content workbench-scroll">
                <RealTerminal
                  thread={thread}
                  disabled={busy || !perms.shell}
                  onOutputChange={setTerminalOutput}
                  onExecFallback={(cmd) => onComputerAction?.(thread.id, 'exec', { command: cmd }, shellActor)}
                />

                <div className="wb-card">
                  <div className="wb-card__head">
                    <span className="brand-eyebrow">POLICY GATE TESTER · {thread.computerId}</span>
                    <div className="segmented-mini">
                      <button
                        type="button"
                        className={`segmented-mini__btn ${shellActor === 'owner' ? 'segmented-mini__btn--active' : ''}`}
                        onClick={() => setShellActor('owner')}
                      >
                        Owner
                      </button>
                      <button
                        type="button"
                        className={`segmented-mini__btn ${shellActor === 'agent' ? 'segmented-mini__btn--active' : ''}`}
                        onClick={() => setShellActor('agent')}
                        title="Simulate autonomous agent call to test fail-closed approval gate"
                      >
                        Agent Gate
                      </button>
                    </div>
                  </div>
                  <form className="wb-urlbar" onSubmit={handleRunShell}>
                    <input
                      className="field-input wb-urlbar__input"
                      value={shellInput}
                      onChange={(e) => setShellInput(e.target.value)}
                      placeholder="ls, cat README.md, grep ..., echo ..., wc README.md"
                    aria-label="Shell command"
                      disabled={busy || !perms.shell}
                    />
                    <button type="submit" className="btn btn-sm btn-primary" disabled={busy || !perms.shell}>
                      Exec
                    </button>
                  </form>
                  <div className="vm-quick-chips">
                    {QUICK_SHELL.map((cmd) => (
                      <button
                        key={cmd}
                        type="button"
                        className="vm-quick-chip"
                        onClick={() => setShellInput(cmd)}
                      >
                        {cmd}
                      </button>
                    ))}
                  </div>
                  <pre className="shell-console">
                    {shellOutput || '$ Ready. Switch to "Agent Gate" and run "ls" to verify fail-closed approval.'}
                  </pre>
                </div>

                <div className="wb-card">
                  <div className="wb-card__head">
                    <span className="brand-eyebrow">Harness &amp; permissions</span>
                    <select
                      aria-label="Select agent harness"
                      className="field-select"
                      style={{ width: 'auto', minHeight: '32px', padding: 'var(--space-1) var(--space-4)', fontSize: 'var(--fs-xs)' }}
                      value={thread.harnessId || 'open-hop-native'}
                      disabled={busy}
                      onChange={(e) =>
                        onUpdatePermissions?.(thread.id, { harnessId: e.target.value })
                      }
                    >
                      {(harnesses.length
                        ? harnesses
                        : [{ id: 'open-hop-native', name: 'Open Hop Native' }]
                      ).map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="policy-grid">
                    {[
                      { key: 'enabled', label: 'Computer Enabled' },
                      { key: 'browser', label: 'Browser Engine' },
                      { key: 'files', label: 'Workspace Files' },
                      { key: 'shell', label: 'Sandboxed Shell' },
                      { key: 'requireApprovalForShell', label: 'Gate Agent Shell' },
                    ].map((item) => (
                      <label key={item.key} className="policy-toggle">
                        <input
                          type="checkbox"
                          checked={Boolean(perms[item.key])}
                          disabled={busy}
                          onChange={(e) =>
                            onUpdatePermissions?.(thread.id, { [item.key]: e.target.checked })
                          }
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="wb-card">
                  <span className="brand-eyebrow">
                    <ArrowRightLeft size={12} /> Computer-to-computer handoff
                  </span>
                  {peerComputers.length > 0 ? (
                    <form className="handoff-form" onSubmit={handleHandoff}>
                      <select
                        className="field-select"
                        style={{ minHeight: '34px', fontSize: 'var(--fs-sm)', width: 'auto' }}
                        value={handoffTarget}
                        onChange={(e) => setHandoffTarget(e.target.value)}
                      >
                        {peerComputers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.computerId} · {p.title.slice(0, 26)}
                          </option>
                        ))}
                      </select>
                      <input
                        className="field-input"
                        style={{ minHeight: '34px' }}
                        placeholder="Handoff note (syncs browser extract & file)…"
                    aria-label="Handoff note"
                        value={handoffNote}
                        onChange={(e) => setHandoffNote(e.target.value)}
                      />
                      <button type="submit" className="btn btn-sm btn-ink" disabled={busy}>
                        Handoff
                      </button>
                    </form>
                  ) : (
                    <span className="browser-empty-hint">Spawn a second computer on the pad to hand off context.</span>
                  )}
                </div>

                {skills.length > 0 && (
                  <div className="wb-card">
                    <span className="brand-eyebrow">
                      <Sparkles size={12} /> Replay learned skill
                    </span>
                    <div className="handoff-form">
                      <select
                        className="field-select"
                        style={{ minHeight: '34px', fontSize: 'var(--fs-sm)', flex: 1 }}
                        value={selectedSkillId}
                        onChange={(e) => setSelectedSkillId(e.target.value)}
                      >
                        {skills.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.steps?.length || 1} steps)
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn-sm btn-ink"
                        disabled={busy || !selectedSkillId}
                        onClick={handleRunSelectedSkill}
                      >
                        <Play size={12} /> Run Skill
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: APPEND-ONLY AUDIT LOG */}
            {workbenchTab === 'audit' && (
              <div className="workbench-content workbench-scroll">
                <div className="audit-list">
                  {computerAudit.map((entry) => (
                    <div key={entry.id} className="audit-row">
                      <div className="audit-row__top">
                        <code>{entry.action}</code>
                        <span
                          className={`mono-tag ${
                            entry.outcome === 'failed'
                              ? 'mono-tag--warn'
                              : entry.outcome === 'pending'
                                ? 'mono-tag--cobalt'
                                : 'mono-tag--sage'
                          }`}
                        >
                          {entry.outcome || 'succeeded'}
                        </span>
                      </div>
                      <p className="audit-row__detail">{entry.detail}</p>
                      <span className="audit-row__meta">
                        @{entry.actor} · {entry.computerId} · {formatAgo(entry.at)}
                      </span>
                    </div>
                  ))}
                  {computerAudit.length === 0 && (
                    <span className="browser-empty-hint">
                      Actions, policy changes, and handoffs on {thread.computerId} record here automatically.
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* SCREEN-AWARE AI RESPONSE CARD (shown when AI answered inside this tab) */}
            {aiReply && (
              <div className="ai-tab-reply" role="region" aria-label="Screen-aware AI response">
                <div className="ai-tab-reply__head">
                  <span className="mono-tag mono-tag--cobalt">
                    <Sparkles size={11} />{' '}
                    {aiReply.worker?.name
                      ? `${aiReply.worker.name} · ${(aiReply.provider || 'local').toUpperCase()}`
                      : aiReply.provider
                        ? `${aiReply.provider.toUpperCase()} · ${aiReply.model}`
                        : 'SCREEN-AWARE AI'}
                  </span>
                  <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
                    {(aiReply.mode === 'needs-key' || aiReply.needsKey) && onOpenAiSettings && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={onOpenAiSettings}
                      >
                        <KeyRound size={11} /> Add Free AI Key
                      </button>
                    )}
                    {aiReply.answer && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await onPostReply(
                              thread.id,
                              `[Screen-Aware AI · ${aiReply.worker?.name || aiReply.provider || 'local'}]\nQ: ${aiReply.question}\n\n${aiReply.answer}`
                            );
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        Pin to Thread
                      </button>
                    )}
                    <button
                      type="button"
                      className="pad-icon-close"
                      aria-label="Dismiss AI reply"
                      onClick={() => setAiReply(null)}
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>
                {Array.isArray(aiReply.trace) && aiReply.trace.length > 0 && (
                  <div className="ai-trace-strip">
                    {aiReply.trace.map((step) => (
                      <span key={step.stage} className="ai-trace-pill" title={step.note}>
                        <strong>{step.stage}</strong>: {step.pattern}
                      </span>
                    ))}
                  </div>
                )}
                <div className="ai-tab-reply__q">Q: {aiReply.question}</div>
                <div className="ai-tab-reply__body">{aiReply.answer}</div>
              </div>
            )}

            {/* DOCKED SCREEN-AWARE AI & AGENT COMMAND BAR */}
            <form className="vm-command-bar" onSubmit={handleRunCommand}>
              <div className="vm-command-bar__row">
                <div className="segmented-mini" role="group" aria-label="Tab command mode">
                  <button
                    type="button"
                    className={`segmented-mini__btn ${barMode === 'ai' ? 'segmented-mini__btn--active' : ''}`}
                    onClick={() => setBarMode('ai')}
                    title="Ask Screen-Aware AI about this YouTube video, webpage, files, or terminal"
                  >
                    <Sparkles size={11} /> Ask AI
                  </button>
                  <button
                    type="button"
                    className={`segmented-mini__btn ${barMode === 'tool' ? 'segmented-mini__btn--active' : ''}`}
                    onClick={() => setBarMode('tool')}
                    title="Run direct OpenBot browser/file/shell tool actions"
                  >
                    <Zap size={11} /> Tool
                  </button>
                </div>
                <input
                  className="vm-command-bar__input"
                  value={cmdInput}
                  onChange={(e) => setCmdInput(e.target.value)}
                  disabled={busy}
                  placeholder={
                    barMode === 'ai'
                      ? youtubeId
                        ? 'Ask AI about this YouTube video or brainstorm next steps…'
                        : `Ask Screen-Aware AI about ${thread.title} (sees URL, DOM, files & terminal)…`
                      : `Run tool on ${thread.computerId || 'VM-01'} (go to URL, snapshot, list files, run ls)…`
                  }
                />
                <button type="submit" className="btn btn-sm btn-primary" disabled={busy || !cmdInput.trim()}>
                  {busy ? 'Thinking…' : barMode === 'ai' ? 'Ask' : 'Run'}
                </button>
              </div>
              <div className="vm-quick-chips">
                {(barMode === 'ai'
                  ? youtubeId
                    ? QUICK_YT_PROMPTS
                    : QUICK_AI_PROMPTS
                  : QUICK_TOOL_PROMPTS
                ).map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    className="vm-quick-chip"
                    disabled={busy}
                    onClick={() => handleQuickPrompt(q.cmd)}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </form>
          </div>

          {/* RIGHT PANE: GROUP CO-PILOT THREAD */}
          <div className="thread-pane">
            <div className="thread-messages">
              <div className="thread-messages__head">
                <span className="brand-eyebrow">
                  GROUP THREAD · {thread.messages.length} {thread.messages.length === 1 ? 'NOTE' : 'NOTES'}
                  {threadPins.length > 0 ? ` · ${threadPins.length} PINS` : ''}
                </span>
                {activePinId && (
                  <button type="button" className="btn btn-sm" onClick={() => setActivePinId(null)}>
                    Clear pin
                  </button>
                )}
              </div>

              {thread.messages.map((msg) => {
                const isResolution = thread.resolutionId === msg.id;
                const isHighlightedPin = activePinId && msg.pinRef?.pinId === activePinId;
                return (
                  <article
                    key={msg.id}
                    className={`msg-bubble ${isResolution ? 'msg-bubble--resolved' : ''}`}
                    style={isHighlightedPin ? { outline: '2px solid var(--pop-cobalt)' } : undefined}
                  >
                    <div className="msg-head">
                      <div className="msg-author">
                        <button
                          type="button"
                          className="msg-author-btn"
                          onClick={() => msg.author?.handle && onSelectHandle?.(msg.author.handle)}
                          title={`Open @${msg.author?.handle}'s profile`}
                        >
                          <span className="avatar-dot" style={{ background: msg.author?.color || 'var(--color-ink)' }}>
                            {(msg.author?.handle || '?').slice(0, 2).toUpperCase()}
                          </span>
                          <span>@{msg.author?.handle}</span>
                        </button>
                        <span className="msg-meta">
                          {msg.author?.role} · {formatAgo(msg.createdAt)}
                        </span>
                      </div>
                      {isResolution && <span className="mono-tag mono-tag--sage">ACCEPTED</span>}
                    </div>

                    {msg.pinRef && (
                      <div style={{ marginBottom: 'var(--space-3)' }}>
                        <span className="mono-tag">
                          <MapPin size={11} /> {msg.pinRef.label} ({Math.round(msg.pinRef.x)}%, {Math.round(msg.pinRef.y)}%)
                        </span>
                      </div>
                    )}

                    <p className="msg-body">
                      <RichText text={msg.body} onSelectHandle={onSelectHandle} />
                    </p>

                    <div className="msg-actions">
                      {QUICK_REACTIONS.map((tag) => {
                        const reactors = msg.reactions?.[tag] || [];
                        const mine = user && reactors.includes(user.id);
                        return (
                          <button
                            key={tag}
                            type="button"
                            className={`react-pill ${mine ? 'react-pill--mine' : ''}`}
                            disabled={!user || pendingAction === `react-${msg.id}-${tag}`}
                            onClick={() => runAction(`react-${msg.id}-${tag}`, () => onToggleReaction(thread.id, msg.id, tag))}
                          >
                            {tag}
                            {reactors.length > 0 ? ` ${reactors.length}` : ''}
                          </button>
                        );
                      })}

                      {user && (
                        <>
                          <button
                            type="button"
                            className="react-pill"
                            disabled={pendingAction === `resolve-${msg.id}`}
                            onClick={() => runAction(`resolve-${msg.id}`, () => onMarkResolution(thread.id, isResolution ? null : msg.id))}
                            title="Mark as accepted decision"
                          >
                            <CheckCircle2 size={11} /> {isResolution ? 'Unmark' : 'Accept'}
                          </button>
                          <button
                            type="button"
                            className="react-pill"
                            disabled={pendingAction === `delete-${msg.id}`}
                            onClick={() => runAction(`delete-${msg.id}`, () => onDeleteMessage(thread.id, msg.id))}
                            title="Delete note"
                          >
                            <Trash2 size={11} />
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            <form className="composer" onSubmit={handleSubmitReply}>
              <label className="field-label" htmlFor="reply-box">
                {user ? `Posting as @${user.handle}` : 'Posting as @guest · claim your @handle anytime in Profiles'}
              </label>
              <textarea
                id="reply-box"
                className="field-textarea"
                style={{ minHeight: '64px' }}
                placeholder="Write a group note, @mention a friend, or save an idea…"
                    aria-label="Group note"
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                disabled={busy}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-ink btn-sm" disabled={busy || !replyBody.trim()}>
                  <Send size={13} /> Post Note
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </NativeDialog>
  );
}
