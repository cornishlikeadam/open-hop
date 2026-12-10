import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runExploreCommand, SCROLL_TARGETS } from '../src/lib/explore-commands.js';

test('social runs the hangout capacity with defaults and accepts counts', () => {
  const r = runExploreCommand('social 2');
  assert.equal(r.ok, true);
  assert.equal(r.kind, 'social');
  assert.equal(r.data.sharedBoards, 6);
  assert.equal(r.data.totalBoxes, 12);
  assert.equal(r.data.connections, 1);

  const custom = runExploreCommand('social 3 2 4');
  assert.equal(custom.params.people, 3);
  assert.equal(custom.params.boardsEach, 2);
  assert.equal(custom.params.panesEach, 4);
  assert.equal(custom.data.sharedBoards, 6);
  assert.equal(custom.data.totalBoxes, 24);
  assert.equal(custom.data.connections, 3);

  for (const verb of ['hangout', 'share']) {
    assert.equal(runExploreCommand(`${verb} 2`).kind, 'social');
  }
});

test('social rejects a missing or non-positive people count', () => {
  assert.equal(runExploreCommand('social').ok, false);
  assert.equal(runExploreCommand('social 0').ok, false);
  assert.equal(runExploreCommand('social many').ok, false);
});

test('help lists commands; clear / back / scroll map to known effects', () => {
  const help = runExploreCommand('help');
  assert.equal(help.ok, true);
  assert.equal(help.kind, 'help');
  assert.ok(help.data.commands.some((c) => c.form.startsWith('social')));

  assert.equal(runExploreCommand('clear').kind, 'clear');
  assert.equal(runExploreCommand('back').kind, 'close');
  assert.equal(runExploreCommand('quit').kind, 'close');

  const scroll = runExploreCommand('scroll together');
  assert.equal(scroll.ok, true);
  assert.equal(scroll.kind, 'scroll');
  assert.equal(scroll.data.elementId, SCROLL_TARGETS.together);
  assert.equal(runExploreCommand('scroll rooms').data.elementId, SCROLL_TARGETS.rooms);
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
