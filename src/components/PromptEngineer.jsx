import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Check, FileText, Maximize2, Minimize2 } from 'lucide-react';
import {
  FAMILIES,
  composePrompt,
  defaultNodes,
  nearestBlend,
  polarToXy,
  promptQueryOf,
  resizeNodes,
  xyToPolar,
} from '../lib/prompt-map.js';

export default function PromptEngineer({
  thread,
  expanded = false,
  onStretch,
  onShrink,
  onOpenDoc,
  onSeedChange,
}) {
  const initial = promptQueryOf(thread) || 'love';
  const [seed, setSeed] = useState(initial);
  const [familyCount, setFamilyCount] = useState(6);
  const [nodes, setNodes] = useState(() => defaultNodes(6));
  const [activeId, setActiveId] = useState('tone');
  const [copied, setCopied] = useState(false);
  const stageRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    setSeed(promptQueryOf(thread) || 'love');
  }, [thread?.id, thread?.contextUrl]);

  const active = nodes.find((n) => n.id === activeId) || nodes[0];
  const prompt = useMemo(() => composePrompt({ seed, node: active, nodes }), [seed, active, nodes]);
  const blend = nearestBlend(active, nodes);

  const layout = () => {
    const el = stageRef.current;
    const w = el?.clientWidth || 280;
    const h = el?.clientHeight || 180;
    const cx = w / 2;
    const cy = h / 2;
    const reach = Math.min(cx, cy) - (expanded ? 54 : 36);
    return { w, h, cx, cy, reach };
  };

  const onPointerDownNode = (e, id) => {
    e.stopPropagation();
    e.preventDefault();
    setActiveId(id);
    const bounds = stageRef.current?.getBoundingClientRect();
    if (!bounds) return;
    dragRef.current = { id, bounds };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const { cx, cy } = layout();
    const x = e.clientX - drag.bounds.left;
    const y = e.clientY - drag.bounds.top;
    const polar = xyToPolar(x, y, cx, cy);
    setNodes((prev) => prev.map((n) => (n.id === drag.id ? { ...n, ...polar } : n)));
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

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

  const setCount = (n) => {
    setFamilyCount(n);
    setNodes((prev) => resizeNodes(prev, n));
    setActiveId((id) => (n === 6 && (id === 'stakes' || id === 'voice') ? 'tone' : id));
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
          <button type="button" className={familyCount === 6 ? 'is-on' : ''} onClick={() => setCount(6)}>
            6
          </button>
          <button type="button" className={familyCount === 8 ? 'is-on' : ''} onClick={() => setCount(8)}>
            8
          </button>
        </div>
        {expanded ? (
          <button type="button" className="btn btn-sm" onClick={onShrink} title="Shrink back to a card">
            <Minimize2 size={12} /> Shrink
          </button>
        ) : (
          <button type="button" className="btn btn-sm" onClick={onStretch} title="Stretch over the Pad">
            <Maximize2 size={12} /> Stretch
          </button>
        )}
      </div>

      <div
        className="prompt-map__stage"
        ref={stageRef}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <PromptStage nodes={nodes} activeId={activeId} expanded={expanded} onPointerDownNode={onPointerDownNode} />
      </div>

      <div className="prompt-map__read">
        <p className="prompt-map__meta">
          {FAMILIES.find((f) => f.id === active.family)?.label} · heat {Math.round(active.radius * 100)}
          {blend ? ` · blending ${blend.other.family} ${(blend.amount * 100).toFixed(0)}%` : ''}
        </p>
        <pre>{prompt}</pre>
        <div className="prompt-map__acts">
          <button type="button" className="btn btn-sm" onClick={copy}>
            {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy'}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => onOpenDoc?.(thread, seed, prompt)}>
            <FileText size={12} /> Open as doc
          </button>
        </div>
      </div>
    </div>
  );
}

function PromptStage({ nodes, activeId, expanded, onPointerDownNode }) {
  const host = useRef(null);
  const [box, setBox] = useState({ cx: 140, cy: 90, reach: 70, w: 280, h: 180 });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const cx = w / 2;
      const cy = h / 2;
      setBox({ w, h, cx, cy, reach: Math.min(cx, cy) - (expanded ? 54 : 34) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [expanded]);

  return (
    <div className="prompt-map__canvas" ref={host}>
      <svg width="100%" height="100%" viewBox={`0 0 ${box.w} ${box.h}`} aria-hidden="true">
        {nodes.map((n) => {
          const p = polarToXy(n, box.cx, box.cy, box.reach);
          return (
            <line
              key={`l-${n.id}`}
              x1={box.cx}
              y1={box.cy}
              x2={p.x}
              y2={p.y}
              className={`prompt-map__line ${n.id === activeId ? 'is-on' : ''}`}
            />
          );
        })}
        <circle cx={box.cx} cy={box.cy} r={expanded ? 28 : 18} className="prompt-map__core" />
      </svg>
      <span className="prompt-map__core-label" style={{ left: box.cx, top: box.cy }}>
        seed
      </span>
      {nodes.map((n) => {
        const p = polarToXy(n, box.cx, box.cy, box.reach);
        const fam = FAMILIES.find((f) => f.id === n.family);
        return (
          <button
            key={n.id}
            type="button"
            className={`prompt-map__node prompt-map__node--${n.family} ${n.id === activeId ? 'is-on' : ''}`}
            style={{ left: p.x, top: p.y }}
            onPointerDown={(e) => onPointerDownNode(e, n.id)}
            aria-label={`${fam?.label || n.family}, heat ${Math.round(n.radius * 100)}`}
          >
            <b>{fam?.label || n.id}</b>
            <small>{Math.round(n.radius * 100)}</small>
          </button>
        );
      })}
    </div>
  );
}
