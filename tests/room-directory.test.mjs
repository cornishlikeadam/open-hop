import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRecentRoomIds, roomSummary, findRoomMatch, listCreatedRooms, releaseAgentToRoom } from '../src/lib/room-directory.js';

function storageOf(obj) {
  return { getItem: () => (obj === null ? null : JSON.stringify(obj)) };
}

test('readRecentRoomIds reads recent rooms, newest first, and never invents them', () => {
  assert.deepEqual(readRecentRoomIds(storageOf(null)), []);
  assert.deepEqual(readRecentRoomIds(storageOf('not json' ? null : null)), []); // null path
  assert.deepEqual(readRecentRoomIds({ getItem: () => 'not json' }), []);
  const recent = readRecentRoomIds(storageOf({
    'study-a': { token: 'x', savedAt: 100 },
    'study-b': { token: 'y', savedAt: 300 },
    'study-c': { token: 'z', savedAt: 200 },
  }));
  assert.deepEqual(recent.map((r) => r.roomId), ['study-b', 'study-c', 'study-a']);
  assert.equal(recent[0].token, 'y');
});

test('roomSummary counts real pinned and saved work, starter excluded', () => {
  const room = {
    id: 'study-1',
    title: 'Cellular Energy',
    members: [{ id: 'a' }, { id: 'b', isSample: true }],
    nodes: [
      { id: 'n0', kind: 'video', isStarter: true, title: 'Starter' },
      { id: 'n1', kind: 'source', title: 'Wikipedia · ATP' },
      { id: 'n2', kind: 'note', title: 'My note' },
      { id: 'n3', kind: 'ai-note', title: 'Coach answer' },
    ],
  };
  const s = roomSummary(room);
  assert.equal(s.pinned, 1);
  assert.equal(s.notes, 2);
  assert.equal(s.members, 1);
  assert.equal(s.title, 'Cellular Energy');
  assert.equal(s.link, '/?room=study-1');
});

test('findRoomMatch matches id, id prefix, title, case-insensitive', () => {
  const rooms = [
    { id: 'study-abc123', title: 'Cellular Energy' },
    { id: 'study-xyz', title: 'WebRTC Basics' },
  ];
  assert.equal(findRoomMatch(rooms, 'study-abc123').id, 'study-abc123');
  assert.equal(findRoomMatch(rooms, 'STUDY-ABC').id, 'study-abc123');
  assert.equal(findRoomMatch(rooms, 'cellular').id, 'study-abc123');
  assert.equal(findRoomMatch(rooms, 'webrtc').id, 'study-xyz');
  assert.equal(findRoomMatch(rooms, 'nothing'), null);
  assert.equal(findRoomMatch(rooms, ''), null);
});

test('listCreatedRooms verifies reachable rooms and marks unreachable ones honestly', async () => {
  const storage = storageOf({
    'study-a': { savedAt: 100 },
    'study-b': { savedAt: 50 },
  });
  const transport = {
    async fetchStudyRoom(roomId) {
      if (roomId === 'study-b') throw new Error('Could not reach this room.');
      return {
        room: {
          id: roomId,
          title: 'Cellular Energy',
          members: [{ id: 'a' }],
          nodes: [{ id: 'n1', kind: 'source', title: 'ATP' }],
          createdAt: 1,
          updatedAt: 2,
        },
      };
    },
  };
  const rooms = await listCreatedRooms(storage, transport);
  const a = rooms.find((r) => r.id === 'study-a');
  const b = rooms.find((r) => r.id === 'study-b');
  assert.equal(a.ok, true);
  assert.equal(a.title, 'Cellular Energy');
  assert.equal(a.pinned, 1);
  assert.equal(b.ok, false);
  assert.match(b.error, /Could not reach/);
});

test('releaseAgentToRoom releases an agent in a matching room and returns the real answer', async () => {
  const storage = storageOf({ 'study-a': { savedAt: 100 } });
  let asked = null;
  const transport = {
    async fetchStudyRoom(roomId) {
      return { room: { id: roomId, title: 'Cellular Energy', members: [], nodes: [], createdAt: 1, updatedAt: 2 } };
    },
    async askStudyRoomAi(roomId, payload) {
      asked = { roomId, payload };
      return { ok: true, answer: 'Cellular respiration makes ATP.', sourceTitle: 'ATP', integration: { label: 'SAMPLE · test' } };
    },
  };
  const res = await releaseAgentToRoom({ roomQuery: 'cellular', activity: 'What does this room say?', storage, transport });
  assert.equal(res.ok, true);
  assert.equal(res.roomTitle, 'Cellular Energy');
  assert.equal(res.answer, 'Cellular respiration makes ATP.');
  assert.equal(res.sourceTitle, 'ATP');
  assert.equal(asked.roomId, 'study-a');
  assert.equal(asked.payload.question, 'What does this room say?');
  assert.equal(asked.payload.sourceNodeId, null);
});

test('releaseAgentToRoom fails honestly when no room matches or the agent refuses', async () => {
  const storage = storageOf({ 'study-a': { savedAt: 100 } });
  const okTransport = {
    async fetchStudyRoom(roomId) {
      return { room: { id: roomId, title: 'Cellular Energy', members: [], nodes: [], createdAt: 1, updatedAt: 2 } };
    },
    async askStudyRoomAi() { return { ok: true, answer: 'x' }; },
  };
  const noMatch = await releaseAgentToRoom({ roomQuery: 'nope', activity: 'x', storage, transport: okTransport });
  assert.equal(noMatch.ok, false);
  assert.match(noMatch.error, /No room matching/i);

  const refused = await releaseAgentToRoom({
    roomQuery: 'study-a',
    activity: 'x',
    storage,
    transport: { ...okTransport, async askStudyRoomAi() { return { ok: false, error: 'Rate limited.', retryAfterSec: 12 }; } },
  });
  assert.equal(refused.ok, false);
  assert.match(refused.error, /Rate limited/i);
  assert.match(refused.hint, /12s/i);
});
