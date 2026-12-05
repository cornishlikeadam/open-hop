import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FAMILIES,
  FAMILY_BOARD_H,
  FAMILY_BOARD_W,
  applyFamilyWorld,
  clamp01,
  composePrompt,
  defaultNodes,
  gatherFamilyWorld,
  nearestBlend,
  paperViewOf,
  polarToXy,
  promptQueryOf,
  resizeNodes,
  spreadFamilyWorld,
  xyToPolar,
  nodeFromPointer,
} from '../src/lib/prompt-map.js';

test('six or eight family nodes sit around the seed', () => {
  const six = defaultNodes(6);
  const eight = defaultNodes(8);
  assert.equal(six.length, 6);
  assert.equal(eight.length, 8);
  assert.deepEqual(
    six.map((n) => n.family),
    ['tone', 'audience', 'format', 'constraints', 'wild', 'length']
  );
  assert.equal(eight.at(-1).family, 'voice');
  assert.equal(FAMILIES.length, 8);
});

test('resizeNodes keeps heat when the map grows to eight families', () => {
  const six = defaultNodes(6).map((n, i) => (i === 0 ? { ...n, radius: 0.9 } : n));
  const eight = resizeNodes(six, 8);
  assert.equal(eight.length, 8);
  assert.equal(eight[0].radius, 0.9);
  assert.equal(eight.find((n) => n.family === 'voice').radius, 0.42);
  const back = resizeNodes(eight, 6);
  assert.equal(back.length, 6);
  assert.equal(back[0].radius, 0.9);
});

test('drag away from center is hotter; drag toward another family blends', () => {
  const nodes = defaultNodes(6);
  const cool = composePrompt({ seed: 'love', node: { ...nodes[0], radius: 0 }, nodes });
  const hot = composePrompt({ seed: 'love', node: { ...nodes[0], radius: 1 }, nodes });
  assert.match(cool, /plain and calm/);
  assert.match(hot, /ceremonial, almost too honest/);
  assert.match(hot, /Temperature is 100/);
  assert.match(cool, /Stay on “love”/);

  const close = nearestBlend(
    { id: 'tone', family: 'tone', angle: 0, radius: 0.5 },
    [
      { id: 'tone', family: 'tone', angle: 0, radius: 0.5 },
      { id: 'wild', family: 'wild', angle: 0.05, radius: 0.5 },
    ]
  );
  assert.ok(close);
  assert.equal(close.other.family, 'wild');
  assert.ok(close.amount > 0.5);

  const far = nearestBlend(nodes[0], nodes);
  assert.equal(far, null);
});

test('promptQueryOf reads hop://prompts?q= and the seed stays in the composed prompt', () => {
  assert.equal(promptQueryOf({ contextUrl: 'hop://prompts?q=photosynthesis' }), 'photosynthesis');
  assert.equal(promptQueryOf({ title: 'Prompt Engineer · clay' }), 'clay');
  const text = composePrompt({
    seed: 'photosynthesis',
    node: defaultNodes(6)[2],
    nodes: defaultNodes(6),
  });
  assert.match(text, /photosynthesis/);
  assert.match(text, /FORMAT/);
});

test('polar math clamps radius and round-trips a point on the stage', () => {
  assert.equal(clamp01(-2), 0);
  assert.equal(clamp01(3), 1);
  const polar = xyToPolar(200, 100, 140, 90);
  assert.ok(polar.radius > 0 && polar.radius <= 1);
  const xy = polarToXy({ angle: 0, radius: 1 }, 100, 100, 40);
  assert.equal(xy.x, 140);
  assert.equal(xy.y, 100);
});

test('family boards can be pulled across the whole map, not just a tiny circle', () => {
  const six = defaultNodes(6);
  assert.ok(six.every((n) => Number.isFinite(n.nx) && Number.isFinite(n.ny)));
  const corner = nodeFromPointer(900, 20, 920, 640);
  assert.ok(corner.nx > 0.8);
  assert.ok(corner.ny < 0.2);
  assert.ok(corner.radius > 0.7);
  const placed = polarToXy({ nx: 0.25, ny: 0.75, angle: 0, radius: 0.4 }, 200, 100, 40);
  assert.equal(placed.x, 100);
  assert.equal(placed.y, 150);
});

test('family boards live on the pad paper and heat up farther from the seed', () => {
  const seed = { x: 1185, y: 120, w: 318, h: 266 };
  const gathered = gatherFamilyWorld(seed, defaultNodes(6));
  assert.equal(gathered.length, 6);
  assert.ok(gathered.every((n) => Number.isFinite(n.wx) && Number.isFinite(n.wy)));
  const around = gathered.every((n) => {
    const dx = n.wx + FAMILY_BOARD_W / 2 - (seed.x + seed.w / 2);
    const dy = n.wy + FAMILY_BOARD_H / 2 - (seed.y + seed.h / 2);
    return Math.hypot(dx, dy) < 320;
  });
  assert.equal(around, true);

  const view = { x: 90, y: 120, w: 1048, h: 571 };
  const spread = spreadFamilyWorld(seed, defaultNodes(6), view);
  const tone = spread.find((n) => n.family === 'tone');
  assert.ok(tone.wx < 900, 'stretch places a family board over VIDEO/FOOD, not inside the seed card');
  const pulled = applyFamilyWorld(tone, 90, 730, seed);
  assert.ok(pulled.radius > tone.radius, 'pulling away from the seed is hotter');
  assert.equal(FAMILY_BOARD_W, 220);
  assert.equal(FAMILY_BOARD_H, 148);
});

test('Prompt Engineer families are Pad boards on the paper, never a diagram inside the seed', () => {
  const pe = readFileSync(new URL('../src/components/PromptEngineer.jsx', import.meta.url), 'utf8');
  const pad = readFileSync(new URL('../src/components/PadCanvas.jsx', import.meta.url), 'utf8');
  const store = readFileSync(new URL('../server/store.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(pe, /<svg\b|PromptStage|prompt-stage|prompt-node/);
  assert.match(pad, /className=\{`pad-card pad-card--prompt-family/);
  assert.match(pad, /startFamilyDrag/);
  assert.match(pad, /gatherFamilyWorld/);
  assert.match(pad, /spreadFamilyWorld/);
  assert.match(store, /w: 318/);
  assert.match(store, /h: 266/);
  const seedBlock = store.slice(store.indexOf('createPromptEngineerComputer'), store.indexOf('createPromptEngineerComputer') + 900);
  assert.match(seedBlock, /w: 318/);
  assert.match(seedBlock, /h: 266/);
});

test('paperViewOf is the VIDEO/FOOD cluster, not the prompt seed', () => {
  const view = paperViewOf([
    { specimenId: 'youtube-live', x: 455, y: 120, w: 318, h: 266 },
    { specimenId: 'doordash-utility', x: 455, y: 425, w: 318, h: 266 },
    { specimenId: 'prompt-engineer', x: 1185, y: 120, w: 318, h: 266 },
  ]);
  assert.equal(view.x, 455);
  assert.ok(view.x + view.w < 1185, 'seed stays out of the paper view');
});
