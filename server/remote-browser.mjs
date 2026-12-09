import { validateSafePublicUrl } from './computer-runtime.mjs';

const BASE = 'https://api.browserbase.com/v1/sessions';
export const REMOTE_BROWSER_TTL = 300;

// Steel (STEEL_API_KEY) is preferred: $30 of free credits is about 300 browser
// hours. Browserbase (BROWSERBASE_API_KEY + BROWSERBASE_PROJECT_ID) is the fallback.
export function remoteProvider() {
  if (process.env.STEEL_API_KEY) return 'steel';
  if (process.env.BROWSERBASE_API_KEY && process.env.BROWSERBASE_PROJECT_ID) return 'browserbase';
  return null;
}

export function remoteBrowserConfigured() {
  return Boolean(remoteProvider());
}

async function steel(path, body) {
  const response = await fetch(`https://api.steel.dev/v1/sessions${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'steel-api-key': process.env.STEEL_API_KEY, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) throw new Error('The remote browser service could not complete the request.');
  return response.json();
}

async function createSteelBrowser(url) {
  const session = await steel('', { timeout: REMOTE_BROWSER_TTL * 1000, blockAds: true, dimensions: { width: 1280, height: 800 } });
  const id = `steel-${session.id}`;
  try {
    const ws = session.websocketUrl || `wss://connect.steel.dev?apiKey=${process.env.STEEL_API_KEY}&sessionId=${session.id}`;
    await openPage(ws.includes('apiKey=') ? ws : `${ws}${ws.includes('?') ? '&' : '?'}apiKey=${process.env.STEEL_API_KEY}`, url);
    const base = session.debugUrl || session.sessionViewerUrl;
    if (!base || new URL(base).protocol !== 'https:') throw new Error('Missing secure live view.');
    const view = new URL(base);
    view.searchParams.set('interactive', 'true');
    view.searchParams.set('showControls', 'false');
    return { id, viewUrl: view.toString(), expiresIn: REMOTE_BROWSER_TTL };
  } catch (error) {
    await releaseRemoteBrowser(id).catch(() => {});
    throw error;
  }
}

async function browserbase(path, body) {
  const response = await fetch(BASE + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'X-BB-API-Key': process.env.BROWSERBASE_API_KEY,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error('The remote browser service could not complete the request.');
  return response.json();
}

function openPage(connectUrl, url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(connectUrl);
    const finish = (error) => {
      clearTimeout(timer);
      if (socket.readyState < WebSocket.CLOSING) socket.close();
      if (error) reject(error);
      else resolve();
    };
    const fail = () => finish(new Error('The remote browser could not open this page.'));
    const timer = setTimeout(fail, 9000);
    const send = (id, method, params, sessionId) =>
      socket.send(JSON.stringify({ id, method, params, sessionId }));

    socket.addEventListener('open', () => send(1, 'Target.getTargets', {}));
    socket.addEventListener('error', fail);
    socket.addEventListener('close', fail);
    socket.addEventListener('message', (event) => {
      const { id, result, error } = JSON.parse(String(event.data));
      if (!id) return;
      if (error) return fail();
      if (id === 1) {
        const page = result.targetInfos.find((target) => target.type === 'page');
        if (page) {
          send(2, 'Target.attachToTarget', { targetId: page.targetId, flatten: true });
        } else {
          send(4, 'Target.createTarget', { url: 'about:blank' });
        }
      } else if (id === 4) {
        send(2, 'Target.attachToTarget', { targetId: result.targetId, flatten: true });
      } else if (id === 2) {
        send(3, 'Page.navigate', { url }, result.sessionId);
      } else if (id === 3) {
        if (result.errorText) return fail();
        finish();
      }
    });
  });
}

export async function createRemoteBrowser(rawUrl) {
  const url = await validateSafePublicUrl(rawUrl);
  if (remoteProvider() === 'steel') return createSteelBrowser(url);
  const session = await browserbase('', {
    projectId: process.env.BROWSERBASE_PROJECT_ID,
    keepAlive: true,
    timeout: REMOTE_BROWSER_TTL,
    browserSettings: { recordSession: false, logSession: false, solveCaptchas: false },
  });
  try {
    await openPage(session.connectUrl, url);
    const { debuggerFullscreenUrl } = await browserbase(`/${encodeURIComponent(session.id)}/debug`);
    if (new URL(debuggerFullscreenUrl).protocol !== 'https:') throw new Error('Missing secure live view.');
    return { id: session.id, viewUrl: debuggerFullscreenUrl, expiresIn: REMOTE_BROWSER_TTL };
  } catch (error) {
    // Provider TTL also releases sessions if the API or client disconnects.
    await releaseRemoteBrowser(session.id).catch(() => {});
    throw error;
  }
}

export function releaseRemoteBrowser(id) {
  if (String(id).startsWith('steel-')) return steel(`/${encodeURIComponent(String(id).slice(6))}/release`, {});
  return browserbase(`/${encodeURIComponent(id)}`, {
    projectId: process.env.BROWSERBASE_PROJECT_ID,
    status: 'REQUEST_RELEASE',
  });
}
