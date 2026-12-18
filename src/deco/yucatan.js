// Drift Flip · DECORADO DETALLADO DE YUCATÁN (DISENO.md §17.8). Redibuja lo que circuits.js apunta (R.lots): la selva, con árboles de
// varias copas, alguna ceiba gigante con raíces de tabla y cocoteros, y debajo helechos, plataneras, matas y lianas colgando; y las estelas,
// con sus glifos tallados, musgo y antorcha. Añade ruinas cubiertas de selva entre los árboles (plataformas escalonadas medio caídas,
// columnas rotas y un templete con su puerta) con antorchas.
import * as THREE from 'three';
import { Bat, Prefab, solids, trackTools, rngFor, hp, TAU } from './kit.js';
import { library } from './lib.js';

const STONE = [0x9a9080, 0xa89e8c, 0x8a8272, 0xb0a894];

export function build(R, { group, M, anim }) {
  const rng = rngFor('yucatan:deco'), { rnd, pick, next } = rng;
  const { dist, kept, water, HWS } = trackTools(R);
  const root = new THREE.Group(); root.name = 'deco-yucatan'; group.add(root);
  const B = new Bat(), SO = solids(), PF = [], pf = d => { const p = new Prefab(d); PF.push(p); return p; }, L = library(pf);
  const lots = R.lots;
  const hitSolid = (x, z, m = 0) => R.solid.some(b => Math.abs(x - b.x) < b.hw + m && Math.abs(z - b.z) < b.hd + m) || SO.list.some(b => Math.abs(x - b.x) < b.hw + m && Math.abs(z - b.z) < b.hd + m);
  const free = (x, z, m = 0) => dist(x, z) > HWS + 1.5 + m && !kept(x, z, m) && !water(x, z) && !hitSolid(x, z, m) && Math.hypot(x + 40, z - 195) > 14 + m;

  // ---------- árboles ----------
  const J = L.jungle, JH = [10, 13, 9], CE = L.ceibas, CO = L.coconuts;
  for (const t of lots.arbol || []) {
    const u = hp(t.x, t.z, 1), yaw = hp(t.x, t.z, 2) * TAU;
    if (t.h > 15.5 && u < .3 && t.d > 34) CE[u < .15 ? 0 : 1].put(t.x, 0, t.z, yaw, t.h / (u < .15 ? 16 : 20) * 1.05);
    else if (u > .86) CO[u > .93 ? 1 : 0].put(t.x, 0, t.z, yaw, t.h / 11);
    else { const v = hp(t.x, t.z, 3) * 3 | 0; J[v].put(t.x, 0, t.z, yaw, t.h / JH[v], .85 + hp(t.z, t.x, 4) * .3); }
    if (t.d < 120 && hp(t.x, t.z, 5) < .35) for (let k = 0; k < 2; k++) { const a = yaw + k * 2.4, r = t.h * .2, hh = t.h * (.35 + hp(t.x, t.z, 6 + k) * .2); B.box(.12, hh, .12, 0x3a6a2a, t.x + Math.sin(a) * r, t.h * .72 - hh / 2, t.z + Math.cos(a) * r, 0, false); B.box(.5, .4, .5, 0x4a8a3a, t.x + Math.sin(a) * r, t.h * .72 - hh, t.z + Math.cos(a) * r, a, false); }   // lianas
  }
  // sotobosque en cada celda: helechos, platanera, matas y hierba
  const FE = L.ferns, BA = L.bananas, SH = [0, 1].map(v => pf(Bq => { Bq.box(2, 1.2, 1.7, v ? 0x2a6a2a : 0x3a7a32, 0, .6, 0, .3); Bq.box(1.4, 1, 1.2, v ? 0x3a7a32 : 0x4a8a3a, .4, 1.2, .2, .9, false); Bq.box(.3, .3, .3, 0xd83a4a, -.3, 1.3, .5, 0, false); })), GG = L.grassGreen;
  for (const c of lots.celda || []) {
    const w = c.x1 - c.x0, n = c.d < 30 ? 3 : c.d < 120 ? 5 : 2;
    for (let k = 0; k < n; k++) {
      const x = c.x0 + rnd(.5, w - .5), z = c.z0 + rnd(.5, w - .5); if (!free(x, z, .3)) continue;
      const u = next();
      if (u < .32) FE[u < .16 ? 0 : 1].put(x, 0, z, rnd(0, TAU), rnd(.8, 1.3));
      else if (u < .48) BA[u < .4 ? 0 : 1].put(x, 0, z, rnd(0, TAU), rnd(.8, 1.1));
      else if (u < .7) SH[u < .6 ? 0 : 1].put(x, 0, z, rnd(0, TAU), rnd(.7, 1.3));
      else GG[u < .85 ? 0 : 1].put(x, 0, z, rnd(0, TAU), rnd(.9, 1.5));
    }
  }

  // ---------- estelas: losa tallada con glifos, base, musgo y antorcha ----------
  const stela = pf(Bq => {
    Bq.box(2.2, .4, 1.4, 0x8a8272, 0, .2, 0); Bq.box(1.4, 4, .8, 0xa89e8c, 0, 2.4, 0);
    for (let r = 0; r < 4; r++) for (const c of [-1, 1]) { Bq.box(.5, .7, .06, 0x6a6252, c * .3, 1.2 + r * .85, .42, 0, false); Bq.box(.22, .22, .08, 0xb8ae9c, c * .3 + .06, 1.3 + r * .85, .44, 0, false); }
    Bq.box(1.5, .5, .9, 0x9a9080, 0, 4.6, 0); Bq.box(1.2, .2, .9, 0x4a7a3a, .1, 4.95, 0, 0, false); Bq.box(.4, 1.6, .86, 0x4a7a3a, -.55, 1.2, 0, 0, false);
  });
  const torch = pf(Bq => { Bq.box(.22, 2.6, .22, 0x5a3a24, 0, 1.3, 0); Bq.box(.5, .3, .5, 0x3a2a1a, 0, 2.7, 0); Bq.glow(.42, .6, .42, 0xff9a40, 0, 3.1, 0); Bq.glow(.24, .5, .24, 0xffe070, 0, 3.5, 0); });
  for (const s of lots.estela || []) { const yaw = hp(s.x, s.z, 1) * TAU; stela.put(s.x, 0, s.z, yaw); if (hp(s.x, s.z, 2) < .6) { const tx = s.x + Math.cos(yaw) * 1.8, tz = s.z - Math.sin(yaw) * 1.8; if (free(tx, tz, .2)) torch.put(tx, 0, tz, 0); } }

  // ---------- ruinas entre los árboles ----------
  const cells = (lots.celda || []).filter(c => c.d > 24 && c.d < 140 && c.x1 - c.x0 >= 16).sort((a, b) => hp(a.x0, a.z0, 30) - hp(b.x0, b.z0, 30));
  let nr = 0;
  for (const c of cells) {
    if (nr >= 14) break;
    const x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2; if (!free(x, z, 7)) continue;
    nr++;
    const kind = nr % 3, yaw = rnd(0, TAU), cs = Math.cos(yaw), sn = Math.sin(yaw), at = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs];
    const P = (w, h, d, col, u, y, v, ry = 0, hull = true, rx = 0, rz = 0) => { const [px, pz] = at(u, v); B.box(w, h, d, col, px, y, pz, yaw + ry, hull, rx, rz); };
    if (kind === 0) {   // plataforma escalonada medio caída, con escalinata y templete arriba
      for (let k = 0; k < 3; k++) { const s = 12 - k * 3.2; P(s, 1.6, s, STONE[k % 4], 0, .8 + k * 1.6, 0); P(s + .2, .3, s + .2, 0x3a6a2a, 0, 1.65 + k * 1.6, 0, 0, false); }
      P(3, 4.8, 3.4, 0x8a8272, 0, 2.4, 6.2, 0, true, -.55);
      P(4.4, 3, 3.4, STONE[1], 0, 6.3, 0); P(1.2, 2, .3, 0x1a1a14, 0, 5.8, 1.6, 0, false); P(5, .6, 4, STONE[2], 0, 8.1, 0); P(3, .8, 2.6, STONE[3], 0, 8.8, 0);
      for (const s of [-1, 1]) P(1.6, 1.2, 1.4, STONE[0], s * 5, .6, 6.5, rnd(-.4, .4), true, rnd(-.3, .3), rnd(-.3, .3));   // piedras caídas
      for (const [u, v] of [[-2.6, 1.8], [2.6, 1.8]]) { const [px, pz] = at(u, v); torch.put(px, 4.8, pz, 0, .8); }
      SO.add(x, z, 12, 12, 9.2);
    } else if (kind === 1) {   // columnas rotas en fila, una en el suelo
      for (let k = 0; k < 5; k++) { const hh = k === 2 ? 0 : rnd(1.5, 4.5); if (hh) { P(1.2, .4, 1.2, STONE[2], k * 3 - 6, .2, 0); P(.9, hh, .9, STONE[k % 4], k * 3 - 6, .4 + hh / 2, 0); P(1.1, .2, 1.1, 0x3a6a2a, k * 3 - 6, .5 + hh, 0, 0, false); } else P(.9, .9, 4, STONE[1], k * 3 - 6, .45, 2.2, .3); }
      P(14, .3, 3, STONE[3], 0, .15, 0, 0, false);
      const [px, pz] = at(-7.5, 1.2); torch.put(px, 0, pz, 0);
      SO.add(x, z, 14, 4, 4.6);
    } else {   // templete con bóveda de piedras
      P(7, 3.4, 5, STONE[0], 0, 1.7, 0); P(1.4, 2.2, .3, 0x1a1a14, 0, 1.1, 2.4, 0, false);
      for (let k = 0; k < 3; k++) P(7.4 - k * 1.6, .7, 5.4 - k * 1.2, STONE[(k + 1) % 4], 0, 3.75 + k * .7, 0);
      P(4.4, 2, .5, STONE[2], 0, 6.6, 0); for (let k = -1; k <= 1; k++) P(.7, .5, .55, 0x6a6252, k * 1.2, 6.8, .02, 0, false);
      P(7.6, .25, 5.6, 0x3a6a2a, 0, 3.5, 0, 0, false);
      for (const s of [-1, 1]) { const [px, pz] = at(s * 2, 3.4); torch.put(px, 0, pz, 0); }
      SO.add(x, z, 7, 5, 7.6);
    }
    for (let k = 0; k < 6; k++) { const [px, pz] = at(rnd(-8, 8), rnd(-8, 8)); if (free(px, pz, .5)) FE[k % 2].put(px, 0, pz, rnd(0, TAU), rnd(.8, 1.2)); }
  }

  B.addTo(root, M);
  for (const p of PF) p.addTo(root, M);
  void pick; void anim;
  return { solids: SO.list, root };
}
