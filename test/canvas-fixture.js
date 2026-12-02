// A command recorder, not a browser or a screenshot tool. It proves rendering paths
// execute and checks finite coordinates; visual appearance is left to the operator.
export function recordingCanvas() {
  const texts = [];
  const gradient = { addColorStop() {} };
  const methods = ['save', 'restore', 'translate', 'rotate', 'scale', 'setLineDash', 'strokeText', 'beginPath', 'closePath',
    'moveTo', 'lineTo', 'arc', 'ellipse', 'quadraticCurveTo', 'fill', 'stroke',
    'fillRect', 'strokeRect'];
  const ctx = {
    texts,
    createLinearGradient() { return gradient; },
    createRadialGradient() { return gradient; },
    fillText(text, x, y) { texts.push({ text, x, y }); },
  };
  for (const method of methods) ctx[method] = (...args) => {
    for (const value of args) if (typeof value === 'number' && !Number.isFinite(value)) {
      throw new Error(`${method} received a non-finite coordinate`);
    }
  };
  const listeners = new Map();
  const canvas = {
    width: 1280, height: 720,
    getContext() { return ctx; },
    addEventListener(name, callback) { listeners.set(name, callback); },
    getBoundingClientRect() { return { left: 0, top: 0, width: 1280, height: 720 }; },
    focus() {},
  };
  return { canvas, ctx, listeners };
}
