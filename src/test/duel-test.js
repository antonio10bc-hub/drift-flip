// Drift Flip · Prueba de los duelos (?autotest=duelos[&zona=parque-centro][&v=24]): un piloto automático reta a cada rival dándole de frente y corre
// por su recorrido a `v` m/s como mucho. Mide que el duelo empieza, que acaba, quién gana y que el rival no da saltos raros (DISENO.md §20).
// Resultado en window.__autotest = { done, fallos, zonas: { parque: { fin, t, pasos, dif, salto } }, extra }.
const DT = 1 / 60;
export function createDuelTest({ K, getS, step, clearHitstop, placeAt, RIV, RETO, reindex, boxes, surfs, rails, ring, railAt }) {
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), keys = () => { for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']) K[k] = false; };
  const Q = new URLSearchParams(location.search), V = +Q.get('v') || 24, only = Q.get('zona')?.split('-');
  const tick = drive => { keys(); drive?.(getS()); clearHitstop(); step(DT); RIV.step(DT, getS(), RETO.quiet); RETO.step(DT, getS()); };
  const aim = (x, z, v) => s => { const a = wrap(Math.atan2(x - s.x, z - s.z) - s.yaw), sp = Math.hypot(s.vx, s.vz); if (s.grind) { s.grind.bal *= .5; return; } K.KeyW = sp < v * (Math.abs(a) > .6 ? .5 : 1); K.KeyA = a > .06; K.KeyD = a < -.06; if (sp > v + 4 && s.grounded) K.KeyS = true; };
  function* ram(r) {   // a por él, de frente
    tick();
    for (let i = 0; i < 1200 && !(r.st === 0 && Math.abs(r.slope || 0) < .05 && r.cd <= 0); i++) tick();
    placeAt({ x: r.x + Math.sin(r.h) * 14, z: r.z_ + Math.cos(r.h) * 14, y: r.y + .3, yaw: r.h + Math.PI });
    for (let i = 0; i < 90 && !RIV.duel; i++) { const s = getS(), a = Math.atan2(r.x - s.x, r.z_ - s.z); s.yaw = a; s.vx = Math.sin(a) * 18; s.vz = Math.cos(a) * 18; tick(); } yield; return !!RIV.duel;
  }
  function* zone(r) {
    placeAt({ x: r.x + 60, z: r.z_, y: r.y, yaw: 0 }); tick(); let ok = false; for (let k = 0; k < 4 && !ok; k++) { getS().grind = null; ok = yield* ram(r); } if (!ok) { const s = getS(); return { fin: 'no empieza', dato: { yo: [s.x, s.y, s.z].map(Math.round), el: [r.x, r.y, r.z_].map(Math.round), modo: r.mode, st: r.st, caza: RIV.hunt?.r.z, cd: r.cd, vy: s.vy, muro: !!s.wall, barra: !!s.grind } }; }
    const T = r.T, d = RIV.duel, n = T.P.length; let i = 0, bd = 1e9, salto = 0, still = 0, lx = 0, lz = 0, lento = 0, rojo = 0, resets = 0; const s0 = getS(); for (let k = 0; k < n; k++) { const e = Math.hypot(T.P[k][0] - s0.x, T.P[k][2] - s0.z); if (e < bd) { bd = e; i = k; } }
    const w0 = { ...RIV.won };
    for (let f = 1; RIV.duel; f++) {
      const x = r.x, z = r.z_, y = r.y, rs = r.s;
      tick(s => { for (let k = 0; k < 12; k++) { const p = T.P[(i + 1) % n]; if (Math.hypot(p[0] - s.x, p[2] - s.z) < 9) i = (i + 1) % n; else break; } aim(T.P[(i + 1) % n][0], T.P[(i + 1) % n][2], V)(s); });
      if (RIV.duel) { salto = Math.max(salto, Math.hypot(r.x - x, r.y - y, r.z_ - z)); if (r.v < 6 && d.t > 2) lento += DT; if (RIV.bad) rojo += DT; } else d.rs = rs;
      const s = getS(); if (f % 60 === 0) { if (Math.hypot(s.x - lx, s.z - lz) < 3) still++; else still = 0; lx = s.x; lz = s.z; if (still > 2 && RIV.duel) { still = 0; resets++; const p = T.P[(i + 6) % n], q = T.P[(i + 8) % n]; i = (i + 6) % n; placeAt({ x: p[0], y: p[1] + .3, z: p[2], yaw: Math.atan2(q[0] - p[0], q[2] - p[2]) }); } }
      if (f % 240 === 0) yield; if (f > 9000) return { fin: 'no acaba' };
    }
    const g = d.g === d.gates.length;
    return { fin: RIV.last, t: +d.t.toFixed(1), pasos: d.g + '/' + d.gates.length, dif: Math.round(d.me - d.rs), largo: Math.round(d.ss.at(-1) - d.s0), salto: +salto.toFixed(2), lento: +lento.toFixed(1), rojo: +rojo.toFixed(1), resets, v: +((d.rs - d.s0) / d.t).toFixed(1), marcado: (RIV.won[r.z] === 1) === (g || w0[r.z] === 1), ...(RIV.last === 'anulado' && { donde: [getS().x, getS().y, getS().z].map(Math.round) }) };
  }
  function* extra() {
    const o = {}, r = RIV.list.find(q => q.z === 'parque');
    if (yield* ram(r)) { placeAt({ x: 0, z: 300, y: 1, yaw: 0 }); for (let i = 0; i < 400; i++) tick(); o.anula = !RIV.duel; } yield;
    for (const z in RIV.won) delete RIV.won[z];   // jugador nuevo: CHISPA tiene que venir a por él
    { const a = r.T.P[52], b = r.T.P[56]; placeAt({ x: a[0], y: a[1] + .5, z: a[2], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) }); } let i = 4, saw = 0;   // da vueltas entre la segunda zona y la tercera, lejos de donde él espera
    for (let f = 0; f < 5400 && !RIV.duel; f++) { const P = r.T.P, Z = P.slice(52, 115), q = () => Z[i % Z.length]; tick(s => { while (Math.hypot(q()[0] - s.x, q()[2] - s.z) < 9) i++; aim(q()[0], q()[2], 14)(s); }); if (RIV.hunt) saw ||= f / 60; if (f % 240 === 0) yield; if (RIV.duel) o.caza = { sale: +saw.toFixed(1), golpe: +(f / 60).toFixed(1), quien: RIV.duel.r.z }; }
    o.caza ||= { no: true, sale: saw }; RIV.cancel(); yield;
    for (const q of RIV.list) RIV.won[q.z] = 1; RIV.won.n = 20; o.cero = {};
    for (const modo of ['mantener', 'trucos']) {   // sin trucos no se le alcanza; con acelerones, sí
      for (let f = 0; f < 800; f++) tick(); const p = railAt(ring, 60); placeAt({ x: p.x, z: p.z, y: p.h + 1, yaw: Math.atan2(p.dx, p.dz) }); const s = getS(); Object.assign(s, { y: p.h + .2, grounded: false, vx: p.dx * 22, vz: p.dz * 22, vy: -1, railCd: 0 });
      let t = 0, fase = 0, esc = {}; RIV.won.cero = RIV.won.f2 = 0; for (let f = 0; f < 60 * 190; f++) { tick(c => { K.KeyW = true; if (c.grind) { c.grind.bal = c.grind.balV = 0; if (modo === 'trucos' && f % 300 === 299) c.grind.spd = Math.min(125, c.grind.spd + 15); } }); if (RIV.ring) { t = RIV.ring.t; fase = RIV.ring.i + 1; esc[fase] = RIV.ring.esc; } if (t && !RIV.ring) break; if (f % 240 === 0) yield; }
      o.cero[modo] = { fase, esc, t: +t.toFixed(1), alcanzado: RIV.won.cero === 1 };
    }
    return o;
  }
  function* reto(i, day) {   // el reto de un día, desde la salida, a 24 m/s como mucho (&v=): cuánto tarda y si gana al fantasma
    RETO.test(day); const C = RETO.course, T = C.T, n = T.P.length; RETO.go(getS()); let k = 0, bd = 1e9, lx = 0, lz = 0, still = 0, resets = 0, t = 0, last; const hold = T.closed ? null : Math.round(Math.abs(T.hold - C.s0)); for (let j = 0; j < n; j++) { const e = Math.abs(T.s[j] - C.s0); if (e < bd) { bd = e; k = j; } }
    const b0 = RETO.data.best;
    for (let f = 1; RETO.on && f < 9000; f++) {
      t = RETO.run.t; { const s = getS(), g = C.gates[RETO.run.g]; last = [RETO.run.g, Math.round(s.x), Math.round(s.y), Math.round(s.z), 'paso', Math.round(g.cx), Math.round(g.cz), s.grind ? 'barra' + Math.round(s.grind.spd) : '']; } tick(s => { for (let q = 0; q < 12; q++) { const p = T.P[(k + 1) % n]; if (Math.hypot(p[0] - s.x, p[2] - s.z) < 9) k = (k + 1) % n; else break; } aim(T.P[(k + 1) % n][0], T.P[(k + 1) % n][2], V)(s); });
      const s = getS(); if (f % 60 === 0) { if (Math.hypot(s.x - lx, s.z - lz) < 3) still++; else still = 0; lx = s.x; lz = s.z; if (still > 2) { still = 0; resets++; k = (k + 6) % n; const p = T.P[k], q = T.P[(k + 2) % n]; placeAt({ x: p[0], y: p[1] + .3, z: p[2], yaw: Math.atan2(q[0] - p[0], q[2] - p[2]) }); } }
      if (f % 240 === 0) yield;
    }
    const D = RETO.data; return { zona: C.z, largo: Math.round(C.len), hold, meta: +C.t.toFixed(1), t: +t.toFixed(1), resets, pasos: C.gates.length, dbg: last, fin: D.best === b0 ? 'sin marca' : D.last === day ? 'gana' : 'pierde', racha: D.racha || 0, kb: +((D.g?.length || 0) * 4.5 / 1000).toFixed(0) };
  }
  function* retos() { const o = {}, [a, b] = (Q.get('dias') || '0-14').split('-'); for (let i = +a; i < +b; i++) { o['d' + i] = yield* reto(i, 14 * 1500 + i); yield; } return o; }
  let it = null; const zonas = {}; let ex = null;
  return {
    begin() {
      for (const l of [boxes, surfs, rails]) for (let i = l.length - 1; i >= 0; i--) if (l[i].dyn || l[i].moving) l.splice(i, 1); reindex();
      it = (function* () { for (const r of RIV.list) if (!only || only.includes(r.z)) { zonas[r.z] = yield* zone(r); console.log('[DUELO]', r.z, JSON.stringify(zonas[r.z])); } if (only?.includes('reto')) ex = yield* retos(); else if (!only || only.includes('extra')) ex = yield* extra(); })();
    },
    frame() { if (!it) return; for (const t0 = performance.now(); performance.now() - t0 < 45;) if (it.next().done) { it = null; keys(); window.__autotest = { done: true, fallos: Object.values(zonas).filter(z => /no /.test(z.fin) || !z.marcado || z.salto > 2.5).length, zonas, extra: ex }; return; } },
  };
}
