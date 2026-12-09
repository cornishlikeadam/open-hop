import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxMath, bmrTdee, furnitureFit } from '../src/lib/explore-math.js';

test('boxMath computes area, perimeter and volume from real measurements', () => {
  const r = boxMath({ lengthCm: 400, widthCm: 300, depthCm: 40 });
  assert.equal(r.valid, true);
  assert.equal(r.areaM2Rounded, 12);
  assert.equal(r.perimeterCmRounded, 1400);
  assert.equal(r.volumeM3Rounded, 4.8);
});

test('boxMath rejects non-positive or missing measurements', () => {
  assert.equal(boxMath({ lengthCm: 0, widthCm: 300, depthCm: 40 }).valid, false);
  assert.equal(boxMath({}).valid, false);
});

test('bmrTdee runs the published Mifflin-St Jeor equation', () => {
  // 70 kg, 175 cm, 30, male, moderate (MET 1.55) — real arithmetic.
  const r = bmrTdee({ weightKg: 70, heightCm: 175, age: 30, sex: 'male', activity: 'moderate' });
  assert.equal(r.valid, true);
  assert.equal(r.bmrKcal, 1649);
  assert.equal(r.tdeeKcal, 2556);
  assert.equal(r.met, 1.55);
});

test('furnitureFit checks clearance math and reports shortfall honestly', () => {
  const fits = furnitureFit({ furniture: { widthCm: 120, depthCm: 60, heightCm: 45 }, room: { lengthCm: 200, widthCm: 100, depthCm: 80, heightCm: 200 }, marginCm: 10 });
  assert.equal(fits.fits, true);
  assert.equal(fits.valid, true);
  const noFit = furnitureFit({ furniture: { widthCm: 195, depthCm: 60, heightCm: 45 }, room: { lengthCm: 200, widthCm: 100, depthCm: 80, heightCm: 200 }, marginCm: 10 });
  assert.equal(noFit.fits, false);
  assert.ok(noFit.shortfallCm > 0);
});
