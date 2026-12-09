import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSessionRecap, recapMarkdown, rankRuns } from '../src/lib/desk-recap.js';

test('buildSessionRecap counts finished work, not presence', () => {
  const room = {
    title: 'ATP and active recall',
    members: [{ id: 'a' }, { id: 'b', isSample: true }],
    messages: [{ id: 'm1', body: 'hi' }, { id: 'm2', body: 'joined', isSystem: true }],
    nodes: [
      { id: 'n1', kind: 'source', title: 'Kiwix · ATP', sourceUrl: 'https://example.org/atp' },
      { id: 'n2', kind: 'video', title: 'Khan Academy', sourceUrl: 'https://youtube.com/watch?v=x' },
      { id: 'n3', kind: 'note', title: 'My note' },
      { id: 'n4', kind: 'ai-note', title: 'Coach answer' },
    ],
  };
  const recap = buildSessionRecap({
    room,
    completedSteps: { watched: true, pinned: true, aiSaved: true },
    nowMs: 1000,
  });
  assert.equal(recap.sources.length, 2);
  assert.equal(recap.notesCount, 2);
  assert.equal(recap.participants, 1);
  assert.ok(recap.finished.some((f) => f.label === 'Sources pinned' && f.count === 2));
  assert.ok(recap.finished.some((f) => f.label === 'Messages sent' && f.count === 1));
  assert.ok(!recap.finished.some((f) => /partner|participant|room/i.test(f.label))); // presence never ranks
  assert.equal(recap.checklist.filter((s) => s.done).length, 3);
  // next step is the first undone checklist item, never a "come back tomorrow" nag
  assert.equal(recap.nextStep, 'Invited a partner');
});

test('recapMarkdown keeps source attribution and next step', () => {
  const recap = buildSessionRecap({
    room: { title: 'WebRTC', nodes: [{ id: 'n1', kind: 'source', title: 'MDN WebRTC', sourceUrl: 'https://developer.mozilla.org/webrtc' }] },
    completedSteps: { pinned: true },
  });
  const md = recapMarkdown(recap);
  assert.ok(md.includes('# Session recap — WebRTC'));
  assert.ok(md.includes('- MDN WebRTC — https://developer.mozilla.org/webrtc'));
  assert.ok(md.includes('## Next step'));
});

test('recapMarkdown marks local sources honestly', () => {
  const recap = buildSessionRecap({
    room: { title: 'Local', nodes: [{ id: 'n1', kind: 'source', title: 'Offline pack', sourceUrl: null }] },
    completedSteps: {},
  });
  assert.ok(recapMarkdown(recap).includes('(local source)'));
});

test('empty sessions still render and suggest a first real action', () => {
  const recap = buildSessionRecap({ room: { title: 'Empty', nodes: [] }, completedSteps: {} });
  assert.ok(recap.finished.length === 0);
  assert.ok(recapMarkdown(recap).includes('Nothing saved yet.'));
  assert.equal(recap.nextStep, 'Pin your first source — one tap from the map column.');
});

test('rankRuns puts finished work above a run that only started', () => {
  const runs = rankRuns([
    { id: 'r1', status: 'running', startedAt: 300 },
    { id: 'r2', status: 'done', startedAt: 100, endedAt: 200 },
    { id: 'r3', status: 'stopped', startedAt: 50, endedAt: 400 },
    { id: 'r4', status: 'done', startedAt: 500, endedAt: 600 },
  ]);
  assert.deepEqual(runs.map((r) => r.id), ['r4', 'r2', 'r1', 'r3']);
});
