import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createAppServer } from '../server/index.mjs';
import { BoardStore } from '../server/store.mjs';

async function startServer() {
  // Its own Pad file, so runs never pile boxes into the developer's local Pad.
  const store = new BoardStore(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'openhop-guest-')), 'board.json'));
  const server = createAppServer({ store });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

function cookieHeader(setCookies = []) {
  return setCookies.map((c) => c.split(';')[0]).join('; ');
}

test('Phase 1 Polish: v3 demo starter pad, guest box spawn without sign-in wall, and OpenMOSS/Muse/Grok AI orchestrator', async () => {
  const { server, baseUrl } = await startServer();
  try {
    // 1. Starter pad includes Tutorial + vivid working demos
    const boardRes = await fetch(`${baseUrl}/api/board`);
    assert.equal(boardRes.status, 200);
    const { threads } = await boardRes.json();
    assert.ok(threads.length >= 6);
    assert.ok(threads.some((t) => t.specimenId === 'tutorial-guide'));
    assert.ok(threads.some((t) => t.specimenId === 'youtube-live'));
    assert.ok(threads.some((t) => t.specimenId === 'hangout-demo'));
    assert.ok(threads.some((t) => t.specimenId === 'doordash-utility'));
    assert.ok(threads.some((t) => t.specimenId === 'prompt-engineer'));

    // 2. Guest can spawn a demo box immediately (with CSRF token from /api/session, zero sign-in required)
    const sessRes = await fetch(`${baseUrl}/api/session`);
    const cookies = sessRes.headers.getSetCookie();
    const { csrfToken } = await sessRes.json();

    const spawnRes = await fetch(`${baseUrl}/api/threads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: cookieHeader(cookies),
      },
      body: JSON.stringify({
        title: 'Study Coach',
        body: 'Help me quiz my AP Bio flashcards and track homework.',
        specimenId: 'study-coach',
        appKind: 'browser',
        tabUrl: 'https://openhop.app/demo/study-coach',
      }),
    });
    assert.equal(spawnRes.status, 201);
    const { thread } = await spawnRes.json();
    assert.equal(thread.specimenId, 'study-coach');
    assert.equal(thread.title, 'Study Coach');

    // 3. AI orchestrator engines endpoint exposes OpenMOSS / Muse / Grokbot stack
    const enginesRes = await fetch(`${baseUrl}/api/ai/engines`);
    assert.equal(enginesRes.status, 200);
    const enginesData = await enginesRes.json();
    assert.ok(Array.isArray(enginesData.engines));
    assert.ok(enginesData.engines.some((e) => e.id === 'ollama'));
    assert.ok(enginesData.engines.some((e) => e.id === 'groq'));
    assert.ok(enginesData.engines.some((e) => e.id === 'xai'));

    // 4. Orchestrator routes DoorDash prompt to food-budgeter with 3-stage OpenMOSS trace
    const orchRes = await fetch(`${baseUrl}/api/ai/orchestrate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: cookieHeader(cookies),
      },
      body: JSON.stringify({
        prompt: 'Split this DoorDash cart between 3 friends under $15 each',
        tabContext: {
          title: 'DoorDash Lunch Split',
          appKind: 'browser',
          specimenId: 'doordash-utility',
        },
      }),
    });
    assert.equal(orchRes.status, 200);
    const orchData = await orchRes.json();
    assert.equal(orchData.worker.id, 'food-budgeter');
    assert.equal(orchData.trace.length, 3);
    assert.ok(orchData.reply.length > 20);
    assert.equal(orchData.answer, orchData.reply);

    // 5. Tab chat uses the orchestrator and returns both answer & trace
    const chatRes = await fetch(`${baseUrl}/api/ai/tab-chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: cookieHeader(cookies),
      },
      body: JSON.stringify({
        question: 'Quiz me on what is open in this YouTube video',
        tabContext: {
          title: 'YouTube · Lo-Fi Beat',
          appKind: 'youtube',
          specimenId: 'youtube-live',
        },
      }),
    });
    assert.equal(chatRes.status, 200);
    const chatData = await chatRes.json();
    assert.equal(chatData.worker.id, 'video-analyst');
    assert.ok(chatData.answer.length > 20);
    assert.equal(chatData.trace.length, 3);

    // 6. Guest Ping (group beacon) works immediately with zero sign-in
    const pingRes = await fetch(`${baseUrl}/api/room/beacon`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: cookieHeader(cookies),
      },
      body: JSON.stringify({ x: 520, y: 290, note: 'Hop here — watch this live!' }),
    });
    assert.equal(pingRes.status, 201);
    const pingData = await pingRes.json();
    assert.equal(pingData.beacon.x, 520);
    assert.equal(pingData.board.room.activeBeacon.id, pingData.beacon.id);

    // 7. Guest Post Note & Save Pin work immediately with zero sign-in
    const postNoteRes = await fetch(`${baseUrl}/api/threads/${thread.id}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: cookieHeader(cookies),
      },
      body: JSON.stringify({ body: 'Guest note works right away!' }),
    });
    assert.equal(postNoteRes.status, 201);
    const postNoteData = await postNoteRes.json();
    assert.ok(postNoteData.thread.messages.some((m) => m.body === 'Guest note works right away!'));

    const guestPinRes = await fetch(`${baseUrl}/api/pins`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: cookieHeader(cookies),
      },
      body: JSON.stringify({ threadId: thread.id, x: 45, y: 50, label: 'Hero button', note: 'Crisp!' }),
    });
    assert.equal(guestPinRes.status, 201);
  } finally {
    server.close();
  }
});
