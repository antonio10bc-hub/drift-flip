// Drift Flip · a qué medalla vas en plena carrera (DISENO.md §18.12): compara tu tiempo con el que llevaría cada medalla en ese mismo punto.
import { clamp } from '../core/math.js';

const START = 3;   // s desde el ¡YA! hasta cruzar la línea: la parrilla está 50 m por detrás y se sale parado

// clk: segundos de carrera · prog: metros desde la línea · total: metros de la carrera · mt: [oro, plata, bronce] · was: medalla que se enseñaba
// → { m: medalla a la que vas (0: ninguna), left: segundos que te sobran para conservarla, next: la siguiente mejor (0: ya es el oro), need: lo que te falta para ella }
export function medalPace(clk, prog, total, mt, was = 0) {
  const f = clamp(prog / total, 0, 1), left = mt.map(t => START + (t - START) * f - clk);
  let m = left.findIndex(v => v >= 0) + 1;
  if (was && m !== was && left[was - 1] > -.3 && (!m || was < m)) m = was;   // un pelo por debajo aún no la quita, para que no parpadee
  const next = m === 1 ? 0 : m ? m - 1 : 3;
  return { m, left: m ? Math.max(0, left[m - 1]) : 0, next, need: next ? Math.max(.1, -left[next - 1]) : 0 };
}
