// input.js — mouse and keyboard: aim, charge weight, release, sweep, toggles.
// It only reports intent through callbacks; main.js owns the game rules.
export function attachInput(canvas, hooks) {
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };
  canvas.addEventListener('pointermove', (e) => hooks.onAim(toCanvas(e)));
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); hooks.onPress(toCanvas(e)); });
  canvas.addEventListener('pointerup', (e) => hooks.onRelease(toCanvas(e)));
  canvas.addEventListener('pointercancel', () => hooks.onRelease(null));

  const held = new Set();
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    held.add(e.code);
    hooks.onKey(e.code, true);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { held.delete(e.code); hooks.onKey(e.code, false); });
  return { isHeld: (code) => held.has(code) };
}

export function bindButtons(hooks) {
  const on = (id, event, fn) => document.getElementById(id)?.addEventListener(event, fn);
  on('btn-turn', 'click', () => hooks.onToggleTurn());
  on('btn-call', 'click', () => hooks.onCycleCall());
  on('btn-replay', 'click', () => hooks.onReplay());
  on('btn-ends', 'click', () => hooks.onCycleEnds());
  on('btn-sound', 'click', () => hooks.onToggleSound());
  on('btn-pause', 'click', () => hooks.onTogglePause());
  on('btn-restart', 'click', () => hooks.onRestart());
  const deliver = document.getElementById('btn-deliver');
  deliver?.addEventListener('pointerdown', () => hooks.onPress(null));
  deliver?.addEventListener('pointerup', () => hooks.onRelease(null));
  const sweep = document.getElementById('btn-sweep');
  sweep?.addEventListener('pointerdown', () => hooks.onSweepButton(true));
  sweep?.addEventListener('pointerup', () => hooks.onSweepButton(false));
  sweep?.addEventListener('pointerleave', () => hooks.onSweepButton(false));
}
export function setButtonLabel(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}
