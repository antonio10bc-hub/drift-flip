// Drift Flip · el parque cerrado (DISENO.md §25): su muro holográfico no se cruza hasta correr contra CHISPA
import { S, LIVE } from '../game/state.js';

export function createParkFence({ mine, ZCOL, BARRIOS, COURSEFX, AU, pop, endDrift }) {
  // el parque está cerrado hasta que corres contra CHISPA. Quien ya conoce otro barrio lo tiene abierto
  const rookie = () => (!LIVE.RIV.won.n || !!LIVE.RIV.won.pend) && !LIVE.ZONES.some(z => z !== 'parque' && BARRIOS.has(z)), parkShut = () => mine() && rookie(); let shutT = 0;
  function parkFence(dt) {
    const r = LIVE.RIV.where('parque'); if (!r) return; const v = COURSEFX.fence(dt, parkShut(), S, { zone: 'parque', P: r.T.P, color: ZCOL.parque }); shutT -= dt; if (v < 4) return;
    S.trauma = Math.min(1, S.trauma + v / 25); AU.sfx('holoZap', S.x, S.y + 1, S.z); if (S.drifting) endDrift(false); if (shutT <= 0 && !LIVE.RIV.duel && !BARRIOS.title) { shutT = 2; pop('ANTES, CORRE CONTRA CHISPA', ZCOL.parque); }
  }

  return { rookie, parkShut, parkFence };
}
