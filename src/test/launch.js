// Drift Flip · qué prueba lanza ?autotest: la ciudad, los circuitos de zona, los duelos o las carreras.
import { S, K, LIVE } from '../game/state.js';
import { createFirstDuel } from './first-duel.js';

export function launchAutotest({ start, boxes, surfs, rails, reindex, railAt, RING, step, NAV, placeAt, nav, ATS, closeSel, arrive }) {
  if (/[?&]autotest/.test(location.search)) { closeSel(); LIVE.selFirst = false; LIVE.running = true; start.hidden = true;
    if (/autotest=ciudad/.test(location.search)) import('./flow-test.js').then(m => {   // recorridos de la ciudad en vez de carreras
      const FT = m.createFlowTest({ K, getS: () => S, step, clearHitstop: () => { LIVE.hitstop = 0; }, placeAt, railAt, rails, surfs, boxes, reindex, PIECES: LIVE.PIECES });
      FT.begin(); ATS.frame = FT.frame; ATS.run = true;
    });
    else if (/autotest=circuitos/.test(location.search)) import('./circuit-test.js').then(m => {   // circuitos de zona enteros
      const CT = m.createCircuitTest({ K, getS: () => S, step: dt => { step(dt); LIVE.teleported = false; }, clearHitstop: () => { LIVE.hitstop = 0; }, placeAt, NAV, reindex, boxes, surfs, rails }); CT.begin(); ATS.frame = CT.frame; ATS.run = true;
    });
    else if (/autotest=duelos/.test(location.search)) import('./duel-test.js').then(m => {   // duelos con los rivales de la ciudad
      const DT2 = m.createDuelTest({ K, getS: () => S, step: dt => { step(dt); nav(dt); LIVE.teleported = false; }, clearHitstop: () => { LIVE.hitstop = 0; }, placeAt, RIV: LIVE.RIV, RETO: LIVE.RETO, reindex, boxes, surfs, rails, ring: RING, railAt }); DT2.begin(); ATS.frame = DT2.frame; ATS.run = true;
    });
    else { if (/[?&]atajos/.test(location.search)) ATS.q.push(createFirstDuel({ K, getS: () => S, arrive, step: dt => { step(dt); LIVE.teleported = false; }, clearHitstop: () => { LIVE.hitstop = 0; }, RIV: LIVE.RIV })); ATS.begin(); }
  }
}
