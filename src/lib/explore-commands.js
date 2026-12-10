/**
 * Command layer for Explore: a terminal-style, plain-language command grammar
 * that runs pre-created checks and functions. Everything here is pure so the
 * grammar can be tested; the UI only applies effects for the returned kind.
 *
 * Commands (all keywords lowercase; numbers are counts unless said):
 *   help
 *   social <people> [boards each] [boxes each]   hangout capacity
 *   scroll together|rooms                        jump to a section
 *   rooms                                        list rooms this browser can reach
 *   release <room> to <activity>                 send a room agent to do something real
 *   clear                                        clear output
 *   back                                         close explore
 */

import { hangoutCapacity } from './explore-math.js';

export const SCROLL_TARGETS = {
  together: 'explore-group-together',
  rooms: 'explore-group-rooms',
};

export const COMMAND_HELP = [
  { form: 'social <people> [boards each] [boxes each]', what: 'How many boards, boxes and voice connections a hangout makes.' },
  { form: 'scroll together|rooms', what: 'Jump to a section.' },
  { form: 'rooms', what: 'List rooms this browser can reach.' },
  { form: 'release <room> to <activity>', what: 'Send a room agent to do something real.' },
  { form: 'clear', what: 'Clear output.' },
  { form: 'back', what: 'Close explore.' },
];

function num(token) {
  if (token == null) return NaN;
  const n = Number(String(token).trim().toLowerCase());
  return Number.isFinite(n) ? n : NaN;
}

function fail(error, hint = 'Type `help` to see what you can do.') {
  return { ok: false, kind: 'error', error, hint };
}

/** @returns {{ ok: boolean, kind: string, params?: any, data?: any, error?: string, hint?: string }} */
export function runExploreCommand(text) {
  const raw = String(text || '').trim();
  if (!raw) return fail('Say what you want to see.', 'Try `social 2`.');
  const tokens = raw.split(/\s+/).filter(Boolean);
  const lower = tokens.map((t) => t.toLowerCase());
  const verb = lower[0] || '';

  if (verb === 'help' || verb === '?' || verb === 'commands') {
    return { ok: true, kind: 'help', data: { commands: COMMAND_HELP } };
  }
  if (verb === 'clear') return { ok: true, kind: 'clear' };
  if (verb === 'back' || verb === 'close' || verb === 'q' || verb === 'quit') return { ok: true, kind: 'close' };

  if (verb === 'scroll' || verb === 'jump' || verb === 'goto') {
    const target = (lower[1] || '').replace(/^explore-group-/, '');
    if (!SCROLL_TARGETS[target]) {
      return fail(`Can't scroll to "${tokens[1] || ''}".`, 'Try `scroll together` or `scroll rooms`.');
    }
    return { ok: true, kind: 'scroll', params: { target }, data: { elementId: SCROLL_TARGETS[target] } };
  }

  if (verb === 'social' || verb === 'hangout' || verb === 'share') {
    const people = num(tokens[1]);
    if (!Number.isFinite(people) || people < 1) {
      return fail('Need how many people are hanging out.', 'Try `social 2`.');
    }
    const boardsEach = Number.isFinite(num(tokens[2])) ? num(tokens[2]) : 3;
    const panesEach = Number.isFinite(num(tokens[3])) ? num(tokens[3]) : 2;
    return { ok: true, kind: 'social', params: { people, boardsEach, panesEach }, data: hangoutCapacity({ people, boardsEach, panesEach }) };
  }

  if (verb === 'rooms' || verb === 'room-list') {
    return { ok: true, kind: 'rooms' };
  }

  if (verb === 'release' || verb === 'send-agent' || verb === 'agent') {
    const toIndex = lower.indexOf('to');
    if (toIndex === -1) {
      return fail('Say `release <room> to <activity>`.', 'Try `release cellular to What is ATP?`.');
    }
    const roomQuery = tokens.slice(1, toIndex).join(' ').trim();
    const activity = tokens.slice(toIndex + 1).join(' ').trim();
    if (!roomQuery || !activity) {
      return fail('Say which room and what to do.', 'Try `release cellular to What is ATP?`.');
    }
    return { ok: true, kind: 'release', params: { roomQuery, activity } };
  }

  return fail(`I don't know "${verb}".`, 'Type `help` to see what you can do.');
}
