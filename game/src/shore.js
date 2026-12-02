import { SHORE_Y } from './config.js';
import { resetChain } from './scoring.js';

export function createShore(max = 3) {
  return { lanterns: max, maxLanterns: max, flashAt: -1, flash: 0, shake: 0, message: '', messageLeft: 0 };
}

export function snuffLantern(state, wisp, score, audio, now) {
  if (state.lanterns <= 0) return false;
  state.lanterns--;
  state.flashAt = Math.max(0, Math.min(state.maxLanterns - 1, Math.floor(wisp.x / 1280 * state.maxLanterns)));
  state.flash = 0.9;
  state.shake = 0.42;
  state.message = `A ${wisp.kind[0].toUpperCase()}${wisp.kind.slice(1)} reached the shore — a lantern is snuffed!`;
  state.messageLeft = 2.2;
  resetChain(score);
  audio?.snuff(now);
  return true;
}

export function updateShore(state, dt) {
  state.flash = Math.max(0, state.flash - dt);
  state.shake = Math.max(0, state.shake - dt);
  state.messageLeft = Math.max(0, state.messageLeft - dt);
}

export function shoreLine() { return SHORE_Y; }
