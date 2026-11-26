import React, { useState } from 'react';
import { Globe, MapPin, Sparkles, ShieldCheck, Layers } from 'lucide-react';

function LampHeroSpecimen() {
  return (
    <div
      data-inspect="hero-card"
      style={{
        background: 'var(--color-surface)',
        border: 'var(--stroke-pop) solid var(--color-ink)',
        borderRadius: 'var(--radius-card)',
        boxShadow: 'var(--shadow-2)',
        padding: '1.35rem',
        display: 'grid',
        gap: '1rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span className="mono-tag mono-tag--sage">
          <ShieldCheck size={13} /> TESTED IN SOFTWARE
        </span>
        <span className="mono-tag" data-inspect="lamp-glow">
          <Sparkles size={13} /> 2700K TASK LAMP · NO PEDESTAL
        </span>
      </div>
      <div>
        <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.55rem', lineHeight: 1.12, letterSpacing: '-0.03em' }}>
          Agents already have rooms.{' '}
          <em style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}>Give one a desk.</em>
        </h3>
        <p style={{ margin: 0, color: 'var(--color-ink-2)', fontSize: '0.94rem' }}>
          Portable footed companion robot with 4-DOF expressive ears, warm 2700K brow lamp, and local-first
          memory approval.
        </p>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
        <button type="button" className="btn btn-primary" data-inspect="hero-cta">
          Open Control Studio
        </button>
        <button type="button" className="btn" data-inspect="hero-secondary">
          Inspect Blueprint
        </button>
      </div>
    </div>
  );
}

function BrowserRailSpecimen() {
  return (
    <div
      data-inspect="browser-rail-specimen"
      style={{
        background: 'var(--color-surface)',
        border: 'var(--stroke-pop) solid var(--color-ink)',
        borderRadius: 'var(--radius-card)',
        boxShadow: 'var(--shadow-2)',
        padding: '1.25rem',
        display: 'grid',
        gap: '0.85rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="mono-tag mono-tag--cobalt">
          <Globe size={13} /> LIVE TAB CONTEXT
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--color-muted)' }}>
          OPEN LANE · SPLIT MODE
        </span>
      </div>
      <h3 style={{ margin: 0, fontSize: '1.3rem', letterSpacing: '-0.02em' }}>
        Keep the page open while the team threads beside it
      </h3>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.65rem',
        }}
      >
        <div
          data-inspect="context-card-left"
          style={{
            background: 'var(--color-peach)',
            border: 'var(--stroke-pop) solid var(--color-ink)',
            borderRadius: 'var(--radius-sm)',
            padding: '0.8rem',
          }}
        >
          <strong style={{ fontSize: '0.88rem' }}>Page Snapshot</strong>
          <p style={{ margin: '0.3rem 0 0', fontSize: '0.8rem', color: 'var(--color-ink-2)' }}>
            Attach any URL or live UI specimen so reviewers see exact state before replying.
          </p>
        </div>
        <div
          data-inspect="context-card-right"
          style={{
            background: 'var(--clay-sky)',
            border: 'var(--stroke-pop) solid var(--color-ink)',
            borderRadius: 'var(--radius-sm)',
            padding: '0.8rem',
          }}
        >
          <strong style={{ fontSize: '0.88rem' }}>Social Thread</strong>
          <p style={{ margin: '0.3rem 0 0', fontSize: '0.8rem', color: 'var(--color-ink-2)' }}>
            Replies, @mentions, reactions, and pins stay bound to the card — never lost in scrollback.
          </p>
        </div>
      </div>
    </div>
  );
}

function MemoryGateSpecimen() {
  return (
    <div
      data-inspect="memory-gate-specimen"
      style={{
        background: 'var(--color-surface)',
        border: 'var(--stroke-pop) solid var(--color-ink)',
        borderRadius: 'var(--radius-card)',
        boxShadow: 'var(--shadow-2)',
        padding: '1.25rem',
        display: 'grid',
        gap: '0.8rem',
      }}
    >
      <span className="mono-tag mono-tag--sage" style={{ width: 'fit-content' }}>
        <ShieldCheck size={13} /> CONSENT-FIRST MEMORY GATE
      </span>
      <h3 style={{ margin: 0, fontSize: '1.25rem' }}>“Should I remember this lighting preference?”</h3>
      <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--color-ink-2)' }}>
        Drafts stay local in your browser until you explicitly approve writing them to the shared open-lane board.
      </p>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary btn-sm">Approve &amp; Save</button>
        <button type="button" className="btn btn-sm">Keep Ephemeral</button>
      </div>
    </div>
  );
}

function TokenSheetSpecimen() {
  const swatches = [
    { name: 'Clay Cream', token: '--color-bg', hex: '#f4e9cf' },
    { name: 'Bright Clay', token: '--color-surface', hex: '#fffdf6' },
    { name: 'Pop Ink', token: '--color-ink', hex: '#090406' },
    { name: 'Crimson CTA', token: '--color-accent-strong', hex: '#b82914' },
    { name: 'Cobalt', token: '--pop-cobalt', hex: '#1254a1' },
    { name: 'Sage', token: '--color-sage', hex: '#2b7a57' },
  ];
  return (
    <div
      data-inspect="token-sheet"
      style={{
        background: 'var(--color-surface)',
        border: 'var(--stroke-pop) solid var(--color-ink)',
        borderRadius: 'var(--radius-card)',
        boxShadow: 'var(--shadow-2)',
        padding: '1.2rem',
        display: 'grid',
        gap: '0.75rem',
      }}
    >
      <span className="mono-tag" style={{ width: 'fit-content' }}>
        <Layers size={13} /> POP ART × CLAY TOKENS
      </span>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.55rem' }}>
        {swatches.map((s) => (
          <div
            key={s.token}
            style={{
              border: '1.5px solid var(--color-ink)',
              borderRadius: '12px',
              padding: '0.55rem',
              background: 'var(--color-bg)',
            }}
          >
            <div
              style={{
                height: '32px',
                borderRadius: '8px',
                background: `var(${s.token})`,
                border: '1.5px solid var(--color-ink)',
                marginBottom: '0.35rem',
              }}
            />
            <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>{s.name}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--color-muted)' }}>
              {s.hex}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ContextStage({
  thread,
  pins,
  activePinId,
  onSelectPin,
  onDropPin,
  canDropPin,
}) {
  const [pinMode, setPinMode] = useState(false);
  const [pendingCoord, setPendingCoord] = useState(null);
  const [pinLabel, setPinLabel] = useState('');
  const [pinNote, setPinNote] = useState('');

  const handleCanvasClick = (e) => {
    if (!pinMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1));
    const y = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1));
    const targetEl = e.target.closest('[data-inspect]');
    const selector = targetEl
      ? `[data-inspect="${targetEl.getAttribute('data-inspect')}"]`
      : e.target.tagName.toLowerCase();
    setPendingCoord({ x, y, selector });
  };

  const submitPin = async (e) => {
    e.preventDefault();
    if (!pendingCoord || !pinLabel.trim()) return;
    await onDropPin({
      threadId: thread.id,
      x: pendingCoord.x,
      y: pendingCoord.y,
      selector: pendingCoord.selector,
      label: pinLabel.trim(),
      note: pinNote.trim(),
    });
    setPendingCoord(null);
    setPinLabel('');
    setPinNote('');
    setPinMode(false);
  };

  const renderSpecimen = () => {
    switch (thread.specimenId) {
      case 'browser-rail':
        return <BrowserRailSpecimen />;
      case 'memory-gate':
        return <MemoryGateSpecimen />;
      case 'token-sheet':
        return <TokenSheetSpecimen />;
      case 'custom-note':
        return (
          <div
            data-inspect="custom-pad-note"
            style={{
              background: 'var(--color-surface)',
              border: 'var(--stroke-pop) solid var(--color-ink)',
              borderRadius: 'var(--radius-card)',
              boxShadow: 'var(--shadow-2)',
              padding: '1.35rem',
              display: 'grid',
              gap: '0.75rem',
            }}
          >
            <span className="mono-tag" style={{ width: 'fit-content' }}>
              <Globe size={13} /> {thread.contextUrl || 'pad://sketch-note'}
            </span>
            <h3 style={{ margin: 0, fontSize: '1.35rem', letterSpacing: '-0.02em' }}>{thread.title}</h3>
            <p style={{ margin: 0, color: 'var(--color-ink-2)', fontSize: '0.94rem' }}>{thread.summary}</p>
          </div>
        );
      default:
        return <LampHeroSpecimen />;
    }
  };

  return (
    <div className="browser-pane">
      <div className="browser-chrome">
        <span style={{ display: 'inline-flex', gap: '5px' }} aria-hidden="true">
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#b82914', border: '1.5px solid #090406' }} />
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f5d311', border: '1.5px solid #090406' }} />
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#2b7a57', border: '1.5px solid #090406' }} />
        </span>
        <div className="browser-urlbar" title={thread.contextUrl || 'local://specimen'}>
          {thread.contextUrl || `local://lamp-bunny-mini/${thread.specimenId || 'specimen'}`}
        </div>
        <button
          type="button"
          className={`btn btn-sm ${pinMode ? 'btn-ink--active' : ''}`}
          aria-pressed={pinMode}
          onClick={() => {
            setPinMode((v) => !v);
            setPendingCoord(null);
          }}
        >
          <MapPin size={14} /> {pinMode ? 'Click canvas…' : 'Drop Pin'}
        </button>
      </div>

      <div className={`specimen-canvas ${pinMode ? 'specimen-canvas--pinning' : ''}`}>
        <div className="specimen-frame" onClick={handleCanvasClick}>
          {renderSpecimen()}

          {pins.map((pin, idx) => (
            <button
              key={pin.id}
              type="button"
              className={`pin-dot ${activePinId === pin.id ? 'pin-dot--active' : ''}`}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              title={`${pin.label} — @${pin.authorHandle}`}
              onClick={(ev) => {
                ev.stopPropagation();
                onSelectPin(pin.id);
              }}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        {pins.length > 0 && (
          <div className="pin-legend">
            <span className="brand-eyebrow">SPATIAL PINS ON THIS CANVAS ({pins.length})</span>
            {pins.map((pin, idx) => (
              <button
                key={pin.id}
                type="button"
                className={`pin-legend__item ${activePinId === pin.id ? 'pin-legend__item--active' : ''}`}
                onClick={() => onSelectPin(activePinId === pin.id ? null : pin.id)}
              >
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: activePinId === pin.id ? 'var(--color-accent-strong)' : 'var(--pop-yellow)',
                    color: activePinId === pin.id ? 'var(--color-surface)' : 'var(--color-ink)',
                    border: '1.5px solid var(--color-ink)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    display: 'inline-grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {idx + 1}
                </span>
                <span style={{ flex: 1 }}>
                  <strong>{pin.label}</strong>
                  {pin.note ? ` — ${pin.note}` : ''}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--color-muted)' }}>
                  @{pin.authorHandle}
                </span>
              </button>
            ))}
          </div>
        )}

        {pendingCoord && (
          <form
            onSubmit={submitPin}
            onClick={(ev) => ev.stopPropagation()}
            style={{
              background: 'var(--color-surface)',
              border: 'var(--stroke-pop) solid var(--color-ink)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.85rem',
              boxShadow: 'var(--shadow-2)',
              display: 'grid',
              gap: '0.55rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '0.88rem' }}>
                New Pin at ({pendingCoord.x}%, {pendingCoord.y}%)
              </strong>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--color-muted)' }}>
                {pendingCoord.selector}
              </span>
            </div>
            <input
              className="field-input"
              placeholder="Pin label (e.g., CTA padding)"
              value={pinLabel}
              onChange={(e) => setPinLabel(e.target.value)}
              required
            />
            <textarea
              className="field-textarea"
              style={{ minHeight: '64px' }}
              placeholder="Note posted straight into this thread..."
              value={pinNote}
              onChange={(e) => setPinNote(e.target.value)}
            />
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-sm" onClick={() => setPendingCoord(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={!canDropPin}>
                {canDropPin ? 'Save Pin & Post' : 'Pick Handle First'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
