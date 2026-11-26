import React from 'react';
import { Minimize2, Maximize2, X, Crosshair, AlertTriangle, RefreshCw } from 'lucide-react';

const STATUS_META = {
  live: { text: 'Live', cls: 'status-badge--live' },
  sample: { text: 'Sample', cls: 'status-badge--sample' },
  external: { text: 'External', cls: 'status-badge--external' },
  unavailable: { text: 'Unavailable', cls: 'status-badge--unavailable' },
};

/**
 * Shared Panel Shell for Watch, Search, AI, Call, Play, and optional Food:
 * - Keeps children mounted when minimized or closed (`hidden` attribute) so active
 *   video playback, Jitsi/WebRTC calls, game state, and drafts survive focus changes!
 * - Provides consistent Focus, Minimize/Restore, Close, and Recovery banner UX.
 */
export default function PanelShell({
  id,
  title,
  icon: Icon,
  integrationStatus = 'live',
  integrationDetail = '',
  isOpen = true,
  isMinimized = false,
  isFocused = false,
  liveActivityBadge = null,
  recoveryError = '',
  onRetryRecovery = null,
  onDismissRecovery = null,
  onFocus,
  onToggleMinimize,
  onClose,
  hiddenVisually = false,
  children,
}) {
  const badge = STATUS_META[integrationStatus] || STATUS_META.live;

  // Keep DOM subtree mounted even when closed (`isOpen === false`) or hidden on mobile dock
  // so iframes, <video>, WebRTC streams, and form drafts are never destroyed!
  const shouldHideContainer = !isOpen || hiddenVisually;

  return (
    <section
      id={`study-panel-${id}`}
      className={`study-panel-shell ${isFocused ? 'study-panel-shell--focused' : ''} ${isMinimized ? 'study-panel-shell--minimized' : ''}`}
      aria-label={`${title} panel (${badge.text})`}
      hidden={shouldHideContainer}
      onFocusCapture={() => onFocus?.(id)}
      onClick={() => {
        if (!isFocused) onFocus?.(id);
      }}
    >
      <header className="study-panel-shell__head">
        <div className="study-panel-shell__title-group">
          {Icon && <Icon size={15} aria-hidden="true" />}
          <h3 className="study-panel-shell__title">{title}</h3>
          <span
            className={`status-badge ${badge.cls}`}
            title={integrationDetail || `${badge.text} integration`}
          >
            {badge.text}
          </span>
          {liveActivityBadge && (
            <span className="study-panel-shell__activity-pill">{liveActivityBadge}</span>
          )}
        </div>

        <div className="study-panel-shell__controls">
          <button
            type="button"
            className={`panel-ctrl-btn ${isFocused ? 'panel-ctrl-btn--active' : ''}`}
            aria-pressed={isFocused}
            title={`Focus ${title} panel`}
            aria-label={`Focus ${title} panel`}
            onClick={(e) => {
              e.stopPropagation();
              onFocus?.(id);
            }}
          >
            <Crosshair size={13} />
          </button>
          <button
            type="button"
            className="panel-ctrl-btn"
            aria-expanded={!isMinimized}
            title={isMinimized ? `Expand ${title} panel` : `Minimize ${title} panel`}
            aria-label={isMinimized ? `Expand ${title} panel` : `Minimize ${title} panel`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleMinimize?.(id);
            }}
          >
            {isMinimized ? <Maximize2 size={13} /> : <Minimize2 size={13} />}
          </button>
          <button
            type="button"
            className="panel-ctrl-btn"
            title={`Close ${title} panel (keeps active media/call/drafts alive in dock)`}
            aria-label={`Close ${title} panel`}
            onClick={(e) => {
              e.stopPropagation();
              onClose?.(id);
            }}
          >
            <X size={13} />
          </button>
        </div>
      </header>

      {integrationDetail && !isMinimized && (
        <div className="study-panel-shell__subbar">
          <span>{integrationDetail}</span>
        </div>
      )}

      {recoveryError && !isMinimized && (
        <div className="recovery-banner recovery-banner--error" role="alert">
          <AlertTriangle size={14} />
          <div style={{ flex: 1 }}>
            <span>{recoveryError}</span>
          </div>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            {onRetryRecovery && (
              <button type="button" className="btn btn-sm btn-primary" onClick={onRetryRecovery}>
                <RefreshCw size={12} /> Retry
              </button>
            )}
            {onDismissRecovery && (
              <button type="button" className="btn btn-sm" onClick={onDismissRecovery}>
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      <div className="study-panel-shell__body" hidden={isMinimized}>
        {children}
      </div>
    </section>
  );
}
