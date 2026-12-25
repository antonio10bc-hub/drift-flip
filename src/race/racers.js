// Drift Flip · los nueve rivales de carrera: su línea, su carácter, la parrilla y los tiempos de las medallas.
import * as THREE from 'three';
import { rig } from '../core/rig.js';
import { TAU, clamp, angDiff, smooth, rnd } from '../core/math.js';
import { G } from '../game/constants.js';
import { finalize, resample, lat } from './track.js';

// ---------- rivales: siguen una línea de carrera propia (carril + elementos que toman) ----------
// cada rival tiene su carácter: CHISPA toma todos los saltos y siempre hace truco, NEÓN grinda todas las barras,
// BRASA te busca para empujarte y MENTA lleva la línea limpia (solo lo obligatorio y poco más)
// nombres de los rivales en cada copa de clase (mismo carácter que en la libre: salta, grinda, agresivo y limpio)
const CUP_NAMES = {
  truck: ['BULLDOZER', 'DIÉSEL', 'TRONCO', 'BARRO', 'MARTILLO', 'EL OSO', 'GASOIL', 'ARMARIO', 'YUNQUE'],
  clasico: ['GOMINA', 'CROMO', 'LA ABUELA', 'DOMINGO', 'GUATEQUE', 'PATILLAS', 'TUPÉ', 'BETÚN', 'EL VERMÚ'],
  rarezas: ['TURBOBÚS', 'SALCHICHA', 'ORUGA', 'MANGUERA', 'CHURRERO', 'PEPINILLO', 'TOSTADORA', 'BIGOTES', 'PATATA'],
};
export const RIVALS = [
  { name: 'CHISPA', col: '#ff8a30', lane: -1.5, vmax: 42.5, take: 'kick' },
  { name: 'NEÓN', col: '#8ad8f0', lane: 1.5, vmax: 43.5, take: 'rail' },
  { name: 'BRASA', col: '#d83a4a', lane: 4, vmax: 42, aggr: true },
  { name: 'MENTA', col: '#5ad06a', lane: 0, vmax: 44, clean: true },
  // el pelotón: cada uno por su carril y con ritmos escalonados, para que la fila se estire y haya siempre alguien a quien pasar
  { name: 'RAYO', col: '#f2c230', lane: 3, vmax: 43, take: 'rail' },
  { name: 'CICLÓN', col: '#b06ae8', lane: -4, vmax: 42.5, take: 'kick' },
  { name: 'COBRA', col: '#4a7af0', lane: 5, vmax: 41.5 },
  { name: 'TITÁN', col: '#f4f4e8', lane: -3, vmax: 41, clean: true },
  { name: 'PÍXEL', col: '#f078c0', lane: 2.2, vmax: 40.5 },
];
export const N_RIVALS = RIVALS.length;
// parrilla en zigzag, dos columnas: puesto i (0 = primero) a gridBack metros por detrás de la meta y gridSide de lado. Los 10 caben en los 50 m
// sin elementos que hay antes de la meta (mark, en buildRace); el jugador ocupa el último puesto
export const gridBack = i => Math.round(7 + i * 4.5), gridSide = i => i % 2 ? -3 : 3;
// medallas (DISENO.md §18.12): el oro de cada circuito (def.gold) se mide con el piloto automático (?autotest): hay que ganarle un 7 %,
// o sea, usar turbo, trucos o el atajo. Plata y bronce, un 8 % y un 20 % más que el oro. Sin def.gold, se estima por el trazado
export function medalTimes(TR, laps = 3) {
  const gd = TR.def.gold; if (gd) return [gd, Math.round(gd * 10.8) / 10, Math.round(gd * 12) / 10];
  const CL = TR.CL, n = CL.length, v = new Float32Array(n), ds = TR.L / n;
  for (let i = 0; i < n; i++) v[i] = Math.min(41, Math.sqrt(42 / Math.max(1e-4, Math.abs(CL[i].k))));
  for (let pass = 0; pass < 2; pass++) { for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % n] ** 2 + 2 * 26 * ds)); for (let i = 0; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[(i - 1 + n) % n] ** 2 + 2 * 18 * ds)); }
  let t = 0; for (let i = 0; i < n; i++) t += ds / v[i];
  const g = Math.round((t * laps + 3) * 10) / 10;
  return [g, Math.round(g * 10.8) / 10, Math.round(g * 11.8) / 10];
}

function buildRoute(R, def, k, railAt) {
  const TR = R.T, CL = TR.CL;
  const base = CL.map(p => { const [lx, lz] = lat(p); return { x: p.x + lx * def.lane, z: p.z + lz * def.lane, cs: p.s }; });
  const segs = [];
  const sOf = (x, z) => CL[TR.near(x, z)].s;
  const railPts = r => { const out = []; for (let t = 0; t <= r.len; t += 1) { const q = railAt(r, t); out.push({ x: q.x, z: q.z, rail: r, t, f: true }); } const q = railAt(r, r.len); out.push({ x: q.x, z: q.z, rail: r, t: r.len, f: true }); return out; };
  const kickPts = (kk, uMax = kk.L + 26) => { const fx = Math.sin(kk.yaw), fz = Math.cos(kk.yaw), out = []; for (let u = -14; u <= uMax; u += 2) out.push({ x: kk.x + fx * u, z: kk.z + fz * u, f: true, fast: true }); return out; };
  const cand = [];
  R.feats.forEach((f, j) => {   // uno sí y otro no (alternando entre rivales), salvo su carácter; los obligatorios (saltos sobre huecos), todos
    let take = f.all || (j + k) % 2 === 0;
    if (!f.all && def.take === 'rail' && f.rails && !f.pts) take = true;
    if (!f.all && def.take === 'kick' && (f.x !== undefined || f.kick)) take = true;
    if (!f.all && def.clean) take = j % 3 === 0;
    if (!take) return;
    let pts = [];
    if (f.pts) pts = f.pts.map(([x, z, fast]) => ({ x, z, f: true, fast: !!fast }));
    else {
      if (f.kick) pts.push(...kickPts(f.kick, f.kick.L + 4));
      if (f.x !== undefined) pts.push(...kickPts(f));
      if (f.rails) f.rails.forEach(r => pts.push(...railPts(r)));
    }
    cand.push({ a: sOf(pts[0].x, pts[0].z) - 35, b: sOf(pts.at(-1).x, pts.at(-1).z) + 30, pts, all: f.all });
  });
  // dos elementos que se pisan: se queda el obligatorio o el primero (si no, la línea volvería hacia atrás)
  cand.sort((p, q) => p.a - q.a);
  for (const g of cand) { const prev = segs.at(-1); if (prev && g.a <= prev.b) { if (g.all && !prev.all) segs[segs.length - 1] = g; continue; } segs.push(g); }
  const route = []; const inSeg = s => segs.find(g => s >= g.a && s <= g.b);
  for (let i = 0; i < base.length; i++) {
    const g = inSeg(base[i].cs);
    if (!g) { route.push(base[i]); continue; }
    if (!g.done) { g.done = true; route.push(...g.pts.map(p => ({ ...p }))); }
  }
  for (let it = 0; it < 30; it++) {   // suavizado de los empalmes (los elementos quedan fijos)
    const cp = route.map(p => ({ x: p.x, z: p.z }));
    for (let i = 0; i < route.length; i++) if (!route[i].f) { const a = cp[(i - 1 + route.length) % route.length], b = cp[(i + 1) % route.length]; route[i].x = (a.x + b.x + cp[i].x * 2) / 4; route[i].z = (a.z + b.z + cp[i].z * 2) / 4; }
  }
  const rs = finalize(resample(route, 1));
  const n = rs.length, v = new Float32Array(n), rk = R.def.rivalK ?? 1, vm = def.vmax * rk;   // rivalK: más ritmo en los circuitos donde el coche gana mucho (bajadas, rectas largas)   // perfil de velocidad: curvas (aceleración lateral máx.), frenada hacia atrás
  for (let i = 0; i < n; i++) { const p = rs[i]; v[i] = Math.min(vm, Math.sqrt(46 * rk * rk / Math.max(1e-4, Math.abs(p.k)))); if (p.rail) v[i] = clamp(v[i], 33, 38); if (p.fast) v[i] = Math.max(v[i], 34); }
  for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * 26)); }
  rs.v = v; return rs;
}

export function makeRivals(R, H) {
  const { group, makeCar, part, groundH, railAt, spawn, dust, sfx } = H;
  const list = [], used = new Set(), TR = R.T;
  RIVALS.forEach((def, i) => {
    const C = makeCar(part, { persist: false });
    for (let k = 0; k < 30; k++) { C.random(true); if (!used.has(C.cfg.pintura)) break; } used.add(C.cfg.pintura);
    C.car.userData.dyn = true; group.add(C.car);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.7), new THREE.MeshBasicMaterial({ color: 0x0f0f1b, transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 })); sh.rotation.x = -Math.PI / 2; sh.userData.dyn = true; group.add(sh);
    const route = buildRoute(R, def, i, railAt);
    list.push({ rig: rig([C.car]), def, name: def.name, C, sh, route, colN: parseInt(def.col.slice(1), 16), boost: 0, s: 0, s0: 0, p0: 0, v: 0, y: 0, vy: 0, gvy: 0, air: false, rail: false, off: 0, offV: 0, yaw: 0, drift: 0, trick: null, cd: 0, x: 0, z: 0, vx: 0, vz: 0 });
  });
  const at = (r, s) => { const rt = r.route, n = rt.length, f = ((s % rt.L) + rt.L) % rt.L, i = Math.min(n - 1, Math.floor(f / rt.L * n)), a = rt[i], b = rt[(i + 1) % n], t = clamp(f / rt.L * n - i, 0, 1); return { a, b, t, i }; };
  function place(r) { const { a, b, t } = at(r, r.s); r.x = a.x + (b.x - a.x) * t; r.z = a.z + (b.z - a.z) * t; r.y = groundH(r.x, r.z, R.cl[TR.near(r.x, r.z)].y + 2); r.yaw = a.h; r.air = r.rail = false; r.vy = r.gvy = 0; r.trick = null; r.off = r.offV = 0; r.drift = 0; }
  // parrilla: cada rival en su puesto; al arrancar pasa poco a poco de su columna (g0) a su carril
  function grid() {
    list.forEach((r, i) => {
      const back = gridBack(i), q = R.cl[((TR.startS - back) % TR.N + TR.N) % TR.N], rt = r.route;
      let bi = 0, bd = 1e18; for (let j = 0; j < rt.length; j++) { const d = (rt[j].x - q.x) ** 2 + (rt[j].z - q.z) ** 2; if (d < bd) { bd = d; bi = j; } }
      r.s = r.s0 = rt[bi].s; r.p0 = -back; r.v = 0; r.boost = 0; r.leap = null; r.lpTry = null; place(r);
      const [lx, lz] = lat(q); r.g0 = r.off = clamp(gridSide(i) - (r.x - q.x) * lx - (r.z - q.z) * lz, -4.5, 4.5); r.x += lx * r.off; r.z += lz * r.off; show(r);
    });
    R.leapCtl?.reset();
  }
  // progreso en metros de pista desde la salida (para la clasificación)
  const prog = r => r.p0 + (r.s - r.s0) * R.L / r.route.L;
  const TRICKS = [{ roll: 1 }, { roll: -1 }, { pitch: -1 }, { pitch: 1 }, { yaw: 1 }, { yaw: -1 }, { roll: 1, yaw: 1 }];
  function show(r) { const C = r.C; C.car.position.set(r.x, r.y, r.z); C.car.rotation.y = r.yaw; C.tilt.rotation.set(0, 0, 0); r.sh.position.set(r.x, r.y + .06, r.z); r.sh.rotation.z = r.yaw; }

  // me: { x, z, p (progreso del jugador), on (carrera en marcha) }
  function update(dt, me) {
    for (const r of list) {
      if (R.leapCtl && R.leapCtl.rival(r, dt, me)) continue;   // salto de fe (src/race/leap.js): mientras dura, lo mueve él
      const fx = !me || Math.hypot(me.x - r.x, me.z - r.z) < 110;   // lejos no suelta partículas: con 9 rivales llenarían el cupo
      const rt = r.route; r.cd = Math.max(0, r.cd - dt); r.boost = Math.max(0, (r.boost || 0) - dt);
      let { a, b, t, i } = at(r, r.s);
      // goma elástica suave: el que va detrás del jugador aprieta (hasta +13 %), el que va delante afloja (hasta −7 %); así la escalera siempre está viva
      const gap = me && me.on ? prog(r) - me.p : 0, rb = 1 + clamp(-gap / 260, -.07, .13);
      const vt = rt.v[i] * rb + (r.boost > 0 ? 8 : 0);
      r.v += clamp(vt - r.v, -30 * dt, (r.boost > 0 ? 22 : r.rail && r.v > 33 ? 4 : 13) * dt);
      r.s += r.v * dt; ({ a, b, t, i } = at(r, r.s));
      const nx = a.x + (b.x - a.x) * t, nz = a.z + (b.z - a.z) * t, lx = -a.dz, lz = a.dx;
      const run = r.s - r.s0; let offT = run < 60 ? r.g0 * (1 - smooth(clamp(run / 60, 0, 1))) : 0;   // BRASA: si vas a su lado, se te echa encima
      r.aggCd = Math.max(0, (r.aggCd || 0) - dt);   // a ratos: 1,5 s echándose encima y luego 5 s de respiro (si no, te encajona contra una rampa)
      if (r.def.aggr && me && me.on && !a.f && !r.rail && !r.air) {
        const dx = me.x - r.x, dz = me.z - r.z, al = dx * a.dx + dz * a.dz, la = dx * lx + dz * lz, near = Math.abs(al) < 7 && Math.abs(la) < 8;
        // antes de echarse encima avisa: bocinazo, chispas rojas hacia ti y «¡BRASA!» (race-step.js lee r.warnNew)
        if (near && !(r.agg > 0) && !(r.warn > 0) && r.aggCd <= 0) { r.warn = .55; r.warnNew = true; r.warnSd = Math.sign(la) || 1; if (sfx) sfx('honk', r.x, r.y + 1, r.z); }
        if (r.agg > 0 && near) offT = clamp(r.off + la, -4.5, 4.5);
      }
      if (r.warn > 0) { r.warn -= dt; if (r.warn <= 0) r.agg = 1.5; }
      if (r.agg > 0) { r.agg -= dt; if (r.agg <= 0) r.aggCd = 5; }
      if (r.warn > 0 || r.agg > 0) for (let k = 0; k < 2; k++) { const sd = r.warnSd || 1; spawn(Math.random() < .5 ? 0xff3a20 : 0xffb030, new THREE.Vector3(r.x + lx * sd * 1.1 + rnd(-1, 1) * a.dx, r.y + .5, r.z + lz * sd * 1.1 + rnd(-1, 1) * a.dz), new THREE.Vector3(lx * sd * rnd(3, 8) + a.dx * r.v * .6, rnd(1, 4), lz * sd * rnd(3, 8) + a.dz * r.v * .6), .3, rnd(.12, .22), { basic: true }); }
      r.offV += (-7 * (r.off - offT) - 4 * r.offV) * dt; r.off += r.offV * dt;   // golpes: muelle de vuelta a su línea (en barras y elementos casi nada)
      if (a.f || r.rail) { r.off *= Math.exp(-5 * dt); r.offV *= Math.exp(-5 * dt); } else r.off = clamp(r.off, -4.5, 4.5);
      const px = r.x, pz = r.z; r.x = nx + lx * r.off; r.z = nz + lz * r.off;
      r.vx = (r.x - px) / dt; r.vz = (r.z - pz) / dt; if (Math.hypot(r.vx, r.vz) > 90) { r.vx = a.dx * r.v; r.vz = a.dz * r.v; }
      const gh = groundH(r.x, r.z, r.y + 2);   // vertical: barra, suelo o aire (las losas por encima no cuentan)
      if (a.rail) {
        const q = railAt(a.rail, a.t + (b.rail === a.rail ? (b.t - a.t) * t : 0)), yb = q.h - .25;
        if (!r.rail && ((r.y > yb - 1.1 && r.y < yb + .8 && r.vy <= 1) || (!r.air && Math.abs(yb - gh) < .6))) { r.rail = true; r.air = false; r.trick = null; sfx('grindOn', r); }
        if (r.rail) { r.vy = (yb - r.y) / dt; r.y = yb; if (fx && Math.random() < .8) spawn(Math.random() < .5 ? 0xffe070 : 0xffffff, new THREE.Vector3(r.x, r.y + .35, r.z), new THREE.Vector3(-a.dx * 8 + rnd(-3, 3), rnd(1, 5), -a.dz * 8 + rnd(-3, 3)), .3, .13, { g: 22, basic: true }); }
      } else if (r.rail) { r.rail = false; r.air = true; r.vy = 3.5 + Math.max(0, r.vy); startTrick(r, gh); }
      if (!r.rail) {
        if (!r.air) {
          if (gh < r.y - .35) { r.air = true; r.vy = clamp(r.gvy, 0, 24); startTrick(r, gh); }
          else { r.gvy = (gh - r.y) / dt; r.y = gh; }
        }
        if (r.air) {
          r.vy -= G * dt; r.y += r.vy * dt;
          if (r.y <= gh) {
            const hard = r.vy < -14, done = r.trick && r.trick.t > r.trick.dur * .8; r.y = gh; r.air = false; r.gvy = 0; r.trick = null; if (hard) { dust(r.x, r.y, r.z); sfx('land', r); }
            if (done) r.boost = 1.4;   // truco aterrizado: turbo, como el jugador
          }
          else if (gh - r.y > 2.5) r.y = gh;
        }
        // se ha caído de la pista (hueco o borde): vuelve a ella
        const cy = R.cl[TR.near(r.x, r.z)].y; if (!r.air && cy - r.y > 3) { r.y = groundH(r.x, r.z, cy + 2); r.gvy = 0; }
      }
      const dTarget = !r.air && !r.rail && r.v > 16 ? clamp(a.k * r.v * r.v / 42 * .45, -.6, .6) : 0;   // giro: hacia donde va, con ángulo de derrape en las curvas
      r.drift += (dTarget - r.drift) * Math.min(1, dt * 4);
      r.yaw += angDiff(a.h + r.drift, r.yaw) * Math.min(1, dt * 10);
      const C = r.C; C.car.position.set(r.x, r.y, r.z); C.car.rotation.y = r.yaw;
      let tr = 0, tp = 0, ty = 0;
      if (r.trick) { const T = r.trick; T.t += dt; const p = clamp(T.t / T.dur, 0, 1), e = (1 - (1 - p) ** 2.2) * TAU; tr = (T.roll || 0) * e; tp = (T.pitch || 0) * e; ty = (T.yaw || 0) * e; }
      C.tilt.rotation.set(tp, ty, tr + (r.rail ? .06 : 0));
      for (const w of C.wheels) { w.sp.rotation.x += r.v * dt / .36; if (w.front) w.piv.rotation.y = clamp(-r.drift * 1.4 + a.k * 8, -.5, .5); }
      if (fx && r.boost > 0) { const c = Math.cos(r.yaw), s = Math.sin(r.yaw); for (const k of [1, -1]) spawn(Math.random() < .4 ? 0xffffff : r.colN, new THREE.Vector3(r.x + k * .45 * c - 2.3 * s, r.y + .45, r.z - k * .45 * s - 2.3 * c), new THREE.Vector3(-s * 10 + rnd(-1, 1), rnd(0, 1.5), -c * 10 + rnd(-1, 1)), .18, rnd(.25, .45), { basic: true }); }   // llama de turbo de su color
      if (fx && Math.abs(r.drift) > .22 && Math.random() < .7) for (const k of [1, -1]) { const c = Math.cos(r.yaw), s = Math.sin(r.yaw); spawn([0xffffff, 0xf4f6fa, 0xe8ecf2][Math.random() * 3 | 0], new THREE.Vector3(r.x + k * .9 * c - 1.5 * s, r.y + .3, r.z - k * .9 * s - 1.5 * c), new THREE.Vector3(rnd(-1, 1), rnd(.5, 1.5), rnd(-1, 1)), rnd(.5, .8), rnd(.35, .6), { drag: 1.5, grow: true }); }
      const sh = groundH(r.x, r.z, r.y + 1), hk = clamp(1 - (r.y - sh) / 12, .3, 1); r.sh.position.set(r.x, sh + .06, r.z); r.sh.rotation.z = r.yaw; r.sh.scale.setScalar(.7 + hk * .3); r.sh.material.opacity = .3 * hk;
    }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {   // entre rivales: se apartan al tocarse
      const p = list[i], q = list[j], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
      if (d > 3.4 || Math.abs(p.y - q.y) > 1.6 || d < 1e-3 || p.leap || q.leap) continue;
      const nx = dx / d, nz = dz / d;
      for (const [o, k] of [[p, -1], [q, 1]]) { const A = at(o, o.s).a; o.offV += (nx * -A.dz + nz * A.dx) * k * 5; }
      const back = ((q.s - p.s) % p.route.L + p.route.L) % p.route.L < p.route.L / 2 ? p : q; back.v *= .97;
    }
  }
  function startTrick(r, gh) {   // vuelo largo: hace un truco
    const vy = Math.max(0, r.vy), h = Math.max(0, r.y - gh), air = (vy + Math.sqrt(vy * vy + 2 * G * h)) / G;
    if (air > (r.def.take === 'kick' ? .38 : .55)) r.trick = { ...TRICKS[Math.random() * TRICKS.length | 0], t: 0, dur: air * .85 };
  }
  // choque con el jugador (S: estado del coche). Devuelve la fuerza del golpe si es "rápido" (para cámara lenta y efectos)
  function collide(S, busy) {
    let hit = null;
    for (const r of list) {
      const dx = S.x - r.x, dz = S.z - r.z, d = Math.hypot(dx, dz);
      if (d > 3.5 || Math.abs(S.y - r.y) > 1.7 || busy || r.leap) continue;
      const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0, vn = (S.vx - r.vx) * nx + (S.vz - r.vz) * nz;
      S.x += nx * (3.5 - d) * .8; S.z += nz * (3.5 - d) * .8;   // nunca se atraviesan
      if (vn >= -1.5) continue;
      const fast = Math.max(Math.hypot(S.vx, S.vz), r.v) > 21 && -vn > 3.5;
      if (!fast) { S.vx -= nx * vn * .9; S.vz -= nz * vn * .9; S.tapT = .5; continue; }   // despacio: solo se tocan (tapT: el roce no inicia un derrape, que en la salida te dejaría sin acelerar)
      if (r.cd > 0) continue;
      const J = clamp(-vn, 4, 18), A = at(r, r.s).a, lx = -A.dz, lz = A.dx;
      S.vx += nx * J * .75; S.vz += nz * J * .75;
      if (!r.rail) r.offV += -(nx * lx + nz * lz) * J * .9;
      r.v = clamp(r.v - (nx * A.dx + nz * A.dz) * J * .5, 12, 50); r.cd = .8;
      if (!hit || J > hit.J) hit = { J, r, x: (S.x + r.x) / 2, y: (S.y + r.y) / 2 + .7, z: (S.z + r.z) / 2, nx, nz };
    }
    return hit;
  }
  const unrig = r => { for (const m of r.rig) { m.removeFromParent(); m.geometry.dispose(); m.skeleton.dispose(); } r.rig = []; };
  function dispose() { for (const r of list) { unrig(r); r.C.car.removeFromParent(); r.C.dispose?.(); r.sh.removeFromParent(); r.sh.geometry.dispose(); r.sh.material.dispose(); } }
  function restyle(cls) {   // copa de una clase: todos los rivales de esa clase y con nombre de la clase (cls null: clases al azar)
    used.clear(); list.forEach((r, i) => { r.name = (CUP_NAMES[cls] || [])[i] || r.def.name; });
    for (const r of list) unrig(r);
    for (const r of list) for (let k = 0; k < 30; k++) { if (cls) { r.C.setClase(cls); r.C.random(); } else r.C.random(true); if (!used.has(r.C.cfg.pintura)) { used.add(r.C.cfg.pintura); break; } }
    for (const r of list) r.rig = rig([r.C.car]);
  }
  return { list, update, collide, grid, prog, dispose, restyle };
}
