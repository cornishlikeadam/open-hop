import { spawn } from 'node:child_process';
import { createAppServer } from './index.mjs';
import { PadRegistry } from './pad-registry.mjs';
import { shutdownSharedOpenWorkerCoach } from './openworker-coach.mjs';

const apiPort = Number(process.env.PORT || 8789);
const server = createAppServer({ pads: new PadRegistry() });

// Close the OpenWorker runtime (if it started) before exiting, but never wait
// more than a few seconds for it.
let stopping = false;
async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  server.close();
  await Promise.race([shutdownSharedOpenWorkerCoach().catch(() => {}), new Promise((r) => setTimeout(r, 10_000))]);
  process.exit(code);
}

server.listen(apiPort, '127.0.0.1', () => {
  console.log(`[open-hop] API ready at http://127.0.0.1:${apiPort}`);
  const vite = spawn('npx', ['vite', '--host', 'localhost', '--port', '5179'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  vite.on('exit', (code) => stop(code ?? 0));
  const onSignal = (signal) => {
    vite.kill(signal);
    stop(0);
  };
  process.on('SIGINT', () => onSignal('SIGINT'));
  process.on('SIGTERM', () => onSignal('SIGTERM'));
});
