import test from 'node:test';
import assert from 'node:assert/strict';
import { sharesWord } from '../server/web-search.mjs';

test('off-topic Wikipedia titles are dropped, matching ones kept', () => {
  assert.equal(sharesWord('Recumbent bicycle', 'best beginner dirt bike under 3000'), false);
  assert.equal(sharesWord('Dirt bike', 'best beginner dirt bike under 3000'), true);
  assert.equal(sharesWord('Bikes of the 1970s', 'dirt bike'), true);
  assert.equal(sharesWord('Love', 'love'), true);
  assert.equal(sharesWord('Anything', 'the best'), true); // nothing to compare against: keep
  // Store and book results must match half the search's real words.
  assert.equal(sharesWord('Flow Yoga for Beginners', 'best beginner dirt bike under 3000 price', 0.5), false);
  assert.equal(sharesWord('Beginner Dirt Bike Guide', 'best beginner dirt bike under 3000 price', 0.5), true);
});
