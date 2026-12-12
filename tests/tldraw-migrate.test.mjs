import test from 'node:test';
import assert from 'node:assert/strict';
import { boardTypeFor, threadsToBoardShapes, linksToBoundArrows, shapePatch, shapeIdForThread } from '../src/lib/tldraw-migrate.js';
import { parseTldrawRoomId } from '../server/tldraw-sync.mjs';
import { registerBoardExecHandler, getBoardExecHandler } from '../src/tldraw/boardActions.js';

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

test('links become bound arrows anchored on facing edges', () => {
  const threads = [
    { id: 'a', x: 0, y: 0, w: 318, h: 266 },
    { id: 'b', x: 318, y: 0, w: 318, h: 266 },
  ];
  const { arrows, bindings } = linksToBoundArrows(threads, [{ id: 'l1', from: 'a', to: 'b' }]);
  assert.equal(arrows.length, 1);
  const [arrow] = arrows;
  assert.equal(arrow.type, 'arrow');
  assert.equal(arrow.props.start.type, 'binding');
  assert.equal(arrow.props.start.boundShapeId, shapeIdForThread('a'));
  assert.deepEqual(arrow.props.start.normalizedAnchor, { x: 1, y: 0.5 });
  assert.equal(arrow.props.end.boundShapeId, shapeIdForThread('b'));
  assert.deepEqual(arrow.props.end.normalizedAnchor, { x: 0, y: 0.5 });
  assert.equal(bindings.length, 2);
  assert.equal(bindings[0].props.terminal, 'start');
  assert.equal(bindings[1].props.terminal, 'end');
  assert.equal(bindings[1].toId, shapeIdForThread('b'));
  assert.equal(linksToBoundArrows(threads, [{ id: 'l2', from: 'a', to: 'missing' }]).arrows.length, 0);
  // Board shapes carry the deterministic ids the bindings point at.
  const boards = threadsToBoardShapes(threads);
  assert.equal(boards[0].id, shapeIdForThread('a'));
});

test('write-back patch only carries changed position/size/title', () => {
  const before = { x: 100, y: 50, props: { w: 318, h: 266, title: 'A' } };
  assert.equal(shapePatch(before, { ...before }), null);
  assert.deepEqual(shapePatch(before, { x: 140.4, y: 50, props: { w: 318, h: 266, title: 'A' } }), { x: 140 });
  assert.deepEqual(shapePatch(before, { x: 100, y: 50, props: { w: 400, h: 266, title: 'B' } }), { w: 400, title: 'B' });
  assert.equal(shapePatch(null, before), null);
});

test('board exec handler bridges shapes to App actions', () => {
  assert.equal(getBoardExecHandler(), null);
  const fn = () => 'ran';
  registerBoardExecHandler(fn);
  assert.equal(getBoardExecHandler(), fn);
  registerBoardExecHandler(null);
  assert.equal(getBoardExecHandler(), null);
});

test('sync room ids parse from /tldraw/<room> upgrade paths only', () => {
  assert.equal(parseTldrawRoomId('/tldraw/open-hop-main'), 'open-hop-main');
  assert.equal(parseTldrawRoomId('/tldraw/my%20room'), 'my room');
  assert.equal(parseTldrawRoomId('/api/threads'), null);
  assert.equal(parseTldrawRoomId('/tldraw/'), null);
});
