import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runExploreCommand, SCROLL_TARGETS } from '../src/lib/explore-commands.js';

test('energy runs Mifflin-St Jeor, accepts sex + activity keywords, rejects unknown words', () => {
  const r = runExploreCommand('energy 70 175 30 male moderate');
  assert.equal(r.ok, true);
  assert.equal(r.kind, 'energy');
  assert.equal(r.data.bmrKcal, 1649);
  assert.equal(r.data.tdeeKcal, 2556);
  assert.equal(r.params.sex, 'male');
  assert.equal(r.params.activity, 'moderate');

  assert.equal(runExploreCommand('energy 70 175 30 female sedentary').params.activity, 'sedentary');
  const unknown = runExploreCommand('energy 70 175 30 wizard');
  assert.equal(unknown.ok, false);
  assert.match(unknown.error, /wizard/);
});

test('help lists commands; clear / back / scroll map to known effects', () => {
  const help = runExploreCommand('help');
  assert.equal(help.ok, true);
  assert.equal(help.kind, 'help');
  assert.ok(help.data.commands.some((c) => c.form.startsWith('energy')));

  assert.equal(runExploreCommand('clear').kind, 'clear');
  assert.equal(runExploreCommand('back').kind, 'close');
  assert.equal(runExploreCommand('quit').kind, 'close');

  const scroll = runExploreCommand('scroll compute');
  assert.equal(scroll.ok, true);
  assert.equal(scroll.kind, 'scroll');
  assert.equal(scroll.data.elementId, SCROLL_TARGETS.compute);
  assert.equal(runExploreCommand('scroll nowhere').ok, false);
});

test('unknown and empty commands fail plainly', () => {
  assert.equal(runExploreCommand('').ok, false);
  const unknown = runExploreCommand('fly to the moon');
  assert.equal(unknown.ok, false);
  assert.match(unknown.error, /fly/i);
});

test('rooms lists created rooms; release parses room + activity, keeps wording case', () => {
  assert.equal(runExploreCommand('rooms').kind, 'rooms');

  const release = runExploreCommand('release Cellular Energy to What is ATP?');
  assert.equal(release.ok, true);
  assert.equal(release.kind, 'release');
  assert.equal(release.params.roomQuery, 'Cellular Energy');
  assert.equal(release.params.activity, 'What is ATP?');

  assert.equal(runExploreCommand('release').ok, false);
  assert.equal(runExploreCommand('release cellular').ok, false);
  assert.equal(runExploreCommand('release cellular to').ok, false);
  assert.equal(runExploreCommand('release to What is ATP?').ok, false);
});
