/**
 * Which pad cards should mount a live player.
 * Pinned cards win, then the ones closest to the middle of the screen, never more than `limit`.
 */
export function pickLiveEmbeds({
  threads,
  pinnedIds = [],
  pan = { x: 0, y: 0 },
  zoom = 1,
  stageW = 0,
  stageH = 0,
  cardW = 318,
  cardH = 266,
  limit = 6,
} = {}) {
  const youtube = (threads || []).filter((t) => t && t.isYoutube && !t.isStrangerCard);
  const allowed = new Set(youtube.map((t) => t.id));
  const chosen = [];
  for (const id of pinnedIds) {
    if (chosen.length >= limit) break;
    if (allowed.has(id) && !chosen.includes(id)) chosen.push(id);
  }
  const visible = [];
  for (const t of youtube) {
    const left = t.x * zoom + pan.x;
    const top = t.y * zoom + pan.y;
    const right = left + cardW * zoom;
    const bottom = top + cardH * zoom;
    const onScreen = stageW > 0 && right > 0 && bottom > 0 && left < stageW && top < stageH;
    if (!onScreen) continue;
    const cx = (left + right) / 2 - stageW / 2;
    const cy = (top + bottom) / 2 - stageH / 2;
    visible.push({ id: t.id, dist: cx * cx + cy * cy });
  }
  visible.sort((a, b) => a.dist - b.dist);
  for (const row of visible) {
    if (chosen.length >= limit) break;
    if (!chosen.includes(row.id)) chosen.push(row.id);
  }
  return chosen;
}
