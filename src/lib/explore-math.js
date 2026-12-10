/**
 * Pure math for the Explore functions: real published equations on real
 * inputs. Everything here is real arithmetic — no fabricated constants, no
 * unverifiable numbers in the UI body.
 */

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
