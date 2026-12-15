import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Check, FileText, Maximize2, Minimize2, X } from 'lucide-react';
import {
  FAMILIES,
  composePrompt,
  nearestBlend,
  promptQueryOf,
} from '../lib/prompt-map.js';

export default function PromptEngineer({
  thread,
  expanded = false,
  nodes = [],
  activeId = 'tone',
  familyCount = 6,
  onStretch,
  onShrink,
  onOpenDoc,
  onSeedChange,
  onFamilyCount,
  phoneLayout,
}) {
  const initial = promptQueryOf(thread) || 'love';
  const [seed, setSeed] = useState(initial);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSeed(promptQueryOf(thread) || 'love');
  }, [thread?.id, thread?.contextUrl]);

  const active = nodes.find((n) => n.id === activeId) || nodes[0];
  const prompt = useMemo(
    () => (active ? composePrompt({ seed, node: active, nodes }) : ''),
    [seed, active, nodes],
  );
  const fam = FAMILIES.find((f) => f.id === active?.family);
  const blend = active ? nearestBlend(active, nodes) : null;
  const promptPanelId = phoneLayout ? `prompt-preview-${thread.id}` : undefined;
  const hint = (
    <p className="prompt-map__hint prompt-map__hint--seed">
      {expanded
        ? 'Family boards are spread over the paper. Pull Tone, Audience, Format anywhere you can see. Shrink gathers them.'
        : 'Family boards sit on the Pad around this seed. Pull them across the paper. Stretch grows the map over VIDEO and FOOD.'}
    </p>
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  const commitSeed = (value) => {
    const next = String(value || '').trim().slice(0, 80) || 'love';
    setSeed(next);
    onSeedChange?.(thread.id, next);
  };

  return (
    <div
      className={`prompt-map ${expanded ? 'prompt-map--room' : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="prompt-map__top">
        <label className="prompt-map__seed">
          <span>Seed</span>
          <input
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            onBlur={(e) => commitSeed(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
                commitSeed(e.currentTarget.value);
              }
            }}
            aria-label="Seed word for this prompt map"
            placeholder="Type a word"
          />
        </label>
        <div className="prompt-map__count" role="group" aria-label="How many families">
          <button type="button" className={familyCount === 6 ? 'is-on' : ''} onClick={() => onFamilyCount?.(6)}>
            6
          </button>
          <button type="button" className={familyCount === 8 ? 'is-on' : ''} onClick={() => onFamilyCount?.(8)}>
            8
          </button>
        </div>
        {expanded ? (
          <button type="button" className="btn btn-sm" onClick={onShrink} title="Gather family boards back to this seed">
            <Minimize2 size={12} /> Shrink
          </button>
        ) : (
          <button type="button" className="btn btn-sm" onClick={onStretch} title="Spread family boards over VIDEO and FOOD">
            <Maximize2 size={12} /> Stretch
          </button>
        )}
      </div>

      {phoneLayout ? (
        <button type="button" className="btn btn-sm prompt-map__preview" popoverTarget={promptPanelId}>
          Read prompt
        </button>
      ) : hint}

      <div className="prompt-map__read" id={promptPanelId} popover={phoneLayout ? 'auto' : undefined} aria-label={phoneLayout ? 'Prompt preview' : undefined}>
        {phoneLayout && (
          <>
            <div className="group-pulse__head">
              <strong>Prompt preview</strong>
              <button type="button" className="pad-icon-close" aria-label="Close prompt preview" popoverTarget={promptPanelId} popoverTargetAction="hide">
                <X size={15} aria-hidden="true" />
              </button>
            </div>
            {hint}
          </>
        )}
        <p className="prompt-map__meta">
          {fam?.label || 'Tone'} · heat {Math.round((active?.radius || 0) * 100)}
          {blend ? ` · blending ${blend.other.family} ${(blend.amount * 100).toFixed(0)}%` : ''}
        </p>
        <pre>{prompt}</pre>
        <div className="prompt-map__acts">
          <button type="button" className="btn btn-sm" onClick={copy}>
            {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy'}
          </button>
          <button type="button" className="btn btn-sm" popoverTarget={promptPanelId} popoverTargetAction="hide" onClick={() => onOpenDoc?.(thread, seed, prompt)}>
            <FileText size={12} /> Open as doc
          </button>
        </div>
      </div>
    </div>
  );
}
