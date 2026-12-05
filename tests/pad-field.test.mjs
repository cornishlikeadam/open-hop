import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PAN_MARGIN_X,
  PAN_MARGIN_Y,
  MIN_ZOOM,
  FIT_MIN_ZOOM,
  CARD_W,
  CARD_H,
  scrollSize,
  clampZoom,
  clampFitZoom,
  viewCenterWorld,
  fieldShift,
  cardBounds,
  clampCardPos,
  clampCardSize,
} from '../src/lib/pad-field.js';
import { sanitizeLooks, withLook, normalizeLook } from '../src/lib/board-looks.js';

test('the empty field is three times the old gutter, on both sides', () => {
  assert.equal(PAN_MARGIN_X, 640 * 3);
  assert.equal(PAN_MARGIN_Y, 480 * 3);
  const size = scrollSize(1680, 980, 1);
  assert.equal(size.w, 1680 + PAN_MARGIN_X * 2);
  assert.equal(size.h, 980 + PAN_MARGIN_Y * 2);
  const zoomed = scrollSize(1680, 980, 0.5);
  assert.equal(zoomed.w, (1680 + PAN_MARGIN_X * 2) * 0.5);
});

test('zoom out can pass the fit floor without fitting the whole map', () => {
  assert.equal(MIN_ZOOM, 0.32);
  assert.equal(FIT_MIN_ZOOM, 0.55);
  assert.ok(MIN_ZOOM < FIT_MIN_ZOOM);
  assert.equal(clampZoom(0.1), 0.32);
  assert.equal(clampZoom(0.4), 0.4);
  assert.equal(clampZoom(2), 1.5);
  assert.equal(clampFitZoom(0.2), 0.55);
  assert.equal(clampFitZoom(0.8), 0.8);
  assert.equal(clampFitZoom(1.4), 1.04);
});

test('the paper shift starts only after the view leaves the cards', () => {
  const bounds = cardBounds(
    [
      { x: 90, y: 120 },
      { x: 820, y: 425 },
    ],
    318,
    266,
  );
  assert.deepEqual(bounds, { minX: 90, minY: 120, maxX: 1138, maxY: 691 });
  const inside = { x: 400, y: 300 };
  assert.equal(fieldShift(inside, bounds), 0);
  assert.equal(fieldShift({ x: 90 - 420, y: 400 }, bounds), 0);
  const halfway = fieldShift({ x: 90 - 760, y: 400 }, bounds);
  assert.ok(halfway > 0.49 && halfway < 0.51);
  assert.equal(fieldShift({ x: 1138 + 1100, y: 400 }, bounds), 1);
  assert.equal(fieldShift({ x: 400, y: 691 + 2000 }, bounds), 1);
});

test('view center accounts for the margin around the world', () => {
  const center = viewCenterWorld(PAN_MARGIN_X, PAN_MARGIN_Y, 400, 300, 1);
  assert.equal(center.x, 200);
  assert.equal(center.y, 150);
});

test('a card can be pulled into the empty paper and stretched', () => {
  const left = clampCardPos(-400, -200);
  assert.equal(left.x, -400);
  assert.equal(left.y, -200);
  const tooFar = clampCardPos(-PAN_MARGIN_X, -PAN_MARGIN_Y);
  assert.equal(tooFar.x, -PAN_MARGIN_X + 48);
  assert.equal(tooFar.y, -PAN_MARGIN_Y + 48);
  const grown = clampCardSize(900, 520);
  assert.equal(grown.w, 900);
  assert.equal(grown.h, 520);
  const huge = clampCardSize(4000, 3000);
  assert.equal(huge.w, 2400);
  assert.equal(huge.h, 1600);
  const tiny = clampCardSize(40, 40);
  assert.equal(tiny.w, 240);
  assert.equal(tiny.h, 188);
  assert.equal(CARD_W, 318);
  assert.equal(CARD_H, 266);
});

test('a poster is stored per board and unknown looks fall back to desk', () => {
  assert.equal(normalizeLook('nope'), 'desk');
  assert.equal(normalizeLook('blueprint'), 'blueprint');
  const saved = sanitizeLooks({ a: 'arcade', b: 'desk', c: 'nope', '': 'night', d: 'field' });
  assert.deepEqual(saved, { a: 'arcade', d: 'field' });
  const next = withLook(saved, 'a', 'desk');
  assert.equal(next.a, undefined);
  assert.equal(withLook(saved, 'b', 'night').b, 'night');
});
