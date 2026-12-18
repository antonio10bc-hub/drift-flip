// Drift Flip · DECORADO DETALLADO DE LA SABANA (DISENO.md §17.8). Redibuja lo que circuits.js apunta (R.lots): acacias de copa plana,
// baobabs con sus ramas cortas, termiteros con chimeneas y rocas partidas. Añade hierba seca en matas por todo el llano, arbustos,
// manadas de elefantes y cebras pastando, un poblado de chozas redondas con techo de paja dentro de su cerca de espinos y un
// campamento de safari con su porche de madera, tiendas de lona y un todoterreno.
import * as THREE from 'three';
import { Bat, Prefab, makePeople, solids, trackTools, rngFor, hp, TAU } from './kit.js';
import { library, oct } from './lib.js';

export function build(R, { group, M, anim }) {
  const rng = rngFor('sabana:deco'), { rnd, pick, next } = rng;
  const { dist, kept, water, HWS } = trackTools(R);
  const root = new THREE.Group(); root.name = 'deco-sabana'; group.add(root);
  const B = new Bat(), SO = solids(), PE = makePeople(rng), PF = [], pf = d => { const p = new Prefab(d); PF.push(p); return p; }, L = library(pf);
  const lots = R.lots;
  const hitSolid = (x, z, m = 0) => R.solid.some(b => Math.abs(x - b.x) < b.hw + m && Math.abs(z - b.z) < b.hd + m);
  const free = (x, z, m = 0) => dist(x, z) > HWS + 2 + m && !water(x, z) && !kept(x, z, m) && !hitSolid(x, z, m) && Math.hypot(x - 40, z - 30) > 28 + m;
  const herdLane = (x, z) => x > -48 && x < 8 && z > -290 && z < -120;   // por donde cruzan los ñus

  // ---------- lo que ya estaba, con detalle ----------
  const AC = L.acacias, AH = [6, 7.5, 5];
  for (const a of lots.acacia || []) { const v = hp(a.x, a.z, 1) * 3 | 0; AC[v].put(a.x, 0, a.z, hp(a.x, a.z, 2) * TAU, a.h / AH[v], .9 + hp(a.z, a.x, 3) * .2); }
  for (const a of lots.baobab || []) { const v = hp(a.x, a.z, 1) < .5 ? 0 : 1; L.baobabs[v].put(a.x, 0, a.z, hp(a.x, a.z, 2) * TAU, v ? .62 : .78); }
  for (const a of lots.termitero || []) L.termites[hp(a.x, a.z, 1) < .6 ? 0 : 1].put(a.x, 0, a.z, hp(a.x, a.z, 2) * TAU, hp(a.x, a.z, 1) < .6 ? .9 : .7, .92 + hp(a.z, a.x) * .16);
  for (const a of lots.roca || []) {   // bloques partidos e inclinados en vez de una caja
    const r = rngFor('roca' + a.x.toFixed(1) + a.z.toFixed(1));
    const C = [0x9a8a78, 0xa89884, 0x8a7a6a, 0xb0a08c];
    B.box(a.w * .9, a.h, a.d * .85, r.pick(C), a.x, a.h * .32, a.z, r.rnd(0, TAU), true, r.rnd(-.12, .12), r.rnd(-.12, .12));
    B.box(a.w * .55, a.h * .6, a.d * .5, r.pick(C), a.x + r.rnd(-1, 1), a.h * .7, a.z + r.rnd(-1, 1), r.rnd(0, TAU), true, r.rnd(-.25, .25), r.rnd(-.25, .25));
    B.box(a.w * .3, a.h * .3, a.d * .3, 0x7a6a5a, a.x + a.w * .5, a.h * .12, a.z + a.d * .3, r.rnd(0, TAU), true, .2);
    B.box(a.w * .7, .12, a.d * .4, 0x5a6a2a, a.x - a.w * .2, a.h * .82, a.z, r.rnd(0, TAU), false);   // liquen y hierba encima
  }

  // ---------- hierba seca, matas y piedras sueltas por todo el llano ----------
  const G = L.grassDry, SH = L.shrubs, RK = L.rocksOf('sabana', [0xa89884, 0x9a8a78, 0xb8a890]);
  for (let gx = -300; gx < 300; gx += 4.5) for (let gz = -300; gz < 300; gz += 4.5) {
    const u = hp(gx, gz, 5); if (u < .35) continue;
    const x = gx + (hp(gx, gz, 6) - .5) * 4, z = gz + (hp(gx, gz, 7) - .5) * 4, dd = dist(x, z);
    if (dd < HWS + 1.2 || water(x, z) || hitSolid(x, z, .5)) continue;
    if (u > .975 && dd > HWS + 6) SH[hp(x, z, 8) * 3 | 0].put(x, 0, z, u * 40, rnd(.8, 1.5));
    else if (u > .965 && dd > HWS + 4) RK[hp(x, z, 9) * 4 | 0].put(x, 0, z, u * 40, rnd(.3, .6));
    else G[hp(x, z, 10) * 3 | 0].put(x, 0, z, u * 50, rnd(.8, 1.5), .85 + hp(z, x, 11) * .3);
  }

  // ---------- manadas: elefantes y cebras pastando en sitios libres, lejos de la pista ----------
  const spots = (lots.libre || []).filter(c => c.d > 40 && c.d < 150).map(c => ({ x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2, d: c.d })).filter(p => !herdLane(p.x, p.z));
  spots.sort((a, b) => hp(a.x, a.z, 20) - hp(b.x, b.z, 20));
  const used = [];
  const take = (minD, gap) => { const i = spots.findIndex(p => p.d > minD && used.every(q => Math.hypot(p.x - q.x, p.z - q.z) > gap) && free(p.x, p.z, 8)); if (i < 0) return null; const p = spots.splice(i, 1)[0]; used.push(p); return p; };
  for (let k = 0; k < 3; k++) {
    const p = take(45, 60); if (!p) break;
    const yaw = rnd(0, TAU);
    for (let q = 0; q < 5; q++) { const x = p.x + rnd(-9, 9), z = p.z + rnd(-9, 9); if (!free(x, z, 2)) continue; const s = q < 3 ? rnd(1, 1.15) : rnd(.55, .7); L.elephant.put(x, 0, z, yaw + rnd(-.6, .6), s); if (p.d < 60) SO.add(x, z, 3 * s, 4.4 * s, 3.8 * s); }
  }
  for (let k = 0; k < 4; k++) {
    const p = take(35, 50); if (!p) break;
    const yaw = rnd(0, TAU);
    for (let q = 0; q < 8; q++) { const x = p.x + rnd(-8, 8), z = p.z + rnd(-8, 8); if (!free(x, z, 1)) continue; L.zebra.put(x, 0, z, yaw + rnd(-.8, .8), rnd(.9, 1.05)); if (p.d < 60) SO.add(x, z, 1.2, 2.2, 2.4); }
  }

  // ---------- poblado: chozas redondas de barro con techo cónico de paja, cerca de espinos, fuego y gente ----------
  const hut = pf(Bq => {
    oct(Bq, 0, 0, 4.6, 2.4, 1.2, 0xb07a4a);
    Bq.box(1, 1.8, .2, 0x3a2418, 0, .9, 2.3, 0, false);
    for (let k = 0; k < 5; k++) { const s = 5.8 - k * 1.15; oct(Bq, 0, 0, s, .6, 2.6 + k * .55, k % 2 ? 0xc8a060 : 0xb89050, k === 0); }
    Bq.box(.3, .6, .3, 0x8a6a3a, 0, 5.4, 0, 0, false);
  });
  const vill = take(55, 80);
  if (vill) {
    const n = 7, rr = 13;
    for (let k = 0; k < n; k++) { const a = k / n * TAU + .3, x = vill.x + Math.cos(a) * rr, z = vill.z + Math.sin(a) * rr; hut.put(x, 0, z, Math.atan2(vill.x - x, vill.z - z), rnd(.9, 1.1)); if (vill.d < 70) SO.add(x, z, 4.6, 4.6, 5); }
    for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; if (k % 13 === 0) continue; SH[0].put(vill.x + Math.cos(a) * 20, 0, vill.z + Math.sin(a) * 20, a, rnd(.9, 1.2), .8); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; B.box(1.4, .4, .5, 0x8a8478, vill.x + Math.cos(a) * 1.4, .2, vill.z + Math.sin(a) * 1.4, a, false); }
    B.glow(.9, 1, .9, 0xff8a30, vill.x, .6, vill.z); B.glow(.5, .9, .5, 0xffd060, vill.x, 1.2, vill.z);
    for (let k = 0; k < 9; k++) { const a = rnd(0, TAU), r2 = rnd(3, 9); PE.add(vill.x + Math.cos(a) * r2, 0, vill.z + Math.sin(a) * r2, a + Math.PI, { shirt: pick([0xd83a3a, 0xb8203a, 0x3a5ad8, 0xe8902e, 0x8a2a8a]), legs: pick([0xd83a3a, 0x3a5ad8]) }); }
    for (let k = 0; k < 6; k++) L.goat.put(vill.x + rnd(-16, 16), 0, vill.z + rnd(-16, 16), rnd(0, TAU));
  }

  // ---------- campamento de safari: porche de madera sobre pilotes con techo de paja, tiendas de lona y un todoterreno ----------
  const camp = take(45, 80);
  if (camp) {
    const { x, z } = camp, yaw = Math.atan2(...(() => { const p = R.T.CL[R.T.near(x, z)]; return [p.x - x, p.z - z]; })());
    const cs = Math.cos(yaw), sn = Math.sin(yaw), at = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs];
    const P = (w, h, d, c, u, y, v, hull = true, rx = 0) => { const [px, pz] = at(u, v); B.box(w, h, d, c, px, y, pz, yaw, hull, rx); };
    for (let i = -2; i <= 2; i++) for (const j of [-1, 1]) P(.4, 2.2, .4, 0x5a4030, i * 4, 1.1, j * 4);
    P(18, .3, 10, 0x8a6040, 0, 2.3, 0); for (let i = -8; i <= 8; i += 2) P(.3, .9, .2, 0x6a4a30, i, 2.9, 4.9, false); P(18, .14, .14, 0x6a4a30, 0, 3.3, 4.9, false);
    P(10, 3, 6, 0xd8c8a8, -2, 4, -1); for (let i = -1; i <= 1; i++) P(1.4, 1.4, .1, 0x3a2a20, -2 + i * 3, 4, 2.06, false);
    P(20, .5, 7, 0xc8a060, 0, 6.8, -2.6, true, .5); P(20, .5, 7, 0xb89050, 0, 6.8, 2.6, true, -.5); P(20, .5, .7, 0x9a7a40, 0, 8.4, 0);
    for (let k = 0; k < 4; k++) { const [px, pz] = at(-8 + k * 5.2, 14); L.tent.put(px, 0, pz, yaw + Math.PI, 1.3, 0xe8dcc0); }
    { const [px, pz] = at(12, 8); L.jeep.put(px, 0, pz, yaw + .6, 1, 0xd8c8a0); }
    { const [px, pz] = at(-12, 8); L.jeep.put(px, 0, pz, yaw - .3, 1, 0x5a7a4a); }
    for (let k = 0; k < 5; k++) { const [px, pz] = at(rnd(-7, 7), rnd(1, 3.5)); PE.add(px, 2.45, pz, yaw + rnd(-.5, .5), { shirt: pick([0xe8dcc0, 0x8a9a6a, 0xf4f4f0, 0x5a7a4a]) }); }
    for (const [u, v] of [[-10, 0], [10, 0]]) { const [px, pz] = at(u, v); L.acacias[0].put(px, 0, pz, rnd(0, TAU), 1.1); }
    if (camp.d < 60) { const [px, pz] = at(0, 0); SO.add(px, pz, 20, 20, 8); }
  }

  // ---------- más acacias sueltas y algún baobab en los huecos lejanos ----------
  for (const c of spots.slice(0, 60)) { const x = c.x + rnd(-3, 3), z = c.z + rnd(-3, 3); if (!free(x, z, 4)) continue; if (hp(c.x, c.z, 30) < .7) AC[hp(c.x, c.z, 31) * 3 | 0].put(x, 0, z, rnd(0, TAU), rnd(.9, 1.2)); else L.baobabs[0].put(x, 0, z, rnd(0, TAU), rnd(.7, .9)); if (c.d < 60) SO.add(x, z, 2, 2, 8); }

  B.addTo(root, M);
  for (const p of PF) p.addTo(root, M);
  PE.addTo(root, M, anim);
  void next;
  return { solids: SO.list, root };
}
