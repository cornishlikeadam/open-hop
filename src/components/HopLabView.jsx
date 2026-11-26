import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Radio,
  Layers,
  Copy,
  Check,
  Wand2,
  ArrowUpRight,
  ShieldCheck,
  Sun,
} from 'lucide-react';

const TEMPLATES = [
  {
    id: 'lamp-bunny-desk',
    eyebrow: '01 · SIGNATURE MAP',
    title: 'Lamp Bunny Mini × Open Hop',
    description: 'The flagship 4-card Pop Art × Clay studio map with spatial pins, consent gate, and verified AA token sheet.',
    accent: '#fbf3cc',
    cards: 4,
    branches: 3,
  },
  {
    id: 'research-web',
    eyebrow: '02 · SPATIAL RESEARCH',
    title: 'Robotic Discipline Research Web',
    description: 'Hub-and-spoke mind map linking tactile hardware gestures, consent-first auth, and 60fps motion notes.',
    accent: '#e4f2f9',
    cards: 4,
    branches: 3,
  },
  {
    id: 'sprint-crit',
    eyebrow: '03 · DESIGN CRIT',
    title: 'Pop-Clay UI Critique Sprint',
    description: 'Clean 3-node review line connecting your launch hero, swatch contrast audit, and side-by-side split ergonomics.',
    accent: '#dcf4e8',
    cards: 3,
    branches: 2,
  },
];

const TOKEN_PAIRS = [
  { name: 'Studio Ink on Clay Cream', fg: '#090406', bg: '#f4e9cf', ratio: '16.5:1', token: '--color-bg' },
  { name: 'Bright Clay on Crimson CTA', fg: '#fffdf6', bg: '#b82914', ratio: '6.1:1', token: '--color-accent-strong' },
  { name: 'Bright Clay on Drafting Cobalt', fg: '#fffdf6', bg: '#1254a1', ratio: '7.6:1', token: '--pop-cobalt' },
  { name: 'Deep Sage on Consent Pill', fg: '#144830', bg: '#dcf4e8', ratio: '9.4:1', token: '--color-sage-soft' },
];

export default function HopLabView({
  bunnyEffects,
  onToggleEffect,
  onLoadTemplate,
  onGoPad,
}) {
  const [busyTemplate, setBusyTemplate] = useState(null);
  const [copiedCss, setCopiedCss] = useState(false);

  const handleApplyTemplate = async (tplId) => {
    setBusyTemplate(tplId);
    try {
      await onLoadTemplate(tplId);
    } finally {
      setBusyTemplate(null);
    }
  };

  const handleCopyTokens = async () => {
    const css = `:root {\n  --color-bg: #f4e9cf;\n  --color-surface: #fffdf6;\n  --color-ink: #090406;\n  --color-accent-strong: #b82914;\n  --pop-cobalt: #1254a1;\n  --color-sage: #2b7a57;\n  --radius-card: 22px;\n  --stroke-pop: 2px;\n}`;
    await navigator.clipboard?.writeText(css).catch(() => {});
    setCopiedCss(true);
    setTimeout(() => setCopiedCss(false), 1800);
  };

  return (
    <div className="lab-page">
      <div className="lab-inner">
        <motion.section
          className="lab-hero"
          initial={{ clipPath: 'inset(0% 0% 100% 0%)', opacity: 0, y: 18 }}
          animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, y: 0 }}
          transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="mono-tag mono-tag--cobalt">
            <Sparkles size={13} /> HOP LAB · ADDED FEATURES
          </span>
          <h1>
            Starter maps, <em>Lamp Bunny Mini</em> effects &amp; AA token tools.
          </h1>
          <p>
            Configure physical companion effects for <strong>Lamp Bunny Mini</strong>, hop into a
            pre-wired mind map in one click, or copy verified <strong>Robotic Discipline</strong>{' '}
            Pop Art × Clay tokens.
          </p>
        </motion.section>

        {/* FEATURE 1: LAMP BUNNY MINI EXTRA EFFECTS BRIDGE */}
        <motion.section
          className="lab-section"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
        >
          <div className="lab-section__head">
            <div>
              <span className="brand-eyebrow">COMPANION HARDWARE BRIDGE</span>
              <h2>Lamp Bunny Mini Extra Effects</h2>
            </div>
            <span className={`mono-tag ${bunnyEffects.glow2700k || bunnyEffects.earCues ? 'mono-tag--sage' : ''}`}>
              <Radio size={12} />{' '}
              {bunnyEffects.glow2700k || bunnyEffects.earCues ? 'COMPANION EFFECTS ACTIVE' : 'STANDALONE WEB MODE'}
            </span>
          </div>

          <div className="lab-effects-grid">
            <button
              type="button"
              className={`effect-card ${bunnyEffects.glow2700k ? 'effect-card--on' : ''}`}
              aria-pressed={bunnyEffects.glow2700k}
              onClick={() => onToggleEffect('glow2700k')}
            >
              <div className="effect-card__top">
                <span className="effect-icon"><Sun size={18} /></span>
                <span className={`mono-tag ${bunnyEffects.glow2700k ? 'mono-tag--sage' : ''}`}>
                  {bunnyEffects.glow2700k ? 'ON' : 'OFF'}
                </span>
              </div>
              <strong>2700K Desk Lamp Glow</strong>
              <p>Casts a warm amber desk halo behind the Open Hop pad and softens contrast for late-night studio sessions.</p>
            </button>

            <button
              type="button"
              className={`effect-card ${bunnyEffects.earCues ? 'effect-card--on' : ''}`}
              aria-pressed={bunnyEffects.earCues}
              onClick={() => onToggleEffect('earCues')}
            >
              <div className="effect-card__top">
                <span className="effect-icon"><Sparkles size={18} /></span>
                <span className={`mono-tag ${bunnyEffects.earCues ? 'mono-tag--sage' : ''}`}>
                  {bunnyEffects.earCues ? 'ON' : 'OFF'}
                </span>
              </div>
              <strong>4-DOF Ear Cue Pulse</strong>
              <p>Triggers a gentle kinetic bunny-ear nod in the top bar whenever you drop a card, link branches, or post a pin.</p>
            </button>

            <button
              type="button"
              className={`effect-card ${bunnyEffects.consentGuard ? 'effect-card--on' : ''}`}
              aria-pressed={bunnyEffects.consentGuard}
              onClick={() => onToggleEffect('consentGuard')}
            >
              <div className="effect-card__top">
                <span className="effect-icon"><ShieldCheck size={18} /></span>
                <span className={`mono-tag ${bunnyEffects.consentGuard ? 'mono-tag--sage' : ''}`}>
                  {bunnyEffects.consentGuard ? 'ON' : 'OFF'}
                </span>
              </div>
              <strong>Consent-First Local Indicator</strong>
              <p>Displays a calm sage indicator confirming drafts stay local in your browser until you intentionally share them.</p>
            </button>
          </div>
        </motion.section>

        {/* FEATURE 2: ONE-CLICK STARTER MIND MAPS */}
        <motion.section
          className="lab-section"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
        >
          <div className="lab-section__head">
            <div>
              <span className="brand-eyebrow">ONE-CLICK WORKFLOWS</span>
              <h2>Starter Mind-Map Templates</h2>
            </div>
            <button type="button" className="btn btn-sm" onClick={onGoPad}>
              Return to Pad <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="lab-templates-grid">
            {TEMPLATES.map((tpl) => (
              <div key={tpl.id} className="template-card">
                <div className="template-card__top" style={{ background: tpl.accent }}>
                  <span className="brand-eyebrow">{tpl.eyebrow}</span>
                  <h3>{tpl.title}</h3>
                </div>
                <div className="template-card__body">
                  <p>{tpl.description}</p>
                  <div className="template-card__foot">
                    <span className="mono-tag">
                      {tpl.cards} tabs · {tpl.branches} branches
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyTemplate === tpl.id}
                      onClick={() => handleApplyTemplate(tpl.id)}
                    >
                      <Layers size={13} />{' '}
                      {busyTemplate === tpl.id ? 'Loading…' : 'Load on Pad'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* FEATURE 3: LIVE WCAG 2.1 AA TOKEN AUDIT & EXPORTER */}
        <motion.section
          className="lab-section"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
        >
          <div className="lab-section__head">
            <div>
              <span className="brand-eyebrow">POP ART × CLAY SYSTEM</span>
              <h2>Verified WCAG 2.1 AA Token Sheet</h2>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-sm" onClick={handleCopyTokens}>
                {copiedCss ? <Check size={14} /> : <Copy size={14} />}{' '}
                {copiedCss ? 'Copied :root CSS!' : 'Copy CSS Tokens'}
              </button>
              <span className="mono-tag">
                <Wand2 size={12} /> PRESS ⌘. FOR AI OVERLAY
              </span>
            </div>
          </div>

          <div className="lab-tokens-grid">
            {TOKEN_PAIRS.map((pair) => (
              <div key={pair.token} className="token-audit-card">
                <div
                  className="token-audit-preview"
                  style={{ background: pair.bg, color: pair.fg }}
                >
                  <strong>Aa</strong>
                  <span>{pair.ratio} AA</span>
                </div>
                <div style={{ display: 'grid', gap: '0.15rem' }}>
                  <strong style={{ fontSize: '0.88rem' }}>{pair.name}</strong>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--color-muted)' }}>
                    {pair.token} · {pair.bg}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.section>
      </div>
    </div>
  );
}
