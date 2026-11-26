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
import { loadLocalEnv, detectConfiguredProvider, listOrchestratorEngines } from './env.mjs';
import { OPENBOT_HARNESSES } from './computer-runtime.mjs';
import { fetchYouTubeMeta } from './tab-ai.mjs';
import { runOrchestratedTask } from './ai-orchestrator.mjs';

loadLocalEnv();

const AVATAR_COLORS = ['#d93829', '#2563eb', '#16a34a', '#d97706', '#7c3aed', '#b82914', '#1254a1', '#2b7a57', '#7c3f1c', '#5b3a82'];

const DEFAULT_PROFILES = {
  kendren: {
    handle: 'kendren',
    displayName: 'Kendren',
    role: 'Founder · Robotic Discipline',
    bio: 'Building Open Hop & Lamp Bunny Mini — tactile clay hardware meets live multiplayer mind-map computers.',
    vibe: 'Tuning 90s clay arcade pads',
    color: '#d93829',
    plan: 'free',
    lampBunnyPaired: true,
    activityVisibility: 'public',
    currentActivity: {
      kind: 'building',
      label: 'Designing Open Hop Pad',
      detail: 'Sculpting clay & arcade CRT themes',
      tabId: null,
      url: 'https://open-hop-ten.vercel.app',
      updatedAt: Date.now(),
    },
    friends: ['maya', 'devon'],
    libraries: [
      {
        id: 'lib-kendren-inspo',
        title: '90s Toy & Clay Inspo',
        description: 'Industrial design references, tactile matte shells, and playful arcade UI cues.',
        category: 'Inspo',
        visibility: 'public',
        updatedAt: Date.now(),
        items: [
          { id: 'it-k1', kind: 'youtube', title: 'Lo-Fi Beats to Build Hardware To', url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk', note: 'Desk soundtrack while sketching' },
          { id: 'it-k2', kind: 'web', title: 'Are.na · 90s Consumer Electronics', url: 'https://www.are.na/explore', note: 'Curved bezels & candy buttons' },
        ],
      },
      {
        id: 'lib-kendren-friends',
        title: 'Founder Hangout Deck (Friends)',
        description: 'Unannounced Lamp Bunny Mini hardware drops and private prototype links.',
        category: 'Research',
        visibility: 'friends',
        updatedAt: Date.now(),
        items: [
          { id: 'it-k3', kind: 'terminal', title: 'Open Hop Bridge Shell', url: 'terminal://open-hop-bridge', note: 'Local sandbox command checklist' },
          { id: 'it-k4', kind: 'web', title: 'Supplier BOM & Packaging Spec', url: 'https://github.com', note: 'Shared with inner circle only' },
        ],
      },
    ],
  },
  maya: {
    handle: 'maya',
    displayName: 'Maya Chen',
    role: 'Industrial Designer',
    bio: 'Sculpting matte clay silhouettes, 2700K optics, and spatial sound cues.',
    vibe: 'Reviewing Lamp Bunny shaders',
    color: '#2563eb',
    plan: 'free',
    lampBunnyPaired: true,
    activityVisibility: 'public',
    currentActivity: {
      kind: 'watching',
      label: 'Watching · Clay Material Study',
      detail: 'YouTube embed · 2700K diffuser test',
      tabId: null,
      url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
      updatedAt: Date.now(),
    },
    friends: ['kendren', 'aria'],
    libraries: [
      {
        id: 'lib-maya-clay',
        title: 'Matte Ceramic & 2700K Lighting',
        description: 'Public reference shelf of warm desk lamps, Japanese stationery, and tactile dials.',
        category: 'Design',
        visibility: 'public',
        updatedAt: Date.now(),
        items: [
          { id: 'it-m1', kind: 'web', title: 'Dieter Rams 10 Principles Reference', url: 'https://www.vitsoe.com/us/about/good-design', note: 'Restraint + honest hardware' },
          { id: 'it-m2', kind: 'youtube', title: 'Studio Desk Ambient & Optics', url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk', note: 'Color temperature study' },
        ],
      },
      {
        id: 'lib-maya-wip',
        title: 'Unfinished Lamp Bunny CAD Drops',
        description: 'Friends-only shell iterations and silicone foot tolerances.',
        category: 'Hardware',
        visibility: 'friends',
        updatedAt: Date.now(),
        items: [
          { id: 'it-m3', kind: 'web', title: 'Revision C CAD Diff Notes', url: 'https://github.com', note: 'Check ear seam fillet radius' },
        ],
      },
    ],
  },
  devon: {
    handle: 'devon',
    displayName: 'Devon Brooks',
    role: 'Systems Builder',
    bio: 'Open-source terminals, WebRTC voice rooms, and zero-bloat local agents.',
    vibe: 'Wiring real xterm sandboxes',
    color: '#16a34a',
    plan: 'free',
    lampBunnyPaired: false,
    activityVisibility: 'friends',
    currentActivity: {
      kind: 'terminal',
      label: 'Running Shell · xterm Sandbox',
      detail: 'Testing WebContainer + Supabase Realtime',
      tabId: null,
      url: 'terminal://devon-shell',
      updatedAt: Date.now(),
    },
    friends: ['kendren'],
    libraries: [
      {
        id: 'lib-devon-oss',
        title: 'Open-Source Cloud Stack',
        description: 'Free-tier Supabase, Groq Llama 3.3, WebRTC STUN, and Oracle ARM notes.',
        category: 'Stack',
        visibility: 'public',
        updatedAt: Date.now(),
        items: [
          { id: 'it-d1', kind: 'web', title: 'Supabase Realtime Broadcast Docs', url: 'https://supabase.com/docs/guides/realtime', note: 'Sub-50ms cursor & voice signaling' },
          { id: 'it-d2', kind: 'terminal', title: 'Quick Health Check Shell', url: 'terminal://health-check', note: 'curl /api/health' },
        ],
      },
      {
        id: 'lib-devon-bench',
        title: 'Private Agent Benchmarks',
        description: 'Friends-only latency tests comparing Groq, Gemini Flash, and local Ollama.',
        category: 'AI',
        visibility: 'friends',
        updatedAt: Date.now(),
        items: [
          { id: 'it-d3', kind: 'web', title: 'Groq vs Gemini Throughput Notes', url: 'https://console.groq.com', note: 'Llama 3.3 70B averages ~300 tok/s' },
        ],
      },
    ],
  },
  aria: {
    handle: 'aria',
    displayName: 'Aria Vance',
    role: 'Creative Researcher',
    bio: 'Collecting 90s hardware references, YouTube deep dives, and offline knowledge libraries.',
    vibe: 'Curating moodboard tabs',
    color: '#7c3aed',
    plan: 'free',
    lampBunnyPaired: false,
    activityVisibility: 'public',
    currentActivity: {
      kind: 'browsing',
      label: 'Curating · Late-Night Moodboard',
      detail: 'Comparing 3 inspo boards side-by-side',
      tabId: null,
      url: 'https://www.are.na/explore',
      updatedAt: Date.now(),
    },
    friends: ['maya'],
    libraries: [
      {
        id: 'lib-aria-watch',
        title: 'Deep-Dive Watchlist',
        description: 'Favorite founder talks, retro synth documentaries, and maker essays.',
        category: 'Watchlist',
        visibility: 'public',
        updatedAt: Date.now(),
        items: [
          { id: 'it-a1', kind: 'youtube', title: 'Lofi Study & Research Stream', url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk', note: 'Always open in Tab 1' },
        ],
      },
      {
        id: 'lib-aria-vault',
        title: 'Friends Study Notes & Bookmarks',
        description: 'Shared assignment drafts and curated readings for friends.',
        category: 'Study',
        visibility: 'friends',
        updatedAt: Date.now(),
        items: [
          { id: 'it-a2', kind: 'web', title: 'Interactive Spatial Interfaces Paper', url: 'https://arxiv.org', note: 'Section 3 on canvas clustering' },
        ],
      },
    ],
  },
};

function readJson(req, limit = 256 * 1024) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string') {
    try {
      return Promise.resolve(req.body.trim() ? JSON.parse(req.body) : {});
    } catch {
      return Promise.reject(Object.assign(new Error('Invalid JSON body'), { status: 400 }));
    }
  }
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
    const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
    const host = (forwardedHost || req.headers.host || '').split(':')[0];
    return (
      o.hostname === host ||
      o.hostname === 'localhost' ||
      o.hostname === '127.0.0.1' ||
      o.hostname.endsWith('.vercel.app')
    );
  } catch {
    return false;
  }
}

export function createRequestHandler({
  store = new BoardStore(),
  secret = process.env.OPENLANE_SECRET || process.env.OPENHOP_SECRET || 'dev-lamp-bunny-openlane-secret-change-in-prod',
  fetchImpl = fetch,
} = {}) {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const profiles = new Map(
    Object.entries(DEFAULT_PROFILES).map(([k, v]) => [k, structuredClone(v)])
  );

  function getOrBuildProfile(handle, fallback = {}) {
    const key = String(handle || '').trim().replace(/^@+/, '').toLowerCase();
    if (!key) return null;
    const existing = profiles.get(key);
    if (existing) return existing;
    return {
      handle: key,
      displayName: fallback.displayName || key,
      role: fallback.role || 'Builder',
      bio: fallback.bio || 'Exploring Open Hop live mind-map computers.',
      vibe: fallback.vibe || 'Live on the pad',
      color: fallback.color || '#2563eb',
      plan: 'free',
      lampBunnyPaired: Boolean(fallback.lampBunnyPaired),
      activityVisibility: 'public',
      currentActivity: {
        kind: 'browsing',
        label: 'Exploring Open Hop Pad',
        detail: 'Live on the spatial desk',
        tabId: null,
        url: null,
        updatedAt: Date.now(),
      },
      friends: ['maya', 'devon'],
      libraries: [
        {
          id: `lib-${key}-starter`,
          title: 'Everyday Desk Shelf',
          description: 'Quick-launch links, streams, and working tabs.',
          category: 'Inspo',
          visibility: 'public',
          updatedAt: Date.now(),
          items: [
            { id: `it-${key}-1`, kind: 'youtube', title: 'Lo-Fi Study & Build Stream', url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk', note: 'Background focus stream' },
          ],
        },
      ],
    };
  }

  function ensureProfile(handle, fallback = {}) {
    const key = String(handle || '').trim().replace(/^@+/, '').toLowerCase();
    if (!key) return null;
    if (!profiles.has(key)) {
      profiles.set(key, getOrBuildProfile(key, fallback));
    }
    return profiles.get(key);
  }

  function projectProfileForViewer(profile, viewerHandle = null, { asAudience = null } = {}) {
    const viewer = viewerHandle ? String(viewerHandle).trim().replace(/^@+/, '').toLowerCase() : null;
    const isOwner = Boolean(viewer && viewer === profile.handle);
    const friendsList = Array.isArray(profile.friends) ? profile.friends : [];
    const viewerProfile = viewer ? profiles.get(viewer) : null;
    const isFriend = Boolean(
      !isOwner &&
        viewer &&
        (friendsList.includes(viewer) || (Array.isArray(viewerProfile?.friends) && viewerProfile.friends.includes(profile.handle)))
    );

    let effectiveAudience = isOwner ? 'owner' : isFriend ? 'friend' : 'public';
    if (isOwner && (asAudience === 'friend' || asAudience === 'public')) {
      effectiveAudience = asAudience;
    }

    const allLibs = Array.isArray(profile.libraries) ? profile.libraries : [];
    const visibleLibraries = [];
    const lockedLibraries = [];
    for (const lib of allLibs) {
      const vis = lib.visibility || 'public';
      if (effectiveAudience === 'owner') {
        visibleLibraries.push(lib);
      } else if (effectiveAudience === 'friend') {
        if (vis === 'public' || vis === 'friends') visibleLibraries.push(lib);
      } else {
        if (vis === 'public') {
          visibleLibraries.push(lib);
        } else if (vis === 'friends') {
          lockedLibraries.push({
            id: lib.id,
            title: lib.title,
            category: lib.category || 'Collection',
            visibility: 'friends',
            itemCount: Array.isArray(lib.items) ? lib.items.length : 0,
          });
        }
      }
    }

    const actVis = profile.activityVisibility || 'public';
    const canSeeActivity =
      effectiveAudience === 'owner' ||
      actVis === 'public' ||
      (actVis === 'friends' && effectiveAudience === 'friend');

    return {
      ...profile,
      friends: isOwner || isFriend ? friendsList : [],
      friendsCount: friendsList.length,
      relationship: isOwner ? 'owner' : isFriend ? 'friend' : 'public',
      effectiveAudience,
      libraries: visibleLibraries,
      lockedLibraries,
      totalLibrariesCount: allLibs.length,
      activityVisibility: actVis,
      currentActivity: canSeeActivity ? profile.currentActivity || null : null,
      activityLocked: !canSeeActivity && actVis === 'friends',
    };
  }

  function getSession(req) {
    const cookies = parseCookies(req.headers.cookie);
    return verifySession(cookies[SESSION_COOKIE], secret);
  }

  function actorFromReq(req) {
    const session = getSession(req);
    if (session) {
      return { id: session.uid, handle: session.handle, role: session.role, color: session.color, signedIn: true };
    }
    return { id: 'guest-hopper', handle: 'guest-hopper', role: 'Guest', color: '#2563eb', signedIn: false };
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

  return async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    const routeParam = url.searchParams.get('__route');
    const pathname = routeParam ? `/api/${routeParam.replace(/^\/+/, '')}` : url.pathname;
    const method = req.method || 'GET';

    try {
      // GET /api/health -> OpenBot-compatible runtime & harness status
      if (method === 'GET' && pathname === '/api/health') {
        const cfg = detectConfiguredProvider(process.env);
        const b = store.getBoard();
        return send(res, 200, {
          ok: true,
          product: 'Open Hop by Robotic Discipline',
          backendProtocol: 'openbot-opendots-v1',
          deployment: process.env.VERCEL ? 'vercel-serverless' : 'local-node',
          computers: { active: b.threads.length, max: b.maxComputers || 20 },
          approvalsWaiting: (b.approvals || []).filter((a) => a.status === 'waiting').length,
          aiProvider: cfg ? { provider: cfg.provider, model: cfg.model } : null,
          orchestratorEngines: listOrchestratorEngines(process.env),
          supabaseConfigured: Boolean(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL),
          upstreamComputerSupervisor: Boolean(
            process.env.COMPUTER_SUPERVISOR_URL || process.env.OPENBOT_URL || process.env.OPEN_HOP_VM_SUPERVISOR_URL
          ),
          harnesses: OPENBOT_HARNESSES.length,
        });
      }

      // GET /api/harnesses -> OpenBot harness registry
      if (method === 'GET' && pathname === '/api/harnesses') {
        return send(res, 200, { harnesses: OPENBOT_HARNESSES });
      }

      // GET /api/session -> returns current signed-cookie session + CSRF token + profile
      if (method === 'GET' && pathname === '/api/session') {
        const session = getSession(req);
        const { csrfToken, cookie } = ensureCsrfCookie(req);
        const prof = session ? getOrBuildProfile(session.handle, session) : null;
        return send(
          res,
          200,
          {
            user: session
              ? {
                  id: session.uid,
                  handle: session.handle,
                  role: session.role,
                  color: session.color,
                  displayName: prof?.displayName || session.handle,
                  bio: prof?.bio || '',
                  vibe: prof?.vibe || '',
                  plan: prof?.plan || 'free',
                  lampBunnyPaired: Boolean(prof?.lampBunnyPaired),
                }
              : null,
            csrfToken,
          },
          cookie ? [cookie] : []
        );
      }

      // POST /api/session -> rich handle onboarding & sign-in (issues HttpOnly signed cookie)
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
        const role = String(body.role || 'Builder').trim().slice(0, 32) || 'Builder';
        const color = AVATAR_COLORS.includes(body.color)
          ? body.color
          : AVATAR_COLORS[rawHandle.length % AVATAR_COLORS.length];
        const handleKey = rawHandle.toLowerCase();
        const existing = ensureProfile(handleKey, { displayName: rawHandle, role, color });
        const nextProfile = {
          ...existing,
          handle: handleKey,
          displayName: String(body.displayName || existing.displayName || rawHandle).trim().slice(0, 40),
          role,
          bio: String(body.bio ?? existing.bio ?? 'Hanging out and shipping on Open Hop.').trim().slice(0, 180),
          vibe: String(body.vibe ?? existing.vibe ?? 'Browsing + building live').trim().slice(0, 64),
          color,
          plan: existing.plan || 'free',
          lampBunnyPaired: body.lampBunnyPaired !== undefined ? Boolean(body.lampBunnyPaired) : Boolean(existing.lampBunnyPaired),
          activityVisibility: ['public', 'friends', 'hidden'].includes(body.activityVisibility)
            ? body.activityVisibility
            : existing.activityVisibility || 'public',
          updatedAt: Date.now(),
        };
        profiles.set(handleKey, nextProfile);

        const user = {
          id: `u-${crypto.createHash('sha256').update(handleKey).digest('hex').slice(0, 10)}`,
          handle: handleKey,
          role,
          color,
          displayName: nextProfile.displayName,
          bio: nextProfile.bio,
          vibe: nextProfile.vibe,
          plan: nextProfile.plan,
          lampBunnyPaired: nextProfile.lampBunnyPaired,
        };
        const token = signSession(user, secret);
        const sessionCookie = serializeCookie(SESSION_COOKIE, token, {
          httpOnly: true,
          sameSite: 'Lax',
          secure: isProd,
          maxAge: SESSION_TTL_SECONDS,
        });
        return send(res, 200, { user, profile: nextProfile }, [sessionCookie]);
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

      // POST /api/threads -> spawn a new agentic computer on the pad (max 20, works for guests too)
      if (method === 'POST' && pathname === '/api/threads') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        if (!String(body.title || '').trim() || !String(body.body || '').trim()) {
          return send(res, 400, { error: 'Computer name and initial task are required.' });
        }
        const author = { id: actor.id, handle: actor.handle, role: actor.role, color: actor.color };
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

      // GET /api/computers/:id/status -> OpenBot/OpenDots computer status, permissions, control & audit
      const compStatusMatch = pathname.match(/^\/api\/computers\/([^/]+)\/status$/);
      if (method === 'GET' && compStatusMatch) {
        const status = store.getComputerStatus(decodeURIComponent(compStatusMatch[1]));
        if (!status) return send(res, 404, { error: 'Agentic computer not found.' });
        return send(res, 200, status);
      }

      // POST /api/computers/:id/(start|stop|reset) -> lifecycle controls
      const compLifeMatch = pathname.match(/^\/api\/computers\/([^/]+)\/(start|stop|reset)$/);
      if (method === 'POST' && compLifeMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const status = store.setComputerState(decodeURIComponent(compLifeMatch[1]), compLifeMatch[2], actor.handle);
        if (!status) return send(res, 404, { error: 'Agentic computer not found.' });
        return send(res, 200, { status, board: store.getBoard() });
      }

      // PATCH /api/computers/:id/permissions -> per-computer permissions & harness selection
      const compPermMatch = pathname.match(/^\/api\/computers\/([^/]+)\/permissions$/);
      if (method === 'PATCH' && compPermMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        const status = store.updateComputerPermissions(decodeURIComponent(compPermMatch[1]), body, actor.handle);
        if (!status) return send(res, 404, { error: 'Agentic computer not found.' });
        return send(res, 200, { status, board: store.getBoard() });
      }

      // POST /api/computers/:id/(take|release) -> OpenBot human <-> bot takeover handoff
      const compCtrlMatch = pathname.match(/^\/api\/computers\/([^/]+)\/(take|release)$/);
      if (method === 'POST' && compCtrlMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const status = store.controlComputer(decodeURIComponent(compCtrlMatch[1]), compCtrlMatch[2], actor);
        if (!status) return send(res, 404, { error: 'Agentic computer not found.' });
        return send(res, 200, { status, board: store.getBoard() });
      }

      // POST /api/computers/:id/actions -> direct OpenDots/OpenBot computer actions (navigate, snapshot, files_*, exec)
      const compActMatch = pathname.match(/^\/api\/computers\/([^/]+)\/actions$/);
      if (method === 'POST' && compActMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        if (!String(body.action || '').trim()) {
          return send(res, 400, { error: 'action is required.' });
        }
        const out = await store.executeComputerAction(decodeURIComponent(compActMatch[1]), {
          action: String(body.action),
          input: body.input || {},
          actor: body.actor === 'agent' ? 'agent' : 'owner',
          actorHandle: actor.handle,
          fetchImpl,
        });
        if (!out) return send(res, 404, { error: 'Agentic computer not found.' });
        return send(res, out.waiting ? 202 : 200, { ...out, board: store.getBoard() });
      }

      // POST /api/computers/:id/run -> run a real agentic prompt on a pad computer
      const compRunMatch = pathname.match(/^\/api\/computers\/([^/]+)\/run$/);
      if (method === 'POST' && compRunMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        if (!String(body.command || '').trim()) {
          return send(res, 400, { error: 'Command or agent prompt is required.' });
        }
        const result = await store.runComputerTask(decodeURIComponent(compRunMatch[1]), {
          command: body.command,
          author: actor,
          fetchImpl,
        });
        if (!result) return send(res, 404, { error: 'Agentic computer not found.' });
        return send(res, 201, { ...result, board: store.getBoard() });
      }

      // POST /api/computers/:id/handoff -> real Bot-to-Bot / Computer-to-Computer handoff
      const compHandoffMatch = pathname.match(/^\/api\/computers\/([^/]+)\/handoff$/);
      if (method === 'POST' && compHandoffMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        if (!body.toThreadId) return send(res, 400, { error: 'toThreadId is required.' });
        const out = store.handoffComputer(decodeURIComponent(compHandoffMatch[1]), String(body.toThreadId), {
          note: body.note,
          includeFiles: body.includeFiles !== false,
          author: actor,
        });
        if (!out) return send(res, 400, { error: 'Choose two different computers on this pad.' });
        return send(res, 201, { ...out, board: store.getBoard() });
      }

      // POST /api/computers/:id/skills/:skillId/run -> replay a learned skill on a computer
      const compSkillMatch = pathname.match(/^\/api\/computers\/([^/]+)\/skills\/([^/]+)\/run$/);
      if (method === 'POST' && compSkillMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const out = await store.runSkill(
          decodeURIComponent(compSkillMatch[1]),
          decodeURIComponent(compSkillMatch[2]),
          actor,
          { fetchImpl }
        );
        if (!out) return send(res, 404, { error: 'Computer or skill not found.' });
        return send(res, 200, { ...out, board: store.getBoard() });
      }

      // GET /api/approvals -> list waiting and recent OpenBot approvals
      if (method === 'GET' && pathname === '/api/approvals') {
        return send(res, 200, { approvals: store.getBoard().approvals || [] });
      }

      // POST /api/approvals/:id/decide -> allow_once | allow_conversation | deny | done_by_human
      const aprMatch = pathname.match(/^\/api\/approvals\/([^/]+)\/decide$/);
      if (method === 'POST' && aprMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        const out = await store.decideApproval(decodeURIComponent(aprMatch[1]), String(body.decision || ''), actor, {
          fetchImpl,
        });
        if (!out) return send(res, 404, { error: 'Approval request not found.' });
        return send(res, 200, { ...out, board: store.getBoard() });
      }

      // GET /api/audit -> append-only OpenBot audit trail
      if (method === 'GET' && pathname === '/api/audit') {
        return send(res, 200, { audit: store.getBoard().audit || [] });
      }

      // GET/POST /api/skills -> reusable "Teach a Bot" skills
      if (method === 'GET' && pathname === '/api/skills') {
        return send(res, 200, { skills: store.getBoard().skills || [] });
      }
      if (method === 'POST' && pathname === '/api/skills') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        const skill = store.createSkill({ ...body, author: actor });
        return send(res, 201, { skill, board: store.getBoard() });
      }

      // POST /api/room/presence -> cross-device live multiplayer cursor & active-computer presence
      if (method === 'POST' && pathname === '/api/room/presence') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        const livePeers = store.heartbeatPresence({
          clientId: body.clientId,
          handle: actor.signedIn ? actor.handle : body.handle || actor.handle,
          color: actor.signedIn ? actor.color : body.color || actor.color,
          x: body.x,
          y: body.y,
          activeThreadId: body.activeThreadId,
        });
        return send(res, 200, { livePeers });
      }

      // POST /api/room/beacon -> broadcast a live multiplayer "Hop Here" sync beacon
      if (method === 'POST' && pathname === '/api/room/beacon') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        const beacon = store.triggerBeacon({ ...body, author: actor });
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

      // GET /api/profiles -> list known profiles (privacy-projected for viewer)
      if (method === 'GET' && pathname === '/api/profiles') {
        const viewer = getSession(req)?.handle || null;
        return send(res, 200, {
          profiles: Array.from(profiles.values()).map((p) => projectProfileForViewer(p, viewer)),
        });
      }

      // POST /api/profiles/me/libraries -> create a curated content library with privacy setting
      if (method === 'POST' && pathname === '/api/profiles/me/libraries') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Sign in with a handle to create a content library.' });
        const body = await readJson(req);
        const title = String(body.title || '').trim().slice(0, 64);
        if (!title) return send(res, 400, { error: 'Library title is required.' });
        const visibility = ['public', 'friends', 'private'].includes(body.visibility) ? body.visibility : 'public';
        const category = String(body.category || 'Inspo').trim().slice(0, 24) || 'Inspo';
        const description = String(body.description || '').trim().slice(0, 180);
        const profile = ensureProfile(session.handle, session);
        const items = Array.isArray(body.items)
          ? body.items.slice(0, 24).map((it, idx) => ({
              id: String(it.id || `it-${Date.now()}-${idx}`),
              kind: ['youtube', 'terminal', 'web', 'note'].includes(it.kind) ? it.kind : 'web',
              title: String(it.title || 'Saved Item').trim().slice(0, 80),
              url: String(it.url || '').trim().slice(0, 400),
              note: String(it.note || '').trim().slice(0, 160),
            }))
          : [];
        const library = {
          id: `lib-${crypto.randomBytes(4).toString('hex')}`,
          title,
          description,
          category,
          visibility,
          items,
          updatedAt: Date.now(),
        };
        profile.libraries = [library, ...(profile.libraries || [])].slice(0, 20);
        return send(res, 201, {
          library,
          profile: projectProfileForViewer(profile, session.handle),
        });
      }

      // PATCH /api/profiles/me/libraries/:libraryId -> update metadata, privacy, or add/remove items
      const libPatchMatch = pathname.match(/^\/api\/profiles\/me\/libraries\/([^/]+)$/);
      if (method === 'PATCH' && libPatchMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Sign in first to edit your library.' });
        const libId = decodeURIComponent(libPatchMatch[1]);
        const profile = ensureProfile(session.handle, session);
        const lib = (profile.libraries || []).find((l) => l.id === libId);
        if (!lib) return send(res, 404, { error: 'Library not found.' });
        const body = await readJson(req);
        if (typeof body.title === 'string' && body.title.trim()) lib.title = body.title.trim().slice(0, 64);
        if (typeof body.description === 'string') lib.description = body.description.trim().slice(0, 180);
        if (typeof body.category === 'string' && body.category.trim()) lib.category = body.category.trim().slice(0, 24);
        if (['public', 'friends', 'private'].includes(body.visibility)) lib.visibility = body.visibility;
        if (body.addItem && typeof body.addItem === 'object') {
          const it = body.addItem;
          lib.items = [
            {
              id: `it-${crypto.randomBytes(4).toString('hex')}`,
              kind: ['youtube', 'terminal', 'web', 'note'].includes(it.kind) ? it.kind : 'web',
              title: String(it.title || 'Saved Item').trim().slice(0, 80),
              url: String(it.url || '').trim().slice(0, 400),
              note: String(it.note || '').trim().slice(0, 160),
            },
            ...(lib.items || []),
          ].slice(0, 32);
        }
        if (body.removeItemId) {
          lib.items = (lib.items || []).filter((i) => i.id !== String(body.removeItemId));
        }
        lib.updatedAt = Date.now();
        return send(res, 200, {
          library: lib,
          profile: projectProfileForViewer(profile, session.handle),
        });
      }

      // DELETE /api/profiles/me/libraries/:libraryId -> delete a curated content library
      if (method === 'DELETE' && libPatchMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Sign in first to delete a library.' });
        const libId = decodeURIComponent(libPatchMatch[1]);
        const profile = ensureProfile(session.handle, session);
        profile.libraries = (profile.libraries || []).filter((l) => l.id !== libId);
        return send(res, 200, {
          ok: true,
          profile: projectProfileForViewer(profile, session.handle),
        });
      }

      // POST /api/profiles/me/friends -> add or remove a friend @handle (unlocks Friends-Only libraries & activity)
      if (method === 'POST' && pathname === '/api/profiles/me/friends') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Sign in with a handle to manage friends.' });
        const body = await readJson(req);
        const targetHandle = String(body.handle || '').trim().replace(/^@+/, '').toLowerCase();
        if (!targetHandle || targetHandle === session.handle) {
          return send(res, 400, { error: 'Enter another valid @handle.' });
        }
        const me = ensureProfile(session.handle, session);
        const target = ensureProfile(targetHandle);
        const action = body.action === 'remove' ? 'remove' : 'add';
        const myFriends = new Set(me.friends || []);
        const theirFriends = new Set(target.friends || []);
        if (action === 'add') {
          myFriends.add(targetHandle);
          theirFriends.add(session.handle);
        } else {
          myFriends.delete(targetHandle);
          theirFriends.delete(session.handle);
        }
        me.friends = Array.from(myFriends);
        target.friends = Array.from(theirFriends);
        return send(res, 200, {
          ok: true,
          friends: me.friends,
          targetProfile: projectProfileForViewer(target, session.handle),
        });
      }

      // POST /api/profiles/me/activity -> update dynamic live activity & activity privacy setting
      if (method === 'POST' && pathname === '/api/profiles/me/activity') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const session = getSession(req);
        if (!session) return send(res, 401, { error: 'Sign in first.' });
        const body = await readJson(req);
        const me = ensureProfile(session.handle, session);
        if (['public', 'friends', 'hidden'].includes(body.activityVisibility)) {
          me.activityVisibility = body.activityVisibility;
        }
        if (body.currentActivity && typeof body.currentActivity === 'object') {
          me.currentActivity = {
            kind: String(body.currentActivity.kind || 'browsing').slice(0, 24),
            label: String(body.currentActivity.label || 'Live on Open Hop').slice(0, 80),
            detail: String(body.currentActivity.detail || '').slice(0, 140),
            tabId: body.currentActivity.tabId ? String(body.currentActivity.tabId).slice(0, 64) : null,
            url: body.currentActivity.url ? String(body.currentActivity.url).slice(0, 400) : null,
            updatedAt: Date.now(),
          };
        }
        return send(res, 200, {
          profile: projectProfileForViewer(me, session.handle),
        });
      }

      // GET /api/profiles/:handle -> clickable @handle tabbed profile + privacy-scoped libraries & live activity
      const profMatch = pathname.match(/^\/api\/profiles\/([^/]+)$/);
      if (method === 'GET' && profMatch) {
        const handle = decodeURIComponent(profMatch[1]).replace(/^@+/, '').toLowerCase();
        const viewer = getSession(req)?.handle || null;
        const asAudience = url.searchParams.get('as') || null;
        const rawProfile = getOrBuildProfile(handle);
        const projected = projectProfileForViewer(rawProfile, viewer, { asAudience });
        const b = store.getBoard();
        const notesCount = (b.threads || []).reduce(
          (sum, t) => sum + (t.messages || []).filter((m) => m.author?.handle?.toLowerCase() === handle).length,
          0
        );
        const tabs = (b.threads || [])
          .filter((t) => (t.messages || []).some((m) => m.author?.handle?.toLowerCase() === handle))
          .map((t) => ({ id: t.id, computerId: t.computerId, title: t.title, url: t.browser?.url || t.contextUrl }));
        return send(res, 200, { profile: { ...projected, notesCount, tabs } });
      }

      // GET /api/youtube/meta?url=... -> real YouTube oEmbed lookup (no API key needed)
      if (method === 'GET' && pathname === '/api/youtube/meta') {
        const rawUrl = url.searchParams.get('url') || '';
        const meta = await fetchYouTubeMeta(rawUrl, fetchImpl);
        if (!meta) return send(res, 400, { error: 'Not a valid YouTube URL.' });
        return send(res, 200, { youtube: meta });
      }

      // GET /api/ai/engines -> list open-source + free cloud + local Ollama engines
      if (method === 'GET' && pathname === '/api/ai/engines') {
        const active = detectConfiguredProvider(process.env);
        return send(res, 200, {
          active: active ? { provider: active.provider, model: active.model, source: active.source } : null,
          engines: listOrchestratorEngines(process.env),
          architecture: 'OpenMOSS (Planner→Executor→Reviewer) + Muse (Local-first) + Grokbot/OpenMausBot (Specialist Workers)',
        });
      }

      // POST /api/ai/tab-chat & /api/ai/orchestrate -> Screen-Aware Multi-Agent AI (OpenMOSS + Muse + Grok/Groq/Ollama)
      if (method === 'POST' && (pathname === '/api/ai/tab-chat' || pathname === '/api/ai/orchestrate')) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const body = await readJson(req);
        const threadId = String(body.threadId || '');
        const question = String(body.question || body.prompt || '').trim();
        if (!question) return send(res, 400, { error: 'Ask a question for the screen-aware AI.' });
        const b = store.getBoard();
        const thread = (b.threads || []).find((t) => t.id === threadId) || body.tabContext || null;
        const byok = body.byok && body.byok.apiKey ? body.byok : null;
        const result = await runOrchestratedTask({
          thread,
          question,
          terminalOutput: body.terminalOutput || '',
          byok,
          env: process.env,
          fetchImpl,
        });
        return send(res, 200, {
          ...result,
          answer: result.reply,
        });
      }

      return send(res, 404, { error: 'Endpoint not found.' });
    } catch (err) {
      return send(res, err.status || err.statusCode || 500, { error: err.message || 'Server error.' });
    }
  };
}

export function createAppServer(opts = {}) {
  return http.createServer(createRequestHandler(opts));
}

// Run standalone if invoked directly
if (process.argv[1] && process.argv[1].endsWith('server/index.mjs')) {
  const port = Number(process.env.PORT || 8789);
  const server = createAppServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`[open-hop-api] listening on http://127.0.0.1:${port}`);
  });
}
