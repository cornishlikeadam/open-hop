import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { createAppServer } from '../server/index.mjs';
import { BoardStore } from '../server/store.mjs';
import { suggestSplit, paneGroup, panePadPosition, checkFrame, MAX_PANES_PER_GROUP } from '../server/panes.mjs';

function cookiesFrom(res, jar) {
  for (const raw of res.headers.getSetCookie()) {
    const [pair] = raw.split(';');
    const i = pair.indexOf('=');
    if (i > 0) jar[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
  }
}
const cookieHeader = (jar) => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');

test('a compare request suggests price and review panes, and links become browser panes', () => {
  const { suggestions } = suggestSplit({ text: 'compare prices for AirPods Pro vs Sony XM5, also open bestbuy.com' });
  const roles = suggestions.map((s) => s.role);
  assert.ok(roles.includes('browser'));
  assert.ok(roles.includes('prices'));
  assert.ok(roles.includes('reviews'));
  assert.equal(suggestions.find((s) => s.role === 'browser').url, 'https://bestbuy.com');
});

test('suggestions never push a group past 15 panes', () => {
  const full = suggestSplit({ text: 'compare prices and reviews', groupSize: MAX_PANES_PER_GROUP });
  assert.equal(full.suggestions.length, 0);
  const one = suggestSplit({ text: 'compare prices and reviews and watch a video', groupSize: 14 });
  assert.equal(one.suggestions.length, 1);
});

test('a pane group starts at the root board, whichever pane you ask from', () => {
  const threads = [
    { id: 'a' },
    { id: 'b', paneOf: 'a', paneIndex: 2 },
    { id: 'c', paneOf: 'a', paneIndex: 1 },
    { id: 'z' },
  ];
  assert.deepEqual(paneGroup(threads, 'b').map((t) => t.id), ['a', 'c', 'b']);
  assert.deepEqual(paneGroup(threads, 'z').map((t) => t.id), ['z']);
});

test('pane boxes fan out around the parent without sitting on it', () => {
  const parent = { x: 1000, y: 1000 };
  const spots = Array.from({ length: 14 }, (_, i) => panePadPosition(parent, i));
  for (const s of spots) assert.ok(Math.hypot(s.x - 1000, s.y - 1000) > 250);
  assert.equal(new Set(spots.map((s) => `${s.x},${s.y}`)).size, 14);
});

test('frame check reads X-Frame-Options and CSP frame-ancestors', async () => {
  const fake = (headers) => async () =>
    new Response('<html><head><title>Hi</title><meta property="og:image" content="/p.png"></head></html>', {
      status: 200,
      headers: { 'content-type': 'text/html', ...headers },
    });
  const open = await checkFrame('https://93.184.215.14/', { fetchImpl: fake({}) });
  assert.equal(open.embeddable, true);
  assert.equal(open.title, 'Hi');
  assert.equal(open.image, 'https://93.184.215.14/p.png');
  const deny = await checkFrame('https://93.184.215.14/', { fetchImpl: fake({ 'x-frame-options': 'SAMEORIGIN' }) });
  assert.equal(deny.embeddable, false);
  const csp = await checkFrame('https://93.184.215.14/', {
    fetchImpl: fake({ 'content-security-policy': "default-src 'self'; frame-ancestors 'self'" }),
  });
  assert.equal(csp.embeddable, false);
  await assert.rejects(() => checkFrame('http://127.0.0.1/'), /blocked/i);
});

test('split adds linked pane boxes, caps the group at 15, and merge removes one', async () => {
  const store = new BoardStore(path.join(os.tmpdir(), `open-hop-panes-${process.pid}-${Date.now()}.json`));
  const server = createAppServer({ store, secret: 'test-secret-123456' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const jar = {};
  try {
    const s = await fetch(`${base}/api/session`);
    cookiesFrom(s, jar);
    const { csrfToken } = await s.json();
    const headers = { 'Content-Type': 'application/json', Cookie: cookieHeader(jar), 'X-CSRF-Token': csrfToken };
    const noSession = await fetch(`${base}/api/rtc/ice`, { method: 'POST' });
    assert.equal(noSession.status, 403);
    const iceResponse = await fetch(`${base}/api/rtc/ice`, { method: 'POST', headers });
    assert.equal(iceResponse.status, 200);
    assert.ok((await iceResponse.json()).iceServers.length);
    const board = await (await fetch(`${base}/api/board`, { headers })).json();
    const root = (board.board || board).threads[0];

    // A 15-pane group needs 14 free boxes and the pad holds 20 in total. Start
    // this test from an almost-empty pad so the group cap is what gets tested.
    store.state.threads = store.state.threads.filter((t) => t.id === root.id);
    store.save();

    const sug = await (
      await fetch(`${base}/api/split/suggest`, { method: 'POST', headers, body: JSON.stringify({ threadId: root.id, text: 'compare prices' }) })
    ).json();
    assert.ok(sug.suggestions.length >= 1);

    const panes = Array.from({ length: 20 }, (_, i) => ({ role: i % 2 ? 'reader' : 'browser', url: 'example.com', title: `P${i}` }));
    const res = await fetch(`${base}/api/threads/${root.id}/split`, { method: 'POST', headers, body: JSON.stringify({ panes }) });
    assert.equal(res.status, 201);
    const out = await res.json();
    assert.equal(out.panes.length, MAX_PANES_PER_GROUP - 1);
    assert.equal(out.panes[0].paneOf, root.id);
    assert.equal(out.panes[0].contextUrl, 'https://example.com');
    assert.ok(out.board.links.some((l) => l.from === root.id && l.to === out.panes[0].id && l.label === 'split'));

    const again = await fetch(`${base}/api/threads/${out.panes[3].id}/split`, { method: 'POST', headers, body: JSON.stringify({ panes: [{ role: 'doc' }] }) });
    assert.equal(again.status, 400);

    const del = await fetch(`${base}/api/threads/${out.panes[0].id}`, { method: 'DELETE', headers });
    assert.equal(del.status, 200);
    const after = await del.json();
    assert.ok(!after.board.threads.some((t) => t.id === out.panes[0].id));
    const rootDel = await fetch(`${base}/api/threads/${root.id}`, { method: 'DELETE', headers });
    assert.equal(rootDel.status, 400);
  } finally {
    server.close();
  }
});

test('frame checking validates the destination before following a redirect', async () => {
  const seen = [];
  await assert.rejects(
    checkFrame('https://example.com', { fetchImpl: async (url, options) => {
      seen.push(url);
      assert.equal(options.redirect, 'manual');
      return new Response(null, { status: 302, headers: { location: 'http://localhost/' } });
    } }),
    { status: 403 },
  );
  assert.deepEqual(seen, ['https://example.com/']);
});

test('a shared board starts empty and holds 3 boards and 6 panes', () => {
  const store = new BoardStore(path.join(os.tmpdir(), `open-hop-shared-${process.pid}-${Date.now()}.json`));
  store.makeShared({ title: '@a + @b', by: 'a' });
  assert.equal(store.getBoard().threads.length, 0);
  const author = { id: 'u', handle: 'a' };
  const roots = [1, 2, 3].map((i) => store.createThread({ title: `B${i}`, body: 'x', author }));
  assert.throws(() => store.createThread({ title: 'B4', body: 'x', author }), /3 boards/);
  store.createThread({ title: 'p1', body: 'x', author, paneOf: roots[0].id });
  store.createThread({ title: 'p2', body: 'x', author, paneOf: roots[0].id });
  store.createThread({ title: 'p3', body: 'x', author, paneOf: roots[1].id });
  assert.throws(() => store.createThread({ title: 'p4', body: 'x', author, paneOf: roots[1].id }), /6 panes/);
});
