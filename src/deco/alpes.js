// Drift Flip · DECORADO DETALLADO DEL EVEREST (DISENO.md §17.8). Redibuja lo que circuits.js apunta (R.lots): los pinos, ahora abetos de
// cinco pisos con nieve en cada uno, y las casas, ahora albergues de piedra con el piso de arriba encalado, marcos de colores, ventanas
// encendidas, tejado de chapa de color con nieve, leña apilada y un mástil con bandera de oración. Añade estupas blancas con la punta
// dorada, muros de piedras talladas, guirnaldas de banderas de oración de cinco colores entre mástiles, yaks, un campamento de tiendas,
// rocas que asoman de la nieve, bloques de hielo azulado y un monasterio con tejado dorado.
import * as THREE from 'three';
import { Bat, Prefab, makePeople, solids, trackTools, rngFor, hp, TAU } from './kit.js';
import { library, garland, stupa } from './lib.js';

const FLAGS = [0x2a6ad8, 0xf4f4f0, 0xd83a3a, 0x3aa84a, 0xf2c230];

export function build(R, { group, M, anim }) {
  const rng = rngFor('alpes:deco'), { rnd, pick, next } = rng;
  const { dist, kept, HWS } = trackTools(R);
  const root = new THREE.Group(); root.name = 'deco-alpes'; group.add(root);
  const B = new Bat(), SO = solids(), PE = makePeople(rng), PF = [], pf = d => { const p = new Prefab(d); PF.push(p); return p; }, L = library(pf);
  const lots = R.lots;
  const allS = () => R.solid.concat(SO.list);
  const hitSolid = (x, z, m = 0) => allS().some(b => Math.abs(x - b.x) < b.hw + m && Math.abs(z - b.z) < b.hd + m);
  const free = (x, z, m = 0) => dist(x, z) > HWS + 2 + m && !kept(x, z, m) && !hitSolid(x, z, m);

  // ---------- abetos nevados ----------
  const SP = L.snowPines, SPH = [8, 11, 14];
  for (const p of lots.pino || []) { const v = p.h < 9 ? 0 : p.h < 11.5 ? 1 : 2; SP[v].put(p.x, p.y, p.z, hp(p.x, p.z, 1) * TAU, p.h / SPH[v] * 1.05, .9 + hp(p.z, p.x, 2) * .2); }

  // ---------- albergues de piedra ----------
  const mast = pf(Bq => { Bq.box(.18, 7, .18, 0x8a6a4a, 0, 3.5, 0); for (let k = 0; k < 5; k++) Bq.box(.04, .9, .55, FLAGS[k], 0, 6.4 - k * .95, .3, 0, false); });
  for (const c of lots.casa || []) {
    const { x, z, y } = c, r = k => hp(x, z, k), roofC = pick([0x2a8a5a, 0x2a6ad8, 0xc83a3a, 0x3a9a8a]), frame = pick([0x2a6ad8, 0x3aa84a, 0xd83a3a, 0xf2c230]);
    B.box(8, 2.6, 7, 0x8a8478, x, y + 1.3, z); for (let k = 1; k < 3; k++) B.box(8.06, .08, 7.06, 0x6a665c, x, y + k * .85, z, 0, false);
    B.box(8, 2.4, 7, 0xf2eee4, x, y + 3.8, z); B.box(8.1, .3, 7.1, 0x7a3a2a, x, y + 5.05, z, 0, false);
    for (const s of [-1, 1]) { B.box(9, .3, 4.4, roofC, x, y + 5.9, z + s * 1.9, 0, true, s * -.32); B.box(8.6, .22, 3.6, 0xf8fbff, x + .1, y + 6.12, z + s * 1.7, 0, false, s * -.32); }
    B.box(9.2, .3, .4, roofC, x, y + 6.6, z);
    for (const sx of [-2.2, 0, 2.2]) for (const [yy, lo] of [[1.4, 1], [3.8, 0]]) {   // ventanas con marco de color: delante encendidas
      if (lo && sx === 0) { B.box(1.2, 2, .12, 0x6a3a24, x, y + 1, z + 3.56, 0, false); B.box(1.6, .3, .2, frame, x, y + 2.15, z + 3.6, 0, false); continue; }
      B.box(1.5, 1.3, .1, frame, x + sx, y + yy, z + 3.52, 0, false); (r(3 + sx) < .7 ? B.glow : B.box).call(B, 1, .9, .14, r(3 + sx) < .7 ? 0xffd890 : 0x2a2e3a, x + sx, y + yy, z + 3.55, ...(r(3 + sx) < .7 ? [] : [0, false]));
      B.box(.1, 1.3, 1.5, frame, x + 4.02, y + yy, z + sx * .8, 0, false);
    }
    for (let k = 0; k < 4; k++) B.box(2.6, .34, .5, 0x8a5a3a, x - 2.6, y + .17 + k * .34, z - 3.8 + (k % 2) * .1, 0, false);   // leña
    B.box(.6, 1.4, .6, 0x8a8478, x + 2.6, y + 6.8, z - 1.2); B.glow(.3, .3, .3, 0xff9a40, x + 2.6, y + 7.6, z - 1.2);
    mast.put(x + 5.2, y, z + 4, r(6) * TAU);
    if (c.d < 60) SO.add(x, z, 8, 7, y + 6.5);
  }

  // ---------- en los huecos: estupas, muros de piedras talladas, banderas, yaks, rocas y hielo ----------
  const LB = (lots.libre || []).filter(c => !hitSolid(c.x, c.z, 4));
  const RK = L.rocksOf('ever', [0x6a6e7a, 0x7a7e8a, 0x5a5e6a, 0x8a8e9a]);
  const ice = pf(Bq => { Bq.box(3, 4, 2.6, 0xd8eef8, 0, 2, 0, .3, true, .1, .08); Bq.box(2, 3, 2, 0xb8dcf0, 1.2, 1.5, .8, .9, true, -.1); Bq.box(1.6, 5, 1.4, 0xe8f6fc, -.9, 2.5, -.6, 1.4, true, .12); });
  let nStupa = 0;
  for (const c of LB) {
    const u = hp(c.x, c.z, 10), x = c.x + (hp(c.x, c.z, 11) - .5) * 6, z = c.z + (hp(c.x, c.z, 12) - .5) * 6, y = c.y;
    if (!free(x, z, 1)) continue;
    if (u < .05 && c.d > 16 && c.d < 70 && nStupa < 14) { stupa(B, x, z, .8, y); for (let k = 0; k < 4; k++) garland(B, [x, y + 7.9, z], [x + Math.cos(k * 1.57) * 9, y + .5, z + Math.sin(k * 1.57) * 9], 9, FLAGS, { sag: .4, size: [.5, .55] }); SO.add(x, z, 4, 4, y + 8); nStupa++; }
    else if (u < .1 && c.d > 14) {   // muro de piedras talladas, pintadas
      const yaw = hp(x, z, 13) * TAU, Lw = 7;
      B.box(Lw, 1.2, 1.2, 0x8a8478, x, y + .6, z, yaw); B.box(Lw + .2, .2, 1.4, 0x6a665c, x, y + 1.3, z, yaw, false);
      for (let k = 0; k < 6; k++) { const t = -Lw / 2 + .7 + k * 1.15; B.box(.8, .7, .2, pick([0xf4f4f0, 0xf2c230, 0xd83a3a, 0x2a6ad8]), x + Math.cos(yaw) * t, y + 1.75, z - Math.sin(yaw) * t, yaw + .2 * (k % 2), false, .15); }
      if (c.d < 60) SO.add(x, z, Lw, Lw, y + 1.6);
    }
    else if (u < .17 && c.d > 20) {   // dos mástiles con guirnalda de banderas
      const yaw = hp(x, z, 14) * TAU, a = [x + Math.cos(yaw) * 7, z - Math.sin(yaw) * 7], b = [x - Math.cos(yaw) * 7, z + Math.sin(yaw) * 7];
      if (free(a[0], a[1], .5) && free(b[0], b[1], .5)) { mast.put(a[0], y, a[1], 0); mast.put(b[0], y, b[1], 0); garland(B, [a[0], y + 6.8, a[1]], [b[0], y + 6.8, b[1]], 16, FLAGS, { sag: 1.4, size: [.45, .55] }); }
    }
    else if (u < .25 && c.d > 30) { for (let k = 0; k < 3; k++) { const px = x + rnd(-5, 5), pz = z + rnd(-5, 5); if (free(px, pz, 1)) L.yak.put(px, y, pz, rnd(0, TAU), rnd(.9, 1.1)); } }
    else if (u < .4) RK[hp(x, z, 15) * 4 | 0].put(x, y, z, rnd(0, TAU), rnd(.7, 1.6));
    else if (u < .45 && c.d > 40) ice.put(x, y, z, rnd(0, TAU), rnd(.8, 1.4));
  }

  // ---------- campamento: tiendas amarillas y naranjas, banderas y gente ----------
  const big = LB.filter(c => c.d > 40 && c.d < 160).sort((a, b) => hp(a.x, a.z, 30) - hp(b.x, b.z, 30));
  const used = [];
  const take = (r, minD) => { const i = big.findIndex(p => p.d > minD && used.every(q => Math.hypot(p.x - q.x, p.z - q.z) > 60) && free(p.x, p.z, r)); if (i < 0) return null; const p = big.splice(i, 1)[0]; used.push(p); return p; };
  const camp = take(10, 45);
  if (camp) {
    for (let k = 0; k < 9; k++) { const a = k * 2.399, rr = 3 + k * 1.1, px = camp.x + Math.cos(a) * rr, pz = camp.z + Math.sin(a) * rr; if (free(px, pz, 1)) L.tent.put(px, camp.y, pz, rnd(0, TAU), rnd(.9, 1.2), pick([0xf2c230, 0xff8a30, 0xd83a3a, 0x3a8ae8])); }
    garland(B, [camp.x - 8, camp.y + 4, camp.z], [camp.x + 8, camp.y + 4, camp.z + 2], 14, FLAGS, { sag: .8 });
    for (const s of [-1, 1]) B.box(.15, 4.2, .15, 0x8a6a4a, camp.x + s * 8, camp.y + 2.1, camp.z + (s > 0 ? 2 : 0), 0, false);
    for (let k = 0; k < 7; k++) PE.add(camp.x + rnd(-8, 8), camp.y, camp.z + rnd(-8, 8), rnd(0, TAU), { shirt: pick([0xd83a3a, 0xf2c230, 0x3a7ad8, 0xff8a30]), legs: 0x2a2a36 });
    for (let k = 0; k < 4; k++) L.crate.put(camp.x + rnd(-5, 5), camp.y, camp.z + rnd(-5, 5), rnd(0, TAU), rnd(.6, .9));
    if (camp.d < 60) SO.add(camp.x, camp.z, 16, 16, camp.y + 3);
  }

  // ---------- monasterio: muros blancos con franja granate, tejado dorado de dos pisos, estupa y banderas ----------
  const mon = take(16, 60);
  if (mon) {
    const { x, z, y } = mon;
    B.box(18, 3, 14, 0x9a9488, x, y + 1.5, z); B.box(16, 7, 12, 0xf4f0e8, x, y + 6.5, z); B.box(16.2, 1.4, 12.2, 0x7a2a2a, x, y + 9.3, z, 0, false);
    for (let k = -2; k <= 2; k++) { B.box(1, 1.8, .12, 0x2a2a30, x + k * 3, y + 6.5, z + 6.04, 0, false); B.box(1.5, .3, .2, 0xd8a838, x + k * 3, y + 7.6, z + 6.06, 0, false); }
    B.box(3, 3.4, .2, 0x8a2a20, x, y + 4.7, z + 6.06, 0, false); B.box(4, .5, .4, 0xd8a838, x, y + 6.6, z + 6.1, 0, false);
    B.box(19, .6, 15, 0xd8a838, x, y + 10.3, z); B.box(13, 2, 10, 0x7a2a2a, x, y + 11.6, z); B.box(15, .6, 12, 0xd8a838, x, y + 12.9, z); B.box(8, 1.4, 6, 0xe8c050, x, y + 13.8, z);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(.5, .9, .5, 0xe8c050, x + sx * 9.4, y + 11, z + sz * 7.4, 0, false);
    B.box(.4, 2.4, .4, 0xe8c050, x, y + 15.6, z, 0, false);
    stupa(B, x, z + 16, 1, y);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; mast.put(x + Math.cos(a) * 14, y, z + Math.sin(a) * 12, a); }
    for (let k = 0; k < 6; k++) PE.add(x + rnd(-8, 8), y, z + 8 + rnd(0, 5), rnd(0, TAU), { shirt: 0x8a2a2a, legs: 0x8a2a2a });
    if (mon.d < 70) SO.add(x, z, 18, 14, y + 15);
  }

  B.addTo(root, M);
  for (const p of PF) p.addTo(root, M);
  PE.addTo(root, M, anim);
  void next;
  return { solids: SO.list, root };
}
