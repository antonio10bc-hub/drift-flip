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
// puerto: la franja pegada al mar (fila sur); polígono: la esquina noreste; el resto es ciudad
export const districtOf = (x, z) => z < -210 ? 'puerto' : x > 130 && z > 130 ? 'poligono' : 'centro';
export const DISTRICT_NAME = { puerto: 'PUERTO', centro: 'CIUDAD', poligono: 'POLÍGONO' };
export const SOUTH_LIMIT = 298;   // el muelle se puede recorrer hasta el borde del agua

// carriles del tráfico: anillo exterior (2 sentidos) e interior (1 sentido)
const LANES = [{ h: 199, dir: 1, n: 8 }, { h: 207, dir: -1, n: 8 }, { h: 113, dir: 1, n: 5 }];
export const onRoad = (x, z) => LANES.some(({ h }) => (Math.abs(Math.abs(x) - h) < 2 && Math.abs(z) <= h + 2) || (Math.abs(Math.abs(z) - h) < 2 && Math.abs(x) <= h + 2));

export function buildCity({ world, scene, boxes, surfs, grad, LOT, PARK, railPath, arcPts }) {
  const M = {
    toon: new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: grad }),
    hull: new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }),
    glow: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }),
  };
  const B = new Batch();
  const solid = (w, h, d, c, x, z, y0 = 0, hull = true, floor = false) => { boxes.push({ x, z, hw: w / 2, hd: d / 2, h: y0 + h, floor }); B.box(w, h, d, c, x, y0 + h / 2, z, 0, hull); };
  // objetos pequeños rompibles: van en su propio lote; romper uno = colapsar sus vértices (sin colisión dura)
  const BR = new Batch(), list = [];
  const brk = (x, z, r, h, cols, fn) => { const st = [BR.b.length, BR.h.length, BR.g.length]; fn(BR); list.push({ x, z, r, h, cols, st, en: [BR.b.length, BR.h.length, BR.g.length], broken: false }); };
  const tree = (x, z) => brk(x, z, 1.2, 7, [0x4f9a4a, 0x67b85a, 0x6a4a32, 0x9a8a78], B => { B.box(1.6, .8, 1.6, 0x9a8a78, x, .4, z); B.box(.5, 3, .5, 0x6a4a32, x, 2.3, z); B.box(3.2, 2.4, 3.2, 0x4f9a4a, x, 4.6, z); B.box(2, 1.4, 2, 0x67b85a, x, 6.4, z); });
  const lamp = (x, z) => brk(x, z, .5, 7.2, [0x2a2a36, 0xfff2c0, 0x2a2a36], B => { B.box(.4, 7, .4, 0x2a2a36, x, 3.5, z); B.box(1.6, .3, .6, 0x2a2a36, x, 7, z); B.box(1, .3, .5, 0xfff2c0, x, 6.75, z, 0, false, true); });
  const crate = (x, y, z, c = pick([0xb08a5a, 0xc49a62, 0xa07a4a])) => brk(x, z, .9, y + 1.6, [c, 0x6a4a2a, 0xe8c870], B => { B.box(1.6, 1.6, 1.6, c, x, y + .8, z); B.box(1.66, .2, 1.66, 0x6a4a2a, x, y + 1.3, z, 0, false); B.box(1.66, .2, 1.66, 0x6a4a2a, x, y + .3, z, 0, false); });
  const crates = (x, z, n = 3) => { for (let r = 0; r < n; r++) for (let k = 0; k < n - r; k++) crate(x + (k - (n - r - 1) / 2) * 1.75, r * 1.6, z); };
  const drums = (x, z) => { for (let k = 0; k < 4; k++) { const c = pick([0x2e6ac8, 0xc83a2e, 0x3a8a4a, 0xe8c870]), dx = x + (k % 2) * 1.2, dz = z + (k >> 1) * 1.2; brk(dx, dz, .55, 1.2, [c, 0x2a2a36], B => { B.box(1, 1.2, 1, c, dx, .6, dz); B.box(1.04, .12, 1.04, 0x2a2a36, dx, .8, dz, 0, false); }); } };
  // rampa con piel propia (contenedores, hormigón con franjas...): misma física que las del parque
  function ramp(x, z, yaw, w, L, H, b = 0, cols = [0xa8a8b2, 0xb4b4be], lip = true) {
    const s = { k: 'k', x, z, yaw, w, L, H, b, end: L, s: Math.sin(yaw), c: Math.cos(yaw) }; surfs.push(s);
    const n = Math.max(8, Math.round(L / 1.3)), sy = s.s, cy = s.c;
    for (let i = 0; i < n; i++) { const h = b + (i + .6) / n * H, u = (i + .5) * L / n; B.box(w, h, L / n, cols[i % cols.length], x + sy * u, h / 2, z + cy * u, yaw); }
    if (lip) B.box(w + .2, .22, .3, 0xf2c230, x + sy * (L - .15), b + H, z + cy * (L - .15), yaw, false);
  }

  // ===== CIUDAD: los edificios grises originales, farolas y saltos que acaban en cosas rompibles =====
  const BCOL = [0x9aa0ac, 0xa8a49c, 0x8e96a4, 0xb0aca6, 0x98a4a8, 0xa0a0a8];
  const building = (x, z, w, d, h) => {
    solid(w, h, d, pick(BCOL), x, z);
    for (let y = 5; y < h - 3; y += 4.5) B.box(w + .12, 1.4, d + .12, 0x3a4a6a, x, y, z, 0, false);   // bandas de ventanas
    B.box(w * .5, 2.4, d * .4, 0x7e828e, x + w * .15, h + 1.2, z - d * .1);   // casetas del tejado
  };
  function ciudad(x, z, i, j) {
    if ((i + j) % 2) { building(x - 13, z - 13, 28, 28, rnd(26, 70)); building(x + 14, z + 6, 26, 42, rnd(18, 48)); B.box(26, .45, 18, 0xc4c4cc, x - 13, .22, z + 18); tree(x - 20, z + 18); tree(x - 6, z + 18); }
    else building(x, z, 50, 50, rnd(36, 90));
    lamp(x - 27, z - 27); lamp(x + 27, z + 27);
  }
  // saltos grandes en calles tranquilas: al caer arrasas cajas, árboles y farolas
  ramp(-40, 47, 0, 8, 10, 3.4);
  for (const zz of [72, 80, 88]) crates(-44 + (zz % 16 ? 0 : 6), zz, 3);
  tree(-35, 76); tree(-46, 94); lamp(-36, 96); lamp(-44, 66); crates(-38, 100, 2);
  ramp(54, -40, Math.PI / 2, 8, 10, 3.4);
  for (const xx of [78, 86, 94]) for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - r; k++) crate(xx, r * 1.6, -43 + (k - (2 - r) / 2) * 1.75 + (xx === 86 ? 5 : 0));
  tree(82, -34); tree(100, -46); lamp(90, -33); lamp(104, -36);

  // ===== PUERTO: plataformas de juego con piel portuaria =====
  const CONT = [0xc8402e, 0x2e6ac8, 0x2ea88a, 0xe8902e, 0x8a3ab0, 0xd8c43a, 0x5a6a7a];
  const container = (x, y, z, ry = 0, c = pick(CONT), ribs = true) => { B.box(6.1, 2.6, 2.5, c, x, y + 1.3, z, ry); if (ribs) for (const k of [-2, -.7, .7, 2]) B.box(.12, 2.2, 2.56, 0x0f0f1b, x + (ry ? 0 : k), y + 1.3, z + (ry ? k : 0), ry, false); };
  // bloque de contenedores (a lo largo de X): nx × nz × alto; floor = se puede rodar por encima
  const cblock = (x, z, nx, nz, ny, floor = false, ribs = true) => {
    solid(nx * 6.1, ny * 2.6, nz * 2.5, 0x5a6a7a, x, z, 0, false, floor); boxes[boxes.length - 1].h = ny * 2.6;
    B.b.pop();   // el sólido solo aporta la colisión; se dibujan los contenedores
    for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) for (let y = 0; y < ny; y++) container(x + (a - (nx - 1) / 2) * 6.1, y * 2.6, z + (c - (nz - 1) / 2) * 2.5, 0, pick(CONT), ribs && y === ny - 1);
  };
  const CR = [0xc8402e, 0x2e6ac8, 0xe8902e, 0x2ea88a];
  const lot = (x, z, c) => B.box(56, .04, 56, c, x, 0, z, 0, false);
  for (let i = -3; i <= 3; i++) lot(i * LOT, -240, 0x8f9aa0);
  // muelle transitable (z -268…-298) y mar
  B.box(560, .05, 30, 0x9aa0a4, 0, .02, -283, 0, false);
  for (let k = -270; k < 270; k += 4) B.box(2, .4, .5, (k / 4) % 2 ? 0x1a1a24 : 0xe8c870, k, .2, -298.8, 0, false);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2240, 820), new THREE.MeshToonMaterial({ color: 0x2f78a8, gradientMap: grad }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, .05, -299 - 410); scene.add(water);
  const crane = (cx, top, boomZ) => {   // grúa pórtico: patas en el muelle y pluma sobre el agua
    const Y = 0xe8b02e, R = 0xc83a2e;
    for (const lx of [-10, 10]) for (const lz of [-274, -294]) solid(1.6, top, 1.6, Y, cx + lx, lz);
    for (const lx of [-10, 10]) B.box(1.4, 1.4, 20, R, cx + lx, top * .5, -284);
    B.box(21.6, 2.2, 2.2, Y, cx, top + 1, -274); B.box(21.6, 2.2, 2.2, Y, cx, top + 1, -294);
    B.box(3.4, 2.6, -boomZ - 262, Y, cx + 4, top + 3.2, (boomZ - 262) / 2); B.box(4.4, 3.4, 5, R, cx + 4, top + 1.2, -290); B.box(4, 3, 6, 0xf4f4e8, cx + 4, top + 6, -268);
  };
  const ship = (sx, sz, L) => {
    B.box(L, 10, 24, 0x1f2f4a, sx, 5, sz); B.box(L + .2, 3, 24.2, 0xb8342a, sx, .5, sz, 0, false); B.box(L * .98, .6, 23, 0xe8ecf0, sx, 10.2, sz, 0, false);
    B.box(12, 16, 20, 0xf0f0e8, sx + L / 2 - 12, 18, sz); B.box(12.2, 1.4, 20.2, 0x3a6a9a, sx + L / 2 - 12, 22, sz, 0, false);
    for (let a = -L / 2 + 8; a < L / 2 - 22; a += 6.4) for (let b = -1; b <= 1; b++) { const n = 1 + (Math.random() * 3 | 0); for (let y = 0; y < n; y++) container(a + sx, 10.3 + y * 2.6, sz + b * 7.5, Math.PI / 2, pick(CONT), false);
      boxes.push({ x: a + sx, z: sz + b * 7.5, hw: 1.3, hd: 3.1, h: 10.3 + n * 2.6, floor: true }); }
    // colisión: cubierta transitable (se aterriza desde la barra o el cable) y puente de mando para wallride
    boxes.push({ x: sx, z: sz, hw: L / 2, hd: 12, h: 10.5, floor: true }, { x: sx + L / 2 - 12, z: sz, hw: 6, hd: 10, h: 26, floor: false });
  };
  // (-240) funbox de contenedores: rampa, plataforma de 2 alturas y barra de bajada
  ramp(-266, -240, Math.PI / 2, 10, 13, 5.2, 0, CR, false);
  cblock(-243, -240, 3, 8, 2, true);
  ramp(-240, -232, Math.PI / 2, 6, 6, 1.6, 5.2, CR);   // labio al final: salto desde arriba
  railPath([[-243, -251.5, 6.2], [-226, -251.5, 6.2], [-216, -251.5, 1.4]]);
  cblock(-243, -262, 2, 1, 1, true); crates(-221, -262);
  // (-160) grúa con cable: rampa de contenedores hasta 10 m, cable hasta lo alto, pluma sobre el agua y bajada larga
  ramp(-160, -214, Math.PI, 10, 30, 10.4, 0, CR, false);
  cblock(-160, -249, 1, 4, 4, true); ramp(-160, -244.5, Math.PI, 6, 4, 1, 10.4, CR);   // labio: lanza al cable
  crane(-160, 24, -330);
  railPath([[-160, -254, 11.4], [-160, -266, 11.8], [-160, -282, 24.6], [-160, -320, 25], ...arcPts(-151, -320, 9, Math.PI, Math.PI * 2, 25, 23, 14).slice(1), [-142, -296, 12], [-142, -270, 3], [-142, -250, 1.3]], false, true);
  cblock(-180, -232, 2, 2, 1, true); cblock(-180, -258, 2, 2, 2); drums(-136, -226);
  // (-80) barco: barra que sube desde el muelle, pasa por encima de la carga y vuelve
  ship(-80, -336, 120);
  ramp(-88, -246, Math.PI, 6, 6, 1.2, 0, CR);
  railPath([[-88, -256, 1.4], [-88, -284, 6], [-88, -312, 21], [-88, -336, 21.5], ...arcPts(-80, -336, 8, Math.PI, Math.PI * 2, 21.5, 21.5, 14).slice(1), [-72, -312, 21], [-72, -284, 6], [-72, -256, 1.4]], false, true);
  cblock(-104, -226, 2, 1, 1, true); cblock(-56, -226, 2, 1, 1, true); crates(-80, -222);
  // (0) muro de contenedores: dos paredes de 21 m a 6 m de distancia; salta de una a otra (Espacio) y arriba hay una barra
  cblock(0, -234.5, 9, 2, 8, false, false); cblock(0, -245.5, 9, 2, 8, false, false);
  for (const zz of [-237.4, -242.6]) B.box(54.9, .2, .2, 0xf2c230, 0, 1.2, zz, 0, false);   // franjas guía en la entrada
  railPath([[-26, -236.6, 21.8], [27, -236.6, 21.8], [42, -236.6, 15], [58, -236.6, 9.6], [64, -236.6, 9.4]], false, true);
  // (80) nave con tejado transitable: la barra del muro te deja encima y el borde lanza hacia el (160)
  solid(44, 8, 24, 0x2f7a7a, 80, -238, 0, true, true); B.box(44.2, .3, 24.2, 0x4a5260, 80, 8.1, -238, 0, false);
  for (let k = -18; k <= 18; k += 6) B.box(2, .1, 20, 0x8ad8f0, 80 + k, 8.25, -238, 0, false);
  for (let k = -15; k < 18; k += 12) { B.box(6, 6, .2, 0x3a3a46, 80 + k, 3, -250.1, 0, false); B.box(6.4, .5, .3, 0xe8c870, 80 + k, 6.2, -250.1, 0, false); }
  ramp(66, -266, 0, 8, 16, 8, 0, CR, false);   // subida al tejado desde el muelle
  ramp(93, -238, Math.PI / 2, 8, 9, 1.8, 8, [0x4a5260, 0x5a6270]);
  railPath([[62, -228, 9.2], [98, -228, 9.2]]);
  // (160) aterrizaje del salto: campo de cajas rompibles y rampa de contenedores
  for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) crates(140 + a * 7, -248 + b * 8, 2 + (a + b) % 2);
  ramp(166, -262, Math.PI / 2, 8, 10, 3, 0, CR); cblock(186, -230, 1, 2, 2, true); cblock(186, -255, 1, 2, 1, true);
  // (240) patio de contenedores: pilas bajas en escalera con barra encima
  ramp(214, -226, Math.PI / 2, 6, 8, 2.6, 0, CR, false); cblock(229, -226, 3, 2, 1, true); cblock(250, -226, 2, 2, 2, true);
  ramp(214, -254, Math.PI / 2, 6, 10, 2.6, 0, CR, false); railPath([[226, -254, 3.6], [262, -254, 3.6]]); cblock(244, -258.5, 6, 1, 1, true);
  crane(240, 22, -322); ship(200, -380, 110);

  // ===== POLÍGONO (esquina noreste): tejados unidos por saltos y una torre con barra en espiral =====
  const roof = (x, z, w, d, h, c) => { solid(w, h, d, c, x, z, 0, true, true); B.box(w + .2, .4, d + .2, 0x4a5260, x, h + .1, z, 0, false); for (let k = -w / 2 + 3; k < w / 2 - 1; k += 6) B.box(1.6, .1, d - 3, 0x8ad8f0, x + k, h + .32, z, 0, false); for (let k = -w / 2 + 2; k < w / 2; k += 2) B.box(1, .12, .5, k % 4 ? 0x1a1a24 : 0xe8c870, x + k, h + .35, z - d / 2 + .4, 0, false); };
  const chimney = (x, z, H) => { solid(3, H, 3, 0xe8e4dc, x, z); for (let y = H - 2; y > H - 12; y -= 4) B.box(3.14, 2, 3.14, 0xc83a2e, x, y, z, 0, false); B.box(3.6, 1, 3.6, 0x3a3a46, x, H + .5, z); };
  for (const [x, z] of [[160, 240], [240, 240], [240, 160]]) lot(x, z, 0x8c8880);
  // (160,240) subida al tejado A
  ramp(134, 232, Math.PI / 2, 10, 16, 6, 0, [0x9a9a94, 0xe8c870], false);
  roof(168, 232, 36, 24, 6, 0xb8a070);
  ramp(178, 232, Math.PI / 2, 8, 8, 3.2, 6, [0x5a5e66, 0x6a6e76]);   // salto sobre la calle (y el tráfico) al tejado B
  // (240,240) tejado B y torre con espiral
  roof(238, 232, 48, 24, 6, 0xa86a4a);
  ramp(232, 230, Math.PI, 8, 8, 3.2, 6, [0x5a5e66, 0x6a6e76]);   // salto hacia el sur, al tejado C
  solid(8, 22, 8, 0xd8d8d0, 240, 256); B.box(8.2, 1.2, 8.2, 0xc83a2e, 240, 18, 256, 0, false); B.box(8.6, .6, 8.6, 0x3a3a46, 240, 22.2, 256, 0, false);
  railPath([...arcPts(240, 256, 7, -Math.PI / 2, -Math.PI / 2 + TAU * 2.75, 1.3, 20, 90), [214, 256, 14], [190, 256, 8], [160, 256, 3], [140, 256, 1.3]]);
  chimney(262, 262, 34);
  // (240,160) tejado C con barras y bajada
  roof(238, 163, 48, 50, 6, 0x7a8a6a);
  railPath([[220, 176, 7.2], [256, 176, 7.2]]); railPath([[256, 146, 7.2], [218, 146, 7.2]]);
  chimney(222, 142, 28); drums(250, 168); drums(226, 166); crates(240, 152, 2);
  crates(200, 262); drums(150, 216); crates(186, 216, 2);

  // reparto: el resto de manzanas son ciudad (el centro de 3×3 y los parques se respetan)
  for (let i = -3; i <= 3; i++) for (let j = -2; j <= 3; j++) {
    if ((Math.abs(i) < 2 && Math.abs(j) < 2) || PARK.has(i + ',' + j)) continue;
    const x = i * LOT, z = j * LOT; if (districtOf(x, z) === 'poligono') continue;
    ciudad(x, z, i, j);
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
