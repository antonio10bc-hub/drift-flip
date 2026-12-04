// Drift Flip: distritos de la ciudad (puerto, centro, polígono) y tráfico ligero de coches.
// Todo el decorado estático se fusiona en pocas mallas (color por vértice) para no disparar las llamadas de dibujo.
import * as THREE from 'three';

const TAU = Math.PI * 2, rnd = (a = 0, b = 1) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const INK = 0x0f0f1b;

// ---------- fusión de cajas en una sola geometría ----------
const BASE = new THREE.BoxGeometry(1, 1, 1), BP = BASE.attributes.position.array, BN = BASE.attributes.normal.array, BI = BASE.index.array;
class Batch {
  constructor() { this.b = []; this.h = []; this.g = []; }
  // caja de tamaño w×h×d con centro en (x,y,z), girada ry en Y; hull = contorno de tinta, glow = sin sombreado
  box(w, h, d, c, x, y, z, ry = 0, hull = true, glow = false) {
    (glow ? this.g : this.b).push([w, h, d, c, x, y, z, ry]);
    if (hull) this.h.push([w + .09, h + .09, d + .09, 0, x, y, z, ry]);
  }
  static geo(list, color = true) {
    const n = list.length, pos = new Float32Array(n * 72), nor = new Float32Array(n * 72), col = color ? new Float32Array(n * 72) : null, idx = new Uint32Array(n * 36), C = new THREE.Color();
    list.forEach(([w, h, d, c, x, y, z, ry], k) => {
      const cs = Math.cos(ry), sn = Math.sin(ry); if (color) C.setHex(c);
      for (let v = 0; v < 24; v++) {
        const o = k * 72 + v * 3, px = BP[v * 3] * w, py = BP[v * 3 + 1] * h, pz = BP[v * 3 + 2] * d, nx = BN[v * 3], nz = BN[v * 3 + 2];
        pos[o] = x + px * cs + pz * sn; pos[o + 1] = y + py; pos[o + 2] = z - px * sn + pz * cs;
        nor[o] = nx * cs + nz * sn; nor[o + 1] = BN[v * 3 + 1]; nor[o + 2] = -nx * sn + nz * cs;
        if (color) { col[o] = C.r; col[o + 1] = C.g; col[o + 2] = C.b; }
      }
      for (let i = 0; i < 36; i++) idx[k * 36 + i] = BI[i] + k * 24;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (color) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g;
  }
  meshes(M) {   // devuelve [cuerpo, contorno, brillo] (los vacíos se omiten)
    const out = [];
    if (this.b.length) out.push(new THREE.Mesh(Batch.geo(this.b), M.toon));
    if (this.h.length) out.push(new THREE.Mesh(Batch.geo(this.h, false), M.hull));
    if (this.g.length) out.push(new THREE.Mesh(Batch.geo(this.g), M.glow));
    return out;
  }
}

// ---------- distritos ----------
export const districtOf = z => z < -120 ? 'puerto' : z > 120 ? 'poligono' : 'centro';
export const DISTRICT_NAME = { puerto: 'PUERTO', centro: 'CENTRO', poligono: 'POLÍGONO' };

// carriles del tráfico: anillo exterior (2 sentidos) e interior (1 sentido)
const LANES = [{ h: 199, dir: 1, n: 8 }, { h: 207, dir: -1, n: 8 }, { h: 113, dir: 1, n: 5 }];
export const onRoad = (x, z) => LANES.some(({ h }) => (Math.abs(Math.abs(x) - h) < 2 && Math.abs(z) <= h + 2) || (Math.abs(Math.abs(z) - h) < 2 && Math.abs(x) <= h + 2));

export function buildCity({ world, scene, boxes, grad, LOT, PARK }) {
  const M = {
    toon: new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: grad }),
    hull: new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }),
    glow: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }),
  };
  const B = new Batch();
  const solid = (w, h, d, c, x, z, y0 = 0, hull = true) => { boxes.push({ x, z, hw: w / 2, hd: d / 2, h: y0 + h, floor: false }); B.box(w, h, d, c, x, y0 + h / 2, z, 0, hull); };
  // objetos pequeños rompibles: van en su propio lote; romper uno = colapsar sus vértices (sin colisión dura)
  const BR = new Batch(), list = [];
  const brk = (x, z, r, h, cols, fn) => { const st = [BR.b.length, BR.h.length, BR.g.length]; fn(BR); list.push({ x, z, r, h, cols, st, en: [BR.b.length, BR.h.length, BR.g.length], broken: false }); };
  const lot = (x, z, c) => B.box(56, .04, 56, c, x, 0, z, 0, false);

  // --- CENTRO: torres de cristal, neones, árboles y farolas ---
  const CF = [0xd8c8a8, 0xc88a6a, 0xb8c4cc, 0xe0d4c0, 0xa8b8c8, 0xd0a890], NEON = [0xff4a8a, 0x5ae8ff, 0xffd84a, 0x9a6aff];
  const tower = (x, z, w, d, H, c) => {
    solid(w, H, d, c, x, z);
    for (let y = 6; y < H - 3; y += 4.2) B.box(w + .14, 1.6, d + .14, 0x3a6a9a, x, y, z, 0, false);   // cristal
    B.box(w * .6, 6, d * .6, c, x, H + 3, z); B.box(w * .6 + .1, .6, d * .6 + .1, pick(NEON), x, H + 6.2, z, 0, false, true);   // corona con neón
    if (Math.random() < .7) B.box(.4, 7, w * .5, pick(NEON), x + w / 2 + .3, H - 9, z, 0, true, true);   // rótulo vertical
  };
  const tree = (x, z) => brk(x, z, 1.2, 7, [0x4f9a4a, 0x67b85a, 0x6a4a32, 0x9a8a78], B => { B.box(1.6, .8, 1.6, 0x9a8a78, x, .4, z); B.box(.5, 3, .5, 0x6a4a32, x, 2.3, z); B.box(3.2, 2.4, 3.2, 0x4f9a4a, x, 4.6, z); B.box(2, 1.4, 2, 0x67b85a, x, 6.4, z); });
  const lamp = (x, z, c = 0xfff2c0) => brk(x, z, .5, 7.2, [0x2a2a36, c, 0x2a2a36], B => { B.box(.4, 7, .4, 0x2a2a36, x, 3.5, z); B.box(1.6, .3, .6, 0x2a2a36, x, 7, z); B.box(1, .3, .5, c, x, 6.75, z, 0, false, true); });
  function centro(x, z) {
    lot(x, z, 0xc9bfae);
    if (Math.random() < .55) {
      const c = pick(CF); solid(46, 6, 46, c, x, z); B.box(46.3, 1, 46.3, pick(NEON), x, 6.2, z, 0, false, true);   // zócalo comercial con franja de neón
      for (let k = 0; k < 4; k++) B.box(12, .3, 3, pick([0xd83a4a, 0x2e6ac8, 0xe8c870]), x - 15 + k * 10, 4, z - 24.5, 0, true);   // toldos
      tower(x, z, 32, 32, rnd(55, 95), pick(CF));
    } else {
      tower(x - 13, z, 24, 44, rnd(32, 60), pick(CF)); tower(x + 14, z - 13, 22, 22, rnd(22, 42), pick(CF));
      for (const [a, b] of [[8, 9], [20, 9], [8, 21], [20, 21]]) tree(x + a, z + b);
      brk(x + 14, z + 15, 1.5, 1, [0x8a5a3a], B => B.box(3, .6, 1, 0x8a5a3a, x + 14, .5, z + 15));   // banco
    }
    for (const [a, b] of [[-27, -27], [27, -27], [-27, 27], [27, 27]]) lamp(x + a, z + b);
  }

  // --- PUERTO: naves, pilas de contenedores, grúas, muelle y barco ---
  const PW = [0x2f4a6e, 0x8a4a32, 0x2f7a7a, 0x6a7a86], CONT = [0xc8402e, 0x2e6ac8, 0x2ea88a, 0xe8902e, 0x8a3ab0, 0xd8c43a, 0x5a6a7a];
  const container = (x, y, z, ry = 0, c = pick(CONT)) => { B.box(6.1, 2.6, 2.5, c, x, y + 1.3, z, ry); for (const k of [-2, -.7, .7, 2]) B.box(.12, 2.2, 2.56, 0x0f0f1b, x + (ry ? 0 : k), y + 1.3, z + (ry ? k : 0), ry, false); };
  const stack = (x, z, n) => { boxes.push({ x, z, hw: 3.05, hd: 1.25, h: n * 2.6, floor: false }); for (let k = 0; k < n; k++) container(x, k * 2.6, z); };
  const shed = (x, z, w, d, H, c, roof) => {   // nave con tejado en diente de sierra
    solid(w, H, d, c, x, z); B.box(w + .2, .5, d + .2, roof, x, H + .25, z, 0, false);
    for (let k = -w / 2 + 3; k < w / 2 - 1; k += 6) { B.box(4, 2.2, d - 2, roof, x + k, H + 1.6, z); B.box(.8, 2, d - 2.2, 0x8ad8f0, x + k + 2.3, H + 1.5, z, 0, false); }
    for (let k = -w / 2 + 6; k < w / 2 - 4; k += 12) { B.box(6, 6.5, .2, 0x3a3a46, x + k, 3.25, z - d / 2 - .1, 0, false); B.box(6.4, .5, .3, 0xe8c870, x + k, 6.6, z - d / 2 - .1, 0, false); }
  };
  function puerto(x, z) {
    lot(x, z, 0x8f9aa0);
    for (let k = -24; k <= 24; k += 12) B.box(.4, .05, 50, 0xe8c870, x + k, .02, z, 0, false);
    shed(x, z + 14, 50, 22, rnd(10, 14), pick(PW), 0x4a5260);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const n = 1 + (Math.random() * 3 | 0); stack(x - 17 + c * 17, z - 21 + r * 7, n); }
    for (let k = 0; k < 4; k++) { const bx = x - 27 + k * 18, bz = z - 27.5; brk(bx, bz, .4, 1, [0x2a2a36, 0xe8c870], B => { B.box(.6, 1, .6, 0x2a2a36, bx, .5, bz); B.box(.66, .2, .66, 0xe8c870, bx, .8, bz, 0, false); }); }
  }
  // muelle al sur, fuera de la zona jugable (agua, grúas y barco)
  {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(2240, 820), new THREE.MeshToonMaterial({ color: 0x2f78a8, gradientMap: grad }));
    water.rotation.x = -Math.PI / 2; water.position.set(0, .05, -294 - 410); scene.add(water);
    B.box(560, .06, 22, 0x9aa0a4, 0, .02, -283, 0, false);
    for (let k = -270; k < 270; k += 4) B.box(2, .4, .5, (k / 4) % 2 ? 0x1a1a24 : 0xe8c870, k, .2, -293.8, 0, false);
    for (let k = -260; k < 270; k += 26) B.box(.8, .9, .8, 0x2a2a36, k, .45, -291.5);
    for (const cx of [-170, -40, 90, 210]) {
      const Y = 0xe8b02e, R = 0xc83a2e;
      for (const lx of [-8, 8]) for (const lz of [-276, -290]) B.box(1.6, 38, 1.6, Y, cx + lx, 19, lz);
      for (const lx of [-8, 8]) B.box(1.4, 1.4, 16, R, cx + lx, 20, -283);
      B.box(19, 2.4, 2.4, Y, cx, 39, -276); B.box(19, 2.4, 2.4, Y, cx, 39, -290);
      B.box(4, 3, 90, Y, cx, 42, -300); B.box(5, 4, 5, R, cx, 39, -296); B.box(4.2, 3.2, 6, 0xf4f4e8, cx, 45, -270);
      for (let k = 0; k < 3; k++) container(cx + rnd(-12, 12), 0, -283 + rnd(-5, 5), Math.PI / 2 * (Math.random() < .5));
    }
    for (const [sx, sz, L] of [[-60, -340, 150], [190, -380, 110]]) {   // barcos portacontenedores
      B.box(L, 10, 24, 0x1f2f4a, sx, 5, sz); B.box(L + .2, 3, 24.2, 0xb8342a, sx, .5, sz, 0, false); B.box(L * .98, .6, 23, 0xe8ecf0, sx, 10.2, sz, 0, false);
      B.box(12, 16, 20, 0xf0f0e8, sx + L / 2 - 12, 18, sz); B.box(12.2, 1.4, 20.2, 0x3a6a9a, sx + L / 2 - 12, 22, sz, 0, false);
      for (let a = -L / 2 + 8; a < L / 2 - 22; a += 6.4) for (let b = -1; b <= 1; b++) { const n = 1 + (Math.random() * 3 | 0); for (let y = 0; y < n; y++) container(a + sx, 10.3 + y * 2.6, sz + b * 7.5, Math.PI / 2); }
    }
  }

  // --- POLÍGONO: naves, chimeneas, silos, depósitos, bidones y palés ---
  const IW = [0xb8a070, 0x7a8a6a, 0x9a9a94, 0xa86a4a];
  const chimney = (x, z, H) => { solid(3, H, 3, 0xe8e4dc, x, z); for (let y = H - 2; y > H - 12; y -= 4) B.box(3.14, 2, 3.14, 0xc83a2e, x, y, z, 0, false); B.box(3.6, 1, 3.6, 0x3a3a46, x, H + .5, z); };
  const silo = (x, z, H) => { solid(6, H, 4, 0xd8d8d0, x, z); B.box(4, H, 6, 0xd8d8d0, x, H / 2, z); B.box(4.4, 1.6, 4.4, 0xa8a8a0, x, H + .8, z); B.box(.4, H, .4, 0x4a4a56, x + 3.2, H / 2, z, 0, false); };
  const drums = (x, z) => { for (let k = 0; k < 4; k++) { const c = pick([0x2e6ac8, 0xc83a2e, 0x3a8a4a, 0xe8c870]), dx = x + (k % 2) * 1.2, dz = z + (k >> 1) * 1.2; brk(dx, dz, .55, 1.2, [c, 0x2a2a36], B => { B.box(1, 1.2, 1, c, dx, .6, dz); B.box(1.04, .12, 1.04, 0x2a2a36, dx, .8, dz, 0, false); }); } };
  const pallets = (x, z) => { const n = 1 + (Math.random() * 3 | 0); brk(x, z, 1.3, n * .5, [0xb08a5a, 0x7a5a3a], B => { B.box(2.4, n * .5, 2.4, 0xb08a5a, x, n * .25, z); for (let k = 0; k < n; k++) B.box(2.5, .12, 2.5, 0x7a5a3a, x, k * .5 + .06, z, 0, false); }); };
  function poligono(x, z) {
    lot(x, z, 0x8c8880);
    for (let k = -26; k < 26; k += 3) B.box(1.5, .05, .5, k % 2 ? 0x1a1a24 : 0xe8c870, x + k, .03, z - 2, 0, false);   // franja de peligro
    shed(x, z + 13, 48, 26, rnd(9, 14), pick(IW), 0x5a5e66);
    if (Math.random() < .5) { chimney(x - 18, z - 16, rnd(26, 40)); silo(x + 4, z - 16, rnd(12, 18)); silo(x + 14, z - 16, rnd(12, 18)); }
    else { solid(14, 7, 10, 0x9aa0a4, x - 14, z - 18); B.box(14.2, 1, 10.2, 0xe8c870, x - 14, 6, z - 18, 0, false); chimney(x + 16, z - 20, rnd(22, 34)); pallets(x + 6, z - 18); pallets(x + 6, z - 13); }
    drums(x - 24, z - 6); drums(x + 22, z - 6);
  }

  // reparto de manzanas (el centro de 3×3 y los parques se respetan)
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    if ((Math.abs(i) < 2 && Math.abs(j) < 2) || PARK.has(i + ',' + j)) continue;
    const x = i * LOT, z = j * LOT, d = districtOf(z);
    if (d === 'puerto') puerto(x, z); else if (d === 'poligono') poligono(x, z); else centro(x, z);
  }
  for (const m of B.meshes(M)) world.add(m);
  const geos = [Batch.geo(BR.b), Batch.geo(BR.h, false), Batch.geo(BR.g)];
  [M.toon, M.hull, M.glow].forEach((m, i) => { const o = new THREE.Mesh(geos[i], m); o.frustumCulled = false; world.add(o); });
  const orig = geos.map(g => g.attributes.position.array.slice());
  const setRange = (o, on) => { geos.forEach((g, i) => { const a = g.attributes.position.array, s0 = o.st[i] * 72, s1 = o.en[i] * 72; if (s1 <= s0) return;
    if (on) a.set(orig[i].subarray(s0, s1), s0); else a.fill(0, s0, s1); g.attributes.position.needsUpdate = true; }); };
  const brkApi = { list, smash(o) { o.broken = true; setRange(o, false); }, restore() { for (const o of list) if (o.broken) { o.broken = false; setRange(o, true); } } };
  return { M, brk: brkApi };
}

// ---------- tráfico ligero: coches lentos que rodean la ciudad, se paran ante el jugador y la grúa sirve de rampa ----------
function ringPath(h, dir, R = 9) {   // cuadrado de lado 2h con esquinas redondeadas, en sentido dir
  const pts = [];
  for (const [cx, cz, a0] of [[h - R, h - R, 0], [-(h - R), h - R, Math.PI / 2], [-(h - R), -(h - R), Math.PI], [h - R, -(h - R), Math.PI * 1.5]])
    for (let k = 0; k <= 6; k++) { const a = a0 + k / 6 * Math.PI / 2; pts.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
  if (dir < 0) pts.reverse(); pts.push(pts[0]);
  const segs = []; let s0 = 0;
  for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az); segs.push({ ax, az, dx: (bx - ax) / len, dz: (bz - az) / len, len, s0 }); s0 += len; }
  return { segs, len: s0 };
}
function pathAt(p, s) { s = ((s % p.len) + p.len) % p.len; let g = p.segs[0]; for (const q of p.segs) { if (s >= q.s0) g = q; else break; } const t = s - g.s0; return { x: g.ax + g.dx * t, z: g.az + g.dz * t, yaw: Math.atan2(g.dx, g.dz) }; }

function carModel(type, c) {   // modelos de coche a lo largo de +z, con el suelo en y=0
  const B = new Batch(), W = 0x1a1a24, GL = 0x2a3a5a;
  const wheels = (L, w) => { for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(.5, .8, .8, W, a * w / 2, .4, b * (L / 2 - .9)); };
  if (type === 'rail') {   // góndola larga con una barra de grind amarilla encima: grind en marcha
    const L = 15, RH = 2.6;
    B.box(2.4, 2.2, 2.6, c, 0, 1.4, L / 2 - 1.4); B.box(2.44, .7, 1, GL, 0, 1.9, L / 2 - .5, 0, false);
    B.box(.5, .25, .1, 0xfff2c0, -.8, .8, L / 2 - .08, 0, false, true); B.box(.5, .25, .1, 0xfff2c0, .8, .8, L / 2 - .08, 0, false, true);
    B.box(2.5, .5, L - 3, 0x3a3a46, 0, .9, -1.4); B.box(2.6, .2, L - 3, c, 0, 1.25, -1.4, 0, false);
    for (let z = -L / 2 + .6; z < L / 2 - 2.6; z += 2.4) B.box(.22, RH - 1.3, .22, 0x2a2a36, 0, (RH + 1.3) / 2, z);
    B.box(.26, .26, L - 2.4, 0xf2c230, 0, RH, -1.2); for (let z = -L / 2 + 1.5; z < L / 2 - 2.4; z += 4) B.box(.28, .27, .5, 0x2a2a36, 0, RH, z, 0, false);
    wheels(L, 2.5); return { B, L, w: 2.5, h: 1.4, rail: { a: -L / 2 + .2, b: L / 2 - 2.6, h: RH } };
  }
  // grúa portacoches: plataforma inclinada desde el suelo (detrás) hasta 2.6 m (delante): rampa en marcha
  B.box(2.4, 1.9, 2.4, c, 0, 1.25, 3.3); B.box(2.44, .7, .9, GL, 0, 1.7, 4.1, 0, false); B.box(.5, .25, .1, 0xfff2c0, -.8, .8, 4.52, 0, false, true); B.box(.5, .25, .1, 0xfff2c0, .8, .8, 4.52, 0, false, true);
  B.box(.8, .3, 2.2, 0xffa020, 0, 2.35, 3.3, 0, false, true);   // rotativo
  B.box(1.6, .7, 6, 0x3a3a46, 0, .6, -.6);
  const RL = 6.5, RH = 3.2, len = Math.hypot(RH, RL);
  for (let k = 0; k < 7; k++) { const t = (k + .5) / 7; B.box(2.6, .25, len / 7 + .02, k % 2 ? 0xe8c870 : 0x2a2a36, 0, t * RH, -4.5 + t * RL, 0, true); }
  for (const a of [-1, 1]) B.box(.3, RH * .5, .3, 0x3a3a46, a * 1, RH * .25, 1.2);   // puntales
  B.box(2.8, .3, .4, 0xf2c230, 0, RH, -4.5 + RL, 0, false);
  wheels(9, 2.6); return { B, L: 9, w: 2.6, h: 1.2, ramp: { L: RL, H: RH, back: 4.5 } };
}

export function makeTraffic({ world, boxes, surfs, rails, M, blip }) {
  const cars = [], lanes = LANES.map(l => ({ ...l, p: ringPath(l.h, l.dir), cars: [] }));
  const cache = {};
  for (const ln of lanes) for (let k = 0; k < ln.n; k++) {
    const type = k % 2 ? 'tow' : 'rail', col = type === 'tow' ? 0xe8803a : pick([0x2e6ac8, 0xd83a4a, 0x3a8a4a, 0x8a3ab0]);   // solo vehículos con rampa o con barra
    const key = type + col; const md = cache[key] || (cache[key] = carModel(type, col));
    if (!md.meshes) md.meshes = md.B.meshes(M);
    const g = new THREE.Group(); for (const m of md.meshes) g.add(new THREE.Mesh(m.geometry, m.material));
    world.add(g);
    const box = { x: 0, z: 0, hw: 1, hd: 1, h: md.h, floor: false }; boxes.push(box);
    let surf = null; if (md.ramp) { surf = { k: 'k', x: 0, z: 0, yaw: 0, w: md.w, L: md.ramp.L, H: md.ramp.H, b: 0, end: md.ramp.L, s: 0, c: 1 }; surfs.push(surf); }
    const c0 = {}; let rail = null; if (md.rail) { const ln0 = md.rail.b - md.rail.a; rail = { segs: [{ ax: 0, az: 0, ah: md.rail.h, dx: 0, dz: 1, dh: 0, len: ln0, s0: 0 }], len: ln0, closed: false, minx: 0, maxx: 0, minz: 0, maxz: 0, moving: true }; rails.push(rail); c0.cab = { x: 0, z: 0, hw: 1.3, hd: 1.3, h: 2.5, floor: false }; boxes.push(c0.cab); }
    const c = { ...c0, g, md, box, surf, rail, ln, s: k / ln.n * ln.p.len + rnd(-8, 8), v: rnd(8, 10), vmax: rnd(8, 10.5), honk: 0 };
    cars.push(c); ln.cars.push(c);
  }
  for (const ln of lanes) ln.cars.sort((a, b) => a.s - b.s);
  function update(dt, S) {
    for (const ln of lanes) for (let k = 0; k < ln.cars.length; k++) {
      const c = ln.cars[k], lead = ln.cars[(k + 1) % ln.cars.length], L = ln.p.len;
      const q = pathAt(ln.p, c.s), fx = Math.sin(q.yaw), fz = Math.cos(q.yaw);
      let tgt = c.vmax;
      // frena si el jugador está delante en su carril (o encima/al lado, para no atravesarlo)
      if (S && !S.grind) { const dx = S.x - q.x, dz = S.z - q.z, fwd = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx);
        if (S.y < c.md.h + 1.5 && lat < c.md.w / 2 + 1.6 && fwd > -c.md.L / 2 - 1 && fwd < c.md.L / 2 + 9) {
          tgt = 0; if (fwd > 0 && c.honk <= 0 && Math.hypot(S.vx, S.vz) < 3) { c.honk = 4; blip && blip(330, 320, .35, 'square', .18); } } }
      c.honk -= dt;
      const gap = ((lead.s - c.s) % L + L) % L - (lead.md.L + c.md.L) / 2;
      if (lead !== c) tgt = Math.min(tgt, Math.max(0, (gap - 4) * .8));
      c.v += Math.max(-14 * dt, Math.min(4 * dt, tgt - c.v)); c.s = (c.s + c.v * dt) % L;
      const p = pathAt(ln.p, c.s + c.md.L * .2), yaw = Math.atan2(p.x - q.x, p.z - q.z) || q.yaw;   // suaviza el giro en las esquinas
      c.g.position.set(q.x, 0, q.z); c.g.rotation.y = yaw;
      const sx = Math.abs(Math.sin(yaw)) > .7071; c.box.x = q.x; c.box.z = q.z; c.box.hw = (sx ? c.md.L : c.md.w) / 2; c.box.hd = (sx ? c.md.w : c.md.L) / 2;
      if (c.surf) {   // la rampa empieza en la trasera y sube hacia delante
        const s = c.surf, sy = Math.sin(yaw), cy = Math.cos(yaw); s.yaw = yaw; s.s = sy; s.c = cy; s.x = q.x - sy * c.md.ramp.back; s.z = q.z - cy * c.md.ramp.back;
        c.box.x = q.x + sy * 3.7; c.box.z = q.z + cy * 3.7; c.box.hw = c.box.hd = 1.1; c.box.h = 2.1;   // solo la cabina ocupa sitio: el chasis queda bajo la rampa
      }
      if (c.rail) {   // la barra viaja con el camión (quien grinda se mueve con ella)
        const r = c.rail, g = r.segs[0], sy = Math.sin(yaw), cy = Math.cos(yaw);
        g.ax = q.x + sy * c.md.rail.a; g.az = q.z + cy * c.md.rail.a; g.dx = sy; g.dz = cy;
        const bx = g.ax + sy * g.len, bz = g.az + cy * g.len;
        c.cab.x = q.x + sy * (c.md.L / 2 - 1.4); c.cab.z = q.z + cy * (c.md.L / 2 - 1.4);   // cabina alta; la caja baja cubre la góndola
        c.box.x = q.x - sy * 1.4; c.box.z = q.z - cy * 1.4; const sx2 = Math.abs(sy) > .7071; c.box.hw = (sx2 ? c.md.L - 3 : c.md.w) / 2; c.box.hd = (sx2 ? c.md.w : c.md.L - 3) / 2;
        r.minx = Math.min(g.ax, bx) - 3.5; r.maxx = Math.max(g.ax, bx) + 3.5; r.minz = Math.min(g.az, bz) - 3.5; r.maxz = Math.max(g.az, bz) + 3.5;
      }
    }
  }
  return { update, cars };
}
