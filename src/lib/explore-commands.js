/**
 * Command layer for Explore: a terminal-style, plain-language command grammar
 * that runs pre-created checks and functions. Everything here is pure so the
 * grammar can be tested; the UI only applies effects for the returned kind.
 *
 * Commands (all keywords lowercase; numbers in centimetres unless said):
 *   help
 *   measure <length> <width> <depth>          room/box math
 *   room <length> <width> <depth>             alias for measure
 *   fit <w> <d> <h> in <l> <w> <d> <h> [margin <cm>]   furniture fit
 *   energy <kg> <cm> <age> [male|female] [activity]    BMR + total kcal/day
 *   scroll measure|compute|fit                jump to a section
 *   clear                                     clear output
 *   back                                      close explore
 */

import { boxMath, bmrTdee, furnitureFit } from './explore-math.js';

export const SCROLL_TARGETS = {
  measure: 'explore-group-measure',
  compute: 'explore-group-compute',
  fit: 'explore-group-fit',
};

export const COMMAND_HELP = [
  { form: 'measure <length> <width> <depth>', what: 'Room/box math in cm → area, perimeter, volume.' },
  { form: 'fit <w> <d> <h> in <l> <w> <d> <h> [margin <cm>] [rot <deg>]', what: 'Furniture fit with clearance + reorientation, in cm.' },
  { form: 'energy <kg> <cm> <age> [male|female] [activity]', what: 'Basal + total kcal/day.' },
  { form: 'scroll measure|compute|fit', what: 'Jump to a section.' },
  { form: 'rooms', what: 'List rooms this browser can reach.' },
  { form: 'release <room> to <activity>', what: 'Send a room agent to do something real.' },
  { form: 'clear', what: 'Clear output.' },
  { form: 'back', what: 'Close explore.' },
];

const ACTIVITIES = ['sedentary', 'light', 'moderate', 'active', 'very'];

function num(token) {
  if (token == null) return NaN;
  const t = String(token).trim().toLowerCase().replace(/(cm|kg|yr|year|years)$/i, '');
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

function fail(error, hint = 'Type `help` to see what you can do.') {
  return { ok: false, kind: 'error', error, hint };
}

function tokensOf(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean);
}

/** @returns {{ ok: boolean, kind: string, params?: any, data?: any, error?: string, hint?: string }} */
export function runExploreCommand(text) {
  const raw = String(text || '').trim();
  if (!raw) return fail('Say what you want checked.', 'Try `measure 400 300 40`.');

  const tokens = tokensOf(raw);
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
      return fail(`Can't scroll to "${tokens[1] || ''}".`, 'Try `scroll measure`, `scroll compute`, or `scroll fit`.');
    }
    return { ok: true, kind: 'scroll', params: { target }, data: { elementId: SCROLL_TARGETS[target] } };
  }

  if (verb === 'measure' || verb === 'room' || verb === 'box') {
    const [lengthCm, widthCm, depthCm] = [num(tokens[1]), num(tokens[2]), num(tokens[3])];
    if ([lengthCm, widthCm, depthCm].some((n) => !Number.isFinite(n) || n <= 0)) {
      return fail('Need three numbers, in cm.', 'Try `measure 400 300 40`.');
    }
    const data = boxMath({ lengthCm, widthCm, depthCm });
    return { ok: true, kind: 'measure', params: { lengthCm, widthCm, depthCm }, data };
  }

  if (verb === 'fit') {
    const inIndex = lower.indexOf('in');
    if (inIndex === -1) {
      return fail('Say `fit <w> <d> <h> in <l> <w> <d> <h>`.', 'Try `fit 120 60 45 in 200 100 80 200`.');
    }
    const furniture = [num(tokens[1]), num(tokens[2]), num(tokens[3])];
    const room = [num(tokens[inIndex + 1]), num(tokens[inIndex + 2]), num(tokens[inIndex + 3]), num(tokens[inIndex + 4])];
    if ([...furniture, ...room].some((n) => !Number.isFinite(n) || n <= 0)) {
      return fail('Need four furniture numbers, then four room numbers, in cm.', 'Try `fit 120 60 45 in 200 100 80 200`.');
    }
    let marginCm = 0;
    const marginIndex = lower.indexOf('margin');
    if (marginIndex !== -1) {
      marginCm = num(tokens[marginIndex + 1]);
      if (!Number.isFinite(marginCm) || marginCm < 0) return fail('Margin needs a number in cm.', 'Try `margin 5`.');
    }
    let rotationDeg = 0;
    const rotIndex = lower.indexOf('rot');
    if (rotIndex !== -1) {
      rotationDeg = num(tokens[rotIndex + 1]);
      if (!Number.isFinite(rotationDeg)) return fail('Rotation needs a number in degrees.', 'Try `rot 45`.');
    }
    const [fW, fD, fH] = furniture;
    const [rL, rW, rD, rH] = room;
    const data = furnitureFit({
      furniture: { widthCm: fW, depthCm: fD, heightCm: fH },
      room: { lengthCm: rL, widthCm: rW, depthCm: rD, heightCm: rH },
      marginCm,
      rotationDeg,
    });
    return {
      ok: true,
      kind: 'fit',
      params: { furniture: { widthCm: fW, depthCm: fD, heightCm: fH }, room: { lengthCm: rL, widthCm: rW, depthCm: rD, heightCm: rH }, marginCm, rotationDeg },
      data,
    };
  }

  if (verb === 'energy' || verb === 'bmr' || verb === 'calories' || verb === 'kcal') {
    const weightKg = num(tokens[1]);
    const heightCm = num(tokens[2]);
    const age = num(tokens[3]);
    if ([weightKg, heightCm, age].some((n) => !Number.isFinite(n) || n <= 0)) {
      return fail('Need weight (kg), height (cm) and age.', 'Try `energy 70 175 30`.');
    }
    let sex = 'unknown';
    let activity = 'moderate';
    for (const token of lower.slice(4)) {
      if (token === 'male' || token === 'female') sex = token;
      else if (ACTIVITIES.includes(token)) activity = token;
      else return fail(`I don't know "${token}".`, `Try male/female or ${ACTIVITIES.join(', ')}.`);
    }
    const data = bmrTdee({ weightKg, heightCm, age, sex, activity });
    return { ok: true, kind: 'energy', params: { weightKg, heightCm, age, sex, activity }, data };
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
