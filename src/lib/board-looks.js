export const BOARD_LOOKS_KEY = 'openhop_board_looks';

export const POSTERS = [
  { id: 'desk', label: 'Desk', hint: 'Warm paper, the usual board' },
  { id: 'blueprint', label: 'Blueprint', hint: 'Cool ruled drafting sheet' },
  { id: 'arcade', label: 'Arcade', hint: 'Dark cabinet with light type' },
  { id: 'night', label: 'Night', hint: 'Lamp-warm ink board' },
  { id: 'field', label: 'Field', hint: 'Sage notebook lines' },
];

const IDS = new Set(POSTERS.map((poster) => poster.id));

export function normalizeLook(look) {
  return IDS.has(look) ? look : 'desk';
}

export function sanitizeLooks(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const next = {};
  for (const [id, look] of Object.entries(raw)) {
    if (typeof id !== 'string' || !id || id.length > 80) continue;
    if (!IDS.has(look) || look === 'desk') continue;
    next[id] = look;
  }
  return next;
}

export function loadBoardLooks(storage) {
  try {
    const store = storage || globalThis.localStorage;
    return sanitizeLooks(JSON.parse(store.getItem(BOARD_LOOKS_KEY) || '{}'));
  } catch {
    return {};
  }
}

export function saveBoardLooks(looks, storage) {
  const clean = sanitizeLooks(looks);
  try {
    const store = storage || globalThis.localStorage;
    store.setItem(BOARD_LOOKS_KEY, JSON.stringify(clean));
  } catch {
    // Storage can be blocked. The look still applies for this visit.
  }
  return clean;
}

export function withLook(looks, threadId, look) {
  const next = { ...sanitizeLooks(looks) };
  const normalized = normalizeLook(look);
  if (!threadId || normalized === 'desk') delete next[threadId];
  else next[threadId] = normalized;
  return next;
}
