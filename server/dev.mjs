import { spawn } from 'node:child_process';
import { createAppServer } from './index.mjs';
import { PadRegistry } from './pad-registry.mjs';

const apiPort = Number(process.env.PORT || 8789);
const server = createAppServer({ pads: new PadRegistry() });

server.listen(apiPort, '127.0.0.1', () => {
  console.log(`[open-hop] API ready at http://127.0.0.1:${apiPort}`);
  const vite = spawn('npx', ['vite', '--host', 'localhost', '--port', '5179'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  vite.on('exit', (code) => {
    server.close();
    process.exit(code ?? 0);
  });
  process.on('SIGINT', () => {
    vite.kill('SIGINT');
    server.close();
    process.exit(0);
  });
});
