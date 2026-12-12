let cachedCsrf = '';

const channel =
  typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel('lbm-openlane-sync')
    : null;

export function broadcastSync(type) {
  try {
    channel?.postMessage({ type, at: Date.now() });
  } catch {
    // ignore in restricted environments
  }
}

export function onSync(handler) {
  if (!channel) return () => {};
  const listener = (ev) => handler(ev.data);
  channel.addEventListener('message', listener);
  return () => channel.removeEventListener('message', listener);
}

// Which board this tab is on: home (null) or a shared board's key.
let activeSharedKey = '';
const SHARED_LIST = 'hop_shared_boards';
const SHARED_ACTIVE = 'hop_shared_active';
function readJsonStore(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || '') ?? fallback;
  } catch {
    return fallback;
  }
}
function writeJsonStore(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // private mode: the board still works for this tab
  }
}
if (typeof window !== 'undefined') activeSharedKey = readJsonStore(SHARED_ACTIVE, null)?.key || '';

export function getSharedBoards() {
  return readJsonStore(SHARED_LIST, []);
}
export function getActiveSharedBoard() {
  return readJsonStore(SHARED_ACTIVE, null);
}
// Enter a shared board (null goes back home). Keeps the 3 most recent.
export function setActiveSharedBoard(board) {
  activeSharedKey = board?.key || '';
  writeJsonStore(SHARED_ACTIVE, board ? { key: board.key, title: board.title } : null);
  if (board) {
    const list = [{ key: board.key, title: board.title }, ...getSharedBoards().filter((b) => b.key !== board.key)].slice(0, 3);
    writeJsonStore(SHARED_LIST, list);
  }
}
export async function createSharedBoard(title) {
  if (!cachedCsrf) await fetchSession();
  return request('/api/shared-boards', { method: 'POST', body: { title } });
}
export async function searchTheWeb(q, kind) {
  return request(`/api/web-search?q=${encodeURIComponent(q)}${kind ? `&kind=${kind}` : ''}`);
}
export async function fetchDeskFeed() {
  return request('/api/desk-feed');
}
export async function runPaneHelper(paneId, question) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/panes/${encodeURIComponent(paneId)}/helper`, { method: 'POST', body: { question } });
}

async function request(path, opts = {}, _retried = false) {
  const method = (opts.method || 'GET').toUpperCase();
  if (method !== 'GET' && !cachedCsrf && path !== '/api/session') {
    await fetchSession().catch(() => {});
  }
  const headers = { ...(opts.headers || {}) };
  if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (method !== 'GET' && cachedCsrf) {
    headers['X-CSRF-Token'] = cachedCsrf;
  }
  if (activeSharedKey && path.startsWith('/api/') && !path.startsWith('/api/shared-boards')) {
    headers['X-Hop-Shared'] = activeSharedKey;
  }

  const res = await fetch(path, {
    method,
    credentials: 'include',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (
      res.status === 403 &&
      !data.code &&
      method !== 'GET' &&
      !_retried &&
      path !== '/api/session'
    ) {
      cachedCsrf = '';
      await fetchSession().catch(() => {});
      if (cachedCsrf) return request(path, opts, true);
    }
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code || null;
    err.retryAfterSec = data.retryAfterSec || Number(res.headers.get('Retry-After') || 0) || 0;
    throw err;
  }
  return data;
}

let sessionInflight = null;
export async function fetchSession() {
  // Calls that arrive together share one request, so they all get the same CSRF token.
  sessionInflight ||= request('/api/session')
    .then((data) => {
      if (data.csrfToken) cachedCsrf = data.csrfToken;
      return data;
    })
    .finally(() => {
      sessionInflight = null;
    });
  return sessionInflight;
}

export async function signInHandle({ handle, displayName, role, bio, vibe, color, lampBunnyPaired }) {
  if (!cachedCsrf) await fetchSession();
  const data = await request('/api/session', {
    method: 'POST',
    body: { handle, displayName, role, bio, vibe, color, lampBunnyPaired },
  });
  broadcastSync('session');
  return data;
}

export async function signOutHandle() {
  if (!cachedCsrf) await fetchSession();
  const data = await request('/api/session', { method: 'DELETE' });
  broadcastSync('session');
  return data;
}

export async function fetchBoard() {
  return request('/api/board');
}

export async function createLane(payload) {
  const data = await request('/api/lanes', { method: 'POST', body: payload });
  broadcastSync('board');
  return data;
}

export async function createThread(payload) {
  if (!cachedCsrf) await fetchSession();
  const data = await request('/api/threads', { method: 'POST', body: payload });
  broadcastSync('board');
  return data;
}

export async function updateThread(threadId, patch) {
  const data = await request(`/api/threads/${encodeURIComponent(threadId)}`, {
    method: 'PATCH',
    body: patch,
  });
  broadcastSync('board');
  return data;
}

export async function postMessage(threadId, payload) {
  const data = await request(`/api/threads/${encodeURIComponent(threadId)}/messages`, {
    method: 'POST',
    body: payload,
  });
  broadcastSync('board');
  return data;
}

export async function deleteMessage(threadId, messageId) {
  const data = await request(
    `/api/threads/${encodeURIComponent(threadId)}/messages/${encodeURIComponent(messageId)}`,
    { method: 'DELETE' }
  );
  broadcastSync('board');
  return data;
}

export async function toggleReaction(threadId, messageId, emoji) {
  const data = await request(
    `/api/threads/${encodeURIComponent(threadId)}/messages/${encodeURIComponent(messageId)}/reactions`,
    { method: 'POST', body: { emoji } }
  );
  broadcastSync('board');
  return data;
}

export async function createPin(payload) {
  const data = await request('/api/pins', { method: 'POST', body: payload });
  broadcastSync('board');
  return data;
}

export async function createLink(payload) {
  const data = await request('/api/links', { method: 'POST', body: payload });
  broadcastSync('board');
  return data;
}

export async function deleteLink(linkId) {
  const data = await request(`/api/links/${encodeURIComponent(linkId)}`, { method: 'DELETE' });
  broadcastSync('board');
  return data;
}

export async function applyTemplate(templateId) {
  if (!cachedCsrf) await fetchSession();
  const data = await request('/api/templates/apply', {
    method: 'POST',
    body: { templateId },
  });
  broadcastSync('board');
  return data;
}

export async function runComputerTask(threadId, command) {
  if (!cachedCsrf) await fetchSession();
  const data = await request(`/api/computers/${encodeURIComponent(threadId)}/run`, {
    method: 'POST',
    body: { command },
  });
  broadcastSync('board');
  return data;
}

export async function fetchRuns(limit = 20) {
  return request(`/api/runs?limit=${encodeURIComponent(limit)}`);
}

export async function stopRun(runId) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/runs/${encodeURIComponent(runId)}/stop`, { method: 'POST', body: {} });
}

export async function fetchHealth() {
  return request('/api/health');
}

export async function fetchHarnesses() {
  return request('/api/harnesses');
}

export async function controlComputerLifecycle(threadId, mode) {
  if (!cachedCsrf) await fetchSession();
  const data = await request(`/api/computers/${encodeURIComponent(threadId)}/${mode}`, {
    method: 'POST',
    body: {},
  });
  broadcastSync('board');
  return data;
}

export async function updateComputerPermissions(threadId, patch) {
  if (!cachedCsrf) await fetchSession();
  const data = await request(`/api/computers/${encodeURIComponent(threadId)}/permissions`, {
    method: 'PATCH',
    body: patch,
  });
  broadcastSync('board');
  return data;
}

export async function controlComputerWheel(threadId, mode) {
  if (!cachedCsrf) await fetchSession();
  const data = await request(`/api/computers/${encodeURIComponent(threadId)}/${mode}`, {
    method: 'POST',
    body: {},
  });
  broadcastSync('board');
  return data;
}

export async function runComputerAction(threadId, action, input = {}, actor = 'owner') {
  if (!cachedCsrf) await fetchSession();
  const data = await request(`/api/computers/${encodeURIComponent(threadId)}/actions`, {
    method: 'POST',
    body: { action, input, actor },
  });
  broadcastSync('board');
  return data;
}

export async function handoffComputer(fromThreadId, payload) {
  if (!cachedCsrf) await fetchSession();
  const data = await request(`/api/computers/${encodeURIComponent(fromThreadId)}/handoff`, {
    method: 'POST',
    body: payload,
  });
  broadcastSync('board');
  return data;
}

export async function decideApproval(approvalId, decision) {
  if (!cachedCsrf) await fetchSession();
  const data = await request(`/api/approvals/${encodeURIComponent(approvalId)}/decide`, {
    method: 'POST',
    body: { decision },
  });
  broadcastSync('board');
  return data;
}

export async function createSkill(payload) {
  if (!cachedCsrf) await fetchSession();
  const data = await request('/api/skills', {
    method: 'POST',
    body: payload,
  });
  broadcastSync('board');
  return data;
}

export async function runComputerSkill(threadId, skillId) {
  if (!cachedCsrf) await fetchSession();
  const data = await request(
    `/api/computers/${encodeURIComponent(threadId)}/skills/${encodeURIComponent(skillId)}/run`,
    { method: 'POST', body: {} }
  );
  broadcastSync('board');
  return data;
}

export async function sendPresence(payload) {
  if (!cachedCsrf) return null;
  try {
    return await request('/api/room/presence', {
      method: 'POST',
      body: payload,
    });
  } catch {
    return null;
  }
}

export async function triggerRoomBeacon(payload) {
  if (!cachedCsrf) await fetchSession();
  const data = await request('/api/room/beacon', {
    method: 'POST',
    body: payload,
  });
  broadcastSync('board');
  return data;
}

export async function voteRoomPoll(optionId, voterKey) {
  if (!cachedCsrf) await fetchSession();
  const data = await request('/api/room/poll/vote', {
    method: 'POST',
    body: { optionId, voterKey },
  });
  broadcastSync('board');
  return data;
}

export function broadcastCursor(payload) {
  try {
    channel?.postMessage({ type: 'cursor', ...payload, at: Date.now() });
  } catch {
    // ignore in restricted environments
  }
}

export async function fetchOverlayStatus() {
  return request('/api/overlay/status');
}

export async function generateVariants(payload) {
  if (!cachedCsrf) await fetchSession();
  return request('/api/overlay/generate', { method: 'POST', body: payload });
}

export async function fetchProfile(handle, asAudience = null) {
  const clean = encodeURIComponent(String(handle || '').replace(/^@+/, ''));
  const qs = asAudience ? `?as=${encodeURIComponent(asAudience)}` : '';
  return request(`/api/profiles/${clean}${qs}`);
}

export async function createProfileLibrary(payload) {
  if (!cachedCsrf) await fetchSession();
  return request('/api/profiles/me/libraries', {
    method: 'POST',
    body: payload,
  });
}

export async function updateProfileLibrary(libraryId, payload) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/profiles/me/libraries/${encodeURIComponent(libraryId)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function deleteProfileLibrary(libraryId) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/profiles/me/libraries/${encodeURIComponent(libraryId)}`, {
    method: 'DELETE',
  });
}

export async function toggleProfileFriend(handle, action = 'add') {
  if (!cachedCsrf) await fetchSession();
  return request('/api/profiles/me/friends', {
    method: 'POST',
    body: { handle, action },
  });
}

export async function updateMyActivity({ currentActivity, activityVisibility } = {}) {
  if (!cachedCsrf) return null;
  try {
    return await request('/api/profiles/me/activity', {
      method: 'POST',
      body: { currentActivity, activityVisibility },
    });
  } catch {
    return null;
  }
}

export async function fetchYouTubeMeta(url) {
  return request(`/api/youtube/meta?url=${encodeURIComponent(url)}`);
}

export async function fetchAiEngines() {
  return request('/api/ai/engines');
}

export async function askScreenAwareAi({ threadId, question, terminalOutput = '', byok = null, tabContext = null }) {
  if (!cachedCsrf) await fetchSession();
  return request('/api/ai/tab-chat', {
    method: 'POST',
    body: { threadId, question, terminalOutput, byok, tabContext },
  });
}

// ============================================================
// Shared Study Room + Configurable Search + Local Library API
// ============================================================

export function getSavedRoomToken(roomId) {
  if (!roomId || typeof window === 'undefined') return '';
  try {
    const ss = window.sessionStorage.getItem(`openhop_rt_${roomId}`);
    if (ss) return ss;
  } catch {
    // ignore storage errors
  }
  return '';
}

export function saveRoomToken(roomId, token) {
  if (!roomId || !token || typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(`openhop_rt_${roomId}`, token);
    const recent = JSON.parse(window.localStorage.getItem('openhop_recent_rooms') || '{}');
    recent[roomId] = { token, savedAt: Date.now() };
    window.localStorage.setItem('openhop_recent_rooms', JSON.stringify(recent));
  } catch {
    // ignore storage errors
  }
}

export function getRecentRoomTokenBackup(roomId) {
  if (!roomId || typeof window === 'undefined') return '';
  try {
    const recent = JSON.parse(window.localStorage.getItem('openhop_recent_rooms') || '{}');
    return recent?.[roomId]?.token || '';
  } catch {
    return '';
  }
}

function roomHeaders(roomId, explicitToken) {
  const tok = explicitToken !== undefined ? explicitToken : getSavedRoomToken(roomId);
  return { 'X-Room-Token': tok || 'none' };
}

// React StrictMode and quick double clicks can fire the same create or join twice.
// Callers that ask within a moment of each other share one request, so one visitor
// never becomes two rooms or two members.
const inflightRoomCalls = new Map();
function shareInflight(key, run) {
  const existing = inflightRoomCalls.get(key);
  if (existing) return existing;
  const p = run().finally(() => {
    setTimeout(() => inflightRoomCalls.delete(key), 1500);
  });
  inflightRoomCalls.set(key, p);
  return p;
}

export async function createStudyRoom({ title, guestName } = {}) {
  return shareInflight(`create:${title || ''}:${guestName || ''}`, async () => {
    if (!cachedCsrf) await fetchSession();
    const data = await request('/api/rooms', {
      method: 'POST',
      body: { title, guestName },
    });
    if (data?.room?.id && data?.memberToken) {
      saveRoomToken(data.room.id, data.memberToken);
    }
    return data;
  });
}

export async function fetchStudyRoom(roomId, explicitToken) {
  return request(`/api/rooms/${encodeURIComponent(roomId)}`, {
    headers: roomHeaders(roomId, explicitToken),
  });
}

export async function updateStudyRoom(roomId, patch) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/rooms/${encodeURIComponent(roomId)}`, {
    method: 'PATCH',
    headers: roomHeaders(roomId),
    body: patch,
  });
}

export async function createStudyRoomInvite(roomId, { ttlSeconds = 86400, maxUses = 10 } = {}) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/rooms/${encodeURIComponent(roomId)}/invites`, {
    method: 'POST',
    headers: roomHeaders(roomId),
    body: { ttlSeconds, maxUses },
  });
}

export async function joinStudyRoomByInvite(roomId, { inviteToken, guestName } = {}) {
  return shareInflight(`join:${roomId}:${inviteToken || ''}`, async () => {
    if (!cachedCsrf) await fetchSession();
    // Send the member token this browser already holds, so the server reconnects
    // the same member instead of adding a new one.
    const existing = getSavedRoomToken(roomId) || getRecentRoomTokenBackup(roomId);
    const data = await request(`/api/rooms/${encodeURIComponent(roomId)}/join`, {
      method: 'POST',
      headers: { 'X-Room-Token': existing || 'none' },
      body: { inviteToken, guestName },
    });
    if (data?.memberToken) {
      saveRoomToken(roomId, data.memberToken);
    }
    return data;
  });
}

export async function addStudyRoomNode(roomId, payload) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/rooms/${encodeURIComponent(roomId)}/nodes`, {
    method: 'POST',
    headers: roomHeaders(roomId),
    body: payload,
  });
}

export async function updateStudyRoomNode(roomId, nodeId, patch) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/rooms/${encodeURIComponent(roomId)}/nodes/${encodeURIComponent(nodeId)}`, {
    method: 'PATCH',
    headers: roomHeaders(roomId),
    body: patch,
  });
}

export async function deleteStudyRoomNode(roomId, nodeId) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/rooms/${encodeURIComponent(roomId)}/nodes/${encodeURIComponent(nodeId)}`, {
    method: 'DELETE',
    headers: roomHeaders(roomId),
  });
}

export async function addStudyRoomLink(roomId, payload) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/rooms/${encodeURIComponent(roomId)}/links`, {
    method: 'POST',
    headers: roomHeaders(roomId),
    body: payload,
  });
}

export async function deleteStudyRoomLink(roomId, linkId) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/rooms/${encodeURIComponent(roomId)}/links/${encodeURIComponent(linkId)}`, {
    method: 'DELETE',
    headers: roomHeaders(roomId),
  });
}

// engine: 'legacy' (default), 'openworker', 'compare' or 'openworker-tools'. See GET .../ai/engines.
export async function askStudyRoomAi(roomId, { sourceNodeId, question, byok = null, engine = 'legacy' }) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/rooms/${encodeURIComponent(roomId)}/ai`, {
    method: 'POST',
    headers: roomHeaders(roomId),
    body: { sourceNodeId, question, byok, ...(engine && engine !== 'legacy' ? { engine } : {}) },
  });
}

// Which coach engines this room can use: { legacy: {available}, openworker: {available, reason?} }.
export async function fetchStudyRoomAiEngines(roomId) {
  return request(`/api/rooms/${encodeURIComponent(roomId)}/ai/engines`, {
    headers: roomHeaders(roomId),
  });
}

// decision: 'allow' or 'deny'. Allow runs the pin or the note once.
export async function decideStudyRoomAiApproval(roomId, approvalId, decision) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/rooms/${encodeURIComponent(roomId)}/ai/approvals/${encodeURIComponent(approvalId)}`, {
    method: 'POST',
    headers: roomHeaders(roomId),
    body: { decision },
  });
}

export async function postStudyRoomChat(roomId, body) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/rooms/${encodeURIComponent(roomId)}/chat`, {
    method: 'POST',
    headers: roomHeaders(roomId),
    body: { body },
  });
}

export async function updateStudyRoomCall(roomId, payload) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/rooms/${encodeURIComponent(roomId)}/call`, {
    method: 'POST',
    headers: roomHeaders(roomId),
    body: payload,
  });
}

export async function playStudyRoomGame(roomId, payload) {
  if (!cachedCsrf) await fetchSession();
  return request(`/api/rooms/${encodeURIComponent(roomId)}/game`, {
    method: 'POST',
    headers: roomHeaders(roomId),
    body: payload,
  });
}

export async function searchStudySources(query, { localLibrary = false } = {}) {
  const qs = new URLSearchParams({ q: query || '' });
  if (localLibrary) qs.set('localLibrary', '1');
  return request(`/api/search?${qs.toString()}`);
}

export async function fetchLocalLibraryStatus() {
  return request('/api/local-library/status');
}

export async function fetchLocalKiwix({ query = '', slug = '' } = {}) {
  const qs = new URLSearchParams();
  if (query) qs.set('q', query);
  if (slug) qs.set('slug', slug);
  return request(`/api/local-library/kiwix?${qs.toString()}`);
}


// ============================================================
// Split panes + live pages + remote live browser
// ============================================================

const frameCache = new Map();
export async function checkFrame(url) {
  if (frameCache.has(url)) return frameCache.get(url);
  const p = request(`/api/frame-check?url=${encodeURIComponent(url)}`).then((d) => d.frame);
  frameCache.set(url, p);
  p.catch(() => frameCache.delete(url));
  return p;
}

export async function suggestSplit({ threadId, text }) {
  return request('/api/split/suggest', { method: 'POST', body: { threadId, text } });
}

export async function splitBoard(threadId, panes) {
  if (!cachedCsrf) await fetchSession();
  const data = await request(`/api/threads/${encodeURIComponent(threadId)}/split`, {
    method: 'POST',
    body: { panes },
  });
  broadcastSync('board');
  return data;
}

export async function removePane(threadId) {
  const data = await request(`/api/threads/${encodeURIComponent(threadId)}`, { method: 'DELETE' });
  broadcastSync('board');
  return data;
}

export async function fetchCallIceServers() {
  return request('/api/rtc/ice', { method: 'POST' });
}

export async function fetchRemoteStatus() {
  return request('/api/remote/status');
}

export async function openRemoteSession(url) {
  if (!cachedCsrf) await fetchSession();
  return request('/api/remote/sessions', { method: 'POST', body: { url } });
}

export async function closeRemoteSession(sessionId) {
  return request(`/api/remote/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' }).catch(() => null);
}
