export function createAudio() {
  let context = null, muted = false, drone = null, master = null;
  const wake = () => {
    if (!context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.15;
      master.connect(context.destination);
      drone = context.createOscillator();
      const volume = context.createGain();
      drone.type = 'sine'; drone.frequency.value = 54; volume.gain.value = 0.11;
      drone.connect(volume); volume.connect(master); drone.start();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  };
  const tone = (frequency, duration = 0.2, type = 'sine', volume = 0.3, when = 0) => {
    const ctx = wake(); if (!ctx) return;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    const time = ctx.currentTime + when;
    osc.type = type; osc.frequency.setValueAtTime(frequency, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    osc.connect(gain); gain.connect(master); osc.start(time); osc.stop(time + duration + 0.02);
  };
  return {
    wake,
    burst(chain = 1) { tone(440 + Math.min(12, chain) * 36, 0.16, 'sine', 0.24); tone(660 + Math.min(12, chain) * 42, 0.24, 'triangle', 0.18, 0.045); },
    snuff() { tone(74, 0.55, 'triangle', 0.5); tone(48, 0.7, 'sine', 0.4, 0.06); },
    bell() { tone(220, 1.1, 'sine', 0.45); tone(330, 0.9, 'triangle', 0.32, 0.08); },
    fanfare() { [392, 494, 587, 784].forEach((note, i) => tone(note, 0.5, 'triangle', 0.25, i * 0.12)); },
    toggle() { muted = !muted; if (master) master.gain.setTargetAtTime(muted ? 0 : 0.15, context.currentTime, 0.04); return muted; },
  };
}
