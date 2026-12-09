import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickFirstWin, deriveSearchQuery, isStarterNode } from '../src/lib/first-win.js';
import { buildSessionRecap } from '../src/lib/desk-recap.js';

test('deriveSearchQuery reads the subject out of a room title', () => {
  assert.equal(
    deriveSearchQuery({ title: 'Shared Study Room · Cellular Energy & Active Recall' }),
    'Cellular Energy',
  );
  assert.equal(deriveSearchQuery({ title: 'Photosynthesis' }), 'active recall');
  assert.equal(
    deriveSearchQuery({ title: 'Shared Study Room · WebRTC and Peer Connections', activeVideo: { title: 'Khan Academy' } }),
    'WebRTC Peer Connections',
  );
  assert.equal(deriveSearchQuery({}), 'active recall');
});

test('pickFirstWin offers one real pin and quotes the query it will run', () => {
  const win = pickFirstWin({
    room: { title: 'Shared Study Room · Cellular Energy & Active Recall' },
    completedSteps: {},
  });
  assert.equal(win.key, 'pin-first-source');
  assert.equal(win.query, 'Cellular Energy');
  assert.equal(win.available, true);
  assert.equal(win.actionLabel, 'Pin my first source');
  assert.ok(win.body.includes('“Cellular Energy”'));
});

test('pickFirstWin stops offering the win once a source is kept', () => {
  assert.equal(pickFirstWin({ room: { title: 'ATP' }, completedSteps: { pinned: true } }), null);
  // Any other finished step does not fake a pin.
  assert.ok(pickFirstWin({ room: { title: 'ATP' }, completedSteps: { watched: true } }));
});

test('pickFirstWin says search is off instead of inventing a source', () => {
  const win = pickFirstWin({
    room: { title: 'Shared Study Room · Cellular Energy & Active Recall' },
    completedSteps: {},
    searchAvailable: false,
  });
  assert.equal(win.available, false);
  assert.equal(win.actionLabel, 'Search unavailable');
  assert.ok(win.unavailableReason);
  assert.ok(!/pin my first source/i.test(win.body));
});

test('isStarterNode flags the shipped source and never a pinned one', () => {
  const starter = { id: 'n0', kind: 'video', isStarter: true, createdAt: 10 };
  const pinned = { id: 'n1', kind: 'source', title: 'Kiwix · ATP', createdAt: 20 };
  assert.equal(isStarterNode(starter, { members: [] }), true);
  assert.equal(isStarterNode(pinned, { members: [] }), false);

  // Legacy rooms, saved before isStarter existed.
  const room = { createdAt: 10, members: [{ handle: 'jev' }] };
  assert.equal(isStarterNode({ kind: 'video', createdByHandle: 'jev', createdAt: 10, orderIndex: 0 }, room), true);
  assert.equal(isStarterNode({ kind: 'video', createdByHandle: 'jev', createdAt: 99, orderIndex: 0 }, room), false);
  assert.equal(isStarterNode({ kind: 'source', createdByHandle: 'jev', createdAt: 10, orderIndex: 0 }, room), false);
});

test('the recap never counts the starter source as the viewer’s work', () => {
  const room = {
    title: 'Shared Study Room · Cellular Energy & Active Recall',
    createdAt: 10,
    members: [{ handle: 'jev' }],
    nodes: [
      { id: 'n0', kind: 'video', isStarter: true, title: 'Starter video', sourceUrl: 'https://youtube.com/watch?v=x', createdAt: 10 },
    ],
  };
  const empty = buildSessionRecap({ room, completedSteps: {} });
  assert.equal(empty.sources.length, 0);
  assert.equal(empty.finishedCount, 0);
  assert.equal(empty.nextStep, 'Pin your first source — one tap from the map column.');
  assert.ok(buildSessionRecap({ room }).nextStep.includes('Pin your first source'));

  const afterPin = buildSessionRecap({
    room: { ...room, nodes: [...room.nodes, { id: 'n1', kind: 'source', title: 'Wikipedia · ATP', sourceUrl: 'https://en.wikipedia.org/wiki/ATP' }] },
    completedSteps: { pinned: true },
  });
  assert.equal(afterPin.sources.length, 1);
  assert.equal(afterPin.finished.find((f) => f.label === 'Sources pinned').count, 1);
});
