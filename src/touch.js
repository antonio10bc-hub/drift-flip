// Controles táctiles mínimos: cada botón simula su tecla (keydown/keyup) para reutilizar toda la entrada de teclado
if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) {
  const B = [['l', 'KeyA', '◀'], ['r', 'KeyD', '▶'], ['q', 'KeyQ', 'Q'], ['e', 'KeyE', 'E'], ['h', 'Space', 'DERR'], ['b', 'KeyS', 'FRENO'], ['g', 'KeyW', 'GAS'], ['p', 'KeyP', '↺'], ['f', 'KeyF', '📷']];
  const box = document.createElement('div'); box.id = 'tc';
  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
  for (const [id, code, txt] of B) {
    const b = document.createElement('button'); b.className = 't' + id; b.textContent = txt; let on = false;
    const up = () => { if (on) { on = false; b.classList.remove('on'); key('keyup', code); } };
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (id === 'f') { key('keydown', code); key('keyup', code); return; } b.setPointerCapture?.(e.pointerId); if (!on) { on = true; b.classList.add('on'); key('keydown', code); } });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, up);
    box.append(b);
  }
  document.body.append(box); document.body.classList.add('touch');
  box.addEventListener('contextmenu', e => e.preventDefault());
}
