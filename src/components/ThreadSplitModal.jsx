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
} from 'lucide-react';
import ContextStage from './ContextStage';
import RichText from './RichText';
import RealTerminal from './RealTerminal';

const QUICK_REACTIONS = ['+1', 'Seen', 'Ship'];

const QUICK_AI_PROMPTS = [
  { label: 'What’s on screen?', cmd: 'Summarize what is on this tab right now and give me 3 sharp next steps.' },
  { label: 'Review files', cmd: 'Review the workspace files in this tab and flag anything missing.' },
  { label: 'Explain terminal', cmd: 'Look at my recent terminal output and explain what happened or what to run next.' },
];

const QUICK_YT_PROMPTS = [
  { label: 'Video rundown', cmd: 'Based on this YouTube tab, give me a fast breakdown and questions to watch for.' },
  { label: 'Turn into notes', cmd: 'Draft structured study/builder notes I can save to this tab’s workspace.' },
  { label: 'Related angle', cmd: 'Give me 3 creative startup or build angles inspired by this video.' },
];

const QUICK_TOOL_PROMPTS = [
  { label: 'Snapshot', cmd: 'snapshot this page' },
  { label: 'List files', cmd: 'list workspace files' },
  { label: 'example.com', cmd: 'go to https://example.com' },
  { label: 'Shell ls', cmd: 'run ls' },
];

const QUICK_SHELL = ['ls', 'pwd', 'cat README.md', 'uname', 'env'];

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
  onClose,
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
  const [showMetaPop, setShowMetaPop] = useState(false);

  // 4-tab Computer Workbench state
  const [workbenchTab, setWorkbenchTab] = useState('browser'); // 'browser' | 'files' | 'shell' | 'audit'
  const [browserSubView, setBrowserSubView] = useState('live'); // 'live' | 'pins'
  const [urlInput, setUrlInput] = useState('');

  // Files state
  const [selectedFile, setSelectedFile] = useState('');
  const [fileDraft, setFileDraft] = useState('');
  const [newFileName, setNewFileName] = useState('');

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
    setShowMetaPop(false);
    setAiReply(null);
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
    if (!replyBody.trim() || !user) return;
    setBusy(true);
    try {
      await onPostReply(thread.id, replyBody.trim());
      setReplyBody('');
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
            answer: res.answer,
            mode: res.mode,
            provider: res.provider,
            model: res.model,
          });
        }
      } else if (onRunComputer) {
        await onRunComputer(thread.id, clean);
      }
      setCmdInput('');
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
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={thread.title} onClick={onClose}>
      <div className="split-shell" onClick={(e) => e.stopPropagation()}>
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

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="btn btn-sm"
                aria-expanded={showMetaPop}
                onClick={() => setShowMetaPop((v) => !v)}
                title="Card lane, pin, star & resolution"
              >
                <SlidersHorizontal size={13} />
              </button>

              {showMetaPop && (
                <div className="pad-popover" style={{ width: 236 }}>
                  <div style={{ display: 'grid', gap: '0.55rem' }}>
                    <span className="brand-eyebrow">COMPUTER CARD DETAILS</span>
                    <select
                      aria-label="Move computer to lane"
                      className="field-select"
                      style={{ minHeight: '34px', fontSize: '0.8rem' }}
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
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={!user}
                        aria-pressed={thread.pinned}
                        onClick={() => onTogglePinThread(thread.id, !thread.pinned)}
                      >
                        <Pin size={12} /> {thread.pinned ? 'Pinned' : 'Pin'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={!user}
                        aria-pressed={Boolean(isStarred)}
                        onClick={() => onToggleStar(thread.id)}
                      >
                        <Star size={12} /> {thread.starredBy?.length || 0}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={!user}
                        onClick={() => onToggleState(thread.id, thread.state === 'OPEN' ? 'RESOLVED' : 'OPEN')}
                      >
                        <CheckCircle2 size={12} /> {thread.state === 'OPEN' ? 'Resolve' : 'Reopen'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close computer sheet">
              <X size={15} />
            </button>
          </div>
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
            <div className="workbench-tabs" role="tablist" aria-label="Computer workbench">
              <button
                type="button"
                role="tab"
                aria-selected={workbenchTab === 'browser'}
                className={`workbench-tab ${workbenchTab === 'browser' ? 'workbench-tab--active' : ''}`}
                onClick={() => setWorkbenchTab('browser')}
              >
                <Globe size={13} /> Browser
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workbenchTab === 'files'}
                className={`workbench-tab ${workbenchTab === 'files' ? 'workbench-tab--active' : ''}`}
                onClick={() => setWorkbenchTab('files')}
              >
                <FolderOpen size={13} /> Files ({fileNames.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workbenchTab === 'shell'}
                className={`workbench-tab ${workbenchTab === 'shell' ? 'workbench-tab--active' : ''}`}
                onClick={() => setWorkbenchTab('shell')}
              >
                <Terminal size={13} /> Shell &amp; Policy
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workbenchTab === 'audit'}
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
                    canDropPin={Boolean(user)}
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
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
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
                          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`}
                          title={thread.browser?.title || thread.title || 'YouTube player'}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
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
                      <span className="brand-eyebrow">LIVE PAGE EXTRACT</span>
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
                    <span className="brand-eyebrow">HARNESS &amp; PERMISSIONS</span>
                    <select
                      aria-label="Select agent harness"
                      className="field-select"
                      style={{ width: 'auto', minHeight: '32px', padding: '0.15rem 0.55rem', fontSize: '0.78rem' }}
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
                    <ArrowRightLeft size={12} /> COMPUTER-TO-COMPUTER HANDOFF
                  </span>
                  {peerComputers.length > 0 ? (
                    <form className="handoff-form" onSubmit={handleHandoff}>
                      <select
                        className="field-select"
                        style={{ minHeight: '34px', fontSize: '0.8rem', width: 'auto' }}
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
                      <Sparkles size={12} /> REPLAY LEARNED SKILL
                    </span>
                    <div className="handoff-form">
                      <select
                        className="field-select"
                        style={{ minHeight: '34px', fontSize: '0.8rem', flex: 1 }}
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
                    {aiReply.provider
                      ? `${aiReply.provider.toUpperCase()} · ${aiReply.model}`
                      : 'SCREEN-AWARE AI'}
                  </span>
                  <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                    {aiReply.mode === 'needs-key' && onOpenAiSettings && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={onOpenAiSettings}
                      >
                        <KeyRound size={11} /> Add Free AI Key
                      </button>
                    )}
                    {user && aiReply.answer && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await onPostReply(
                              thread.id,
                              `[Screen-Aware AI · ${aiReply.provider || 'local'}]\nQ: ${aiReply.question}\n\n${aiReply.answer}`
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
                          <span className="avatar-dot" style={{ background: msg.author?.color || '#141210' }}>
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
                      <div style={{ marginBottom: '0.35rem' }}>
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
                            disabled={!user}
                            className={`react-pill ${mine ? 'react-pill--mine' : ''}`}
                            onClick={() => onToggleReaction(thread.id, msg.id, tag)}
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
                            onClick={() => onMarkResolution(thread.id, isResolution ? null : msg.id)}
                            title="Mark as accepted decision"
                          >
                            <CheckCircle2 size={11} /> {isResolution ? 'Unmark' : 'Accept'}
                          </button>
                          <button
                            type="button"
                            className="react-pill"
                            onClick={() => onDeleteMessage(thread.id, msg.id)}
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
                {user ? `Note as @${user.handle}` : 'Pick a handle in the top bar to post group notes'}
              </label>
              <textarea
                id="reply-box"
                className="field-textarea"
                style={{ minHeight: '64px' }}
                placeholder={
                  user
                    ? 'Leave a critique, @mention a teammate, or record a decision…'
                    : 'Agent commands on the left run immediately without sign-in…'
                }
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                disabled={!user || busy}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-ink btn-sm" disabled={!user || busy || !replyBody.trim()}>
                  <Send size={13} /> Post Note
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
