import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { createAppServer } from '../server/index.mjs';
import { BoardStore, MAX_COMPUTERS_PER_PAD } from '../server/store.mjs';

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
    assert.equal(tplJson.board.maxComputers, MAX_COMPUTERS_PER_PAD);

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

    // 10. Enforce the configured cap on live agentic computers per pad
    const currentCount = voteJson.board.threads.length;
    for (let i = currentCount; i < MAX_COMPUTERS_PER_PAD; i++) {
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
        title: `Compute Slot ${MAX_COMPUTERS_PER_PAD + 1}`,
        body: 'Should be rejected by the computer cap.',
      }),
    });
    assert.equal(overflowRes.status, 400);
    const overflowJson = await overflowRes.json();
    assert.match(overflowJson.error, new RegExp(`${MAX_COMPUTERS_PER_PAD} live agentic computers`, 'i'));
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

test('OpenBot/OpenDots Computer Backend: health, harnesses, lifecycle, permissions, takeover, SSRF-safe browser, files, approval gate, handoff, skills & presence', async () => {
  const tmpFile = path.join(os.tmpdir(), `open-hop-openbot-test-${Date.now()}.json`);
  const store = new BoardStore(tmpFile);
  const mockFetch = async (url) => ({
    status: 200,
    url: String(url),
    headers: new Map([['content-type', 'text/html; charset=utf-8']]),
    text: async () =>
      `<html><head><title>Example Live Docs</title><meta name="description" content="OpenBot live DOM test page"/></head><body><h1>Robotic Discipline</h1><p>Open Hop agentic computer live extract.</p><a href="https://example.com/guide">Read Guide</a><button>Run Task</button></body></html>`,
  });
  const server = createAppServer({ store, secret: 'test-secret-openbot', fetchImpl: mockFetch });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const jar = {};

  try {
    // 1. Health & harnesses registry
    const healthRes = await fetch(`${base}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.ok, true);
    assert.equal(health.backendProtocol, 'openbot-opendots-v1');
    assert.ok(health.harnesses >= 9);

    const harnessesRes = await fetch(`${base}/api/harnesses`);
    assert.equal(harnessesRes.status, 200);
    const { harnesses } = await harnessesRes.json();
    assert.ok(harnesses.some((h) => h.id === 'langgraph-ts'));

    // Bootstrap CSRF token (no sign-in needed for computer controls!)
    const s0 = await fetch(`${base}/api/session`);
    Object.assign(jar, extractCookies(s0.headers.getSetCookie()));
    const { csrfToken } = await s0.json();
    const hdrs = {
      'Content-Type': 'application/json',
      Cookie: cookieHeader(jar),
      'X-CSRF-Token': csrfToken,
    };

    const board = await (await fetch(`${base}/api/board`)).json();
    const vm1 = board.threads[0];
    const vm2 = board.threads[1];
    assert.ok(vm1 && vm2);

    // 2. Lifecycle: stop blocks actions (409), start restores
    const stopRes = await fetch(`${base}/api/computers/${vm1.id}/stop`, { method: 'POST', headers: hdrs, body: '{}' });
    assert.equal(stopRes.status, 200);
    const blockedWhileStopped = await fetch(`${base}/api/computers/${vm1.id}/actions`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ action: 'files_list' }),
    });
    assert.equal(blockedWhileStopped.status, 409);

    const startRes = await fetch(`${base}/api/computers/${vm1.id}/start`, { method: 'POST', headers: hdrs, body: '{}' });
    assert.equal(startRes.status, 200);

    // 3. Per-computer permissions & harness switch
    const permOff = await fetch(`${base}/api/computers/${vm1.id}/permissions`, {
      method: 'PATCH',
      headers: hdrs,
      body: JSON.stringify({ files: false, harnessId: 'langgraph-ts' }),
    });
    assert.equal(permOff.status, 200);
    const permOffJson = await permOff.json();
    assert.equal(permOffJson.status.harnessId, 'langgraph-ts');

    const deniedFiles = await fetch(`${base}/api/computers/${vm1.id}/actions`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ action: 'files_list' }),
    });
    assert.equal(deniedFiles.status, 403);

    await fetch(`${base}/api/computers/${vm1.id}/permissions`, {
      method: 'PATCH',
      headers: hdrs,
      body: JSON.stringify({ files: true }),
    });

    // 4. Sandboxed workspace files (write, read, list, path traversal blocked)
    const writeRes = await fetch(`${base}/api/computers/${vm1.id}/actions`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ action: 'files_write', input: { path: 'notes/demo.md', contents: 'Hello Open Hop!' } }),
    });
    assert.equal(writeRes.status, 200);

    const readRes = await fetch(`${base}/api/computers/${vm1.id}/actions`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ action: 'files_read', input: { path: 'notes/demo.md' } }),
    });
    assert.equal(readRes.status, 200);
    const readJson = await readRes.json();
    assert.equal(readJson.result.contents, 'Hello Open Hop!');

    const traversalRes = await fetch(`${base}/api/computers/${vm1.id}/actions`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ action: 'files_read', input: { path: '../etc/passwd' } }),
    });
    assert.equal(traversalRes.status, 400);

    // 5. Live browser navigate (mocked fetchImpl) + SSRF private IP block
    const navRes = await fetch(`${base}/api/computers/${vm1.id}/actions`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ action: 'navigate', input: { url: 'https://example.com' } }),
    });
    assert.equal(navRes.status, 200);
    const navJson = await navRes.json();
    assert.equal(navJson.result.title, 'Example Live Docs');
    assert.ok(navJson.result.refs.some((r) => r.label === 'Read Guide'));

    const ssrfRes = await fetch(`${base}/api/computers/${vm1.id}/actions`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ action: 'navigate', input: { url: 'http://127.0.0.1:8789/api/health' } }),
    });
    assert.equal(ssrfRes.status, 403);

    // 6. Human <-> Bot Takeover blocks agent actions (409) until released
    const takeRes = await fetch(`${base}/api/computers/${vm1.id}/take`, { method: 'POST', headers: hdrs, body: '{}' });
    assert.equal(takeRes.status, 200);
    const agentBlocked = await fetch(`${base}/api/computers/${vm1.id}/actions`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ action: 'snapshot', actor: 'agent' }),
    });
    assert.equal(agentBlocked.status, 409);

    const releaseRes = await fetch(`${base}/api/computers/${vm1.id}/release`, { method: 'POST', headers: hdrs, body: '{}' });
    assert.equal(releaseRes.status, 200);

    // 7. Fail-closed Approval Policy Gate: agent exec -> 202 waiting -> allow_once executes!
    const execWaitRes = await fetch(`${base}/api/computers/${vm1.id}/actions`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ action: 'exec', input: { command: 'ls' }, actor: 'agent' }),
    });
    assert.equal(execWaitRes.status, 202);
    const execWaitJson = await execWaitRes.json();
    assert.equal(execWaitJson.waiting, true);
    assert.ok(execWaitJson.approval.id);

    const decideRes = await fetch(`${base}/api/approvals/${execWaitJson.approval.id}/decide`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ decision: 'allow_once' }),
    });
    assert.equal(decideRes.status, 200);
    const decideJson = await decideRes.json();
    assert.equal(decideJson.approval.status, 'approved');
    assert.match(decideJson.execution.result.stdout, /notes\/demo\.md/);

    // 8. Bot-to-Bot Handoff copies context file & wires branch link
    const handoffRes = await fetch(`${base}/api/computers/${vm1.id}/handoff`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ toThreadId: vm2.id, note: 'Continue docs review on VM-02' }),
    });
    assert.equal(handoffRes.status, 201);
    const handoffJson = await handoffRes.json();
    assert.ok(handoffJson.copied.length >= 1);

    // 9. Reusable Skill creation & replay
    const skillCreate = await fetch(`${base}/api/skills`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({
        name: 'Quick Workspace Audit',
        description: 'Lists files and snapshots browser',
        steps: [{ action: 'files_list' }, { action: 'snapshot' }],
      }),
    });
    assert.equal(skillCreate.status, 201);
    const { skill } = await skillCreate.json();

    const skillRun = await fetch(`${base}/api/computers/${vm2.id}/skills/${skill.id}/run`, {
      method: 'POST',
      headers: hdrs,
      body: '{}',
    });
    assert.equal(skillRun.status, 200);
    const skillRunJson = await skillRun.json();
    assert.equal(skillRunJson.results.length, 2);

    // 10. Cross-device multiplayer presence & audit trail
    const presRes = await fetch(`${base}/api/room/presence`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ clientId: 'peer-alpha', handle: 'kai', color: '#2b7a57', x: 420, y: 210 }),
    });
    assert.equal(presRes.status, 200);
    const presJson = await presRes.json();
    assert.equal(presJson.livePeers['peer-alpha'].handle, 'kai');

    const auditRes = await fetch(`${base}/api/audit`);
    assert.equal(auditRes.status, 200);
    const { audit } = await auditRes.json();
    assert.ok(audit.length >= 5);
  } finally {
    server.close();
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
});
