// Drift Flip · Calidad del dibujo. Tres niveles: 0 alta (el aspecto de siempre), 1 media y 2 baja. En automático mide los fotogramas mientras
// se juega: si el aparato no llega, baja un nivel; si bajar no sirve (el tope lo pone la pantalla o el ahorro de batería), lo deshace; si
// sobra tiempo un buen rato, vuelve a subir. Solo cambia cómo se dibuja, nunca la física ni el mapa.
// ?calidad=0|1|2 lo fija (para probar) · AJUSTES > ESTILO lo elige el jugador (0 auto, 1 alta, 2 media, 3 baja)
import { LOD } from '../core/boxes.js';

//               líneas (ordenador, táctil) · tamaño mínimo de caja en píxeles · muestras de brillo que se quitan (0-2) · pasos del reflejo
const LEVELS = [{ lines: [720, 480], px: .7, lite: 0 }, { lines: [540, 400], px: 1.2, lite: 1 }, { lines: [400, 320], px: 2, lite: 2 }];
const SLOW = 1 / 42, FAST = 1 / 56, WIN = 1.5;   // segundos por fotograma por debajo y por encima de los que se cambia; ventana de medida

export function createQuality({ touch, post, setLines }) {
  const forced = new URLSearchParams(location.search).get('calidad');
  const weak = touch && ((navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4);
  const Q = { level: 0, auto: true, set, choose, tick };
  let sum = 0, n = 0, bad = 0, good = 0, hold = 3, trial = null, lock = false, upWait = 20;
  function set(l) {
    Q.level = l = Math.max(0, Math.min(2, l)); const L = LEVELS[l];
    LOD.px = L.px; post.uniforms.uLite.value = L.lite; post.uniforms.uSteps.value = touch || l ? 8 : 16; setLines(L.lines[touch ? 1 : 0]);
    sum = n = bad = good = 0; hold = 1.5;   // tras un cambio, un respiro antes de volver a medir
  }
  // mode: 0 automática · 1-3 fija
  function choose(mode) { Q.auto = !mode && forced === null; trial = null; lock = false; set(forced !== null ? +forced || 0 : mode ? mode - 1 : weak ? 1 : 0); }
  // dt: segundos reales desde el fotograma anterior · on: se está jugando (ni menús, ni pausa, ni pestaña de fondo)
  function tick(dt, on) {
    if (!Q.auto) return;
    if (!on || dt > .4) { sum = n = 0; hold = Math.max(hold, 1); return; }
    if (hold > 0) { hold -= dt; return; }
    sum += dt; n++; if (sum < WIN) return;
    const f = sum / n; sum = n = 0;
    if (trial) {   // ¿ha servido bajar?
      if (f > trial.f * .93) { lock = true; const l = trial.from; trial = null; set(l); return; }
      trial = null;
    }
    bad = f > SLOW ? bad + 1 : 0; good = f < FAST ? good + WIN : 0;
    if (bad >= 2 && Q.level < 2 && !lock) { const from = Q.level; upWait *= 2; set(from + 1); trial = { f, from }; }
    else if (good >= upWait && Q.level > 0) set(Q.level - 1);
  }
  return Q;
}
