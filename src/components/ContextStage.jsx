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
        padding: 'var(--space-7)',
        display: 'grid',
        gap: 'var(--space-6)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
        <span className="mono-tag mono-tag--sage">
          <ShieldCheck size={13} /> Tested in software
        </span>
        <span className="mono-tag" data-inspect="lamp-glow">
          <Sparkles size={13} /> 2700K task lamp, no pedestal
        </span>
      </div>
      <div>
        <h3 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--fs-xl)', lineHeight: 1.12, letterSpacing: '-0.03em' }}>
          Agents already have rooms.{' '}
          Give one a desk.
        </h3>
        <p style={{ margin: 0, color: 'var(--color-ink-2)', fontSize: 'var(--fs-md)' }}>
          Portable footed companion robot with 4-DOF expressive ears, warm 2700K brow lamp, and local-first
          memory approval.
        </p>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)', alignItems: 'center' }}>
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
        padding: 'var(--space-7)',
        display: 'grid',
        gap: 'var(--space-5)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="mono-tag mono-tag--cobalt">
          <Globe size={13} /> Live tab context
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-xs)', color: 'var(--color-muted)' }}>
          OPEN LANE · SPLIT MODE
        </span>
      </div>
      <h3 style={{ margin: 0, fontSize: 'var(--fs-lg)', letterSpacing: '-0.02em' }}>
        Keep the page open while the team threads beside it
      </h3>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 'var(--space-5)',
        }}
      >
        <div
          data-inspect="context-card-left"
          style={{
            background: 'var(--color-peach)',
            border: 'var(--stroke-pop) solid var(--color-ink)',
            borderRadius: 'var(--radius-sm)',
            padding: 'var(--space-5)',
          }}
        >
          <strong style={{ fontSize: 'var(--fs-base)' }}>Page Snapshot</strong>
          <p style={{ margin: 'var(--space-2) 0 0', fontSize: 'var(--fs-sm)', color: 'var(--color-ink-2)' }}>
            Attach any URL or live UI specimen so reviewers see exact state before replying.
          </p>
        </div>
        <div
          data-inspect="context-card-right"
          style={{
            background: 'var(--clay-sky)',
            border: 'var(--stroke-pop) solid var(--color-ink)',
            borderRadius: 'var(--radius-sm)',
            padding: 'var(--space-5)',
          }}
        >
          <strong style={{ fontSize: 'var(--fs-base)' }}>Social Thread</strong>
          <p style={{ margin: 'var(--space-2) 0 0', fontSize: 'var(--fs-sm)', color: 'var(--color-ink-2)' }}>
            Replies, @mentions, reactions, and pins stay bound to the card, never lost in scrollback.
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
        padding: 'var(--space-7)',
        display: 'grid',
        gap: 'var(--space-5)',
      }}
    >
      <h3 style={{ margin: 0, fontSize: 'var(--fs-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        <ShieldCheck size={18} /> Consent-first memory gate
      </h3>
      <p style={{ margin: 0, fontSize: 'var(--fs-md)' }}>“Should I remember this lighting preference?”</p>
      <p style={{ margin: 0, fontSize: 'var(--fs-base)', color: 'var(--color-ink-2)' }}>
        Drafts stay local in your browser until you explicitly approve writing them to the shared open-lane board.
      </p>
      <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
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
        padding: 'var(--space-6)',
        display: 'grid',
        gap: 'var(--space-5)',
      }}
    >
      <span className="mono-tag" style={{ width: 'fit-content' }}>
        <Layers size={13} /> Pop art × clay tokens
      </span>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 'var(--space-4)' }}>
        {swatches.map((s) => (
          <div
            key={s.token}
            style={{
              border: '1.5px solid var(--color-ink)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--space-4)',
              background: 'var(--color-bg)',
            }}
          >
            <div
              style={{
                height: '32px',
                borderRadius: 'var(--radius-sm)',
                background: `var(${s.token})`,
                border: '1.5px solid var(--color-ink)',
                marginBottom: 'var(--space-3)',
              }}
            />
            <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700 }}>{s.name}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-xs)', color: 'var(--color-muted)' }}>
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
              padding: 'var(--space-7)',
              display: 'grid',
              gap: 'var(--space-5)',
            }}
          >
            <span className="mono-tag" style={{ width: 'fit-content' }}>
              <Globe size={13} /> {thread.contextUrl || 'pad://sketch-note'}
            </span>
            <h3 style={{ margin: 0, fontSize: 'var(--fs-xl)', letterSpacing: '-0.02em' }}>{thread.title}</h3>
            <p style={{ margin: 0, color: 'var(--color-ink-2)', fontSize: 'var(--fs-md)' }}>{thread.summary}</p>
          </div>
        );
      default:
        return <LampHeroSpecimen />;
    }
  };

  return (
    <div className="browser-pane">
      <div className="browser-chrome">
        <span style={{ display: 'inline-flex', gap: 'var(--space-3)' }} aria-hidden="true">
          <span style={{ width: 10, height: 10, borderRadius: 'var(--radius-round)', background: 'var(--color-error)', border: '1.5px solid var(--color-media-black)' }} />
          <span style={{ width: 10, height: 10, borderRadius: 'var(--radius-round)', background: 'var(--color-lamp-glow)', border: '1.5px solid var(--color-media-black)' }} />
          <span style={{ width: 10, height: 10, borderRadius: 'var(--radius-round)', background: 'var(--color-sage)', border: '1.5px solid var(--color-media-black)' }} />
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
                    borderRadius: 'var(--radius-round)',
                    background: activePinId === pin.id ? 'var(--color-accent-strong)' : 'var(--pop-yellow)',
                    color: activePinId === pin.id ? 'var(--color-surface)' : 'var(--color-ink)',
                    border: '1.5px solid var(--color-ink)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 'var(--fs-xs)',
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
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-xs)', color: 'var(--color-muted)' }}>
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
              padding: 'var(--space-5)',
              boxShadow: 'var(--shadow-2)',
              display: 'grid',
              gap: 'var(--space-4)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 'var(--fs-base)' }}>
                New Pin at ({pendingCoord.x}%, {pendingCoord.y}%)
              </strong>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-xs)', color: 'var(--color-muted)' }}>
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
            <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'flex-end' }}>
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
