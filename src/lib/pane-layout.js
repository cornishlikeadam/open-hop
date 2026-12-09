/**
 * Where each pane sits in a split board.
 *
 * Front view: the focused pane is the big screen; the next panes curve around
 * it like a bank of monitors (5-6 on a small laptop, 7-8 on a wide one); the
 * rest sit on a dimmed shelf underneath ("underlays").
 * All view: every pane at a readable size on a curved wall.
 * Phone: the focused pane fills the top; the rest are a two-column deck below.
 *
 * Pure function so it can be tested and reused. Returns one box per pane:
 * { x, y, w, h, z, rotateY, opacity, tier } in pixels inside the stage.
 */
export const MAX_PANES = 15;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function frontCount(stageW) {
  if (stageW < 700) return 3;
  if (stageW < 1100) return 6;
  if (stageW < 1500) return 8;
  return 9;
}

export function layoutPanes(count, stageW, stageH, focusIndex = 0, mode = 'front') {
  const n = clamp(Math.floor(count) || 0, 0, MAX_PANES);
  if (!n || stageW <= 0 || stageH <= 0) return [];
  const focus = clamp(focusIndex, 0, n - 1);
  const gap = stageW < 700 ? 10 : 16;

  if (mode === 'all' || n === 1 || (n <= 3 && stageW >= 700)) return wallLayout(n, stageW, stageH, gap, focus, n === 1);
  if (stageW < 700) return phoneLayout(n, stageW, stageH, gap, focus);
  return arcLayout(n, stageW, stageH, gap, focus);
}

// Every pane the same size on a gently curved wall: the middle columns face you,
// the outer columns turn in, and each row bows down at the edges.
function wallLayout(n, W, H, gap, focus, single) {
  if (single) {
    return [{ x: gap, y: gap, w: W - gap * 2, h: H - gap * 2, z: 10, rotateY: 0, opacity: 1, tier: 'hero' }];
  }
  const aspect = 16 / 10;
  let best = null;
  for (let cols = 1; cols <= n; cols += 1) {
    const rows = Math.ceil(n / cols);
    const w = Math.min((W - gap * (cols + 1)) / cols, ((H - gap * (rows + 1)) / rows) * aspect);
    if (!best || w > best.w) best = { cols, rows, w };
  }
  const { cols, rows } = best;
  const w = best.w;
  const h = w / aspect;
  const totalW = cols * w + (cols - 1) * gap;
  const totalH = rows * h + (rows - 1) * gap;
  const x0 = (W - totalW) / 2;
  const y0 = (H - totalH) / 2;
  const mid = (cols - 1) / 2;
  return Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / cols);
    const inRow = Math.min(cols, n - r * cols);
    const rowShift = ((cols - inRow) * (w + gap)) / 2;
    const c = i % cols;
    const off = mid ? (c - mid) / Math.max(mid, 1) : 0;
    return {
      x: x0 + rowShift + c * (w + gap),
      y: y0 + r * (h + gap) + off * off * Math.min(18, gap * 1.2),
      w,
      h,
      z: i === focus ? 20 : 10 - Math.round(Math.abs(off) * 4),
      rotateY: -off * (cols > 2 ? 9 : 5),
      opacity: 1,
      tier: i === focus ? 'hero' : 'grid',
    };
  });
}

// Big screen in the middle, a curved bank of screens around it, a shelf below.
function arcLayout(n, W, H, gap, focus) {
  const front = Math.min(n, frontCount(W));
  const order = [focus, ...Array.from({ length: n }, (_, i) => i).filter((i) => i !== focus)];
  const sideCount = front - 1;
  const under = n - front;
  const shelfH = under ? clamp(H * 0.16, 64, 120) : 0;
  const areaH = H - shelfH - (under ? gap : 0);

  const heroW = sideCount ? W * (sideCount > 4 ? 0.5 : 0.56) : W - gap * 2;
  const heroH = Math.min(areaH - gap * 2, heroW / 1.6);
  const heroX = (W - heroW) / 2;
  const heroY = (areaH - heroH) / 2;
  const boxes = new Array(n);
  boxes[order[0]] = { x: heroX, y: heroY, w: heroW, h: heroH, z: 30, rotateY: 0, opacity: 1, tier: 'hero' };

  // Side screens alternate left and right, stacked in columns that bow outward.
  const left = [];
  const right = [];
  for (let k = 1; k < front; k += 1) (k % 2 ? left : right).push(order[k]);
  const sideW = Math.max(120, (W - heroW) / 2 - gap * 2);
  const place = (ids, side) => {
    if (!ids.length) return;
    const colsPer = ids.length > 3 ? 2 : 1;
    const perCol = Math.ceil(ids.length / colsPer);
    const w = (sideW - (colsPer - 1) * gap) / colsPer;
    const h = Math.min(w / 1.5, (areaH - gap * (perCol + 1)) / perCol);
    ids.forEach((id, j) => {
      const col = Math.floor(j / perCol);
      const row = j % perCol;
      const rowsHere = Math.min(perCol, ids.length - col * perCol);
      const colH = rowsHere * h + (rowsHere - 1) * gap;
      const y = (areaH - colH) / 2 + row * (h + gap);
      const t = rowsHere > 1 ? row / (rowsHere - 1) - 0.5 : 0; // -0.5..0.5 from top to bottom
      const bow = (0.25 - t * t) * gap * 3; // middle screens lean in toward the hero
      const outer = col === colsPer - 1 && colsPer > 1;
      const xIn = side < 0 ? heroX - gap - w - col * (w + gap) : heroX + heroW + gap + col * (w + gap);
      boxes[id] = {
        x: xIn + (side < 0 ? bow : -bow),
        y,
        w,
        h,
        z: 20 - col * 3 - Math.round(Math.abs(t) * 4),
        rotateY: side < 0 ? 14 + (outer ? 8 : 0) : -14 - (outer ? 8 : 0),
        opacity: 1,
        tier: 'front',
      };
    });
  };
  place(left, -1);
  place(right, 1);

  // Shelf of underlays: small screens on a shallow curve under the bank.
  if (under) {
    const ids = order.slice(front);
    const w = Math.min(shelfH * 1.6, (W - gap * (ids.length + 1)) / ids.length);
    const h = w / 1.6;
    const total = ids.length * w + (ids.length - 1) * gap;
    const x0 = (W - total) / 2;
    const mid = (ids.length - 1) / 2;
    ids.forEach((id, j) => {
      const off = mid ? (j - mid) / mid : 0;
      boxes[id] = {
        x: x0 + j * (w + gap),
        y: H - gap - h - (1 - off * off) * Math.min(10, gap),
        w,
        h,
        z: 5,
        rotateY: -off * 10,
        opacity: 0.82,
        tier: 'under',
      };
    });
  }
  return boxes;
}

function phoneLayout(n, W, H, gap, focus) {
  const order = [focus, ...Array.from({ length: n }, (_, i) => i).filter((i) => i !== focus)];
  // Width drives hero size; H is a cap when known (desktop split), ignored when missing.
  const maxHero = Number.isFinite(H) && H > 0 ? H * 0.62 : Infinity;
  const heroH = clamp(Math.min(maxHero, (W - gap * 2) * 1.05), 220, 420);
  const boxes = new Array(n);
  boxes[order[0]] = { x: gap, y: gap, w: W - gap * 2, h: heroH, z: 30, rotateY: 0, opacity: 1, tier: 'hero' };
  const cols = n > 2 ? 2 : 1;
  const w = cols === 2 ? (W - gap * 3) / 2 : W - gap * 2;
  const h = cols === 2 ? w / 1.25 : Math.min(w / 1.6, 180);
  order.slice(1).forEach((id, j) => {
    const r = Math.floor(j / cols);
    const c = j % cols;
    boxes[id] = {
      x: gap + c * (w + gap),
      y: gap * 2 + heroH + r * (h + gap),
      w,
      h,
      z: 10,
      rotateY: cols === 2 ? (c ? -6 : 6) : 0,
      opacity: r < 1 ? 1 : 0.9,
      tier: r < 1 ? 'front' : 'under',
    };
  });
  return boxes;
}

// Total height the phone deck needs (the stage scrolls past the screen).
// Pure math from count+width so it works even before a stage height is known.
export function phoneDeckHeight(n, W, _H) {
  const count = clamp(Math.floor(n) || 0, 0, MAX_PANES);
  if (count <= 0) return 0;
  const gap = W < 700 ? 10 : 16;
  const heroH = clamp((W - gap * 2) * 1.05, 220, 420);
  if (count === 1) return Math.ceil(heroH + gap * 2);
  const cols = count > 2 ? 2 : 1;
  const cardW = cols === 2 ? (W - gap * 3) / 2 : W - gap * 2;
  const cardH = cols === 2 ? cardW / 1.25 : Math.min(cardW / 1.6, 180);
  const rows = Math.ceil((count - 1) / cols);
  return Math.ceil(gap + heroH + gap + rows * cardH + Math.max(0, rows - 1) * gap + gap);
}
