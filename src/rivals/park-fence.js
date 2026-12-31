// Drift Flip · el parque cerrado (DISENO.md §25): su muro holográfico no se cruza hasta ganar a CHISPA
import { S, LIVE } from '../game/state.js';

export function createParkFence({ mine, ZCOL, BARRIOS, COURSEFX, AU, pop, endDrift, placeAt, tour }) {
  // el parque está cerrado hasta que ganas a CHISPA: perder o anular el duelo no lo abre. Quien ya conoce otro barrio lo tiene abierto
  const rookie = () => !LIVE.RIV.count() && !LIVE.ZONES.some(z => z !== 'parque' && BARRIOS.has(z)), parkShut = () => mine() && (rookie() || tour().wall); let shutT = 0, out = 0;
  function parkFence(dt) {
    const r = LIVE.RIV.where('parque'); if (!r) return; const v = COURSEFX.fence(dt, parkShut(), S, { zone: 'parque', P: r.T.P, color: ZCOL.parque }); shutT -= dt;
    out = COURSEFX.out && rookie() && !LIVE.RETO.on && !LIVE.DFILM?.on ? out + dt : 0;   // el reto del día te ha llevado a otro barrio: al acabar, de vuelta con CHISPA
    if (out > 4) { out = 0; placeAt(LIVE.RIV.meet('parque', LIVE.ZFIRST.parque.entry, LIVE.RETO.mark())); return pop('ANTES, GANA A CHISPA', ZCOL.parque); }
    if (v < 4) return;
    S.trauma = Math.min(1, S.trauma + v / 25); AU.sfx('holoZap', S.x, S.y + 1, S.z); if (S.drifting) endDrift(false); if (shutT <= 0 && rookie() && !LIVE.RIV.duel && !BARRIOS.title) { shutT = 2; pop('ANTES, GANA A CHISPA', ZCOL.parque); }
  }

  return { rookie, parkShut, parkFence };
}
