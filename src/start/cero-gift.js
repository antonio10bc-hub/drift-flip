// Drift Flip · los regalos de CERO (DISENO.md §30): al ganarle, tras el cartel, te habla y te da las proyecciones del taller y el modo dron. Si ya le habías ganado antes de que existieran, sale al volver a entrar.
import { S, RACE, LIVE } from '../game/state.js';
import { R3 } from '../input/pad.js';

const WAIT = 1.4, LATER = 5;   // s desde que se va el cartel · desde que entras, si ya le habías ganado
const SAY = [
  'ME HAS COGIDO. *DOS VECES*. NADIE HABÍA LLEGADO NI A LA PRIMERA.',
  'LA CIUDAD ES *TUYA*. Y YO NO SÉ PERDER, PERO SÉ HACER *REGALOS*.',
  'EL PRIMERO, EN EL TALLER: MIS *PROYECCIONES HOLOGRÁFICAS*. ELIGE UNA Y TU COCHE SE VERÁ COMO EL DE UN JEFE.',
  'EL SEGUNDO ES MÍO: EL *MODO DRON*. TUS *RUEDAS* SE SUELTAN, SE TUMBAN Y TE LEVANTAN. Y LLEVA TODOS LOS *MISILES* QUE QUIERAS.',
  'EN EL TALLER, EN *EXTRAS*, TIENES LAS PROYECCIONES Y OTROS *NUEVE DRONES*. PRUÉBALOS TODOS.',
  'LA CIUDAD SE ARREGLA SOLA, ASÍ QUE *NO TE CORTES*. LO QUE ROMPAS TAMBIÉN SUMA.',
  { key: 'DALE A LA *X*. Y MIRA LA CIUDAD DESDE DONDE LA VEO YO.', touch: 'TOCA EL *DRON*. Y MIRA LA CIUDAD DESDE DONDE LA VEO YO.', pad: 'PULSA *{b}*. Y MIRA LA CIUDAD DESDE DONDE LA VEO YO.' },
];

export function createCeroGift({ busy, color, METER }) {
  const cl = document.body.classList; let t = 0, seen = false;
  return {
    get t() { return t; },
    step(dt) {
      const R = LIVE.RIV; if (!R?.ceroDone || R.won.regalo === 1 || !LIVE.DFILM) return;
      if (busy.up()) { seen = true; t = 0; return; }   // el cartel de victoria
      if (busy.any() || !LIVE.running || RACE.on || LIVE.INI || LIVE.DFILM.busy || R.busy || LIVE.RETO?.on || S.leap || (!S.grounded && t > WAIT - .1 && t < 12)) return;
      if ((t += dt) < (seen ? WAIT : LATER)) return; t = 0;
      LIVE.DFILM.talk.start({ def: R.cero, color, lines: SAY, ask: { code: 'KeyX', sel: '#qk .dro, #tc .tx', next: { key: 'X', touch: 'DRON', pad: R3 } },
        line(i) { cl.toggle('gift', i >= 0); cl.toggle('gtal', i === 2 || i === 4); cl.toggle('gdro', i === 3 || i === SAY.length - 1); },
        done(ok) { R.gifted(); METER.track('zero_gifts', { dron: !!ok }); if (ok) LIVE.DRONE?.toggle(true); } });
    },
  };
}
