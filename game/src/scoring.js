import { CHAIN_WINDOW, DANGER_Y } from './config.js';

export function createScore() {
  return { score: 0, best: 0, glimmer: 0, chain: 0, chainLeft: 0, bursts: 0 };
}

export function tickChain(state, dt) {
  state.chainLeft = Math.max(0, state.chainLeft - dt);
  if (!state.chainLeft) state.chain = 0;
}

export function resetChain(state) {
  state.chain = 0;
  state.chainLeft = 0;
}

export function scoreBurst(state, kind, y, overburn, ranks) {
  state.chain = state.chainLeft > 0 ? state.chain + 1 : 1;
  state.chainLeft = CHAIN_WINDOW + ranks[2] * 0.65;
  const risk = y >= DANGER_Y;
  const points = kind.points * state.chain * (risk ? 2 : 1) * (overburn ? 2 : 1);
  state.score += points;
  state.best = Math.max(state.best, state.score);
  state.glimmer += kind.glimmer;
  state.bursts++;
  return { points, risk, milestone: state.chain % 5 === 0 };
}

export function tideBonus(state, tide, perfect) {
  const bonus = tide * 500 + (perfect ? tide * 750 : 0);
  state.score += bonus;
  state.best = Math.max(state.best, state.score);
  state.glimmer += 80 + tide * 25 + (perfect ? 80 : 0);
  return bonus;
}
