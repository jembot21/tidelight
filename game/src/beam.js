import { BASE_WIDTH, BEAM_LENGTH, LAMP } from './config.js';

export function createBeam() {
  return { angle: -Math.PI / 2, width: BASE_WIDTH, oil: 100, capacity: 100, overburn: false, exhausted: false, dim: 0 };
}

export function angleDifference(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

export function beamHits(beam, target) {
  const dx = target.x - LAMP.x, dy = target.y - LAMP.y;
  const distance = Math.hypot(dx, dy);
  if (distance > BEAM_LENGTH + target.radius) return false;
  return Math.abs(angleDifference(Math.atan2(dy, dx), beam.angle)) <= beam.width / 2 + Math.asin(Math.min(1, target.radius / Math.max(distance, 1)));
}

export function updateBeam(beam, input, ranks, dt) {
  beam.capacity = 100 + ranks[3] * 40;
  const direction = Number(input.held.has('KeyD') || input.held.has('ArrowRight')) - Number(input.held.has('KeyA') || input.held.has('ArrowLeft'));
  if (direction) beam.angle += direction * (2.5 + ranks[1] * 0.55) * dt;
  else if (input.mouseMoved) beam.angle = Math.atan2(input.y - LAMP.y, input.x - LAMP.x);
  const wants = input.down || input.held.has('Space');
  if (beam.oil <= 0) beam.exhausted = true;
  if (!wants || beam.oil >= 22) beam.exhausted = false;
  beam.overburn = wants && !beam.exhausted && beam.oil > 0;
  beam.oil = Math.max(0, Math.min(beam.capacity, beam.oil + (beam.overburn ? -31 : 9 + ranks[4] * 4.5) * dt));
  beam.width = (BASE_WIDTH + ranks[0] * 0.045) * (beam.overburn ? 2 : 1);
  beam.dim = Math.max(0, beam.dim - dt);
}
