// Drift Flip · DECORADO DETALLADO DE TOKIO BAHÍA (DISENO.md §17.8). Redibuja las torres que circuits.js apunta (R.lots) con plantas,
// forjados, montantes, ventanas encendidas y apagadas, zócalo con escaparates y rótulos, retranqueos, azoteas con depósito, máquinas,
// helipuerto, antena o valla de neón, y su letrero vertical; las del horizonte, con franjas de luz. El mercado de abajo pasa a ser una
// calle de puestos de comida con cortinas, farolillos colgados de cables y gente. Y unas pantallas gigantes que cambian de color.
import * as THREE from 'three';
import { Bat, Prefab, makePeople, trackTools, rngFor, hp, TAU } from './kit.js';
import { library, cityTower, garland } from './lib.js';

const NEON = [0xff4fd8, 0x40e0ff, 0xf2e040, 0x5aff8a, 0xff7a3a];
const LIT = [0xffc878, 0xff8ac8, 0x6ad8f0, 0xffa868, 0xb8a0ff, 0xffe0a8];   // cálidas, con neón rosa, cian y lila: la bahía no es de un solo color

export function build(R, { group, M, anim }) {
  const rng = rngFor('tokio:deco'), { rnd, pick, next } = rng;
  const { dist } = trackTools(R), T = R.T, CL = T.CL;
  const root = new THREE.Group(); root.name = 'deco-tokio'; group.add(root);
  const B = new Bat(), PE = makePeople(rng), PF = [], pf = d => { const p = new Prefab(d); PF.push(p); return p; }, L = library(pf);
  const lots = R.lots;

  // ---------- torres ----------
  for (const t of lots.torre || []) {
    const lod = t.d < 55 ? 0 : t.d < 140 ? 1 : 2;
    cityTower(B, { x: t.x, z: t.z, w: t.w, h: t.h, c: t.c, night: true, lit: LIT, signs: NEON, unlit: .62, shop: [0xffd890, 0xff9ad8, 0x8ad8f0, 0xf4f4ff], roof: 'neon', sign: t.sign, lod });
    if (t.h > 50) B.glow(.8, .8, .8, 0xff3030, t.x, t.h + 1.2, t.z);
  }
  for (const t of lots.lejos || []) cityTower(B, { x: t.x, z: t.z, w: t.w, h: t.h, c: 0x2a2c40, night: true, lit: t.lit ? LIT : [0xffe8a0, 0x8ad8f0], lod: 2 });

  // ---------- pantallas gigantes: en las torres altas que dan a la pista, un panel que cambia de color ----------
  {
    const cand = (lots.torre || []).filter(t => t.d < 60 && t.d > 14 && t.h > 34 && hp(t.x, t.z, 40) < .5).sort((a, b) => hp(a.x, a.z, 41) - hp(b.x, b.z, 41)).slice(0, 10);
    const mats = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    const SB = [new Bat(), new Bat(), new Bat()];
    cand.forEach((t, i) => {
      const p = CL[T.near(t.x, t.z)], ax = Math.abs(p.x - t.x) > Math.abs(p.z - t.z), sd = ax ? Math.sign(p.x - t.x) : Math.sign(p.z - t.z);
      const sw = t.w * .7, sh = Math.min(t.h * .3, 12), y = Math.min(t.h - sh / 2 - 3, 20 + sh / 2), Bq = SB[i % 3];
      const px = ax ? t.x + sd * (t.w / 2 + .45) : t.x, pz = ax ? t.z : t.z + sd * (t.w / 2 + .45);
      B.box(ax ? .5 : sw + .8, sh + .8, ax ? sw + .8 : .5, 0x14141c, px - (ax ? sd * .1 : 0), y, pz - (ax ? 0 : sd * .1));
      for (let k = 0; k < 4; k++) { const f = .55 + .45 * hp(t.x, t.z + k, 42), c = new THREE.Color().setHSL((i * .17 + k * .08) % 1, .9, .5 * f + .2).getHex(); const yy = y - sh / 2 + sh / 8 + k * sh / 4; if (ax) Bq.box(.2, sh / 4 - .1, sw, c, px + sd * .1, yy, pz, 0, false); else Bq.box(sw, sh / 4 - .1, .2, c, px, yy, pz + sd * .1, 0, false); }
    });
    SB.forEach((Bq, i) => { if (!Bq.b.length) return; const m = new THREE.Mesh(Bat.geo(Bq.b), mats[i]); root.add(m); });
    anim(t => mats.forEach((m, i) => m.color.setHSL((t * .05 + i / 3) % 1, .6, .62 + .12 * Math.sin(t * 1.3 + i))));
  }

  // ---------- calle del mercado: puestos de comida con su tejadillo, cortina, farolillos, taburetes y cartel ----------
  const yatai = pf(Bq => {
    const wood = 0x8a5a36, dk = 0x5a3a24;
    Bq.box(3, 1, 2.2, wood, 0, .5, -.2); Bq.box(3.2, .12, 2.6, 0xc8a070, 0, 1.06, 0);
    for (const s of [-1, 1]) for (const t of [-1, 1]) Bq.box(.14, 2.4, .14, dk, s * 1.45, 1.2, t * 1.1, 0, false);
    Bq.box(3.6, .14, 3, 0x3a2a20, 0, 2.5, 0, 0, true, -.12);
    for (let k = 0; k < 5; k++) Bq.box(.62, .7, .05, 0xffffff, -1.24 + k * .62, 2.05, 1.32, 0, false);   // cortina (noren): se pinta con el tinte
    Bq.lamp(.5, .62, .5, 0xff4a32, 1.3, 1.75, 1.5); Bq.box(.56, .08, .56, 0x2a2a2a, 1.3, 2.1, 1.5, 0, false);
    Bq.glow(1.2, .5, .06, 0xfff2d8, -.6, 1.5, -1.25);
    for (let k = 0; k < 3; k++) { Bq.box(.4, .08, .4, 0xd83a3a, -1 + k, .72, 1.6, 0, false); Bq.box(.08, .7, .08, 0x2a2a30, -1 + k, .35, 1.6, 0, false); }
    Bq.box(.6, .3, .4, 0xd8d0c0, .6, 1.25, -.4, 0, false); Bq.box(.3, .5, .3, 0x3a3a40, -.9, 1.35, -.3, 0, false);
  });
  const post = pf(Bq => { Bq.box(.3, 6.4, .3, 0x4a4a5a, 0, 3.2, 0); Bq.box(.8, .1, .1, 0x4a4a5a, 0, 6, 0, 0, false); });
  const vend = L.vending, lant = L.lantern;
  const P = lots.puesto || [];
  for (const s of P) {
    yatai.put(s.x, 0, s.z, s.sz > 0 ? Math.PI : 0, 1, s.c);
    s.pz = s.z - s.sz * 2; post.put(s.lx, 0, s.pz, 0); lant.put(s.lx, 5.3, s.pz, 0, 1.3);   // poste fuera de la pista, entre ella y el puesto
    if (hp(s.x, s.z, 3) < .4) vend.put(s.x + 2.3, 0, s.z + s.sz * .3, s.sz > 0 ? Math.PI : 0, 1, pick([0xd83a3a, 0x3a7ad8, 0xf4f4f0]));
  }
  // cables con farolillos entre los postes de cada lado
  for (const sz of [-1, 1]) {
    const row = P.filter(s => s.sz === sz).sort((a, b) => a.lx - b.lx);
    for (let i = 0; i + 1 < row.length; i++) garland(B, [row[i].lx, 6.2, row[i].pz], [row[i + 1].lx, 6.2, row[i + 1].pz], 4, [0xff4a32, 0xf2e040, 0xff4a32], { lamp: true, sag: .6, size: [.36, .44] });
  }
  // gente paseando detrás de los puestos y comiendo en los taburetes
  for (const sz of [-1, 1]) for (let k = 0; k < 16; k++) {
    const x = rnd(-40, 64), z = -200 + sz * rnd(15.6, 18);
    if (dist(x, z) < R.HWS + 2) continue;
    PE.add(x, 0, z, 0, { walk: { ax: x, az: z, bx: x + rnd(-24, 24), bz: z, v: rnd(.8, 1.4) } });
  }
  for (const s of P) if (next() < .5) PE.add(s.x + rnd(-1, 1), 0, s.z + s.sz * -1.9, s.sz > 0 ? 0 : Math.PI, { s: .95 });

  B.addTo(root, M);
  for (const p of PF) p.addTo(root, M);
  PE.addTo(root, M, anim);
  void TAU;
  return { solids: [], root };
}
