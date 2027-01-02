// Drift Flip · Prueba de circuitos enteros (?autotest=circuitos[&zona=terminal]): un coche automático recorre cada circuito de zona de principio a
// fin, pieza a pieza y con las mismas reglas que el cronómetro (pasar por el centro y salir por el lado bueno). Primero prueba cada pieza
// por cinco carriles (mala: ninguno pasa; justa: solo uno) y luego da la vuelta entera del tirón (DISENO.md §3).
// Resultado en window.__autotest = { done, fallos, zonas: { terminal: { ok, tiempo, reintentos, malas, justas } } } y en la consola ([CIRCUITO]).
import { backPieces } from '../airport/air-arenas.js';
const V = 21, LANES = [0, 4.5, -4.5, 9, -9], STUCK = 3;

export function createCircuitTest({ K, getS, step, clearHitstop, placeAt, NAV, reindex, boxes, surfs, rails }) {
  const keys = () => { for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']) K[k] = false; };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // trazada de una pieza: recta o cuarto de vuelta de 32 m, a `lane` metros del eje
  function line(p, lane) {
    if (p.via) return p.via.map(([x, z], i, L) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = lane * .3; return [x + (b[1] - a[1]) / l * k, z - (b[0] - a[0]) / l * k]; });   // barrio sin piezas: su trazada (src/airport/air-arenas.js), con carriles más juntos
    const [ax, az] = p.din, [bx, bz] = p.dout, out = [], turn = Math.abs(ax * bx + az * bz) < .5;
    if (!turn) { for (let u = -32; u <= 40; u += 6) out.push([p.cx + ax * u + az * lane, p.cz + az * u - ax * lane]); return out; }
    const side = Math.sign(ax * bz - az * bx), ox = p.cx - ax * 32 + bx * 32, oz = p.cz - az * 32 + bz * 32, r = 32 + lane * (side < 0 ? 1 : -1);
    for (let k = 0; k <= 8; k++) { const t = k / 8 * Math.PI / 2; out.push([ox - bx * r * Math.cos(t) + ax * r * Math.sin(t), oz - bz * r * Math.cos(t) + az * r * Math.sin(t)]); }
    out.push([out.at(-1)[0] + bx * 8, out.at(-1)[1] + bz * 8]); return out;
  }
  const REC = /[?&]graba/.test(location.search); let log = null;   // &graba: guarda por dónde pasa el coche (recorridos de los rivales: scripts/graba-rutas.mjs)
  // conduce una pieza por un carril. Devuelve null si la completa, o dónde se quedó
  function* drive(p, lane, clock) {
    const L = line(p, lane); let i = 0, center = false, still = 0, best = 1e9, n = 0;
    for (;;) {
      const s = getS(), v = Math.hypot(s.vx, s.vz);
      while (i < L.length - 1 && (s.x - L[i][0]) * (L[i + 1][0] - L[i][0]) + (s.z - L[i][1]) * (L[i + 1][1] - L[i][1]) > 0) i++;
      const T = L[Math.min(L.length - 1, i + 1)], a = wrap(Math.atan2(T[0] - s.x, T[1] - s.z) - s.yaw);
      keys(); if (s.grind) s.grind.bal *= .5; else { K.KeyW = v < V * (Math.abs(a) > .6 ? .6 : 1); K.KeyA = a > .07; K.KeyD = a < -.07; if (v > V + 4 && s.grounded) K.KeyS = true; }
      clearHitstop(); step(1 / 60); clock.t += 1 / 60; if (++n % 240 === 0) yield;
      const q = getS(); if (log) log.push([q.x, q.y, q.z, q.grind ? 2 : q.grounded ? 0 : 1]); const dx = q.x - p.cx, dz = q.z - p.cz, u = dx * p.dout[0] + dz * p.dout[1], w = dx * p.dout[1] - dz * p.dout[0];
      if (Math.hypot(dx, dz) < (p.r ?? 18)) center = true;
      if (center && u > 22 && Math.abs(w) < 18) return null;
      const left = (L.length - i) * 6 + Math.hypot(T[0] - q.x, T[1] - q.z); if (left < best - 1) { best = left; still = 0; } else still += 1 / 60;
      if (still > STUCK) return [q.x, q.y, q.z].map(Math.round).join() + (center ? ' (pasado el centro)' : '');
    }
  }
  // un punto cada 2 m, en decímetros: [x, y, z, estado (0 suelo, 1 aire, 2 barra)] por pieza
  const pack = R => R.map(L => { const out = []; let a = null; for (const p of L) { if (a && Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]) < 2) continue; a = p; out.push([Math.round(p[0] * 10), Math.round(p[1] * 10), Math.round(p[2] * 10), p[3]]); } return out; });
  function* zone(z) {
    const ps = NAV.pieces.filter(p => p.zone === z && p.idx >= 0).sort((a, b) => a.idx - b.idx), justas = [], malas = [], good = [];
    for (const p of ps) {   // 1 · cada pieza, por cada carril
      const ok = [], bad = []; if (REC) { good.push(LANES); continue; } for (const l of LANES) { placeAt(p.entry); const r = yield* drive(p, l, { t: 0 }); r ? bad.push(l + '@' + r) : ok.push(l); yield; }
      good.push(ok); const f = { pieza: p.idx + 1, celda: p.cell.join(), carriles: ok.join(' '), choca: bad }; if (!ok.length) malas.push(f); else if (ok.length < 2) justas.push(f);
    }
    // 2 · la vuelta entera del tirón, sin parar entre piezas; si un carril no sale, se repite desde la entrada por otro (cuenta como reintento)
    if (REC) for (const p of backPieces(z, ps.length)) { ps.push(p); good.push(LANES); }   // la vuelta por la calle también se graba
    const clock = { t: 0 }, reintentos = [], ruta = []; placeAt(ps[0].entry);
    for (const p of ps) { const s0 = getS(), from = { x: s0.x, y: s0.y, z: s0.z, yaw: s0.yaw }, v0 = [s0.vx, s0.vz]; let k = 0; for (const l of [...good[p.idx], ...(REC ? LANES : []), null]) { if (l === null) { if (p.next) placeAt(p.next.entry); break; } log = REC ? [] : null; const r = yield* drive(p, l, clock); if (!r) { if (REC) ruta.push(log); break; } reintentos.push(p.idx + 1 + ':' + l + '@' + r); const go = REC && ++k < LANES.length; placeAt(go ? from : p.entry); if (go) { getS().vx = v0[0]; getS().vz = v0[1]; } } }
    return { ok: !malas.length, tiempo: +clock.t.toFixed(1), reintentos, malas, justas, ...(REC && { ruta: pack(ruta) }) };
  }
  let it = null; const zonas = {};
  return {
    begin() {
      for (const list of [boxes, surfs, rails]) for (let i = list.length - 1; i >= 0; i--) if (list[i].dyn || list[i].moving) list.splice(i, 1);   // lo que se mueve no cuenta
      reindex();
      const only = /[?&]zona=([\w-]+)/.exec(location.search)?.[1].split('-'), zs = NAV.zones.filter(z => !only || only.includes(z));
it = (function* () { for (const z of zs) { zonas[z] = yield* zone(z); console.log('[CIRCUITO]', z, JSON.stringify(zonas[z])); } })();
    },
    frame() { if (!it) return; for (const t0 = performance.now(); performance.now() - t0 < 45;) if (it.next().done) { it = null; keys(); window.__autotest = { done: true, fallos: Object.values(zonas).filter(z => !z.ok).length, zonas }; return; } },
  };
}
