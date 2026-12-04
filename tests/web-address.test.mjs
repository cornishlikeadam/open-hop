import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractYouTubeId, normalizeWebAddress } from '../src/lib/web-address.js';

test('the Pad opens normal addresses and leaves search terms as text', () => {
  assert.equal(normalizeWebAddress('  example.com/path?one=1#section  '), 'https://example.com/path?one=1#section');
  assert.equal(normalizeWebAddress('HTTPS://EXAMPLE.COM'), 'https://example.com/');
  assert.equal(normalizeWebAddress('example.com reviews'), '');
  assert.equal(normalizeWebAddress('javascript:alert(1)'), '');
  assert.equal(normalizeWebAddress('https://guest:password@example.com'), '');
});

test('a pasted YouTube clip can use the same player in either board view', () => {
  assert.equal(extractYouTubeId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://example.com/?v=dQw4w9WgXcQ'), null);
});
