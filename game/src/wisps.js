import { SHORE_Y } from './config.js';

export const KINDS = {
  mote:     { name: 'Mote',     color: '#93f7df', hp: 1, speed: 25, radius: 12, points: 20, glimmer: 6, sides: 0 },
  dart:     { name: 'Dart',     color: '#ff8baf', hp: 1, speed: 53, radius: 12, points: 40, glimmer: 8, sides: 3 },
  shroud:   { name: 'Shroud',   color: '#b3adff', hp: 2, speed: 27, radius: 17, points: 60, glimmer: 12, sides: 6 },
  splitter: { name: 'Splitter', color: '#a8ef87', hp: 1.5, speed: 30, radius: 17, points: 50, glimmer: 10, sides: 4 },
  wraith:   { name: 'Wraith',   color: '#70cbff', hp: 1, speed: 42, radius: 14, points: 60, glimmer: 10, sides: 5 },
  lure:     { name: 'Lure',     color: '#ffba78', hp: 1, speed: 35, radius: 13, points: 50, glimmer: 10, sides: 4 },
  gloom:    { name: 'Gloom',    color: '#d57cf3', hp: 2, speed: 29, radius: 19, points: 80, glimmer: 14, sides: 8 },
  ember:    { name: 'Ember',    color: '#ffe49a', hp: 1, speed: 39, radius: 13, points: 60, glimmer: 24, sides: 4 },
};

export function createWisp(kind, x, y, phase = 0, tide = 1) {
  const info = KINDS[kind];
  return { kind, x, y, originX: x, age: 0, phase, hp: info.hp, radius: info.radius, speed: info.speed * (1 + (tide - 1) * 0.075), hit: 0, exposure: 0, boost: 0, dead: false };
}

export function moveWisp(wisp, dt) {
  wisp.age += dt;
  wisp.hit = Math.max(0, wisp.hit - dt);
  wisp.boost = Math.max(0, wisp.boost - dt);
  const zigzag = wisp.kind === 'wraith' ? Math.asin(Math.sin(wisp.age * 4 + wisp.phase)) * 43 : Math.sin(wisp.age * 1.8 + wisp.phase) * 17;
  const sideways = wisp.kind === 'lure' ? Math.sin(wisp.age * 1.1 + wisp.phase) * 115 : 0;
  const edgeReturn = wisp.originX < 270 ? wisp.age * 15 : wisp.originX > 1010 ? -wisp.age * 15 : 0;
  wisp.x = Math.max(240, Math.min(1040, wisp.originX + zigzag + sideways + edgeReturn));
  wisp.y += wisp.speed * (wisp.boost > 0 ? 1.75 : 1) * dt;
  return wisp.y >= SHORE_Y;
}

export function splitMotes(wisp, tide) {
  return [-1, 1].map(side => createWisp('mote', wisp.x + side * 23, wisp.y - 6, wisp.phase + side, tide));
}
