// Drift Flip · DECORADO DETALLADO DE CAPADOCIA (DISENO.md §17.8). Redibuja lo que circuits.js apunta (R.lots): chimeneas de hadas
// redondeadas con vetas de colores, cuello estrecho y sombrero de basalto que vuela, ventanas y puertas de cueva, palomares y algún farol;
// y las viñas, con sus postes, alambre y racimos. Añade álamos en hilera, albaricoqueros, matas y piedras, un peñón-castillo excavado
// con casas de piedra a sus pies, y globos en el suelo inflándose con su quemador y la gente alrededor.
import * as THREE from 'three';
import { Bat, Prefab, makePeople, solids, trackTools, rngFor, hp, shade, TAU } from './kit.js';
import { library, oct } from './lib.js';

const STRATA = [0xead0ac, 0xe2bc94, 0xf0dcbc, 0xd8a888, 0xe8c8a0];

export function build(R, { group, M, anim }) {
  const rng = rngFor('capadocia:deco'), { rnd, pick, next } = rng;
  const { dist, kept, HWS } = trackTools(R);
  const root = new THREE.Group(); root.name = 'deco-capadocia'; group.add(root);
  const B = new Bat(), SO = solids(), PE = makePeople(rng), PF = [], pf = d => { const p = new Prefab(d); PF.push(p); return p; }, L = library(pf);
  const lots = R.lots;
  const hitSolid = (x, z, m = 0) => R.solid.some(b => Math.abs(x - b.x) < b.hw + m && Math.abs(z - b.z) < b.hd + m);
  const free = (x, z, m = 0) => dist(x, z) > HWS + 2 + m && !kept(x, z, m) && !hitSolid(x, z, m);

  // ---------- chimenea de hadas ----------
  const caveWin = (x, y, z, a, w, h, lit) => { const sx = Math.sin(a), sz = Math.cos(a); B.box(w + .3, h + .3, .2, shade(0xe2bc94, .85), x - sx * .02, y, z - sz * .02, a, false); (lit ? B.glow : B.box).call(B, w, h, .26, lit ? 0xffb060 : 0x3a2a20, x, y, z, a, ...(lit ? [] : [false])); };
  function fairy(x, z, h, top, lod, k0 = 0) {
    const r = k => hp(x, z, k + k0), n = lod ? 4 : 7, base = top + 3, neck = h * .9;
    for (let k = 0; k < n; k++) {
      const t = k / n, s = base - (base - top) * Math.pow(t, .8), y0 = neck * t, hh = neck / n + .05, c = STRATA[(k + (r(1) * 5 | 0)) % 5];
      if (lod) B.box(s, hh, s, c, x, y0 + hh / 2, z, r(2), true); else oct(B, x, z, s, hh, y0 + hh / 2, c, true);
    }
    const nw = top * .62;   // cuello y sombrero de basalto
    if (lod) { B.box(nw, h - neck + .2, nw, 0xc8a080, x, neck + (h - neck) / 2, z); B.box(top * 1.3, 1.8, top * 1.3, 0x7a5a44, x, h + .9, z, r(3)); B.box(top * .7, 1.2, top * .7, 0x6a4a36, x, h + 2.2, z, r(3)); return; }
    oct(B, x, z, nw, h - neck + .2, neck + (h - neck) / 2, 0xc8a080);
    oct(B, x, z, top * 1.35, 1.1, h + .55, 0x7a5a44); oct(B, x, z, top * 1.15, .9, h + 1.5, 0x8a6a50); oct(B, x, z, top * .7, 1, h + 2.4, 0x6a4a36);
    B.box(top * .4, .7, top * .4, 0x5a3a2a, x + top * .1, h + 3.2, z, r(4), false);
    // ventanas y puerta de cueva, palomar con agujeritos
    const a0 = r(5) * TAU, rad = s => s * .5;
    const nwin = h > 11 ? 3 : 2;
    for (let q = 0; q < nwin; q++) {
      const a = a0 + q * 2.1, y = 2.5 + q * (neck - 3.5) / nwin + r(6 + q) * 1.2, t = y / neck, s = base - (base - top) * Math.pow(t, .8), rr = rad(s) + .02;
      caveWin(x + Math.sin(a) * rr, y, z + Math.cos(a) * rr, a, .8, 1.1, r(9 + q) < .18);
    }
    if (r(12) < .55) { const a = a0 + 1, rr = rad(base) + .02; B.box(1.4, 2.2, .26, pick([0x5a7ab8, 0x6a4a30, 0x3a6a8a]), x + Math.sin(a) * rr, 1.1, z + Math.cos(a) * rr, a, false); B.box(1.8, .3, .3, 0xb89070, x + Math.sin(a) * (rr + .05), 2.35, z + Math.cos(a) * (rr + .05), a, false); }
    if (h > 9 && r(13) < .5) { const a = a0 + 3.5, y = neck * .72, t = y / neck, s = base - (base - top) * Math.pow(t, .8), rr = rad(s) + .02; for (let q = -2; q <= 2; q++) { const aa = a + q * .22; B.box(.22, .26, .2, 0x3a2a20, x + Math.sin(aa) * rr, y, z + Math.cos(aa) * rr, aa, false); } B.box(1.8, .5, .2, 0xf4f0e8, x + Math.sin(a) * (rr + .01), y + .55, z + Math.cos(a) * (rr + .01), a, false); }
  }
  for (const c of lots.chimenea || []) {
    const lod = c.d > 120;
    fairy(c.x, c.z, c.h, c.top, lod);
    if (!lod && c.d > 30 && hp(c.x, c.z, 20) < .4) {   // hermanas más bajas al lado
      for (let q = 0; q < 1 + (hp(c.x, c.z, 21) < .4 ? 1 : 0); q++) { const a = hp(c.x, c.z, 22 + q) * TAU, x = c.x + Math.sin(a) * 6.5, z = c.z + Math.cos(a) * 6.5, h = c.h * (.45 + hp(c.x, c.z, 24 + q) * .3); if (!free(x, z, 3)) continue; fairy(x, z, h, c.top * .8, false, 30 + q); if (c.d < 60) SO.add(x, z, 5, 5, h); }
    }
  }

  // ---------- viñas ----------
  for (const v of lots.vina || []) {
    const n = Math.max(1, Math.round(v.w / 8)), sp = v.w / n;
    for (let k = -2; k <= 2; k++) {
      const z = v.z + k * 2.4;
      B.box(v.w, .06, 1.3, 0x9a7a5a, v.x, .03, z, 0, false);
      for (let q = 0; q < n; q++) L.vines.put(v.x - v.w / 2 + sp * (q + .5), 0, z, 0, sp / 8 * .98 > .6 ? 1 : .8, .9 + hp(v.x + q, z) * .2);
    }
  }

  // ---------- árboles, matas y piedras en los huecos ----------
  const LB = lots.libre || [];
  const POP = L.poplars, FR = L.fruit, SH = L.shrubs, RK = L.rocksOf('capa', [0xe0c098, 0xd0a880, 0xc89878]), G = L.grassDry;
  for (const c of LB) {
    const x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2, u = hp(x, z, 40), w = c.x1 - c.x0;
    if (u < .12 && c.d > 20) { for (let k = 0; k < Math.floor(w / 3.2); k++) { const px = c.x0 + 1.6 + k * 3.2, pz = c.z0 + 1; if (free(px, pz, 1)) { POP[k % 2].put(px, 0, pz, k, rnd(.85, 1.1)); if (c.d < 60) SO.add(px, pz, 1.4, 1.4, 12); } } }
    else if (u < .26 && c.d > 16) { for (let k = 0; k < 3; k++) { const px = x + rnd(-w * .35, w * .35), pz = z + rnd(-w * .35, w * .35); if (free(px, pz, 1.5)) { FR.put(px, 0, pz, rnd(0, TAU), rnd(.8, 1.1)); if (c.d < 60) SO.add(px, pz, 1, 1, 5); } } }
    else if (u < .5) { for (let k = 0; k < 3; k++) { const px = x + rnd(-w * .4, w * .4), pz = z + rnd(-w * .4, w * .4); if (free(px, pz, 1)) (k ? G[k % 3] : SH[hp(px, pz) * 3 | 0]).put(px, 0, pz, rnd(0, TAU), rnd(.8, 1.3)); } }
    else if (u < .58 && c.d > 26) { const px = x + rnd(-3, 3), pz = z + rnd(-3, 3); if (free(px, pz, 2)) RK[hp(px, pz) * 4 | 0].put(px, 0, pz, rnd(0, TAU), rnd(.7, 1.3)); }
  }
  for (let gx = -290; gx < 290; gx += 6) for (let gz = -290; gz < 290; gz += 6) {   // hierba rala
    const u = hp(gx, gz, 50); if (u < .55) continue;
    const x = gx + (hp(gx, gz, 51) - .5) * 5, z = gz + (hp(gx, gz, 52) - .5) * 5; if (!free(x, z, .5)) continue;
    G[hp(x, z, 53) * 3 | 0].put(x, 0, z, u * 30, rnd(.6, 1.1), .9 + hp(z, x) * .2);
  }

  // ---------- sitios grandes libres (lejos de la pista) ----------
  const big = LB.filter(c => c.d > 50 && c.x1 - c.x0 >= 16).map(c => ({ x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2, d: c.d })).sort((a, b) => hp(a.x, a.z, 60) - hp(b.x, b.z, 60));
  const used = [], take = (r, minD = 50) => { const i = big.findIndex(p => p.d > minD + r && used.every(q => Math.hypot(p.x - q.x, p.z - q.z) > r + q.r + 10) && free(p.x, p.z, r)); if (i < 0) return null; const p = big.splice(i, 1)[0]; p.r = r; used.push(p); return p; };

  // peñón-castillo: roca enorme horadada de ventanas, con casas de piedra a sus pies
  const castle = take(26, 40);
  if (castle) {
    const { x, z } = castle;
    for (let k = 0; k < 9; k++) { const s = 30 - k * 2.6 + rnd(-2.5, 2.5), y0 = k * 5; oct(B, x + rnd(-2.5, 2.5), z + rnd(-2.5, 2.5), s, 5.1, y0 + 2.55, STRATA[k % 5], true); }
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + rnd(-.3, .3), s = rnd(7, 12), hh = rnd(8, 24); oct(B, x + Math.sin(a) * 13, z + Math.cos(a) * 13, s, hh, hh / 2, STRATA[(k + 2) % 5], true); oct(B, x + Math.sin(a) * 13, z + Math.cos(a) * 13, s * .7, 1.2, hh + .6, 0x9a7a5a); }   // lomos de roca pegados
    oct(B, x, z, 6, 6, 48, 0xd8b088); oct(B, x, z, 8, 1, 51.5, 0x8a6a50);
    for (let k = 0; k < 60; k++) { const lvl = k % 9, a = k * 2.399, s = 30 - lvl * 2.6, rr = s * .5 + .02, y = lvl * 5 + 2.5; caveWin(x + Math.sin(a) * rr, y, z + Math.cos(a) * rr, a, rnd(.7, 1.2), rnd(1, 1.6), next() < .15); }
    for (let k = 0; k < 10; k++) {   // casas de piedra con arco y azotea
      const a = k / 10 * TAU + .2, hx = x + Math.sin(a) * 21, hz = z + Math.cos(a) * 21, hw = rnd(5, 7), hh = rnd(3.5, 5.5);
      if (!free(hx, hz, 4)) continue;
      B.box(hw, hh, hw * .8, pick([0xe8d4b4, 0xdcc4a0, 0xf0e0c4]), hx, hh / 2, hz, a); B.box(hw + .4, .4, hw * .8 + .4, 0xc8b090, hx, hh + .2, hz, a, false);
      B.box(1.4, 2.2, .3, 0x5a3a24, hx + Math.sin(a) * hw * .4, 1.1, hz + Math.cos(a) * hw * .4, a, false); B.box(1.8, .5, .32, 0xc8b090, hx + Math.sin(a) * hw * .41, 2.4, hz + Math.cos(a) * hw * .41, a, false);
      if (next() < .5) B.glow(.8, .9, .3, 0xffb060, hx + Math.sin(a + .6) * hw * .45, 2.4, hz + Math.cos(a + .6) * hw * .45, a);
    }
    if (castle.d < 70) SO.add(x, z, 30, 30, 50);
  }

  // globos en el suelo inflándose: cesta tumbada, quemador encendido, la tela a medio subir y la gente sujetándola
  const BC = [[0xd83a4a, 0xf2c230], [0x3a8ae8, 0xf4f4f4], [0x5ad06a, 0xf2c230], [0xff8a30, 0xb84ad8]];
  for (let q = 0; q < 3; q++) {
    const p = take(14, 30); if (!p) break;
    const { x, z } = p, yaw = rnd(0, TAU), cs = Math.cos(yaw), sn = Math.sin(yaw), at = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs], C = BC[q % 4];
    { const [px, pz] = at(0, -6); B.box(2.4, 1.6, 2.4, 0x8a5a3a, px, .8, pz, yaw); B.glow(.8, 1.2, .8, 0xffa030, px, 2.2, pz); B.glow(.5, .8, .5, 0xffe070, px, 2.9, pz); }
    for (let k = 0; k < 6; k++) { const s = [6, 9, 11, 11.5, 10, 7][k], [px, pz] = at(0, -1 + k * 2.2); B.box(s, s * .6 + k * .3, 2.3, k % 2 ? C[0] : C[1], px, s * .3 + k * .15, pz, yaw, true, -.08); }
    for (let k = 0; k < 6; k++) { const [px, pz] = at(rnd(-6, 6), rnd(-8, 12)); PE.add(px, 0, pz, rnd(0, TAU), { shirt: pick([0xf4f4f0, 0x3a7ad8, 0xd83a4a, 0x2a2a36]) }); }
    { const [px, pz] = at(5, -10); L.jeep.put(px, 0, pz, yaw + 1.2, 1, 0xf4f4f0); }
    if (p.d < 60) SO.add(x, z, 12, 12, 7);
  }

  B.addTo(root, M);
  for (const p of PF) p.addTo(root, M);
  PE.addTo(root, M, anim);
  return { solids: SO.list, root };
}
