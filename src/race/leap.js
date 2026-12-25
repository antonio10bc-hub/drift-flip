// Drift Flip · SALTOS DE FE de los circuitos (DISENO.md §18.5). Cada circuito tiene uno (K.leap en src/race/race.js): un bastión fuera de la
// barrera con una rampa que te lanza hacia una diana. El salto no se controla: lo decide cómo llegas al labio (velocidad y línea).
// · Aciertas: el personaje del circuito (src/race/leaps/<actor>.js; en la Gran Muralla, el dragón) te atrapa y te lleva sin control, con
//   vueltas y fuego, hasta el final del atajo (s1). Allí te suelta lanzado por la pista: ¡ATAJO!
// · Fallas: das tumbos de vuelta a la pista un poco más adelante. Sin rescate: ni se pierde el combo ni sale «fuera de pista».
// · Los rivales también lo intentan (unos aciertan y otros no), solo si el personaje está libre y tú no vienes detrás.
// Recorridos: 'helix' (el dragón: curva con subida y tirabuzón) o una secuencia de tramos (lp.seq) por puntos del pasillo del atajo:
//   botes (parábolas de verdad, con giros del coche), rectas (subir con la cesta, bajar por el cuello de la jirafa, cabalgar la estampida)…
//   y cada personaje pone encima lo suyo (hojas, globos, tambores, yates, la garra…). Un tiempo total (seq.T) los ajusta a lo que ahorra el atajo.
// Todo sale de funciones del tiempo (vuelo, recorrido del personaje, pose del coche): la repetición lo vuelve a poner con un par de números.
import * as THREE from 'three';
import { TAU, clamp, smooth, angDiff } from '../core/math.js';

const MODE = ['idle', 'carry', 'exit', 'back'];
const LAMP = { off: 0x303038, ok: 0x3aff6a, fast: 0xff2a2a, slow: 0x3a8aff, aim: 0xffa020 };
const NECK = 4, HANG = 1.5, EXIT_T = 1.4, BACK_T = 1.2, MISS_T = 1.15, RELEASE_V = 38, MISS_V = 24;

export function createLeaps(H) {
  const { RACE, getS, G, pop, showTrick, addCombo, sfx, spawn, endDrift, actorCtx, groundH, tip } = H;
  const _v = new THREE.Vector3();
  // la explicación del atajo sale al acercarse las dos primeras veces en cada circuito, hasta que lo aciertas
  const TIPK = 'driftflip.atajos', TIPS = 2; let seen = {}; try { seen = JSON.parse(localStorage.getItem(TIPK)) || {}; } catch (e) {}
  const note = (id, n) => { seen[id] = n; try { localStorage.setItem(TIPK, JSON.stringify(seen)); } catch (e) {} };
  const SAVES = { costa: 2, tokio: 3, sabana: 4, rio: 3, capadocia: 2, yucatan: 3, sidney: 3, alpes: 3, muralla: 3 };   // s que ahorra frente a ir por la pista, medidos con ?autotest&atajos ([AUTO-SALTO]: pista − acierta)
  let R = null, LS = [];
  const cam = { p: new THREE.Vector3(), l: new THREE.Vector3() };

  // ---- recorrido del personaje: de la diana a la pista en s1 (curva con subida y tirabuzón) y la salida por encima, en metros ----
  function prepHelix(lp) {
    const TR = R.T, CL = TR.CL, N = CL.length, q = CL[((lp.s1 % N) + N) % N], A = lp.tg;
    const Pd = { x: q.x, y: q.y + HANG + 1.1, z: q.z }, ch = Math.hypot(Pd.x - A.x, Pd.z - A.z);
    const Q = [[A.x, A.z], [A.x + lp.lip.dx * ch * .45, A.z + lp.lip.dz * ch * .45], [Pd.x - q.dx * ch * .3, Pd.z - q.dz * ch * .3], [Pd.x, Pd.z]];
    const bz = u => { const w = 1 - u; return [0, 1].map(j => w * w * w * Q[0][j] + 3 * w * w * u * Q[1][j] + 3 * w * u * u * Q[2][j] + u * u * u * Q[3][j]); };
    const M = 320, base = [], pos = [];
    for (let i = 0; i <= M; i++) { const u = i / M, [x, z] = bz(u); base.push([x, A.y + (Pd.y - A.y) * smooth(u) + lp.lift * Math.sin(Math.PI * u), z]); }
    for (let i = 0; i <= M; i++) {   // tirabuzón alrededor de la curva: radio 0 en los dos extremos
      const a = base[Math.max(0, i - 1)], b = base[Math.min(M, i + 1)], u = i / M;
      const t = _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), nx = -t.z, nz = t.x, nl = Math.hypot(nx, nz) || 1;
      const n = [nx / nl, 0, nz / nl], bb = [n[1] * t.z - n[2] * t.y, n[2] * t.x - n[0] * t.z, n[0] * t.y - n[1] * t.x];
      const r = 6.5 * Math.sin(Math.PI * u) ** .8, ph = lp.turns * TAU * u, c = Math.cos(ph) * r, s = Math.sin(ph) * r;
      pos.push([base[i][0] + n[0] * c + bb[0] * s, base[i][1] + n[1] * c + bb[1] * s, base[i][2] + n[2] * c + bb[2] * s]);
    }
    const nc = pos.length;
    for (let e = 1; e <= 90; e++) pos.push([Pd.x + q.dx * e, Pd.y + e * .55 + (e / 30) ** 2 * 6, Pd.z + q.dz * e]);   // salida: sigue por la pista y sube hacia la niebla
    const acc = [0]; for (let i = 1; i < pos.length; i++) acc.push(acc[i - 1] + Math.hypot(pos[i][0] - pos[i - 1][0], pos[i][1] - pos[i - 1][1], pos[i][2] - pos[i - 1][2]));
    const bacc = [0]; for (let i = 1; i < base.length; i++) bacc.push(bacc[i - 1] + Math.hypot(base[i][0] - base[i - 1][0], base[i][2] - base[i - 1][2]));
    const C = { pos, acc, Lc: acc[nc - 1], base, nc, q, Pd, T: lp.carry, helix: true };
    C.car = t => { const p = along(C, carryA({ lp, C }, t)); return [p[0], p[1] - HANG, p[2]]; };
    C.spin = t => [0, smooth(clamp(t / lp.carry * 1.15, 0, 1)) * TAU * 3];
    C.camAt = t => { const k = clamp(carryA({ lp, C }, t) / C.Lc, 0, 1), i = Math.min(base.length - 2, Math.floor(k * (base.length - 1))); return [base[i], base[i + 1]]; };
    C.ev = [];
    return C;
  }
  // ---- secuencia por tramos (lp.seq): puntos del pasillo entre la diana y la pista en s1 ----
  // seq.pts: [{ f (0..1 a lo largo del pasillo desde la diana), dy (altura sobre la recta diana→pista), lo (desvío lateral), up (subir en el sitio),
  //   h (bote: altura de la parábola sobre el extremo más alto), v (recta a v m/s), wob (rebotes de la recta), spin [vueltas de morro, de lado], hold (s quieto) }]
  // seq.end: el último tramo hasta la pista. seq.T: duración total (se estira o encoge todo por igual)
  function prepSeq(lp) {
    const TR = R.T, CL = TR.CL, N = CL.length, q = CL[((lp.s1 % N) + N) % N], A = lp.tg, Q = lp.seq, PL = lp.path;
    const Pd = [q.x, q.y + .55, q.z];
    let sT = 0, bd = 1e18; for (const p of PL) { const d = (p.x - A.x) ** 2 + (p.z - A.z) ** 2; if (d < bd) { bd = d; sT = p.s; } }
    const pathAt = s => { let i = 0; while (i < PL.length - 2 && PL[i + 1].s < s) i++; const a = PL[i], b = PL[i + 1], u = clamp((s - a.s) / ((b.s - a.s) || 1), 0, 1); return [a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u, a.dx, a.dz]; };
    const K = [[A.x, A.y - .6, A.z]], segs = [];
    for (const k of [...(Q.pts || []), { ...(Q.end || {}), end: true }]) {
      const pr = K.at(-1); let p;
      if (k.end) p = Pd;
      else if (k.up != null) p = [pr[0], pr[1] + k.up, pr[2]];
      else {
        const [x, z, dx, dz] = pathAt(sT + k.f * (PL.L - sT)), lo = k.lo || 0, x2 = x - dz * lo, z2 = z + dx * lo;
        // ga: a tantos metros del suelo; gd: a la altura de la diana sobre su suelo (la bolsa del canguro); si no, sobre la recta de la diana a la pista
        p = [x2, k.ga != null ? groundH(x2, z2) + k.ga : k.gd != null ? groundH(x2, z2) + (A.y - groundH(A.x, A.z)) + k.gd : A.y + (Pd[1] - A.y) * k.f + (k.dy || 0), z2];
      }
      const d = Math.hypot(p[0] - pr[0], p[1] - pr[1], p[2] - pr[2]);
      let T, ya = 0, vy0 = 0;
      if (k.v) T = Math.max(.15, d / k.v);
      else { ya = Math.max(pr[1], p[1]) + (k.h ?? 4); vy0 = Math.sqrt(2 * G * (ya - pr[1])); T = vy0 / G + Math.sqrt(2 * (ya - p[1]) / G); }
      segs.push({ a: pr, b: p, T, vy0, line: !!k.v, wob: k.wob || 0, nb: k.nb || 4, ease: k.ease, spin: k.spin || [0, 0], hold: k.hold || 0, k, i: segs.length });
      K.push(p);
    }
    let raw = 0; for (const g of segs) { g.t0 = raw + g.hold; raw = g.t0 + g.T; }
    const W = Q.T ? Q.T / raw : 1;   // estira el tiempo: todo dura Q.T
    for (const g of segs) { g.t0 *= W; g.T *= W; g.hold *= W; }
    for (let i = 0; i < segs.length; i++) { const g = segs[i], dx = g.b[0] - g.a[0], dz = g.b[2] - g.a[2]; g.yaw = Math.hypot(dx, dz) > 1 ? Math.atan2(dx, dz) : null; }
    for (let i = segs.length - 1; i >= 0; i--) if (segs[i].yaw == null) segs[i].yaw = segs[i + 1]?.yaw ?? lp.lip.yaw;
    const T = W * raw;
    const segAt = t => { let i = 0; while (i < segs.length - 1 && t >= segs[i].t0 + segs[i].T) i++; return segs[i]; };
    const C = { T, K, segs, q, Pd: { x: Pd[0], y: Pd[1], z: Pd[2] }, segAt, W };
    C.u = t => { const g = segAt(t); return [g, clamp((t - g.t0) / g.T, 0, 1)]; };
    C.car = t => {
      const [g, u] = C.u(t), a = g.a, b = g.b;
      if (g.line) { const e = g.ease ? smooth(u) : u, w = g.wob ? Math.abs(Math.sin(Math.PI * u * g.nb)) * g.wob : 0; return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + w, a[2] + (b[2] - a[2]) * e]; }
      const tt = u * g.T / W; return [a[0] + (b[0] - a[0]) * u, a[1] + g.vy0 * tt - G * tt * tt / 2, a[2] + (b[2] - a[2]) * u];
    };
    C.spin = t => { const [g, u] = C.u(t), e = smooth(u); return [g.spin[0] * TAU * e, g.spin[1] * TAU * e]; };
    C.camAt = t => { const p = C.car(t), n = C.car(t + .3); return [p, n]; };
    C.ev = segs.map(g => ({ t: g.t0 + g.T, i: g.i, at: g.b, kind: g.k.ev || (g.k.end ? 'end' : 'hop') }));
    C.ev.unshift(...segs.filter(g => g.hold > 0 || g.k.go).map(g => ({ t: g.t0, i: g.i, at: g.a, kind: g.k.go || 'go' })));
    C.ev.sort((a, b) => a.t - b.t);
    return C;
  }
  const prep = lp => lp.seq ? prepSeq(lp) : prepHelix(lp);
  const lerp3 = (P, i, f) => { const a = P[i], b = P[Math.min(P.length - 1, i + 1)]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  function along(C, a) {   // punto del recorrido a a metros (más allá del final sigue recto)
    const { pos, acc } = C, n = pos.length;
    if (a >= acc[n - 1]) { const p = pos[n - 1], q = pos[n - 2], d = acc[n - 1] - acc[n - 2] || 1, e = a - acc[n - 1]; return [p[0] + (p[0] - q[0]) / d * e, p[1] + (p[1] - q[1]) / d * e, p[2] + (p[2] - q[2]) / d * e]; }
    let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (acc[m] <= a) lo = m; else hi = m; }
    return lerp3(pos, lo, (a - acc[lo]) / ((acc[lo + 1] - acc[lo]) || 1));
  }
  // cuerpo en reposo: la cabeza detrás de la perla mirando a la rampa, el cuerpo ondulando hacia fuera y hacia abajo
  function idleAt(L, s, clk, dy = 0) {
    const lp = L.lp, d = lp.lip, ox = -d.dz, oz = d.dx, k = Math.min(1, s / 6), w1 = Math.sin(s * .19 - clk * 1.7) * 4.2 * k, w2 = Math.sin(s * .27 - clk * 2.1) * 1.4 * k;
    const x = lp.tg.x + d.dx * (2.4 + s * .3) + ox * w1, z = lp.tg.z + d.dz * (2.4 + s * .3) + oz * w1;
    return [x, Math.max(.8, lp.tg.y + .4 - s * .5 + w2 + dy), z];
  }
  // la columna del personaje según su modo: σ = metros desde la cabeza hacia la cola
  function spineFn(L, st) {
    const clk = st.clk;
    if (st.m === 'idle') return s => idleAt(L, s, clk);
    if (st.m === 'back') { const dy = -28 * (1 - smooth(clamp(st.t / BACK_T, 0, 1))); return s => idleAt(L, s, clk, dy); }
    const Ah = st.m === 'carry' ? carryA(L, st.t) + NECK : L.C.Lc + NECK + 42 * st.t;
    return s => { const a = Ah - s; return a >= 0 ? along(L.C, a) : idleAt(L, -a + 2.4, clk); };
  }
  const carryA = (L, t) => { const k = clamp(t / L.lp.carry, 0, 1); return L.C.Lc * (1.25 * k - .25 * k * k); };

  // ---- estado de cada salto: modo del personaje (idle, carry, exit, back), tiempo, de quién tira ----
  function sync() {
    if (RACE.R === R) return;
    R = RACE.R; LS = [];
    if (!R || !R.leaps || !R.leaps.length) return;
    R.leapCtl = ctl;
    for (const lp of R.leaps) {
      const L = { lp, C: null, m: 'idle', t: 0, owner: null, actor: null, lastU: -1e9, lamp: 'off' };
      L.C = prep(lp); if (lp.seq) lp.carry = L.C.T; LS.push(L);
      if (lp.actor) import(`./leaps/${lp.actor}.js`).then(mod => { if (RACE.R && RACE.R.leaps === R.leaps && R.leaps.includes(lp)) { L.actor = mod.build({ ...actorCtx(), lp, C: L.C, groundH: (x, z) => groundH(x, z, 1e4), water: R.T.rawWater }); render(L, stateOf(L)); } }).catch(e => console.warn('leap actor', e));
    }
  }
  const ownerT = L => L.owner === 'me' ? (getS().leap?.L === L ? getS().leap.t : null) : L.owner?.leap?.L === L ? L.owner.leap.t : null;
  function stateOf(L) {
    let m = L.m, t = L.t;
    if (m === 'carry') { const ot = ownerT(L); if (ot == null) { m = L.m = 'exit'; t = L.t = 0; } else t = ot; }
    return { m, t, clk: RACE.t || 0 };
  }
  // pinta el personaje y la perla (también desde la repetición)
  function render(L, st) {
    const lp = L.lp, idle = st.m === 'idle' || (st.m === 'back' && st.t > BACK_T * .85);
    lp.pearl.visible = idle;
    if (idle) { lp.halo.rotation.set(Math.PI / 2 + Math.sin(st.clk * .7) * .3, st.clk * 1.3, 0); lp.pearl.children[0].scale.setScalar(1 + Math.sin(st.clk * 5) * .08); }
    if (!L.actor) return;
    const C = L.C, o = { vis: !(st.m === 'exit' && st.t > EXIT_T), clk: st.clk, mode: st.m, t: st.t, lp, C };
    if (C.helix) {   // el dragón: su columna, la boca y el fuego
      o.at = spineFn(L, st); o.open = st.m === 'idle' ? .75 + Math.sin(st.clk * 2.3) * .15 : st.m === 'carry' ? .25 : .5; o.fire = 0;
      if (st.m === 'carry') { const k = st.t / lp.carry; o.fire = Math.max(0, Math.sin(k * Math.PI * 3)) ** 2 * (k > .12 ? 1 : 0); }
      if (st.m === 'exit') o.fire = clamp(1 - st.t / .7, 0, 1);
    } else if (st.m === 'carry') { const [g, u] = C.u(st.t); o.car = carryPose({ L }, st.t); o.seg = g.i; o.u = u; o.k = clamp(st.t / C.T, 0, 1); }
    L.actor.pose(o);
  }
  function tick(t, dt) {
    sync();
    for (const L of LS) {
      if (L.m === 'exit') { L.t += dt; if (L.t > EXIT_T && !L.C.helix) { L.m = 'back'; L.t = 0; } else if (L.t > EXIT_T) { const h = spineFn(L, { m: 'exit', t: EXIT_T, clk: RACE.t })(0); for (let k = 0; k < 30; k++) spawn(k % 2 ? 0xf4f0e8 : 0xd8d0c4, _v.set(h[0], h[1], h[2]).clone(), new THREE.Vector3((Math.random() - .5) * 16, (Math.random() - .5) * 10, (Math.random() - .5) * 16), 1.2, Math.random() * .6 + .6, { basic: true, drag: 2 }); L.m = 'back'; L.t = 0; } }
      else if (L.m === 'back') { L.t += dt; if (L.t > BACK_T) { L.m = 'idle'; L.t = 0; } }
      render(L, stateOf(L));
    }
  }
  const snap = () => LS.length ? LS.map(L => { const st = stateOf(L); return [MODE.indexOf(st.m), st.t, st.clk]; }) : null;
  function show(a) { sync(); if (!a) return; LS.forEach((L, i) => { const s = a[i]; if (s) render(L, { m: MODE[s[0]], t: s[1], clk: s[2] }); }); }
  function reset() { for (const L of LS) { L.m = 'idle'; L.t = 0; L.owner = null; L.lastU = -1e9; } }

  // ---- vuelo: desde el labio, sin control; ¿pasa por la perla? ----
  const flyAt = (F, t) => [F.x + F.vx * t, F.y + F.vy * t - G * t * t / 2, F.z + F.vz * t];
  function launch(L, x, y, z, spd, h) {
    const lp = L.lp, vh = spd * Math.cos(lp.th);
    return { L, ph: 'fly', t: 0, F: { x, y, z, vx: Math.sin(h) * vh, vz: Math.cos(h) * vh, vy: spd * Math.sin(lp.th), h, vh } };
  }
  // ¿la perla está en la trayectoria? (para la luz y para los rivales): distancia mínima y hacia dónde se falla
  function predict(L, x, y, z, spd, h) {
    const lp = L.lp, F = launch(L, x, y, z, spd, h).F; let best = 1e9, bt = 0;
    for (let t = 0; t < 2.2; t += .02) { const p = flyAt(F, t), d = Math.hypot(p[0] - lp.tg.x, p[1] - lp.tg.y, p[2] - lp.tg.z); if (d < best) { best = d; bt = t; } }
    const p = flyAt(F, bt), dy = p[1] - lp.tg.y, dl = (p[0] - lp.tg.x) * -lp.lip.dz + (p[2] - lp.tg.z) * lp.lip.dx;
    return { d: best, dy, dl, hit: best < lp.tg.r };
  }
  // un paso de la secuencia (jugador o rival): devuelve la pose y cambia de fase al acertar, fallar o acabar
  function seqStep(Q, dt, who) {
    const L = Q.L, lp = L.lp; Q.t += dt;
    if (Q.ph === 'fly') {
      const F = Q.F, a = flyAt(F, Q.t - dt), b = flyAt(F, Q.t);
      if (L.m === 'idle') {   // ¿atraviesa la perla en este paso?
        const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], l2 = ax * ax + ay * ay + az * az || 1;
        const u = clamp(((lp.tg.x - a[0]) * ax + (lp.tg.y - .6 - a[1]) * ay + (lp.tg.z - a[2]) * az) / l2, 0, 1);
        if (Math.hypot(a[0] + ax * u - lp.tg.x, a[1] + ay * u + .6 - lp.tg.y, a[2] + az * u - lp.tg.z) < lp.tg.r) {
          Q.ph = 'carry'; Q.t = 0; L.m = 'carry'; L.t = 0; L.owner = who; (lp.stats ||= { hit: 0, miss: 0 }).hit++;
          sfx(lp.snd?.hit ?? 'dragon', lp.tg.x, lp.tg.y, lp.tg.z);
          const fc = lp.fx?.hit ?? [0xfff2c8, 0xf2c230, 0xff6a20];
          for (let k = 0; k < 40; k++) spawn(fc[k % fc.length], new THREE.Vector3(lp.tg.x, lp.tg.y, lp.tg.z), new THREE.Vector3((Math.random() - .5) * 26, (Math.random() - .5) * 20, (Math.random() - .5) * 26), .7, Math.random() * .3 + .25, { basic: true });
          return carryPose(Q, 0);
        }
      }
      const al = (b[0] - lp.lip.x) * lp.lip.dx + (b[2] - lp.lip.z) * lp.lip.dz;
      if (al > lp.D + lp.tg.r + 3 || b[1] < lp.tg.y - lp.tg.r - 3) {   // pasó de largo: de vuelta a la pista, a tumbos
        const TR = R.T, N = TR.N, si = Math.round(lp.sR + lp.land), q = TR.CL[((si % N) + N) % N];
        const T = MISS_T, tx = q.x, tz = q.z, ty = q.y + .5;
        (lp.stats ||= { hit: 0, miss: 0 }).miss++;
        Q.ph = 'miss'; Q.t = 0; Q.M = { x: b[0], y: b[1], z: b[2], vx: (tx - b[0]) / T, vz: (tz - b[2]) / T, vy: (ty - b[1] + .5 * G * T * T) / T, h0: F.h, h1: q.h, q, si, sd: Math.random() < .5 ? 1 : -1 };
        for (let k = 0; k < 24; k++) spawn(k % 2 ? 0xffffff : 0xffe070, new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3((Math.random() - .5) * 14, (Math.random() - .5) * 10, (Math.random() - .5) * 14), .5, .35, { basic: true });
        sfx('boing', b[0], b[1], b[2]);
        return missPose(Q, 0);
      }
      const vy = F.vy - G * Q.t;
      return { x: b[0], y: b[1], z: b[2], yaw: F.h, rx: -Math.atan2(vy, F.vh) * .7, rz: 0, vx: F.vx, vy, vz: F.vz };
    }
    if (Q.ph === 'carry') {
      for (const ev of L.C.ev) if (ev.t > Q.t - dt && ev.t <= Q.t && ev.t < lp.carry) evFx(lp, ev);
      if (Q.t >= lp.carry) { const e = L.C.car(lp.carry); evFx(lp, { kind: 'end', at: e }); Q.ph = 'done'; L.m = 'exit'; L.t = 0; L.owner = null; return { ...carryPose(Q, lp.carry), done: 'hit' }; } return carryPose(Q, Q.t); }
    if (Q.ph === 'miss') { if (Q.t >= MISS_T) { Q.ph = 'done'; return { ...missPose(Q, MISS_T), done: 'miss' }; } return missPose(Q, Q.t); }
    return null;
  }
  // un momento de la secuencia (cada bote, la salida, el final): su sonido y su lluvia de partículas
  function evFx(lp, ev) {
    const sn = lp.snd?.[ev.kind], [x, y, z] = ev.at; if (sn) sfx(sn, x, y, z);
    const fc = lp.fx?.[ev.kind]; if (fc) for (let k = 0; k < 26; k++) spawn(fc[k % fc.length], new THREE.Vector3(x, y, z), new THREE.Vector3((Math.random() - .5) * 18, Math.random() * 12, (Math.random() - .5) * 18), .6, Math.random() * .3 + .3, { basic: true });
  }
  function carryPose(Q, t) {
    const L = Q.L, C = L.C;
    if (!C.helix) {   // secuencia: posición del recorrido, rumbo del tramo (enlazado con el anterior) y los giros del coche
      const p = C.car(t), n = C.car(t + .04), vx = (n[0] - p[0]) / .04, vy = (n[1] - p[1]) / .04, vz = (n[2] - p[2]) / .04, [g, u] = C.u(t), sp = C.spin(t);
      const py = g.i ? C.segs[g.i - 1].yaw : L.lp.lip.yaw, yaw = py + angDiff(g.yaw, py) * smooth(clamp(u * 3, 0, 1));
      const sw = g.k.sw ? Math.sin(t * 4.2) * g.k.sw * Math.sin(Math.PI * u) : 0;
      return { x: p[0], y: p[1], z: p[2], yaw, rx: -Math.atan2(vy, Math.max(4, Math.hypot(vx, vz))) * .5 + sp[0], rz: sp[1] + sw, vx, vy, vz };
    }
    const a = carryA(L, t), p = along(L.C, a), n = along(L.C, a + 1.5), dx = n[0] - p[0], dy = n[1] - p[1], dz = n[2] - p[2], hl = Math.hypot(dx, dz) || 1e-3;
    const k = t / L.lp.carry, spd = (L.C.Lc / L.lp.carry) * (1.25 - .5 * k);
    return { x: p[0], y: p[1] - HANG, z: p[2], yaw: Math.atan2(dx, dz), rx: -Math.atan2(dy, hl), rz: smooth(clamp(k * 1.15, 0, 1)) * TAU * 3, vx: dx / 1.5 * spd, vy: dy / 1.5 * spd, vz: dz / 1.5 * spd };
  }
  function missPose(Q, t) {
    const M = Q.M, k = t / MISS_T, e = smooth(k);
    return { x: M.x + M.vx * t, y: M.y + M.vy * t - G * t * t / 2, z: M.z + M.vz * t, yaw: M.h0 + angDiff(M.h1, M.h0) * e, rx: M.sd * e * TAU, rz: -M.sd * e * TAU * 2, vx: M.vx, vy: M.vy - G * t, vz: M.vz };
  }

  // ---- el jugador ----
  const me = { pose: null };
  function playerRace(dt) {   // en raceStep: detecta el salto y colorea la luz; true mientras dura (sin barrera ni rescates)
    sync(); const S = getS(); if (!LS.length) return false;
    if (S.leap) return true;
    for (const L of LS) {
      if (RACE.go !== null && !RACE.done && L.m === 'idle' && (seen[RACE.id] || 0) < TIPS && RACE.idx >= 0) {
        const n = R.T.CL.length, far = (((L.lp.sR - RACE.idx) % n) + n) % n / n * R.T.L;
        if (far < 200 && far > 60 && !L.told) { L.told = true; note(RACE.id, (seen[RACE.id] || 0) + 1); tip(Math.round(L.lp.v * 3.6), SAVES[RACE.id] ?? 3, L.lp.side); } else if (far > 260) L.told = false;
      }
      const lp = L.lp, d = lp.lip, u = (S.x - d.x) * d.dx + (S.z - d.z) * d.dz, v = (S.x - d.x) * -d.dz + (S.z - d.z) * d.dx, spd = Math.hypot(S.vx, S.vz), h = Math.atan2(S.vx, S.vz);
      // luz: solo cuando vienes hacia la rampa
      let lamp = 'off';
      if (u > -75 && u < 0 && Math.abs(angDiff(h, d.yaw)) < .7 && spd > 8 && !S.grind && !S.wall) {
        const c = Math.cos(angDiff(h, d.yaw)), back = -u / Math.max(.3, c), lx = S.x + Math.sin(h) * back, lz = S.z + Math.cos(h) * back, lv = (lx - d.x) * -d.dz + (lz - d.z) * d.dx;
        if (Math.abs(lv) < 3.5) { if (L.m !== 'idle') lamp = Math.floor((RACE.t || 0) * 4) % 2 ? 'fast' : 'off'; else { const p = predict(L, lx, d.y, lz, spd, h); lamp = p.hit ? 'ok' : Math.abs(p.dl) > Math.abs(p.dy) ? 'aim' : p.dy > 0 ? 'fast' : 'slow'; } }
      }
      if (lamp !== L.lamp) { L.lamp = lamp; lp.lampM.color.setHex(LAMP[lamp]); lp.halo.material.color.setHex(lamp === 'off' ? 0xf2c230 : LAMP[lamp]); }
      if (u < -lp.rL && u > -lp.rL - 8) L.vFoot = spd; else if (u < -lp.rL - 8 || u > 4) L.vFoot = null;   // la velocidad que cuenta es la de antes de la rampa (la del cartel)
      // despegue: cruzas el labio por encima de la rampa
      if (L.lastU < 0 && u >= 0 && u < 4 && Math.abs(v) < 3.2 && S.y > d.y - 1.2 && S.y < d.y + 2.5 && spd > 5) {
        if (S.drifting) endDrift(true);
        S.grind = S.wall = S.lip = S.mag = S.manual = S.trick = S.vflip = S.chute = S.hop = null; S.trickBuf = null; S.grounded = false; S.apex = null;
        const v0 = L.vFoot ?? spd, pr = predict(L, S.x, Math.max(S.y, d.y), S.z, v0, h);
        S.leap = launch(L, S.x, Math.max(S.y, d.y), S.z, v0, h); L.vFoot = null;
        S.leap.why = L.m !== 'idle' ? ['OCUPADO', '#ff4a4a'] : Math.abs(pr.dl) > Math.abs(pr.dy) ? ['TORCIDO', '#ffa020'] : pr.dy > 0 ? ['MUY RÁPIDO', '#ff4a4a'] : ['MUY LENTO', '#5a9aff'];   // con el color de la luz del pórtico S.leap.si = lp.sR; L.lastU = u; L.lamp = 'off'; lp.lampM.color.setHex(LAMP.off);
        sfx('jump'); return true;
      }
      L.lastU = u;
    }
    return false;
  }
  function carStep(dt) {   // en step(): mueve el coche mientras dura el salto
    const S = getS(), Q = S.leap; S.trick = S.vflip = S.chute = null; S.trickBuf = null; S.w = 0; S.grounded = false; S.airT = 0; S.drifting = false;
    const was = Q.ph, p = seqStep(Q, dt, 'me'); if (!p) { S.leap = null; return; }
    S.x = p.x; S.y = p.y; S.z = p.z; S.yaw = p.yaw; S.vx = p.vx; S.vy = p.vy; S.vz = p.vz; me.pose = p;
    if (was === 'fly' && Q.ph === 'carry') { cam.p.copy(H.camPos); cam.l.copy(H.camLook); pop('¡' + (Q.L.lp.name || 'ATAJO') + '!', '#f2c230'); RACE.slow = .3; }
    if (p.done === 'hit') {   // te suelta lanzado por la pista en s1
      const q = Q.L.C.q; S.leap = null; S.yaw = q.h; S.vx = q.dx * RELEASE_V; S.vz = q.dz * RELEASE_V; S.vy = -1; S.boost = Math.max(S.boost, .9); S.apex = null;
      sfx(Q.L.lp.snd?.rel ?? 'fire', S.x, S.y, S.z); showTrick('¡ATAJO!', addCombo(Q.L.lp.combo || 'ATAJO', 1000)); note(RACE.id, 9);
    } else if (p.done === 'miss') {
      const M = Q.M; S.leap = null; S.yaw = M.h1; S.vx = M.q.dx * MISS_V; S.vz = M.q.dz * MISS_V; S.vy = -2; S.apex = null;
      pop('¡CASI! ' + Q.why[0], Q.why[1]); sfx('land');
    }
  }
  function tiltPose(tilt) { const p = me.pose; if (p) tilt.rotation.set(p.rx, 0, p.rz); }
  function camPose(camPos, camLook, dt) {   // cámara de cine mientras te lleva: de lado, siguiendo la curva sin el tirabuzón
    const Q = getS().leap; if (!Q || Q.ph !== 'carry') return;
    if (!Q.L.C.helix) {   // secuencia: de lado respecto a la dirección general (de la diana a la pista), algo adelantada y por encima
      const L = Q.L, lp = L.lp, C = L.C, p = me.pose, ex = C.Pd.x - lp.tg.x, ez = C.Pd.z - lp.tg.z, el = Math.hypot(ex, ez) || 1, fx = ex / el, fz = ez / el, sd = -lp.side, cd = lp.camD ?? 26;
      cam.p.lerp(_v.set(p.x + fx * 6 - fz * sd * cd, p.y + (lp.camH ?? 8), p.z + fz * 6 + fx * sd * cd), Math.min(1, dt * 2.2));
      cam.l.lerp(_v.set(p.x, p.y, p.z), Math.min(1, dt * 7));
      camPos.copy(cam.p); camLook.copy(cam.l); return;
    }
    const L = Q.L, C = L.C, k = clamp(carryA(L, Q.t) / C.Lc, 0, 1), i = Math.min(C.base.length - 2, Math.floor(k * (C.base.length - 1))), b = C.base[i], b2 = C.base[i + 1];
    const tx = b2[0] - b[0], tz = b2[2] - b[2], tl = Math.hypot(tx, tz) || 1, fx = tx / tl, fz = tz / tl, sd = -L.lp.side, p = me.pose;
    cam.p.lerp(_v.set(b[0] + fx * 5 - fz * sd * 24, b[1] + 7, b[2] + fz * 5 + fx * sd * 24), Math.min(1, dt * 2.4));   // de lado y algo adelantada: el cuerpo, que va detrás, no tapa el coche
    cam.l.lerp(_v.set(p.x, p.y, p.z), Math.min(1, dt * 7));
    camPos.copy(cam.p); camLook.copy(cam.l);
  }
  function idx() {   // índice de pista mientras dura: lo recorrido del atajo (o de la vuelta a la pista)
    const Q = getS().leap, L = Q.L, lp = L.lp, N = R.T.N, s0 = lp.sR;
    let s = s0;
    if (Q.ph === 'carry') s = s0 + (((lp.s1 - s0) % N) + N) % N * clamp(Q.t / lp.carry, 0, 1);
    else if (Q.ph === 'miss') s = s0 + lp.land * clamp(Q.t / MISS_T, 0, 1);
    return ((Math.round(s) % N) + N) % N;
  }

  // ---- rivales: deciden una vez por vuelta al acercarse; aciertan más o menos según su carácter ----
  function rival(r, dt) {
    if (!LS.length) return false;
    if (r.leap) {
      const Q = r.leap, C = r.C;
      let p;
      if (Q.ph === 'run') {   // hacia el labio por el bastión
        Q.t += dt; const k = clamp(Q.t / Q.T, 0, 1), d = Q.L.lp.lip, x = Q.x0 + (d.x - Q.x0) * k, z = Q.z0 + (d.z - Q.z0) * k;
        const y = H.groundH(x, z, d.y + 3);
        p = { x, y, z, yaw: Q.h, rx: 0, rz: 0, vx: (d.x - Q.x0) / Q.T, vy: 0, vz: (d.z - Q.z0) / Q.T };
        if (k >= 1) { const nq = launch(Q.L, d.x, d.y, d.z, Q.v, d.yaw + Q.err); Object.assign(Q, nq); Q.t = 0; }
      } else p = seqStep(Q, dt, r);
      if (!p) { r.leap = null; return false; }
      r.x = p.x; r.y = p.y; r.z = p.z; r.vx = p.vx; r.vz = p.vz; r.yaw = p.yaw;
      C.car.position.set(p.x, p.y, p.z); C.car.rotation.y = p.yaw; C.tilt.rotation.set(p.rx, 0, p.rz);
      for (const w of C.wheels) w.sp.rotation.x += 30 * dt / .36;
      const gh = H.groundH(p.x, p.z, p.y + 1), hk = clamp(1 - (p.y - gh) / 12, .3, 1); r.sh.position.set(p.x, gh + .06, p.z); r.sh.rotation.z = p.yaw; r.sh.scale.setScalar(.7 + hk * .3); r.sh.material.opacity = .3 * hk;
      if (p.done) {   // vuelve a su recorrido donde ha caído (más adelante: la clasificación lo nota)
        const q = p.done === 'hit' ? Q.L.C.q : Q.M.q, rt = r.route; let bi = 0, bd = 1e18;
        for (let j = 0; j < rt.length; j++) { const d = (rt[j].x - q.x) ** 2 + (rt[j].z - q.z) ** 2; if (d < bd) { bd = d; bi = j; } }
        const base = r.s - (((r.s % rt.L) + rt.L) % rt.L); let ns = base + rt[bi].s; if (ns < r.s - 1) ns += rt.L;
        r.s = ns; r.v = p.done === 'hit' ? RELEASE_V : MISS_V; r.air = true; r.vy = -1; r.rail = false; r.trick = null; r.off = r.offV = 0; r.leap = null;
      }
      return true;
    }
    const TR = R.T, N = TR.N; r.lpI = TR.near(r.x, r.z, r.lpI);
    for (const L of LS) {
      const lp = L.lp, d = ((lp.sR - r.lpI) % N + N) % N;
      if (d > 120) { r.lpTry = null; continue; }
      if (d > 34 || d < 22 || r.lpTry === lp) continue;
      r.lpTry = lp;   // decide una vez por pasada
      const mine = ((lp.sR - (RACE.idx >= 0 ? RACE.idx : 0)) % N + N) % N, busy = L.m !== 'idle' || RACE.riv.list.some(o => o.leap);
      if (busy || r.air || r.rail || (mine < 230 && RACE.go != null && !RACE.done) || Math.random() > (r.def.leap ?? .5)) continue;
      const hit = Math.random() < (r.def.leapHit ?? .6), dd = Math.hypot(lp.lip.x - r.x, lp.lip.z - r.z), v = Math.max(26, r.v);
      r.leap = { L, ph: 'run', t: 0, T: dd / v, x0: r.x, z0: r.z, y0: r.y, h: Math.atan2(lp.lip.x - r.x, lp.lip.z - r.z), v: hit ? lp.v : lp.v + (Math.random() < .5 ? -6 : 6), err: hit ? 0 : (Math.random() - .5) * .05 };
      return true;
    }
    return false;
  }

  const ctl = { tick, rival, reset, snap, show };
  return { race: playerRace, car: carStep, tilt: tiltPose, cam: camPose, idx, snap, show, reset, ctl };
}
