/** Empty field on every side of the card world. Three times the old leading gutter (640 by 480). */
export const PAN_MARGIN_X = 1920;
export const PAN_MARGIN_Y = 1440;

/** Pinch, wheel, and the minus button. Fit stays higher so cards stay readable. */
export const MIN_ZOOM = 0.32;
export const MAX_ZOOM = 1.5;
export const FIT_MIN_ZOOM = 0.55;
export const FIT_MAX_ZOOM = 1.04;

export const CARD_W = 318;
export const CARD_H = 266;
export const MIN_CARD_W = 240;
export const MAX_CARD_W = 2400;
export const MIN_CARD_H = 188;
export const MAX_CARD_H = 1600;

export function clampCardPos(x, y) {
  return {
    x: Math.max(-PAN_MARGIN_X + 48, Math.round(Number(x) || 0)),
    y: Math.max(-PAN_MARGIN_Y + 48, Math.round(Number(y) || 0)),
  };
}

export function clampCardSize(w, h) {
  const width = Number(w);
  const height = Number(h);
  return {
    w: Math.max(MIN_CARD_W, Math.min(MAX_CARD_W, Math.round(Number.isFinite(width) ? width : CARD_W))),
    h: Math.max(MIN_CARD_H, Math.min(MAX_CARD_H, Math.round(Number.isFinite(height) ? height : CARD_H))),
  };
}

export function cardSizeOf(thread) {
  const w = Number(thread?.w);
  const h = Number(thread?.h);
  return {
    w: Number.isFinite(w) ? Math.max(MIN_CARD_W, Math.min(MAX_CARD_W, w)) : CARD_W,
    h: Number.isFinite(h) ? Math.max(MIN_CARD_H, Math.min(MAX_CARD_H, h)) : CARD_H,
  };
}

const SHIFT_START = 420;
const SHIFT_FULL = 1100;

export function scrollSize(worldW, worldH, zoom) {
  return {
    w: (worldW + PAN_MARGIN_X * 2) * zoom,
    h: (worldH + PAN_MARGIN_Y * 2) * zoom,
  };
}

export function clampZoom(nextZoom) {
  const n = Number(nextZoom);
  if (!Number.isFinite(n)) return 1;
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(n.toFixed(2))));
}

export function clampFitZoom(nextZoom) {
  const n = Number(nextZoom);
  if (!Number.isFinite(n)) return 1;
  return Math.max(FIT_MIN_ZOOM, Math.min(FIT_MAX_ZOOM, Number(n.toFixed(2))));
}

export function viewCenterWorld(scrollLeft, scrollTop, stageW, stageH, zoom) {
  const z = zoom || 1;
  return {
    x: (scrollLeft + stageW / 2) / z - PAN_MARGIN_X,
    y: (scrollTop + stageH / 2) / z - PAN_MARGIN_Y,
  };
}

/** 0 while the view center is inside the cards or within SHIFT_START of them. 1 once it is SHIFT_FULL past the cluster. */
export function fieldShift(center, bounds) {
  if (!center || !bounds) return 0;
  const { x: cx, y: cy } = center;
  const { minX, minY, maxX, maxY } = bounds;
  if (![cx, cy, minX, minY, maxX, maxY].every(Number.isFinite)) return 0;
  const dx = cx < minX ? minX - cx : cx > maxX ? cx - maxX : 0;
  const dy = cy < minY ? minY - cy : cy > maxY ? cy - maxY : 0;
  const dist = Math.hypot(dx, dy);
  if (dist <= SHIFT_START) return 0;
  if (dist >= SHIFT_FULL) return 1;
  return (dist - SHIFT_START) / (SHIFT_FULL - SHIFT_START);
}

export function cardBounds(threads, cardW, cardH) {
  if (!threads?.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const t of threads) {
    const x = Number(t.x) || 0;
    const y = Number(t.y) || 0;
    const size = cardSizeOf(t);
    const w = size.w || cardW;
    const h = size.h || cardH;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + w);
    maxY = Math.max(maxY, y + h);
  }
  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX, maxY };
}
