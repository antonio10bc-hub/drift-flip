// Drift Flip · wallride: paredes sueltas, las que siguen un trazado, el borde del mapa y los saltos entre lianas.
import * as THREE from 'three';
import { sparkColor } from '../car/car-colors.js';
import { NORTH_LIMIT } from '../city/city-grid.js';
import { clamp, rnd, angDiff } from '../core/math.js';
import { V } from '../core/vec.js';
import { G, WORLD, WALL_MIN } from '../game/constants.js';
import { S, pressed, RACE, LIVE } from '../game/state.js';
import { railMat } from './trick-list.js';

export function createWallride({ HULL, glow, part, GB, GS, qB3, qS3, railAt, surfLocal, surfH, groundH, CAR, fxN, spawn, AU, addCombo, showTrick, ceilHit, finishTrick, LATE }) {
  // ---- wallride: tocar en el aire con velocidad cualquier cara vertical con altura (edificios, plataformas, cajas, traseras y laterales de rampas y cuartos de tubo) la recorre unos metros ----
  // la pared es una cara: centro (cx, cz), eje a lo largo e, normal n hacia fuera, media longitud half y altura top(a) (a = posición a lo largo del eje)
  const turnWallNear = (x, z) => GB.near(x, z, qB3).some(b => b.turn);
  const boxFace = (b, alongX, n) => ({ b, n, e: alongX ? [1, 0] : [0, 1], half: alongX ? b.hw : b.hd, top: () => b.h, cx: alongX ? b.x : b.x + n[0] * b.hw, cz: alongX ? b.z + n[1] * b.hd : b.z });
  function wallFaces(nx, nz, only) {   // caras candidatas junto al punto (`only`: rodando, solo la de esa caja)
    const out = [];
    for (const b of GB.near(nx, nz, qB3)) {
      if (b.off || b.h - (b.y0 || 0) < WALL_MIN || S.y > b.h - 1.5 || (b.y0 && S.y + 1 < b.y0) || (S.grounded && !b.turn && b !== only)) continue;
      const ex = Math.abs(nx - b.x) - b.hw, ez = Math.abs(nz - b.z) - b.hd;
      if (Math.max(ex, ez) > 3.5 || Math.max(ex, ez) < -.5 || Math.min(ex, ez) > -1) continue;
      const alongX = ez > ex, f = boxFace(b, alongX, alongX ? [0, Math.sign(nz - b.z)] : [Math.sign(nx - b.x), 0]);
      if (f.half < 1.5 && !b.turn) continue;   // postes y barrotes: no
      out.push(f);
    }
    if (S.grounded) return out;
    for (const sf of GS.near(nx, nz, qS3)) {   // rampas y cuartos de tubo: por delante se sube; la trasera y los laterales son pared
      if (sf.off) continue;
      const [u, v] = surfLocal(sf, nx, nz), eu = u - sf.end, ev = Math.abs(v) - sf.w / 2;
      if (u < 0 || Math.max(eu, ev) > 3.5 || Math.max(eu, ev) < -.5 || Math.min(eu, ev) > -1) continue;
      const fw = [sf.s, sf.c], sd = [sf.c, -sf.s];   // ejes u y v en el mundo
      let f;
      if (eu > ev) { const t = surfH(sf, sf.end); f = { n: fw, e: sd, half: sf.w / 2, top: () => t, cx: sf.x + fw[0] * sf.end, cz: sf.z + fw[1] * sf.end }; }
      else { const k = Math.sign(v) || 1, c0x = sf.x + sd[0] * k * sf.w / 2 + fw[0] * sf.end / 2, c0z = sf.z + sd[1] * k * sf.w / 2 + fw[1] * sf.end / 2;
        f = { n: [sd[0] * k, sd[1] * k], e: fw, half: sf.end / 2, top: a => surfH(sf, clamp(a + sf.end / 2, 0, sf.end)), cx: c0x, cz: c0z }; }
      const a = (nx - f.cx) * f.e[0] + (nz - f.cz) * f.e[1];
      if (f.top(a) < WALL_MIN || S.y > f.top(a) - 1.5 || f.half < 1.5) continue;
      out.push(f);
    }
    return out;
  }
  function wallStart(f, d, spd, vy) {
    if (f.b && f.b.dyn) { f.dx = f.cx - f.b.x; f.dz = f.cz - f.b.z; }   // caja que se mueve: la cara la sigue
    S.airYaw = 0; S.wall = { ...f, d, tx: f.e[0] * d, tz: f.e[1] * d, spd, t: 0 };
    S.vy = vy; S.trick = null; S.vflip = null; S.trauma = Math.min(1, S.trauma + .2);
  }
  function tryWall(nx, nz, only) {
    if (S.railCd > 0 || S.y < .3 && !only) return false;
    for (const f of wallFaces(nx, nz, only)) {
      const b = f.b, sp = Math.hypot(S.vx, S.vz);
      let vt = S.vx * f.e[0] + S.vz * f.e[1];   // dirección a lo largo de la pared: la de la velocidad, o la del morro si vas casi de frente
      if (b && b.turn) {   // pared de giro: siempre te lleva hacia su lado (aunque llegues de frente o rodando), con un saltito
        const td = f.e[0] ? b.turn[0] : b.turn[1]; if (!td || sp < 5) return false;
        if (S.trick && !S.trick.done) finishTrick();
        S.grounded = false; S.drifting && LATE.endDrift(true); S.manual = null;
        wallStart(f, td, Math.max(14, sp * .95), clamp(Math.max(S.vy, 0) * .4 + 3.5, 3.5, 6));
        showTrick('GIRO EN PARED', addCombo('WALLRIDE', 250)); AU.sfx('wallOn');
        return true;
      }
      if (Math.abs(vt) < 6) { const ft = Math.sin(S.yaw) * f.e[0] + Math.cos(S.yaw) * f.e[1]; if (sp < 8 || Math.abs(ft) < .2) return false; vt = Math.sign(ft) * sp; }
      // un barrel roll hacia la pared siempre engancha (cuenta como hecho); otros trucos, a partir de la mitad
      if (S.trick && !S.trick.done) { if (!S.trick.T.lat && S.trick.t / S.trick.T.dur < .5) return false; finishTrick(); }
      if (S.grounded) { S.grounded = false; if (S.drifting) LATE.endDrift(true); S.manual = null; }
      const d = Math.sign(vt), spd = Math.max(Math.abs(vt), sp * .85);
      const a = (nx - f.cx) * f.e[0] + (nz - f.cz) * f.e[1], room = Math.max(.6, f.top(a) - 1 - S.y);   // en paredes bajas sube solo hasta cerca del borde
      wallStart(f, d, spd, Math.min(clamp(Math.max(S.vy, 0) + 5 + spd * .15, 7, 13), Math.max(3, Math.sqrt(2 * G * .26 * room))));   // sube por la pared
      showTrick('WALLRIDE', addCombo('WALLRIDE', 250)); AU.sfx('wallOn');
      return true;
    }
    return false;
  }
  function wallStep(dt) {
    if (S.wall.trk) { trackWallStep(dt); return; }
    const w = S.wall; w.t += dt; w.spd = Math.max(8, w.spd - 4 * dt);
    if (w.dx !== undefined) { w.cx = w.b.x + w.dx; w.cz = w.b.z + w.dz; }
    S.vy -= G * .26 * dt; S.y += S.vy * dt; ceilHit();
    S.x += w.tx * w.spd * dt; S.z += w.tz * w.spd * dt;
    const a = (S.x - w.cx) * w.e[0] + (S.z - w.cz) * w.e[1];
    S.x = w.cx + w.e[0] * a + w.n[0] * .8; S.z = w.cz + w.e[1] * a + w.n[1] * .8;   // pegado a la cara
    S.vx = w.tx * w.spd; S.vz = w.tz * w.spd; S.w = 0;
    S.yaw += angDiff(Math.atan2(w.tx, w.tz), S.yaw) * Math.min(1, dt * 12);
    if (S.combo) S.combo.pts += (100 + w.spd * 2) * dt;
    const wp = V(S.x - w.n[0] * .8, S.y + .7, S.z - w.n[1] * .8);
    for (let i = 0, n = fxN('chispas', 2); i < n; i++) spawn(sparkColor(CAR.cfg, i, CAR.neonHex), wp, V(-S.vx * .2 + w.n[0] * 3 + rnd(-2, 2), rnd(-2, 3), -S.vz * .2 + w.n[1] * 3 + rnd(-2, 2)), .3, .13, { g: 18, basic: true });
    if (pressed.Space) exitWall(true);
    else if (Math.abs(a) > w.half - .5 || w.t > 2 || S.y > w.top(a) - .8 || (w.t > .3 && S.y < groundH(S.x, S.z, S.y + .6) + .4)) exitWall(false);
  }
  // ---- lianas (atajo de Yucatán): al final de una, salto en arco hasta el principio de la siguiente (se ve el vuelo; antes era un salto instantáneo) ----
  const LEAF = [0x5ad06a, 0x3a9a4a, 0x9dff7a, 0x2a7a3a];
  function leafBurst(x, y, z, n, vx = 0, vz = 0) { for (let i = 0; i < n; i++) spawn(LEAF[i % 4], V(x + rnd(-1, 1), y + rnd(-.5, 1.5), z + rnd(-1, 1)), V(vx * .3 + rnd(-5, 5), rnd(-1, 6), vz * .3 + rnd(-5, 5)), rnd(.7, 1.3), rnd(.18, .34), { g: 5 }); }
  function hopStart(g, L) {
    const t1 = Math.min(2.5, L.len * .2), q = railAt(L, t1), dx = q.x - S.x, dz = q.z - S.z, d = Math.hypot(dx, dz), sp = Math.max(g.spd, 18);
    S.hop = { g, L, t1, t: 0, T: clamp(d / sp, .3, 1.1), x0: S.x, y0: S.y, z0: S.z, x1: q.x, y1: q.h - .25, z1: q.z, top: clamp(d * .16, 1.4, 4) };
    const r = g.r; S.grind = null; S.grounded = false; S.trauma = Math.min(1, S.trauma + .15);
    leafBurst(S.x, S.y + .6, S.z, 26, S.vx, S.vz); AU.sfx('liana');
    showTrick(r.linkName || '¡LIANA!', addCombo(r.linkCombo || 'LIANA', 300));
  }
  function hopStep(dt) {
    const h = S.hop; h.t += dt; const f = Math.min(1, h.t / h.T), px = S.x, py = S.y, pz = S.z;
    S.x = h.x0 + (h.x1 - h.x0) * f; S.z = h.z0 + (h.z1 - h.z0) * f; S.y = h.y0 + (h.y1 - h.y0) * f + h.top * 4 * f * (1 - f);
    if (dt > 0) { S.vx = (S.x - px) / dt; S.vy = (S.y - py) / dt; S.vz = (S.z - pz) / dt; }
    S.yaw += angDiff(Math.atan2(h.x1 - h.x0, h.z1 - h.z0), S.yaw) * Math.min(1, dt * 10); S.w = 0;
    if (Math.random() < .6) spawn(LEAF[Math.random() * 4 | 0], V(S.x, S.y + .9, S.z), V(rnd(-2, 2), rnd(0, 2), rnd(-2, 2)), .9, .2, { g: 4 });
    if (f < 1) return;
    const g = h.g; S.hop = null; S.grind = g; g.r = h.L; g.t = h.t1; g.dir = 1; g.spd = Math.max(g.spd, 18); g.time = 0;
    leafBurst(S.x, S.y + .6, S.z, 18, S.vx, S.vz); AU.sfx('grindOn', railMat(h.L), g.axle);
  }
  function exitWall(jump) {
    const w = S.wall; S.wall = null; S.railCd = .25;
    const k = jump ? 9 : 4; S.vx += w.n[0] * k; S.vz += w.n[1] * k;
    if (jump) { S.vy = Math.max(S.vy, 0) + 10; AU.sfx('wallJump'); }
    if (w.trk) {   // salto de pared (paredes de wallride de los circuitos y del borde de la ciudad): empujón hacia delante y truco propio
      if (jump && w.t > .15) { const sp = Math.hypot(S.vx, S.vz) || 1; S.vx += S.vx / sp * 7; S.vz += S.vz / sp * 7; S.boost = Math.max(S.boost, .7); LATE.turboKick(1, 'wall'); AU.sfx('wallKick');
        const wp = V(S.x - w.n[0] * 1.1, S.y + .6, S.z - w.n[1] * 1.1); for (let k = 0; k < 30; k++) spawn(k % 3 ? 0xf2c230 : 0xffffff, wp, V(w.n[0] * rnd(4, 12) + rnd(-3, 3), rnd(-2, 7), w.n[1] * rnd(4, 12) + rnd(-3, 3)), rnd(.3, .6), rnd(.12, .26), { g: 20, basic: true });   // chispas y polvo contra la pared
        showTrick('¡SALTO DE PARED!', addCombo('SALTO DE PARED', 300)); if (LATE.AUTO.on) LATE.AUTO.st.wallJ++; }
      return;
    }
    const a = (S.x - w.cx) * w.e[0] + (S.z - w.cz) * w.e[1]; S.x = w.cx + w.e[0] * a + w.n[0] * 1.05; S.z = w.cz + w.e[1] * a + w.n[1] * 1.05;
  }
  // ---- paredes de wallride que siguen un trazado (fuera de las curvas de los circuitos y el borde de la ciudad): entras rodando junto a ellas ----
  // src: { cl (puntos a 1 m con x, z, dx, dz, y), closed, off (desplazamiento lateral del coche respecto a cl), wsd (lado de la pared respecto al coche, ±1 en la izquierda (-dz, dx)), ok(i) (hay pared), y(i) (suelo) }
  const raceWallSrc = sd => { const R = RACE.R; return { cl: R.cl, closed: true, off: sd * (R.HWS - .85), wsd: sd, ok: i => R.edge[R.si(sd)][i] === 2, y: i => R.cl[i].y }; };
  function trackWallStart(i, sd, tan, src = raceWallSrc(sd)) {
    const p = src.cl[i], [lx, lz] = [-p.dz, p.dx], so = src.wsd, dir = Math.sign(tan) || 1, sp = Math.hypot(S.vx, S.vz);
    if (S.trick && !S.trick.done) finishTrick();
    S.grounded = false; if (S.drifting) LATE.endDrift(true); S.manual = null; S.airYaw = 0; S.trick = null; S.vflip = null;
    S.wall = { trk: true, src, s: i, dir, n: [-lx * so, -lz * so], spd: Math.max(16, sp * .95), t: 0 };
    S.vy = clamp(Math.max(S.vy, 0) * .5 + 6, 6, 11); S.trauma = Math.min(1, S.trauma + .2);
    showTrick('WALLRIDE', addCombo('WALLRIDE', 250)); AU.sfx('wallOn');
    if (LATE.AUTO.on && RACE.on) LATE.AUTO.st.walls++;
  }
  function trackWallStep(dt) {
    const w = S.wall, src = w.src, CL = src.cl, N = CL.length; w.t += dt; w.spd = src.long ? Math.max(22, w.spd - 1.5 * dt) : Math.max(10, w.spd - 3 * dt);
    if (src.long) { const gy0 = src.y(clamp(Math.round(w.s), 0, N - 1)); S.vy += ((gy0 + 1.5 - S.y) * 4 - S.vy) * Math.min(1, dt * 5); }   // muro largo de un atajo: se va entero a media altura
    else S.vy -= G * .26 * dt;
    S.y += S.vy * dt;
    w.s += w.dir * w.spd * dt; if (src.closed) w.s = (w.s + N) % N; else if (w.s < 0 || w.s > N - 1) { exitWall(false); return; }
    const i = Math.round(w.s) % N, p = CL[i], lx = -p.dz, lz = p.dx, o = src.off, so = src.wsd, gy = src.y(i);
    S.x = p.x + lx * o; S.z = p.z + lz * o; w.n[0] = -lx * so; w.n[1] = -lz * so;
    const tx = p.dx * w.dir, tz = p.dz * w.dir; S.vx = tx * w.spd; S.vz = tz * w.spd; S.w = 0;
    S.yaw += angDiff(Math.atan2(tx, tz), S.yaw) * Math.min(1, dt * 12);
    if (S.combo) S.combo.pts += (100 + w.spd * 2) * dt;
    const wp = V(S.x - w.n[0] * .9, S.y + .7, S.z - w.n[1] * .9);
    for (let k = 0, n = fxN('chispas', 2); k < n; k++) spawn(sparkColor(CAR.cfg, k, CAR.neonHex), wp, V(-S.vx * .2 + w.n[0] * 3 + rnd(-2, 2), rnd(-2, 3), -S.vz * .2 + w.n[1] * 3 + rnd(-2, 2)), .3, .13, { g: 18, basic: true });
    if (pressed.Space) exitWall(true);
    else if (!src.ok(i) || (!src.long && (w.t > 2.2 || S.y > gy + 4.4 || (w.t > .3 && S.y < gy + .35)))) exitWall(false);
  }
  // ---- el borde del mapa es una pared de wallride continua (roja y blanca, esquinas redondeadas): oeste y este de punta a punta y el norte, detrás de
  // la pista; el sur es el muelle. A la altura de la pista queda abierta a los dos lados: por ahí entra y sale el avión de carga ----
  const CWALL = (() => {
    const W = 270.5, Rc = 14, zS = -252, zN = NORTH_LIMIT - 1.5, GAP = [NORTH_LIMIT - 100, NORTH_LIMIT - 40], c = W - Rc, cn = zN - Rc, runs = [];
    let cl;
    const start = () => runs.push(cl = []);
    const seg = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L)); for (let k = 0; k < n; k++) { const t = k / n; cl.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t }); } };
    const arc = (cx, cz, a0, a1) => { const n = Math.round(Math.abs(a1 - a0) * Rc); for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n; cl.push({ x: cx + Math.cos(a) * Rc, z: cz + Math.sin(a) * Rc }); } };
    start(); seg(-W, zS, -W, GAP[0]); cl.push({ x: -W, z: GAP[0] });
    start(); seg(-W, GAP[1], -W, cn); arc(-c, cn, Math.PI, Math.PI / 2); seg(-c, zN, c, zN); arc(c, cn, Math.PI / 2, 0); seg(W, cn, W, GAP[1]); cl.push({ x: W, z: GAP[1] });
    start(); seg(W, GAP[0], W, zS); cl.push({ x: W, z: zS });
    for (const cl of runs) for (let i = 0; i < cl.length; i++) { const a = cl[Math.max(0, i - 1)], b = cl[Math.min(cl.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; cl[i].dx = (b.x - a.x) / d; cl[i].dz = (b.z - a.z) / d; cl[i].y = 0; }
    const stadiumMasts = [];
    // en sentido horario visto desde arriba (oeste → norte → este) la izquierda (-dz, dx) mira hacia fuera: el coche va a la derecha (off < 0)
    for (const cl of runs) for (let i = 0; i < cl.length; i += 2) {
      const p = cl[i], yaw = Math.atan2(p.dx, p.dz), x = p.x - p.dz * .1, z = p.z + p.dx * .1, red = (i >> 2) % 2, eps = red ? .06 : 0;
      const o = part(LIVE.world, .8 + eps, 5, 2.15, red ? 0xd83a4a : 0xf4f4e8, x, 2.5, z, false); o.rotation.y = yaw;
      const h = part(LIVE.world, .89 + eps, 5.09, 2.24, 0, x, 2.5, z, false, HULL); h.rotation.y = yaw;
      const b = part(LIVE.world, .92 + eps, .55, 2.18, 0x585c6a, x, .28, z, false); b.rotation.y = yaw;     // zócalo de hormigón
      const g = part(LIVE.world, .9 + eps, .16, 2.18, 0, x, 4.98, z, false, glow(0xf2c230)); g.rotation.y = yaw;
      // mástiles con focos de estadio por detrás del muro (hacia fuera: nunca estorban al wallride)
      if (i % 48 === 12 && p.z < WORLD) {   // solo en la ciudad: en el aeropuerto taparían los aviones
        const fx = p.x - p.dz * 2.0, fz = p.z + p.dx * 2.0;
        const fg = new THREE.Group(); fg.position.set(fx, 0, fz); fg.rotation.y = yaw; LIVE.world.add(fg);
        part(fg, .55, 11.5, .55, 0x383c48, 0, 5.75, 0);
        part(fg, .9, .7, .9, 0x505666, 0, .35, 0, false);
        part(fg, 1.8, .35, .45, 0x2c303a, .65, 11.4, 0, false);
        part(fg, .65, .75, 2.4, 0x2c303a, 1.35, 11.3, 0);
        part(fg, .18, .55, 2.1, 0, 1.72, 11.3, 0, false, glow(0xfff0c4));
        stadiumMasts.push(fg);
      }
    }
    const srcs = runs.map(cl => ({ cl, closed: false, off: -1.3, wsd: 1, ok: i => i > 1 && i < cl.length - 2, y: () => 0 }));
    return { srcs, W, zN, stadiumMasts };
  })();
  // choque y entrada: el coche no pasa la pared; si llega rodando junto a ella con velocidad, sube solo (como en las curvas de los circuitos)
  function cityWallEdge() {
    if (RACE.on || S.wall || S.grind || S.y > 4.6) return;
    if (Math.abs(S.x) < 262 && S.z < CWALL.zN - 9) return;
    let src = null, cl = null, bi = -1, bd = 37;
    for (const q of CWALL.srcs) for (let i = 0; i < q.cl.length; i += 2) { const d = (S.x - q.cl[i].x) ** 2 + (S.z - q.cl[i].z) ** 2; if (d < bd) { bd = d; bi = i; src = q; cl = q.cl; } }
    if (!src || bd > 36) return;
    for (const j of [bi - 1, bi + 1]) if (cl[j]) { const d = (S.x - cl[j].x) ** 2 + (S.z - cl[j].z) ** 2; if (d < bd) { bd = d; bi = j; } }
    const p = cl[bi], lx = -p.dz, lz = p.dx, off = (S.x - p.x) * lx + (S.z - p.z) * lz;   // off < 0: dentro de la ciudad
    if (off < -1.3 || bi < 2 || bi > cl.length - 3) return;
    const vn = S.vx * lx + S.vz * lz, tan = S.vx * p.dx + S.vz * p.dz;
    if (Math.abs(tan) > 12 && vn > .5 && S.railCd <= 0) { trackWallStart(bi, -1, tan, src); return; }   // al salir, un respiro antes de volver a engancharse
    S.x += lx * (-1.3 - off); S.z += lz * (-1.3 - off);
    if (vn > 0) { S.vx -= lx * vn * 1.2; S.vz -= lz * vn * 1.2; if (vn > 5) { S.trauma = Math.min(1, S.trauma + vn / 40); AU.sfx('crash', clamp(vn / 25, .2, .7)); } }
  }

  return { turnWallNear, tryWall, wallStep, hopStart, hopStep, exitWall, trackWallStart, CWALL, cityWallEdge };
}
