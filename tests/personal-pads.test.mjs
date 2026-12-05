import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createAppServer } from '../server/index.mjs';
import { PadRegistry } from '../server/pad-registry.mjs';
import { BoardStore, createSeedState } from '../server/store.mjs';

function sharedDocStore() {
  const objects = new Map();
  return {
    objects,
    async load(id) {
      const raw = objects.get(id);
      return raw ? JSON.parse(raw) : null;
    },
    async save(doc) {
      objects.set(doc.id, JSON.stringify(doc));
    },
  };
}

const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'openhop-pads-'));

async function startServer(pads) {
  const server = createAppServer({ pads });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

// A tiny browser: keeps its own cookie jar across requests.
function browser(base) {
  const jar = new Map();
  const remember = (res) => {
    for (const c of res.headers.getSetCookie?.() || []) {
      const [pair] = c.split(';');
      const i = pair.indexOf('=');
      jar.set(pair.slice(0, i), pair.slice(i + 1));
    }
  };
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
  return {
    jar,
    async get(p) {
      const res = await fetch(base + p, { headers: { cookie: cookie() } });
      remember(res);
      return res.json();
    },
    async post(p, body) {
      const res = await fetch(base + p, {
        method: 'POST',
        headers: { cookie: cookie(), 'Content-Type': 'application/json', 'X-CSRF-Token': jar.get('lbm_openlane_csrf') || '' },
        body: JSON.stringify(body),
      });
      remember(res);
      return { status: res.status, body: await res.json() };
    },
  };
}

test('Each browser gets its own Pad that starts with the demo boxes including Prompt Engineer', async () => {
  const { server, base } = await startServer(new PadRegistry({ dir: tmpDir(), docStore: null }));
  try {
    const a = browser(base);
    const b = browser(base);
    await a.get('/api/session');
    await b.get('/api/session');
    assert.ok(a.jar.get('hop_pad'), 'first visit sets the hop_pad cookie');
    assert.notEqual(a.jar.get('hop_pad'), b.jar.get('hop_pad'));

    const aStart = await a.get('/api/board');
    assert.equal(aStart.threads.length, 7);
    assert.ok(aStart.threads.some((t) => t.specimenId === 'prompt-engineer'));
    const added = await a.post('/api/threads', { laneId: 'lane-open', title: 'Only on A', body: 'x', contextUrl: 'hop://note', specimenId: 'custom-note' });
    assert.equal(added.status, 201);

    assert.equal((await a.get('/api/board')).threads.length, 8, 'A keeps its box');
    const bBoard = await b.get('/api/board');
    assert.equal(bBoard.threads.length, 7, 'B never sees A’s box');
    assert.ok(!bBoard.threads.some((t) => t.title === 'Only on A'));
  } finally {
    server.close();
  }
});

test('Older pads without Prompt Engineer gain the board on hydrate', async () => {
  const dir = tmpDir();
  const file = path.join(dir, 'old-pad.json');
  const seed = createSeedState();
  seed.threads = seed.threads.filter((t) => t.specimenId !== 'prompt-engineer');
  seed.links = (seed.links || []).filter((l) => l.to !== 'thr-prompt-engineer');
  fs.writeFileSync(file, JSON.stringify(seed, null, 2));
  const store = new BoardStore(file);
  assert.ok(store.getBoard().threads.some((t) => t.specimenId === 'prompt-engineer'));
  assert.ok(store.getBoard().links.some((l) => l.to === 'thr-prompt-engineer'));
});

test('A Pad written on one server instance is read by another', async () => {
  const shared = sharedDocStore();
  const one = await startServer(new PadRegistry({ dir: tmpDir(), docStore: shared }));
  const two = await startServer(new PadRegistry({ dir: tmpDir(), docStore: shared }));
  try {
    const visitor = browser(one.base);
    await visitor.get('/api/session');
    const added = await visitor.post('/api/threads', { laneId: 'lane-open', title: 'Saved across instances', body: 'x', contextUrl: 'hop://note', specimenId: 'custom-note' });
    assert.equal(added.status, 201);
    assert.ok(shared.objects.has(visitor.jar.get('hop_pad')), 'the write reached the shared store');

    // Same browser, different instance.
    const sameVisitor = browser(two.base);
    for (const [k, v] of visitor.jar) sameVisitor.jar.set(k, v);
    const board = await sameVisitor.get('/api/board');
    assert.ok(board.threads.some((t) => t.title === 'Saved across instances'));
  } finally {
    one.server.close();
    two.server.close();
  }
});
