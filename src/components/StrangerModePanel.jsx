import React from 'react';
import {
  Shuffle,
  SkipForward,
  UserPlus,
  Mic,
  MicOff,
  Video,
  Crown,
  X,
  Users,
  Radio,
  Sparkles,
} from 'lucide-react';

/**
 * Interactive Hangout & Stranger Mode Dock:
 * - Free tier: Live avatars + WebRTC Voice + Stranger Mode (max 3 boards per person = 6 shared)
 * - Sample peer practice: Visibly labeled SAMPLE when solo testing
 * - Pro tier: Live circular WebRTC FaceTime Video Bubbles (cleanly gated until Pro launches)
 */
export default function StrangerModePanel({
  strangerActive,
  strangerStatus, // 'idle' | 'searching' | 'matched'
  strangerPeer, // { handle, color, vibe, isSample, boards: [...] }
  mySharedIds = [],
  allThreads = [],
  voiceOn = false,
  voiceMuted = false,
  voiceSpeaking = false,
  voicePeersCount = 0,
  onStartStranger,
  onMatchSampleBuddy,
  onSkipStranger,
  onAddStrangerToGroup,
  onLeaveStranger,
  onToggleBoardShare,
  onToggleVoice,
  onToggleMute,
  onClickProVideo,
  onSelectHandle,
}) {
  if (!strangerActive) return null;

  return (
    <div
      className="stranger-dock"
      data-overlay-ui="true"
      role="region"
      aria-label="Stranger Mode Live Hangout"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="stranger-dock__left">
        <span className="mono-tag mono-tag--cobalt">
          <Shuffle size={12} /> STRANGER MODE · MAX 3+3 BOARDS
        </span>

        {strangerStatus === 'searching' && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="stranger-dock__status" role="status" aria-live="polite">
              <Radio size={13} className="spin-soft" /> Searching live Open Hop pads…
            </span>
            {onMatchSampleBuddy && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={onMatchSampleBuddy}
                title="Practice 3+3 board sharing right now with a visibly labeled SAMPLE study partner"
              >
                <Sparkles size={12} /> Match Study Buddy (SAMPLE)
              </button>
            )}
          </div>
        )}

        {strangerStatus === 'matched' && strangerPeer && (
          <div className="stranger-dock__peer">
            <button
              type="button"
              className="stranger-peer-pill"
              onClick={() => onSelectHandle?.(strangerPeer.handle)}
              title={`View @${strangerPeer.handle}'s profile`}
            >
              <span className="pad-avatar" style={{ background: strangerPeer.color || '#2563eb' }}>
                {(strangerPeer.handle || 'S').slice(0, 2).toUpperCase()}
              </span>
              <strong>@{strangerPeer.handle}</strong>
              <span
                className={`status-badge ${strangerPeer.isSample ? 'status-badge--sample' : 'status-badge--live'}`}
              >
                {strangerPeer.isSample ? 'SAMPLE' : 'LIVE'}
              </span>
              <span className="stranger-peer-pill__meta">
                {mySharedIds.length}/3 yours · {(strangerPeer.boards || []).length}/3 theirs
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Board picker pills (enforces 3-board cap) */}
      <div className="stranger-dock__boards" title="Pick up to 3 of your boards to show in Stranger Mode">
        {allThreads.slice(0, 6).map((t) => {
          const picked = mySharedIds.includes(t.id);
          const lockedOut = !picked && mySharedIds.length >= 3;
          return (
            <button
              key={t.id}
              type="button"
              className={`stranger-board-chip ${picked ? 'stranger-board-chip--on' : ''}`}
              disabled={lockedOut}
              onClick={() => onToggleBoardShare?.(t.id)}
            >
              {t.computerId || t.title?.slice(0, 12)}
            </button>
          );
        })}
      </div>

      <div className="stranger-dock__actions">
        {/* Free WebRTC Voice */}
        <button
          type="button"
          className={`btn btn-sm ${voiceOn ? 'btn-ink--active' : ''}`}
          onClick={onToggleVoice}
          title="Free live WebRTC spatial voice (asks mic permission only when clicked)"
        >
          {voiceOn ? <Mic size={13} /> : <MicOff size={13} />}
          {voiceOn ? (voiceSpeaking ? 'Speaking' : `Voice (${voicePeersCount + 1})`) : 'Join Voice'}
        </button>

        {voiceOn && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={onToggleMute}
            title={voiceMuted ? 'Unmute mic' : 'Mute mic'}
          >
            {voiceMuted ? 'Unmute' : 'Mute'}
          </button>
        )}

        {/* Pro FaceTime Video Gate */}
        <button
          type="button"
          className="btn btn-sm stranger-pro-btn"
          onClick={onClickProVideo}
          title="Live circular FaceTime video bubbles require the Pro plan"
        >
          <Video size={13} /> FaceTime <Crown size={11} />
        </button>

        {strangerStatus === 'matched' && (
          <>
            <button type="button" className="btn btn-sm btn-primary" onClick={onSkipStranger}>
              <SkipForward size={13} /> Skip
            </button>
            <button type="button" className="btn btn-sm" onClick={onAddStrangerToGroup}>
              <UserPlus size={13} /> Keep / Group
            </button>
          </>
        )}

        {strangerStatus === 'idle' && (
          <button type="button" className="btn btn-sm btn-primary" onClick={onStartStranger}>
            <Users size={13} /> Match Now
          </button>
        )}

        <button type="button" className="pad-icon-close" onClick={onLeaveStranger} aria-label="Exit Stranger Mode">
          <X size={13} />
        </button>
      </div>
    </div>
  );
}
