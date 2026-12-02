import { createWisp } from './wisps.js';

export const BOSS_INFO = {
  3: { name: 'THE UNDERTOW', hp: 40, color: '#7be4db', radius: 52 },
  5: { name: 'THE DROWNED BELL', hp: 60, color: '#ffd184', radius: 57 },
  7: { name: 'THE MOON-EATER', hp: 90, color: '#d2adff', radius: 63 },
};

export function createBoss(tide) {
  const info = BOSS_INFO[tide];
  return info ? { tide, ...info, hp: info.hp, maxHp: info.hp, x: 640, y: 210, age: 0, spawnClock: 2.5, ringClock: 6, eclipse: 0, hit: 0 } : null;
}

export function updateBoss(boss, dt, wisps, tide) {
  if (!boss) return;
  boss.age += dt;
  boss.hit = Math.max(0, boss.hit - dt);
  boss.ringFlash = Math.max(0, (boss.ringFlash || 0) - dt);
  boss.x = 640 + Math.sin(boss.age * 0.58) * 90;
  boss.y = 215 + Math.sin(boss.age * 1.25) * 12;
  boss.spawnClock -= dt;
  if (boss.spawnClock <= 0) {
    const side = Math.floor(boss.age / 3) % 2 ? -1 : 1;
    const kind = boss.tide === 3 ? 'mote' : boss.tide === 5 ? 'dart' : 'wraith';
    wisps.push(createWisp(kind, boss.x + side * 110, boss.y + 28, boss.age, tide));
    boss.spawnClock = boss.tide === 3 ? 3.6 : 4.2;
  }
  if (boss.tide === 3) {
    boss.eclipse = 0;
  } else if (boss.tide === 5) {
    boss.ringClock -= dt;
    if (boss.ringClock <= 0) {
      for (const wisp of wisps) wisp.boost = 2.1;
      boss.ringFlash = 1.2;
      boss.ringClock = 7.5;
    }
  } else if (boss.tide === 7) {
    boss.eclipse = boss.age % 11 > 7.1 ? 1 : 0;
  }
}

export function damageBoss(boss, amount) {
  if (!boss) return false;
  boss.hp = Math.max(0, boss.hp - amount);
  boss.hit = 0.18;
  return boss.hp <= 0;
}
