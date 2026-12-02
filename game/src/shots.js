import { createBoss } from './bosses.js';
import { createWisp } from './wisps.js';
import { buildTideScript, incomingCounts, tideRoster } from './tides.js';
import { BASE_WIDTH } from './config.js';

export function stageShot(name, state, seed) {
  state.mode = 'playing';
  state.time = 42;
  state.seaPhase = 1.15;
  state.seed = seed;
  state.shotName = name;
  state.roster = ['mote', 'dart', 'shroud', 'splitter', 'wraith', 'lure', 'gloom', 'ember'];
  state.ranks = [0, 0, 0, 0, 0, 0];
  state.score.score = 32740;
  state.score.best = 84200;
  state.score.glimmer = 360;
  state.score.chain = 4;
  state.score.chainLeft = 2;
  state.shore.lanterns = 3;
  state.shore.maxLanterns = 3;
  state.beam.oil = 76;
  state.beam.angle = -0.62;
  state.beam.overburn = false;
  state.wisps = [];
  state.popup = null;
  state.extraPopups = [];
  state.boss = null;
  state.banner = null;
  state.chainFlash = 0;
  state.riskFlash = 0;
  state.incoming = { mote: 3, dart: 2, shroud: 1, splitter: 1, wraith: 2, lure: 1, gloom: 1, ember: 1 };

  if (name === 'cover') {
    state.tide = 5;
    state.score.score = 61400;
    state.score.best = 68240;
    state.score.glimmer = 920;
    state.score.chain = 12;
    state.boss = createBoss(5);
    state.boss.hp = 24;
    state.boss.x = 715; state.boss.y = 215;
    state.boss.ringFlash = 0.65;
    state.beam.angle = -1.2;
    state.beam.overburn = true;
    state.beam.oil = 61;
    state.beam.width = BASE_WIDTH * 2;
    state.ranks = [0, 1, 1, 0, 1, 0];
    state.chainFlash = 1.1;
    state.wisps = [
      ['gloom', 395, 308], ['wraith', 452, 246], ['dart', 513, 354], ['mote', 555, 196],
      ['splitter', 694, 278], ['lure', 807, 260], ['lure', 868, 390], ['shroud', 927, 222],
      ['dart', 334, 426], ['mote', 1031, 299], ['wraith', 475, 472], ['gloom', 876, 482],
      ['mote', 350, 282], ['dart', 987, 397], ['splitter', 583, 251], ['mote', 734, 436],
      ['mote', 944, 335], ['lure', 405, 374], ['shroud', 1008, 472], ['dart', 538, 426],
      ['ember', 289, 492], ['mote', 372, 555], ['dart', 483, 578], ['wraith', 568, 489],
      ['splitter', 719, 574], ['lure', 821, 548], ['mote', 942, 585], ['ember', 1030, 548],
      ['mote', 621, 397], ['dart', 684, 467], ['gloom', 757, 516],
    ].map(([kind, x, y], index) => createWisp(kind, x, y, index * 0.71, 5));
    state.popups = [
      { text: '+320', x: 701, y: 305, life: 0.8, risk: false },
      { text: '+320', x: 773, y: 237, life: 0.6, risk: false },
      { text: 'SHORE RISK x2!', x: 836, y: 602, life: 0.8, risk: true },
      { text: '+3,200', x: 644, y: 376, life: 0.85, risk: false, large: true },
    ];
    state.bursts = [
      { x: 701, y: 321, radius: 12, color: '#93f7df', life: 0.2 },
      { x: 773, y: 253, radius: 12, color: '#ff8baf', life: 0.3 },
      { x: 836, y: 575, radius: 14, color: '#ffe49a', life: 0.24 },
      { x: 644, y: 392, radius: 16, color: '#ffe49a', life: 0.28 },
    ];
    state.banner = null;
  } else if (name === 'play') {
    state.tide = 2;
    state.score.score = 14320;
    state.score.glimmer = 415;
    state.score.chain = 8;
    state.shore.lanterns = 3;
    state.beam.oil = 50;
    state.beam.angle = Math.atan2(552 - 380, 765 - 640);
    state.chainFlash = 0.52;
    state.riskFlash = 1;
    state.popups = [{ text: '+400', x: 784, y: 521, risk: true, life: 0.8, large: true }];
    state.wisps = [
      createWisp('splitter', 819, 427, 1.3, 2),
      createWisp('dart', 765, 552, 2.1, 2),
      createWisp('mote', 418, 310, 0.4, 2),
      createWisp('shroud', 927, 348, 2.8, 2),
      createWisp('dart', 543, 241, 1.6, 2),
    ];
    state.wisps[1].dead = true;
    state.wisps[0].hp = 0.5;
    state.wisps[0].hit = 0.08;
    state.bursts = [{ x: 765, y: 552, radius: 14, color: '#ff8baf', life: 0.38 }];
    state.banner = null;
  } else if (name === 'shop') {
    state.tide = 3;
    state.mode = 'shop';
    state.score.score = 39000;
    state.score.glimmer = 1240;
    state.score.chain = 0;
    state.shopSelection = 0;
    state.tidesHeld = 3;
    state.ranks = [2, 1, 2, 1, 1, 0];
    state.shore.lanterns = 3;
    state.banner = { title: 'TIDE 3 CLEARED  ·  +3,750 PERFECT TIDE', text: 'The water settles. Tune your light before Tide 4.' };
    state.wisps = [];
  } else if (name === 'end') {
    state.tide = 6;
    state.tidesHeld = 6;
    state.mode = 'gameover';
    state.score.score = 126800;
    state.score.best = 126800;
    state.score.glimmer = 280;
    state.score.chain = 0;
    state.shore.lanterns = 0;
    state.wisps = [];
    state.boss = null;
  }
  state.roster = tideRoster(state.tide);
  state.script = buildTideScript(state.tide, seed);
  state.cursor = name === 'play' ? 12 : state.script.length;
  state.tideClock = name === 'play' ? 10 : state.script.at(-1).time + 3;
  state.incoming = incomingCounts(state.script, state.cursor, state.wisps);
}
