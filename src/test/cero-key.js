// Drift Flip · TECLA 0 (también la del teclado numérico), solo en localhost: te sube a la barra de CERO ya deslizándote, con él desbloqueado. Si ya le ganaste la primera fase, a La Gran Vuelta.
// Después, ESC en cualquier momento del duelo: ya le has ganado (cartel, diálogo y regalos, como la primera vez).
import { LOCK } from '../input/keys.js';
import { S, RACE, LIVE } from '../game/state.js';

export function createCeroKey({ RING, rails, railAt, placeAt }) {
  let test = false;
  LOCK.push(e => {
    if (!test || e.code !== 'Escape' || e.repeat || !LIVE.running || ['map', 'set', 'garage'].some(i => !document.getElementById(i).hidden) || LIVE.PHOTO?.ph) return false;
    test = false; if (!LIVE.DFILM?.fin.on && !LIVE.RIV.ring && !S.grind) return false; localStorage.removeItem('driftflip.vuelo'); LIVE.RIV.winCero(); return true;
  });
  addEventListener('keydown', e => {
    const R = LIVE.RIV; if (e.code !== 'Digit0' && e.code !== 'Numpad0' || e.repeat || e.target.tagName === 'INPUT' || !LIVE.running || RACE.on || S.grind || LIVE.DFILM?.on || R.busy) return;
    R.won.lib = 1; test = true; const r = R.won.f2 === 1 ? rails.find(q => q.vuelta) : RING, t = 60, spd = 28, q = railAt(r, t), yaw = Math.atan2(q.dx, q.dz); placeAt({ x: q.x, z: q.z, y: q.h + 1, yaw });
    Object.assign(S, { y: q.h - .25, camRef: q.h, grounded: false, vx: Math.sin(yaw) * spd, vz: Math.cos(yaw) * spd, vy: 0, grind: { r, dir: 1, t, spd, slide: false, side: 1, back: false, axle: 0, bal: 0, balV: 0, time: 0 } });
  });
}
