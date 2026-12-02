import { COLORS, DANGER_Y, HEIGHT, WIDTH, formatScore } from './config.js';
import { KINDS } from './wisps.js';
import { UPGRADES, upgradeCost } from './upgrades.js';

function panel(ctx, x, y, w, h, alpha = 0.9) {
  ctx.fillStyle = `rgba(8,17,38,${alpha})`;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#29455e'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function label(ctx, value, x, y, size = 12, color = COLORS.muted, align = 'left') {
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
  ctx.font = `600 ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText(value, x, y);
}

function rewardLabel(ctx, value, x, y, size, color) {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = `800 ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(6, size * 0.16); ctx.strokeStyle = '#081126';
  ctx.shadowColor = '#ffb84f'; ctx.shadowBlur = size >= 34 ? 22 : 10;
  ctx.strokeText(value, x, y);
  ctx.shadowBlur = size >= 34 ? 18 : 0;
  ctx.fillStyle = color; ctx.fillText(value, x, y);
  ctx.restore();
}

export function drawHud(ctx, state) {
  panel(ctx, 0, 0, WIDTH, 111, 0.96);
  label(ctx, 'SHORE LANTERNS', 26, 22, 11, '#9bb5c5');
  for (let i = 0; i < state.shore.maxLanterns; i++) {
    const x = 38 + i * 31, lit = i < state.shore.lanterns;
    ctx.save(); ctx.translate(x, 49); ctx.scale(1.25, 1.25);
    ctx.fillStyle = lit ? '#ffd27f' : '#243449';
    ctx.shadowBlur = lit ? 13 : 0; ctx.shadowColor = '#ffbc68';
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, -2); ctx.lineTo(6, 9); ctx.lineTo(-6, 9); ctx.lineTo(-7, -2); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = lit ? '#fff1ca' : '#526073'; ctx.fillRect(-4, 0, 8, 2); ctx.restore();
  }
  label(ctx, `${state.shore.lanterns} / ${state.shore.maxLanterns}`, 28, 77, 12, '#d4e3e7');

  label(ctx, 'SCORE · TIDELIGHT', 640, 21, 11, '#7a9aab', 'center');
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#fff0cc';
  ctx.save(); ctx.shadowColor = '#ffb84f'; ctx.shadowBlur = 17;
  ctx.shadowOffsetY = 2;
  const scoreSize = state.shotName === 'cover' ? 58 : 48;
  ctx.font = `900 ${scoreSize}px Georgia, serif`; ctx.fillText(formatScore(state.score.score), 640, 69);
  ctx.restore();
  label(ctx, `BEST  ${formatScore(state.score.best)}`, 640, 82, 14, '#bdcdd3', 'center');
  label(ctx, `TIDE ${state.tide} / 7`, 320, 42, 28, state.tide === 7 ? '#ddc7ff' : '#ffd27f', 'center');
  const cleared = Math.max(state.tidesHeld || 0, state.tide - 1);
  for (let i = 1; i <= 7; i++) {
    const x = 260 + (i - 1) * 20;
    ctx.save();
    ctx.fillStyle = i <= cleared ? '#81dbc7' : i === state.tide ? '#ffe5a1' : '#253b50';
    ctx.shadowColor = '#ffcc73'; ctx.shadowBlur = i === state.tide && i > cleared ? 12 : 0;
    ctx.beginPath(); ctx.arc(x, 58, i === state.tide ? 5 : 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  label(ctx, state.boss ? 'GREAT DARK RISING' : 'KEEP THE LIGHT', 320, 78, 10, '#b0c7d0', 'center');

  label(ctx, 'GLIMMER', 1076, 20, 11, '#91acb9');
  label(ctx, `${formatScore(state.score.glimmer)} ✦`, 1076, 43, 21, '#ffdc90');
  label(ctx, 'OIL', 1195, 20, 11, '#91acb9');
  ctx.fillStyle = '#182c42'; ctx.fillRect(1195, 27, 62, 15);
  ctx.fillStyle = state.beam.oil < 25 ? '#ff7790' : '#ffcb73'; ctx.fillRect(1195, 27, 62 * state.beam.oil / state.beam.capacity, 15);
  label(ctx, `${Math.round(state.beam.oil / state.beam.capacity * 100)}%`, 1226, 61, 16, '#fff0c8', 'center');

  const chain = state.score.chain;
  panel(ctx, 1075, 71, 182, 32, chain >= 5 ? 1 : 0.65);
  ctx.save(); ctx.strokeStyle = chain >= 5 ? '#ffcf77' : '#526c7b'; ctx.lineWidth = 2.5;
  ctx.shadowColor = '#ffb84f'; ctx.shadowBlur = chain >= 5 ? 15 : 0;
  ctx.strokeRect(1076, 72, 180, 30);
  label(ctx, chain ? `CHAIN x${chain}` : 'CHAIN —', 1166, 94, 21, chain >= 5 ? '#ffe495' : '#91acb9', 'center');
  ctx.restore();
  if (chain) {
    ctx.fillStyle = '#ffcf77';
    ctx.fillRect(1079, 99, 174 * Math.min(1, state.score.chainLeft / (2.5 + state.ranks[2] * 0.65)), 3);
  }

  ctx.fillStyle = '#172b3d'; ctx.fillRect(284, 85, 712, 1);
  ctx.textAlign = 'center'; ctx.fillStyle = '#c0d3d9';
  ctx.font = '600 13px ui-monospace, monospace'; ctx.fillText('WIN: hold the shore through Tide 7   ·   LOSE: all lanterns snuffed', 640, 104);

  if (state.boss) {
    label(ctx, state.boss.name, 640, 129, 12, '#ffe2ab', 'center');
    ctx.fillStyle = '#261b32'; ctx.fillRect(404, 136, 472, 9);
    ctx.fillStyle = state.boss.color; ctx.fillRect(404, 136, 472 * state.boss.hp / state.boss.maxHp, 9);
    ctx.strokeStyle = '#9c7881'; ctx.strokeRect(404.5, 136.5, 471, 8);
    label(ctx, `${Math.ceil(state.boss.hp)} / ${state.boss.maxHp}`, 891, 146, 14, '#fff0ca');
    const ability = state.boss.tide === 3 ? 'SPAWNS MOTE STREAMS' : state.boss.tide === 5
      ? (state.boss.ringClock < 1.5 ? 'BELL RING INCOMING!' : 'BELL RINGS HASTEN THE LIGHTS')
      : (state.boss.eclipse ? 'ECLIPSE · TRUST YOUR BEAM' : 'ECLIPSE APPROACHING');
    label(ctx, ability, 903, 129, 9, state.boss.ringClock < 1.5 ? '#ff9f9b' : '#94aab9');
  }

  panel(ctx, 18, 135, 180, 257, 0.82);
  label(ctx, 'INCOMING', 30, 155, 12, '#f3d69d');
  const counts = state.incoming || {};
  let row = 0;
  for (const [kind, info] of Object.entries(KINDS)) {
    if (!state.roster.includes(kind)) continue;
    const y = 181 + row++ * 24;
    ctx.fillStyle = info.color; ctx.shadowBlur = 7; ctx.shadowColor = info.color;
    ctx.beginPath(); ctx.arc(39, y - 4, 5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    label(ctx, info.name.toUpperCase(), 52, y, 10, '#b7cbd0');
    label(ctx, `${counts[kind] || 0}`, 184, y, 11, counts[kind] ? '#f0dec0' : '#617a88', 'right');
  }
  label(ctx, 'LEFT THIS TIDE', 30, 372, 9, '#6b8896');

  panel(ctx, 1082, 135, 180, 200, 0.82);
  label(ctx, 'UPGRADES', 1095, 155, 12, '#f3d69d');
  let owned = 0;
  for (let i = 0; i < UPGRADES.length; i++) {
    if (!state.ranks[i]) continue;
    label(ctx, `${UPGRADES[i].name}`, 1095, 181 + owned * 27, 10, '#c3d7d9');
    label(ctx, `R${state.ranks[i]}`, 1248, 181 + owned * 27, 10, '#ffd27f', 'right');
    owned++;
  }
  if (!owned) label(ctx, 'No relics yet', 1095, 181, 10, '#718a98');
  label(ctx, state.muted ? 'SOUND OFF' : 'SOUND ON', 1095, 330, 9, '#718a98');

  ctx.save();
  ctx.strokeStyle = '#ff6f85'; ctx.lineWidth = 2; ctx.setLineDash([12, 9]);
  ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(0, DANGER_Y); ctx.lineTo(WIDTH, DANGER_Y); ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 0.78 + Math.sin(state.time * 2) * 0.16;
  rewardLabel(ctx, 'DANGER LINE', 640, DANGER_Y - 9, 12, '#ff9ba7');
  ctx.restore();

  panel(ctx, 211, 678, 858, 27, 0.9);
  label(ctx, 'MOUSE AIM', 230, 696, 10, '#bfd3d5');
  label(ctx, 'HOLD LMB / SPACE  OVERBURN', 365, 696, 10, '#e7c88e');
  label(ctx, 'A / D  ROTATE', 644, 696, 10, '#bfd3d5');
  label(ctx, 'P  PAUSE', 795, 696, 10, '#bfd3d5');
  label(ctx, 'M  MUTE', 887, 696, 10, '#bfd3d5');
  label(ctx, 'R  RESTART', 977, 696, 10, '#bfd3d5');

  if (state.banner) {
    panel(ctx, 433, 152, 414, 58, 0.97);
    label(ctx, state.banner.title, 640, 177, 14, '#ffe2a0', 'center');
    label(ctx, state.banner.text, 640, 197, 9, '#d2e3e3', 'center');
  }
  if (state.popup) {
    rewardLabel(ctx, state.popup.text, state.popup.x, state.popup.y, state.popup.risk ? 26 : 23, state.popup.risk ? '#ffdf8c' : '#f7f3df');
  }
  for (const popup of state.extraPopups || []) rewardLabel(ctx, popup.text, popup.x, popup.y, popup.large ? 42 : 24, popup.color || '#fff1ca');
  for (const popup of state.popups || []) rewardLabel(ctx, popup.text, popup.x, popup.y, popup.large ? 42 : popup.risk ? 26 : 24, popup.risk ? '#ffdf8c' : '#fff1ca');
  if (state.chainFlash > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(1, state.chainFlash);
    const cover = state.shotName === 'cover';
    rewardLabel(ctx, `CHAIN x${state.score.chain}!`, 640, cover ? 310 : 272, cover ? 78 : 40, '#ffe49b'); ctx.restore();
  }
  if (state.riskFlash > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(1, state.riskFlash);
    label(ctx, 'SHORE RISK x2!', 640, 319, 20, '#ffd67c', 'center'); ctx.restore();
  }
  if (state.shore.messageLeft > 0) {
    panel(ctx, 319, 586, 642, 31, 0.96);
    label(ctx, state.shore.message, 640, 607, 13, '#ff9e9e', 'center');
  }
}

export function drawOverlay(ctx, state) {
  if (state.mode === 'playing') return;
  ctx.fillStyle = 'rgba(4,8,21,0.72)'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const card = (y, h = 250) => panel(ctx, 361, y, 558, h, 0.96);
  if (state.mode === 'title') {
    card(192, 340);
    label(ctx, 'THE LAST LIGHT BEFORE THE DARK', 640, 245, 11, '#94aebb', 'center');
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffe0a2'; ctx.font = '700 70px Georgia, serif'; ctx.fillText('TIDELIGHT', 640, 326);
    label(ctx, 'Sweep drowned lights before they reach the shore.', 640, 367, 15, '#d5e4e4', 'center');
    label(ctx, 'MOUSE AIM  ·  HOLD LMB / SPACE TO OVERBURN', 640, 426, 12, '#ffce80', 'center');
    label(ctx, 'A / D ROTATE  ·  P PAUSE  ·  M MUTE  ·  R RESTART', 640, 452, 11, '#a9bdc3', 'center');
    label(ctx, 'CLICK OR PRESS ENTER TO KEEP THE LIGHT', 640, 500, 15, '#fff2cf', 'center');
    label(ctx, 'Seven tides. Three bosses. One very tired lighthouse keeper.', 640, 547, 11, '#768e9d', 'center');
  } else if (state.mode === 'paused') {
    card(234, 252);
    label(ctx, 'THE SEA HOLDS ITS BREATH', 640, 300, 12, '#9bb5c5', 'center');
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffe5ab'; ctx.font = '62px Georgia'; ctx.fillText('PAUSED', 640, 375);
    label(ctx, 'PRESS P OR CLICK TO RETURN TO THE TIDE', 640, 423, 12, '#c1d3d5', 'center');
    label(ctx, 'R RESTARTS THE WATCH · M TO TOGGLE SOUND', 640, 462, 10, '#8ca4b0', 'center');
  } else if (state.mode === 'shop') {
    drawShop(ctx, state);
  } else if (state.mode === 'gameover' || state.mode === 'victory') {
    card(194, 345);
    label(ctx, state.mode === 'victory' ? 'THE SHORE HOLDS' : 'GAME OVER', 640, 256, 23, state.mode === 'victory' ? '#ffe39e' : '#ff9ea9', 'center');
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff1cf'; ctx.font = '16px ui-monospace, monospace'; ctx.fillText('FINAL SCORE', 640, 310);
    ctx.save(); ctx.shadowColor = '#ffb84f'; ctx.shadowBlur = 24;
    ctx.font = '700 76px Georgia, serif'; ctx.fillText(formatScore(state.score.score), 640, 382); ctx.restore();
    label(ctx, `BEST  ${formatScore(state.score.best)}`, 640, 411, 14, '#b7cbd0', 'center');
    label(ctx, `TIDES HELD  ${state.tidesHeld || 0} / 7`, 640, 450, 13, '#efcf91', 'center');
    label(ctx, 'PRESS R TO LIGHT THE LAMP AGAIN', 640, 500, 14, '#fff0c4', 'center');
    label(ctx, 'THE SEA WILL WAIT. IT IS VERY PATIENT.', 640, 534, 10, '#8299a5', 'center');
  }
}

function drawShop(ctx, state) {
  panel(ctx, 100, 208, 1080, 446, 0.98);
  label(ctx, 'BETWEEN TIDES  ·  LAMPLIGHTER’S RELICS', 640, 236, 11, '#9cb4c0', 'center');
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffe1a0'; ctx.font = '700 32px Georgia, serif'; ctx.fillText('Tend the light', 640, 274);
  label(ctx, `${formatScore(state.score.glimmer)} GLIMMER`, 640, 299, 13, '#ffe093', 'center');
  for (let i = 0; i < UPGRADES.length; i++) {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 122 + col * 320, y = 317 + row * 88;
    const cost = upgradeCost(i, state.ranks);
    const maxed = state.ranks[i] >= 3 || (i === 5 && state.shore.maxLanterns >= 5);
    const affordable = !maxed && state.score.glimmer >= cost;
    const selected = state.shopSelection === i;
    panel(ctx, x, y, 300, 79, selected ? 0.99 : 0.78);
    if (selected) { ctx.strokeStyle = '#ffdb8c'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, 298, 77); }
    label(ctx, `${i + 1}. ${UPGRADES[i].name}`, x + 11, y + 18, 11, selected ? '#ffe5a5' : '#d8e2dd');
    label(ctx, UPGRADES[i].description, x + 11, y + 36, 8, '#91a8b1');
    label(ctx, `${UPGRADES[i].detail}  ·  R${state.ranks[i]}/3`, x + 11, y + 54, 8, '#bdccca');
    label(ctx, maxed ? 'MAX' : `${cost} ✦`, x + 287, y + 22, 10, maxed ? '#718894' : affordable ? '#ffe38d' : '#a47783', 'right');
    label(ctx, state.ranks[i] ? `OWNED ${state.ranks[i]}` : '', x + 287, y + 66, 8, '#ffd27f', 'right');
  }
  panel(ctx, 782, 317, 374, 255, 0.93);
  label(ctx, 'LAMP LEDGER', 804, 344, 15, '#ffe1a0');
  label(ctx, 'RUN TOTALS', 804, 375, 9, '#91acb9');
  label(ctx, '3 TIDES HELD', 804, 401, 17, '#fff0c8');
  label(ctx, '42 WISPS TURNED', 804, 429, 17, '#fff0c8');
  label(ctx, '1,240 GLIMMER BANKED', 804, 457, 16, '#ffdc90');
  label(ctx, 'OWNED RELICS', 804, 490, 9, '#91acb9');
  const ownedLines = UPGRADES.flatMap((upgrade, i) => state.ranks[i] ? [`${upgrade.name.toUpperCase()}  R${state.ranks[i]}`] : []).slice(0, 4);
  ownedLines.forEach((line, i) => label(ctx, line, 804, 514 + i * 18, 10, '#c9dad8'));
  label(ctx, 'CLICK A RELIC OR PRESS 1–6 TO BUY', 432, 600, 10, '#c6d4d2', 'center');
  label(ctx, 'ENTER / SPACE  ·  SAIL INTO THE NEXT TIDE', 432, 625, 11, '#ffe1a0', 'center');
}
