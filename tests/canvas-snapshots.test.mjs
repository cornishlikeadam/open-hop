import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CanvasSnapshotStore, isValidRoomId } from '../server/canvas-snapshots.mjs';

test('room ids are strict', () => {
  assert.ok(isValidRoomId('open-hop-main'));
  assert.ok(isValidRoomId('pad_123-abc'));
  assert.ok(!isValidRoomId('../etc'));
  assert.ok(!isValidRoomId('a/b'));
  assert.ok(!isValidRoomId(''));
  assert.ok(!isValidRoomId('x'.repeat(65)));
});

test('snapshots round-trip through disk', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'canvas-snaps-'));
  const file = path.join(dir, 'snaps.json');
  const store = new CanvasSnapshotStore(file);
  assert.equal(store.get('room1'), null);
  const entry = store.put('room1', { store: { 'shape:1': {} } });
  assert.ok(entry.savedAt);
  const reloaded = new CanvasSnapshotStore(file);
  assert.deepEqual(reloaded.get('room1').snapshot, { store: { 'shape:1': {} } });
  fs.rmSync(dir, { recursive: true, force: true });
});
