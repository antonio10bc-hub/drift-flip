// Drift Flip · teclado: qué teclas están pulsadas (K), cuáles se acaban de pulsar (pressed) y desde cuándo (pressT)
import { K, pressed, pressT } from '../game/state.js';

export function listenKeys() {
  addEventListener('keydown', e => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!K[e.code]) { pressed[e.code] = true; pressT[e.code] = performance.now(); } K[e.code] = true;
  });
  addEventListener('keyup', e => { K[e.code] = false; });
  addEventListener('blur', () => { for (const k in K) K[k] = false; });
}
