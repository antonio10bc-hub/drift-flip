// Drift Flip · Núcleo compartido de mapas: fusión de cajas (Batch), rompibles con subida parcial a GPU (makeBrkApi),
// barras móviles en marco local (makeMoverRail) y generador determinista puro (createRng, sin tocar Math.random global).
import { markWindows } from '../render/glass.js';
import * as THREE from 'three';
import { boxGeo, boxMeshes, settle } from '../core/boxes.js';

// ---------- fusión de cajas en pocas mallas con color por vértice (la conversión está en boxes.js) ----------
export class Batch {
  constructor() { this.b = []; this.h = []; this.g = []; }
  // caja de tamaño w×h×d con centro en (x,y,z), girada ry en Y; hull = contorno de tinta, glow = sin sombreado
  box(w, h, d, c, x, y, z, ry = 0, hull = true, glow = false) {
    (glow ? this.g : this.b).push([w, h, d, c, x, y, z, ry, hull ? this.h.length : -1]);   // [8]: índice de su contorno (para recortarlo en la destrucción masiva)
    if (hull) this.h.push([w + .09, h + .09, d + .09, 0, x, y, z, ry]);
  }
  // la última caja es cristal (src/render/glass.js): nx y nz, paños a lo ancho de sus caras; edge, metros sin paño que quedan entre las dos esquinas
  pane(nx, nz = nx, edge = 0) { this.b.at(-1).pane = [nx, nz, edge]; }
  static geo(list, color = true) { return boxGeo(list, color); }
  settle() {   // separa las caras que parpadean y lleva cada contorno con su caja
    settle(this.b, this.g);
    for (const L of [this.b, this.g]) for (const e of L) if (e[8] >= 0) { const h = this.h[e[8]]; h[0] = e[0] + .09; h[1] = e[1] + .09; h[2] = e[2] + .09; h[4] = e[4]; h[5] = e[5]; h[6] = e[6]; }
  }
  // Lote de un mapa entero: sin caras que parpadean, repartido por zonas y con las capas del suelo ordenadas. geo recuerda los vértices de
  // cada lista (los comparten todos sus trozos): la destrucción masiva esconde cajas sueltas escribiendo en ellos (agujeros)
  statMeshes(M) {
    markWindows(this.b); this.settle(); this.geo = { b: null, h: null, g: null }; const out = [];
    if (this.b.length) out.push(...boxMeshes(this.geo.b = boxGeo(this.b), this.b, M.toon, { layers: true }));
    if (this.h.length) out.push(...boxMeshes(this.geo.h = boxGeo(this.h, false), this.h, M.hull, { hull: true }));
    if (this.g.length) out.push(...boxMeshes(this.geo.g = boxGeo(this.g), this.g, M.glow));
    return out;
  }
  meshes(M) {   // para modelos sueltos (coches, barcos): devuelve [cuerpo, contorno, brillo] (los vacíos se omiten)
    const out = [];
    if (this.b.length) out.push(new THREE.Mesh(boxGeo(this.b), M.toon));
    if (this.h.length) out.push(new THREE.Mesh(boxGeo(this.h, false), M.hull));
    if (this.g.length) out.push(new THREE.Mesh(boxGeo(this.g), M.glow));
    return out;
  }
}

// ---------- decorado rompible en bloque con subida parcial a GPU (addUpdateRange) ----------
const FAR_BRK = 220;
export function makeBrkApi(BR, list, M, world) {
  BR.settle(); const geos = [Batch.geo(BR.b), Batch.geo(BR.h, false), Batch.geo(BR.g)];
  [M.toon, M.hull, M.lamp].forEach((m, i) => {
    // por zonas de 300 m que comparten vértices: se recortan con la cámara y, a más de FAR_BRK m, no se dibujan (son bancos, conos, macetas: no se verían)
    const src = geos[i].index.array, zones = new Map(), box = new THREE.Vector3();
    for (const e of list) { if (e.en[i] <= e.st[i]) continue; const k = Math.floor(e.x / 300) + ',' + Math.floor(e.z / 300); let Z = zones.get(k); if (!Z) zones.set(k, Z = []); Z.push(e); }
    for (const L of zones.values()) {
      const idx = new Uint32Array(L.reduce((n, e) => n + (e.en[i] - e.st[i]) * 36, 0)), g = new THREE.BufferGeometry(); let q = 0;
      for (const e of L) { idx.set(src.subarray(e.st[i] * 36, e.en[i] * 36), q); q += (e.en[i] - e.st[i]) * 36; }
      for (const k in geos[i].attributes) g.setAttribute(k, geos[i].attributes[k]);
      g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Box3().setFromPoints(L.flatMap(e => [new THREE.Vector3(e.x - 6, 0, e.z - 6), new THREE.Vector3(e.x + 6, 9, e.z + 6)])).getBoundingSphere(new THREE.Sphere());
      const o = new THREE.Mesh(g, m), s = g.boundingSphere; o.userData.noOcc = true;   // la cámara de la repetición los saca de la lista (occBrk)
      o.onBeforeRender = (r, sc, cam) => g.setDrawRange(0, cam.isPerspectiveCamera && box.setFromMatrixPosition(cam.matrixWorld).distanceTo(s.center) - s.radius > FAR_BRK ? -1 : Infinity);   // -1: ni siquiera cuenta como llamada de dibujo
      world.add(o);
    }
  });
  const orig = geos.map(g => g.attributes.position.array.slice());
  // romper/reponer: solo se sube a la GPU el tramo de vértices de ese objeto (no el lote entero)
  const setRange = (o, on, part = true) => {
    geos.forEach((g, i) => {
      const P = g.attributes.position, a = P.array, s0 = o.st[i] * 72, s1 = o.en[i] * 72;
      if (s1 <= s0) return;
      if (on) a.set(orig[i].subarray(s0, s1), s0); else a.fill(0, s0, s1);
      if (part) P.addUpdateRange(s0, s1 - s0);
      P.needsUpdate = true;
    });
  };
  return {
    list,
    smash(o) { o.broken = true; setRange(o, false); },
    // sus cajas tal cual (para partirlo en trozos): { w, h, d, c, x, y, z, ry }
    parts(o) { return [...BR.b.slice(o.st[0], o.en[0]), ...BR.g.slice(o.st[2], o.en[2])].map(e => ({ w: e[0], h: e[1], d: e[2], c: e[3], x: e[4], y: e[5], z: e[6], ry: e[7] || 0 })); },
    fix(o) { if (o.broken) { o.broken = false; setRange(o, true); } },
    restore() {
      for (const g of geos) g.attributes.position.clearUpdateRanges();
      for (const o of list) if (o.broken) { o.broken = false; setRange(o, true, false); }
    },
  };
}

// suma los rompibles de otro lote a uno que ya existe (cada objeto recuerda de cuál es)
export function joinBrk(base, add) {
  const own = { smash: base.smash, parts: base.parts, fix: base.fix, restore: base.restore }, of = o => o.lot || own;
  for (const o of add.list) o.lot = { smash: add.smash, parts: add.parts, fix: add.fix };
  base.list.push(...add.list); base._g = base._gl = null;
  base.smash = o => of(o).smash(o); base.parts = o => of(o).parts(o); base.fix = o => of(o).fix(o);
  base.restore = () => { own.restore(); add.restore(); };
}

// ---------- barras móviles en marco local ([x, y, z], z hacia delante) ----------
export function makeMoverRail(railPath, rails, drawPoly, MT) {
  function moverRail(g, pts, opt = {}) {
    railPath(pts.map(([x, y, z]) => [x, z, y]), false, true);
    const r = rails[rails.length - 1];
    Object.assign(r, { own: true, moving: true, dyn: true, local: pts, vx: 0, vz: 0 }, opt);
    drawPoly(g, pts.map(([x, y, z]) => [x, z, y]), MT, opt.th || .3);
    return r;
  }
  function placeRail(r, px, py, pz, yaw, dt) {
    const c = Math.cos(yaw), s = Math.sin(yaw), L = r.local, ox = r.segs[0].ax, oz = r.segs[0].az;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < r.segs.length; i++) {
      const q = r.segs[i], a = L[i], b = L[i + 1];
      const ax = px + a[0] * c + a[2] * s, az = pz - a[0] * s + a[2] * c;
      const bx = px + b[0] * c + b[2] * s, bz = pz - b[0] * s + b[2] * c;
      q.ax = ax; q.az = az; q.ah = py + a[1]; q.dx = (bx - ax) / q.len; q.dz = (bz - az) / q.len;   // giro en Y + traslación: longitud y pendiente no cambian
      x0 = Math.min(x0, ax, bx); x1 = Math.max(x1, ax, bx); z0 = Math.min(z0, az, bz); z1 = Math.max(z1, az, bz);
    }
    r.minx = x0 - 3.5; r.maxx = x1 + 3.5; r.minz = z0 - 3.5; r.maxz = z1 + 3.5;
    if (dt > 0 && !r.noVel) { r.vx = (r.segs[0].ax - ox) / dt; r.vz = (r.segs[0].az - oz) / dt; }   // al saltar de ella se conserva su velocidad
  }
  return { moverRail, placeRail };
}

// ---------- generador determinista puro (Mulberry32) para nuevos mapas sin sobrescribir Math.random ----------
export function createRng(seed) {
  let a = seed | 0;
  const next = () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  return {
    next,
    rnd: (lo = 0, hi = 1) => lo + next() * (hi - lo),
    pick: arr => arr[next() * arr.length | 0],
    st: () => a,
  };
}
