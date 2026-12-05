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
  if (Number.isFinite(node?.wx) && (nodes || []).some((n) => Number.isFinite(n?.wx))) {
    return nearestBlendWorld(node, nodes, 240);
  }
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

/** Family boards live on the Pad paper, same as VIDEO/FOOD. */
export const FAMILY_BOARD_W = 220;
export const FAMILY_BOARD_H = 148;
export const FAMILY_HEAT_SPAN = 820;

function seedCenter(seed) {
  const w = Number(seed?.w);
  const h = Number(seed?.h);
  const sw = Number.isFinite(w) ? w : 318;
  const sh = Number.isFinite(h) ? h : 266;
  return {
    x: (Number(seed?.x) || 0) + sw / 2,
    y: (Number(seed?.y) || 0) + sh / 2,
    w: sw,
    h: sh,
  };
}

export function familyCaption(node) {
  const fam = FAMILIES.find((f) => f.id === node?.family) || FAMILIES[0];
  return {
    label: fam.label,
    hint: fam.hint,
    rung: rung(fam.id, node?.radius),
    heat: Math.round(clamp01(node?.radius) * 100),
  };
}

export function heatFromSeed(wx, wy, seed, span = FAMILY_HEAT_SPAN) {
  const c = seedCenter(seed);
  const fx = wx + FAMILY_BOARD_W / 2;
  const fy = wy + FAMILY_BOARD_H / 2;
  const dist = Math.hypot(fx - c.x, fy - c.y);
  return {
    radius: clamp01(dist / Math.max(280, span)),
    angle: Math.atan2(fy - c.y, fx - c.x),
    wx,
    wy,
  };
}

export function applyFamilyWorld(node, wx, wy, seed) {
  return { ...node, ...heatFromSeed(wx, wy, seed) };
}

export function nearestBlendWorld(node, nodes, maxDist = 240) {
  let best = null;
  let bestD = maxDist;
  for (const other of nodes || []) {
    if (!other || other.id === node.id) continue;
    if (!Number.isFinite(node.wx) || !Number.isFinite(other.wx)) continue;
    const d = Math.hypot(node.wx - other.wx, node.wy - other.wy);
    if (d < bestD) {
      bestD = d;
      best = other;
    }
  }
  if (!best) return null;
  return { other: best, amount: 1 - bestD / maxDist };
}

export function gatherFamilyWorld(seed, nodes) {
  const list = nodes?.length ? nodes : defaultNodes(6);
  const c = seedCenter(seed);
  const n = list.length;
  const reach = 250;
  return list.map((node, i) => {
    const angle = Number.isFinite(node.angle) ? node.angle : (Math.PI * 2 * i) / n - Math.PI / 2;
    const wx = Math.round(c.x + Math.cos(angle) * reach - FAMILY_BOARD_W / 2);
    const wy = Math.round(c.y + Math.sin(angle) * reach - FAMILY_BOARD_H / 2);
    return applyFamilyWorld({ ...node, angle }, wx, wy, seed);
  });
}

export function spreadFamilyWorld(seed, nodes, view) {
  const list = nodes?.length ? nodes : defaultNodes(6);
  const n = list.length;
  const vx = Number(view?.x);
  const vy = Number(view?.y);
  const vw = Math.max(420, Number(view?.w) || 1040);
  const vh = Math.max(320, Number(view?.h) || 620);
  const cx = (Number.isFinite(vx) ? vx : 90) + vw / 2;
  const cy = (Number.isFinite(vy) ? vy : 90) + vh / 2;
  const rx = Math.max(200, vw * 0.34);
  const ry = Math.max(150, vh * 0.34);
  return list.map((node, i) => {
    const angle = Number.isFinite(node.angle) ? node.angle : (Math.PI * 2 * i) / n - Math.PI / 2;
    const wx = Math.round(cx + Math.cos(angle) * rx - FAMILY_BOARD_W / 2);
    const wy = Math.round(cy + Math.sin(angle) * ry - FAMILY_BOARD_H / 2);
    return applyFamilyWorld({ ...node, angle }, wx, wy, seed);
  });
}

export function paperViewOf(threads, skipSpecimen = 'prompt-engineer') {
  const cards = (threads || []).filter((t) => t && t.specimenId !== skipSpecimen && !t.isStrangerCard);
  if (!cards.length) return { x: 90, y: 90, w: 1048, h: 620 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const t of cards) {
    const x = Number(t.x) || 0;
    const y = Number(t.y) || 0;
    const w = Number(t.w);
    const h = Number(t.h);
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + (Number.isFinite(w) ? w : 318));
    maxY = Math.max(maxY, y + (Number.isFinite(h) ? h : 266));
  }
  return { x: minX, y: minY, w: Math.max(420, maxX - minX), h: Math.max(320, maxY - minY) };
}
