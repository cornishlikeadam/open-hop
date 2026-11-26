import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { createAppServer } from '../server/index.mjs';
import { BoardStore } from '../server/store.mjs';

function extractCookies(setCookieHeaders = []) {
  const map = {};
  for (const raw of setCookieHeaders) {
    const [pair] = raw.split(';');
    const idx = pair.indexOf('=');
    if (idx > 0) map[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
  }
  return map;
}

function cookieHeader(map) {
  return Object.entries(map)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

test('Open-Lane API: signed cookie auth, CSRF guard, threads, pins, and overlay generator', async () => {
  const tmpFile = path.join(os.tmpdir(), `open-lane-test-${Date.now()}.json`);
  const store = new BoardStore(tmpFile);
  const server = createAppServer({ store, secret: 'test-secret-123456' });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const jar = {};

  try {
    // 1. Initial session issues CSRF cookie & null user
    const s0 = await fetch(`${base}/api/session`);
    assert.equal(s0.status, 200);
    Object.assign(jar, extractCookies(s0.headers.getSetCookie()));
    const s0Json = await s0.json();
    assert.equal(s0Json.user, null);
    assert.ok(s0Json.csrfToken);

    // 2. Write without CSRF header is refused (403)
    const badPost = await fetch(`${base}/api/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader(jar) },
      body: JSON.stringify({ handle: 'kendren', role: 'Designer' }),
    });
    assert.equal(badPost.status, 403);

    // 3. Valid handle sign-in sets HttpOnly signed session cookie
    const login = await fetch(`${base}/api/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': s0Json.csrfToken,
      },
      body: JSON.stringify({ handle: 'kendren', role: 'Designer', color: '#b82914' }),
    });
    assert.equal(login.status, 200);
    const setCookies = login.headers.getSetCookie();
    assert.ok(setCookies.some((c) => c.includes('HttpOnly') && c.includes('lbm_openlane_session=')));
    Object.assign(jar, extractCookies(setCookies));
    const loginJson = await login.json();
    assert.equal(loginJson.user.handle, 'kendren');

    // 4. Create thread, reply, react, drop pin
    const tRes = await fetch(`${base}/api/threads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': s0Json.csrfToken,
      },
      body: JSON.stringify({
        laneId: 'lane-open',
        title: 'Test open-lane thread',
        body: 'Hello @lumi-studio from the clean-room test!',
        contextUrl: 'https://lampbunnyold.vercel.app',
      }),
    });
    assert.equal(tRes.status, 201);
    const { thread } = await tRes.json();
    assert.equal(thread.messages.length, 1);

    const pinRes = await fetch(`${base}/api/pins`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': s0Json.csrfToken,
      },
      body: JSON.stringify({
        threadId: thread.id,
        x: 42,
        y: 55,
        selector: '[data-inspect="hero-cta"]',
        label: 'CTA check',
        note: 'Looks crisp!',
      }),
    });
    assert.equal(pinRes.status, 201);
    const pinJson = await pinRes.json();
    assert.equal(pinJson.thread.messages.length, 2);

    // 4b. Move card on visual mind-map pad & connect/disconnect branch
    const moveRes = await fetch(`${base}/api/threads/${thread.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': s0Json.csrfToken,
      },
      body: JSON.stringify({ x: 320, y: 410 }),
    });
    assert.equal(moveRes.status, 200);
    const movedJson = await moveRes.json();
    assert.equal(movedJson.thread.x, 320);
    assert.equal(movedJson.thread.y, 410);

    const linkRes = await fetch(`${base}/api/links`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': s0Json.csrfToken,
      },
      body: JSON.stringify({ from: 'thr-lamp-hero', to: thread.id, label: 'inspires' }),
    });
    assert.equal(linkRes.status, 201);
    const { link } = await linkRes.json();
    assert.equal(link.label, 'inspires');

    const unlinkRes = await fetch(`${base}/api/links/${link.id}`, {
      method: 'DELETE',
      headers: {
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': s0Json.csrfToken,
      },
    });
    assert.equal(unlinkRes.status, 200);

    // 5. Deleting all messages auto-deletes the empty thread
    for (const m of pinJson.thread.messages) {
      const del = await fetch(`${base}/api/threads/${thread.id}/messages/${m.id}`, {
        method: 'DELETE',
        headers: {
          Cookie: cookieHeader(jar),
          'X-CSRF-Token': s0Json.csrfToken,
        },
      });
      assert.equal(del.status, 200);
    }
    const boardAfter = await (await fetch(`${base}/api/board`)).json();
    assert.equal(boardAfter.threads.some((t) => t.id === thread.id), false);

    // 6. Overlay status & generator return 3 WCAG AA verified variants
    const st = await (await fetch(`${base}/api/overlay/status`)).json();
    assert.equal(typeof st.configured, 'boolean');

    const gen = await fetch(`${base}/api/overlay/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': s0Json.csrfToken,
      },
      body: JSON.stringify({ prompt: 'High-contrast cobalt blueprint with crisp corners' }),
    });
    assert.equal(gen.status, 200);
    const genJson = await gen.json();
    assert.equal(genJson.variants.length, 3);
    assert.ok(genJson.variants.every((v) => v.audit.wcagAA === true));

    // 7. Starter map templates apply cleanly via Hop Lab
    const tplRes = await fetch(`${base}/api/templates/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': s0Json.csrfToken,
      },
      body: JSON.stringify({ templateId: 'research-web' }),
    });
    assert.equal(tplRes.status, 200);
    const tplJson = await tplRes.json();
    assert.ok(tplJson.board.threads.some((t) => t.id === 'thr-res-hub'));
    assert.equal(tplJson.board.links.length, 3);
    assert.equal(tplJson.board.maxComputers, 20);

    // 8. Run an agentic task on a pad computer
    const runRes = await fetch(`${base}/api/computers/thr-res-hub/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': s0Json.csrfToken,
      },
      body: JSON.stringify({ command: 'audit contrast and capture tokens' }),
    });
    assert.equal(runRes.status, 201);
    const runJson = await runRes.json();
    assert.equal(runJson.thread.agentStatus, 'co-pilot');
    assert.ok(runJson.thread.lastAction.includes('audit contrast'));

    // 9. Multiplayer group sync beacon & Group Pulse live poll vote
    const beaconRes = await fetch(`${base}/api/room/beacon`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': s0Json.csrfToken,
      },
      body: JSON.stringify({ x: 520, y: 300, note: 'Look at VM-01 together' }),
    });
    assert.equal(beaconRes.status, 201);
    const beaconJson = await beaconRes.json();
    assert.equal(beaconJson.beacon.by, 'kendren');
    assert.equal(beaconJson.board.room.activeBeacon.note, 'Look at VM-01 together');

    const voteRes = await fetch(`${base}/api/room/poll/vote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': s0Json.csrfToken,
      },
      body: JSON.stringify({ optionId: 'opt-2' }),
    });
    assert.equal(voteRes.status, 200);
    const voteJson = await voteRes.json();
    const opt2 = voteJson.poll.options.find((o) => o.id === 'opt-2');
    assert.ok(opt2.votes.includes(loginJson.user.id));

    // 10. Enforce max 20 live agentic computers per pad
    const currentCount = voteJson.board.threads.length;
    for (let i = currentCount; i < 20; i++) {
      const spawnRes = await fetch(`${base}/api/threads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookieHeader(jar),
          'X-CSRF-Token': s0Json.csrfToken,
        },
        body: JSON.stringify({
          laneId: 'lane-open',
          title: `Compute Slot ${i + 1}`,
          body: 'Live browser-engine agentic computer.',
        }),
      });
      assert.equal(spawnRes.status, 201);
    }

    const overflowRes = await fetch(`${base}/api/threads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(jar),
        'X-CSRF-Token': s0Json.csrfToken,
      },
      body: JSON.stringify({
        laneId: 'lane-open',
        title: 'Compute Slot 21',
        body: 'Should be rejected by 20-computer cap.',
      }),
    });
    assert.equal(overflowRes.status, 400);
    const overflowJson = await overflowRes.json();
    assert.match(overflowJson.error, /20 live agentic computers/i);
  } finally {
    server.close();
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
});

test('AI Overlay Generator: live provider path auto-heals low-contrast CTA and falls back cleanly on errors', async () => {
  const { generateDesignVariants } = await import('../server/generator.mjs');

  // 1. Live provider returns a yellow CTA (#f5d311) that fails AA on white -> local guardrail auto-heals it
  const liveResult = await generateDesignVariants(
    { prompt: 'Playful studio poster' },
    {
      env: { OPENAI_API_KEY: 'sk-test-key' },
      liveCaller: async () => ({
        variants: [
          {
            name: 'Poster Pop',
            mood: 'Bright zine',
            rationale: 'Tests auto-healing of low-contrast yellow CTA.',
            tokens: {
              '--color-bg': '#f4e9cf',
              '--color-surface': '#fffdf6',
              '--color-surface-2': '#eadbc0',
              '--color-accent-strong': '#f5d311',
              '--color-ink': '#090406',
              '--radius-card': '20px',
              '--stroke-pop': '2px',
              '--shadow-offset': '4px',
            },
          },
        ],
      }),
    }
  );
  assert.equal(liveResult.engine, 'live-ai:openai');
  assert.equal(liveResult.variants.length, 1);
  assert.equal(liveResult.variants[0].audit.wcagAA, true);
  assert.equal(liveResult.variants[0].audit.wcagHealed, true);
  assert.ok(liveResult.variants[0].audit.ctaContrast >= 4.5);

  // 2. Live provider throws -> falls back seamlessly to local WCAG Pop-Clay engine
  const fallbackResult = await generateDesignVariants(
    { prompt: 'Calm sage notebook' },
    {
      env: { ANTHROPIC_API_KEY: 'sk-ant-test' },
      liveCaller: async () => {
        throw new Error('simulated 503');
      },
    }
  );
  assert.equal(fallbackResult.engine, 'local-pop-clay-grammar');
  assert.equal(fallbackResult.fallbackReason, 'simulated 503');
  assert.equal(fallbackResult.variants.length, 3);
  assert.ok(fallbackResult.variants.every((v) => v.audit.wcagAA === true));
});
