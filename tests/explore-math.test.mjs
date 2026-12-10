import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hangoutCapacity, meshConnections, PANE_LIMIT, SHARE_BOARD_LIMIT } from '../src/lib/explore-math.js';

test('meshConnections is the full-mesh count n(n-1)/2', () => {
  assert.equal(meshConnections(0), 0);
  assert.equal(meshConnections(1), 0);
  assert.equal(meshConnections(2), 1);
  assert.equal(meshConnections(3), 3);
  assert.equal(meshConnections(6), 15);
});

test('hangoutCapacity applies the real 3-board and 15-box caps', () => {
  const r = hangoutCapacity({ people: 2, boardsEach: 3, panesEach: 2 });
  assert.equal(r.valid, true);
  assert.equal(SHARE_BOARD_LIMIT, 3);
  assert.equal(PANE_LIMIT, 15);
  assert.equal(r.boardsEach, 3);
  assert.equal(r.sharedBoards, 6);
  assert.equal(r.totalBoxes, 12);
  assert.equal(r.connections, 1);
  assert.equal(r.overPad, false);
  assert.equal(r.boardsCapped, false);

  const capped = hangoutCapacity({ people: 2, boardsEach: 9, panesEach: 99 });
  assert.equal(capped.boardsEach, 3);
  assert.equal(capped.panesEach, 15);
  assert.equal(capped.boardsCapped, true);
  assert.equal(capped.panesCapped, true);
});

test('hangoutCapacity flags a hangout that overflows the pad', () => {
  const r = hangoutCapacity({ people: 3, boardsEach: 3, panesEach: 3, padBoxLimit: 20 });
  assert.equal(r.totalBoxes > 20, true);
  assert.equal(r.overPad, true);
  assert.equal(hangoutCapacity({ people: 1, boardsEach: 1, panesEach: 1 }).overPad, false);
});

test('hangoutCapacity clamps junk input to a usable default', () => {
  const r = hangoutCapacity({ people: 'lots', boardsEach: 0, panesEach: -4 });
  assert.equal(r.people, 2);
  assert.equal(r.boardsEach, 1);
  assert.equal(r.panesEach, 1);
});
