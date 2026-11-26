import React, { useState } from 'react';
import { CheckCircle2, Pin, Star, Trash2, X, Send, MapPin, Cpu, Zap } from 'lucide-react';
import ContextStage from './ContextStage';
import RichText from './RichText';

const QUICK_EMOJIS = ['✨', '👏', '🔥', '👀'];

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
  lanes,
  pins,
  user,
  onClose,
  onMoveLane,
  onTogglePinThread,
  onToggleStar,
  onToggleState,
  onMarkResolution,
  onPostReply,
  onRunComputer,
  onDeleteMessage,
  onToggleReaction,
  onDropPin,
}) {
  const [replyBody, setReplyBody] = useState('');
  const [cmdInput, setCmdInput] = useState('');
  const [activePinId, setActivePinId] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!thread) return null;
  const threadPins = pins.filter((p) => p.threadId === thread.id);
  const isStarred = user && thread.starredBy?.includes(user.id);

  const handleSubmit = async (e) => {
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
    if (!cmdInput.trim() || !user || !onRunComputer) return;
    setBusy(true);
    try {
      await onRunComputer(thread.id, cmdInput.trim());
      setCmdInput('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={thread.title} onClick={onClose}>
      <div className="split-shell" onClick={(e) => e.stopPropagation()}>
        <div className="split-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <span className="mono-tag mono-tag--cobalt">
              <Cpu size={12} /> {thread.computerId || 'VM-01'} · BROWSER ENGINE
            </span>
            <span className={`mono-tag ${thread.state === 'RESOLVED' ? 'mono-tag--sage' : ''}`}>
              {thread.state}
            </span>
            <strong style={{ fontSize: '1.05rem', letterSpacing: '-0.02em' }}>{thread.title}</strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <select
              aria-label="Move computer to lane"
              className="field-select"
              style={{ width: 'auto', minHeight: '36px', padding: '0.25rem 0.65rem', fontSize: '0.82rem' }}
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
            >
              <Pin size={14} /> {thread.pinned ? 'Pinned' : 'Pin'}
            </button>

            <button
              type="button"
              className="btn btn-sm"
              disabled={!user}
              aria-pressed={Boolean(isStarred)}
              onClick={() => onToggleStar(thread.id)}
            >
              <Star size={14} /> {thread.starredBy?.length || 0}
            </button>

            <button
              type="button"
              className="btn btn-sm"
              disabled={!user}
              onClick={() => onToggleState(thread.id, thread.state === 'OPEN' ? 'RESOLVED' : 'OPEN')}
            >
              <CheckCircle2 size={14} /> {thread.state === 'OPEN' ? 'Resolve' : 'Reopen'}
            </button>

            <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close computer sheet">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Agentic Computer Harness Command Bar (shared live with the group) */}
        <form className="vm-command-bar" onSubmit={handleRunCommand}>
          <span className="vm-command-bar__label">
            <Zap size={13} /> {thread.computerId || 'VM-01'} Harness
          </span>
          <input
            className="vm-command-bar__input"
            value={cmdInput}
            onChange={(e) => setCmdInput(e.target.value)}
            disabled={!user || busy}
            placeholder={
              user
                ? `Run any task, browser action, or tool inside ${thread.computerId || 'VM-01'} (live for group)…`
                : 'Pick a quick handle first to co-pilot this agentic computer…'
            }
          />
          <button type="submit" className="btn btn-sm btn-primary" disabled={!user || busy || !cmdInput.trim()}>
            Run Live
          </button>
        </form>

        <div className="split-body">
          <ContextStage
            thread={thread}
            pins={threadPins}
            activePinId={activePinId}
            onSelectPin={setActivePinId}
            onDropPin={onDropPin}
            canDropPin={Boolean(user)}
          />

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

            <form className="composer" onSubmit={handleSubmit}>
              <label className="field-label" htmlFor="reply-box">
                {user ? `Replying as @${user.handle} (use @handle to mention)` : 'Pick a handle at the top of the board to reply'}
              </label>
              <textarea
                id="reply-box"
                className="field-textarea"
                style={{ minHeight: '72px' }}
                placeholder={user ? 'Share a design critique, @mention someone, or log a decision…' : 'Sign in with a handle to join this open lane…'}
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
