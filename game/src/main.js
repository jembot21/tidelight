import { WIDTH, HEIGHT, LAMP } from './config.js';
import { createAudio } from './audio.js';
import { createBeam, beamHits, updateBeam } from './beam.js';
import { createInput, endInputFrame } from './input.js';
import { renderFrame } from './render.js';
import { createScore, scoreBurst, tickChain, tideBonus } from './scoring.js';
import { createShore, snuffLantern, updateShore } from './shore.js';
import { buildTideScript, incomingCounts, tideRoster } from './tides.js';
import { buyUpgrade } from './upgrades.js';
import { createWisp, KINDS, moveWisp, splitMotes } from './wisps.js';
import { createBoss, damageBoss, updateBoss } from './bosses.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d', { alpha: false });
const input = createInput(canvas);
const audio = createAudio();
const query = new URLSearchParams(location.search);
const shotName = query.get('shot');
const seed = Number(query.get('seed') || 1) >>> 0;

function readBest() {
  try { return Number(localStorage.getItem('tidelight-best') || 0); } catch { return 0; }
}

export function createGame() {
  const score = createScore();
  score.best = readBest();
  return {
    mode: 'title', seed, time: 0, tide: 1, tideClock: 0, script: [], cursor: 0,
    roster: tideRoster(1), incoming: {}, wisps: [], bursts: [], popups: [], extraPopups: [],
    score, beam: createBeam(), shore: createShore(), ranks: [0, 0, 0, 0, 0, 0],
    boss: null, bossPending: null, bossAnnounced: false, tideStartLanterns: 3, tidesHeld: 0, muted: false,
    shopSelection: 0, banner: null, bannerTime: 0, popup: null, chainFlash: 0, riskFlash: 0,
  };
}

let game = createGame();

export function beginTide(tide) {
  game.tide = tide;
  game.mode = 'playing';
  game.tideClock = 0;
  game.script = buildTideScript(tide, seed);
  game.cursor = 0;
  game.roster = tideRoster(tide);
  game.incoming = {};
  game.wisps = [];
  game.boss = null;
  game.bossPending = createBoss(tide);
  game.bossAnnounced = false;
  game.tideStartLanterns = game.shore.lanterns;
  game.banner = null;
  game.bannerTime = 0;
  game.score.chain = 0;
  game.score.chainLeft = 0;
  game.beam.oil = Math.min(game.beam.capacity, game.beam.oil + 38);
}

export function restart() {
  const best = game.score.best, muted = game.muted;
  game = createGame();
  game.score.best = Math.max(best, game.score.best);
  game.muted = muted;
  input.down = false;
  beginTide(1);
}

function persistBest() {
  try { localStorage.setItem('tidelight-best', String(game.score.best)); } catch { /* Storage may be disabled. */ }
}

function spawn(event) {
  game.wisps.push(createWisp(event.kind, event.x, event.y, event.phase, game.tide));
}

function burstWisp(wisp, dt) {
  const kind = KINDS[wisp.kind];
  wisp.dead = true;
  game.bursts.push({ x: wisp.x, y: wisp.y, radius: wisp.radius, color: kind.color, life: 0.42 });
  const result = scoreBurst(game.score, kind, wisp.y, game.beam.overburn, game.ranks);
  const popup = { text: `+${result.points}${result.risk ? ' · RISK x2' : ''}`, x: wisp.x, y: wisp.y - 12, risk: result.risk, life: 0.94 };
  game.popups.push(popup);
  if (game.popups.length > 8) game.popups.shift();
  if (result.risk) game.riskFlash = 1.15;
  if (result.milestone) game.chainFlash = 1.3;
  audio.burst(game.score.chain);
  if (game.score.best === game.score.score) persistBest();
  if (wisp.kind === 'splitter') game.wisps.push(...splitMotes(wisp, game.tide));
}

function clearTide() {
  if (game.mode !== 'playing') return;
  const perfect = game.shore.lanterns === game.tideStartLanterns;
  const bonus = tideBonus(game.score, game.tide, perfect);
  game.tidesHeld = game.tide;
  game.banner = { title: `TIDE ${game.tide} CLEARED  ·  +${bonus.toLocaleString('en-US')}`, text: perfect ? 'PERFECT TIDE · Every lantern still burns.' : 'The shore is battered, but the last lights endure.' };
  game.bannerTime = 99;
  audio.fanfare();
  persistBest();
  if (game.tide === 7) {
    game.mode = 'victory';
    persistBest();
  } else {
    game.mode = 'shop';
    game.shopSelection = 0;
  }
}

export function updatePlaying(dt) {
  game.tideClock += dt;
  updateBeam(game.beam, input, game.ranks, dt);
  updateShore(game.shore, dt);
  tickChain(game.score, dt);
  game.chainFlash = Math.max(0, game.chainFlash - dt);
  game.riskFlash = Math.max(0, game.riskFlash - dt);
  for (const popup of game.popups) { popup.life -= dt; popup.y -= 20 * dt; }
  game.popups = game.popups.filter(popup => popup.life > 0);
  for (const burst of game.bursts) burst.life -= dt;
  game.bursts = game.bursts.filter(burst => burst.life > 0);

  while (game.cursor < game.script.length && game.script[game.cursor].time <= game.tideClock) spawn(game.script[game.cursor++]);
  game.incoming = incomingCounts(game.script, game.cursor, game.wisps);
  let gloomNearby = false;
  // A split creates a new decision next frame instead of recursively bursting
  // its children in the parent's update pass.
  for (const wisp of game.wisps.slice()) {
    if (wisp.dead) continue;
    if (moveWisp(wisp, dt)) {
      wisp.dead = true;
      snuffLantern(game.shore, wisp, game.score, audio, game.time);
      if (game.shore.lanterns <= 0) { game.mode = 'gameover'; persistBest(); return; }
      continue;
    }
    if (wisp.kind === 'gloom' && Math.hypot(wisp.x - LAMP.x, wisp.y - LAMP.y) < 270) gloomNearby = true;
    if (beamHits(game.beam, wisp)) {
      wisp.exposure -= dt;
      if (wisp.exposure <= 0) {
        wisp.hp -= game.beam.overburn ? 1.65 : 1;
        wisp.exposure = game.beam.overburn ? 0.34 : 0.44;
        wisp.hit = 0.11;
        if (wisp.hp <= 0) burstWisp(wisp, dt);
      }
    } else wisp.exposure = 0;
  }
  game.beam.dim = gloomNearby ? 0.25 : Math.max(0, game.beam.dim - dt);
  game.wisps = game.wisps.filter(wisp => !wisp.dead);

  if (game.boss) {
    const priorRing = game.boss.ringClock;
    updateBoss(game.boss, dt, game.wisps, game.tide);
    if (game.tide === 5 && priorRing > 0 && game.boss.ringClock > priorRing) audio.bell();
    if (beamHits(game.beam, game.boss)) {
      const defeated = damageBoss(game.boss, dt * (game.beam.overburn ? 6 : 3));
      if (defeated) {
        const result = scoreBurst(game.score, { points: 160, glimmer: 60 }, game.boss.y, game.beam.overburn, game.ranks);
        game.popups.push({ text: `+${result.points}`, x: game.boss.x, y: game.boss.y, life: 1, risk: false });
        game.bursts.push({ x: game.boss.x, y: game.boss.y, radius: game.boss.radius, color: game.boss.color, life: 0.42 });
        game.boss = null;
        persistBest();
      }
    }
  }

  const clearOfWisps = game.cursor >= game.script.length && game.wisps.length === 0;
  if (game.cursor >= game.script.length && game.bossPending && !game.boss) {
    game.boss = game.bossPending;
    game.bossPending = null;
    game.bossAnnounced = true;
    game.banner = { title: game.boss.name, text: 'A great dark is rising. Keep sweeping.' };
    game.bannerTime = 3.1;
    audio.bell();
  }
  if (game.bannerTime > 0) { game.bannerTime -= dt; if (game.bannerTime <= 0) game.banner = null; }
  if (clearOfWisps && !game.bossPending && !game.boss) clearTide();
}

function selectUpgradeAt(x, y) {
  if (x < 296 || x > 965 || y < 328 || y > 559) return -1;
  const column = x >= 640 ? 1 : 0;
  const row = Math.floor((y - 328) / 77);
  return row >= 0 && row < 3 ? row * 2 + column : -1;
}

export function handleFrameInput() {
  if (input.pressed.has('KeyR')) { restart(); return; }
  if (input.pressed.has('KeyM')) game.muted = audio.toggle();
  if (game.mode === 'title') {
    if (input.pressed.has('Enter') || input.pressed.has('Space') || input.clicked) { audio.wake(); beginTide(1); }
  } else if (game.mode === 'paused') {
    if (input.pressed.has('KeyP') || input.pressed.has('Escape') || input.clicked) game.mode = 'playing';
  } else if (game.mode === 'shop') {
    for (let i = 0; i < 6; i++) if (input.pressed.has(`Digit${i + 1}`)) { game.shopSelection = i; buyUpgrade(game, i); }
    if (input.clicked) {
      const choice = selectUpgradeAt(input.x, input.y);
      if (choice >= 0) { game.shopSelection = choice; buyUpgrade(game, choice); }
    }
    if (input.pressed.has('Enter') || input.pressed.has('Space') || (input.clicked && input.y > 570)) {
      audio.wake(); beginTide(game.tide + 1);
    }
  } else if (game.mode === 'playing') {
    if (input.pressed.has('KeyP') || input.pressed.has('Escape')) game.mode = 'paused';
  } else if ((game.mode === 'gameover' || game.mode === 'victory') && (input.pressed.has('Enter') || input.pressed.has('Space'))) restart();
}

function frame(now) {
  const dt = Math.min(0.04, Math.max(0, (now - (frame.last || now)) / 1000));
  frame.last = now;
  game.time += dt;
  handleFrameInput();
  if (game.mode === 'playing') updatePlaying(dt);
  renderFrame(ctx, game);
  endInputFrame(input);
  requestAnimationFrame(frame);
}

export function getGameState() { return game; }

if (shotName && ['cover', 'play', 'shop', 'end'].includes(shotName)) {
  stageShot(shotName, game, seed);
  canvas.width = WIDTH; canvas.height = HEIGHT;
  renderFrame(ctx, game);
  window.__shotReady = true;
} else requestAnimationFrame(frame);
