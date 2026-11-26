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

  const res = await fetch(path, {
    method,
    credentials: 'include',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 403 && method !== 'GET' && !_retried && path !== '/api/session') {
      cachedCsrf = '';
      await fetchSession().catch(() => {});
      if (cachedCsrf) return request(path, opts, true);
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchSession() {
  const data = await request('/api/session');
  if (data.csrfToken) cachedCsrf = data.csrfToken;
  return data;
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
