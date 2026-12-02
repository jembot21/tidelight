export function createInput(canvas) {
  const input = { x: 640, y: 360, held: new Set(), down: false, clicked: false, pressed: new Set(), mouseMoved: false, muted: false };
  const point = event => {
    const rect = canvas.getBoundingClientRect();
    input.x = (event.clientX - rect.left) / rect.width * 1280;
    input.y = (event.clientY - rect.top) / rect.height * 720;
    input.mouseMoved = true;
  };
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerdown', event => { if (event.button !== 0) return; point(event); input.down = true; input.clicked = true; canvas.focus(); });
  window.addEventListener('pointerup', () => { input.down = false; });
  window.addEventListener('pointercancel', () => { input.down = false; });
  window.addEventListener('keydown', event => {
    const key = event.code;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) event.preventDefault();
    if (!input.held.has(key)) input.pressed.add(key);
    input.held.add(key);
  });
  window.addEventListener('keyup', event => input.held.delete(event.code));
  window.addEventListener('blur', () => { input.held.clear(); input.down = false; });
  return input;
}

export function endInputFrame(input) {
  input.pressed.clear();
  input.clicked = false;
  input.mouseMoved = false;
}
