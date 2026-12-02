import { BEAM_LENGTH, DANGER_Y, HEIGHT, LAMP, SHORE_Y, WIDTH } from './config.js';
import { drawHud, drawOverlay } from './hud.js';
import { seededRandom } from './random.js';
import { KINDS } from './wisps.js';

function pathPolygon(ctx, points) {
  ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
}

function drawSea(ctx, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, '#080e25'); gradient.addColorStop(0.55, '#102c43'); gradient.addColorStop(1, '#164754');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const random = seededRandom(state.seed || 1);
  for (let i = 0; i < 110; i++) {
    const x = random() * WIDTH, y = 122 + random() * 480;
    ctx.fillStyle = `rgba(124,177,188,${0.08 + random() * 0.17})`;
    ctx.fillRect(x, y, 1 + random() * 2, 1);
  }
  // Three bounded parallax layers; the staged clock fixes a mid-crest phase.
  const phase = state.seaPhase ?? state.time * 0.24;
  for (let band = 0; band < 3; band++) {
    const base = 333 + band * 119;
    const crest = x => base + Math.sin(x * (0.009 - band * 0.001) + phase * (1 + band * 0.3) + band * 1.8) * (15 + band * 5)
      + Math.sin(x * 0.023 - phase + band) * 4;
    ctx.beginPath(); ctx.moveTo(0, crest(0));
    for (let x = 16; x <= WIDTH; x += 16) ctx.lineTo(x, crest(x));
    ctx.lineTo(WIDTH, SHORE_Y); ctx.lineTo(0, SHORE_Y); ctx.closePath();
    const wash = ctx.createLinearGradient(0, base - 24, 0, SHORE_Y);
    wash.addColorStop(0, `rgba(72,173,177,${0.09 + band * 0.025})`);
    wash.addColorStop(1, 'rgba(15,54,67,0)'); ctx.fillStyle = wash; ctx.fill();
    ctx.strokeStyle = `rgba(157,232,220,${0.24 + band * 0.07})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, crest(0));
    for (let x = 16; x <= WIDTH; x += 16) ctx.lineTo(x, crest(x));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(172,235,222,0.18)'; ctx.lineWidth = 2;
    for (let x = 24; x < WIDTH; x += 113) {
      ctx.beginPath(); ctx.moveTo(x, crest(x) + 5); ctx.lineTo(x + 23, crest(x + 23) + 5); ctx.stroke();
    }
  }
  if (state.boss) {
    // Fixed count, no particle allocation; deterministic even on frozen shots.
    ctx.strokeStyle = 'rgba(168,207,224,0.18)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 64; i++) {
      const x = (i * 137 + state.time * 32) % (WIDTH + 40);
      const y = 150 + (i * 79 + state.time * 180) % 450;
      ctx.moveTo(x, y); ctx.lineTo(x - 9, Math.min(SHORE_Y, y + 22));
    }
    ctx.stroke();
  }
  if (state.boss?.eclipse) {
    ctx.fillStyle = 'rgba(1,3,13,0.54)'; ctx.fillRect(0, 110, WIDTH, 526);
  }
}

function drawBeam(ctx, state) {
  const { beam } = state;
  const endX = LAMP.x + Math.cos(beam.angle) * BEAM_LENGTH;
  const endY = LAMP.y + Math.sin(beam.angle) * BEAM_LENGTH;
  const spread = beam.width / 2;
  const dim = beam.dim > 0 ? 0.56 : 1;
  const color = beam.overburn ? `rgba(255,220,143,${0.29 * dim})` : `rgba(255,195,104,${0.20 * dim})`;
  ctx.save();
  // Halo stays outside the cone; none of these paths participate in beamHits.
  ctx.strokeStyle = `rgba(255,203,118,${0.12 * dim})`;
  ctx.lineWidth = 24; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(LAMP.x, LAMP.y); ctx.lineTo(endX, endY); ctx.stroke();
  pathPolygon(ctx, [
    [LAMP.x, LAMP.y],
    [LAMP.x + Math.cos(beam.angle - spread) * BEAM_LENGTH, LAMP.y + Math.sin(beam.angle - spread) * BEAM_LENGTH],
    [LAMP.x + Math.cos(beam.angle + spread) * BEAM_LENGTH, LAMP.y + Math.sin(beam.angle + spread) * BEAM_LENGTH],
  ]);
  const gradient = ctx.createRadialGradient(LAMP.x, LAMP.y, 12, endX, endY, 540);
  gradient.addColorStop(0, beam.overburn ? `rgba(255,221,142,${0.44 * dim})` : `rgba(255,196,107,${0.28 * dim})`);
  gradient.addColorStop(1, color);
  ctx.fillStyle = gradient; ctx.fill();
  ctx.strokeStyle = beam.overburn ? 'rgba(255,229,171,0.7)' : 'rgba(255,204,125,0.34)';
  ctx.lineWidth = beam.overburn ? 3 : 1; ctx.stroke();
  const core = ctx.createLinearGradient(LAMP.x, LAMP.y, endX, endY);
  core.addColorStop(0, `rgba(255,249,212,${0.9 * dim})`);
  core.addColorStop(1, `rgba(255,224,158,${0.3 * dim})`);
  ctx.strokeStyle = core; ctx.lineWidth = beam.overburn ? 5 : 3;
  ctx.beginPath(); ctx.moveTo(LAMP.x, LAMP.y); ctx.lineTo(endX, endY); ctx.stroke();
  // Keep the water reflection on the visible sea when the cone reaches past it.
  const verticalRoom = Math.sin(beam.angle) < 0 ? LAMP.y - 170 : SHORE_Y - 30 - LAMP.y;
  const poolDistance = Math.min(BEAM_LENGTH * 0.7, verticalRoom / Math.max(0.001, Math.abs(Math.sin(beam.angle))));
  const poolX = LAMP.x + Math.cos(beam.angle) * poolDistance;
  const poolY = LAMP.y + Math.sin(beam.angle) * poolDistance;
  const pool = ctx.createRadialGradient(poolX, poolY, 0, poolX, poolY, 83);
  pool.addColorStop(0, `rgba(255,224,153,${0.22 * dim})`);
  pool.addColorStop(1, 'rgba(255,200,105,0)');
  ctx.fillStyle = pool; ctx.beginPath(); ctx.ellipse(poolX, poolY, 83, 30, beam.angle, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawLighthouse(ctx, time) {
  // A cut-paper tower: its lantern and the beam share exactly LAMP.
  ctx.save(); ctx.translate(LAMP.x, LAMP.y);
  const halo = ctx.createRadialGradient(0, 0, 7, 0, 0, 69);
  halo.addColorStop(0, 'rgba(255,208,123,0.27)'); halo.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, 69, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#234456'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(0, 93, 91, 22, 0, 0, Math.PI * 2); ctx.stroke();
  pathPolygon(ctx, [[-76, 94], [-55, 67], [-24, 73], [4, 61], [47, 74], [74, 97], [30, 107], [-45, 104]]);
  ctx.fillStyle = '#213743'; ctx.fill();
  pathPolygon(ctx, [[-54, 89], [-24, 75], [1, 69], [15, 87], [51, 95], [-10, 98]]);
  ctx.fillStyle = '#304958'; ctx.fill();
  pathPolygon(ctx, [[-17, 15], [17, 15], [27, 84], [-27, 84]]);
  ctx.fillStyle = '#a8b3aa'; ctx.fill();
  pathPolygon(ctx, [[0, 15], [17, 15], [27, 84], [4, 84]]);
  ctx.fillStyle = '#4f6972'; ctx.fill();
  pathPolygon(ctx, [[-20, 38], [20, 38], [22, 51], [-22, 51]]);
  ctx.fillStyle = '#c0785b'; ctx.fill();
  ctx.fillStyle = '#1b3040'; ctx.fillRect(-5, 65, 10, 19);
  ctx.fillStyle = '#ffd28a'; ctx.shadowColor = '#ffad55'; ctx.shadowBlur = 13;
  ctx.fillRect(-4, 25, 8, 9); ctx.fillRect(-3, 55, 6, 8); ctx.shadowBlur = 0;
  ctx.fillStyle = '#718991'; ctx.fillRect(-27, 16, 54, 5);
  ctx.strokeStyle = '#b4c0ac'; ctx.lineWidth = 1.5;
  ctx.strokeRect(-26, 9, 52, 9);
  ctx.fillStyle = '#ffd28a'; ctx.shadowBlur = 26; ctx.shadowColor = '#ffb35e';
  ctx.fillRect(-18, -12, 36, 23); ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff1c3'; ctx.fillRect(-4, -10, 8, 20);
  ctx.strokeStyle = '#354b55'; ctx.lineWidth = 3;
  for (const x of [-18, 0, 18]) { ctx.beginPath(); ctx.moveTo(x, -13); ctx.lineTo(x, 12); ctx.stroke(); }
  pathPolygon(ctx, [[-27, -13], [0, -32], [27, -13]]); ctx.fillStyle = '#53727b'; ctx.fill();
  ctx.fillStyle = '#b5c6bc'; ctx.fillRect(-1, -41, 2, 11);
  ctx.fillStyle = '#ffe5a2'; ctx.globalAlpha = 0.8 + Math.sin(time * 3) * 0.12;
  ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Weak keys release histories when wisps leave play. At most eight samples per wisp.
const wakes = new WeakMap();
function drawWake(ctx, wisp, time) {
  let wake = wakes.get(wisp);
  if (!wake || time < wake.time) {
    wake = { time, points: Array.from({ length: 8 }, (_, i) => ({
      x: wisp.x + Math.sin(wisp.phase + i * 0.5) * i * 0.7,
      y: wisp.y - i * 5,
    })) };
    wakes.set(wisp, wake);
  } else if (time - wake.time >= 0.045) {
    wake.points.unshift({ x: wisp.x, y: wisp.y });
    wake.points.length = Math.min(8, wake.points.length); wake.time = time;
  }
  ctx.save(); ctx.strokeStyle = KINDS[wisp.kind].color; ctx.lineCap = 'round';
  for (let i = wake.points.length - 1; i > 0; i--) {
    ctx.globalAlpha = (1 - i / 8) * 0.32; ctx.lineWidth = (1 - i / 8) * 7;
    ctx.beginPath(); ctx.moveTo(wake.points[i].x, wake.points[i].y);
    ctx.lineTo(wake.points[i - 1].x, wake.points[i - 1].y); ctx.stroke();
  }
  ctx.restore();
}

function drawWisp(ctx, wisp, time) {
  const color = KINDS[wisp.kind].color; const r = wisp.radius * 1.2;
  ctx.save(); ctx.translate(wisp.x, wisp.y + Math.sin(time * 5 + wisp.phase) * 2);
  const urgency = Math.max(0, Math.min(1, (wisp.y - 220) / 370));
  const halo = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.5);
  halo.addColorStop(0, `${color}55`); halo.addColorStop(1, `${color}00`);
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = color; ctx.shadowBlur = 16 + urgency * 18;
  ctx.globalAlpha = wisp.hit > 0 ? 1 : 0.65 + urgency * 0.35;
  if (wisp.kind === 'mote') {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.fill();
  } else if (wisp.kind === 'dart') {
    pathPolygon(ctx, [[0, -r], [r * 0.82, r * 0.74], [0, r * 0.34], [-r * 0.82, r * 0.74]]); ctx.fillStyle = color; ctx.fill();
  } else if (wisp.kind === 'shroud') {
    pathPolygon(ctx, [[-r, 0], [-r * 0.55, -r * 0.8], [r * 0.55, -r * 0.8], [r, 0], [r * 0.48, r * 0.85], [-r * 0.48, r * 0.85]]); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = '#ece7ff'; ctx.lineWidth = 2; ctx.stroke();
  } else if (wisp.kind === 'splitter') {
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); pathPolygon(ctx, [[0, -r], [r * 0.45, -r * 0.08], [0, r * 0.16], [-r * 0.45, -r * 0.08]]); ctx.fillStyle = color; ctx.fill(); }
  } else if (wisp.kind === 'wraith') {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-r, -r * 0.6); ctx.quadraticCurveTo(0, -r * 1.2, r, -r * 0.3); ctx.lineTo(r * 0.5, r * 0.55); ctx.lineTo(0, r * 0.2); ctx.lineTo(-r * 0.6, r * 0.8); ctx.closePath(); ctx.fill();
  } else if (wisp.kind === 'lure') {
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0.4, Math.PI * 1.8); ctx.stroke();
    ctx.fillStyle = '#fff0ca'; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2); ctx.fill();
  } else if (wisp.kind === 'gloom') {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1330'; ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.45, -r * 0.22); ctx.lineTo(r * 0.3, r * 0.66); ctx.lineTo(0, r); ctx.lineTo(-r * 0.46, r * 0.27); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff8d1'; ctx.beginPath(); ctx.arc(0, 0, r * 0.29, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  // Small white eyes and a trailing wake keep even the darkest kind readable.
  ctx.fillStyle = '#f4ffed'; ctx.fillRect(-4, -2, 2, 3); ctx.fillRect(2, -2, 2, 3);
  ctx.strokeStyle = color; ctx.globalAlpha = 0.24 + urgency * 0.2; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-4, -r - 6); ctx.lineTo(-6, -r - 17); ctx.moveTo(4, -r - 5); ctx.lineTo(6, -r - 11); ctx.stroke();
  ctx.globalAlpha = 1;
  if (wisp.y >= DANGER_Y) {
    ctx.strokeStyle = '#fff0cf'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, r + 7, 0.1, Math.PI - 0.1); ctx.stroke();
  }
  if (wisp.hp > 1) {
    ctx.strokeStyle = '#f0e9ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, wisp.hp / 2)); ctx.stroke();
  }
  ctx.restore();
}

function drawBoss(ctx, boss, time) {
  if (!boss) return;
  ctx.save(); ctx.translate(boss.x, boss.y);
  if (boss.ringFlash > 0) {
    ctx.globalAlpha = boss.ringFlash / 1.2;
    ctx.strokeStyle = boss.color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, boss.radius + (1.2 - boss.ringFlash) * 175, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.shadowColor = boss.color; ctx.shadowBlur = boss.hit ? 35 : 24;
  ctx.strokeStyle = boss.color; ctx.lineWidth = 4;
  if (boss.tide === 5) {
    ctx.beginPath(); ctx.moveTo(-38, 28); ctx.quadraticCurveTo(-26, 6, -26, -15);
    ctx.quadraticCurveTo(0, -53, 26, -15); ctx.quadraticCurveTo(26, 6, 38, 28);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 28, 38, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 34, 6, 0, Math.PI); ctx.stroke();
  } else if (boss.tide === 7) {
    ctx.beginPath(); ctx.arc(0, 0, boss.radius * 0.8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#100d26'; ctx.beginPath(); ctx.arc(19, -12, boss.radius * 0.7, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.ellipse(0, 0, boss.radius, boss.radius * 0.65, Math.sin(time) * 0.14, 0, Math.PI * 2); ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * 14, 22); ctx.quadraticCurveTo(i * 22 + Math.sin(time * 2) * 8, 49, i * 17, 62); ctx.stroke();
    }
  }
  ctx.globalAlpha = 0.38; ctx.fillStyle = boss.color; ctx.beginPath(); ctx.ellipse(0, 0, boss.radius * 0.65, boss.radius * 0.52, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff2cb'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = time + i * Math.PI / 2;
    ctx.fillStyle = boss.color; ctx.beginPath(); ctx.arc(Math.cos(a) * (boss.radius + 7), Math.sin(a) * (boss.radius * 0.68), 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawShore(ctx, state) {
  ctx.fillStyle = '#172a35'; ctx.fillRect(0, SHORE_Y, WIDTH, HEIGHT - SHORE_Y);
  ctx.fillStyle = '#263d49'; ctx.fillRect(0, SHORE_Y, WIDTH, 7);
  ctx.strokeStyle = '#41616a'; ctx.lineWidth = 1;
  for (let x = 0; x < WIDTH; x += 31) {
    ctx.beginPath(); ctx.moveTo(x, SHORE_Y + 13); ctx.lineTo(x + 18, SHORE_Y + 13); ctx.stroke();
  }
  for (let i = 0; i < state.shore.maxLanterns; i++) {
    const x = 125 + i * (1030 / Math.max(1, state.shore.maxLanterns - 1));
    ctx.fillStyle = i < state.shore.lanterns ? '#ffcf7e' : '#5c3544';
    ctx.shadowBlur = i < state.shore.lanterns ? 19 : 0; ctx.shadowColor = '#ffc66c';
    ctx.beginPath(); ctx.arc(x, 643, 8, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#e4d2aa'; ctx.fillRect(x - 6, 649, 12, 3);
    if (state.shore.flash > 0 && state.shore.flashAt === i) {
      ctx.fillStyle = `rgba(255,67,93,${state.shore.flash * 0.5})`; ctx.fillRect(x - 46, SHORE_Y, 92, 58);
    }
  }
  ctx.fillStyle = '#0b1d2d'; ctx.fillRect(0, 665, WIDTH, 14);
  ctx.fillStyle = '#56717c'; ctx.font = '9px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText('THE SHORE', 640, 675);
  ctx.fillStyle = 'rgba(255,99,118,0.26)'; ctx.fillRect(0, DANGER_Y, WIDTH, 1);
}

function drawBursts(ctx, state) {
  // Cap work at 24 bursts × 16 rays; particles are drawn, never accumulated.
  for (const burst of state.bursts.slice(-24)) {
    const alpha = Math.max(0, Math.min(1, burst.life / 0.42));
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.strokeStyle = burst.color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(burst.x, burst.y, burst.radius + (1 - alpha) * 43, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const inner = burst.radius * (0.4 + (1 - alpha) * 0.45);
      const outer = inner + 6 + (1 - alpha) * 18;
      ctx.beginPath();
      ctx.moveTo(burst.x + Math.cos(angle) * inner, burst.y + Math.sin(angle) * inner);
      ctx.lineTo(burst.x + Math.cos(angle) * outer, burst.y + Math.sin(angle) * outer); ctx.stroke();
    }
    ctx.restore();
  }
}

export function renderFrame(ctx, state) {
  ctx.save();
  if (state.shore.shake > 0) {
    const pulse = state.shore.shake * 8;
    ctx.translate(Math.sin(state.time * 59) * pulse, Math.cos(state.time * 43) * pulse * 0.45);
  }
  drawSea(ctx, state);
  drawBeam(ctx, state);
  drawLighthouse(ctx, state.time);
  for (const wisp of state.wisps) if (!wisp.dead) drawWake(ctx, wisp, state.time);
  for (const wisp of state.wisps) if (!wisp.dead) drawWisp(ctx, wisp, state.time);
  drawBoss(ctx, state.boss, state.time);
  drawBursts(ctx, state);
  drawShore(ctx, state);
  ctx.restore();
  drawHud(ctx, state);
  drawOverlay(ctx, state);
}
