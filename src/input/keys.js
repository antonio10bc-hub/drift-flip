// Drift Flip · teclado: qué teclas están pulsadas (K), cuáles se acaban de pulsar (pressed) y desde cuándo (pressT)
import { K, pressed, pressT } from '../game/state.js';

// sin mandos mientras alguna de estas funciones diga que sí; reciben el evento, por si dejan pasar alguna tecla (la animación del taller, la guía de CHISPA). Se registra al importar, antes que nadie: el mando y el táctil
// simulan teclas directamente sobre la ventana, y ahí cada uno se entera por orden de llegada
export const LOCK = [];
addEventListener('keydown', e => { if (LOCK.some(f => f(e))) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

export function listenKeys() {
  addEventListener('keydown', e => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!K[e.code]) { pressed[e.code] = true; pressT[e.code] = performance.now(); } K[e.code] = true;
  });
  addEventListener('keyup', e => { K[e.code] = false; });
  addEventListener('blur', () => { for (const k in K) K[k] = false; });
}
