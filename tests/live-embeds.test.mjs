import test from 'node:test';
import assert from 'node:assert/strict';
import { pickLiveEmbeds } from '../src/lib/live-embeds.js';

const card = (id, x, y, extra = {}) => ({
  id,
  x,
  y,
  isYoutube: true,
  isStrangerCard: false,
  ...extra,
});

test('plays at most six on-screen videos, nearest the middle first', () => {
  const threads = Array.from({ length: 8 }, (_, i) => card(`v${i}`, 80 + i * 30, 40));
  const picked = pickLiveEmbeds({
    threads,
    pan: { x: 0, y: 0 },
    zoom: 1,
    stageW: 1200,
    stageH: 800,
    limit: 6,
  });
  assert.equal(picked.length, 6);
  assert.equal(picked[0], 'v7');
  assert.equal(picked.includes('v0'), false);
});

test('a pinned video stays in the six even when it is off screen', () => {
  const threads = [
    card('pinned', 5000, 5000),
    ...Array.from({ length: 6 }, (_, i) => card(`v${i}`, 40, 40 + i * 10)),
  ];
  const picked = pickLiveEmbeds({
    threads,
    pinnedIds: ['pinned'],
    pan: { x: 0, y: 0 },
    zoom: 1,
    stageW: 800,
    stageH: 600,
    limit: 6,
  });
  assert.equal(picked[0], 'pinned');
  assert.equal(picked.length, 6);
  assert.equal(picked.includes('v0'), false);
});

test('stranger cards and non-video cards never embed', () => {
  const picked = pickLiveEmbeds({
    threads: [
      card('mine', 20, 20),
      card('peer', 40, 40, { isStrangerCard: true }),
      { id: 'note', x: 10, y: 10, isYoutube: false },
    ],
    pan: { x: 0, y: 0 },
    zoom: 1,
    stageW: 900,
    stageH: 700,
  });
  assert.deepEqual(picked, ['mine']);
});
