/**
 * First win: the one real action that turns a fresh study room into a finished
 * artifact in under a minute.
 *
 * Rules (docs/research/legal-ethical-gamification.md §4):
 *  - the win is work a person keeps — one pinned source, with its attribution;
 *  - nothing is invented: the pin comes from a live search response, and if the
 *    search fails we say so instead of writing a source from memory;
 *  - no points, streaks or badges, and the offer disappears once the work exists.
 */

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'the', 'of', 'for', 'to', 'in', 'on', 'with', 'from',
  'study', 'room', 'shared', 'private', 'watch', 'notes', 'note', 'recap',
  'session', 'source', 'guide', 'deep', 'dive', 'live', 'new',
]);

const FALLBACK_QUERY = 'active recall';

/**
 * Turn a room title into a short, searchable topic. Room titles look like
 * "Shared Study Room · Cellular Energy & Active Recall", so the longest segment
 * before an ampersand is usually the actual subject.
 * @param {any} room
 * @returns {string}
 */
export function deriveSearchQuery(room) {
  const raw = String(room?.title || '').trim();
  const video = String(room?.activeVideo?.title || '').trim();
  const segments = [raw, video]
    .join(' · ')
    .split(/[·•|>]|—|–/)
    .map((part) => part.split('&')[0])
    .map((part) => part.replace(/[^\p{L}\p{N}\s'-]/gu, ' '))
    .map((part) => part.trim())
    .filter(Boolean);

  for (const segment of segments) {
    const words = segment
      .split(/\s+/)
      .filter((word) => !STOP_WORDS.has(word.toLowerCase()))
      .slice(0, 6);
    if (words.length >= 2) return words.join(' ');
  }
  return FALLBACK_QUERY;
}

/**
 * @param {{ room?: any, completedSteps?: Record<string, boolean>, searchAvailable?: boolean }} input
 * @returns {{
 *   key: string,
 *   query: string,
 *   headline: string,
 *   body: string,
 *   actionLabel: string,
 *   available: boolean,
 *   unavailableReason: string | null,
 * } | null}
 */
export function pickFirstWin({ room, completedSteps = {}, searchAvailable = true } = {}) {
  // The work already exists — stop offering it, even when a partner did it.
  if (completedSteps.pinned) return null;

  const query = deriveSearchQuery(room);
  const available = Boolean(searchAvailable);

  return {
    key: 'pin-first-source',
    query,
    headline: 'Your first win: one pinned source',
    body: available
      ? `Searches live sources for “${query}” and pins the top result into your map. You keep the source, its link, and a recap you can share.`
      : `Search is unavailable right now, so this shortcut is off. Search for “${query}” in the Search panel when it is back, or pin a caption quote from Watch.`,
    actionLabel: available ? 'Pin my first source' : 'Search unavailable',
    available,
    unavailableReason: available ? null : 'Live search is not reachable from here right now.',
  };
}

/**
 * True for the source the room ships with, which is not the viewer's work.
 * Legacy rooms created before `isStarter` existed are matched by shape: the
 * host's first video node, created at the same instant as the room.
 * @param {any} node
 * @param {any} room
 * @returns {boolean}
 */
export function isStarterNode(node, room) {
  if (!node) return false;
  if (node.isStarter === true) return true;
  if (node.kind !== 'video') return false;
  const host = (room?.members || [])[0];
  return Boolean(
    host &&
      room?.createdAt &&
      node.createdAt === room.createdAt &&
      node.createdByHandle === host.handle &&
      (node.orderIndex ?? 0) === 0,
  );
}
