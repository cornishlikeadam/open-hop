import { test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { BoardStore } from '../server/store.mjs';
import { runSandboxedShell, planAgentToolCalls } from '../server/computer-runtime.mjs';

function freshStore() {
  return new BoardStore(path.join(os.tmpdir(), `open-hop-runs-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.json`));
}

const offline = async () => {
  throw new Error('offline in test');
};

test('a bare shell command runs in the sandbox and reports real output', async () => {
  const store = freshStore();
  const thread = store.state.threads.find((t) => t.id === 'thr-terminal-demo');
  thread.permissions = { ...(thread.permissions || {}), requireApprovalForShell: false };
  const { run } = await store.runComputerTask(thread.id, { command: 'pwd', author: { id: 'u1', handle: 'jev' }, fetchImpl: offline });
  assert.equal(run.status, 'done');
  assert.equal(run.steps.length, 1);
  assert.equal(run.steps[0].action, 'exec');
  assert.equal(run.steps[0].status, 'done');
  assert.match(run.steps[0].detail, /workspace/i);
  assert.equal(run.requestedBy, 'jev');
});

test('a command the sandbox does not know is blocked, not claimed as done', async () => {
  const store = freshStore();
  const thread = store.state.threads.find((t) => t.id === 'thr-terminal-demo');
  thread.permissions = { ...(thread.permissions || {}), requireApprovalForShell: false };
  const before = JSON.stringify(thread.files || {});
  const { run } = await store.runComputerTask(thread.id, {
    command: 'make my essay sound smarter',
    author: { id: 'u1', handle: 'jev' },
    fetchImpl: offline,
  });
  assert.equal(run.status, 'blocked');
  assert.equal(run.steps.length, 0, 'nothing is planned when nothing safe matched');
  assert.match(
    (await import('node:fs')).readFileSync(store.filePath, 'utf8'),
    /Nothing safe matched this request/
  );
  assert.equal(JSON.stringify(thread.files || {}), before, 'nothing may be written on a request we did not understand');
});

test('free-form tasks with no provider return an empty plan instead of a fake action', async () => {
  const plan = await planAgentToolCalls({
    command: 'make my essay sound smarter',
    thread: { computerId: 'VM-01', title: 'Desk', files: {} },
    fetchImpl: offline,
  });
  assert.equal(plan.steps.length, 0);
});

test('a URL still plans a navigate step', async () => {
  const plan = await planAgentToolCalls({
    command: 'open example.com please',
    thread: { computerId: 'VM-01', title: 'Desk', files: {} },
    fetchImpl: offline,
  });
  assert.equal(plan.steps[0].action, 'navigate');
  assert.match(plan.steps[0].input.url, /example\.com/);
});

test('the sandbox says what it cannot do, with exit 127', () => {
  const out = runSandboxedShell('ffmpeg -i a.mp4 b.mp4', { computerId: 'VM-01', files: {} });
  assert.equal(out.exitCode, 127);
  assert.match(out.stdout, /Nothing ran/);
});

test('shell commands wait for a person by default, and finished runs are not rewritten', async () => {
  const store = freshStore();
  const thread = store.state.threads.find((t) => t.id === 'thr-terminal-demo');
  const { run } = await store.runComputerTask(thread.id, { command: 'help', author: { id: 'u1', handle: 'jev' }, fetchImpl: offline });
  assert.equal(run.status, 'waiting');
  assert.equal(run.steps[0].status, 'waiting');
  assert.match(run.steps[0].detail, /Approval required/);
  const stopped = store.stopRun(run.id, { by: 'jev' });
  assert.equal(stopped.status, 'stopped');
  assert.equal(stopped.stoppedBy, 'jev');
  assert.equal(stopped.steps[0].status, 'skipped', 'a step that never ran is never reported as done');
  const again = store.stopRun(run.id, { by: 'jev' });
  assert.equal(again.status, 'stopped', 'stopping twice is harmless');
});

test('runs are listed newest first and capped', async () => {
  const store = freshStore();
  const thread = store.state.threads.find((t) => t.id === 'thr-terminal-demo');
  for (const cmd of ['pwd', 'whoami', 'date']) {
    await store.runComputerTask(thread.id, { command: cmd, author: { id: 'u1', handle: 'jev' }, fetchImpl: offline });
  }
  const runs = store.listRuns(2);
  assert.equal(runs.length, 2);
  assert.equal(runs[0].command, 'date');
});
