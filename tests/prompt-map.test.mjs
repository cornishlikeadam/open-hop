import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FAMILIES,
  clamp01,
  composePrompt,
  defaultNodes,
  nearestBlend,
  polarToXy,
  promptQueryOf,
  resizeNodes,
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
