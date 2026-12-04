import { validateSafePublicUrl } from './computer-runtime.mjs';

const BASE = 'https://api.browserbase.com/v1/sessions';
export const REMOTE_BROWSER_TTL = 300;

export function remoteBrowserConfigured() {
  return Boolean(process.env.BROWSERBASE_API_KEY && process.env.BROWSERBASE_PROJECT_ID);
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
        if (!page) return fail();
        send(2, 'Target.attachToTarget', { targetId: page.targetId, flatten: true });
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
  return browserbase(`/${encodeURIComponent(id)}`, {
    projectId: process.env.BROWSERBASE_PROJECT_ID,
    status: 'REQUEST_RELEASE',
  });
}
