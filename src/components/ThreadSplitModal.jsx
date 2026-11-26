import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pin,
  Star,
  Trash2,
  X,
  Send,
  MapPin,
  Cpu,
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
} from 'lucide-react';
import ContextStage from './ContextStage';
import RichText from './RichText';

const QUICK_EMOJIS = ['✨', '👏', '🔥', '👀'];

const QUICK_PROMPTS = [
  { label: 'Snapshot Page', cmd: 'snapshot this page' },
  { label: 'List Files', cmd: 'list workspace files' },
  { label: 'Fetch Example.com', cmd: 'go to https://example.com' },
  { label: 'Run Shell ls', cmd: 'run ls' },
];

const QUICK_SHELL = ['ls', 'pwd', 'cat README.md', 'uname', 'env'];

function formatAgo(ts) {
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diff < 1) return 'just now';
  if (diff < 60) return `${diff}m ago`;
  const hrs = Math.floor(diff / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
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
  const [activePinId, setActivePinId] = useState(null);
  const [busy, setBusy] = useState(false);

  // OpenBot 4-tab Computer Workbench state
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
  const [handoffTarget, setHandoffTarget] = useState('');
  const [handoffNote, setHandoffNote] = useState('');
  const [selectedSkillId, setSelectedSkillId] = useState('');

  const fileNames = useMemo(
    () => Object.keys(thread?.files || {}).sort(),
    [thread?.files]
  );

  const peerComputers = useMemo(
    () => allThreads.filter((t) => thread && t.id !== thread.id),
    [allThreads, thread]
  );

  useEffect(() => {
    if (!thread) return;
    setUrlInput(thread.browser?.url || thread.contextUrl || 'https://example.com');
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

  const handleRunCommand = async (e) => {
    e.preventDefault();
    if (!cmdInput.trim() || !onRunComputer) return;
    setBusy(true);
    try {
      await onRunComputer(thread.id, cmdInput.trim());
      setCmdInput('');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickPrompt = async (cmd) => {
    if (!onRunComputer) return;
    setBusy(true);
    try {
      await onRunComputer(thread.id, cmd);
    } finally {
      setBusy(false);
    }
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
          `⏸ PAUSED BY OPENBOT POLICY GATE (${res.approval?.id})\n${res.approval?.reason}\nApprove or deny in the banner above.`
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
        {/* TOPBAR: Computer Identity, OpenBot Lifecycle & Human/Bot Takeover */}
        <div className="split-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className={`mono-tag ${computerState === 'running' ? 'mono-tag--cobalt' : ''}`}>
              <Cpu size={12} /> {thread.computerId || 'VM-01'} · {computerState.toUpperCase()}
            </span>
            <span className={`mono-tag ${control.holder === 'human' ? 'mono-tag--warn' : 'mono-tag--sage'}`}>
              {control.holder === 'human' ? (
                <>
                  <Hand size={12} /> HUMAN WHEEL{control.heldBy ? ` (@${control.heldBy})` : ''}
                </>
              ) : (
                <>
                  <Bot size={12} /> BOT READY · {thread.harnessId || 'open-hop-native'}
                </>
              )}
            </span>
            <strong style={{ fontSize: '1.02rem', letterSpacing: '-0.02em' }}>{thread.title}</strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            {onComputerControl && (
              <button
                type="button"
                className={`btn btn-sm ${control.holder === 'human' ? 'btn-primary' : 'btn-ink'}`}
                disabled={busy}
                onClick={() =>
                  onComputerControl(thread.id, control.holder === 'human' ? 'release' : 'take')
                }
                title={
                  control.holder === 'human'
                    ? 'Release manual control back to the agent'
                    : 'Take the wheel — pauses autonomous agent actions while you drive'
                }
              >
                {control.holder === 'human' ? <Bot size={14} /> : <Hand size={14} />}
                {control.holder === 'human' ? 'Release to Bot' : 'Take Wheel'}
              </button>
            )}

            {onComputerLifecycle && (
              <>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={busy}
                  onClick={() =>
                    onComputerLifecycle(thread.id, computerState === 'running' ? 'stop' : 'start')
                  }
                  title={computerState === 'running' ? 'Stop this computer' : 'Start this computer'}
                >
                  {computerState === 'running' ? <Square size={13} /> : <Play size={13} />}
                  {computerState === 'running' ? 'Stop' : 'Start'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={busy}
                  onClick={() => onComputerLifecycle(thread.id, 'reset')}
                  title="Reset browser profile and workspace files"
                >
                  <RotateCcw size={13} /> Reset
                </button>
              </>
            )}

            <select
              aria-label="Move computer to lane"
              className="field-select"
              style={{ width: 'auto', minHeight: '34px', padding: '0.2rem 0.55rem', fontSize: '0.8rem' }}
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

            <button
              type="button"
              className="btn btn-sm"
              disabled={!user}
              aria-pressed={thread.pinned}
              onClick={() => onTogglePinThread(thread.id, !thread.pinned)}
              title="Pin computer"
            >
              <Pin size={13} />
            </button>

            <button
              type="button"
              className="btn btn-sm"
              disabled={!user}
              aria-pressed={Boolean(isStarred)}
              onClick={() => onToggleStar(thread.id)}
              title="Star computer"
            >
              <Star size={13} /> {thread.starredBy?.length || 0}
            </button>

            <button
              type="button"
              className="btn btn-sm"
              disabled={!user}
              onClick={() => onToggleState(thread.id, thread.state === 'OPEN' ? 'RESOLVED' : 'OPEN')}
            >
              <CheckCircle2 size={13} /> {thread.state === 'OPEN' ? 'Resolve' : 'Reopen'}
            </button>

            <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close computer sheet">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* FAIL-CLOSED OPENBOT APPROVAL GATE BANNER */}
        {pendingApprovals.length > 0 && (
          <div className="approval-banner" role="alert">
            {pendingApprovals.map((apr) => (
              <div key={apr.id} className="approval-banner__row">
                <div className="approval-banner__info">
                  <span className="mono-tag mono-tag--warn">
                    <ShieldAlert size={12} /> APPROVAL REQUIRED · {apr.action}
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

        {/* AGENT HARNESS COMMAND BAR (Zero-Friction Live Execution) */}
        <form className="vm-command-bar" onSubmit={handleRunCommand}>
          <span className="vm-command-bar__label">
            <Zap size={13} /> {thread.computerId || 'VM-01'} Agent
          </span>
          <input
            className="vm-command-bar__input"
            value={cmdInput}
            onChange={(e) => setCmdInput(e.target.value)}
            disabled={busy}
            placeholder={`Tell ${thread.computerId || 'VM-01'} to browse a URL, edit files, or run a shell command…`}
          />
          <button type="submit" className="btn btn-sm btn-primary" disabled={busy || !cmdInput.trim()}>
            {busy ? 'Running…' : 'Run Live'}
          </button>
          <div className="vm-quick-chips">
            {QUICK_PROMPTS.map((q) => (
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

        <div className="split-body">
          {/* LEFT PANE: 4-TAB OPENBOT COMPUTER WORKBENCH */}
          <div className="workbench-pane">
            <div className="workbench-tabs" role="tablist" aria-label="Computer workbench">
              <button
                type="button"
                role="tab"
                aria-selected={workbenchTab === 'browser'}
                className={`workbench-tab ${workbenchTab === 'browser' ? 'workbench-tab--active' : ''}`}
                onClick={() => setWorkbenchTab('browser')}
              >
                <Globe size={13} /> Browser Engine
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

            {/* TAB 1: LIVE BROWSER ENGINE + SPATIAL PINS STAGE */}
            {workbenchTab === 'browser' && (
              <div className="workbench-content">
                <form className="browser-urlbar" onSubmit={handleNavigate}>
                  <input
                    className="field-input browser-urlbar__input"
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
                    <RefreshCw size={13} /> Snapshot
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${browserSubView === 'pins' ? 'btn-ink' : ''}`}
                    onClick={() => setBrowserSubView((v) => (v === 'live' ? 'pins' : 'live'))}
                  >
                    <MapPin size={13} /> {browserSubView === 'live' ? `Spatial Pins (${threadPins.length})` : 'Live DOM'}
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
                          {thread.browser?.url || thread.contextUrl}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <span className="mono-tag">HTTP {thread.browser?.statusCode || 200}</span>
                        <span className="mono-tag mono-tag--cobalt">
                          SNAP #{thread.browser?.snapshotId || 1}
                        </span>
                        <span className="mono-tag">{thread.browser?.engine || 'open-hop-http-dom'}</span>
                      </div>
                    </div>

                    {thread.browser?.description && (
                      <p className="browser-viewport__desc">{thread.browser.description}</p>
                    )}

                    <div className="browser-viewport__section">
                      <span className="brand-eyebrow">
                        INTERACTIVE DOM REFS ({(thread.browser?.refs || []).length}) — CLICK TO NAVIGATE / INTERACT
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
                            Enter any public https:// URL above and click <strong>Go</strong> to fetch live DOM refs (SSRF-protected).
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="browser-viewport__section">
                      <span className="brand-eyebrow">LIVE PAGE EXTRACT</span>
                      <pre className="browser-extract">
                        {thread.browser?.textPreview || 'No snapshot text yet. Click Snapshot or Go.'}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: PER-COMPUTER SANDBOXED WORKSPACE FILES */}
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
                      <span className="browser-empty-hint">No files in workspace.</span>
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
                        <Save size={13} /> Save to {thread.computerId}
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

            {/* TAB 3: SANDBOXED SHELL, OPENBOT POLICY, HARNESS, HANDOFF & SKILLS */}
            {workbenchTab === 'shell' && (
              <div className="workbench-content workbench-scroll">
                {/* Sandboxed Shell */}
                <div className="wb-card">
                  <div className="wb-card__head">
                    <span className="brand-eyebrow">SANDBOXED SHELL · {thread.computerId}</span>
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      <button
                        type="button"
                        className={`vm-quick-chip ${shellActor === 'owner' ? 'vm-quick-chip--active' : ''}`}
                        onClick={() => setShellActor('owner')}
                      >
                        Run as Owner
                      </button>
                      <button
                        type="button"
                        className={`vm-quick-chip ${shellActor === 'agent' ? 'vm-quick-chip--active' : ''}`}
                        onClick={() => setShellActor('agent')}
                        title="Simulates an autonomous agent shell call (triggers approval gate if enabled)"
                      >
                        Test Agent Gate
                      </button>
                    </div>
                  </div>
                  <form className="browser-urlbar" onSubmit={handleRunShell}>
                    <input
                      className="field-input browser-urlbar__input"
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
                    {shellOutput || '$ Ready. Try "ls", "cat README.md", or switch to "Test Agent Gate" to trigger fail-closed approval.'}
                  </pre>
                </div>

                {/* OpenBot Per-Computer Permissions & Harness Selector */}
                <div className="wb-card">
                  <div className="wb-card__head">
                    <span className="brand-eyebrow">OPENBOT HARNESS &amp; PERMISSION POLICY</span>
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
                          {h.name} ({h.protocol || 'AG-UI'})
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
                      { key: 'requireApprovalForShell', label: 'Require Approval (Shell)' },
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

                {/* Bot-to-Bot / Computer-to-Computer Handoff */}
                <div className="wb-card">
                  <span className="brand-eyebrow">
                    <ArrowRightLeft size={12} /> BOT-TO-BOT COMPUTER HANDOFF
                  </span>
                  {peerComputers.length > 0 ? (
                    <form className="handoff-form" onSubmit={handleHandoff}>
                      <select
                        className="field-select"
                        style={{ minHeight: '34px', fontSize: '0.8rem' }}
                        value={handoffTarget}
                        onChange={(e) => setHandoffTarget(e.target.value)}
                      >
                        {peerComputers.map((p) => (
                          <option key={p.id} value={p.id}>
                            Target: {p.computerId} — {p.title}
                          </option>
                        ))}
                      </select>
                      <input
                        className="field-input"
                        style={{ minHeight: '34px' }}
                        placeholder="Handoff instruction (syncs browser extract & file)…"
                        value={handoffNote}
                        onChange={(e) => setHandoffNote(e.target.value)}
                      />
                      <button type="submit" className="btn btn-sm btn-primary" disabled={busy}>
                        Handoff Context
                      </button>
                    </form>
                  ) : (
                    <span className="browser-empty-hint">Spawn a second computer on the pad to hand off context.</span>
                  )}
                </div>

                {/* Run Learned Skill */}
                {skills.length > 0 && (
                  <div className="wb-card">
                    <span className="brand-eyebrow">
                      <Sparkles size={12} /> REPLAY LEARNED SKILL ON {thread.computerId}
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
                        <Play size={13} /> Run Skill
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: APPEND-ONLY OPENBOT AUDIT TRAIL */}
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
                      Audit entries will appear here as actions, permissions, and handoffs run on {thread.computerId}.
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT PANE: LIVE MULTIPLAYER GROUP THREAD */}
          <div className="thread-pane">
            <div className="thread-messages">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="brand-eyebrow">
                  {thread.messages.length} {thread.messages.length === 1 ? 'NOTE' : 'NOTES'} · {threadPins.length} PINS
                </span>
                {activePinId && (
                  <button type="button" className="btn btn-sm" onClick={() => setActivePinId(null)}>
                    Clear pin highlight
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
                    style={isHighlightedPin ? { outline: '3px solid var(--pop-cobalt)' } : undefined}
                  >
                    <div className="msg-head">
                      <div className="msg-author">
                        <span className="avatar-dot" style={{ background: msg.author?.color || '#090406' }}>
                          {(msg.author?.handle || '?').slice(0, 2).toUpperCase()}
                        </span>
                        <span>@{msg.author?.handle}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--color-muted)' }}>
                          {msg.author?.role} · {formatAgo(msg.createdAt)}
                        </span>
                      </div>
                      {isResolution && <span className="mono-tag mono-tag--sage">ACCEPTED</span>}
                    </div>

                    {msg.pinRef && (
                      <div style={{ marginBottom: '0.4rem' }}>
                        <span className="mono-tag">
                          <MapPin size={12} /> {msg.pinRef.label} ({Math.round(msg.pinRef.x)}%, {Math.round(msg.pinRef.y)}%)
                        </span>
                      </div>
                    )}

                    <p className="msg-body"><RichText text={msg.body} /></p>

                    <div className="msg-actions">
                      {QUICK_EMOJIS.map((emoji) => {
                        const reactors = msg.reactions?.[emoji] || [];
                        const mine = user && reactors.includes(user.id);
                        return (
                          <button
                            key={emoji}
                            type="button"
                            disabled={!user}
                            className={`react-pill ${mine ? 'react-pill--mine' : ''}`}
                            onClick={() => onToggleReaction(thread.id, msg.id, emoji)}
                          >
                            {emoji} {reactors.length > 0 ? reactors.length : ''}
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
                            <CheckCircle2 size={12} /> {isResolution ? 'Unmark' : 'Accept'}
                          </button>
                          <button
                            type="button"
                            className="react-pill"
                            onClick={() => onDeleteMessage(thread.id, msg.id)}
                            title="Delete note (auto-removes thread if last note)"
                          >
                            <Trash2 size={12} />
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
                {user
                  ? `Replying as @${user.handle} (use @handle to mention)`
                  : 'Pick a handle at the top of the pad to post group notes (Agent commands above work immediately!)'}
              </label>
              <textarea
                id="reply-box"
                className="field-textarea"
                style={{ minHeight: '72px' }}
                placeholder={
                  user
                    ? 'Share a design critique, @mention someone, or log a decision…'
                    : 'Sign in with a handle to post signed group notes…'
                }
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                disabled={!user || busy}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>
                  Saved via signed HttpOnly cookie + CSRF guard
                </span>
                <button type="submit" className="btn btn-primary btn-sm" disabled={!user || busy || !replyBody.trim()}>
                  <Send size={14} /> Post Reply
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
