/**
 * Pure math for the Explore functions about Open Hop itself: how much a
 * hangout can share at once, and how many connections a voice mesh makes.
 * Limits mirror the ones the app really enforces.
 */
import { MAX_PANES } from './pane-layout.js';

export const SHARE_BOARD_LIMIT = 3; // server/store.mjs SHARED_MAX_BOARDS
export const PANE_LIMIT = MAX_PANES; // server/panes.mjs MAX_PANES_PER_GROUP

const clampInt = (value, lo, hi, fallback) => {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
};

/** Full-mesh WebRTC: every person connects to every other person. */
export function meshConnections(people) {
  const n = clampInt(people, 0, 500, 0);
  return n < 2 ? 0 : (n * (n - 1)) / 2;
}

/**
 * What a hangout can share at once.
 * - Each person shares at most 3 boards.
 * - Each board holds at most 15 boxes (the root box counts as one).
 * - A pad holds at most `padBoxLimit` boxes.
 * - Voice is a full mesh: connections = people × (people − 1) / 2.
 */
export function hangoutCapacity({ people, boardsEach, panesEach, padBoxLimit = 20 } = {}) {
  const p = clampInt(people, 1, 99, 2);
  const b = clampInt(boardsEach, 1, 99, 3);
  const panes = clampInt(panesEach, 1, 99, 2);
  const boardsPerPerson = Math.min(b, SHARE_BOARD_LIMIT);
  const panesPerBoard = Math.min(panes, PANE_LIMIT);
  const sharedBoards = p * boardsPerPerson;
  const totalBoxes = sharedBoards * panesPerBoard;
  const padLimit = clampInt(padBoxLimit, 1, 999, 20);
  return {
    valid: true,
    people: p,
    boardsEach: boardsPerPerson,
    panesEach: panesPerBoard,
    sharedBoards,
    totalBoxes,
    connections: meshConnections(p),
    padLimit,
    overPad: totalBoxes > padLimit,
    boardsCapped: b > SHARE_BOARD_LIMIT,
    panesCapped: panes > PANE_LIMIT,
  };
}
