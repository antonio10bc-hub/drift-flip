// Drift Flip · DECORADO DETALLADO DE RÍO (DISENO.md §17.8). Redibuja lo que circuits.js apunta (R.lots): las casas de la favela con su
// losa, ventanas con reja (muchas ya encendidas a la hora azul), puerta, depósito de agua azul, varillas de hierro, una planta más en
// algunas, tendederos y antenas; las torres blancas de la playa con balcones corridos y ventanas encendidas a trozos; y el paseo con
// palmeras, sombrillas, hamacas, quioscos y gente paseando.
import * as THREE from 'three';
import { Bat, Prefab, makePeople, solids, trackTools, rngFor, hp, shade, TAU } from './kit.js';
import { library, cityTower } from './lib.js';

const LIT = [0xffd890, 0xffe8b8, 0xffc070];

export function build(R, { group, M, anim }) {
  const rng = rngFor('rio:deco'), { rnd, pick, next } = rng;
  const { dist, water, HWS } = trackTools(R);
  const root = new THREE.Group(); root.name = 'deco-rio'; group.add(root);
  const B = new Bat(), SO = solids(), PE = makePeople(rng), PF = [], pf = d => { const p = new Prefab(d); PF.push(p); return p; }, L = library(pf);
  const lots = R.lots;

  // ---------- piezas de la favela ----------
  const tank = pf(Bq => { Bq.box(1.3, 1, 1.3, 0x2a6ac8, 0, .5, 0); Bq.box(1.4, .14, 1.4, 0x1e58b0, 0, 1.06, 0, 0, false); Bq.box(.5, .1, .5, 0x1e58b0, 0, 1.16, 0, 0, false); });
  const dish = pf(Bq => { Bq.box(.08, .8, .08, 0x8a8a90, 0, .4, 0, 0, false); Bq.box(.8, .8, .1, 0xe8e8e8, 0, .95, 0, 0, false, -.4); });
  const banana = L.bananas, palms = L.palms;
  const CLOTH = [0xf4f4f0, 0xd83a4a, 0x3a7ad8, 0xf2c230, 0x5ad06a, 0xf088b0];

  for (const c of lots.casa || []) {
    const { x, z, w, h, y, d } = c, r = k => hp(x, z, k), lod = d > 110;
    const brick = r(1) < .28, wall = brick ? 0xb0603a : c.c, top = y + h;
    B.box(w, h, w, wall, x, y + h / 2, z);
    if (brick && !lod) for (let k = 1; k < h / .9; k++) B.box(w + .04, .06, w + .04, 0x9a5030, x, y + k * .9, z, 0, false);   // juntas
    B.box(w + .5, .3, w + .5, 0xb8b4aa, x, top + .05, z);   // losa que vuela
    if (lod) continue;
    // ventanas (con reja) y puerta en las cuatro caras
    for (const [ax, sd] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
      const n = w > 5.2 ? 2 : 1, k0 = ax * 2 + (sd > 0 ? 1 : 0);
      for (let q = 0; q < n; q++) {
        const t = n === 1 ? 0 : (q - .5) * w * .45, wy = y + Math.min(h - 1.3, 2.2 + (h > 4.8 ? 0 : -.3)), lit = r(10 + k0 * 2 + q) < .5;
        const fx = ax ? x + sd * (w / 2 + .04) : x + t, fz = ax ? z + t : z + sd * (w / 2 + .04), ww = ax ? .1 : 1, wd = ax ? 1 : .1;
        if (lit) B.glow(ww * (ax ? 1 : 1), 1, wd, pick(LIT), fx, wy, fz); else B.box(ww, 1, wd, 0x2a2e3a, fx, wy, fz, 0, false);
        if (r(20 + k0) < .5) for (let g = -1; g <= 1; g++) B.box(ax ? .06 : .05, 1.04, ax ? .05 : .06, 0x2a2a2a, fx + (ax ? sd * .05 : g * .3), wy, fz + (ax ? g * .3 : sd * .05), 0, false);
      }
      if (k0 === (r(3) * 4 | 0) && y < 1) { const fx = ax ? x + sd * (w / 2 + .05) : x - w * .25, fz = ax ? z - w * .25 : z + sd * (w / 2 + .05); B.box(ax ? .1 : .9, 1.9, ax ? .9 : .1, pick([0x3a5a8a, 0x8a3a2a, 0x2a6a4a, 0x5a5a5a]), fx, y + .95, fz, 0, false); }
    }
    // azotea: depósito azul, varillas, otra planta, tendedero o antena
    if (r(4) < .55) tank.put(x + w * .22, top + .2, z - w * .22, r(5) * TAU);
    if (r(6) < .4) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(.07, .8, .07, 0x5a3a2a, x + sx * w * .44, top + .6, z + sz * w * .44, 0, false);
    else if (r(6) < .62 && h < 5.2) {
      const uw = w * .62, uh = 2.6, ux = x - w * .16, uz = z + w * .16, uc = r(7) < .4 ? 0xb0603a : pick([0xe86a5a, 0xf2c230, 0x5ab8e8, 0x8ad86a, 0xf4a0c0, 0xf4f4ec]);
      B.box(uw, uh, uw, uc, ux, top + .2 + uh / 2, uz); B.box(uw + .4, .26, uw + .4, 0xb8b4aa, ux, top + .2 + uh + .1, uz);
      if (r(8) < .6) B.glow(.9, .8, .08, pick(LIT), ux, top + 1.6, uz + uw / 2 + .04); else B.box(.9, .8, .08, 0x2a2e3a, ux, top + 1.6, uz + uw / 2 + .04, 0, false);
      if (d < 30 && y < 1) SO.add(ux, uz, uw, uw, top + .2 + uh);
    } else if (r(6) < .8) {   // tendedero
      for (const s of [-1, 1]) B.box(.08, 1.6, .08, 0x5a5a5a, x + s * w * .4, top + .9, z, 0, false);
      B.box(w * .8, .03, .03, 0x3a3a3a, x, top + 1.6, z, 0, false);
      for (let k = 0; k < 5; k++) B.box(.5, .6 + (k % 2) * .2, .04, CLOTH[(k + (r(9) * 6 | 0)) % 6], x - w * .32 + k * w * .16, top + 1.25, z, 0, false);
    } else dish.put(x - w * .3, top + .2, z + w * .3, r(5) * TAU);
    if (r(11) < .25) banana[r(12) < .5 ? 0 : 1].put(x + w * .7, y, z - w * .4, r(13) * TAU, .8);
  }

  // ---------- torres blancas detrás de la playa ----------
  for (const t of lots.torre || []) cityTower(B, { x: t.x, z: t.z, w: t.w, d: t.dd, h: t.h, c: pick([0xf0ece0, 0xf4f0e8, 0xe8e4d8, 0xf2e8d8]), night: true, lit: LIT, unlit: .72, balc: true, shop: [0xffd890, 0xffe8b8], signs: [0xf2c230, 0x5ad06a, 0xff6a5a], lod: t.d < 70 ? 0 : t.d < 160 ? 1 : 2 });

  // ---------- paseo: palmeras, sombrillas con hamacas, quioscos y gente ----------
  for (const p of lots.palmera || []) {
    palms[hp(p.x, p.z, 1) * 3 | 0].put(p.x, 0, p.z, hp(p.x, p.z, 2) * TAU, .75);
    L.parasol.put(p.x + 8, 0, 209, 0, 1.05, p.c);
    for (const s of [-1, 1]) B.box(.7, .25, 1.8, 0xf4f4f0, p.x + 8 + s * .9, .3, 210.2, 0, false), B.box(.7, .5, .12, 0xf4f4f0, p.x + 8 + s * .9, .6, 209.3, 0, false, -.4);
    if (hp(p.x, 0, 3) < .45) {   // quiosco de coco
      const kx = p.x + 13.5, kz = 208.6;
      B.box(2.4, 2.2, 2, 0x2a8a4a, kx, 1.1, kz); B.box(2.6, .1, 2.2, 0xf4f4f0, kx, 1.2, kz + .1, 0, false); B.box(3.2, .2, 2.8, 0xf2c230, kx, 2.7, kz, 0, true, .1);
      for (const s of [-1, 1]) B.box(.1, .5, .1, 0xd8d0c0, kx + s * 1.4, 2.4, kz + 1.2, 0, false);
      B.glow(1.6, .3, .05, 0xffe8b8, kx, 2.2, kz - 1.04);
      for (let k = 0; k < 4; k++) B.box(.32, .34, .32, 0x6aa84a, kx - .9 + k * .6, 1.4, kz + .9, 0, false);
      SO.add(kx, kz, 2.4, 2, 2.6);
    }
  }
  for (let k = 0; k < 40; k++) { const x = rnd(-170, 50), z = rnd(203.5, 206); if (dist(x, z) < HWS + 1 || water(x, z)) continue; PE.add(x, .05, z, 0, { walk: { ax: x, az: z, bx: x + rnd(-30, 30), bz: z + rnd(-.8, .8), v: rnd(.8, 1.5) }, shirt: pick([0xf2c230, 0x2a9a4a, 0xf4f4f0, 0xd83a4a, 0x3a7ad8, 0xf088b0]) }); }

  B.addTo(root, M);
  for (const p of PF) p.addTo(root, M);
  PE.addTo(root, M, anim);
  void next; void shade;
  return { solids: SO.list, root };
}
