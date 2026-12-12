/**
 * Pad threads -> tldraw board shapes (pure, tested).
 * The server board stays the source of truth for the classic Pad;
 * this mapping builds the tldraw seed on first Canvas load.
 */
import { extractYouTubeId } from './web-address.js';
import { cardSizeOf } from './pad-field.js';

export function boardTypeFor(thread) {
  if (!thread) return 'note';
  const yt = extractYouTubeId(thread.browser?.url || thread.contextUrl || '');
  if (yt || thread.specimenId === 'youtube-live') return 'video';
  switch (thread.specimenId) {
    case 'terminal-tab':
      return 'terminal';
    case 'prompt-engineer':
      return 'prompt';
    case 'inspo-board':
    case 'token-sheet':
      return 'inspo';
    case 'custom-note':
      return 'note';
    case 'hangout-demo':
    case 'browser-rail':
    case 'doordash-utility':
    case 'study-coach':
    case 'ai-orchestrator':
    case 'lamp-hero':
    case 'memory-gate':
    case 'tutorial-guide':
      return 'utility';
    default:
      return 'note';
  }
}

/** Deterministic tldraw shape id per thread, so arrows can bind to boards. */
export function shapeIdForThread(threadId) {
  const safe = String(threadId || 'board').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48);
  return `shape:board-${safe}`;
}

export function threadToBoardShape(thread) {
  const size = cardSizeOf(thread);
  const boardType = boardTypeFor(thread);
  const youtubeId = extractYouTubeId(thread.browser?.url || thread.contextUrl || '') || (boardType === 'video' ? '00jbG_cfGuQ' : undefined);
  return {
    id: shapeIdForThread(thread.id),
    type: 'board',
    x: Number.isFinite(Number(thread.x)) ? Number(thread.x) : 0,
    y: Number.isFinite(Number(thread.y)) ? Number(thread.y) : 0,
    props: {
      w: size.w,
      h: size.h,
      title: thread.title || 'Untitled board',
      boardType,
      content:
        thread.summary ||
        thread.messages?.[0]?.body ||
        thread.browser?.textPreview ||
        thread.contextUrl ||
        '',
      meta: {
        threadId: thread.id,
        specimenId: thread.specimenId || '',
        contextUrl: thread.contextUrl || thread.browser?.url || '',
        computerId: thread.computerId || '',
        state: thread.state || '',
        agentStatus: thread.agentStatus || 'running',
        controlHolder: thread.control?.holder || '',
        ...(youtubeId ? { youtubeId } : {}),
      },
    },
  };
}

export function threadsToBoardShapes(threads = []) {
  return threads.filter((t) => t && t.id).map(threadToBoardShape);
}

/**
 * Canvas -> Pad write-back patch for one board-shape update, or null when
 * nothing the server thread cares about changed (position/size/title).
 */
export function shapePatch(before, after) {
  if (!before || !after) return null;
  const patch = {};
  const bx = Math.round(Number(before.x) || 0);
  const by = Math.round(Number(before.y) || 0);
  const ax = Math.round(Number(after.x) || 0);
  const ay = Math.round(Number(after.y) || 0);
  if (ax !== bx) patch.x = ax;
  if (ay !== by) patch.y = ay;
  const bw = Math.round(Number(before.props?.w) || 0);
  const bh = Math.round(Number(before.props?.h) || 0);
  const aw = Math.round(Number(after.props?.w) || 0);
  const ah = Math.round(Number(after.props?.h) || 0);
  if (aw !== bw) patch.w = aw;
  if (ah !== bh) patch.h = ah;
  if (after.props?.title && after.props.title !== before.props?.title) patch.title = after.props.title;
  return Object.keys(patch).length ? patch : null;
}

function anchorFor(fromRect, toRect) {
  const dx = toRect.cx - fromRect.cx;
  const dy = toRect.cy - fromRect.cy;
  if (Math.abs(dx) >= Math.abs(dy) * 0.75) {
    return dx >= 0
      ? { start: { x: 1, y: 0.5 }, end: { x: 0, y: 0.5 } }
      : { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } };
  }
  return dy >= 0
    ? { start: { x: 0.5, y: 1 }, end: { x: 0.5, y: 0 } }
    : { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } };
}

/**
 * Bound arrows: terminals attach to board edges via binding records, so
 * arrows follow boards when they move. Returns { arrows, bindings } for
 * editor.createShapes(arrows) + editor.createBindings(bindings).
 */
export function linksToBoundArrows(threads = [], links = []) {
  const byId = new Map(threads.map((t) => [t.id, t]));
  const arrows = [];
  const bindings = [];
  const usedIds = new Set();
  const rectOfCard = (t) => {
    const s = cardSizeOf(t);
    const x = Number(t.x) || 0;
    const y = Number(t.y) || 0;
    return { x, y, w: s.w, h: s.h, cx: x + s.w / 2, cy: y + s.h / 2 };
  };
  for (const link of links || []) {
    const a = byId.get(link.from);
    const b = byId.get(link.to);
    if (!a || !b) continue;
    const ra = rectOfCard(a);
    const rb = rectOfCard(b);
    const { start, end } = anchorFor(ra, rb);
    const base = `shape:arrow-${String(link.id || `${link.from}-${link.to}`).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48)}`;
    let arrowId = base;
    let n = 2;
    while (usedIds.has(arrowId)) {
      arrowId = `${base}-${n}`;
      n += 1;
    }
    usedIds.add(arrowId);
    const fromId = shapeIdForThread(a.id);
    const toId = shapeIdForThread(b.id);
    arrows.push({
      id: arrowId,
      type: 'arrow',
      x: ra.x + start.x * ra.w,
      y: ra.y + start.y * ra.h,
      props: {
        start: { type: 'binding', boundShapeId: fromId, normalizedAnchor: start, isExact: false },
        end: { type: 'binding', boundShapeId: toId, normalizedAnchor: end, isExact: false },
        bend: 0,
      },
    });
    bindings.push(
      { type: 'arrow', fromId: arrowId, toId: fromId, props: { terminal: 'start', normalizedAnchor: start, isExact: false } },
      { type: 'arrow', fromId: arrowId, toId: toId, props: { terminal: 'end', normalizedAnchor: end, isExact: false } },
    );
  }
  return { arrows, bindings };
}
