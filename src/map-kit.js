// Drift Flip · Núcleo compartido de mapas: fusión de cajas (Batch), rompibles con subida parcial a GPU (makeBrkApi),
// barras móviles en marco local (makeMoverRail) y generador determinista puro (createRng, sin tocar Math.random global).
import * as THREE from 'three';

const BASE = new THREE.BoxGeometry(1, 1, 1);
const BP = BASE.attributes.position.array;
const BN = BASE.attributes.normal.array;
const BI = BASE.index.array;

// ---------- fusión de cajas en una sola geometría con color por vértice ----------
export class Batch {
  constructor() { this.b = []; this.h = []; this.g = []; }
  // caja de tamaño w×h×d con centro en (x,y,z), girada ry en Y; hull = contorno de tinta, glow = sin sombreado
  box(w, h, d, c, x, y, z, ry = 0, hull = true, glow = false) {
    (glow ? this.g : this.b).push([w, h, d, c, x, y, z, ry, hull ? this.h.length : -1]);   // [8]: índice de su contorno (para recortarlo en la destrucción masiva)
    if (hull) this.h.push([w + .09, h + .09, d + .09, 0, x, y, z, ry]);
  }
  static geo(list, color = true) {
    const n = list.length;
    const pos = new Float32Array(n * 72), nor = new Float32Array(n * 72);
    const col = color ? new Float32Array(n * 72) : null;
    const idx = new Uint32Array(n * 36);
    const C = new THREE.Color();
    list.forEach(([w, h, d, c, x, y, z, ry], k) => {
      const cs = Math.cos(ry), sn = Math.sin(ry);
      if (color) C.setHex(c);
      for (let v = 0; v < 24; v++) {
        const o = k * 72 + v * 3;
        const px = BP[v * 3] * w, py = BP[v * 3 + 1] * h, pz = BP[v * 3 + 2] * d;
        const nx = BN[v * 3], nz = BN[v * 3 + 2];
        pos[o] = x + px * cs + pz * sn; pos[o + 1] = y + py; pos[o + 2] = z - px * sn + pz * cs;
        nor[o] = nx * cs + nz * sn; nor[o + 1] = BN[v * 3 + 1]; nor[o + 2] = -nx * sn + nz * cs;
        if (color) { col[o] = C.r; col[o + 1] = C.g; col[o + 2] = C.b; }
      }
      for (let i = 0; i < 36; i++) idx[k * 36 + i] = BI[i] + k * 24;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (color) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    return g;
  }
  // como meshes(), pero recuerda qué geometría es cada lista: la destrucción masiva esconde cajas sueltas del lote (agujeros)
  statMeshes(M) {
    const geo = { b: null, h: null, g: null }, out = [];
    if (this.b.length) { const m = new THREE.Mesh(geo.b = Batch.geo(this.b), M.toon); out.push(m); }
    if (this.h.length) { const m = new THREE.Mesh(geo.h = Batch.geo(this.h, false), M.hull); out.push(m); }
    if (this.g.length) { const m = new THREE.Mesh(geo.g = Batch.geo(this.g), M.glow); out.push(m); }
    this.geo = geo; return out;
  }
  meshes(M) {   // devuelve [cuerpo, contorno, brillo] (los vacíos se omiten)
    const out = [];
    if (this.b.length) out.push(new THREE.Mesh(Batch.geo(this.b), M.toon));
    if (this.h.length) out.push(new THREE.Mesh(Batch.geo(this.h, false), M.hull));
    if (this.g.length) out.push(new THREE.Mesh(Batch.geo(this.g), M.glow));
    return out;
  }
}

// ---------- decorado rompible en bloque con subida parcial a GPU (addUpdateRange) ----------
export function makeBrkApi(BR, list, M, world) {
  const geos = [Batch.geo(BR.b), Batch.geo(BR.h, false), Batch.geo(BR.g)];
  [M.toon, M.hull, M.lamp].forEach((m, i) => {
    const o = new THREE.Mesh(geos[i], m);
    o.frustumCulled = false;
    world.add(o);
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
