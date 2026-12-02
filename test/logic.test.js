import test from 'node:test';
import assert from 'node:assert/strict';
import { beamHits, createBeam, updateBeam, angleDifference } from '../game/src/beam.js';
import { LAMP, DANGER_Y } from '../game/src/config.js';
import { seededRandom } from '../game/src/random.js';
import { createScore, scoreBurst, tickChain, tideBonus } from '../game/src/scoring.js';
import { buildTideScript, tideRoster } from '../game/src/tides.js';
import { buyUpgrade, upgradeCost } from '../game/src/upgrades.js';
import { createWisp, moveWisp, splitMotes, KINDS } from '../game/src/wisps.js';
import { createBoss, damageBoss, updateBoss } from '../game/src/bosses.js';
import { createShore, snuffLantern } from '../game/src/shore.js';

test('seeded random streams repeat and diverge by seed', () => {
  const first = seededRandom(91), again = seededRandom(91), other = seededRandom(92);
  assert.deepEqual(Array.from({ length: 8 }, first), Array.from({ length: 8 }, again));
  assert.notDeepEqual(Array.from({ length: 5 }, seededRandom(2)), Array.from({ length: 5 }, other));
});

test('tide scripts are deterministic, ordered and introduce the eight kinds gradually', () => {
  const a = buildTideScript(5, 42), b = buildTideScript(5, 42);
  assert.deepEqual(a, b);
  assert.ok(a.length > 25);
  assert.ok(a.every((event, index) => index === 0 || event.time >= a[index - 1].time));
  assert.ok(!tideRoster(1).includes('gloom'));
  assert.ok(!tideRoster(5).includes('ember'));
  assert.ok(tideRoster(6).includes('ember'));
});

test('wisp movement follows a repeatable wobble and splitters create two motes', () => {
  const left = createWisp('wraith', 420, 220, 1.4, 3);
  const right = createWisp('wraith', 420, 220, 1.4, 3);
  moveWisp(left, 0.3); moveWisp(right, 0.3);
  assert.equal(left.x, right.x);
  assert.equal(left.y, right.y);
  assert.notEqual(left.x, 420);
  const split = splitMotes(createWisp('splitter', 700, 400), 2);
  assert.equal(split.length, 2);
  assert.ok(split.every(mote => mote.kind === 'mote' && mote.radius === KINDS.mote.radius));
});

test('beam geometry hits a point on its ray and rejects a point behind the lamp', () => {
  const beam = createBeam();
  beam.angle = 0;
  assert.ok(beamHits(beam, { x: LAMP.x + 300, y: LAMP.y, radius: 10 }));
  assert.ok(!beamHits(beam, { x: LAMP.x - 100, y: LAMP.y, radius: 8 }));
  assert.ok(!beamHits(beam, { x: LAMP.x + 600, y: LAMP.y, radius: 8 }));
});

test('chain grows inside its window, resets after the window, and rewards danger risk', () => {
  const score = createScore();
  const ranks = [0, 0, 0, 0, 0, 0];
  const first = scoreBurst(score, KINDS.mote, DANGER_Y + 1, false, ranks);
  const second = scoreBurst(score, KINDS.dart, 300, true, ranks);
  assert.equal(first.points, 40);
  assert.equal(first.risk, true);
  assert.equal(second.points, 160);
  assert.equal(score.chain, 2);
  tickChain(score, 3);
  assert.equal(score.chain, 0);
  assert.equal(score.score, 200);
});

test('shop upgrades debit Glimmer and add a real extra shore lantern', () => {
  const game = { mode: 'shop', score: { glimmer: 1000 }, ranks: [0, 0, 0, 0, 0, 0], shore: { lanterns: 3, maxLanterns: 3 }, beam: { capacity: 100, oil: 40 } };
  assert.equal(buyUpgrade(game, 5), true);
  assert.equal(game.shore.maxLanterns, 4);
  assert.equal(game.shore.lanterns, 4);
  assert.equal(game.score.glimmer, 1000 - upgradeCost(5, [0, 0, 0, 0, 0, 0]));
  assert.equal(buyUpgrade(game, 3), true);
  assert.equal(game.beam.capacity, 140);
  assert.equal(game.beam.oil, 80);
});

test('all seven scripts escalate in count and contain exactly one rare Ember in late tides', () => {
  let prior = 0;
  for (let tide = 1; tide <= 7; tide++) {
    const script = buildTideScript(tide, 7);
    assert.ok(script.length > prior); prior = script.length;
    assert.equal(script.filter(event => event.kind === 'ember').length, tide >= 6 ? 1 : 0);
    assert.ok(script.every(event => event.x >= 240 && event.x <= 1040));
    assert.ok(script.every(event => tideRoster(tide).includes(event.kind)));
    assert.deepEqual(script, buildTideScript(tide, 7));
    assert.notDeepEqual(script, buildTideScript(tide, 8));
  }
});

test('beam geometry wraps at pi, includes sprite edges, and overburn doubles angular coverage', () => {
  assert.ok(Math.abs(angleDifference(Math.PI - 0.01, -Math.PI + 0.01)) < 0.03);
  const beam = createBeam(); beam.angle = 0;
  const target = { x: LAMP.x + 300, y: LAMP.y + 49, radius: 1 };
  assert.equal(beamHits(beam, target), false);
  const input = { held: new Set(['Space']), down: false, mouseMoved: false };
  updateBeam(beam, input, [0, 0, 0, 0, 0, 0], 0.1);
  assert.equal(beamHits(beam, target), true);
  assert.equal(beam.overburn, true);
  assert.ok(beam.oil < 100);
  beam.oil = 0;
  updateBeam(beam, input, [0, 0, 0, 0, 0, 0], 0.1);
  assert.equal(beam.overburn, false);
  input.held.clear();
  updateBeam(beam, input, [0, 0, 0, 0, 1, 0], 1);
  assert.ok(beam.oil > 10);
});

test('shore loss resets chain and reports the exact responsible kind', () => {
  const shore = createShore(), score = createScore(); score.chain = 7; score.chainLeft = 2;
  snuffLantern(shore, createWisp('dart', 800, 625), score, null, 0);
  assert.equal(shore.lanterns, 2);
  assert.equal(score.chain, 0);
  assert.match(shore.message, /A Dart reached the shore/);
  assert.ok(shore.shake > 0);
});

test('risk and overburn multiply together; perfect tide grants the documented bonus', () => {
  const score = createScore(), ranks = [0, 0, 0, 0, 0, 0];
  assert.equal(scoreBurst(score, KINDS.dart, DANGER_Y, true, ranks).points, 160);
  assert.equal(tideBonus(score, 3, true), 3750);
  assert.equal(score.score, 3910);
  assert.equal(score.best, 3910);
});

test('all boss abilities operate and HP never becomes negative', () => {
  const undertow = createBoss(3), wisps = [];
  updateBoss(undertow, 3, wisps, 3);
  assert.equal(wisps.length, 1);
  assert.equal(wisps[0].kind, 'mote');
  const bell = createBoss(5); bell.ringClock = 0.01;
  updateBoss(bell, 0.02, wisps, 5);
  assert.ok(wisps[0].boost > 0);
  const moon = createBoss(7); moon.age = 8;
  updateBoss(moon, 0.01, [], 7);
  assert.equal(moon.eclipse, 1);
  assert.equal(damageBoss(moon, 200), true);
  assert.equal(moon.hp, 0);
});

test('every kind advances toward shore, and extra lantern purchases respect maximum five', () => {
  for (const kind of Object.keys(KINDS)) {
    const wisp = createWisp(kind, 640, 200, 0.5, 1);
    moveWisp(wisp, 1); assert.ok(wisp.y > 200);
    wisp.y = 621; assert.equal(moveWisp(wisp, 1), true);
  }
  const state = { mode: 'shop', score: { glimmer: 10000 }, ranks: [0, 0, 0, 0, 0, 0], shore: { maxLanterns: 3, lanterns: 3 }, beam: createBeam() };
  assert.equal(buyUpgrade(state, 5), true);
  assert.equal(buyUpgrade(state, 5), true);
  assert.equal(buyUpgrade(state, 5), false);
  assert.equal(state.shore.maxLanterns, 5);
  state.mode = 'playing'; assert.equal(buyUpgrade(state, 0), false);
});
