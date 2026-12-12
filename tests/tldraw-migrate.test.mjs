import test from 'node:test';
import assert from 'node:assert/strict';
import { boardTypeFor, threadsToBoardShapes, linksToArrows } from '../src/lib/tldraw-migrate.js';

test('specimen boards map to the specified boardTypes', () => {
  assert.equal(boardTypeFor({ specimenId: 'youtube-live' }), 'video');
  assert.equal(boardTypeFor({ specimenId: 'terminal-tab' }), 'terminal');
  assert.equal(boardTypeFor({ specimenId: 'prompt-engineer' }), 'prompt');
  assert.equal(boardTypeFor({ specimenId: 'inspo-board' }), 'inspo');
  assert.equal(boardTypeFor({ specimenId: 'doordash-utility' }), 'utility');
  assert.equal(boardTypeFor({ specimenId: 'custom-note' }), 'note');
  assert.equal(boardTypeFor({ contextUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }), 'video');
  assert.equal(boardTypeFor(null), 'note');
});

test('migration preserves position, size, title and thread link', () => {
  const [shape] = threadsToBoardShapes([
    { id: 't1', title: 'Focus video', x: 820, y: 425, w: 636, h: 532, specimenId: 'youtube-live', contextUrl: 'https://youtu.be/abc123XYZ_-' },
  ]);
  assert.equal(shape.type, 'board');
  assert.equal(shape.x, 820);
  assert.equal(shape.y, 425);
  assert.equal(shape.props.w, 636);
  assert.equal(shape.props.h, 532);
  assert.equal(shape.props.title, 'Focus video');
  assert.equal(shape.props.boardType, 'video');
  assert.equal(shape.props.meta.threadId, 't1');
  assert.equal(shape.props.meta.youtubeId, 'abc123XYZ_-');
});

test('links become arrows spanning the two cards', () => {
  const threads = [
    { id: 'a', x: 0, y: 0, w: 318, h: 266 },
    { id: 'b', x: 318, y: 0, w: 318, h: 266 },
  ];
  const [arrow] = linksToArrows(threads, [{ id: 'l1', from: 'a', to: 'b' }]);
  assert.equal(arrow.type, 'arrow');
  assert.deepEqual(arrow.props.start, { x: 0, y: 0 });
  assert.deepEqual(arrow.props.end, { x: 318, y: 0 });
  assert.equal(linksToArrows(threads, [{ id: 'l2', from: 'a', to: 'missing' }]).length, 0);
});
