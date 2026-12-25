// Drift Flip · Dónde se gana y se pierde el tiempo: lo que tardas en cada tercio de la pista, sumando las tres vueltas, contra lo que pide una medalla.
import { medalTimes } from './racers.js';
const START = 2;   // segundos que cuesta arrancar parado: van al primer sector

export const newSectors = () => ({ t: [0, 0, 0], at: 0 });
export function addSector(X, k, now) { X.t[k] += now - X.at; X.at = now; }   // now: segundos desde el ¡YA!

// qué parte de la vuelta es cada sector, según el perfil de velocidad del rival más rápido (en metros serían tres tercios, pero en unos se corre y en otros se gira)
function shares(R, riv) {
  if (R.secShare) return R.secShare;
  const rt = riv.list[0].route, T = R.T, n = R.cl.length, f = [0, 0, 0]; let j;
  for (let i = 0; i < rt.length; i++) {
    const a = rt[i], b = rt[(i + 1) % rt.length]; j = T.near(a.x, a.z, j);
    f[Math.min(2, Math.floor(((j - R.startS + n) % n) / n * 3))] += Math.hypot(b.x - a.x, b.z - a.z) / Math.max(8, rt.v[i]);
  }
  const s = f[0] + f[1] + f[2]; return R.secShare = f.map(v => v / s);
}
// segundos perdidos (+) o ganados (−) en cada sector frente al tiempo de la medalla m; sumados dan justo lo que te falta o te sobra
export function sectorGaps(X, m, RACE) { const goal = medalTimes(RACE.T)[m - 1] - START; return shares(RACE.R, RACE.riv).map((f, k) => X.t[k] - f * goal - (k ? 0 : START)); }
