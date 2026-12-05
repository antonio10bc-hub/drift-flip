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
  // bloquear gestos nativos de iOS: pellizco de zoom (gesture*), zoom por doble toque y menú contextual
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  let lastEnd = 0;
  document.addEventListener('touchend', e => {   // dos toques seguidos fuera de botones y campos: no dejar que Safari haga zoom
    const now = performance.now(); if (now - lastEnd < 350 && !e.target.closest('button,input,select,a,label,[data-pick],[data-z]')) e.preventDefault(); lastEnd = now;
  }, { passive: false });
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });
}
