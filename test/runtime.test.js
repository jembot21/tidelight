import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, frames, press, release } from './runtime-environment.js';
import { beginTide, createGame, getGameState, handleFrameInput, restart, updatePlaying } from '../game/src/main.js';
import { createWisp } from '../game/src/wisps.js';
import { renderFrame } from '../game/src/render.js';
import { stageShot } from '../game/src/shots.js';

test('boot renders a title and input begins, pauses, resumes and restarts in one frame', () => {
  assert.equal(getGameState().mode, 'title');
  frames.shift()(0);
  assert.ok(fixture.ctx.texts.some(item => item.text === 'TIDELIGHT'));
  press('Enter'); frames.shift()(16); release('Enter');
  assert.equal(getGameState().mode, 'playing');
  press('KeyP'); frames.shift()(32); release('KeyP');
  assert.equal(getGameState().mode, 'paused');
  press('KeyP'); frames.shift()(48); release('KeyP');
  assert.equal(getGameState().mode, 'playing');
  getGameState().score.score = 1234;
  getGameState().score.best = 1234;
  press('KeyR'); frames.shift()(64); release('KeyR');
  assert.equal(getGameState().score.score, 0);
  assert.equal(getGameState().score.best, 1234);
  assert.equal(getGameState().tide, 1);
});

test('an unattended run loses real lanterns with a cause, then R restarts from game over', () => {
  restart();
  for (let i = 0; i < 7000 && getGameState().mode === 'playing'; i++) updatePlaying(1 / 60);
  assert.equal(getGameState().mode, 'gameover');
  assert.equal(getGameState().shore.lanterns, 0);
  assert.match(getGameState().shore.message, /reached the shore/);
  assert.equal(getGameState().tidesHeld, 0);
  press('KeyR'); handleFrameInput(); release('KeyR');
  assert.equal(getGameState().mode, 'playing');
  frames.shift()(80);
});

test('completion opens each shop, bosses arrive, and defeating the seventh wins', () => {
  restart();
  for (let tide = 1; tide <= 7; tide++) {
    beginTide(tide);
    const game = getGameState();
    game.cursor = game.script.length;
    game.wisps = [];
    updatePlaying(1 / 60);
    if ([3, 5, 7].includes(tide)) {
      assert.equal(game.boss.tide, tide);
      game.beam.angle = Math.atan2(game.boss.y - 380, game.boss.x - 640);
      game.boss.hp = 0.001;
      updatePlaying(1 / 60);
    }
    assert.equal(game.mode, tide === 7 ? 'victory' : 'shop');
    assert.equal(game.tidesHeld, tide);
    assert.ok(game.score.score > 0);
  }
});

test('beam bursts a real wisp and splitters add exactly two child lights', () => {
  restart();
  const game = getGameState();
  game.beam.angle = 0;
  game.wisps = [createWisp('splitter', 850, 380)];
  game.wisps[0].hp = 1;
  updatePlaying(0.001);
  assert.equal(game.score.bursts, 1);
  assert.equal(game.wisps.length, 2);
  assert.ok(game.wisps.every(wisp => wisp.kind === 'mote'));
});

test('every deterministic shot executes the actual renderer with its required HUD', () => {
  for (const shot of ['cover', 'play', 'shop', 'end']) {
    const state = createGame();
    stageShot(shot, state, 1);
    const copy = createGame(); stageShot(shot, copy, 1);
    assert.deepEqual(state, copy);
    const start = fixture.ctx.texts.length;
    renderFrame(fixture.ctx, state);
    const text = fixture.ctx.texts.slice(start).map(item => item.text).join('\n');
    assert.match(text, /SHORE LANTERNS/);
    assert.match(text, /TIDE/);
    assert.match(text, /UPGRADES/);
    if (shot === 'cover') { assert.match(text, /THE DROWNED BELL/); assert.match(text, /CHAIN x12!/); assert.equal(state.boss.hp / state.boss.maxHp, 0.4); }
    if (shot === 'play') { assert.match(text, /SHORE RISK x2!/); assert.equal(state.beam.oil, 50); }
    if (shot === 'shop') { assert.match(text, /1,240 GLIMMER/); assert.match(text, /Extra Lantern/); }
    if (shot === 'end') { assert.match(text, /84,200/); assert.match(text, /TIDES HELD  6 \/ 7/); }
  }
});
