// Drift Flip · El primer duelo (DISENO.md §25): llega a la ciudad como al terminar la primera partida y choca con CHISPA, que tiene que aceptar el reto. Si no, un
// jugador nuevo no puede salir del parque. Va con los atajos (?autotest&atajos), que scripts/check.sh pasa antes de cada publicación; si falla, console.error lo tumba.
const DT = 1 / 60, MAX = 10;   // s que tiene para llegar hasta él y chocar

export function createFirstDuel({ K, getS, arrive, step, clearHitstop, RIV }) {
  let r = null, f = 0;
  return {
    init() { arrive(); r = RIV.list.find(q => q.z === 'parque'); },
    step() {
      const s = getS(), a = Math.atan2(r.x - s.x, r.z_ - s.z) - s.yaw, e = Math.atan2(Math.sin(a), Math.cos(a)); for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']) K[k] = false;
      K.KeyW = true; K.KeyA = e > .04; K.KeyD = e < -.04; clearHitstop(); step(DT); RIV.step(DT, getS(), null);
      const ok = RIV.duel?.r === r; if (!ok && ++f < MAX / DT) return false;
      for (const k in K) K[k] = false; const t = +(f * DT).toFixed(1); window.__primerDuelo = { ok, t };
      if (ok) console.log('[PRIMER DUELO]', t + ' s'); else console.error(`Primer duelo: ${MAX} s yendo a por CHISPA y no empieza (a ${Math.hypot(r.x - s.x, r.z_ - s.z).toFixed(1)} m)`);
      RIV.cancel(); return true;
    },
  };
}
