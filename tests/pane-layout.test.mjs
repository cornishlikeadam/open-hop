import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutPanes, frontCount, phoneDeckHeight, MAX_PANES } from '../src/lib/pane-layout.js';

const inside = (b, W, H) => b.x >= -1 && b.y >= -1 && b.x + b.w <= W + 1 && b.y + b.h <= H + 1;
const overlapArea = (a, b) => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
};

test('layout gives one box per pane, capped at 15, all inside a desktop stage', () => {
  for (const count of [1, 3, 6, 9, 12, 15, 20]) {
    const boxes = layoutPanes(count, 1440, 820, 0, 'front');
    assert.equal(boxes.length, Math.min(count, MAX_PANES));
    for (const b of boxes) assert.ok(inside(b, 1440, 820), `box outside stage for count ${count}`);
  }
});

test('the focused pane is the hero and sits in front of the bank', () => {
  const boxes = layoutPanes(9, 1440, 820, 4, 'front');
  assert.equal(boxes[4].tier, 'hero');
  const others = boxes.filter((_, i) => i !== 4);
  assert.ok(boxes[4].w > Math.max(...others.map((b) => b.w)));
  assert.ok(boxes[4].z >= Math.max(...others.map((b) => b.z)));
  for (const b of others) assert.ok(overlapArea(boxes[4], b) < boxes[4].w * boxes[4].h * 0.08);
});

test('front count grows with stage width', () => {
  assert.equal(frontCount(375), 3);
  assert.equal(frontCount(900), 6);
  assert.equal(frontCount(1280), 8);
  assert.equal(frontCount(1800), 9);
});

test('all view gives every pane a readable, equal-sized box on a curved wall', () => {
  const boxes = layoutPanes(12, 1440, 820, 0, 'all');
  assert.equal(boxes.length, 12);
  for (const b of boxes) assert.ok(inside(b, 1440, 820));
  assert.equal(new Set(boxes.map((b) => `${Math.round(b.w)}x${Math.round(b.h)}`)).size, 1);
  assert.ok(boxes.every((b) => b.opacity === 1));
});

test('phone layout stacks a hero over a two-column deck and reports its scroll height', () => {
  const boxes = layoutPanes(7, 375, 700, 0, 'front');
  assert.equal(boxes.length, 7);
  assert.equal(boxes[0].tier, 'hero');
  assert.ok(boxes[0].w > boxes[1].w);
  assert.ok(Math.abs(boxes[1].x - boxes[2].x) > 100);
  assert.ok(phoneDeckHeight(7, 375, 700) >= 700);
  assert.ok(phoneDeckHeight(15, 375, 700) > phoneDeckHeight(7, 375, 700));
});

test('empty stage and empty board are safe', () => {
  assert.deepEqual(layoutPanes(0, 1440, 820), []);
  assert.deepEqual(layoutPanes(5, 0, 0), []);
  assert.deepEqual(layoutPanes(-3, 1440, 820), []);
});
