// Controles táctiles mínimos: cada botón simula su tecla (keydown/keyup) para reutilizar toda la entrada de teclado
if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) {
  const B = [['l', 'KeyA', '<svg class="ic" viewBox="0 0 16 16"><path d="M11 2L4 8l7 6z" fill="currentColor"/></svg>'], ['r', 'KeyD', '<svg class="ic" viewBox="0 0 16 16"><path d="M5 2l7 6-7 6z" fill="currentColor"/></svg>'], ['q', 'KeyQ', 'Q'], ['e', 'KeyE', 'E'], ['h', 'Space', 'DERR'], ['b', 'KeyS', 'FRENO'], ['g', 'KeyW', 'GAS'], ['p', 'KeyP', '<svg class="ic" viewBox="0 0 16 16"><path d="M4 4.5A5.5 5.5 0 1 1 2.6 9"/><path d="M2 2v4h4"/></svg>'], ['w', 'KeyG', '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2a3.5 3.5 0 0 0-3.3 4.6L2 11.8 4.2 14l5.2-5.2A3.5 3.5 0 0 0 14 5.5l-2 2-2-.5-.5-2 2-2z"/></svg>'], ['m', 'Tab', '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 3l4.5-1.5 5 1.5L15 1.5v11.5L10.5 14.5l-5-1.5L1 14.5zM5.5 1.5V13M10.5 3v11.5"/></svg>'], ['f', 'KeyF', '<svg class=\"ic\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><path d=\"M2 5h3l1.5-2h3L11 5h3v8H2z\"/><circle cx=\"8\" cy=\"9\" r=\"2.5\"/></svg>']];
  const box = document.createElement('div'); box.id = 'tc';
  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
  for (const [id, code, txt] of B) {
    const b = document.createElement('button'); b.className = 't' + id; b.innerHTML = txt; b.setAttribute('aria-label', code); let on = false;
    const up = () => { if (on) { on = false; b.classList.remove('on'); key('keyup', code); } };
    // foto, taller y mapa: un toque (no se mantienen pulsados)
    b.addEventListener('pointerdown', e => { e.preventDefault(); if ('fwm'.includes(id)) { key('keydown', code); key('keyup', code); return; } b.setPointerCapture?.(e.pointerId); if (!on) { on = true; b.classList.add('on'); key('keydown', code); } });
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
