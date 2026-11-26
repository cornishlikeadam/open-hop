import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { StudyRoomManager } from '../server/study-rooms.mjs';

// An in-memory stand-in for Supabase Storage: one shared map, like one bucket
// that every server instance reads and writes.
function sharedDocStore() {
  const objects = new Map();
  return {
    kind: 'memory',
    objects,
    async load(id) {
      const raw = objects.get(id);
      return raw ? JSON.parse(raw) : null;
    },
    async save(room) {
      objects.set(room.id, JSON.stringify(room));
    },
  };
}

function tmpFile(name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openhop-rooms-'));
  return path.join(dir, name);
}

test('Study rooms survive across server instances that share one store', async () => {
  const store = sharedDocStore();
  // Two instances, each with its own local file, like two Vercel function instances.
  const a = new StudyRoomManager({ filePath: tmpFile('a.json'), docStore: store });
  const b = new StudyRoomManager({ filePath: tmpFile('b.json'), docStore: store });

  const created = a.createRoom({ guestName: 'scholar' });
  await a.settle();
  assert.ok(store.objects.has(created.room.id), 'room is written to the shared store');

  // Instance B has never seen the room until it hydrates.
  assert.equal(b.verifyMember(created.room.id, created.memberToken).status, 404);
  await b.hydrate(created.room.id);
  assert.equal(b.verifyMember(created.room.id, created.memberToken).ok, true);

  // A pin on B reaches A after A hydrates.
  const pinned = b.addNode(created.room.id, created.memberToken, { kind: 'source', title: 'Cellular respiration', body: 'ATP' });
  assert.equal(pinned.ok, true);
  await b.settle();
  await a.hydrate(created.room.id);
  assert.ok(a.rooms.get(created.room.id).nodes.some((n) => n.title === 'Cellular respiration'));
});

test('Joining again with the member token you already hold does not add a member', async () => {
  const mgr = new StudyRoomManager({ filePath: tmpFile('join.json'), docStore: null });
  const created = mgr.createRoom({ guestName: 'host' });
  const invite = mgr.createInvite(created.room.id, created.memberToken, {});
  assert.equal(invite.ok, true);

  const first = mgr.joinByInvite(created.room.id, { inviteToken: invite.inviteToken });
  assert.equal(first.ok, true);
  const again = mgr.joinByInvite(created.room.id, { inviteToken: invite.inviteToken, existingMemberToken: first.memberToken });
  assert.equal(again.ok, true);
  assert.equal(again.reconnected, true);
  assert.equal(again.member.handle, first.member.handle);
  const real = mgr.rooms.get(created.room.id).members.filter((m) => !m.isSample);
  assert.equal(real.length, 2, 'host plus one partner, not two partners');
});

test('Room AI is labelled sample when no provider key is configured', async () => {
  const mgr = new StudyRoomManager({ filePath: tmpFile('ai.json'), docStore: null });
  const created = mgr.createRoom({ guestName: 'host' });
  const source = created.room.nodes[0];
  const out = await mgr.askSourceAi(created.room.id, created.memberToken, {
    sourceNodeId: source.id,
    question: 'Summarize this in three bullets.',
    env: {},
    fetchImpl: async () => {
      throw new Error('no network in tests');
    },
  });
  assert.equal(out.ok, true);
  assert.ok(out.answer.length > 0);
  assert.equal(out.integration.status, 'sample');
});

test('Without a service key the manager has no shared store and keeps its local file', () => {
  const mgr = new StudyRoomManager({ filePath: tmpFile('local.json') });
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) assert.equal(mgr.docStore, null);
});
