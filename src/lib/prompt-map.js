// Prompt Engineer: a seed in the center, families around it.
// Radius is temperature (0..1). Dragging toward another family blends them.
// No model required — the prompt is composed from the geometry.

export const FAMILIES = [
  { id: 'tone', label: 'Tone', hint: 'how it sounds' },
  { id: 'audience', label: 'Audience', hint: 'who it is for' },
  { id: 'format', label: 'Format', hint: 'the shape of the answer' },
  { id: 'constraints', label: 'Constraints', hint: 'what it must not do' },
  { id: 'wild', label: 'Wild', hint: 'how far it is allowed to go' },
  { id: 'length', label: 'Length', hint: 'how much it writes' },
  { id: 'stakes', label: 'Stakes', hint: 'why it matters' },
  { id: 'voice', label: 'Voice', hint: 'who is speaking' },
];

const LADDERS = {
  tone: ['plain and calm', 'warm and human', 'precise and technical', 'playful and sharp', 'ceremonial, almost too honest'],
  audience: ['yourself, thinking out loud', 'a curious 15-year-old', 'a working artist', 'a scientist who wants the mechanism', 'a room that has never heard this word'],
  format: ['one tight paragraph', 'a checklist you can run', 'a scene with dialogue', 'a lab protocol', 'a manifesto with short lines'],
  constraints: ['no filler, no hype', 'stay kind, stay true', 'cite only what you can stand behind', 'no brand names unless asked', 'refuse anything that could hurt a person'],
  wild: ['keep it grounded', 'one unexpected turn', 'a little dangerous', 'break the obvious pattern', 'invent a rule and obey it'],
  length: ['six sentences, then stop', 'half a page', 'enough to hand to a friend', 'a working draft', 'the long version, still readable'],
  stakes: ['practice, nothing on the line', 'a thing you will actually send', 'a piece that has to hold in public', 'a decision someone will live with', 'the version you would sign'],
  voice: ['a clear friend', 'a patient teacher', 'a director in rehearsal', 'a lab partner', 'Lamp Bunny Mini, quiet and tactile'],
};

export function clamp01(n) {
  const x = Number(n);
  if (!Number.isFinite(x)) return 0;
  return Math.min(1, Math.max(0, x));
}

export function defaultNodes(count = 6) {
  const n = Math.min(8, Math.max(6, count | 0));
  return FAMILIES.slice(0, n).map((f, i) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    const radius = 0.42;
    return {
      id: f.id,
      family: f.id,
      angle,
      radius,
      nx: 0.5 + Math.cos(angle) * 0.28,
      ny: 0.5 + Math.sin(angle) * 0.28,
    };
  });
}

export function resizeNodes(nodes, count) {
  const next = defaultNodes(count);
  return next.map((node) => {
    const old = (nodes || []).find((p) => p.id === node.id);
    if (!old) return node;
    return {
      ...node,
      radius: clamp01(old.radius),
      angle: old.angle,
      nx: Number.isFinite(old.nx) ? clamp01(old.nx) : node.nx,
      ny: Number.isFinite(old.ny) ? clamp01(old.ny) : node.ny,
    };
  });
}

export function promptQueryOf(thread) {
  const raw = String(thread?.contextUrl || '');
  if (!raw.startsWith('hop://prompts')) return String(thread?.title || '').replace(/^Prompt Engineer[·\s]*/i, '').trim();
  try {
    return new URL(raw.replace('hop://', 'https://hop.local/')).searchParams.get('q') || '';
  } catch {
    return '';
  }
}

function rung(family, radius) {
  const steps = LADDERS[family] || LADDERS.tone;
  const i = Math.min(steps.length - 1, Math.max(0, Math.round(clamp01(radius) * (steps.length - 1))));
  return steps[i];
}

function polarDistance(a, b) {
  const ax = Math.cos(a.angle) * a.radius;
  const ay = Math.sin(a.angle) * a.radius;
  const bx = Math.cos(b.angle) * b.radius;
  const by = Math.sin(b.angle) * b.radius;
  return Math.hypot(ax - bx, ay - by);
}

export function nearestBlend(node, nodes, maxDist = 0.38) {
  let best = null;
  let bestD = maxDist;
  for (const other of nodes || []) {
    if (!other || other.id === node.id) continue;
    const d = polarDistance(node, other);
    if (d < bestD) {
      bestD = d;
      best = other;
    }
  }
  if (!best) return null;
  return { other: best, amount: 1 - bestD / maxDist };
}

export function composePrompt({ seed, node, nodes }) {
  const topic = String(seed || 'this').trim() || 'this';
  const heat = Math.round(clamp01(node.radius) * 100);
  const family = FAMILIES.find((f) => f.id === node.family) || FAMILIES[0];
  const blend = nearestBlend(node, nodes);
  const main = rung(node.family, node.radius);
  const extra = blend ? rung(blend.other.family, blend.other.radius) : '';
  const blendLine = blend
    ? `Blend ${(blend.amount * 100).toFixed(0)}% toward ${blend.other.family}: ${extra}.`
    : 'Stand on this family alone.';

  return [
    `PROMPT · ${family.label.toUpperCase()} · ${topic}`,
    ``,
    `You are a prompt engineer sitting on an Open Hop Pad. The seed word is “${topic}”.`,
    `Write as ${main}.`,
    blendLine,
    `Temperature is ${heat} — farther from center is hotter.`,
    ``,
    `Do this:`,
    `1. Stay on “${topic}”. Do not wander into a neighboring Wikipedia rabbit hole.`,
    `2. Give the reader something they can paste into ChatGPT, a doc, or a helper.`,
    `3. Keep the language readable by a 15-year-old and still useful to a scientist or an artist.`,
    ``,
    `Now write the working prompt the human should paste, then one sentence on when to use it.`,
  ].join('\n');
}

export function xyToPolar(x, y, cx, cy, maxR) {
  const dx = x - cx;
  const dy = y - cy;
  const span = Math.max(40, maxR || Math.min(cx, cy) * 0.92);
  const radius = clamp01(Math.hypot(dx, dy) / span);
  const angle = Math.atan2(dy, dx);
  return { radius, angle };
}

export function polarToXy(node, cx, cy, reach) {
  if (Number.isFinite(node?.nx) && Number.isFinite(node?.ny)) {
    return { x: cx * 2 * clamp01(node.nx), y: cy * 2 * clamp01(node.ny) };
  }
  const r = clamp01(node.radius) * reach;
  return { x: cx + Math.cos(node.angle) * r, y: cy + Math.sin(node.angle) * r };
}

export function nodeFromPointer(x, y, w, h) {
  const width = Math.max(1, w);
  const height = Math.max(1, h);
  const padX = Math.min(0.16, 74 / width);
  const padY = Math.min(0.16, 48 / height);
  const nx = Math.min(1 - padX, Math.max(padX, x / width));
  const ny = Math.min(1 - padY, Math.max(padY, y / height));
  const polar = xyToPolar(nx * width, ny * height, width / 2, height / 2, Math.hypot(width / 2, height / 2));
  return { nx, ny, ...polar };
}
