// Drift Flip · KIT DE DECORADO DE LOS CIRCUITOS (DISENO.md §17.8). Lo comparten los decorados detallados de cada circuito
// (src/race/deco/<id>.js), que se cargan aparte con import() y se montan sobre el circuito ya construido.
// · Bat: cajas fusionadas en una malla con color por vértice; a diferencia de Batch (map-kit.js) admiten inclinación (rx, rz) para tejados,
//   hojas de palmera o radios.
// · Prefab: una pieza pequeña (ventana, árbol, coche, farola…) hecha una vez y repetida miles de veces con InstancedMesh: mucho detalle con
//   poca memoria. Cada copia lleva su posición, giro, escala y un tinte suave para que no haya dos iguales.
// Todo sale de un generador propio (createRng) o de la posición: el decorado no toca Math.random ni mueve nada del circuito.
import * as THREE from 'three';
import { createRng } from '../../city/map-kit.js';
import { boxGeo, boxMeshes, instancedZones, settle, sizedGeo } from '../../core/boxes.js';

export const TAU = Math.PI * 2;
export const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const hp = (x, z, k = 0) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };   // azar fijo por posición
export const shade = (c, f) => (Math.min(255, (c >> 16 & 255) * f) << 16) | (Math.min(255, (c >> 8 & 255) * f) << 8) | Math.min(255, (c & 255) * f);
export const rngFor = key => createRng(hashStr(key));

// ---------- cajas fusionadas: [w, h, d, color, x, y, z, ry, rx, rz] ----------
export class Bat {
  constructor() { this.b = []; this.h = []; this.g = []; this.l = []; }
  // hull: contorno de tinta (como el resto del juego). rx/rz: inclinación (orden: primero rz, luego rx, luego el giro ry)
  box(w, h, d, c, x, y, z, ry = 0, hull = true, rx = 0, rz = 0) {
    this.b.push([w, h, d, c, x, y, z, ry, rx, rz]);
    if (hull) this.h.push([w + .09, h + .09, d + .09, 0, x, y, z, ry, rx, rz]);
  }
  glow(w, h, d, c, x, y, z, ry = 0, rx = 0, rz = 0) { this.g.push([w, h, d, c, x, y, z, ry, rx, rz]); }   // sin sombreado ni niebla
  lamp(w, h, d, c, x, y, z, ry = 0) { this.l.push([w, h, d, c, x, y, z, ry, 0, 0]); }   // bombilla: mate de día, luce de noche (M.lamp)
  static geo(list, color = true) { return boxGeo(list, color, true); }
  addTo(group, M) {
    const out = [], put = (list, mat, hull = false) => { if (list.length) out.push(...boxMeshes(Bat.geo(list, !hull), list, mat, { hull })); };
    settle(this.b, this.g, this.l);
    put(this.b, M.toon); put(this.h, M.hull, true); put(this.g, M.glow); put(this.l, M.lamp);
    for (const m of out) group.add(m);
    this.b = []; this.h = []; this.g = []; this.l = [];
    return out;
  }
}

// ---------- piezas repetidas (InstancedMesh) ----------
const _o = new THREE.Object3D(), _c = new THREE.Color();
export class Prefab {
  // draw(B): dibuja la pieza en un Bat, con el suelo en y = 0 y mirando hacia +z
  constructor(draw) { const B = new Bat(); draw(B); settle(B.b, B.g, B.l); this.B = B; this.at = []; }
  // tint: ≤ 2 aclara u oscurece la pieza; un color 0xRRGGBB la pinta (las piezas que se pintan se dibujan en blanco)
  put(x, y, z, ry = 0, s = 1, tint = 1) { this.at.push(x, y, z, ry, s, tint); return this; }
  get n() { return this.at.length / 6; }
  addTo(group, M) {
    const n = this.n, out = []; if (!n) return out;
    const lists = [[this.B.b, M.toon, true], [this.B.h, M.hull, false], [this.B.g, M.glow, false], [this.B.l, M.lamp, false]];
    let tinted = false; for (let i = 0; i < n; i++) if (this.at[i * 6 + 5] !== 1) { tinted = true; break; }
    for (const [list, mat, tint] of lists) {
      if (!list.length) continue;
      const at = (i, m, c) => {
        const a = this.at, k = i * 6, t = a[k + 5]; _o.position.set(a[k], a[k + 1], a[k + 2]); _o.rotation.set(0, a[k + 3], 0); _o.scale.setScalar(a[k + 4]); _o.updateMatrix(); m.copy(_o.matrix);
        if (t > 2) c.setHex(t); else c.setScalar(t);   // tinte: un número ≤ 2 aclara u oscurece; un color (0xRRGGBB) pinta la pieza (coches, sombrillas)
      };
      for (const im of instancedZones(n, at, sizedGeo(list, mat !== M.hull, mat === M.hull), mat, { cell: 200, tint: tint && tinted, lod: 'cajas' })) { group.add(im); out.push(im); }
    }
    return out;
  }
}

// ---------- gente: cuerpo (color de ropa), cabeza (piel) y piernas, cada parte con su color por copia ----------
const SKIN = [0xf0c8a0, 0xd8a078, 0xa87050, 0x7a4a30, 0xf4d8b8, 0xe0b088];
export const CLOTHES = [0xd83a4a, 0xf4f4f0, 0x3a7ad8, 0xf2c230, 0x2a2a36, 0x5ad06a, 0xff8a30, 0x8a5ad8, 0x40c0c8, 0xe86aa0, 0x6a7a8a];
export function makePeople(rng) {
  const list = [];
  return {
    list,
    add(x, y, z, yaw, o = {}) { const p = { x, y, z, yaw, s: o.s ?? rng.rnd(.92, 1.08), shirt: o.shirt ?? rng.pick(CLOTHES), legs: o.legs ?? rng.pick([0x2a3a5a, 0x3a3a42, 0xd8d0c0, 0x4a5a7a, 0x8a6a4a]), skin: rng.pick(SKIN), hair: rng.pick([0x2a1e18, 0x4a3020, 0xc8a060, 0x8a8a8a, 0x1a1a1a]), walk: o.walk || null, ph: rng.rnd(0, TAU), cheer: o.cheer ?? 0 }; list.push(p); return p; },
    // walk: { ax, az, bx, bz, v } va y vuelve entre A y B
    addTo(group, M, anim) {
      const n = list.length; if (!n) return;
      const parts = [[.5, .62, .3, 1.08], [.34, .34, .32, 1.6], [.42, .74, .26, .37], [.36, .12, .34, 1.8]];   // torso, cabeza, piernas, pelo: w h d y
      const geos = parts.map(([w, h, d, y]) => { const B = new Bat(); B.box(w, h, d, 0xffffff, 0, y, 0, 0, false); return Bat.geo(B.b); });
      const mats = [M.toon, M.toon, M.toon, M.toon];
      const ims = geos.map((g, i) => { const im = new THREE.InstancedMesh(g, mats[i], n); im.frustumCulled = false; group.add(im); return im; });
      list.forEach((p, i) => { ims[0].setColorAt(i, _c.setHex(p.shirt)); ims[1].setColorAt(i, _c.setHex(p.skin)); ims[2].setColorAt(i, _c.setHex(p.legs)); ims[3].setColorAt(i, _c.setHex(p.hair)); });
      const place = (t) => {
        for (let i = 0; i < n; i++) {
          const p = list[i]; let x = p.x, z = p.z, y = p.y, yaw = p.yaw;
          if (p.walk) {
            const W = p.walk, L = Math.hypot(W.bx - W.ax, W.bz - W.az) || 1, u = ((t * W.v + p.ph * L) % (2 * L) + 2 * L) % (2 * L), f = u < L ? u / L : 2 - u / L;
            x = W.ax + (W.bx - W.ax) * f; z = W.az + (W.bz - W.az) * f; yaw = Math.atan2(W.bx - W.ax, W.bz - W.az) + (u < L ? 0 : Math.PI);
            y += Math.abs(Math.sin(t * 7 + p.ph)) * .06;
          } else if (p.cheer) y += Math.max(0, Math.sin(t * 5 + p.ph)) * .14 * p.cheer;
          _o.position.set(x, y, z); _o.rotation.set(0, yaw, 0); _o.scale.setScalar(p.s); _o.updateMatrix();
          for (const im of ims) im.setMatrixAt(i, _o.matrix);
        }
        for (const im of ims) im.instanceMatrix.needsUpdate = true;
      };
      place(0);
      if (anim && list.some(p => p.walk || p.cheer)) anim(t => place(t));
    },
  };
}

// ---------- banderas que ondean: una InstancedMesh para todas (mástil aparte, en el lote estático) ----------
export function makeFlags() {
  const list = [];
  return {
    add(x, y, z, yaw, col, w = 2.2, h = 1.4) { list.push({ x, y, z, yaw, col, w, h, ph: hp(x, z, 3) * TAU }); },
    addTo(group, M, anim) {
      const n = list.length; if (!n) return;
      const B = new Bat(); B.box(1, 1, .06, 0xffffff, .5, 0, 0, 0, false);
      const im = new THREE.InstancedMesh(Bat.geo(B.b), M.toon, n); im.frustumCulled = false; group.add(im);
      list.forEach((f, i) => im.setColorAt(i, _c.setHex(f.col)));
      anim(t => {
        for (let i = 0; i < n; i++) { const f = list[i]; _o.position.set(f.x, f.y, f.z); _o.rotation.set(0, f.yaw + Math.sin(t * 2.2 + f.ph) * .28, Math.sin(t * 3.1 + f.ph) * .05); _o.scale.set(f.w * (.94 + .06 * Math.sin(t * 4 + f.ph)), f.h, 1); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); }
        im.instanceMatrix.needsUpdate = true;
      });
    },
  };
}

// ---------- colisiones del decorado (DISENO.md §14): cajas como las de R.solid ----------
export function solids() {
  const list = [];
  return { list, add(x, z, w, d, h, floor = false) { list.push({ x, z, hw: w / 2, hd: d / 2, h, floor }); } };
}

// ---------- distancia a la pista y zonas libres (lo que el decorado no puede tapar) ----------
export function trackTools(R) {
  const T = R.T, CL = T.CL, HWS = R.HWS;
  const dist = (x, z) => { const p = CL[T.near(x, z)]; return Math.hypot(p.x - x, p.z - z); };
  const distRect = (x0, x1, z0, z1) => {   // distancia del rectángulo a la línea central
    let best = 1e9;
    for (let i = 0; i < CL.length; i += 2) { const p = CL[i], dx = Math.max(x0 - p.x, 0, p.x - x1), dz = Math.max(z0 - p.z, 0, p.z - z1), d = dx * dx + dz * dz; if (d < best) best = d; }
    return Math.sqrt(best);
  };
  const kept = (x, z, m = 0) => R.keep.some(([kx, kz, r]) => Math.hypot(x - kx, z - kz) < r + m) || (R.envKeep || []).some(([kx, kz, r]) => Math.hypot(x - kx, z - kz) < r + m);
  const keptRect = (x0, x1, z0, z1, m = 0) => [...R.keep, ...(R.envKeep || [])].some(([x, z, r]) => Math.max(x0 - x, 0, x - x1) ** 2 + Math.max(z0 - z, 0, z - z1) ** 2 < (r + m) ** 2);
  const solidRect = (x0, x1, z0, z1) => R.solid.some(b => b.x + b.hw > x0 && b.x - b.hw < x1 && b.z + b.hd > z0 && b.z - b.hd < z1);
  return { dist, distRect, kept, keptRect, solidRect, water: R.water, HWS };
}
