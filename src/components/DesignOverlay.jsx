import React, { useEffect, useState } from 'react';
import { Wand2, Crosshair, Sliders, Copy, RotateCcw, Check, X, Share2, Sparkles, LayoutGrid } from 'lucide-react';
import { fetchOverlayStatus, generateVariants } from '../lib/api';
import { POSTERS, normalizeLook } from '../lib/board-looks';
import RichText from './RichText';
import NativeDialog from './NativeDialog';

const DEFAULT_TOKENS = {
  '--color-bg': '#f5efe2',
  '--color-surface': '#fffdf9',
  '--color-surface-2': '#ebe3d2',
  '--color-accent-strong': '#b82914',
  '--color-ink': '#141210',
  '--radius-card': '18px',
  '--stroke-pop': '1.5px',
  '--shadow-offset': '2px',
};

function applyTokensToRoot(tokens) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(tokens)) {
    root.style.setProperty(k, v);
  }
}

export function clearTokensFromRoot() {
  const root = document.documentElement;
  for (const k of Object.keys(DEFAULT_TOKENS)) {
    root.style.removeProperty(k);
  }
}

function describeElement(el) {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  const cs = window.getComputedStyle(el);
  const tag = el.tagName.toLowerCase();
  const inspectKey = el.getAttribute('data-inspect');
  const cls = typeof el.className === 'string' ? el.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
  const selector = inspectKey ? `[data-inspect="${inspectKey}"]` : cls ? `${tag}.${cls}` : tag;
  return {
    selector,
    rect: {
      top: rect.top,
      left: rect.left,
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    },
    font: `${cs.fontFamily.split(',')[0].replace(/['"]/g, '')} ${cs.fontSize} / w${cs.fontWeight}`,
    bg: cs.backgroundColor,
    color: cs.color,
    radius: cs.borderRadius,
    padding: cs.padding,
  };
}

export default function DesignOverlay({ user, onPostVariantThread, threads = [], boardLooks = {}, onChangeBoardLook, open, setOpen, phoneLayout }) {
  const [tab, setTab] = useState('variants'); // 'inspect' | 'tokens' | 'variants'
  const [inspecting, setInspecting] = useState(false);
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);
  const [tokens, setTokens] = useState(DEFAULT_TOKENS);
  const [copied, setCopied] = useState(false);

  const [prompt, setPrompt] = useState('Warm sunlit studio clay with crisp blueprint clarity');
  const [variants, setVariants] = useState([]);
  const [genNote, setGenNote] = useState('');
  const [genBusy, setGenBusy] = useState(false);
  const [overlayStatus, setOverlayStatus] = useState({ configured: false, provider: null, model: null });

  useEffect(() => {
    if (!open) return;
    fetchOverlayStatus().then(setOverlayStatus).catch(() => {});
  }, [open]);

  // Keyboard shortcut: Cmd/Ctrl + .
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '.') {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  // Live DOM inspection loop (ignores anything inside data-overlay-ui="true")
  useEffect(() => {
    if (!open || !inspecting) {
      setHovered(null);
      return;
    }
    const onMove = (e) => {
      const target = e.target;
      if (!target || target.closest?.('[data-overlay-ui="true"]')) {
        setHovered(null);
        return;
      }
      setHovered(describeElement(target));
    };
    const onClick = (e) => {
      const target = e.target;
      if (!target || target.closest?.('[data-overlay-ui="true"]')) return;
      e.preventDefault();
      e.stopPropagation();
      setSelected(describeElement(target));
      setInspecting(false);
    };
    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('mousemove', onMove, true);
      document.removeEventListener('click', onClick, true);
    };
  }, [open, inspecting]);

  const updateToken = (key, value) => {
    const next = { ...tokens, [key]: value };
    setTokens(next);
    applyTokensToRoot(next);
  };

  const resetTokens = () => {
    setTokens(DEFAULT_TOKENS);
    clearTokensFromRoot();
  };

  const copyCss = async () => {
    const css = `:root {\n${Object.entries(tokens)
      .map(([k, v]) => `  ${k}: ${v};`)
      .join('\n')}\n}`;
    await navigator.clipboard?.writeText(css).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const runGenerate = async (e, overridePrompt) => {
    e?.preventDefault();
    const activePrompt = overridePrompt !== undefined ? overridePrompt : prompt;
    if (overridePrompt !== undefined) setPrompt(overridePrompt);
    setGenBusy(true);
    try {
      const data = await generateVariants({ prompt: activePrompt, currentTokens: tokens });
      setVariants(data.variants || []);
      setGenNote(data.note || '');
    } finally {
      setGenBusy(false);
    }
  };

  const applyVariant = (variant) => {
    const next = { ...tokens, ...variant.tokens };
    setTokens(next);
    applyTokensToRoot(next);
  };

  const quickPrompts = [
    'Cobalt blueprint drafting studio',
    'Calm sage consent notebook',
    'Bold risograph warm terracotta',
  ];
  const closeStudio = () => {
    setInspecting(false);
    setOpen(false);
  };
  const inSheet = phoneLayout && !inspecting;
  const StudioPanel = inSheet ? NativeDialog : 'aside';

  return (
    <>
      {hovered && (
        <div
          className="inspect-box-highlight"
          data-overlay-ui="true"
          style={{
            top: hovered.rect.top,
            left: hovered.rect.left,
            width: hovered.rect.width,
            height: hovered.rect.height,
          }}
        >
          <span className="inspect-box-label">
            {hovered.selector} · {hovered.rect.width}×{hovered.rect.height}
          </span>
        </div>
      )}

      {open && (
        <StudioPanel
          className="overlay-dock"
          {...(inSheet ? { label: 'AI Design Overlay', onClose: closeStudio } : { 'aria-label': 'AI Design Overlay', 'data-overlay-ui': 'true' })}
        >
          <div className="overlay-dock__head" data-overlay-ui="true">
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-xs)', letterSpacing: '0.1em' }}>
                {overlayStatus.configured
                  ? `LIVE AI · ${String(overlayStatus.provider).toUpperCase()} (${overlayStatus.model})`
                  : 'LOCAL WCAG ENGINE · READY FOR API KEY'}
              </div>
              <strong>AI Design &amp; Token Studio</strong>
            </div>
            <button
              type="button"
              className="btn btn-sm overlay-dock__close"
              onClick={closeStudio}
              aria-label="Close Design Overlay"
            >
              <X size={15} />
            </button>
          </div>

          <div className="overlay-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              className={`chip ${tab === 'variants' ? 'chip--active' : ''}`}
              aria-selected={tab === 'variants'}
              onClick={() => setTab('variants')}
              style={{ justifyContent: 'center' }}
            >
              <Wand2 size={13} /> Variants
            </button>
            <button
              type="button"
              role="tab"
              className={`chip ${tab === 'tokens' ? 'chip--active' : ''}`}
              aria-selected={tab === 'tokens'}
              onClick={() => setTab('tokens')}
              style={{ justifyContent: 'center' }}
            >
              <Sliders size={13} /> Tokens
            </button>
            <button
              type="button"
              role="tab"
              className={`chip ${tab === 'boards' ? 'chip--active' : ''}`}
              aria-selected={tab === 'boards'}
              onClick={() => setTab('boards')}
              style={{ justifyContent: 'center' }}
            >
              <LayoutGrid size={13} /> Boards
            </button>
            <button
              type="button"
              role="tab"
              className={`chip ${tab === 'inspect' ? 'chip--active' : ''}`}
              aria-selected={tab === 'inspect'}
              onClick={() => setTab('inspect')}
              style={{ justifyContent: 'center' }}
            >
              <Crosshair size={13} /> Inspect
            </button>
          </div>

          <div className="overlay-body">
            {tab === 'variants' && (
              <>
                <form onSubmit={runGenerate} style={{ display: 'grid', gap: 'var(--space-4)' }}>
                  <label className="field-label" htmlFor="overlay-prompt">
                    Describe a design mood or critique goal
                  </label>
                  <textarea
                    id="overlay-prompt"
                    className="field-textarea"
                    style={{ minHeight: '64px' }}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="e.g., High-contrast cobalt blueprint with sharp corners…"
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
                    {quickPrompts.map((qp) => (
                      <button
                        key={qp}
                        type="button"
                        className="react-pill"
                        onClick={() => runGenerate(null, qp)}
                      >
                        <Sparkles size={11} style={{ marginRight: 3, verticalAlign: '-1px' }} />
                        {qp}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={genBusy}>
                      <Wand2 size={14} /> {genBusy ? 'Generating…' : 'Generate 3 Variants'}
                    </button>
                    <button type="button" className="btn btn-sm" onClick={resetTokens}>
                      <RotateCcw size={13} /> Reset Studio
                    </button>
                  </div>
                </form>

                {genNote && (
                  <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--color-muted)' }}>{genNote}</p>
                )}

                {variants.map((v) => (
                  <div key={v.id} className="variant-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 'var(--fs-base)' }}>{v.name}</strong>
                      <span className="mono-tag mono-tag--sage">
                        AA {v.audit.bodyContrast}:1 / {v.audit.ctaContrast}:1{v.audit.wcagHealed ? ' · HEALED' : ''}
                      </span>
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--color-muted)' }}>{v.mood}</div>
                    <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--color-ink-2)' }}>
                      <RichText text={v.rationale} />
                    </p>
                    <div className="swatch-strip">
                      {['--color-bg', '--color-surface', '--color-accent-strong', '--color-ink'].map((tk) => (
                        <span
                          key={tk}
                          className="swatch-chip"
                          title={`${tk}: ${v.tokens[tk]}`}
                          style={{ background: v.tokens[tk] }}
                        />
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', marginTop: 'var(--space-2)' }}>
                      <button type="button" className="btn btn-sm" onClick={() => applyVariant(v)}>
                        Apply Live
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-soft"
                        title="Pin this variant onto the visual mind-map pad"
                        onClick={() => onPostVariantThread(v)}
                      >
                        <Share2 size={13} /> Pin to Pad
                      </button>
                    </div>
                  </div>
                ))}
              </>
            )}

            {tab === 'tokens' && (
              <>
                <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
                  {[
                    { key: '--color-bg', label: 'Drafting Paper (--color-bg)', type: 'color' },
                    { key: '--color-surface', label: 'Instrument Card (--color-surface)', type: 'color' },
                    { key: '--color-accent-strong', label: 'Signal CTA (--color-accent-strong)', type: 'color' },
                    { key: '--color-ink', label: 'Graphite Ink (--color-ink)', type: 'color' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 'var(--space-4)',
                        fontSize: 'var(--fs-sm)',
                        fontWeight: 600,
                      }}
                    >
                      <span>{item.label}</span>
                      <input
                        type="color"
                        value={tokens[item.key]}
                        onChange={(e) => updateToken(item.key, e.target.value)}
                        style={{ width: 40, height: 30, border: '1px solid var(--color-line-med)', borderRadius: 8, cursor: 'pointer', background: 'transparent' }}
                      />
                    </label>
                  ))}

                  <label style={{ display: 'grid', gap: 'var(--space-2)', fontSize: 'var(--fs-sm)', fontWeight: 600 }}>
                    <span>Card Radius ({tokens['--radius-card']})</span>
                    <input
                      type="range"
                      min="6"
                      max="28"
                      value={parseInt(tokens['--radius-card'], 10)}
                      onChange={(e) => updateToken('--radius-card', `${e.target.value}px`)}
                    />
                  </label>

                  <label style={{ display: 'grid', gap: 'var(--space-2)', fontSize: 'var(--fs-sm)', fontWeight: 600 }}>
                    <span>Tactile Shadow Offset ({tokens['--shadow-offset']})</span>
                    <input
                      type="range"
                      min="0"
                      max="6"
                      value={parseInt(tokens['--shadow-offset'], 10)}
                      onChange={(e) => updateToken('--shadow-offset', `${e.target.value}px`)}
                    />
                  </label>
                </div>

                <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-sm" onClick={copyCss}>
                    {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'Copied CSS!' : 'Copy CSS Tokens'}
                  </button>
                  <button type="button" className="btn btn-sm btn-soft" onClick={resetTokens}>
                    <RotateCcw size={13} /> Reset
                  </button>
                </div>
              </>
            )}

            {tab === 'boards' && (
              <>
                <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--color-ink-2)' }}>
                  Each box keeps its own poster. Page colors stay on the Tokens tab.
                </p>
                {threads.length === 0 && (
                  <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--color-muted)' }}>
                    Add a box on the Pad, then pick a poster for it here.
                  </p>
                )}
                {threads.map((thread) => {
                  const current = normalizeLook(boardLooks[thread.id]);
                  const title = thread.title || 'Untitled box';
                  return (
                    <div key={thread.id} className="board-look">
                      <div className="board-look__name" title={title}>{title}</div>
                      <div className="poster-picks" role="radiogroup" aria-label={`Poster for ${title}`}>
                        {POSTERS.map((poster) => {
                          const on = current === poster.id;
                          return (
                            <button
                              key={poster.id}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              title={poster.hint}
                              className={`poster-swatch poster-swatch--${poster.id}${on ? ' poster-swatch--on' : ''}`}
                              onClick={() => onChangeBoardLook?.(thread.id, poster.id)}
                            >
                              {poster.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {tab === 'inspect' && (
              <>
                <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--color-ink-2)' }}>
                  Click the picker, then click any element on the page to read its box size, typography, radius, and
                  computed colors without touching the DOM.
                </p>
                <button
                  type="button"
                  className={`btn btn-sm ${inspecting ? 'btn-ink--active' : 'btn-ink'}`}
                  onClick={() => setInspecting((v) => !v)}
                >
                  <Crosshair size={14} /> {inspecting ? 'Click any element on page…' : 'Pick Element on Page'}
                </button>

                {selected && (
                  <div className="variant-card">
                    <span className="mono-tag">{selected.selector}</span>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-xs)', display: 'grid', gap: 'var(--space-2)' }}>
                      <div>Box: {selected.rect.width}px × {selected.rect.height}px</div>
                      <div>Type: {selected.font}</div>
                      <div>Radius: {selected.radius}</div>
                      <div>Padding: {selected.padding}</div>
                      <div>Text: {selected.color}</div>
                      <div>Fill: {selected.bg}</div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </StudioPanel>
      )}

      <div className="overlay-fab" data-overlay-ui="true">
        <button
          type="button"
          className={`overlay-fab__btn ${open ? 'overlay-fab__btn--open' : ''}`}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          title="Open AI Design & Token Studio (⌘.)"
        >
          <Wand2 size={14} />
          <span>{open ? 'Hide Studio' : 'Studio'}</span>
          <kbd className="overlay-fab__kbd">⌘.</kbd>
        </button>
      </div>
    </>
  );
}
