// Drift Flip · DECORADO DETALLADO DE SÍDNEY (DISENO.md §17.8). Redibuja lo que circuits.js apunta (R.lots): las torres del centro,
// unas de muro cortina de vidrio con montantes finos y otras de hormigón con ventanas en retícula, con zócalo de tiendas, retranqueos y
// azoteas con jardín, depósito o helipuerto; y los árboles, ahora eucaliptos de tronco blanco y jacarandas en flor. Los parques del oeste
// ganan césped de dos tonos, caminos, bancos, farolas, arbustos y gente paseando o sentada en la hierba.
import * as THREE from 'three';
import { Bat, Prefab, makePeople, solids, trackTools, rngFor, hp, TAU } from './kit.js';
import { library, cityTower } from './lib.js';

export function build(R, { group, M, anim }) {
  const rng = rngFor('sidney:deco'), { rnd, pick, next } = rng;
  const { dist, kept, water, HWS } = trackTools(R);
  const root = new THREE.Group(); root.name = 'deco-sidney'; group.add(root);
  const B = new Bat(), SO = solids(), PE = makePeople(rng), PF = [], pf = d => { const p = new Prefab(d); PF.push(p); return p; }, L = library(pf);
  const lots = R.lots;
  const hitSolid = (x, z, m = 0) => R.solid.some(b => Math.abs(x - b.x) < b.hw + m && Math.abs(z - b.z) < b.hd + m);
  const free = (x, z, m = 0) => dist(x, z) > HWS + 1.5 + m && !kept(x, z, m) && !water(x, z) && !hitSolid(x, z, m);

  // ---------- torres ----------
  for (const t of lots.torre || []) {
    const glass = t.c === 0x8ab0c8 || t.c === 0x6a98b8, lod = t.d < 60 ? 0 : t.d < 150 ? 1 : 2;
    cityTower(B, { x: t.x, z: t.z, w: t.w, h: t.h, c: t.c, night: false, style: glass ? 'curtain' : 'grid', glass: glass ? (hp(t.x, t.z, 1) < .5 ? 0x5a8ab0 : 0x4a7a9a) : 0x3a4a5a, roof: 'garden', shop: [0x3a5a6a, 0x4a6a7a], lod });
  }

  for (const t of lots.lejos || []) cityTower(B, { x: t.x, z: t.z, w: t.w, h: t.h, c: pick([0x9aaab8, 0x8aa0b4, 0xa8b4c0]), night: false, glass: 0x5a7a98, lod: 2 });   // el horizonte
  // ---------- árboles: eucaliptos y jacarandas ----------
  const EU = L.eucalyptus, JA = L.jacarandas;
  for (const t of lots.arbol || []) {
    const u = hp(t.x, t.z, 1), yaw = hp(t.x, t.z, 2) * TAU;
    if (u < .62) EU[u < .3 ? 0 : 1].put(t.x, 0, t.z, yaw, t.h / (u < .3 ? 12 : 15) * 1.25, .9 + hp(t.z, t.x) * .2);
    else JA[u < .8 ? 0 : 1].put(t.x, 0, t.z, yaw, t.h / (u < .8 ? 8 : 10) * 1.05);
  }

  // ---------- parques: césped, caminos, bancos, farolas, arbustos y gente ----------
  const BU = L.bushes, GG = L.grassGreen;
  for (const c of lots.parque || []) {
    const x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2, w = c.x1 - c.x0, u = hp(x, z, 10);
    if (water(x, z)) continue;
    B.box(w - .4, .06, w - .4, u < .5 ? 0x7ab060 : 0x6aa456, x, .03, z, 0, false);
    if (u < .35) { const ax = u < .17; B.box(ax ? w : 2.2, .08, ax ? 2.2 : w, 0xd8c8a8, x, .07, z, 0, false); if (c.d > HWS + 4) { const [bx, bz] = ax ? [x + rnd(-w / 3, w / 3), z + 1.8] : [x + 1.8, z + rnd(-w / 3, w / 3)]; if (free(bx, bz, .5)) L.bench.put(bx, 0, bz, ax ? Math.PI : -Math.PI / 2); } if (hp(x, z, 11) < .4) { const [lx, lz] = ax ? [x - w * .3, z - 1.6] : [x - 1.6, z - w * .3]; if (free(lx, lz, .3)) L.streetLamp.put(lx, 0, lz, ax ? 0 : Math.PI / 2, .7); } }
    for (let k = 0; k < 3; k++) { const px = x + rnd(-w * .4, w * .4), pz = z + rnd(-w * .4, w * .4); if (!free(px, pz, .5)) continue; const v = next(); if (v < .35) BU[hp(px, pz) * 4 | 0].put(px, 0, pz, rnd(0, TAU), rnd(.7, 1.1)); else GG[v < .7 ? 0 : 1].put(px, 0, pz, rnd(0, TAU), rnd(.8, 1.2)); }
    if (c.d > 20 && c.d < 140 && hp(x, z, 12) < .3) {
      const px = x + rnd(-4, 4), pz = z + rnd(-4, 4);
      if (free(px, pz, 1)) {
        if (hp(x, z, 13) < .5) { B.box(1.8, .04, 1.4, pick([0xd83a4a, 0x3a7ad8, 0xf2c230, 0xf4f4f0]), px, .08, pz, rnd(0, TAU), false); for (let k = 0; k < 2; k++) PE.add(px + (k - .5) * .7, -.42, pz, rnd(0, TAU), { s: .9 }); }
        else PE.add(px, 0, pz, 0, { walk: { ax: px, az: pz, bx: px + rnd(-10, 10), bz: pz + rnd(-10, 10), v: rnd(.6, 1.2) } });
      }
    }
  }

  // ---------- gente por las aceras del centro (junto a las torres que dan a la pista) ----------
  for (const t of (lots.torre || []).filter(t => t.d < 40)) if (hp(t.x, t.z, 20) < .3) {
    const a = hp(t.x, t.z, 21) * TAU, px = t.x + Math.sin(a) * (t.w / 2 + 1.2), pz = t.z + Math.cos(a) * (t.w / 2 + 1.2);
    if (free(px, pz, .3)) PE.add(px, 0, pz, a, { walk: { ax: px, az: pz, bx: px + Math.cos(a) * 8, bz: pz - Math.sin(a) * 8, v: rnd(.8, 1.3) } });
  }

  B.addTo(root, M);
  for (const p of PF) p.addTo(root, M);
  PE.addTo(root, M, anim);
  return { solids: SO.list, root };
}
