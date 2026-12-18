// Drift Flip · DECORADO DETALLADO DE LA GRAN MURALLA (DISENO.md §17.8). Redibuja lo que circuits.js apunta (R.lots): los árboles, ahora
// pinos de copas planas, caquis con fruta naranja, bosquecillos de bambú y abetos. En los huecos añade aldeas de casas de patio con muros
// grises, columnas rojas, celosías encendidas, tejado de teja oscura con las puntas levantadas y farolillos; una pagoda de siete pisos;
// pequeños altares; bancales de cultivo en escalera; rocas y hierba. Con la niebla espesa, el detalle se ve al pasar cerca.
import * as THREE from 'three';
import { Bat, Prefab, makePeople, solids, trackTools, rngFor, hp, TAU } from './kit.js';
import { library, oct, tileRoof } from './lib.js';

const ROOF = 0x4a4e5a, ROOF2 = 0x3a3e48, RED = 0xa82a20, WALL = [0xc8c2b8, 0xb8b2a8, 0xd0cac0];

export function build(R, { group, M, anim }) {
  const rng = rngFor('muralla:deco'), { rnd, pick, next } = rng;
  const { dist, kept, HWS } = trackTools(R);
  const root = new THREE.Group(); root.name = 'deco-muralla'; group.add(root);
  const B = new Bat(), SO = solids(), PE = makePeople(rng), PF = [], pf = d => { const p = new Prefab(d); PF.push(p); return p; }, L = library(pf);
  const lots = R.lots;
  const allS = () => R.solid.concat(SO.list);
  const hitSolid = (x, z, m = 0) => allS().some(b => Math.abs(x - b.x) < b.hw + m && Math.abs(z - b.z) < b.hd + m);
  const free = (x, z, m = 0) => dist(x, z) > HWS + 2.5 + m && !kept(x, z, m) && !hitSolid(x, z, m);

  // ---------- casa de patio: muro gris, columnas rojas, celosía con luz, tejado oscuro con las puntas levantadas y farolillos ----------
  function hall(x, y, z, w, d, h, yaw) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw), at = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs];
    const P = (bw, bh, bd, c, u, yy, v, hull = true, rx = 0) => { const [px, pz] = at(u, v); B.box(bw, bh, bd, c, px, y + yy, pz, yaw, hull, rx); };
    P(w + .6, .5, d + .6, 0x8a8478, 0, .25, 0);
    P(w, h, d, pick(WALL), 0, .5 + h / 2, 0);
    for (let k = 0; k <= 4; k++) P(.4, h, .4, RED, -w / 2 + k * w / 4, .5 + h / 2, d / 2 + .5);
    P(w + .2, .4, .3, RED, 0, h + .3, d / 2 + .5, false);
    for (let k = 0; k < 4; k++) { const u = -w / 2 + w / 8 + k * w / 4; if (k === 1 || k === 2 && w < 9) { P(1.5, 2.4, .14, RED, u, 1.7, d / 2 + .04, false); P(.08, 2.3, .16, 0xd8a838, u, 1.7, d / 2 + .06, false); } else { P(1.8, 1.5, .1, RED, u, 2.2, d / 2 + .04, false); const [px, pz] = at(u, d / 2 + .08); (next() < .7 ? B.glow : B.box).call(B, 1.4, 1.1, .1, 0xffd8a0, px, y + 2.2, pz, yaw); for (let q = -1; q <= 1; q++) P(.06, 1.1, .14, 0x6a1a14, u + q * .4, 2.2, d / 2 + .1, false); } }
    // tejado: dos faldones de teja oscura, cumbrera con remates y puntas levantadas en las esquinas
    const H = .5 + h + .4;
    if (Math.abs(Math.sin(yaw)) < .5) tileRoof(B, x, z, w + 2, d + 2.2, y + H, pick(WALL), false, { tile: ROOF, tile2: ROOF2, ang: .55, chim: false, eave: .9 });
    else tileRoof(B, x, z, d + 2.2, w + 2, y + H, pick(WALL), false, { tile: ROOF, tile2: ROOF2, ang: .55, chim: false, eave: .9 });
    const rise = (d + 2.2) / 2 * Math.tan(.55);
    for (const s of [-1, 1]) { P(.6, 1, .6, ROOF2, s * (w / 2 + 1.3), H + rise + .5, 0, true, 0); }
    for (const [su, sv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const [px, pz] = at(su * (w / 2 + 1.4), sv * (d / 2 + 1.5)); B.box(.4, .3, 1.2, ROOF2, px, y + H + .3, pz, yaw + su * sv * .8, false, -.5); }
    for (const s of [-1, 1]) { const [px, pz] = at(s * w * .3, d / 2 + 1.2); L.lantern.put(px, y + h - .2, pz, 0); }
  }

  // ---------- aldeas en los huecos grandes cerca de la pista ----------
  const LB = (lots.libre || []).filter(c => c.w >= 16 && !hitSolid(c.x, c.z, 6));
  const cand = LB.filter(c => c.d > 22 && c.d < 90).sort((a, b) => hp(a.x, a.z, 20) - hp(b.x, b.z, 20));
  const used = [];
  const take = (r, minD = 22) => { const i = cand.findIndex(p => p.d > minD && used.every(q => Math.hypot(p.x - q.x, p.z - q.z) > r + q.r) && free(p.x, p.z, r * .6)); if (i < 0) return null; const p = cand.splice(i, 1)[0]; p.r = r; used.push(p); return p; };
  for (let v = 0; v < 6; v++) {
    const p = take(26); if (!p) break;
    const yaw = Math.round(rnd(0, 4)) * Math.PI / 2, { x, z, y } = p;
    const cs = Math.cos(yaw), sn = Math.sin(yaw), at = (u, w2) => [x + u * cs + w2 * sn, z - u * sn + w2 * cs];
    // patio: casa principal al fondo, dos alas y un muro con portada
    { const [hx, hz] = at(0, -5); hall(hx, y, hz, 11, 5, 3.6, yaw); }
    for (const s of [-1, 1]) { const [hx, hz] = at(s * 5.5, 1.5); hall(hx, y, hz, 7, 4, 3, yaw - s * Math.PI / 2); }
    { const [gx, gz] = at(0, 6.6); B.box(14, 2.6, .6, pick(WALL), gx, y + 1.3, gz, yaw); B.box(14.4, .4, 1.2, ROOF, gx, y + 2.8, gz, yaw); B.box(2.4, 2.2, .7, RED, gx, y + 1.1, gz, yaw, false); }
    { const [cx, cz] = at(0, 1); B.box(3, .1, 3, 0x9a9488, cx, y + .05, cz, yaw, false); L.fruit.put(cx + 2.4, y, cz, 0, .7); }
    for (let k = 0; k < 4; k++) { const [px, pz] = at(rnd(-6, 6), rnd(-1, 9)); PE.add(px, y, pz, rnd(0, TAU), { shirt: pick([0x2a3a5a, 0x5a5a6a, 0xa82a20, 0x3a5a4a, 0xe8e0d0]) }); }
    SO.add(x, z, 17, 17, y + 7);
  }

  // ---------- pagoda de siete pisos ----------
  const pg = take(14, 34);
  root.userData.info = { aldeas: used.length - (pg ? 1 : 0), pagoda: pg && [pg.x, pg.z], sitios: used.map(p => [Math.round(p.x), Math.round(p.z)]) };
  if (pg) {
    const { x, z, y } = pg;
    B.box(13, 1.2, 13, 0x9a9488, x, y + .6, z); B.box(11, .6, 11, 0xb0aaa0, x, y + 1.5, z);
    let yy = 1.8;
    for (let k = 0; k < 7; k++) {
      const s = 8 - k * .8, hh = k ? 2.6 : 4;
      oct(B, x, z, s, hh, y + yy + hh / 2, k % 2 ? 0xd0cac0 : RED);
      for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4 + Math.PI / 8; B.box(.6, 1, .1, 0x3a1e1a, x + Math.sin(a) * (s * .5 + .02), y + yy + hh * .55, z + Math.cos(a) * (s * .5 + .02), a, false); }
      yy += hh; oct(B, x, z, s + 3, .5, y + yy + .25, ROOF); oct(B, x, z, s + 1.6, .6, y + yy + .8, ROOF2);
      for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4; B.box(.4, .3, 1.4, ROOF2, x + Math.sin(a) * (s * .5 + 1.8), y + yy + .5, z + Math.cos(a) * (s * .5 + 1.8), a, false, -.5); L.lantern.put(x + Math.sin(a) * (s * .5 + 1.4), y + yy - .5, z + Math.cos(a) * (s * .5 + 1.4), 0, .8); }
      yy += 1.1;
    }
    for (let k = 0; k < 6; k++) B.box(.7 - k * .08, .5, .7 - k * .08, 0xd8a838, x, y + yy + .25 + k * .5, z, 0, false);
    B.box(.14, 2.4, .14, 0xd8a838, x, y + yy + 4.2, z, 0, false);
    SO.add(x, z, 13, 13, y + yy + 5);
  }

  // ---------- árboles ----------
  const CP = L.chinaPines, BB = L.bamboo, CF = L.conifers, FR = L.fruit;
  for (const t of lots.arbol || []) {
    if (used.some(q => Math.hypot(t.x - q.x, t.z - q.z) < q.r * .75)) continue;   // nada de árboles atravesando los tejados
    const u = hp(t.x, t.z, 1), yaw = hp(t.x, t.z, 2) * TAU;
    if (u < .4) CP[u < .2 ? 0 : 1].put(t.x, t.y, t.z, yaw, t.h / (u < .2 ? 7 : 9.5) * 1.05);
    else if (u < .6) FR.put(t.x, t.y, t.z, yaw, t.h / 5.5 * .9);
    else if (u < .78) BB[u < .7 ? 0 : 1].put(t.x, t.y, t.z, yaw, t.h / 8 * 1.1);
    else CF[u < .9 ? 0 : 1].put(t.x, t.y, t.z, yaw, t.h / (u < .9 ? 8 : 11) * 1.1);
  }

  // ---------- altares, bancales, rocas y hierba ----------
  const RK = L.rocksOf('mural', [0x8a8478, 0x9a9488, 0x7a766c]), GG = L.grassGreen;
  const shrine = pf(Bq => { Bq.box(2.4, .5, 2.4, 0x8a8478, 0, .25, 0); Bq.box(1.6, 1.6, 1.4, RED, 0, 1.3, 0); Bq.box(2.6, .3, 2.4, ROOF, 0, 2.25, 0, 0, true, 0, .2); Bq.box(.8, .8, .1, 0x3a1e1a, 0, 1.2, .72, 0, false); Bq.lamp(.3, .3, .3, 0xffb060, 0, 1.1, .8); Bq.box(.6, .4, .5, 0xd8a838, 0, .7, 1.1, 0, false); });
  for (const c of lots.libre || []) {
    const u = hp(c.x, c.z, 30), x = c.x + (hp(c.x, c.z, 31) - .5) * c.w * .5, z = c.z + (hp(c.x, c.z, 32) - .5) * c.dd * .5;
    if (used.some(q => Math.hypot(x - q.x, z - q.z) < q.r)) continue;
    if (!free(x, z, 1)) continue;
    if (u < .05 && c.d > 14) { shrine.put(x, c.y, z, Math.atan2(...(() => { const p = R.T.CL[R.T.near(x, z)]; return [p.x - x, p.z - z]; })())); SO.add(x, z, 2.4, 2.4, c.y + 2.4); }
    else if (u < .2 && c.d > 30 && c.w >= 16) {   // bancales: tres escalones de cultivo
      for (let k = 0; k < 3; k++) { const s = c.w - 2 - k * 4; B.box(s, .9, s, 0x8a7a5a, c.x, c.y + .45 + k * .9, c.z, 0, false); B.box(s - .3, .14, s - .3, k % 2 ? 0x8ab04a : 0x9ac05a, c.x, c.y + .97 + k * .9, c.z, 0, false); for (let q = 0; q < 4; q++) B.box(s - 1, .2, .3, 0x6a9a3a, c.x, c.y + 1.1 + k * .9, c.z - s / 2 + 1 + q * (s - 2) / 3, 0, false); }
      if (c.d < 60) SO.add(c.x, c.z, c.w - 2, c.w - 2, c.y + 2.7);
    }
    else if (u < .32) RK[hp(x, z, 33) * 4 | 0].put(x, c.y, z, rnd(0, TAU), rnd(.7, 1.5));
    else if (u < .7) for (let k = 0; k < 3; k++) { const px = x + rnd(-4, 4), pz = z + rnd(-4, 4); if (free(px, pz, .3)) GG[k % 2].put(px, c.y, pz, rnd(0, TAU), rnd(.8, 1.3)); }
  }

  B.addTo(root, M);
  for (const p of PF) p.addTo(root, M);
  PE.addTo(root, M, anim);
  return { solids: SO.list, root };
}
