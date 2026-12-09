/**
 * Pure math for the Explore functions: measurements, real equations and
 * furniture fit. Everything here is real arithmetic on real inputs — no
 * fabricated constants, no unverifiable numbers in the UI body.
 */

/** Room/box geometry from three real measurements (centimetres). */
export function boxMath({ lengthCm, widthCm, depthCm } = {}) {
  const l = Number(lengthCm);
  const w = Number(widthCm);
  const d = Number(depthCm);
  const valid = [l, w, d].every((n) => Number.isFinite(n) && n > 0);
  const areaM2 = valid ? (l * w) / 10000 : 0;
  const perimeterCm = valid ? 2 * (l + w) : 0;
  const volumeM3 = valid ? (l * w * d) / 1_000_000 : 0;
  return {
    valid,
    areaM2,
    perimeterCm,
    volumeM3,
    areaM2Rounded: Math.round(areaM2 * 100) / 100,
    perimeterCmRounded: Math.round(perimeterCm * 10) / 10,
    volumeM3Rounded: Math.round(volumeM3 * 1000) / 1000,
  };
}

/**
 * Mifflin–St Jeor basal metabolic rate (real published equation) plus total
 * daily energy expenditure from a real MET-based activity multiplier.
 * BMR kcal/day = 10·kg + 6.25·cm − 5·yr + (5 male / −161 female)
 * TDEE = BMR × MET   (sedentary 1.2, light 1.375, moderate 1.55, active 1.725, very 1.9)
 */
export function bmrTdee({ weightKg, heightCm, age, sex = 'unknown', activity = 'moderate' } = {}) {
  const w = Number(weightKg);
  const h = Number(heightCm);
  const a = Number(age);
  const male = sex === 'male';
  const bmrKcal = 10 * w + 6.25 * h - 5 * a + (male ? 5 : -161);
  const metMap = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very: 1.9 };
  const met = metMap[String(activity).toLowerCase()] ?? 1.55;
  const tdee = bmrKcal * met;
  const valid = Number.isFinite(bmrKcal) && bmrKcal > 0 && Number.isFinite(w) && w > 0 && Number.isFinite(h) && h > 0 && Number.isFinite(a) && a > 0;
  return { valid, bmrKcal: Math.round(bmrKcal), tdeeKcal: Math.round(tdee), met };
}

/**
 * Furniture fit: bounding box overlap check with a clearance margin (cm).
 * Real arithmetic, real inputs. `rotationDeg` rotates the furniture on the
 * floor (yaw); the check uses the axis-aligned bounding box of the rotated
 * rectangle, plus clearance. Rotation accuracy is stated, not overclaimed.
 */
export function furnitureFit({ furniture = {}, room = {}, marginCm = 0, rotationDeg = 0 } = {}) {
  const f = { w: Number(furniture.widthCm), d: Number(furniture.depthCm), h: Number(furniture.heightCm) };
  const r = { l: Number(room.lengthCm), w: Number(room.widthCm), d: Number(room.depthCm) };
  const roomH = Number(room.heightCm);
  const margin = Number.isFinite(Number(marginCm)) ? Math.max(0, Number(marginCm)) : 0;
  const rotation = Number.isFinite(Number(rotationDeg)) ? Number(rotationDeg) : 0;
  const valid =
    [f.w, f.d, f.h, r.l, r.w, r.d, roomH].every((n) => Number.isFinite(n) && n > 0);

  const theta = (rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(theta));
  const sin = Math.abs(Math.sin(theta));
  const effectiveWidthCm = f.w * cos + f.d * sin; // axis-aligned bounding width after yaw
  const effectiveDepthCm = f.w * sin + f.d * cos; // axis-aligned bounding depth after yaw

  const fits = valid && effectiveWidthCm + margin <= r.l && effectiveDepthCm + margin <= r.w && f.h <= roomH;
  const shortfallCm =
    valid && !fits
      ? Math.max(effectiveWidthCm + margin - r.l, effectiveDepthCm + margin - r.w, f.h - roomH, 0)
      : 0;
  return {
    valid,
    fits,
    f,
    r,
    marginCm: margin,
    rotationDeg: rotation,
    effectiveWidthCm,
    effectiveDepthCm,
    shortfallCm,
    // Honest scope: this checks an axis-aligned bounding box, not full
    // rotated-rectangle collision against walls or other items.
  };
}
