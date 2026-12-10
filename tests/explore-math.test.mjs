import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bmrTdee } from '../src/lib/explore-math.js';

test('bmrTdee runs the published Mifflin-St Jeor equation', () => {
  // 70 kg, 175 cm, 30, male, moderate (MET 1.55) — real arithmetic.
  const r = bmrTdee({ weightKg: 70, heightCm: 175, age: 30, sex: 'male', activity: 'moderate' });
  assert.equal(r.valid, true);
  assert.equal(r.bmrKcal, 1649);
  assert.equal(r.tdeeKcal, 2556);
  assert.equal(r.met, 1.55);
});
