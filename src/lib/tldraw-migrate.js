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

export function threadToBoardShape(thread) {
  const size = cardSizeOf(thread);
  const boardType = boardTypeFor(thread);
  const youtubeId = extractYouTubeId(thread.browser?.url || thread.contextUrl || '') || (boardType === 'video' ? '00jbG_cfGuQ' : undefined);
  return {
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

/** Unbound arrows between card edges (visual parity v1; bindings are wave 2). */
export function linksToArrows(threads = [], links = []) {
  const byId = new Map(threads.map((t) => [t.id, t]));
  const arrows = [];
  for (const link of links || []) {
    const a = byId.get(link.from);
    const b = byId.get(link.to);
    if (!a || !b) continue;
    const as = cardSizeOf(a);
    const bs = cardSizeOf(b);
    const ax = (Number(a.x) || 0) + as.w / 2;
    const ay = (Number(a.y) || 0) + as.h / 2;
    const bx = (Number(b.x) || 0) + bs.w / 2;
    const by = (Number(b.y) || 0) + bs.h / 2;
    arrows.push({
      type: 'arrow',
      x: ax,
      y: ay,
      props: {
        start: { x: 0, y: 0 },
        end: { x: bx - ax, y: by - ay },
        bend: 0,
      },
    });
  }
  return arrows;
}
