/**
 * Room directory + agent dispatch. Steal the mechanic (rooms list + releasing
 * an agent for a specific activity in a specific room), write our own
 * expression. No fake presence: every row is verified against the live server,
 * and every agent run uses the room's real study-coach runtime.
 *
 * The network layer is injected by the caller (see the `transport`
 * parameter) so the pure helpers stay testable in plain Node without
 * booting the app's realtime channel, and no dynamic import of the API
 * client is needed in the bundle.
 */

import { isStarterNode } from './first-win.js';

const RECENT_KEY = 'openhop_recent_rooms';
const MAX_RECENT = 12;

/** @returns {Array<{ roomId: string, token?: string, savedAt?: number }>} */
export function readRecentRoomIds(storage = globalThis.localStorage, key = RECENT_KEY) {
  let raw = null;
  try {
    raw = storage?.getItem(key);
  } catch {
    return [];
  }
  if (!raw) return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!parsed || typeof parsed !== 'object') return [];
  return Object.entries(parsed)
    .map(([roomId, value]) => ({
      roomId: String(roomId),
      token: value?.token || '',
      savedAt: Number(value?.savedAt) || 0,
    }))
    .filter((entry) => entry.roomId)
    .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
    .slice(0, MAX_RECENT);
}

/** Counts of real, finished work in a verified room. Starter source excluded. */
export function roomSummary(room) {
  const nodes = room?.nodes || [];
  const pinned = nodes.filter((n) => (n.kind === 'source' || n.kind === 'video') && !isStarterNode(n, room)).length;
  const notes = nodes.filter((n) => n.kind === 'note' || n.kind === 'ai-note').length;
  const members = (room?.members || []).filter((m) => !m.isSample).length;
  return {
    id: room?.id || '',
    title: String(room?.title || 'Untitled room').slice(0, 90),
    pinned,
    notes,
    members,
    lastActivity: room?.updatedAt || room?.createdAt || null,
    link: `/?room=${encodeURIComponent(room?.id || '')}`,
  };
}

/** Find a room by id, id prefix, or title substring (case-insensitive). */
export function findRoomMatch(rooms, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return null;
  return (
    rooms.find((r) => r.id.toLowerCase() === q) ||
    rooms.find((r) => r.id.toLowerCase().startsWith(q)) ||
    rooms.find((r) => r.title.toLowerCase().includes(q)) ||
    null
  );
}

/** Live-verified list of rooms this browser can reach. */
export async function listCreatedRooms(storage = globalThis.localStorage, transport = null) {
  const recent = readRecentRoomIds(storage);
  if (!transport) {
    return recent.map(({ roomId }) => ({ id: roomId, title: roomId, pinned: 0, notes: 0, members: 0, lastActivity: null, link: `/?room=${roomId}`, ok: false, error: 'App connection unavailable.' }));
  }
  const api = transport;
  const out = await Promise.all(
    recent.map(async ({ roomId }) => {
      try {
        const res = await api.fetchStudyRoom(roomId);
        const room = res?.room || res || null;
        if (!room?.id) return { id: roomId, title: roomId, pinned: 0, notes: 0, members: 0, lastActivity: null, link: `/?room=${roomId}`, ok: false, error: 'No room returned.' };
        return { ...roomSummary(room), ok: true };
      } catch (err) {
        return { id: roomId, title: roomId, pinned: 0, notes: 0, members: 0, lastActivity: null, link: `/?room=${roomId}`, ok: false, error: err.message || 'Could not reach this room.' };
      }
    }),
  );
  return out;
}

/**
 * Release a room's agent for a specific activity in a specific room.
 * `roomQuery` matches id or title. `activity` is a real request run through
 * the room's study-coach runtime.
 */
export async function releaseAgentToRoom({ roomQuery, activity, storage = globalThis.localStorage, transport = null } = {}) {
  const cleanQuery = String(roomQuery || '').trim();
  const cleanActivity = String(activity || '').trim();
  if (!cleanQuery) return { ok: false, error: 'Say which room.', hint: 'Try `release <room> to <activity>`.' };
  if (!cleanActivity) return { ok: false, error: 'Say what the agent should do.', hint: 'Try `release <room> to <activity>`.' };
  if (!transport) return { ok: false, error: 'App connection unavailable.', hint: 'Open the room from the Study Room tab.' };
  const api = transport;

  const rooms = await listCreatedRooms(storage, api);
  const verified = rooms.filter((r) => r.ok);
  const target = findRoomMatch(verified, cleanQuery) || findRoomMatch(rooms, cleanQuery);
  if (!target) {
    return { ok: false, error: `No room matching "${cleanQuery}".`, hint: 'Run `rooms` to see which rooms this browser can reach.' };
  }
  if (target.ok === false) {
    return { ok: false, error: `Room "${target.title}" could not be verified.`, hint: target.error || 'Retry when it is reachable.' };
  }

  try {
    const res = await api.askStudyRoomAi(target.id, { sourceNodeId: null, question: cleanActivity });
    if (!res?.ok) {
      return { ok: false, error: res?.error || 'The room agent could not run.', hint: res?.retryAfterSec ? `Retry in ${res.retryAfterSec}s.` : 'Retry when ready.' };
    }
    return {
      ok: true,
      kind: 'release',
      roomTitle: target.title,
      roomId: target.id,
      answer: String(res.answer || ''),
      sourceTitle: res.sourceTitle || null,
      integration: res.integration?.label || res.integration?.provider || null,
    };
  } catch (err) {
    return { ok: false, error: err.message || 'Could not reach the room agent.', hint: 'Check connection and retry.' };
  }
}
