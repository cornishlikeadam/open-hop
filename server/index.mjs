import http from 'node:http';
import crypto from 'node:crypto';
import {
  SESSION_COOKIE,
  CSRF_COOKIE,
  SESSION_TTL_SECONDS,
  signSession,
  hmacSign,
  safeEqual,
  verifySession,
  createCsrfToken,
  verifyCsrfToken,
  parseCookies,
  serializeCookie,
} from './crypto.mjs';
import { BoardStore } from './store.mjs';
import { PAD_COOKIE, isPadId, newPadId } from './pad-registry.mjs';
import { generateDesignVariants } from './generator.mjs';
import { loadLocalEnv, detectConfiguredProvider, listOrchestratorEngines } from './env.mjs';
import { OPENBOT_HARNESSES } from './computer-runtime.mjs';
import { createRemoteBrowser, releaseRemoteBrowser, remoteBrowserConfigured } from './remote-browser.mjs';
import { fetchYouTubeMeta } from './tab-ai.mjs';
import { searchWeb, noteQuery, popularFilePath } from './web-search.mjs';
import { getDeskFeed } from './desk-feed.mjs';
import { runScreenAwareTabChat } from './tab-ai.mjs';
import { fetchLiveBrowserPage } from './computer-runtime.mjs';
import { iceServers } from './rtc-ice.mjs';
import { checkFrame, suggestSplit, paneGroup, panePadPosition, normalizeRole, PANE_ROLES, MAX_PANES_PER_GROUP } from './panes.mjs';
import { runOrchestratedTask } from './ai-orchestrator.mjs';
import { StudyRoomManager, executeConfigurableSearch } from './study-rooms.mjs';
import { attachTldrawSync } from './tldraw-sync.mjs';
import { CanvasSnapshotStore, isValidRoomId } from './canvas-snapshots.mjs';
import { getSharedOpenWorkerCoach, shutdownSharedOpenWorkerCoach } from './openworker-coach.mjs';
import { queryLocalKiwix, LOCAL_LIBRARY_VIDEOS } from './local-library.mjs';

loadLocalEnv();

const AVATAR_COLORS = ['#c82e23', '#2563eb', '#15803d', '#b45309', '#7c3aed', '#b82914', '#1254a1', '#2b7a57', '#7c3f1c', '#5b3a82'];

const DEFAULT_PROFILES = {
  kendren: {
    handle: 'kendren',
    displayName: 'Kendren',
    role: 'Founder · Robotic Discipline',
    bio: 'Building Open Hop & Lamp Bunny Mini — tactile clay hardware meets live multiplayer mind-map computers.',
    vibe: 'Tuning 90s clay arcade pads',
    color: '#c82e23',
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
          { id: 'it-k1', kind: 'youtube', title: 'Lo-Fi Beats to Build Hardware To', url: 'https://www.youtube.com/watch?v=00jbG_cfGuQ', note: 'Desk soundtrack while sketching' },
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
          { id: 'it-k4', kind: 'web', title: 'Open Hop design system', url: 'https://github.com/cornishlikeadam/open-hop/blob/main/DESIGN.md', note: 'Shared with friends only' },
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
      url: 'https://www.youtube.com/watch?v=00jbG_cfGuQ',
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
          { id: 'it-m2', kind: 'youtube', title: 'Studio Desk Ambient & Optics', url: 'https://www.youtube.com/watch?v=00jbG_cfGuQ', note: 'Color temperature study' },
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
          { id: 'it-m3', kind: 'web', title: 'Testing effect (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Testing_effect', note: 'Why quizzing beats rereading' },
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
    color: '#15803d',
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
          { id: 'it-a1', kind: 'youtube', title: 'Lofi Study & Research Stream', url: 'https://www.youtube.com/watch?v=00jbG_cfGuQ', note: 'Always open in Tab 1' },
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

function send(res, status, data, extraCookies = [], extraHeaders = {}) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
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
  store: sharedStore = new BoardStore(),
  // When set, each browser gets its own Pad (server/pad-registry.mjs); otherwise
  // every request shares `store` (tests and single-user setups).
  pads = null,
  roomManager = new StudyRoomManager(),
  // The OpenWorker study coach (server/openworker-coach.mjs). Tests pass one in;
  // otherwise the shared one is built the first time a room asks for it.
  openWorkerCoach = null,
  tldrawSyncEnabled = false,
  canvasSnapshots = new CanvasSnapshotStore(),
  secret = process.env.OPENLANE_SECRET || process.env.OPENHOP_SECRET || 'dev-lamp-bunny-openlane-secret-change-in-prod',
  fetchImpl = fetch,
} = {}) {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  // Never sign production sessions with the public development secret. Without
  // OPENHOP_SECRET, derive a private one from the server-only Supabase key.
  if (isProd && secret === 'dev-lamp-bunny-openlane-secret-change-in-prod') {
    const derivedFrom = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (derivedFrom) {
      secret = crypto.createHash('sha256').update(`open-hop-session:${derivedFrom}`).digest('hex');
    } else {
      console.error('[open-hop] OPENHOP_SECRET is not set; sessions use the development secret.');
    }
  }
  const profiles = new Map(
    Object.entries(DEFAULT_PROFILES).map(([k, v]) => [
      k,
      { ...structuredClone(v), isSample: true, integrationStatus: 'sample' },
    ])
  );

  function getOrBuildProfile(handle, fallback = {}) {
    const key = String(handle || '').trim().replace(/^@+/, '').toLowerCase();
    if (!key) return null;
    const existing = profiles.get(key);
    if (existing) return existing;
    const realRoomHit = roomManager.findRealMemberByHandle(key);
    if (realRoomHit) {
      const m = realRoomHit.member;
      return {
        handle: m.handle,
        displayName: m.displayName || m.handle,
        role: m.role === 'host' ? 'Study Room Host' : 'Study Partner',
        bio: `Active participant in "${realRoomHit.room.title}".`,
        vibe: m.activity || 'Studying live in shared room',
        color: m.color || '#2563eb',
        plan: 'free',
        isSample: false,
        integrationStatus: 'live',
        lampBunnyPaired: Boolean(realRoomHit.room.localLibraryEnabled),
        activityVisibility: 'public',
        currentActivity: {
          kind: m.inCall ? 'voice' : 'studying',
          label: m.activity || 'Studying in shared room',
          detail: realRoomHit.room.title,
          tabId: null,
          url: null,
          updatedAt: m.lastSeenAt || Date.now(),
        },
        friends: [],
        libraries: [
          {
            id: `lib-${key}-study`,
            title: 'Pinned Study Room Shelf',
            description: 'Sources and linked AI notes saved during this study session.',
            category: 'Study',
            visibility: 'public',
            updatedAt: Date.now(),
            items: (realRoomHit.room.nodes || []).slice(0, 8).map((n) => ({
              id: n.id,
              kind: n.kind === 'video' ? 'youtube' : n.kind === 'source' ? 'web' : 'note',
              title: n.title,
              url: n.sourceUrl || '',
              note: (n.body || '').slice(0, 140),
            })),
          },
        ],
      };
    }
    return {
      handle: key,
      displayName: fallback.displayName || key,
      role: fallback.role || 'Builder',
      bio: fallback.bio || 'Exploring Open Hop live mind-map computers.',
      vibe: fallback.vibe || 'Live on the pad',
      color: fallback.color || '#2563eb',
      plan: 'free',
      isSample: fallback.isSample ?? false,
      integrationStatus: fallback.isSample ? 'sample' : 'live',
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
            { id: `it-${key}-1`, kind: 'youtube', title: 'Lo-Fi Study & Build Stream', url: 'https://www.youtube.com/watch?v=00jbG_cfGuQ', note: 'Background focus stream' },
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

    // Personal Pads: this browser's own Pad, keyed by the hop_pad cookie. Room,
    // search, library and session routes never touch a Pad and skip the lookup.
    let store = sharedStore;
    if (pads && pathname.startsWith('/api/') && !/^\/api\/(rooms|remote|search|web-search|desk-feed|rtc|local-library|youtube|harnesses|ai\/engines|overlay)(\/|$)/.test(pathname)) {
      const padCookies = [];
      let padId = parseCookies(req.headers.cookie)[PAD_COOKIE];
      // A shared board: "<padId>.<signature>" in X-Hop-Shared opens that Pad instead.
      const sharedHeader = String(req.headers['x-hop-shared'] || '');
      if (sharedHeader) {
        const [sharedId, sig] = sharedHeader.split('.');
        if (!isPadId(sharedId) || !safeEqual(sig || '', hmacSign(`shared:${sharedId}`, secret))) {
          return send(res, 403, { error: 'This shared board link is not valid.', code: 'SHARED_INVALID' });
        }
        padId = sharedId;
      }
      if (!isPadId(padId)) {
        padId = newPadId();
        padCookies.push(
          serializeCookie(PAD_COOKIE, padId, { httpOnly: true, sameSite: 'Lax', secure: isProd, maxAge: 60 * 60 * 24 * 365 })
        );
      }
      let pad;
      try {
        pad = await pads.open(padId);
      } catch {
        return send(res, 503, { error: 'Your Pad could not be loaded right now. Retrying…', code: 'PAD_UNAVAILABLE' }, padCookies);
      }
      store = pad.store;
      if (padCookies.length) {
        const writeHead = res.writeHead.bind(res);
        res.writeHead = (status, headers = {}) => {
          const existing = headers['Set-Cookie'];
          return writeHead(status, { ...headers, 'Set-Cookie': [...(existing ? [].concat(existing) : []), ...padCookies] });
        };
      }
      // Store the Pad before the response finishes, so a serverless instance that
      // freezes after replying never loses the change. Presence pings are ephemeral.
      if (method !== 'GET' && pathname !== '/api/room/presence') {
        const end = res.end.bind(res);
        res.end = (...args) => {
          res.padSave = pad
            .commit()
            .catch((err) => console.error('[open-hop] pad save failed', err?.message))
            .finally(() => end(...args));
          return res;
        };
      }
    }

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
          tldrawSync: Boolean(tldrawSyncEnabled),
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
          isSample: false,
          integrationStatus: 'live',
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

      // PATCH /api/threads/:id -> move lane, pin, resolve, star (works for guests & signed-in users)
      const threadMatch = pathname.match(/^\/api\/threads\/([^/]+)$/);
      if (method === 'PATCH' && threadMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        const patch = { ...body };
        if (body.toggleStar) patch.toggleStarBy = actor.id;
        const thread = store.updateThread(decodeURIComponent(threadMatch[1]), patch);
        if (!thread) return send(res, 404, { error: 'Thread not found.' });
        return send(res, 200, { thread, board: store.getBoard() });
      }

      // GET/PUT /api/canvas/:roomId/snapshot -> durable tldraw canvas per pad room
      const canvasMatch = pathname.match(/^\/api\/canvas\/([^/]+)\/snapshot$/);
      if (canvasMatch && (method === 'GET' || method === 'PUT')) {
        const roomId = decodeURIComponent(canvasMatch[1]);
        if (!isValidRoomId(roomId)) return send(res, 400, { error: 'Invalid canvas room.' });
        if (method === 'GET') {
          const entry = canvasSnapshots.get(roomId);
          if (!entry) return send(res, 404, { error: 'No canvas saved for this room yet.' });
          return send(res, 200, { roomId, snapshot: entry.snapshot, savedAt: entry.savedAt });
        }
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const body = await readJson(req, 4 * 1024 * 1024);
        if (!body?.snapshot || typeof body.snapshot !== 'object') {
          return send(res, 400, { error: 'A canvas snapshot object is required.' });
        }
        const entry = canvasSnapshots.put(roomId, body.snapshot);
        return send(res, 200, { ok: true, roomId, savedAt: entry.savedAt });
      }

      // POST /api/threads/:id/messages -> post a reply (works for guests & signed-in users)
      const msgPostMatch = pathname.match(/^\/api\/threads\/([^/]+)\/messages$/);
      if (method === 'POST' && msgPostMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        if (!String(body.body || '').trim()) {
          return send(res, 400, { error: 'Reply body cannot be empty.' });
        }
        const author = { id: actor.id, handle: actor.handle, role: actor.role, color: actor.color };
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

      // POST /api/threads/:threadId/messages/:msgId/reactions -> toggle emoji reaction (works for guests too)
      const reactMatch = pathname.match(/^\/api\/threads\/([^/]+)\/messages\/([^/]+)\/reactions$/);
      if (method === 'POST' && reactMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        const emoji = String(body.emoji || '').trim().slice(0, 8);
        if (!emoji) return send(res, 400, { error: 'Emoji required.' });
        const thread = store.toggleReaction(
          decodeURIComponent(reactMatch[1]),
          decodeURIComponent(reactMatch[2]),
          emoji,
          actor.id
        );
        if (!thread) return send(res, 404, { error: 'Message not found.' });
        return send(res, 200, { thread, board: store.getBoard() });
      }

      // POST /api/pins -> drop a spatial design pin linked to a thread (works for guests too)
      if (method === 'POST' && pathname === '/api/pins') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        if (!body.threadId) return send(res, 400, { error: 'threadId is required.' });
        const author = { id: actor.id, handle: actor.handle, role: actor.role, color: actor.color };
        const result = store.addPin({ ...body, author });
        return send(res, 201, { ...result, board: store.getBoard() });
      }

      // POST /api/links -> connect two browser cards on the visual mind map (works for guests too)
      if (method === 'POST' && pathname === '/api/links') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const body = await readJson(req);
        const link = store.addLink(body);
        if (!link) return send(res, 400, { error: 'Select two different cards to connect.' });
        return send(res, 201, { link, board: store.getBoard() });
      }

      // DELETE /api/links/:id -> remove a mind-map connector (works for guests too)
      const linkDelMatch = pathname.match(/^\/api\/links\/([^/]+)$/);
      if (method === 'DELETE' && linkDelMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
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

      // GET /api/runs -> recent task runs with truthful step statuses
      if (method === 'GET' && pathname === '/api/runs') {
        const limit = Number(new URL(req.url, 'http://local').searchParams.get('limit') || 20);
        return send(res, 200, { runs: store.listRuns(limit) });
      }

      // POST /api/runs/:id/stop -> a person takes over; pending steps are skipped, not faked
      const runStopMatch = pathname.match(/^\/api\/runs\/([^/]+)\/stop$/);
      if (method === 'POST' && runStopMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const run = store.stopRun(decodeURIComponent(runStopMatch[1]), { by: actor?.handle || 'owner' });
        if (!run) return send(res, 404, { error: 'Run not found.' });
        return send(res, 200, { run });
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

      // GET /api/profiles -> list known profiles (real participants prioritized first, sample profiles visibly labeled)
      if (method === 'GET' && pathname === '/api/profiles') {
        const viewer = getSession(req)?.handle || null;
        const projectedList = Array.from(profiles.values()).map((p) => projectProfileForViewer(p, viewer));
        projectedList.sort((a, b) => Number(Boolean(a.isSample)) - Number(Boolean(b.isSample)));
        return send(res, 200, {
          profiles: projectedList,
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

      if (method === 'GET' && pathname === '/api/remote/status') {
        return send(res, 200, { configured: remoteBrowserConfigured() });
      }

      const remoteClose = pathname.match(/^\/api\/remote\/sessions\/([\w-]+)\.([\w-]+)$/);
      if ((method === 'POST' && pathname === '/api/remote/sessions') || (method === 'DELETE' && remoteClose)) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        if (!remoteBrowserConfigured()) return send(res, 503, { error: 'The remote browser service is not configured.' });
        const owner = req.headers['x-csrf-token'];
        const releaseToken = (id) => hmacSign(`remote:${id}:${owner}`, secret);
        if (method === 'DELETE') {
          const [, id, token] = remoteClose;
          if (!safeEqual(token, releaseToken(id))) return send(res, 403, { error: 'This browser session belongs to another visitor.' });
          await releaseRemoteBrowser(id);
          return send(res, 200, { closed: true });
        }
        const rate = roomManager.checkAiRateLimit(`remote:${req.headers['x-forwarded-for'] || req.socket.remoteAddress}`);
        if (!rate.allowed) return send(res, 429, { error: 'Too many remote browser requests. Try again shortly.' });
        const { url: address } = await readJson(req);
        try {
          const { id, ...browser } = await createRemoteBrowser(address);
          return send(res, 201, { ...browser, sessionId: `${id}.${releaseToken(id)}` });
        } catch (err) {
          return send(res, err.status || 502, { error: err.status ? err.message : 'The remote browser could not start. Try opening the page in a new tab.' });
        }
      }

      // GET /api/web-search?q=&kind=mix|web|video|shop -> mixed media for a search pane
      if (method === 'GET' && pathname === '/api/web-search') {
        const rate = roomManager.checkAiRateLimit(`search:${req.headers['x-forwarded-for'] || req.socket.remoteAddress}`);
        if (!rate.allowed) return send(res, 429, { error: 'Too many searches at once. Try again shortly.' });
        try {
          const q = url.searchParams.get('q');
          noteQuery(q, popularFilePath());
          const out = await searchWeb(q, { kind: url.searchParams.get('kind'), env: process.env, fetchImpl });
          getDeskFeed({ env: process.env, fetchImpl }).catch(() => {});
          return send(res, 200, out);
        } catch (err) {
          return send(res, err.status || 502, { error: err.message });
        }
      }

      // GET /api/desk-feed -> last 30 days of popular Pad searches, or this month's top topics
      if (method === 'GET' && pathname === '/api/desk-feed') {
        try {
          const out = await getDeskFeed({ env: process.env, fetchImpl });
          return send(res, 200, out);
        } catch (err) {
          return send(res, err.status || 502, { error: err.message || 'Desk feed is still warming up.' });
        }
      }

      // POST /api/rtc/ice -> temporary ICE credentials for an Open Hop visitor.
      if (method === 'POST' && pathname === '/api/rtc/ice') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const rate = roomManager.checkAiRateLimit(`rtc-ice:${req.headers['x-forwarded-for'] || req.socket.remoteAddress}`);
        if (!rate.allowed) {
          return send(res, 429, { error: 'Too many relay requests. Try again shortly.' }, [], { 'Retry-After': String(rate.retryAfterSec) });
        }
        return send(res, 200, { iceServers: await iceServers({ env: process.env, fetchImpl }) });
      }

      // POST /api/shared-boards -> a new empty board two people share (3 boards, 6 panes)
      if (method === 'POST' && pathname === '/api/shared-boards') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        if (!pads) return send(res, 503, { error: 'Shared boards need personal Pads.' });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        const id = newPadId();
        const shared = await pads.open(id);
        const info = shared.store.makeShared({ title: body.title, by: actor.handle || 'guest' });
        await shared.commit();
        return send(res, 201, { padId: id, key: `${id}.${hmacSign(`shared:${id}`, secret)}`, ...info });
      }

      // POST /api/panes/:id/helper -> this pane's AI helper does its job and reports to the parent board
      const helperMatch = pathname.match(/^\/api\/panes\/([^/]+)\/helper$/);
      if (method === 'POST' && helperMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const rate = roomManager.checkAiRateLimit(`helper:${req.headers['x-forwarded-for'] || req.socket.remoteAddress}`);
        if (!rate.allowed) return send(res, 429, { error: 'Helpers are busy. Try again shortly.' });
        const body = await readJson(req);
        const b = store.getBoard();
        const pane = b.threads.find((t) => t.id === decodeURIComponent(helperMatch[1]));
        if (!pane) return send(res, 404, { error: 'Pane not found.' });
        const group = paneGroup(b.threads, pane.id);
        const root = group[0];
        const role = normalizeRole(pane.paneRole || 'browser');
        const task = String(body.question || pane.messages?.[0]?.body || PANE_ROLES[role].task(pane.title)).slice(0, 600);
        let browser = pane.browser;
        let extra = '';
        try {
          if (role === 'search' || /^hop:\/\/search/.test(pane.contextUrl || '')) {
            const q = decodeURIComponent(String(pane.contextUrl || '').replace(/^hop:\/\/search\/?\??(q=)?/, '')) || pane.title;
            const found = await searchWeb(q, { env: process.env, fetchImpl });
            extra = found.results.slice(0, 8).map((r, i) => `${i + 1}. ${r.title} (${r.url}) ${r.snippet}`).join('\n');
          } else if (/^https?:/.test(pane.contextUrl || '')) {
            browser = await fetchLiveBrowserPage(pane.contextUrl, pane.browser?.snapshotId || 0, { fetchImpl });
          }
        } catch {
          // The helper still answers from what the pane already knows.
        }
        const result = await runScreenAwareTabChat({
          thread: { ...pane, browser: extra ? { ...browser, textPreview: `Search results:\n${extra}` } : browser },
          question: `You are the ${PANE_ROLES[role].label} helper in one pane of a split board about "${root.title}". Your job: ${task} Answer in at most 6 short bullet points and cite links you saw.`,
          env: process.env,
          fetchImpl,
        });
        let basic = [];
        if (result.mode !== 'live-llm') {
          // No AI key: give the visitor the pane's top 3 links instead of a dead end.
          const kindFor = { prices: 'shop', reviews: 'web', video: 'video' }[role] || 'mix';
          const topic = role === 'search' || /^hop:\/\/search/.test(pane.contextUrl || '') ? decodeURIComponent(String(pane.contextUrl || '').replace(/^hop:\/\/search\/?\??(q=)?/, '')) || pane.title : root.title;
          try {
            const found = await searchWeb(topic, { kind: kindFor, env: process.env, fetchImpl });
            basic = found.results.slice(0, 3).map((r) => ({ title: r.title, url: r.url, site: r.site }));
          } catch {
            basic = /^https?:/.test(pane.contextUrl || '') ? [{ title: pane.title, url: pane.contextUrl, site: '' }] : [];
          }
        }
        let report = null;
        if (result.mode === 'live-llm' && result.answer) {
          const actor = actorFromReq(req);
          const posted = store.addMessage(root.id, {
            author: { id: `helper-${pane.id}`, handle: `${role}-helper`, role: 'AI helper', color: actor.color },
            body: `${PANE_ROLES[role].label} helper (${pane.title}):\n${result.answer}`.slice(0, 2000),
          });
          report = posted?.message || null;
        }
        return send(res, 200, { answer: result.answer, mode: result.mode, provider: result.provider, model: result.model, basic, report, board: store.getBoard() });
      }

      // GET /api/frame-check?url= -> can this page load inside a pane, plus its title and preview image
      if (method === 'GET' && pathname === '/api/frame-check') {
        try {
          const frame = await checkFrame(url.searchParams.get('url') || '', { fetchImpl });
          return send(res, 200, { frame });
        } catch (err) {
          return send(res, err.status || 400, { error: err.message });
        }
      }

      // POST /api/split/suggest -> which panes the AI would open for this request (owner approves)
      if (method === 'POST' && pathname === '/api/split/suggest') {
        const body = await readJson(req);
        const b = store.getBoard();
        const thread = b.threads.find((t) => t.id === body.threadId) || null;
        const group = thread ? paneGroup(b.threads, thread.id) : [];
        return send(res, 200, suggestSplit({ text: body.text, thread, groupSize: Math.max(1, group.length) }));
      }

      // POST /api/threads/:id/split -> add approved panes to a board's split group
      const splitMatch = pathname.match(/^\/api\/threads\/([^/]+)\/split$/);
      if (method === 'POST' && splitMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        const b = store.getBoard();
        const group = paneGroup(b.threads, decodeURIComponent(splitMatch[1]));
        if (!group.length) return send(res, 404, { error: 'Board not found.' });
        const root = group[0];
        const wanted = (Array.isArray(body.panes) ? body.panes : []).slice(0, MAX_PANES_PER_GROUP - group.length);
        if (!wanted.length) {
          return send(res, 400, { error: group.length >= MAX_PANES_PER_GROUP ? 'This board already has 15 panes.' : 'Pick at least one pane.' });
        }
        const author = { id: actor.id, handle: actor.handle, role: actor.role, color: actor.color };
        const created = [];
        try {
          wanted.forEach((p, i) => {
            const role = normalizeRole(p.role);
            const index = group.length - 1 + i;
            const pos = panePadPosition(root, index);
            const rawUrl = String(p.url || '').trim() || PANE_ROLES[role].url(root.title || 'this');
            const contextUrl = !rawUrl
              ? `hop://pane/${role}`
              : /^(https?|hop):\/\//i.test(rawUrl)
                ? rawUrl
                : `https://${rawUrl}`;
            created.push(
              store.createThread({
                laneId: root.laneId,
                title: String(p.title || PANE_ROLES[role].label).slice(0, 120),
                body: String(p.task || PANE_ROLES[role].task(root.title || 'this')).slice(0, 600),
                contextUrl,
                specimenId: role === 'video' && /youtu/.test(contextUrl) ? 'youtube-live' : `pane-${role}`,
                author,
                x: pos.x,
                y: pos.y,
                connectToId: root.id,
                linkLabel: 'split',
                paneOf: root.id,
                paneRole: role,
                paneIndex: index + 1,
              })
            );
          });
        } catch (err) {
          if (!created.length) return send(res, err.statusCode || 400, { error: err.message });
          return send(res, 201, {
            rootId: root.id,
            panes: created,
            notice: `${created.length} of ${wanted.length} panes opened. ${err.message}`,
            board: store.getBoard(),
          });
        }
        return send(res, 201, { rootId: root.id, panes: created, board: store.getBoard() });
      }

      // DELETE /api/threads/:id -> merge (remove) one split pane
      const paneDelMatch = pathname.match(/^\/api\/threads\/([^/]+)$/);
      if (method === 'DELETE' && paneDelMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const ok = store.removePane(decodeURIComponent(paneDelMatch[1]));
        if (!ok) return send(res, 400, { error: 'Only split panes can be removed this way.' });
        return send(res, 200, { board: store.getBoard() });
      }

      // GET /api/ai/engines -> list open-source + free cloud + local Ollama engines
      if (method === 'GET' && pathname === '/api/ai/engines') {
        const active = detectConfiguredProvider(process.env);
        return send(res, 200, {
          active: active ? { provider: active.provider, model: active.model, source: active.source } : null,
          engines: listOrchestratorEngines(process.env),
          architecture: 'Open Hop desk assistant: planner picks a specialist worker, one dispatch, honest reply check',
        });
      }

      // POST /api/ai/tab-chat & /api/ai/orchestrate -> Rate-Limited Screen-Aware Multi-Agent AI
      if (method === 'POST' && (pathname === '/api/ai/tab-chat' || pathname === '/api/ai/orchestrate')) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return send(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const rateKey = `tab-ai:${actor.id}:${req.headers['x-forwarded-for'] || 'local'}`;
        const rate = roomManager.checkAiRateLimit(rateKey);
        const rateHeaders = {
          'X-RateLimit-Limit': String(rate.limit),
          'X-RateLimit-Remaining': String(rate.remaining),
        };
        if (!rate.allowed) {
          return send(
            res,
            429,
            {
              error: `AI rate limit reached (${rate.limit}/min). Your draft is safe — retry in ${rate.retryAfterSec}s.`,
              code: 'AI_RATE_LIMITED',
              retryAfterSec: rate.retryAfterSec,
            },
            [],
            { ...rateHeaders, 'Retry-After': String(rate.retryAfterSec) }
          );
        }
        const body = await readJson(req);
        const threadId = String(body.threadId || '');
        const question = String(body.question || body.prompt || '').trim();
        if (!question) return send(res, 400, { error: 'Ask a question for the screen-aware AI.' }, [], rateHeaders);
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
        return send(
          res,
          200,
          {
            ...result,
            answer: result.reply,
            rateLimit: rate,
          },
          [],
          rateHeaders
        );
      }

      // ============================================================
      // SHARED STUDY ROOMS, CONFIGURABLE SEARCH & LAMP BUNNY LOCAL LIBRARY
      // ============================================================

      const roomTokenFromReq = (roomId) => {
        const rawHeader = req.headers['x-room-token'];
        if (rawHeader !== undefined) {
          const clean = String(rawHeader).trim();
          return clean === 'none' ? '' : clean;
        }
        const cookies = parseCookies(req.headers.cookie);
        const cookieName = `hop_rt_${String(roomId).replace(/[^a-zA-Z0-9_-]/g, '')}`;
        return cookies[cookieName] || '';
      };

      const makeRoomCookie = (roomId, memberToken) => {
        const cookieName = `hop_rt_${String(roomId).replace(/[^a-zA-Z0-9_-]/g, '')}`;
        return serializeCookie(cookieName, memberToken, {
          httpOnly: true,
          sameSite: 'Lax',
          secure: isProd,
          maxAge: SESSION_TTL_SECONDS,
        });
      };

      // GET /api/search?q=...&localLibrary=1 -> Configurable server-side search
      if (method === 'GET' && pathname === '/api/search') {
        const q = url.searchParams.get('q') || '';
        const localLib = url.searchParams.get('localLibrary') === '1' || url.searchParams.get('localLibrary') === 'true';
        const out = await executeConfigurableSearch({
          query: q,
          localLibrary: localLib,
          env: process.env,
          fetchImpl,
        });
        return send(res, 200, out);
      }

      // GET /api/local-library/status -> Lamp Bunny Mini hardware / offline library status
      if (method === 'GET' && pathname === '/api/local-library/status') {
        const out = await queryLocalKiwix({ env: process.env, fetchImpl });
        return send(res, 200, {
          ok: true,
          kiwixBaseUrl: process.env.KIWIX_BASE_URL || null,
          integration: out.integration,
          articlesCount: (out.articles || []).length,
          videos: LOCAL_LIBRARY_VIDEOS,
        });
      }

      // GET /api/local-library/kiwix?q=...&slug=... -> Local Kiwix article reader & search (zero WAN)
      if (method === 'GET' && pathname === '/api/local-library/kiwix') {
        const q = url.searchParams.get('q') || '';
        const slug = url.searchParams.get('slug') || '';
        const out = await queryLocalKiwix({ query: q, slug, env: process.env, fetchImpl });
        return send(res, 200, out);
      }

      // Study rooms: read the latest shared copy before handling, and make sure
      // every change is stored before replying (see server/room-persistence.mjs).
      const roomScopedMatch = pathname.match(/^\/api\/rooms\/([^/]+)/);
      const roomWritesThisRequest = [];
      if (roomScopedMatch && roomManager.docStore) {
        try {
          const scopedRoomId = decodeURIComponent(roomScopedMatch[1]);
          await roomManager.hydrate(scopedRoomId);
          if (method !== 'GET') {
            roomManager.beginWrite(scopedRoomId);
            roomWritesThisRequest.push(scopedRoomId);
          }
        } catch {
          return send(res, 503, { error: 'Study room storage is unreachable right now. Retrying…', code: 'ROOM_STORAGE_UNAVAILABLE' });
        }
      }
      const sendAfterRoomSync = async (...args) => {
        try {
          await roomManager.settle();
        } catch {
          return send(res, 503, { error: 'Your change could not be saved. Retrying…', code: 'ROOM_SAVE_FAILED' });
        } finally {
          for (const rid of roomWritesThisRequest.splice(0)) roomManager.endWrite(rid);
        }
        return send(...args);
      };

      // POST /api/rooms -> Public "Try a Study Room" entry (creates scoped room + member token, no account required)
      if (method === 'POST' && pathname === '/api/rooms') {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const actor = actorFromReq(req);
        const body = await readJson(req);
        const created = roomManager.createRoom({
          title: body.title,
          guestName: body.guestName,
          actor,
        });
        roomWritesThisRequest.push(created.room.id);
        ensureProfile(created.member.handle, {
          displayName: created.member.displayName,
          role: 'Study Room Host',
          color: created.member.color,
          isSample: false,
        });
        const prof = profiles.get(created.member.handle);
        if (prof) {
          prof.isSample = false;
          prof.integrationStatus = 'live';
        }
        return sendAfterRoomSync(res, 201, created, [makeRoomCookie(created.room.id, created.memberToken)]);
      }

      // GET /api/rooms/:roomId -> Scoped room snapshot (strictly 403 for non-members)
      const roomRootMatch = pathname.match(/^\/api\/rooms\/([^/]+)$/);
      if (method === 'GET' && roomRootMatch) {
        const roomId = decodeURIComponent(roomRootMatch[1]);
        const auth = roomManager.verifyMember(roomId, roomTokenFromReq(roomId));
        if (!auth.ok) {
          return sendAfterRoomSync(res, auth.status, { error: auth.error, code: auth.code });
        }
        return sendAfterRoomSync(res, 200, {
          room: roomManager.projectRoom(auth.room, auth.member),
          member: auth.room.viewerMember || undefined,
        });
      }

      // PATCH /api/rooms/:roomId -> Update room title, active video, or Lamp Bunny local library toggle
      if (method === 'PATCH' && roomRootMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomRootMatch[1]);
        const body = await readJson(req);
        const out = roomManager.updateRoomSettings(roomId, roomTokenFromReq(roomId), body);
        if (!out.ok) return sendAfterRoomSync(res, out.status, { error: out.error, code: out.code });
        return sendAfterRoomSync(res, 200, out);
      }

      // POST /api/rooms/:roomId/invites -> Create private invite token (supports custom ttlSeconds)
      const roomInvMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/invites$/);
      if (method === 'POST' && roomInvMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomInvMatch[1]);
        const body = await readJson(req);
        const out = roomManager.createInvite(roomId, roomTokenFromReq(roomId), body);
        if (!out.ok) return sendAfterRoomSync(res, out.status, { error: out.error, code: out.code });
        return sendAfterRoomSync(res, 201, out);
      }

      // POST /api/rooms/:roomId/join -> Redeem private invite token (410 if expired, 403 if invalid)
      const roomJoinMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/join$/);
      if (method === 'POST' && roomJoinMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomJoinMatch[1]);
        const body = await readJson(req);
        const actor = actorFromReq(req);
        const out = roomManager.joinByInvite(roomId, {
          inviteToken: body.inviteToken,
          existingMemberToken: roomTokenFromReq(roomId),
          guestName: body.guestName,
          actor,
        });
        if (!out.ok) return sendAfterRoomSync(res, out.status, { error: out.error, code: out.code });
        ensureProfile(out.member.handle, {
          displayName: out.member.displayName,
          role: 'Study Partner',
          color: out.member.color,
          isSample: false,
        });
        const prof = profiles.get(out.member.handle);
        if (prof) {
          prof.isSample = false;
          prof.integrationStatus = 'live';
        }
        return sendAfterRoomSync(res, 200, out, [makeRoomCookie(roomId, out.memberToken)]);
      }

      // POST /api/rooms/:roomId/nodes -> Pin source, add note, or save linked AI note
      const roomNodesMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/nodes$/);
      if (method === 'POST' && roomNodesMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomNodesMatch[1]);
        const body = await readJson(req);
        const out = roomManager.addNode(roomId, roomTokenFromReq(roomId), body);
        if (!out.ok) return sendAfterRoomSync(res, out.status, { error: out.error, code: out.code });
        return sendAfterRoomSync(res, 201, out);
      }

      // PATCH / DELETE /api/rooms/:roomId/nodes/:nodeId -> Move, edit, reorder, or delete mind-map node
      const roomNodeItemMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/nodes\/([^/]+)$/);
      if (method === 'PATCH' && roomNodeItemMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomNodeItemMatch[1]);
        const nodeId = decodeURIComponent(roomNodeItemMatch[2]);
        const body = await readJson(req);
        const out = roomManager.updateNode(roomId, roomTokenFromReq(roomId), nodeId, body);
        if (!out.ok) return sendAfterRoomSync(res, out.status, { error: out.error, code: out.code });
        return sendAfterRoomSync(res, 200, out);
      }
      if (method === 'DELETE' && roomNodeItemMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomNodeItemMatch[1]);
        const nodeId = decodeURIComponent(roomNodeItemMatch[2]);
        const out = roomManager.deleteNode(roomId, roomTokenFromReq(roomId), nodeId);
        if (!out.ok) return sendAfterRoomSync(res, out.status, { error: out.error, code: out.code });
        return sendAfterRoomSync(res, 200, out);
      }

      // POST /api/rooms/:roomId/links & DELETE /api/rooms/:roomId/links/:linkId -> Mind-map connectors
      const roomLinksMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/links$/);
      if (method === 'POST' && roomLinksMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomLinksMatch[1]);
        const body = await readJson(req);
        const out = roomManager.addLink(roomId, roomTokenFromReq(roomId), body);
        if (!out.ok) return sendAfterRoomSync(res, out.status, { error: out.error, code: out.code });
        return sendAfterRoomSync(res, 201, out);
      }
      const roomLinkItemMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/links\/([^/]+)$/);
      if (method === 'DELETE' && roomLinkItemMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomLinkItemMatch[1]);
        const linkId = decodeURIComponent(roomLinkItemMatch[2]);
        const out = roomManager.deleteLink(roomId, roomTokenFromReq(roomId), linkId);
        if (!out.ok) return sendAfterRoomSync(res, out.status, { error: out.error, code: out.code });
        return sendAfterRoomSync(res, 200, out);
      }

      // GET /api/rooms/:roomId/ai/engines -> Which coach engines this room can use (members only)
      const roomAiEnginesMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/ai\/engines$/);
      if (method === 'GET' && roomAiEnginesMatch) {
        const roomId = decodeURIComponent(roomAiEnginesMatch[1]);
        const auth = roomManager.verifyMember(roomId, roomTokenFromReq(roomId));
        if (!auth.ok) return sendAfterRoomSync(res, auth.status, { error: auth.error, code: auth.code });
        const { detail: _detail, ...openworker } = (openWorkerCoach || getSharedOpenWorkerCoach({ roomManager, fetchImpl })).status();
        return sendAfterRoomSync(res, 200, { legacy: { available: true }, openworker });
      }

      // POST /api/rooms/:roomId/ai/approvals/:id/cancel -> Stop a coach request that is waiting.
      const roomAiApprovalCancel = pathname.match(/^\/api\/rooms\/([^/]+)\/ai\/approvals\/([^/]+)\/cancel$/);
      if (method === 'POST' && roomAiApprovalCancel) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomAiApprovalCancel[1]);
        const approvalId = decodeURIComponent(roomAiApprovalCancel[2]);
        const auth = roomManager.verifyMember(roomId, roomTokenFromReq(roomId));
        if (!auth.ok) return sendAfterRoomSync(res, auth.status, { error: auth.error, code: auth.code });
        const coach = openWorkerCoach || getSharedOpenWorkerCoach({ roomManager, fetchImpl });
        const out = await coach.cancelApproval({
          id: approvalId,
          roomId,
          memberId: auth.member.id,
          isHost: auth.member.role === 'host',
        });
        if (!out.ok) return sendAfterRoomSync(res, out.httpStatus || 400, { error: out.error });
        return sendAfterRoomSync(res, 200, { ok: true, status: 'cancelled', room: roomManager.projectRoom(auth.room, auth.member) });
      }

      // POST /api/rooms/:roomId/ai/approvals/:id -> Allow once or deny a pin or a note.
      const roomAiApproval = pathname.match(/^\/api\/rooms\/([^/]+)\/ai\/approvals\/([^/]+)$/);
      if (method === 'POST' && roomAiApproval) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomAiApproval[1]);
        const approvalId = decodeURIComponent(roomAiApproval[2]);
        const auth = roomManager.verifyMember(roomId, roomTokenFromReq(roomId));
        if (!auth.ok) return sendAfterRoomSync(res, auth.status, { error: auth.error, code: auth.code });
        const body = await readJson(req);
        const coach = openWorkerCoach || getSharedOpenWorkerCoach({ roomManager, fetchImpl });
        const out = await coach.decideApproval({
          id: approvalId,
          roomId,
          decision: body.decision,
          memberId: auth.member.id,
          isHost: auth.member.role === 'host',
        });
        if (!out.ok) return sendAfterRoomSync(res, out.httpStatus || 400, { error: out.error });
        return sendAfterRoomSync(res, 200, {
          ok: true,
          status: out.status,
          ...(out.approval ? { approval: out.approval } : {}),
          ...(out.answer ? { answer: out.answer } : {}),
          actions: out.actions || [],
          ...(out.status === 'completed'
            ? {
                integration: {
                  status: 'live',
                  engine: 'openworker-tools',
                  provider: out.provider,
                  model: out.model,
                  label: `Live · OpenWorker · ${out.provider}`,
                },
              }
            : {}),
          room: roomManager.projectRoom(auth.room, auth.member),
        });
      }

      // POST /api/rooms/:roomId/ai -> Rate-limited study coach grounded in the pinned source.
      // engine: 'legacy' (default) | 'openworker' | 'compare' | 'openworker-tools'.
      // Every engine goes through prepareStudyQuestion first: membership, source choice and one rate token.
      const roomAiMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/ai$/);
      if (method === 'POST' && roomAiMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomAiMatch[1]);
        const body = await readJson(req);
        const engine = ['openworker', 'compare', 'openworker-tools'].includes(body.engine) ? body.engine : 'legacy';
        const request = roomManager.prepareStudyQuestion(roomId, roomTokenFromReq(roomId), {
          sourceNodeId: body.sourceNodeId,
          question: body.question,
        });
        const rate = request.ok ? request.rate : request.rateLimit;
        const rateHeaders = rate
          ? {
              'X-RateLimit-Limit': String(rate.limit),
              'X-RateLimit-Remaining': String(rate.remaining),
              ...(request.retryAfterSec ? { 'Retry-After': String(request.retryAfterSec) } : {}),
            }
          : {};
        if (!request.ok) {
          return sendAfterRoomSync(
            res,
            request.status,
            { error: request.error, code: request.code, retryAfterSec: request.retryAfterSec },
            [],
            rateHeaders
          );
        }
        const out = await answerStudyQuestion({
          engine,
          request,
          byok: body.byok,
          roomManager,
          coach: engine === 'legacy' ? null : openWorkerCoach || getSharedOpenWorkerCoach({ roomManager, fetchImpl }),
          fetchImpl,
        });
        return sendAfterRoomSync(res, 200, out, [], rateHeaders);
      }

      // POST /api/rooms/:roomId/chat -> Scoped room chat
      const roomChatMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/chat$/);
      if (method === 'POST' && roomChatMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomChatMatch[1]);
        const body = await readJson(req);
        const out = roomManager.postChat(roomId, roomTokenFromReq(roomId), body);
        if (!out.ok) return sendAfterRoomSync(res, out.status, { error: out.error, code: out.code });
        return sendAfterRoomSync(res, 201, out);
      }

      // POST /api/rooms/:roomId/call -> Update room call membership (opt-in camera/mic)
      const roomCallMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/call$/);
      if (method === 'POST' && roomCallMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomCallMatch[1]);
        const body = await readJson(req);
        const out = roomManager.updateCallState(roomId, roomTokenFromReq(roomId), body);
        if (!out.ok) return sendAfterRoomSync(res, out.status, { error: out.error, code: out.code });
        return sendAfterRoomSync(res, 200, out);
      }

      // POST /api/rooms/:roomId/game -> Play short 2-player synced game (Connect-4 / Co-op Trivia)
      const roomGameMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/game$/);
      if (method === 'POST' && roomGameMatch) {
        const guard = verifyWriteGuard(req);
        if (!guard.ok) return sendAfterRoomSync(res, guard.status, { error: guard.error });
        const roomId = decodeURIComponent(roomGameMatch[1]);
        const body = await readJson(req);
        const out = roomManager.playGameAction(roomId, roomTokenFromReq(roomId), body);
        if (!out.ok) return sendAfterRoomSync(res, out.status, { error: out.error, code: out.code });
        return sendAfterRoomSync(res, 200, out);
      }

      return send(res, 404, { error: 'Endpoint not found.' });
    } catch (err) {
      return send(res, err.status || err.statusCode || 500, { error: err.message || 'Server error.' });
    }
  };
}

// Why the OpenWorker coach is skipped for this request, or null when it can run.
function openWorkerSkipReason({ request, byok, coach }) {
  if (byok?.apiKey) return 'The OpenWorker coach uses only the server key, so it is skipped while you use your own key.';
  if (request.local) return 'Offline mode is on, so only the local answer runs.';
  const status = coach.status();
  return status.available ? null : status.reason;
}

function withFallbackNote(legacyOut, note) {
  return {
    ...legacyOut,
    integration: {
      ...legacyOut.integration,
      fallbackFrom: 'openworker',
      note,
      label: `${legacyOut.integration.label} · OpenWorker coach not used`,
    },
  };
}

function openWorkerIntegration(result) {
  return {
    status: 'live',
    engine: 'openworker',
    provider: result.provider,
    model: result.model,
    label: `Live · OpenWorker · ${result.provider}`,
  };
}

async function answerStudyQuestion({ engine, request, byok, roomManager, coach, fetchImpl }) {
  const legacyOpts = { byok, env: process.env, fetchImpl };
  const runLegacy = async () => {
    const t0 = Date.now();
    const out = await roomManager.answerWithLegacyCoach(request, legacyOpts);
    return { out, ms: Date.now() - t0 };
  };

  if (engine === 'legacy') return roomManager.answerWithLegacyCoach(request, legacyOpts);

  const skip = openWorkerSkipReason({ request, byok, coach });
  const askCoach = () => coach.ask({ question: request.cleanQ, source: request.source, roomTitle: request.room.title });

  if (engine === 'openworker-tools') {
    if (byok?.apiKey) return roomManager.answerWithLegacyCoach(request, legacyOpts);
    if (skip) return withFallbackNote(await roomManager.answerWithLegacyCoach(request, legacyOpts), skip);
    const result = await coach.askWithTools({
      question: request.cleanQ,
      source: request.source,
      roomTitle: request.room.title,
      roomId: request.room.id,
      memberId: request.memberId,
      sourceNodeId: request.sourceNode?.id || null,
    });
    const roomView = () => roomManager.projectRoom(request.room, request.member);
    if (result.status === 'waiting' && result.approval) {
      return { ok: true, status: 'waiting', approval: result.approval, ...request.meta };
    }
    if (result.ok) {
      return {
        ok: true,
        ...request.meta,
        answer: result.answer,
        actions: result.actions || [],
        integration: {
          status: 'live',
          engine: 'openworker-tools',
          provider: result.provider,
          model: result.model,
          label: `Live · OpenWorker · ${result.provider}`,
        },
        room: roomView(),
      };
    }
    if (result.actions?.length) {
      return { ok: false, error: result.error, actions: result.actions, ...request.meta, room: roomView() };
    }
    return withFallbackNote(await roomManager.answerWithLegacyCoach(request, legacyOpts), result.error);
  }

  if (engine === 'openworker') {
    // A member's own key always goes to the original coach, unchanged.
    if (byok?.apiKey) return roomManager.answerWithLegacyCoach(request, legacyOpts);
    if (skip) return withFallbackNote(await roomManager.answerWithLegacyCoach(request, legacyOpts), skip);
    const result = await askCoach();
    if (result.ok) {
      return {
        ok: true,
        ...request.meta,
        answer: result.answer,
        integration: openWorkerIntegration(result),
        ...(result.usage ? { usage: result.usage } : {}),
      };
    }
    return withFallbackNote(await roomManager.answerWithLegacyCoach(request, legacyOpts), result.error);
  }

  // engine === 'compare': both engines on the same question and one rate token.
  const openworkerSide = async () => {
    if (skip) return { error: skip, integration: { status: 'off', engine: 'openworker', label: 'OpenWorker coach not used' }, ms: 0 };
    const result = await askCoach();
    if (result.ok) {
      return { answer: result.answer, integration: openWorkerIntegration(result), ms: result.ms, usage: result.usage };
    }
    return {
      error: result.error,
      integration: { status: 'error', engine: 'openworker', provider: result.provider, model: result.model, label: 'OpenWorker coach did not answer' },
      ms: result.ms,
      usage: result.usage,
    };
  };
  const [legacy, openworker] = await Promise.all([runLegacy(), openworkerSide()]);
  return {
    ...legacy.out,
    compare: {
      legacy: { answer: legacy.out.answer, integration: legacy.out.integration, ms: legacy.ms },
      openworker,
    },
  };
}

export function createAppServer(opts = {}) {
  const server = http.createServer(createRequestHandler({ ...opts, tldrawSyncEnabled: true }));
  attachTldrawSync(server);
  return server;
}

// Run standalone if invoked directly
if (process.argv[1] && process.argv[1].endsWith('server/index.mjs')) {
  const port = Number(process.env.PORT || 8789);
  const host = process.env.HOST || '127.0.0.1';
  const server = createAppServer();
  server.listen(port, host, () => {
    console.log(`[open-hop-api] listening on http://${host}:${port}`);
  });
  let stopping = false;
  const stop = async () => {
    if (stopping) return;
    stopping = true;
    server.close();
    // Give the OpenWorker runtime a moment to close cleanly; never hang on it.
    await Promise.race([shutdownSharedOpenWorkerCoach().catch(() => {}), new Promise((r) => setTimeout(r, 10_000))]);
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
