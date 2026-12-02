import { seededRandom } from './random.js';

const ROSTERS = [
  ['mote', 'dart'],
  ['mote', 'dart', 'splitter', 'shroud'],
  ['mote', 'dart', 'shroud', 'splitter', 'wraith'],
  ['mote', 'dart', 'shroud', 'splitter', 'wraith', 'lure'],
  ['mote', 'dart', 'shroud', 'splitter', 'wraith', 'lure', 'gloom'],
  ['mote', 'dart', 'shroud', 'splitter', 'wraith', 'lure', 'gloom', 'ember'],
  ['mote', 'dart', 'shroud', 'splitter', 'wraith', 'lure', 'gloom', 'ember'],
];

export function buildTideScript(tide, seed = 1) {
  const random = seededRandom(seed + tide * 7919);
  const roster = ROSTERS[tide - 1];
  const events = [];
  const groups = 5 + tide;
  for (let group = 0; group < groups; group++) {
    const count = 3 + Math.floor(tide / 2) + group % 3;
    const center = 285 + random() * 710;
    for (let item = 0; item < count; item++) {
      const arc = group % 3 === 1;
      const x = arc ? 230 + item / Math.max(1, count - 1) * 820 : center + (item - count / 2) * 39;
      let kind = roster[(group + item) % roster.length];
      if (kind === 'ember') kind = 'mote';
      if (tide >= 6 && group === groups - 1 && item === count - 1) kind = 'ember';
      // Three readable formations: narrow stream, broad arc, alternating edge flanks.
      const flank = group % 3 === 2;
      const spawnX = flank ? (item % 2 ? 1035 : 245) : Math.max(250, Math.min(1030, x));
      events.push({ time: 1 + group * Math.max(3, 5.3 - tide * 0.2) + item * (arc ? 0.12 : 0.45), kind, x: spawnX, y: flank ? 175 + item * 4 : 126, phase: random() * Math.PI * 2 });
    }
  }
  return events.sort((a, b) => a.time - b.time);
}

export function incomingCounts(script, cursor, wisps) {
  const counts = {};
  for (const event of script.slice(cursor)) counts[event.kind] = (counts[event.kind] || 0) + 1;
  for (const wisp of wisps) if (!wisp.dead) counts[wisp.kind] = (counts[wisp.kind] || 0) + 1;
  return counts;
}

export function tideRoster(tide) {
  return [...ROSTERS[Math.max(0, Math.min(6, tide - 1))]];
}
