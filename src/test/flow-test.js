// Drift Flip · Prueba de recorridos de la ciudad (?autotest=ciudad): un coche simulado recorre cada barra en los dos sentidos y cada rampa,
// a varias velocidades, y sigue unos segundos sin girar, girando a la izquierda y girando a la derecha. Es un fallo cuando ninguna de las tres
// salidas evita el choque, o cuando de frente se choca en el aire y tampoco se libra por uno de los lados (DISENO.md §4.5).
// El aeropuerto se cuenta aparte, para ver de un vistazo a qué mitad del mapa pertenece un fallo.
// Resultado en window.__autotest = { done, fallos, contramarcha, lista, aeropuerto: { fallos, contramarcha, lista } } y en la consola ([FLUJO]). Se carga aparte: no pesa en el juego.
import { LINK_Z1 } from '../city/city-grid.js';

const EXIT = 3;          // segundos que sigue el coche tras soltarse
const NEAR = 22;         // m rodados tras aterrizar que hacen falta para que un choque ya sea cosa del jugador
const LOST = 5;          // m/s perdidos en un fotograma: eso es un choque
const STEER = [null, 'KeyA', 'KeyD'];

export function createFlowTest({ K, getS, step, clearHitstop, placeAt, railAt, rails, surfs, boxes, reindex, PIECES }) {
  const keys = () => { for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']) K[k] = false; };
  const pieceAt = (x, z) => { const i = Math.round(x / 80), j = Math.round(z / 80); return PIECES.find(p => p.cell[0] === i && p.cell[1] === j); };
  const speed = () => Math.hypot(getS().vx, getS().vz);

  function put(x, y, z, yaw) {
    placeAt({ x, z, yaw, y });
    return Object.assign(getS(), { boost: 0, combo: null, sSm: 0, w: 0, spinK: 0, gvy: 0, turboT: 0, railCd: 0, lastRail: null });
  }

  // simula hasta T segundos; `free`: segundo a partir del cual se gira con `turn`. Devuelve null o el choque: { grave: 3 en el aire, 2 al poco de aterrizar }
  function run(T, turn, free) {
    const r0 = getS().grind?.r || null;
    let t = 0, prev = speed(), air = !getS().grounded, from = null, out = r0 ? null : 0;
    while (t < T) {
      const s = getS(), wasRail = s.grind;
      keys(); K.KeyW = true;
      if (s.grind) s.grind.bal *= .5;
      else if (turn && (r0 ? out !== null : t > free)) K[turn] = true;
      clearHitstop(); step(1 / 60); t += 1 / 60;
      const n = getS(), sp = speed();
      if (r0 && out === null && n.grind?.r !== r0) { out = t; T = Math.min(T, t + EXIT); }
      if (n.wall || (n.grind && n.grind.r !== r0 && out !== null)) return null;      // enlaza con un wallride o con otra barra: bien
      if (!n.grind && !wasRail && prev - sp > LOST) {
        if (t < .35 || sp >= 18) return null;                                         // arranque de la prueba o solo un roce
        const at = [n.x, n.y, n.z].map(v => Math.round(v));
        if (!from) return t > 1.2 ? null : { grave: 3, at };
        return from.air ? { grave: 3, at } : Math.hypot(n.x - from.x, n.z - from.z) < NEAR ? { grave: 2, at } : null;
      }
      const flying = !n.grounded && !n.grind;
      if (flying !== air || (wasRail && !n.grind)) from = { x: n.x, z: n.z, air: flying && n.y > .3 };
      air = flying; prev = sp;
    }
    return null;
  }

  function judge(start) {
    const [rect, izq, der] = STEER.map(start);
    if (!rect) return null;
    const sides = [izq, der].filter(Boolean).length;
    return sides === 2 || (rect.grave === 3 && sides) ? rect : null;
  }

  function* railRuns() {
    for (const r of rails) {
      if (r.closed || r.sky || r.own) continue;
      const a = railAt(r, 0), b = railAt(r, r.len), p = pieceAt((a.x + b.x) / 2, (a.z + b.z) / 2);
      const main = p && (b.x - a.x) * (p.din[0] + p.dout[0]) + (b.z - a.z) * (p.din[1] + p.dout[1]) < 0 ? -1 : 1;
      for (const dir of [1, -1]) for (const v of [18, 28]) {
        const hit = judge(turn => {
          const t0 = dir > 0 ? .5 : r.len - .5, q = railAt(r, t0), s = put(q.x, q.h - .25, q.z, Math.atan2(q.dx * dir, q.dz * dir));
          s.y = q.h - .25; s.grounded = false; s.vx = q.dx * dir * v; s.vz = q.dz * dir * v;
          s.combo = { pts: 0, names: [], items: [], n: 0, mult: 1, list: [] };
          s.grind = { r, dir, t: t0, spd: v, slide: false, side: 1, back: false, axle: 0, bal: 0, balV: 0, time: 0 };
          return run(40, turn);
        });
        yield hit && { tipo: 'barra', celda: p?.cell.join(), marcha: dir === main, desde: [a.x, a.z].map(Math.round).join(), hasta: [b.x, b.z].map(Math.round).join(), v, choca: hit.at.join() };
      }
    }
  }
  function* rampRuns() {
    for (const f of surfs) {
      if (f.k !== 'k' || !f.H) continue;
      const p = pieceAt(f.x + f.s * f.L / 2, f.z + f.c * f.L / 2), dot = p ? Math.max(f.s * p.din[0] + f.c * p.din[1], f.s * p.dout[0] + f.c * p.dout[1]) : 1;
      if (dot <= .1) continue;                                                        // rampas de bajada
      const back = f.b > 0 ? 2 : 14;
      for (const v of [18, 28, 38]) {
        const hit = judge(turn => {
          const s = put(f.x - f.s * back, (f.b || 0) + .6, f.z - f.c * back, Math.atan2(f.s, f.c));
          s.vx = f.s * v; s.vz = f.c * v; s.grounded = true;
          return run(EXIT + .2 + back / v, turn, (back + f.L) / v);
        });
        yield hit && { tipo: 'rampa', celda: p?.cell.join(), marcha: true, desde: [f.x, f.z].map(Math.round).join(), v, choca: hit.at.join() };
      }
    }
  }

  const found = new Map();
  let it = null;
  return {
    begin() {
      for (const list of [boxes, surfs, rails]) for (let i = list.length - 1; i >= 0; i--) if (list[i].dyn || list[i].moving) list.splice(i, 1);   // lo que se mueve no cuenta
      reindex();
      it = (function* () { yield* railRuns(); yield* rampRuns(); })();
    },
    frame() {   // a trozos, para no bloquear la página
      if (!it) return;
      for (const t0 = performance.now(); performance.now() - t0 < 45;) {
        const { value, done } = it.next();
        if (value) { const k = [value.tipo, value.desde, value.hasta, value.marcha].join('|'); if (!found.has(k)) found.set(k, value); }
        if (!done) continue;
        it = null;
        const count = q => { const lista = q.filter(f => f.marcha); return { fallos: lista.length, contramarcha: q.length - lista.length, lista, reves: q.filter(f => !f.marcha) }; };
        const all = [...found.values()], air = f => +f.desde.split(',')[1] > LINK_Z1, { lista, ...sum } = count(all.filter(f => !air(f)));
        for (const f of lista) console.log('[FLUJO]', JSON.stringify(f));
        window.__autotest = { done: true, ...sum, lista, aeropuerto: count(all.filter(air)) };
        return;
      }
    },
  };
}
