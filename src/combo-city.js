// Drift Flip · LA CIUDAD REACCIONA AL COMBO (DISENO.md §17.6). Una capa sobre la luz que haya (cualquier hora y clima), por escalones:
// ×3 se encienden las primeras ventanas y vuelve el color del fondo · ×5 neones, farolas y pantallas · ×10 cielo de fiesta y música a tope.
// Al cobrarlo aguanta un momento y se va despacio; al perderlo hay un apagón corto. Solo es luz: no toca lluvia, suelo mojado ni agarre.
export const STEPS = [3, 5, 10];
const NEON = [0, .4, 1, 1], SKY = [0, 0, .28, 1];   // cuánto se enciende y cuánto cambia el cielo en cada escalón
export const stepOf = m => { let k = 0; while (k < STEPS.length && m >= STEPS[k]) k++; return k; };

// cielo del ×10: magenta y violeta, con luz de sobra para leer las barras
export const PARTY = {
  sat: 1.2, con: .16, lift: .03, bloom: .32, sh: [.92, .84, 1.12], hi: [1.07, 1, 1], sun: [0xffa8d0, 1.7], rim: [0x50d8ff, .8], hemi: [0xd0a0f0, 0x4a2a7a, 1.5], fog: [0xb45a9c, 110, 580],
  sky: [[1, .5, .56], [.62, .24, .66], [.14, .07, .38], [1, .86, .7], [1, .5, .6]], cityGlow: [1, .35, .72], night: .5,
};

export function createComboCity({ onStep, onBlackout }) {
  const slow = matchMedia('(prefers-reduced-motion: reduce)');
  const C = { neon: 0, sky: 0, dark: 0, step: 0 }; let hold = 0, fall = .5, key = '';
  const go = (v, to, up, down) => v < to ? Math.min(to, v + up) : Math.max(to, v - down);
  // devuelve true si hay que repintar la luz. cap: tope del cielo (calidad baja)
  C.tick = (dt, mult, cap = 1) => {
    const k = stepOf(mult);
    if (k > C.step) onStep?.(k);
    C.step = k; hold = k ? 0 : Math.max(0, hold - dt);
    if (!hold) { if (k) fall = .5; const q = slow.matches ? .5 : 1; C.neon = go(C.neon, NEON[k], dt * 1.6 * q, dt * fall * 1.2); C.sky = go(C.sky, SKY[k] * cap, dt * .9 * q, dt * fall); }
    C.dark = Math.max(0, C.dark - dt / 1.1);
    const n = C.neon.toFixed(3) + C.sky.toFixed(3) + C.dark.toFixed(3); if (n === key) return false; key = n; return true;
  };
  C.bank = () => { if (C.step) { hold = 1.4; fall = .5; } C.step = 0; };
  C.lose = () => { if (C.step) { hold = 0; fall = 6; if (!slow.matches) C.dark = 1; onBlackout?.(); } C.step = 0; };
  C.reset = () => { C.neon = C.sky = C.dark = C.step = hold = 0; };
  Object.defineProperty(C, 'on', { get: () => C.neon > 0 || C.sky > 0 || C.dark > 0 });
  // calma del fondo (floor.js): 1 en reposo; el combo le devuelve el color y el apagón lo deja casi gris
  C.calm = () => 1 - .75 * Math.max(C.neon * .6, C.sky) + C.dark * .8;
  return C;
}
