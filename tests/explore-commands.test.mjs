import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runExploreCommand, SCROLL_TARGETS } from '../src/lib/explore-commands.js';

test('measure runs box math in cm and accepts room/box aliases', () => {
  for (const verb of ['measure', 'room', 'box']) {
    const r = runExploreCommand(`${verb} 400 300 40`);
    assert.equal(r.ok, true);
    assert.equal(r.kind, 'measure');
    assert.equal(r.data.areaM2Rounded, 12);
    assert.equal(r.data.perimeterCmRounded, 1400);
    assert.equal(r.data.volumeM3Rounded, 4.8);
    assert.deepEqual(r.params, { lengthCm: 400, widthCm: 300, depthCm: 40 });
  }
});

test('measure rejects missing or non-positive numbers with a plain hint', () => {
  const r = runExploreCommand('measure 400 300');
  assert.equal(r.ok, false);
  assert.match(r.error, /three numbers/i);
  assert.ok(r.hint);
  assert.equal(runExploreCommand('measure 400 0 40').ok, false);
});

test('fit runs clearance check, optional margin, keeps source numbers', () => {
  const r = runExploreCommand('fit 120 60 45 in 200 100 80 200');
  assert.equal(r.ok, true);
  assert.equal(r.kind, 'fit');
  assert.equal(r.data.fits, true);
  assert.equal(r.params.marginCm, 0);

  const withMargin = runExploreCommand('fit 195 60 45 in 200 100 80 200 margin 10');
  assert.equal(withMargin.data.fits, false);
  assert.equal(withMargin.params.marginCm, 10);

  assert.equal(runExploreCommand('fit 120 60 45').ok, false);
  assert.equal(runExploreCommand('fit 120 60 45 in 200 100 80 200 margin').ok, false);
});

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
  assert.ok(help.data.commands.some((c) => c.form.startsWith('measure')));
  assert.ok(help.data.commands.some((c) => c.form.startsWith('fit')));

  assert.equal(runExploreCommand('clear').kind, 'clear');
  assert.equal(runExploreCommand('back').kind, 'close');
  assert.equal(runExploreCommand('quit').kind, 'close');

  const scroll = runExploreCommand('scroll measure');
  assert.equal(scroll.ok, true);
  assert.equal(scroll.kind, 'scroll');
  assert.equal(scroll.data.elementId, SCROLL_TARGETS.measure);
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
