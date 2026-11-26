import http from 'node:http';
import crypto from 'node:crypto';
import {
  SESSION_COOKIE,
  CSRF_COOKIE,
  SESSION_TTL_SECONDS,
  signSession,
  verifySession,
  createCsrfToken,
  verifyCsrfToken,
  parseCookies,
  serializeCookie,
} from './crypto.mjs';
import { BoardStore } from './store.mjs';
import { generateDesignVariants } from './generator.mjs';
import { loadLocalEnv, detectConfiguredProvider } from './env.mjs';

loadLocalEnv();

const AVATAR_COLORS = ['#b82914', '#1254a1', '#2b7a57', '#7c3f1c', '#5b3a82'];

function readJson(req, limit = 128 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON body'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function send(res, status, data, extraCookies = []) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
  };
  if (extraCookies.length) headers['Set-Cookie'] = extraCookies;
  res.writeHead(status, headers);
  res.end(JSON.stringify(data));
}

function sameOriginOk(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // same-origin non-CORS or curl/test
  try {
    const o = new URL(origin);
    const host = (req.headers.host || '').split(':')[0];
    return o.hostname === host || o.hostname === 'localhost' || o.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

export function createAppServer({ store = new BoardStore(), secret = process.env.OPENLANE_SECRET || 'dev-lamp-bunny-openlane-secret-change-in-prod' } = {}) {
  const isProd = process.env.NODE_ENV === 'production';

  function getSession(req) {
    const cookies = parseCookies(req.headers.cookie);
    return verifySession(cookies[SESSION_COOKIE], secret);
  }

  function ensureCsrfCookie(req) {
    const cookies = parseCookies(req.headers.cookie);
    if (verifyCsrfToken(cookies[CSRF_COOKIE], secret)) {
      return { csrfToken: cookies[CSRF_COOKIE], cookie: null };
    }
    const csrfToken = createCsrfToken(secret);
    const cookie = serializeCookie(CSRF_COOKIE, csrfToken, {
      httpOnly: false,
      sameSite: 'Lax',
      secure: isProd,
      maxAge: SESSION_TTL_SECONDS,
    });
    return { csrfToken, cookie };
  }

  function verifyWriteGuard(req) {
    if (!sameOriginOk(req)) return { ok: false, status: 403, error: 'Cross-origin write refused.' };
    const cookies = parseCookies(req.headers.cookie);
    const headerToken = req.headers['x-csrf-token'];
    const cookieToken = cookies[CSRF_COOKIE];
    if (!headerToken || !cookieToken || headerToken !== cookieToken || !verifyCsrfToken(headerToken, secret)) {
      return { ok: false, status: 403, error: 'Missing or invalid CSRF token. Refresh session and retry.' };
    }
    return { ok: true };
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    const pathname = url.pathname;
    const method = req.method || 'GET';

    try {
      // GET /api/session -> returns current signed-cookie session + CSRF token
      if (method === 'GET' && pathname === '/api/session') {
        const session = getSession(req);
        const { csrfToken, cookie } = ensureCsrfCookie(req);
        return send(
          res,
          200,
          {
            user: session
              ? { id: session.uid, handle: session.handle, role: session.role, color: session.color }
              : null,
            csrfToken,
          },
          cookie ? [cookie] : []
        );
      }

      // POST /api/session -> clean-room handle sign-in (issues HttpOnly signed cookie)
      if (method === 'POST' && pathname === '/api/session') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const body = await readJson(req);
        const rawHandle = String(body.handle || '').trim().replace(/^@+/, '');
        if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{1,23}$/.test(rawHandle)) {
          return send(res, 400, {
            error: 'Use 2–24 letters, numbers, hyphens, or underscores for your handle.',
          });
        }
        const role = ['Designer', 'Builder', 'Guest'].includes(body.role) ? body.role : 'Designer';
        const color = AVATAR_COLORS.includes(body.color)
          ? body.color
          : AVATAR_COLORS[rawHandle.length % AVATAR_COLORS.length];

        const user = {
          id: `u-${crypto.createHash('sha256').update(rawHandle.toLowerCase()).digest('hex').slice(0, 10)}`,
          handle: rawHandle.toLowerCase(),
          role,
          color,
        };
        const token = signSession(user, secret);
        const sessionCookie = serializeCookie(SESSION_COOKIE, token, {
          httpOnly: true,
          sameSite: 'Lax',
          secure: isProd,
          maxAge: SESSION_TTL_SECONDS,
        });
        return send(res, 200, { user }, [sessionCookie]);
      }

      // DELETE /api/session -> sign out (expires HttpOnly cookie)
      if (method === 'DELETE' && pathname === '/api/session') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const expired = serializeCookie(SESSION_COOKIE, '', {
          httpOnly: true,
          sameSite: 'Lax',
          secure: isProd,
          maxAge: 0,
        });
        return send(res, 200, { user: null }, [expired]);
      }

      // GET /api/board -> full open-lane board snapshot
      if (method === 'GET' && pathname === '/api/board') {
        return send(res, 200, store.getBoard());
      }

      // POST /api/lanes -> add a new open lane
      if (method === 'POST' && pathname === '/api/lanes') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Pick a handle first to create a lane.' });
        const body = await readJson(req);
        if (!String(body.title || '').trim()) {
          return send(res, 400, { error: 'Lane title is required.' });
        }
        const lane = store.createLane(body);
        return send(res, 201, { lane, board: store.getBoard() });
      }

      // POST /api/threads -> spawn a new agentic computer on the pad (max 20)
      if (method === 'POST' && pathname === '/api/threads') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Pick a handle first to spawn a computer.' });
        const body = await readJson(req);
        if (!String(body.title || '').trim() || !String(body.body || '').trim()) {
          return send(res, 400, { error: 'Computer name and initial task are required.' });
        }
        const author = { id: session.uid, handle: session.handle, role: session.role, color: session.color };
        try {
          const thread = store.createThread({ ...body, author });
          return send(res, 201, { thread, board: store.getBoard() });
        } catch (err) {
          return send(res, err.statusCode || 400, { error: err.message });
        }
      }

      // PATCH /api/threads/:id -> move lane, pin, resolve, star
      const threadMatch = pathname.match(/^\/api\/threads\/([^/]+)$/);
      if (method === 'PATCH' && threadMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Pick a handle first to update threads.' });
        const body = await readJson(req);
        const patch = { ...body };
        if (body.toggleStar) patch.toggleStarBy = session.uid;
        const thread = store.updateThread(decodeURIComponent(threadMatch[1]), patch);
        if (!thread) return send(res, 404, { error: 'Thread not found.' });
        return send(res, 200, { thread, board: store.getBoard() });
      }

      // POST /api/threads/:id/messages -> post a reply
      const msgPostMatch = pathname.match(/^\/api\/threads\/([^/]+)\/messages$/);
      if (method === 'POST' && msgPostMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Pick a handle first to reply.' });
        const body = await readJson(req);
        if (!String(body.body || '').trim()) {
          return send(res, 400, { error: 'Reply body cannot be empty.' });
        }
        const author = { id: session.uid, handle: session.handle, role: session.role, color: session.color };
        const result = store.addMessage(decodeURIComponent(msgPostMatch[1]), { ...body, author });
        if (!result) return send(res, 404, { error: 'Thread not found.' });
        return send(res, 201, { ...result, board: store.getBoard() });
      }

      // DELETE /api/threads/:threadId/messages/:msgId -> delete reply (auto-cleans empty thread)
      const msgDelMatch = pathname.match(/^\/api\/threads\/([^/]+)\/messages\/([^/]+)$/);
      if (method === 'DELETE' && msgDelMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Sign in first.' });
        const result = store.deleteMessage(
          decodeURIComponent(msgDelMatch[1]),
          decodeURIComponent(msgDelMatch[2])
        );
        if (!result) return send(res, 404, { error: 'Message not found.' });
        return send(res, 200, { ...result, board: store.getBoard() });
      }

      // POST /api/threads/:threadId/messages/:msgId/reactions -> toggle emoji reaction
      const reactMatch = pathname.match(/^\/api\/threads\/([^/]+)\/messages\/([^/]+)\/reactions$/);
      if (method === 'POST' && reactMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Pick a handle first to react.' });
        const body = await readJson(req);
        const emoji = String(body.emoji || '').trim().slice(0, 8);
        if (!emoji) return send(res, 400, { error: 'Emoji required.' });
        const thread = store.toggleReaction(
          decodeURIComponent(reactMatch[1]),
          decodeURIComponent(reactMatch[2]),
          emoji,
          session.uid
        );
        if (!thread) return send(res, 404, { error: 'Message not found.' });
        return send(res, 200, { thread, board: store.getBoard() });
      }

      // POST /api/pins -> drop a spatial design pin linked to a thread
      if (method === 'POST' && pathname === '/api/pins') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Pick a handle first to drop pins.' });
        const body = await readJson(req);
        if (!body.threadId) return send(res, 400, { error: 'threadId is required.' });
        const author = { id: session.uid, handle: session.handle, role: session.role, color: session.color };
        const result = store.addPin({ ...body, author });
        return send(res, 201, { ...result, board: store.getBoard() });
      }

      // POST /api/links -> connect two browser cards on the visual mind map
      if (method === 'POST' && pathname === '/api/links') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Pick a handle first to connect cards.' });
        const body = await readJson(req);
        const link = store.addLink(body);
        if (!link) return send(res, 400, { error: 'Select two different cards to connect.' });
        return send(res, 201, { link, board: store.getBoard() });
      }

      // DELETE /api/links/:id -> remove a mind-map connector
      const linkDelMatch = pathname.match(/^\/api\/links\/([^/]+)$/);
      if (method === 'DELETE' && linkDelMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Pick a handle first to remove links.' });
        const ok = store.deleteLink(decodeURIComponent(linkDelMatch[1]));
        if (!ok) return send(res, 404, { error: 'Link not found.' });
        return send(res, 200, { ok: true, board: store.getBoard() });
      }

      // POST /api/computers/:id/run -> run an agentic task on a pad computer
      const compRunMatch = pathname.match(/^\/api\/computers\/([^/]+)\/run$/);
      if (method === 'POST' && compRunMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Pick a handle first to run agentic tasks.' });
        const body = await readJson(req);
        if (!String(body.command || '').trim()) {
          return send(res, 400, { error: 'Command or agent prompt is required.' });
        }
        const author = { id: session.uid, handle: session.handle, role: session.role, color: session.color };
        const result = store.runComputerTask(decodeURIComponent(compRunMatch[1]), {
          command: body.command,
          author,
        });
        if (!result) return send(res, 404, { error: 'Agentic computer not found.' });
        return send(res, 201, { ...result, board: store.getBoard() });
      }

      // POST /api/room/beacon -> broadcast a live multiplayer "Hop Here" sync beacon
      if (method === 'POST' && pathname === '/api/room/beacon') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        const body = await readJson(req);
        const author = session
          ? { id: session.uid, handle: session.handle, color: session.color }
          : { id: 'guest', handle: 'guest-hopper', color: '#1254a1' };
        const beacon = store.triggerBeacon({ ...body, author });
        return send(res, 201, { beacon, board: store.getBoard() });
      }

      // POST /api/room/poll/vote -> vote in the live multiplayer Group Pulse poll
      if (method === 'POST' && pathname === '/api/room/poll/vote') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        const body = await readJson(req);
        const voterKey = session ? session.uid : String(body.voterKey || 'guest-voter');
        const poll = store.votePoll(body.optionId, voterKey);
        if (!poll) return send(res, 400, { error: 'Unknown poll option.' });
        return send(res, 200, { poll, board: store.getBoard() });
      }

      // POST /api/templates/apply -> load a curated starter mind map onto the Open Hop pad
      if (method === 'POST' && pathname === '/api/templates/apply') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const body = await readJson(req);
        const board = store.applyTemplate(String(body.templateId || ''));
        if (!board) return send(res, 400, { error: 'Unknown starter map template.' });
        return send(res, 200, { board });
      }

      // GET /api/overlay/status -> report whether a live AI provider key is active (never leaks key)
      if (method === 'GET' && pathname === '/api/overlay/status') {
        const cfg = detectConfiguredProvider(process.env);
        return send(res, 200, {
          configured: Boolean(cfg),
          provider: cfg?.provider || null,
          model: cfg?.model || null,
        });
      }

      // POST /api/overlay/generate -> generate 3 WCAG-verified Pop-Clay variants (live AI + local guardrail)
      if (method === 'POST' && pathname === '/api/overlay/generate') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const body = await readJson(req);
        const result = await generateDesignVariants(body);
        return send(res, 200, result);
      }

      return send(res, 404, { error: 'Endpoint not found.' });
    } catch (err) {
      return send(res, err.status || 500, { error: err.message || 'Server error.' });
    }
  });
}

// Run standalone if invoked directly
if (process.argv[1] && process.argv[1].endsWith('server/index.mjs')) {
  const port = Number(process.env.PORT || 8789);
  const server = createAppServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`[open-lane-api] listening on http://127.0.0.1:${port}`);
  });
}
