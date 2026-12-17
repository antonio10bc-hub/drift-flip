// Drift Flip: el mapa en cuadrícula (piezas por celda, circuitos por zona) y tráfico ligero de coches.
// Todo el decorado estático se fusiona en pocas mallas (color por vértice) para no disparar las llamadas de dibujo.
import * as THREE from 'three';
import { Batch, makeBrkApi, createRng } from './map-kit.js';
export { Batch };

const TAU = Math.PI * 2, rnd = (a = 0, b = 1) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const INK = 0x0f0f1b;
const rngOf = (a, b, c = 0) => createRng(((Math.round(a * 10) * 73856093) ^ (Math.round(b * 10) * 19349663) ^ (Math.round(c * 10) * 83492791)) | 0);
const shade = (hex, k) => {
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 255) * k)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 255) * k)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 255) * k)));
  return (r << 16) | (g << 8) | b;
};

// ---------- cuadrícula: celdas de 80 m; cada celda tiene UNA pieza dentro de un interior de ±26 m ----------
// El margen de 14 m junto al borde de cada celda está SIEMPRE vacío (solo suelo): entre dos piezas hay 28 m de calle.
// Cada pieza se completa sola, pero está orientada (entrada → salida) para que encadenadas formen el circuito de su zona.
// Marco local de una pieza: se entra por z = -32 avanzando hacia +z; las rectas salen por z = +32 y los giros por x = +32
// (las piezas se dibujan a escala K para caber en el interior, con un pequeño desplazamiento al azar para que no sean calcadas).
export const CELL = 80, IN = 26;
const K0 = .75, JIT = 2;
const ci = (v, lo = -3) => Math.max(lo, Math.min(3, v));
export const zoneOf = (i, j) => j <= -3 ? (Math.abs(i) <= 2 ? 'puerto' : 'centro') : i >= 2 && j >= 2 ? 'poligono' : Math.abs(i) <= 1 && Math.abs(j) <= 1 ? 'parque' : 'centro';
export const districtOf = (x, z) => zoneOf(ci(Math.round(x / CELL)), ci(Math.round(z / CELL), -4));
export const DISTRICT_NAME = { puerto: 'PUERTO', centro: 'CIUDAD', poligono: 'POLÍGONO', parque: 'PARQUE' };
export const SOUTH_LIMIT = 282;   // borde del muelle: más al sur es mar (los barcos están en la fila de celdas del mar)
// circuitos: orden de las celdas de cada zona (la salida de cada pieza apunta a la siguiente)
export const CIRCUITS = {
  parque: { cells: [[-1, -1], [0, -1], [1, -1], [1, 0], [0, 0], [-1, 0], [-1, 1], [0, 1], [1, 1]], next: [1, 2] },
  centro: { cells: [[1, 2], [1, 3], [0, 3], [0, 2], [-1, 2], [-1, 3], [-2, 3], [-3, 3], [-3, 2], [-2, 2], [-2, 1], [-3, 1], [-3, 0], [-2, 0], [-2, -1], [-3, -1], [-3, -2], [-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [3, -2], [3, -1], [2, -1], [2, 0], [3, 0], [3, 1], [2, 1]], prev: [1, 1] },
  poligono: { cells: [[2, 3], [2, 2], [3, 2], [3, 3]], closed: true },   // empieza en la fábrica de jarrones y acaba en la grúa imán
  // puerto: 5 celdas en tierra (oeste → este) y 5 barcos en el mar (este → oeste). Los barcos del medio solo se alcanzan desde el primero o el último.
  puerto: { cells: [[-2, -3], [-1, -3], [0, -3], [1, -3], [2, -3], [2, -4], [1, -4], [0, -4], [-1, -4], [-2, -4]], closed: true },
  // celdas sueltas (fuera de un circuito): su pieza apunta hacia la celda vecina del circuito
  spurs: { cells: [[-3, -3], [3, -3]], to: [[-3, -2], [3, -2]] },
};

// carriles del tráfico: anillo exterior (2 sentidos) e interior (1 sentido); van por las calles (margen entre celdas)
const LANES = [{ h: 199, dir: 1, n: 8 }, { h: 207, dir: -1, n: 8 }, { h: 113, dir: 1, n: 5 }];
export const onRoad = (x, z) => LANES.some(({ h }) => (Math.abs(Math.abs(x) - h) < 2 && Math.abs(z) <= h + 2) || (Math.abs(Math.abs(z) - h) < 2 && Math.abs(x) <= h + 2));

// seedAt(clave): cada pieza, enlace y tramo de calle arranca su propio azar fijo, así tocar una zona no mueve nada de las demás
export function buildCity({ world, scene, boxes, surfs, rails, grad, railPath, arcPts, ring, railNear, seedAt = () => {} }) {
  const M = {
    toon: new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: grad }),
    hull: new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }),
    glow: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, fog: false }),   // sin niebla: labios de rampa y bordes usables se ven de lejos
    win: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }),   // ventanas encendidas: solo se ven en los estilos nocturnos
    lamp: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, fog: false }),   // bombillas de farola: el estilo las apaga (de día) o las enciende
  };
  const B = new Batch(), BR = new Batch(), WB = new Batch(), list = [], anchors = [], cones = [];
  // ---- transformación local → mundo de la celda actual (escala K, desplazamiento j, giro en múltiplos de 90° y espejo en x) ----
  let T, K = K0;
  const setT = (cx, cz, rho, m, k = K0, j = JIT) => { K = k; T = { cx, cz, rho, m, c: Math.cos(rho), s: Math.sin(rho), odd: Math.round(rho / (Math.PI / 2)) & 1, jx: rnd(-j, j), jz: rnd(-j, j) }; };
  const Wr = (x, z) => { x *= T.m; return [T.cx + x * T.c + z * T.s, T.cz - x * T.s + z * T.c]; };   // sin escala ni desplazamiento
  const W = (x, z) => Wr(x * K + T.jx, z * K + T.jz);
  const WY = y => T.rho + T.m * y;
  // ---- kit de construcción (coordenadas locales; las medidas horizontales se escalan con K, las alturas no) ----
  const solid = (w, h, d, c, x, z, y0 = 0, hull = true, floor = false) => { const [X, Z] = W(x, z); w *= K; d *= K; boxes.push({ x: X, z: Z, hw: (T.odd ? d : w) / 2, hd: (T.odd ? w : d) / 2, h: y0 + h, floor }); B.box(w, h, d, c, X, y0 + h / 2, Z, T.rho, hull); };
  const decoR = (w, h, d, c, x, y, z, ry = 0, hull = true, glow = false) => { const [X, Z] = W(x, z); B.box(w, h, d, c, X, y, Z, WY(ry), hull, glow); };   // medidas sin escalar
  const deco = (w, h, d, c, x, y, z, ry = 0, hull = true, glow = false) => decoR(w * K, h, d * K, c, x, y, z, ry, hull, glow);
  function ramp(x, z, yaw, w, L, H, b = 0, cols = [0xa8a8b2, 0xb4b4be], lip = true) {
    const [X, Z] = W(x, z), Y = WY(yaw); w *= K; L *= K; const s = { k: 'k', x: X, z: Z, yaw: Y, w, L, H, b, end: L, s: Math.sin(Y), c: Math.cos(Y) }; surfs.push(s);
    const n = Math.max(8, Math.round(L / 1.3));
    for (let i = 0; i < n; i++) { const h = b + (i + .6) / n * H, u = (i + .5) * L / n; B.box(w, h, L / n, cols[i % cols.length], X + s.s * u, h / 2, Z + s.c * u, Y); }
    if (lip) B.box(w + .2, .22, .3, 0xf2c230, X + s.s * (L - .15), b + H, Z + s.c * (L - .15), Y, false, true);
    return s;
  }
  const qpH = (R, u) => R - Math.sqrt(R * R - u * u);
  function qp(x, z, yaw, w, R, cols = [0xa4a4b0, 0xb0b0bc], back = 0x8e8e9a) {   // cuarto de tubo (misma física que los del parque)
    const [X, Z] = W(x, z), Y = WY(yaw); w *= K; R *= K; const dm = R * .96, Hc = qpH(R, dm), s = { k: 'q', x: X, z: Z, yaw: Y, w, R, dm, Hc, end: dm + 3, s: Math.sin(Y), c: Math.cos(Y) }; surfs.push(s);
    for (let i = 0; i < 16; i++) { const u0 = i * dm / 16, u1 = (i + 1) * dm / 16, um = (u0 + u1) / 2, h = qpH(R, um) + .05; B.box(w, h, u1 - u0, cols[i % 2], X + s.s * um, h / 2, Z + s.c * um, Y); }
    B.box(w, Hc, 3, back, X + s.s * (dm + 1.5), Hc / 2, Z + s.c * (dm + 1.5), Y);
    B.box(w + .1, .32, .32, 0xd8dce6, X + s.s * (dm + .1), Hc + .1, Z + s.c * (dm + .1), Y, false, true);
    return s;
  }
  const rail = (pts, np = false, raw = false) => { railPath(pts.map(([x, z, h]) => [...(raw ? Wr : W)(x, z), h]), false, np); return rails[rails.length - 1]; };
  const arc = (cx, cz, r, a0, a1, h0, h1 = h0, n = 24) => arcPts(cx, cz, r, a0, a1, h0, h1, n);
  const platform = (x, z, w, d, h) => {
    solid(w, h, d, 0x9c9ca8, x, z, 0, true, true);
    const W0 = w * K, D0 = d * K;
    decoR(W0 + .16, .28, D0 + .16, 0x767884, x, .14, z, 0, false);   // zócalo de hormigón
    decoR(W0 - .4, .06, D0 - .4, 0xc2c4ce, x, h + .03, z, 0, false);
    decoR(W0 + .1, .3, D0 + .1, 0xf2c230, x, h - .15, z, 0, false, true);
  };
  // rompibles: van en su propio lote; romper uno = colapsar sus vértices (sin colisión dura)
  const brk = (x, z, r, h, cols, fn) => { const [X, Z] = W(x, z), st = [BR.b.length, BR.h.length, BR.g.length]; fn(BR, X, Z); list.push({ x: X, z: Z, r, h, cols, st, en: [BR.b.length, BR.h.length, BR.g.length], broken: false }); };
  const tree = (x, z, s = rnd(.85, 1.25)) => {
    const [X0, Z0] = W(x, z), R = rngOf(X0, Z0, s);
    const mood = R.next();
    // ~14% cerezo en flor (sakura), ~10% dorado otoñal, resto verde frondoso variado
    const pal = mood < .14 ? [0xea90b4, 0xf8b8d0, 0xd8769c] : mood < .24 ? [0xe08e36, 0xf0b450, 0xc47228] : [0x3d8a42, 0x56ad4c, 0x72c85e];
    brk(x, z, 1.2, 7 * s, [pal[0], pal[1], 0x6a4a32, 0x9a8a78], (B, x, z) => {
      const c0 = pick([0x4f9a4a, 0x5a9a3a, 0x3f8a4a]), ox = rnd(-.3, .3), oz = rnd(-.3, .3), r1 = rnd(0, 1), r2 = rnd(0, 1);   // mantiene idéntico consumo de Math.random
      const cBase = mood < .24 ? pal[0] : c0, cMid = pal[1], cTop = pal[2];
      // alcorque de piedra con borde y tierra
      B.box(1.9, .62, 1.9, 0x9e9486, x, .31, z);
      B.box(2.06, .16, 2.06, 0xb8aea0, x, .66, z, 0, false);
      B.box(1.5, .14, 1.5, 0x5a4230, x, .68, z, 0, false);
      // tronco ligeramente escalonado + pequeña horquilla
      B.box(.62, 1.3 * s, .62, 0x5a3e28, x, .65 * s + .7, z);
      B.box(.46, 2.1 * s, .46, 0x6e4e34, x, 2.1 * s + .7, z);
      B.box(.26, 1.1 * s, .26, 0x6e4e34, x + .42 * s, 2.6 * s + .8, z - .2 * s, .3, false);
      // copa frondosa en 3-4 masas escalonadas de distintos tonos
      B.box(3.4 * s, 2.0 * s, 3.4 * s, shade(cBase, .86), x + ox, 3.3 * s + 1, z + oz, r1);
      B.box(2.8 * s, 1.7 * s, 2.8 * s, cMid, x - ox * .7, 4.4 * s + 1.1, z - oz * .7, r2);
      B.box(1.9 * s, 1.2 * s, 1.9 * s, cTop, x + ox * .4, 5.4 * s + 1.2, z + oz * .3, r1 + .6);
      B.box(1.4 * s, 1.1 * s, 1.4 * s, cBase, x + 1.1 * s, 3.6 * s + 1, z - .6 * s, r2 + .4, false);
    });
  };
  const bush = (x, z) => brk(x, z, 1, 1.4, [0x4f9a4a, 0x67b85a], (B, x, z) => {
    const w = rnd(1.6, 2.6), h = rnd(.9, 1.4), d = rnd(1.6, 2.6), c = pick([0x4f9a4a, 0x67b85a, 0x5a9a3a]), r = rnd(0, 1);
    const R = rngOf(x, z, w);
    B.box(w, h, d, shade(c, .88), x, h * .5, z, r);
    B.box(w * .72, h * .78, d * .72, shade(c, 1.12), x + R.rnd(-.25, .25), h * .82, z + R.rnd(-.25, .25), r + .5);
    if (R.next() < .65) {   // florecillas de color
      const fc = R.pick([0xff7898, 0xfff088, 0xf8f8f4, 0x80d8ff]);
      for (let i = 0; i < 3; i++) B.box(.24, .22, .24, fc, x + R.rnd(-w * .32, w * .32), h * .95 + R.rnd(0, .25), z + R.rnd(-d * .32, d * .32), 0, false);
    }
  });
  const lamp = (x, z) => {
    brk(x, z, .5, 7.2, [0x2a2a36, 0xffe8a0, 0x2a2a36], (B, x, z) => {
      // base moldeada + poste esbelto + brazo curvo en ménsula + luminaria con capuchón
      B.box(.72, .9, .72, 0x383a48, x, .45, z);
      B.box(.54, .4, .54, 0x4a4e5e, x, 1.05, z, 0, false);
      B.box(.3, 6.2, .3, 0x2a2c38, x, 4.1, z);
      B.box(.36, .36, .36, 0x4a4e5e, x, 7.1, z, 0, false);
      B.box(1.9, .24, .34, 0x2a2c38, x + .75, 7.18, z);
      B.box(1.3, .26, .68, 0x383a48, x + 1.25, 7.05, z);
      B.box(1.05, .24, .52, 0xffe8a0, x + 1.25, 6.82, z, 0, false, true);
    });
    list[list.length - 1].lamp = true;   // lamp: lleva charco de luz de noche
  };
  const crate = (x, y, z, c = pick([0xb08a5a, 0xc49a62, 0xa07a4a])) => brk(x, z, .9, y + 1.6, [c, 0x6a4a2a, 0xe8c870], (B, x, z) => {
    B.box(1.6, 1.6, 1.6, c, x, y + .8, z);
    const dk = shade(c, .62);
    B.box(1.66, .2, 1.66, dk, x, y + 1.42, z, 0, false);
    B.box(1.66, .2, 1.66, dk, x, y + .18, z, 0, false);
    for (const sx of [-.72, .72]) for (const sz of [-.72, .72]) B.box(.22, 1.64, .22, dk, x + sx, y + .8, z + sz, 0, false);
    B.box(1.64, .18, .9, shade(c, 1.12), x, y + .8, z, 0, false);   // etiqueta/listón central
  });
  const crates = (x, z, n = 3) => { for (let r = 0; r < n; r++) for (let k = 0; k < n - r; k++) crate(x + (k - (n - r - 1) / 2) * 1.75 / K, r * 1.6, z); };
  const drums = (x, z) => {
    for (let k = 0; k < 4; k++) {
      const c = pick([0x2e6ac8, 0xc83a2e, 0x3a8a4a, 0xe8c870]);
      brk(x + (k % 2) * 1.2 / K, z + (k >> 1) * 1.2 / K, .55, 1.2, [c, 0x2a2a36], (B, x, z) => {
        B.box(1, 1.2, 1, c, x, .6, z);
        B.box(1.06, .1, 1.06, 0x2a2a36, x, 1.15, z, 0, false);
        B.box(1.05, .09, 1.05, shade(c, .72), x, .82, z, 0, false);
        B.box(1.05, .09, 1.05, shade(c, .72), x, .38, z, 0, false);
        B.box(1.03, .22, 1.03, 0xf2f0e8, x, .6, z, 0, false);   // banda central
      });
    }
  };
  // jarrones de cristal sobre una mesa: un rompible por mesa (glass: casi no frena, suena a cristal y se repone)
  const GLASS = [0x8ad8f0, 0x9ae8d8, 0xb8d0ff, 0xf0a8d8, 0xa8f0b8, 0xf2c27a, 0xe0f0ff, 0x6ac8e8, 0xc8a8f0];
  const vaseTable = (x, z) => { const cs = [pick(GLASS), pick(GLASS), pick(GLASS)]; brk(x, z, 1.9, 2.6, [...cs, 0xffffff], (B, X, Z) => {
    B.box(3.4, .12, 2.4, 0x8a6a4a, X, .74, Z); for (const a of [-1.5, 1.5]) for (const b of [-1, 1]) B.box(.16, .7, .16, 0x5a4a3a, X + a, .35, Z + b, 0, false);
    for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) {
      const vx = X + (a - 1) * 1.05 + rnd(-.1, .1), vz = Z + (b - .5) * 1.1 + rnd(-.1, .1), c = cs[(a + b) % 3], y0 = .8, tall = Math.random() < .5, bh = tall ? 1.1 : .7, bw = tall ? .62 : .82;
      B.box(.42, .1, .42, c, vx, y0 + .05, vz, 0, false); B.box(bw, bh, bw, c, vx, y0 + .1 + bh / 2, vz, 0);
      B.box(.34, .4, .34, c, vx, y0 + .3 + bh, vz, 0, false); B.box(.5, .1, .5, c, vx, y0 + .5 + bh, vz, 0, false);
      B.box(.08, bh * .6, .08, 0xffffff, vx - bw / 2 + .12, y0 + .1 + bh * .55, vz - bw / 2 - .01, 0, false, true);   // brillo
    }
  }); list[list.length - 1].glass = true; };
  const cone = (x, z) => cones.push(W(x, z));
  // ciudad: edificios escalonados con variedad arquitectónica (la base sigue siendo la pared de wallride)
  const BCOL = [0x9aa0ac, 0xa8a49c, 0x8e96a4, 0xb0aca6, 0x98a4a8, 0xa0a0a8];
  const BTHEME = [
    { style: 'tokyo',  body: 0xc4c6ce, top: 0xd2d4dc, trim: 0x828694, glass: 0x2c4866, glint: 0x84c4e4, accent: 0xd84654 },
    { style: 'tokyo',  body: 0xd2c9ba, top: 0xdfd7c8, trim: 0x948b7c, glass: 0x304a66, glint: 0x8ec8e4, accent: 0x2e86c8 },
    { style: 'glass',  body: 0x8c9aae, top: 0x9caabe, trim: 0x525e6e, glass: 0x28547a, glint: 0x92d8f4, accent: 0x34c6b0 },
    { style: 'brick',  body: 0xb87e68, top: 0xc6907a, trim: 0xd6cec2, glass: 0x2a3c52, glint: 0x7eaac8, accent: 0x3a6e7c },
    { style: 'brutal', body: 0x9ea2aa, top: 0xb0b4bc, trim: 0x5c626e, glass: 0x26384e, glint: 0x7ab0d0, accent: 0xe26a48 },
    { style: 'modern', body: 0xa6b6b2, top: 0xb6c4c0, trim: 0x627270, glass: 0x28485c, glint: 0x86d0e4, accent: 0xe05898 },
  ];
  const SIGN_COLS = [0xd83a4a, 0x2e8ae8, 0x2ec4a6, 0xe85a9a, 0xe87a30, 0x40c8f0];
  // ventanas encendidas sobre una banda (coordenadas locales sin escalar): sueltas al azar en las cuatro caras
  const WINC = [0xffd890, 0xffe6a8, 0xfff2d0, 0xffb874, 0x9ad8ff];
  const litBand = (x, z, w, d, y) => {
    if (Math.random() < .3) return;
    for (const [fx, fz, len, ax] of [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, d, 0], [-w / 2, 0, d, 0]]) {
      const n = Math.max(1, Math.floor(len * K / 3.2));
      for (let i = 0; i < n; i++) if (Math.random() < .42) {
        const a = (i + .5) / n * len - len / 2;
        const off = .085 / K;
        const [X, Z] = W(ax ? x + a : x + fx + Math.sign(fx) * off, ax ? z + fz + Math.sign(fz) * off : z + a);
        WB.box(ax ? Math.min(1.9, len * K / n * .68) : .06, 1.05, ax ? .06 : Math.min(1.9, len * K / n * .68), pick(WINC), X, y, Z, T.rho, false, true);
      }
    }
  };
  const building = (x, z, w, d, h) => {
    pick(BCOL); const h1 = h * rnd(.45, .75);
    const [BX, BZ] = W(x, z);
    const R = rngOf(BX, BZ, h);
    const th = R.pick(BTHEME);
    const W1 = w * K, D1 = d * K;
    const plinthC = shade(th.trim, .76), roofDeckC = shade(th.trim, .62), mullionsC = th.style === 'glass' ? th.trim : shade(th.body, .88);

    // ---- cuerpo base ----
    solid(w, h1, d, th.body, x, z);
    // sombra de contacto y zócalo para asentar el edificio en la acera
    decoR(W1 + .9, .03, D1 + .9, 0x4e5260, x, .025, z, 0, false);
    decoR(W1 + .26, .62, D1 + .26, plinthC, x, .31, z, 0, false);
    decoR(W1 + .42, .38, D1 + .42, th.trim, x, 4.25, z, 0, false);   // imposta de planta baja

    // escaparates y portales en planta baja (rasantes ≤0,24 m para no estorbar el wallride)
    const shopC = R.pick(SIGN_COLS);
    for (const [fx, fz, len, ax] of [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, d, 0], [-w / 2, 0, d, 0]]) {
      const L = len * K; if (L < 5.5) continue;
      const bays = Math.max(1, Math.min(4, Math.floor((L - 1.6) / 5.2)));
      const bayW = (L - 1.8) / bays;
      for (let i = 0; i < bays; i++) {
        const u = ((i + .5) / bays - .5) * (L - 1.8) / K;
        const pW = bayW - .95; if (pW < 1.6) continue;
        const ox1 = ax ? x + u : x + fx + Math.sign(fx) * (.07 / K), oz1 = ax ? z + fz + Math.sign(fz) * (.07 / K) : z + u;
        decoR(ax ? pW : .08, 2.5, ax ? .08 : pW, shade(th.glass, .78), ox1, 1.9, oz1, 0, false);   // cristal escaparate
        // reflejo diagonal en el escaparate
        const gx1 = ax ? x + u - pW * .22 / K : x + fx + Math.sign(fx) * (.11 / K), gz1 = ax ? z + fz + Math.sign(fz) * (.11 / K) : z + u - pW * .22 / K;
        decoR(ax ? pW * .22 : .04, 1.8, ax ? .04 : pW * .22, th.glint, gx1, 2.05, gz1, 0, false);
        // luz cálida interior de tienda por la noche
        const [LX, LZ] = W(ax ? x + u : x + fx + Math.sign(fx) * (.105 / K), ax ? z + fz + Math.sign(fz) * (.105 / K) : z + u);
        WB.box(ax ? pW * .82 : .05, 1.9, ax ? .05 : pW * .82, i % 2 ? 0xffe4a0 : 0xffd288, LX, 1.85, LZ, T.rho, false, true);
        // rótulo comercial y marquesina plana encima del escaparate
        const sx1 = ax ? x + u : x + fx + Math.sign(fx) * (.13 / K), sz1 = ax ? z + fz + Math.sign(fz) * (.13 / K) : z + u;
        decoR(ax ? pW + .3 : .14, .52, ax ? .14 : pW + .3, i === 0 ? shopC : th.accent, sx1, 3.55, sz1, 0, false);
        const cx1 = ax ? x + u : x + fx + Math.sign(fx) * (.17 / K), cz1 = ax ? z + fz + Math.sign(fz) * (.17 / K) : z + u;
        decoR(ax ? pW + .5 : .24, .16, ax ? .24 : pW + .5, 0xf2f0ea, cx1, 3.22, cz1, 0, false);
      }
    }

    // función auxiliar: viste fachadas de un cuerpo (pilastras de esquina, parteluces, cornisas, reflejos y ventanas)
    const dressTier = (tx, tz, tw, td, yStart, yTop, yBase, tierCol) => {
      const TW = tw * K, TD = td * K, H = yTop - yBase;
      const winH = th.style === 'glass' ? 1.7 : th.style === 'brick' ? 1.35 : 1.5;
      let floorIdx = 0;
      for (let y = yStart; y < yTop - (yBase === 0 ? 2 : 3); y += 4.5) {
        decoR(TW + .1, winH, TD + .1, th.glass, tx, y, tz, 0, false);
        if (th.style === 'brick' || th.style === 'tokyo') decoR(TW + .24, .2, TD + .24, th.trim, tx, y - winH / 2 - .1, tz, 0, false);   // alféizar
        // destellos de reflejo de cielo en los cristales (como las lunas del coche)
        if ((floorIdx + (yBase > 0 ? 1 : 0)) % 2 === 0) {
          for (const [fx, fz, len, ax] of [[0, td / 2, tw, 1], [0, -td / 2, tw, 1], [tw / 2, 0, td, 0], [-tw / 2, 0, td, 0]]) {
            const L = len * K; if (L < 5) continue;
            const u = (R.rnd(-.32, .32) * (L - 2.4)) / K, gw = Math.min(2.2, L * .18);
            const rx = ax ? tx + u : tx + fx + Math.sign(fx) * (.07 / K), rz = ax ? tz + fz + Math.sign(fz) * (.07 / K) : tz + u;
            decoR(ax ? gw : .05, winH * .72, ax ? .05 : gw, th.glint, rx, y + .08, rz, 0, false);
          }
        }
        litBand(tx, tz, tw, td, y);
        floorIdx++;
      }
      // pilastras verticales en las 4 esquinas: dan profundidad real a las ventanas (ya no parecen cinta adhesiva)
      const colY0 = yBase === 0 ? 4.4 : yBase, colH = yTop - colY0;
      if (colH > 3) {
        const cw = .65, cOffX = tw / 2 - (cw * .32) / K, cOffZ = td / 2 - (cw * .32) / K;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) decoR(cw, colH, cw, th.style === 'brick' ? th.trim : tierCol, tx + sx * cOffX, colY0 + colH / 2, tz + sz * cOffZ, 0, false);
        // parteluces verticales intermedios dividiendo las bandas en ventanales
        const step = th.style === 'brutal' ? 3.8 : 5.2;
        for (const [fx, fz, len, ax] of [[0, td / 2, tw, 1], [0, -td / 2, tw, 1], [tw / 2, 0, td, 0], [-tw / 2, 0, td, 0]]) {
          const L = len * K, n = Math.floor((L - 2.4) / step);
          for (let i = 1; i <= n; i++) {
            const u = (i / (n + 1) - .5) * (L - 1.6) / K;
            const mx = ax ? tx + u : tx + fx + Math.sign(fx) * (.06 / K), mz = ax ? tz + fz + Math.sign(fz) * (.06 / K) : tz + u;
            decoR(ax ? .34 : .26, colH, ax ? .26 : .34, mullionsC, mx, colY0 + colH / 2, mz, 0, false);
          }
        }
      }
      // cornisa de coronación y peto de azotea
      decoR(TW + .42, .44, TD + .42, th.trim, tx, yTop - .22, tz, 0, false);
      if (th.style === 'modern' && H > 14) decoR(TW + .34, .45, TD + .34, th.accent, tx, yTop - .75, tz, 0, false);
      // pretil perimetral + losa oscura de azotea (se ve genial desde arriba y en modo foto)
      if (TW > 3 && TD > 3) {
        const pw = .48, ph = .68;
        decoR(TW - .6, .08, TD - .6, roofDeckC, tx, yTop + .04, tz, 0, false);
        for (const s of [-1, 1]) {
          decoR(TW, ph, pw, th.trim, tx, yTop + ph / 2, tz + s * (td / 2 - pw / 2 / K), 0, false);
          decoR(pw, ph, TD - pw * 2, th.trim, tx + s * (tw / 2 - pw / 2 / K), yTop + ph / 2, tz, 0, false);
        }
      }
    };

    dressTier(x, z, w, d, 5, h1, 0, th.body);

    // rótulos verticales luminosos estilo Tokio en altura (y > 8 m: nunca estorban al wallride)
    if (h1 > 16 && (th.style === 'tokyo' || th.style === 'modern' || R.next() < .45)) {
      const sh = Math.min(11, h1 - 9.5), sy = 8.2 + sh / 2;
      const side = R.next() < .5 ? 1 : -1, alongX = W1 >= D1;
      const sx = alongX ? x + side * (w / 2 + .65 / K) : x + (R.next() < .5 ? 1 : -1) * (w * .25);
      const sz = alongX ? z + (R.next() < .5 ? 1 : -1) * (d * .25) : z + side * (d / 2 + .65 / K);
      const bx = alongX ? x + side * (w / 2 + .3 / K) : sx, bz = alongX ? sz : z + side * (d / 2 + .3 / K);
      const sc = R.pick(SIGN_COLS);
      for (const dy of [-sh * .32, sh * .32]) decoR(alongX ? .65 : .18, .18, alongX ? .18 : .65, 0x2a2a36, bx, sy + dy, bz, 0, false);   // soportes
      decoR(alongX ? .85 : .28, sh, alongX ? .28 : .85, INK, sx, sy, sz, 0, true);
      decoR(alongX ? .72 : .32, sh - .4, alongX ? .32 : .72, sc, sx, sy, sz, 0, false);
      // barras gráficas tipo caracteres verticales
      const nGlyph = Math.max(3, Math.floor(sh / 1.9));
      for (let g = 0; g < nGlyph; g++) {
        const gy = sy - sh * .36 + (g / Math.max(1, nGlyph - 1)) * sh * .72;
        decoR(alongX ? .46 : .36, .65, alongX ? .36 : .46, 0xf4f4ec, sx, gy, sz, 0, false);
      }
      const [SX, SZ] = W(sx, sz);
      WB.box(alongX ? .76 : .38, sh - .3, alongX ? .38 : .76, sc, SX, sy, SZ, T.rho, false, true);   // brilla de noche
    }

    // ---- cuerpo alto retranqueado ----
    const w2 = w * rnd(.55, .85), d2 = d * rnd(.55, .85), ox = (w - w2) / 2 * rnd(-1, 1), oz = (d - d2) / 2 * rnd(-1, 1);
    pick(BCOL);
    solid(w2, h - h1, d2, th.top, x + ox, z + oz, h1);
    dressTier(x + ox, z + oz, w2, d2, h1 + 3, h, h1, th.top);

    // ---- azotea rica: caseta, depósito de agua, antenas con baliza roja, climatizadores o helipuerto ----
    const W2 = w2 * K, D2 = d2 * K, rx = x + ox, rz = z + oz;
    const roofType = R.next();
    if (roofType < .3 && W2 >= 8.5 && D2 >= 8.5) {
      // helipuerto con H blanca y luces de esquina
      decoR(6.2, .14, 6.2, 0x3c404c, rx, h + .1, rz, 0, false);
      decoR(5.4, .16, 5.4, 0x4e5462, rx, h + .12, rz, 0, false);
      for (const s of [-1, 1]) decoR(.55, .18, 3.2, 0xf4f4ec, rx + s * (1.1 / K), h + .15, rz, 0, false);
      decoR(2.2, .18, .55, 0xf4f4ec, rx, h + .15, rz, 0, false);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) decoR(.32, .24, .32, 0xff5a3a, rx + sx * (2.6 / K), h + .2, rz + sz * (2.6 / K), 0, false, true);
    } else {
      // caseta técnica con rejillas de ventilación
      const pw = Math.min(W2 * .48, 6.2), pd = Math.min(D2 * .42, 5.4), ph = R.rnd(2.2, 3.6);
      const px = rx + w2 * .14, pz = rz - d2 * .1;
      decoR(pw, ph, pd, shade(th.trim, .92), px, h + ph / 2, pz, 0, true);
      decoR(pw + .24, .25, pd + .24, shade(th.trim, .72), px, h + ph + .1, pz, 0, false);
      decoR(pw + .08, ph * .42, pd * .5, 0x2e323c, px, h + ph * .55, pz, 0, false);
      // depósito de agua clásico sobre patas o pareja de unidades de aire acondicionado
      const ax2 = rx - w2 * .2, az2 = rz + d2 * .18;
      if (W2 > 5.5 && D2 > 5.5 && roofType < .66) {
        const wtC = R.next() < .55 ? 0x9a6c48 : 0x7a8490;
        for (const sx of [-.65, .65]) for (const sz of [-.65, .65]) decoR(.2, 2.2, .2, 0x3a3a46, ax2 + sx / K, h + 1.1, az2 + sz / K, 0, false);
        decoR(2.1, 2.4, 2.1, wtC, ax2, h + 3.4, az2, 0, true);
        for (const dy of [2.7, 3.4, 4.1]) decoR(2.18, .12, 2.18, 0x2a2a36, ax2, h + dy, az2, 0, false);
        decoR(2.4, .45, 2.4, 0x4a4e5a, ax2, h + 4.8, az2, 0, false);
        decoR(1.3, .55, 1.3, 0x4a4e5a, ax2, h + 5.25, az2, 0, false);
      } else if (W2 > 4.5 && D2 > 4.5) {
        for (const k of [-.9, .9]) {
          decoR(1.35, 1.05, 1.6, 0xc4c8d0, ax2 + k / K, h + .55, az2, 0, true);
          decoR(.9, .14, .9, 0x2a2e38, ax2 + k / K, h + 1.12, az2, 0, false);
        }
      }
      // antena / mástil de comunicaciones con baliza roja en edificios altos
      if (h > 38) {
        const ah = R.rnd(5.5, 11);
        decoR(.34, ah * .55, .34, 0x6a7080, px, h + ph + ah * .275, pz, 0, false);
        decoR(.16, ah * .55, .16, 0x8a90a0, px, h + ph + ah * .75, pz, 0, false);
        decoR(2.2, .14, .14, 0x6a7080, px, h + ph + ah * .55, pz, 0, false);
        decoR(.42, .42, .42, 0xff3040, px, h + ph + ah + .2, pz, 0, false, true);   // luz roja de aviación
      }
    }
  };
  // puerto: contenedores (ax: a lo largo de x local)
  const CONT = [0xc8402e, 0x2e6ac8, 0x2ea88a, 0xe8902e, 0x8a3ab0, 0xd8c43a, 0x5a6a7a], CR = [0xc8402e, 0x2e6ac8, 0xe8902e, 0x2ea88a];
  const container = (x, y, z, c = pick(CONT), ribs = true, ax = false) => {
    const r = ax ? Math.PI / 2 : 0, dk = shade(c, .76), lt = shade(c, 1.14);
    decoR(2.5, 2.6, 6.1, c, x, y + 1.3, z, r);
    // marcos de esquina y listón superior/inferior metálico
    decoR(2.58, .18, 6.16, dk, x, y + 2.52, z, r, false);
    decoR(2.58, .18, 6.16, dk, x, y + .09, z, r, false);
    if (ribs) {
      // chapa ondulada en tono sombreado del propio color (mucho más limpio que rayas negras)
      for (const k of [-2.2, -1.3, -.4, .5, 1.4, 2.2]) decoR(2.58, 2.15, .24, dk, x + (ax ? k : 0), y + 1.3, z + (ax ? 0 : k), r, false);
      // marca/esténcil blanco en un lateral y barras de cierre en la puerta trasera
      decoR(2.6, .42, 1.3, 0xf2f0e8, x + (ax ? -1.4 : 0), y + 1.85, z + (ax ? 0 : -1.4), r, false);
      const ex = x + (ax ? 3.06 : 0), ez = z + (ax ? 0 : 3.06);
      decoR(ax ? .08 : 2.2, 2.2, ax ? 2.2 : .08, dk, ex, y + 1.3, ez, 0, false);
      for (const s of [-.42, .42]) decoR(ax ? .14 : .1, 2.1, ax ? .1 : .14, lt, ex + (ax ? .02 : s), y + 1.3, ez + (ax ? s : .02), 0, false);
    }
  };
  const cblock = (x, z, nx, nz, ny, floor = false, ribs = true, ax = false) => {   // nx de ancho (2,5 m) × nz de largo (6,1 m) × ny de alto
    const [X, Z] = W(x, z); let w = nx * 2.5, d = nz * 6.1; if (ax) [w, d] = [d, w];
    boxes.push({ x: X, z: Z, hw: (T.odd ? d : w) / 2, hd: (T.odd ? w : d) / 2, h: ny * 2.6, floor });
    for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) for (let y = 0; y < ny; y++) {
      const p = (a - (nx - 1) / 2) * 2.5, q = (c - (nz - 1) / 2) * 6.1;
      container(x + (ax ? q : p), y * 2.6, z + (ax ? p : q), pick(CONT), ribs && y === ny - 1, ax);
    }
  };
  // barcos (casco con línea de flotación, ojos de buey, borda, puente de mando con radar y chimenea).
  // Las celdas del mar se montan en ejes del mundo (x este, z norte); el barco va a lo largo de x y su carril libre es el lado norte (z = +8).
  const ship = (x, z, L, Wd, hull = 0x1f2f4a) => {
    solid(L, 10.5, Wd, hull, x, z, 0, true, true);
    decoR(L + .22, 3, Wd + .22, 0xb8342a, x, 1.5, z, 0, false);                                  // obra viva roja
    decoR(L + .28, .38, Wd + .28, 0xf2f2ec, x, 3.15, z, 0, false);                                // línea de flotación blanca
    decoR(L + .24, .32, Wd + .24, shade(hull, 1.35), x, 9.8, z, 0, false);                        // cinta de borda
    decoR(L - .6, .3, Wd - .6, 0xe4e8ee, x, 10.55, z, 0, false);                                  // cubierta
    // ojos de buey en el casco y marcas de calado en proa
    for (let k = -L / 2 + 6; k < L / 2 - 5; k += 5.5) decoR(.9, .9, Wd + .24, 0x8ad8f0, x + k, 7.6, z, 0, false);
    for (let k = -L / 2 + 3; k < L / 2 - 2; k += 4) decoR(.32, .65, .32, 0xf2c230, x + k, 11, z + Wd / 2 - .25, 0, false);
    decoR(L - 4, .16, .16, 0xe8ecf0, x, 11.2, z + Wd / 2 - .25, 0, false);                        // barandilla norte
    // proa escalonada con escobén del ancla
    decoR(4.2, 3.4, Wd * .62, hull, x + L / 2 + 1.6, 7.2, z, 0, true);
    decoR(2.6, 2.2, Wd * .4, 0xb8342a, x + L / 2 + 2.4, 2.2, z, 0, false);
    decoR(1.1, 1.1, Wd * .66, 0x2a2a36, x + L / 2 + 1.6, 7.6, z, 0, false);
  };
  const bridgeTower = (x, z, w, d, h) => {
    solid(w, h - 10.5, d, 0xf0f0e8, x, z, 10.5);
    // pisos con ventanas y alerones del puente de mando
    for (let y = 13.5; y < h - 5; y += 3.2) decoR(w + .16, .9, d + .16, 0x3a5a7a, x, y, z, 0, false);
    decoR(w + .22, 1.5, d + 2.2, 0xf0f0e8, x, h - 2.6, z, 0, true);                               // alerones de navegación
    decoR(w + .3, 1.1, d + 2.26, 0x2c5a88, x, h - 2.5, z, 0, false);                              // ventanal panorámico del puente
    decoR(w + .34, .45, d + .34, 0x9aa2ae, x, h + .1, z, 0, false);
    // luces de navegación (babor roja / estribor verde) y salvavidas naranja
    decoR(.45, .45, .45, 0xff3040, x, h - 2.3, z - d / 2 - 1.1, 0, false, true);
    decoR(.45, .45, .45, 0x30e86a, x, h - 2.3, z + d / 2 + 1.1, 0, false, true);
    decoR(.26, .9, .9, 0xf06a20, x - w / 2 - .14, 12.2, z, 0, false);
    // chimenea con franja + mástil radar
    decoR(1.8, 4.4, 1.8, 0xc83a2e, x - w * .15, h + 2.2, z, 0, true);
    decoR(1.92, .7, 1.92, 0x1a1a24, x - w * .15, h + 4.1, z, 0, false);
    decoR(1.9, .55, 1.9, 0xf4f4ec, x - w * .15, h + 2.6, z, 0, false);
    decoR(.28, 4.8, .28, 0x5a606c, x + w * .22, h + 2.4, z, 0, false);
    decoR(2.6, .2, .2, 0xf4f4ec, x + w * .22, h + 4.4, z, 0, false);
  };
  const deckCont = (x, z, n, c) => { for (let y = 0; y < n; y++) container(x, 10.5 + y * 2.6, z, c || pick(CONT), y === n - 1, true); const [X, Z] = W(x, z); boxes.push({ x: X, z: Z, hw: 3.05, hd: 1.25, h: 10.5 + n * 2.6, floor: true }); };
  // polígono: tejados transitables y chimeneas
  const roof = (x, z, w, d, h, c) => {
    solid(w, h, d, c, x, z, 0, true, true);
    const W0 = w * K, D0 = d * K;
    decoR(W0 + .22, .45, D0 + .22, shade(c, .72), x, .22, z, 0, false);                           // zócalo industrial
    decoR(W0 + .24, .45, D0 + .24, 0x4a5260, x, h + .1, z, 0, false);
    for (let k = -w / 2 + 3; k < w / 2 - 1; k += 6) {
      deco(2.0, .14, d - 2.6, 0x3a4250, x + k, h + .3, z, 0, false);                              // marco del lucernario
      deco(1.5, .16, d - 3.2, 0x8ad8f0, x + k, h + .33, z, 0, false);
      deco(.45, .18, d - 3.6, 0xd8f4ff, x + k - .35, h + .35, z, 0, false);                       // reflejo
    }
    // pilastras industriales en fachada
    for (let k = -w / 2 + 4; k < w / 2 - 2; k += 8) for (const sz of [-1, 1]) decoR(.5, h - .4, .22, shade(c, .82), x + k, h / 2, z + sz * (d / 2 + .06 / K), 0, false);
  };
  const chimney = (x, z, H) => {
    solid(3, H, 3, 0xe8e4dc, x, z);
    decoR(3 * K + .6, 2.2, 3 * K + .6, 0x5c5e68, x, 1.1, z, 0, false);                            // base reforzada
    for (let y = H - 2; y > H - 12; y -= 4) decoR(3 * K + .14, 2, 3 * K + .14, 0xc83a2e, x, y, z, 0, false);
    decoR(3 * K + .7, 1.1, 3 * K + .7, 0x3a3a46, x, H + .55, z);
    decoR(3 * K + .25, .4, 3 * K + .25, 0x1a1a24, x, H + 1.15, z, 0, false);                      // boca con hollín
  };
  const GR = [0xa8a8b2, 0xb4b4be], DK = [0x5a5e66, 0x6a6e76];
  // flechas pintadas: marcan por dónde se entra y hacia dónde sigue el circuito
  const arrow = (x, z, yaw) => { const fx = Math.sin(yaw), fz = Math.cos(yaw); for (const k of [-1, 1]) decoR(.5, .05, 2.6, 0xf2c230, x - fx * .7 + fz * k * 1.1, .04, z - fz * .7 - fx * k * 1.1, yaw - k * .6, false); };
  const corner = (r = 26) => arc(32, -32, r, Math.PI * .97, Math.PI * .53, 1.2, 1.2, 14);   // barra que sigue la curva de un giro

  // ===================== PIEZAS =====================
  // ---- PARQUE: el skatepark de siempre, ahora como cadena de piezas ----
  const P = {
    barras: { t: 'S', f() { ramp(0, -14, 0, 6, 7, 1.5); rail([[-7, -20, 1], [-5, 0, 1], [-8, 22, 1]]); rail([[7, -20, 1.3], [8, 22, 1.3]]); for (let i = 0; i < 6; i++) cone(i % 2 ? 2.5 : -2.5, 4 + i * 4); } },
    hueco: { t: 'S', f() { ramp(0, -26, 0, 8, 10, 2.4); ramp(0, 26, Math.PI, 8, 10, 2.4); rail([[0, -10, 1.3], [0, 10, 1.3]]); rail(arc(-30, 0, 18, -.6, .6, 1, 1, 10)); } },
    halfpipe: { t: 'S', f() {   // EL half pipe (el único del mapa): a tamaño real, paredes de 9,4 m, cubiertas con barra y rampas laterales para entrar desde arriba
      K = 1; const R = 13, Hc = R - Math.sqrt(R * R - (R * .96) ** 2);
      qp(6, 0, Math.PI / 2, 52, R); qp(-6, 0, -Math.PI / 2, 52, R);
      for (const sd of [1, -1]) {
        platform(sd * 23.7, 10, 4.5, 32, Hc);                                    // cubierta (prolonga la del labio)
        ramp(sd * 23.7, -26, 0, 4.5, 20, Hc, 0, GR, false);                      // subida a la cubierta: desde arriba se entra en el tubo con velocidad
        rail([[sd * 25, -4, Hc + 1], [sd * 25, 24, Hc + 1]]);                    // barra a lo largo de la cubierta
      }
    } },
    mega: { t: 'S', f() { ramp(0, -29, 0, 12, 27, 9); ramp(0, 29, Math.PI, 16, 17, 6, 0, GR, false); rail([[-13, -12, 1.2], [-15, 4, 1.2], [-13, 18, 1.2]]); rail([[13, -12, 1.2], [13, 18, 1.2]]); } },
    terrazas: { t: 'T', f() { ramp(0, -28, 0, 10, 14, 4, 0, GR, false); platform(0, -4, 20, 20, 4); rail([[-6, 2, 5.1], [8, 2, 5.1], [20, 3, 2.6], [29, 5, 1.2]]); rail([[-14, -16, 1.3], [-16, 0, 1.3], [-12, 14, 1.3]]); } },
    piramide: { t: 'T', f() {   // funbox: sube, cruza la plataforma y salta hacia la salida; barra que baja por un costado
      ramp(2, -17, 0, 8, 8, 2.6, 0, GR, false); platform(2, -2, 14, 14, 2.6); ramp(9, -2, Math.PI / 2, 8, 5, 1.4, 2.6);
      rail([[-4.4, -7, 3.6], [-4.4, 5, 3.6], [-4.4, 16, 1.2]]); rail(corner(22)); for (let i = 0; i < 4; i++) cone(-14 + i * 3, 18);
    } },
    arco: { t: 'T', f() { ramp(0, -26, 0, 6, 6, 1.4); rail(arc(32, -32, 26, Math.PI * .97, Math.PI * .53, 1, 1.6, 18)); rail([[-14, -10, .9], [-12, 4, .9], [-15, 18, .9]]); solid(16, .45, 4, 0xc4c4cc, -4, 24); } },
    escalera: { t: 'T', f() { ramp(0, -30, 0, 8, 8, 3, 0, GR, false); platform(0, -14, 20, 16, 3); ramp(4, -6, 0, 8, 7, 3, 3, GR, false); platform(4, 8, 18, 14, 6); rail([[9, 12, 7], [20, 12, 4], [29, 12, 1.2]]); rail([[-14, -20, 1.2], [-14, 14, 4]]); } },
    aro: { t: 'T', f() { ramp(-12, -13, 0, 6, 18, 6, 0, GR, false); platform(-12, 12, 14, 14, 6); rail([[-6, 12, 6.6], [8, 12, 4], [28, 12, 1.2]]); rail(corner(24)); } },
  };
  // ---- CIUDAD: edificios grises que son paredes de wallride, saltos que acaban en cosas rompibles ----
  const C = {
    choque: { t: 'S', f() { building(-23, -2, 14, 52, rnd(30, 70)); building(24, 3, 12, 50, rnd(30, 70)); ramp(0, -26, 0, 8, 10, 3.4); crates(-6, 4, 3); crates(6, 10, 3); crates(0, 18, 2); tree(-10, 14); tree(10, 24); lamp(-4, 27); lamp(9, 1); } },
    pasillo: { t: 'S', f() { building(-20, -4, 10, 46, rnd(30, 75)); building(21, 4, 10, 44, rnd(30, 75)); ramp(-6, -22, -.35, 6, 7, 2.2); ramp(6, 2, .35, 6, 7, 2.2); rail([[0, -14, 1.2], [-2, 6, 1.2], [1, 24, 1.2]]); lamp(-12, 26); lamp(12, 26); } },
    ese: { t: 'S', f() { rail(Array.from({ length: 25 }, (_, i) => { const z = -22 + i * 2; return [Math.sin(z / 9) * 6, z, 1.2 + i / 24 * .8]; })); ramp(-.4, -28.7, -.47, 8, 6, 1.6); solid(3, 9, 3, 0x8e8e9a, -12, -6); solid(3, 9, 3, 0x8e8e9a, 12, 8); building(-25, 16, 12, 28, rnd(25, 60)); building(25, -14, 12, 28, rnd(25, 60)); tree(-14, 20); tree(14, -20); } },
    subida: { t: 'S', f() {   // ascensor a la barra infinita: barra con tracción que sube hasta el anillo del cielo
      building(-24, -4, 14, 44, rnd(30, 60)); ramp(0, -28, 0, 5, 6, 1.2);
      const [ex, ez] = Wr(12, 40), Hr = railNear(ring, ex, ez).h;
      const r = rail([[0, -16, 1.3], [0, 28, Hr - 3], ...arc(12, 28, 12, Math.PI, Math.PI / 2, Hr - 3, Hr, 8).slice(1)], true, true);
      r.link = ring; r.lift = 24;
      for (const z of [-2, 12, 24]) { const h = 1.3 + (z + 16) / 44 * (Hr - 4.3) - .5, [X, Z] = Wr(0, z); boxes.push({ x: X, z: Z, hw: .35, hd: .35, h, floor: false }); B.box(.7, h, .7, 0x4a4a56, X, h / 2, Z); B.box(1.6, .4, 1.6, 0xf2c230, X, h, Z, 0, false); }
      lamp(10, -10); lamp(10, 10);
    } },
    dobla: { t: 'S', f() { anchors.push({ type: 'bend', ...T }); } },
    giratoria: { t: 'S', f() {   // torre giratoria (la monta src/locuras2.js): rascacielos que gira con una barra en espiral por fuera
      const [x, z] = W(-18, 2); anchors.push({ type: 'spin', x, z });
      boxes.push({ x, z, hw: 5.2, hd: 5.2, h: 46, floor: true }, { x, z, hw: 11.5, hd: 11.5, h: 0, floor: false });   // núcleo + reserva del barrido de la espiral
      ramp(4, -24, 0, 6, 6, 1.4); lamp(16, 12); lamp(16, -12);
    } },
    pinball: { t: 'T', noScatter: true, f() {   // barrio pinball (lo anima src/locuras2.js): setas que rebotan y flippers a la salida
      const Pt = (d, r = 32) => { const a = d * Math.PI / 180; return [32 - r * Math.cos(a), -32 + r * Math.sin(a)]; };
      ramp(0, -26, 0, 7, 6, 1.8);                                   // lanzador
      rail(corner(19)); rail(corner(45));                           // guías del pasillo (se grindan)
      for (const [d, r] of [[22, 38], [33, 26], [47, 37], [60, 27], [72, 38]]) { const [X, Z] = W(...Pt(d, r)); anchors.push({ type: 'bumper', x: X, z: Z }); boxes.push({ x: X, z: Z, hw: 3.2, hd: 3.2, h: 0, floor: false }); }
      { const [X, Z] = W(25, 0); anchors.push({ type: 'flippers', x: X, z: Z, yaw: WY(Math.PI / 2) }); boxes.push({ x: X, z: Z, hw: 7, hd: 7, h: 0, floor: false }); }
      for (let d = 4; d < 90; d += 10) { const [x, z] = Pt(d); decoR(.8, .05, .8, d % 20 < 10 ? 0xff4fd8 : 0x40e0ff, x, .05, z, 0, false, true); }   // luces del pasillo
      building(-22, 22, 18, 18, rnd(30, 60));
    } },
    obras: { t: 'S', f() {   // obra: andamio con viga-barra que baja a la calle, segundo andamio, conos y palés
      ramp(-12, -24, 0, 7, 9, 4, 0, GR, false); platform(-12, -6, 10, 18, 4);
      for (const x of [-16.6, -7.4]) { deco(.3, .3, 18.4, 0xe8b02e, x, 7, -6, 0, false); for (const z of [-14.6, 2.6]) deco(.4, 7, .4, 0xe8b02e, x, 3.5, z, 0, false); }   // tubos del andamio
      rail([[-8, 2, 5.1], [6, 8, 5.1], [14, 18, 2.8], [16, 27, 1.2]]);   // viga: del andamio a la calle
      ramp(14, -24, 0, 6, 8, 2.6, 0, DK, false); platform(14, -10, 8, 12, 2.6); deco(8.2, .5, 12.2, 0xe8b02e, 14, 2.1, -10, 0, false);
      for (let i = 0; i < 5; i++) cone(4, -18 + i * 5); crates(-24, 18, 3); drums(22, 18);
    } },
    parking: { t: 'S', f() {   // aparcamiento de dos plantas: rampa a cada planta, barandilla de arriba = grind largo hasta la calle; coches aparcados abajo
      ramp(-10, -30, 0, 10, 9, 4, 0, GR, false); platform(-10, -1, 16, 40, 4);
      ramp(-10, -9, 0, 8, 9, 4, 4, DK, false); platform(-10, 9, 16, 18, 8);
      for (const y of [1.6, 5.6]) {
        decoR(16 * K + .14, .85, 40 * K + .14, 0x2c3c56, -10, y, -1, 0, false);   // huecos de la fachada
        decoR(16 * K + .24, .18, 40 * K + .24, 0xd4d6de, -10, y - .5, -1, 0, false);   // vierteaguas
      }
      for (let z = -17; z <= 15; z += 8) for (const sx of [-1, 1]) decoR(.38, 4, .38, 0xc8cad2, -10 + sx * 8, 2, z, 0, false);   // pilares fachada
      decoR(2.2, 1.4, .24, 0x2e6ac8, -10, 8.9, -20.9, 0, false, true);   // letrero P azul
      decoR(.7, .9, .28, 0xf4f4ec, -10, 8.9, -20.95, 0, false, true);
      rail([[-2.5, 1, 9.1], [-2.5, 16, 9.1], [4, 24, 5], [6, 30, 1.2]]);
      ramp(-10, 19, 0, 10, 4, 1.4, 4);   // trampolín al final de la planta baja
      ramp(10, -26, 0, 6, 6, 1.8);
      for (const z of [-14, -6, 2, 10]) {
        const cc = pick(CONT);
        solid(2.2, 1.4, 4.6, cc, 10, z);
        deco(2.0, .55, 2.3, 0x283e5e, 10, 1.65, z - .3, 0, false);
        deco(1.6, .12, 2.1, shade(cc, 1.1), 10, 1.96, z - .3, 0, false);
        for (const sx of [-1.05, 1.05]) for (const sz of [-1.4, 1.4]) deco(.28, .65, .65, 0x1a1a24, 10 + sx, .35, z + sz, 0, false);
        deco(1.7, .22, .12, 0xfff0b8, 10, .85, z + 2.34, 0, false, true);
        deco(1.7, .22, .12, 0xd83a4a, 10, .85, z - 2.34, 0, false, true);
      }   // salta por encima de los coches
    } },
    escaleras: { t: 'S', f() {   // escalinata: sube por la rampa y baja grindando las barandillas; bordillos a los lados de la plaza
      platform(0, 4, 30, 16, 2.4); ramp(0, -14, 0, 9, 10, 2.4, 0, GR, false);
      ramp(0, 24, Math.PI, 16, 12, 2.4, 0, [0xc4c4cc, 0x9a9aa4], false);
      for (const x of [-7, 7]) rail([[x, 11, 3.4], [x, 24, 1.1]]);
      for (const x of [-14.2, 14.2]) rail([[x, -3, 3.3], [x, 11, 3.3]]);
      // pedestal + escultura cúbica moderna en la plaza
      solid(3, 4, 3, 0xd8d0c0, -9, 4, 2.4);
      deco(3.5, .4, 3.5, 0xb8b0a0, -9, 2.6, 4, 0, false);
      deco(3.4, .35, 3.4, 0xe8e2d6, -9, 6.45, 4, 0, false);
      deco(1.8, 1.8, 1.8, 0xd84654, -9, 7.6, 4, .4, true);
      building(-27, 2, 8, 44, rnd(30, 60)); building(27, -2, 8, 44, rnd(30, 60)); lamp(-12, -18); lamp(12, -18);
    } },
    fuente: { t: 'T', f() {   // plaza con fuente: aro de barra alrededor del agua y barra larga que sigue la curva por fuera
      ramp(0, -24, 0, 6, 6, 1.6);
      solid(5, 1, 5, 0xd8d0c0, 17, -17);
      deco(5.6, .28, 5.6, 0xb8b0a2, 17, .14, -17, 0, false);   // peldaño inferior
      deco(5.3, .22, 5.3, 0xe8e2d6, 17, 1.02, -17, 0, false);   // borde labrado
      deco(4.3, .2, 4.3, 0x58c2e8, 17, 1.08, -17, 0, false, true);   // lámina de agua
      deco(2.2, .5, 2.2, 0xd8d0c0, 17, 1.35, -17, 0, false);
      deco(1.1, 2.8, 1.1, 0xe4dcd0, 17, 2.6, -17);
      deco(2.4, .32, 2.4, 0xd8d0c0, 17, 3.2, -17, 0, false);   // copa superior
      deco(1.9, .18, 1.9, 0x8ad8f0, 17, 3.4, -17, 0, false, true);
      deco(.45, 1.3, .45, 0xc8f2ff, 17, 4.4, -17, 0, false, true);   // chorro central + gotas
      for (const [dx, dz] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]]) deco(.3, .3, .3, 0xe8faff, 17 + dx, 4.7, -17 + dz, 0, false, true);
      rail(arc(17, -17, 7, 0, TAU, 1, 1, 28)); rail(corner(40));
      building(-22, 22, 18, 18, rnd(40, 75)); tree(-6, 4); tree(4, 14); lamp(26, 12); lamp(-14, -14);
    } },
    mercado: { t: 'T', f() {   // mercado: tejados de puestos en la curva unidos por una barra; trampolín al final
      const Pt = (d, r = 32) => { const a = d * Math.PI / 180; return [32 - r * Math.cos(a), -32 + r * Math.sin(a)]; }, AW = [0xd83a4a, 0x3a8ae8, 0x5ad06a, 0xf2c230];
      { const [x, z] = Pt(6); ramp(x, z, 6 * Math.PI / 180, 7, 8, 2.4, 0, GR, false); }
      [30, 62].forEach((d, k) => {
        const [x, z] = Pt(d); platform(x, z, 9, 9, 2.4);
        deco(9.35, .5, 9.35, AW[k], x, 1.9, z, 0, false);
        for (const s of [-3, 0, 3]) deco(1.4, .54, 9.42, 0xf4f4ec, x + s, 1.9, z, 0, false);   // toldo a rayas
      });
      rail(arc(32, -32, 32, Math.PI - 36 * Math.PI / 180, Math.PI - 56 * Math.PI / 180, 3.3, 3.3, 8));
      { const [x, z] = Pt(68); ramp(x, z, 68 * Math.PI / 180, 7, 4, 1.2, 2.4); }
      [15, 45, 75].forEach((d, k) => {
        const [x, z] = Pt(d, 45), ac = AW[(k + 2) % 4];
        solid(4, 2.6, 3, 0xd4ccbe, x, z);
        deco(4.4, .45, 3.4, ac, x, 2.55, z, 0, false);
        deco(1.6, .48, 3.46, 0xf4f4ec, x, 2.55, z, 0, false);   // franja blanca del toldo
        deco(3.6, .95, 3.16, 0x3a4a64, x, 1.3, z, 0, false);    // mostrador
        crate(x + 3, 0, z);
      });
      building(-22, 22, 18, 18, rnd(30, 60)); drums(26, -24);
    } },
    esquina: { t: 'T', f() { building(-21, 21, 22, 22, rnd(45, 85)); building(25, -25, 14, 14, rnd(20, 40)); ramp(-2, -22, -.3, 7, 8, 2.6); rail(corner(26)); lamp(-4, 2); } },
    plaza: { t: 'T', f() { platform(-14, 2, 12, 20, 2.4); ramp(-14, -16, 0, 8, 8, 2.4, 0, GR, false); rail([[-8.6, -6, 3.4], [-8.6, 10, 3.4], [-4, 20, 1.2]]); building(-28.5, 4, 6, 30, rnd(25, 60)); building(4, 26.5, 40, 9, rnd(25, 60)); ramp(0, -24, 0, 8, 9, 2.8); tree(4, 6); tree(12, -4); tree(-2, 14); lamp(-4, -6); lamp(16, 8); } },
  };
  // ---- POLÍGONO: tejados unidos por saltos, torre con espiral y la grúa imán ----
  const Q = {
    tejados: { t: 'T', f() {   // tejado con pared de giro: subes, la pared te gira 90° y caes del tejado a la calle atravesando el cartel gigante
      K = 1;
      ramp(-3, -25, 0, 10, 10, 6, 0, [0x9a9a94, 0xe8c870], false); roof(0, -1, 32, 28, 6, 0xb8a070);   // subida y tejado (x ±16, z -15..13)
      solid(20, 14, 4, 0xd83a4a, 0, 11, 6); const [ax, az] = Wr(0, 0), [bx, bz] = Wr(1, 0); boxes.at(-1).turn = [Math.round(bx - ax), Math.round(bz - az)];   // pared de giro (cara en z = 9)
      for (const y of [9, 15]) decoR(20.1, .8, 4.1, 0xf4f4e8, 0, y, 11, 0, false);
      for (const cx of [-7, -1, 5]) for (let k = -3; k <= 3; k++) decoR(.7, .7, .2, 0xf2c230, cx - Math.abs(k) * .5, 12 + k * .5, 8.88, 0, false, true);   // flechas: hacia el trampolín
      const [sx, sz] = W(30, 5); anchors.push({ type: 'bigsign', x: sx, z: sz, y: 3.3, yaw: WY(Math.PI / 2) });   // cartel gigante en medio de la calle: se cae del tejado y se atraviesa (lo monta game.js)
      PF.noLinkOut = true;   // la calle de salida queda libre para el cartel
      chimney(-21, 20, 30); drums(-22, -22);
    } },
    torre: { t: 'T', f() {
      solid(8, 22, 8, 0xd8d8d0, -12, 12); deco(8.2, 1.2, 8.2, 0xc83a2e, -12, 18, 12, 0, false); deco(8.6, .6, 8.6, 0x3a3a46, -12, 22.2, 12, 0, false);
      { const r = rail([...arc(-12, 12, 8, 0, Math.PI * 5.5, 1.3, 20, 90), [8, 4, 11], [29, 4, 1.3]]), [hx, hz] = W(-12, 12); r.hub = { x: hx, z: hz, hw: 4 * K, r: 8 * K + 1 }; PF.exitAt = W(29, 4); }   // espiral sujeta a la torre con ménsulas
      ramp(-4, -8, 0, 5, 5, 1.2); chimney(22, 24, 34); crates(20, -22);
    } },
    grua: { t: 'T', f() {   // la grúa (mástil, pluma y electroimán) la monta game.js en este ancla
      ramp(0, -24, 0, 8, 9, 3.2, 0, [0x9a9a94, 0xe8c870]);
      const [mx, mz] = W(-20, 17), [gx, gz] = W(0, -3); solid(3.2 / K, 34, 3.2 / K, 0xe8b02e, -20, 17); for (let y = 4; y < 34; y += 6) decoR(3.3, 1, 3.3, 0xc83a2e, -20, y, 17, 0, false);
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; decoR(.5, .05, 2.2, 0xf2c230, Math.cos(a) * 7 / K, .04, -3 + Math.sin(a) * 7 / K, -a, false); }
      anchors.push({ type: 'crane', mx, mz, gx, gz }); drums(18, -8); drums(22, 6);
    } },
    fabrica: { t: 'T', noScatter: true, f() {   // fábrica de jarrones de cristal: dos portones abiertos (entrada y salida) y todo lleno de jarrones que se rompen al pasar
      K = 1; const WC = 0x7a8a9a, D = 22, DW = 7, DH = 9;
      decoR(2 * D, .06, 2 * D, 0x9a968c, 0, .05, 0, 0, false);                                    // solera
      const wall = (x, z, w, d) => { solid(w, 11, d, WC, x, z); };
      wall(0, D, 2 * D + 2, 2); wall(-D, 0, 2, 2 * D);                                             // fondo y lateral cerrados
      for (const k of [-1, 1]) { wall(k * (D + DW) / 2, -D, D - DW, 2); wall(D, k * (D + DW) / 2, 2, D - DW); }   // muros con hueco de portón
      for (let a = -D + 3; a < D; a += 4) { decoR(.3, 10.6, .3, 0x5a6878, a, 5.3, D - 1.05, 0, false); decoR(.3, 10.6, .3, 0x5a6878, -D + 1.05, 5.3, a, 0, false); }   // nervios de chapa
      for (const [x, z, w, d] of [[0, -D, 2 * DW + .4, 2], [D, 0, 2, 2 * DW + .4]]) decoR(w, 11 - DH, d, WC, x, (11 + DH) / 2, z, 0);   // dinteles
      for (const k of [-1, 1]) {
        for (const [x, z, w, d] of [[k * DW, -D, .5, 2.3], [D, k * DW, 2.3, .5]]) decoR(w, DH, d, 0xf2c230, x, DH / 2, z, 0, false, true);   // marcos
        decoR(DW, DH - .4, .4, 0xe8902e, k * (DW * 1.5), DH / 2, -D - 1.3, 0); decoR(.4, DH - .4, DW, 0xe8902e, D + 1.3, DH / 2, k * (DW * 1.5), 0);   // portones abiertos (corridos a los lados)
        for (let y = 1; y < DH; y += 2.5) { decoR(DW + .1, .3, .5, 0xb86a1e, k * (DW * 1.5), y, -D - 1.3, 0, false); decoR(.5, .3, DW + .1, 0xb86a1e, D + 1.3, y, k * (DW * 1.5), 0, false); }
      }
      for (let a = -D + 4; a < D; a += 6) { decoR(.5, .8, 2 * D + 2, 0x3a3a46, a, 11.3, 0, 0, false); decoR(3, .3, 2 * D + 2, 0x6a7280, a + 3, 11.75, 0, 0); }   // cerchas y tejado en dientes (deja ver dentro)
      for (const [x, z, w, d] of [[0, -D - 1.05, 2 * D, .2], [D + 1.05, 0, .2, 2 * D], [0, D + 1.05, 2 * D, .2], [-D - 1.05, 0, .2, 2 * D]]) decoR(w, .9, d, 0x8ad8f0, x, 10.2, z, 0, false, true);   // ventanal corrido
      // horno de vidrio en el rincón (fuera de la marcha), con chimenea
      solid(8, 5, 8, 0x5a4a44, -16, 16); decoR(4, 2.2, .3, 0xff8a30, -16, 1.6, 11.9, 0, false, true); decoR(.3, 2.2, 4, 0xff8a30, -11.9, 1.6, 16, 0, false, true);
      solid(3, 22, 3, 0xe8e4dc, -18, 18, 5); for (let y = 23; y > 13; y -= 4) decoR(3.14, 1.6, 3.14, 0xc83a2e, -18, y, 18, 0, false);
      // jarrones: mesas llenas por toda la nave (rompibles; se reponen al rato)
      for (let x = -18; x <= 18; x += 4.5) for (let z = -15; z <= 19; z += 4.25) if (!(x < -9 && z > 9)) vaseTable(x + rnd(-.4, .4), z + rnd(-.3, .3));
    } },
  };
  // ---- PUERTO (escala 1, ya medido para ±26 m): tierra de oeste a este y barcos de este a oeste ----
  const H = {
    // (-2,-3) giro: llegas del último barco por el cable (desde el sur) y sigues al este por un funbox de contenedores
    llegada: { t: 'T', f() {
      ramp(-4, 0, Math.PI / 2, 10, 10, 5.2, 0, CR, false); cblock(12.1, 0, 4, 2, 2, true, true, true);   // en línea con el muro de la pieza siguiente
      ramp(18.2, 0, Math.PI / 2, 6, 4, 1.4, 5.2, CR); rail([[6, -7.5, 6.2], [18, -7.5, 6.2], [25, -7.5, 1.4]]);
      { const [x, z] = W(-14, 0); PF.entry = { x, z, yaw: WY(Math.PI / 2) }; } arrow(-11, 0, Math.PI / 2);   // la salida del puerto, delante de la rampa
      PF.exitAt = W(25, 0); PF.linkKind = 'puente';   // barra-puente de la calle alineada con el funbox y el hueco del muro
      cblock(-16, 16, 1, 2, 1, true); crates(4, 18);   // (sin bidones: ahí caen los cables del último barco)
    } },
    muro: { t: 'S', f() {   // dos paredes de 21 m a 6 m: salta de una a otra; arriba hay una barra
      cblock(-5.5, 0, 2, 6, 8, false, false); boxes.at(-1).top = true; cblock(5.5, 0, 2, 6, 8, false, false); boxes.at(-1).top = true; ramp(0, -26, 0, 5, 5, 1.6);   // top: se puede caer encima (y siguen siendo pared de wallride)
      for (const x of [-2.6, 2.6]) decoR(.2, .2, 36.6, 0xf2c230, x, 1.2, 0, 0, false);
      rail([[5.5, -17, 21.8], [5.5, 17, 21.8], [5.5, 25, 13]], true);
    } },
    nave: { t: 'S', f() {   // nave con tejado transitable (destino de la catapulta)
      ramp(0, -26, 0, 8, 12, 8, 0, CR, false); solid(24, 8, 36, 0x2f7a7a, 0, 4, 0, true, true); decoR(24.2, .3, 36.2, 0x4a5260, 0, 8.1, 4, 0, false);
      for (let k = -9; k <= 9; k += 6) decoR(2, .1, 32, 0x8ad8f0, k, 8.25, 4, 0, false);
      for (const sd of [-1, 1]) rail(Array.from({ length: 15 }, (_, i) => { const t = Math.PI * (.1 + .8 * i / 14); return [sd * (2.5 + 7.5 * Math.sin(t)), 2 - 12.5 * Math.cos(t), 9.2]; }));   // dos barras curvas hacia fuera: se cogen junto a la entrada y te dejan junto a la salida
      ramp(0, 16, 0, 8, 6, 1.8, 8, [0x4a5260, 0x5a6270]); PF.noLinkOut = true;
      const [rx, rz] = W(0, 2); anchors.push({ type: 'roof', x: rx, z: rz, h: 8 });
    } },
    cajas: { t: 'S', f() { PF.noLinkOut = true; ramp(0, -24, 0, 8, 10, 3, 0, CR); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) crates(-7 + a * 7 + rnd(-1, 1), -4 + b * 9, 2 + (a + b) % 2); cblock(-14, 20, 1, 1, 2, true); drums(14, -18); } },
    // (2,-3) giro hacia el mar: rampa de contenedores hasta 10 m y cable de embarque que cruza el muelle hasta el primer barco
    embarque: { t: 'T', f() {
      ramp(0, -26, 0, 10, 16, 10.4, 0, CR, false); cblock(0, -6.95, 4, 1, 4, true); ramp(0, -3.9, 0, 6, 3, 1, 10.4, CR);
      for (const x of [-7, 7]) { solid(1.6, 24, 1.6, 0xe8b02e, x, 6); } decoR(15.6, 2, 2, 0xe8b02e, 0, 25, 6); decoR(4, 3, 4, 0xc83a2e, 0, 22.5, 6);
    } },
    // barcos: tú caes en cubierta desde el cable anterior y sales por el cable siguiente (los del medio solo se alcanzan así)
    barcoA: { t: 'T', f() { ship(0, 0, 48, 24); bridgeTower(18, -1, 8, 9, 26); for (const x of [-14, -7, 0, 7]) deckCont(x, -7, 1 + (Math.random() * 3 | 0)); deckCont(-14, -1, 1); deckCont(0, -1, 1); } },
    barcoB: { t: 'S', f() {   // barra que pasa por encima de la carga
      ship(0, 0, 48, 24); for (const x of [-14, -7, 0, 7, 14]) deckCont(x, -7, 1 + (Math.random() * 2 | 0)); deckCont(-8, -1, 1); deckCont(8, -1, 1);
      rail([[21, -1, 11.6], [15, -1, 15], [-14, -1, 15], [-20, -1, 11.6]]); bridgeTower(-20, 2.5, 6, 6, 22);
    } },
    barcoC: { t: 'S', f() {   // petrolero: tuberías-barra en cubierta y chimenea para wallride
      ship(0, 0, 48, 24, 0x6a2a2a); for (const z of [-7, -2]) rail([[14, z, 11.6], [-20, z, 11.6]]); for (let x = -18; x <= 12; x += 6) decoR(1, 1, 6, 0x3a3a46, x, 11, -4.5);
      solid(5, 24, 5, 0x2a2a36, 19, -5.5, 10.5); decoR(5.2, 2, 5.2, 0xe8b02e, 19, 30, -5.5, 0, false);
    } },
    barcoD: { t: 'S', f() {   // ferry: rampa a la cubierta alta y salto desde ella
      ship(0, 0, 48, 24, 0x2a4a6a); ramp(16, -6, -Math.PI / 2, 10, 12, 4.5, 10.5, [0xe8ecf0, 0xc8ccd0], false); solid(22, 4.5, 10, 0xe8ecf0, -7, -6, 10.5, true, true); ramp(-18, -6, -Math.PI / 2, 8, 5, 1.6, 15, [0xc8ccd0, 0xe8ecf0]);
      for (let x = -16; x <= 2; x += 3) decoR(.8, 1, 10.2, 0x3a6a9a, x, 13, -6, 0, false);
    } },
    barcoE: { t: 'T', f() { ship(0, 0, 48, 24); solid(4, 22, 4, 0xe8b02e, -18, -6, 10.5); decoR(18, 2, 3, 0xe8b02e, -12, 33, -6); for (const x of [-7, 0, 7]) deckCont(x, -7, 1 + (Math.random() * 2 | 0)); } },
  };
  const ASSIGN = {
    parque: { '-1,-1': P.barras, '0,-1': P.hueco, '1,-1': P.terrazas, '1,0': P.piramide, '0,0': P.halfpipe, '-1,0': P.arco, '-1,1': P.escalera, '0,1': P.mega, '1,1': P.aro },
    centro: { '1,2': C.subida, '2,-2': C.subida, '-1,-2': C.dobla, '1,-2': C.giratoria, '-2,-1': C.pinball },
    poligono: { '2,2': Q.tejados, '3,2': Q.torre, '3,3': Q.grua, '2,3': Q.fabrica },
    puerto: { '-2,-3': H.llegada, '-1,-3': H.muro, '0,-3': H.nave, '1,-3': H.cajas, '2,-3': H.embarque, '2,-4': H.barcoA, '1,-4': H.barcoB, '0,-4': H.barcoC, '-1,-4': H.barcoD, '-2,-4': H.barcoE },
  };
  const FLOOR = { parque: [0xbcbcc6, 0xc4c4cc, 0xb4b4c0], centro: [0xc4c4cc, 0xbcbcc4, 0xcacad0], poligono: [0x8c8880, 0x96928a, 0x84807a], puerto: [0x8f9aa0, 0x98a2a8, 0x88929a] };
  const ROT = { S: [C.choque, C.obras, C.pasillo, C.parking, C.ese, C.escaleras], T: [C.esquina, C.fuente, C.plaza, C.mercado] }, rot = { S: 0, T: 0 };
  const yawOf = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
  // suelo por distrito: aceras con bordillo en la ciudad, césped en el parque, solera industrial y muelle en el puerto
  function floorBlob(cols, zone) {
    const [cx, cz] = [T.cx, T.cz];
    rnd(-.12, .12); for (let k = 0; k < 7; k++) { rnd(0, Math.PI * 2); rnd(4, 11); rnd(10, 20); rnd(.5, 1); rnd(0, 3); }   // conserva intacta la secuencia de Math.random
    const S = IN * 2;
    if (zone === 'parque') {
      B.box(S + .8, .03, S + .8, 0xb8b8be, cx, .015, cz, 0, false);                                // bordillo del parque
      B.box(S - .8, .038, S - .8, 0x56a452, cx, .019, cz, 0, false);                               // pradera verde
      for (const [ox, oz] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) B.box(10, .042, 10, 0x68b85e, cx + ox, .021, cz + oz, 0, false);
      B.box(S - 11.2, .046, S - 11.2, 0xd4d6de, cx, .023, cz, 0, false);                           // marco de hormigón del skatepark
      B.box(S - 12.6, .052, S - 12.6, cols[0], cx, .026, cz, 0, false);                            // pista central limpia
    } else if (zone === 'poligono') {
      B.box(S + .6, .03, S + .6, 0x6a6864, cx, .015, cz, 0, false);
      B.box(S, .038, S, cols[0], cx, .019, cz, 0, false);
      B.box(S - 4.4, .044, S - 4.4, cols[1], cx, .022, cz, 0, false);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        B.box(3.4, .05, .45, 0xd8b848, cx + sx * (IN - 2.4), .025, cz + sz * (IN - .9), 0, false);
        B.box(.45, .05, 3.4, 0xd8b848, cx + sx * (IN - .9), .025, cz + sz * (IN - 2.4), 0, false);
      }
    } else if (zone === 'puerto') {
      B.box(S + .6, .03, S + .6, 0x6a747c, cx, .015, cz, 0, false);
      B.box(S, .038, S, cols[0], cx, .019, cz, 0, false);
      B.box(S - 3.6, .044, S - 3.6, cols[1], cx, .022, cz, 0, false);
      for (const s of [-1, 1]) {
        B.box(S - 4.6, .05, .28, 0xdce2e8, cx, .025, cz + s * (IN - 2.2), 0, false);               // marcas pintadas del muelle
        B.box(.28, .05, S - 4.6, 0xdce2e8, cx + s * (IN - 2.2), .025, cz, 0, false);
      }
    } else {
      // ciudad: bordillo oscuro de cuneta, acera clara de piedra y plaza interior embaldosada
      B.box(S + 1.1, .028, S + 1.1, 0x686c7a, cx, .014, cz, 0, false);
      B.box(S, .038, S, 0xd8d6ce, cx, .019, cz, 0, false);
      B.box(S - 5.2, .046, S - 5.2, cols[0], cx, .023, cz, 0, false);
      for (const p of [-11, 0, 11]) {
        B.box(S - 6, .05, .22, 0xb2b6c2, cx, .025, cz + p, 0, false);                              // juntas arquitectónicas de la plaza
        B.box(.22, .05, S - 6, 0xb2b6c2, cx + p, .025, cz, 0, false);
      }
    }
  }
  // relleno orgánico: árboles, arbustos, farolas o bidones al azar donde no estorban (son rompibles)
  function scatter(zone, turn, b0, s0, r0) {
    const kinds = { centro: [tree, tree, bush, lamp], parque: [tree, bush, bush], poligono: [drums, (x, z) => crates(x, z, 2), bush], puerto: [drums, (x, z) => crates(x, z, 2)] }[zone];
    for (let n = 0, tries = 0; n < 7 && tries < 60; tries++) {
      const x = rnd(-31, 31), z = rnd(-31, 31);
      if (turn ? Math.abs(Math.hypot(x - 32, z + 32) - 32) < 8 : Math.abs(x) < 7) continue;   // deja libre la línea de la marcha
      const [X, Z] = W(x, z);
      if (Math.abs(X - T.cx) > IN - 1 || Math.abs(Z - T.cz) > IN - 1) continue;
      if (boxes.slice(b0).some(b => Math.abs(X - b.x) < b.hw + 2.5 && Math.abs(Z - b.z) < b.hd + 2.5)) continue;
      if (surfs.slice(s0).some(s => { const dx = X - s.x, dz = Z - s.z, u = dx * s.s + dz * s.c, v = dx * s.c - dz * s.s; return u > -3 && u < s.end + 3 && Math.abs(v) < s.w / 2 + 2.5; })) continue;
      if (rails.slice(r0).some(r => r.segs.some(g => { const t = Math.max(0, Math.min(g.len, (X - g.ax) * g.dx + (Z - g.az) * g.dz)); return Math.hypot(X - g.ax - g.dx * t, Z - g.az - g.dz * t) < 3; }))) continue;
      pick(kinds)(x, z); n++;
    }
  }
  let spawn = null, PF = {}; const pieces = [];   // PF: datos que una pieza deja para las calles (exitAt: punto al que alinear el enlace de salida; noLinkOut: sin enlace)
  const place = (zone, c, yin, yout, idx = -1, n = 0) => {
    seedAt('p' + c);
    const d = ((yout - yin + Math.PI * 3) % (Math.PI * 2)) - Math.PI, turn = Math.abs(d) > .5, sea = c[1] === -4, port = zone === 'puerto';
    if (sea) setT(c[0] * CELL, c[1] * CELL, 0, 1, 1, 0); else setT(c[0] * CELL, c[1] * CELL, yin, d < 0 ? -1 : 1, port ? 1 : K0, port ? 0 : JIT);
    const cx = c[0] * CELL, cz = c[1] * CELL; let entry;
    if (sea) entry = { x: cx + 14, z: cz + 8, yaw: -Math.PI / 2 }; else { const [x, z] = W(0, -30); entry = { x, z, yaw: yin }; }   // barcos: en cubierta, carril libre
    let pc = (ASSIGN[zone] || {})[c.join(',')]; const t = turn ? 'T' : 'S';
    if (!pc || pc.t !== t) pc = zone === 'centro' ? ROT[t][rot[t]++ % ROT[t].length] : turn ? P.piramide : P.hueco;
    if (!sea) { floorBlob(FLOOR[zone], zone); K = .82; arrow(0, -30, 0); if (turn) arrow(30, 0, Math.PI / 2); else arrow(0, 30, 0); K = port ? 1 : K0; }
    const b0 = boxes.length, s0 = surfs.length, r0 = rails.length; PF = {};
    pc.f(); if (PF.entry) entry = PF.entry;   // la pieza puede poner su salida en otro sitio (delante de su primera rampa)
    if (!sea && !pc.noScatter) scatter(zone, turn, b0, s0, r0);
    pieces.push({ ...PF, zone, idx, n, cell: c, cx, cz, yin, yout, din: [Math.sin(yin), Math.cos(yin)], dout: [Math.sin(yout), Math.cos(yout)], entry, sea, r0, r1: rails.length });
    if (!spawn) { const [x, z] = W(0, -30); spawn = { x, z, yaw: yin }; }
  };
  for (const [zone, cir] of Object.entries(CIRCUITS)) {
    if (zone === 'spurs') continue;
    const cs = cir.cells, n = cs.length;
    cs.forEach((c, k) => {
      const prev = k > 0 ? cs[k - 1] : cir.closed ? cs[n - 1] : cir.prev, next = k < n - 1 ? cs[k + 1] : cir.closed ? cs[0] : cir.next;
      const yin = prev ? yawOf(prev, c) : yawOf(c, next), yout = next ? yawOf(c, next) : yin;
      place(zone, c, yin, yout, k, n);
    });
  }
  CIRCUITS.spurs.cells.forEach((c, k) => { const y = yawOf(c, CIRCUITS.spurs.to[k]); place('centro', c, y, y); });

  // ===================== CALLES =====================
  // Entre pieza y pieza hay 28 m de calle; antes era suelo plano que cobraba el combo. Ahora:
  //  - cada paso del circuito (pieza → siguiente) lleva un enlace: funbox, barra-puente o salto; si el paso cruza el carril del tráfico, salto por encima
  //  - las calles sin paso llevan barras largas DOBLES a lo largo (pasan por encima de los cruces y siguen varias manzanas). Cada una se corta en
  //    tramos alternos: para no perder el grind hay que saltar a la paralela (TRANSFER). O, en tramos sueltos, mobiliario: escalera con
  //    barandillas, banco-bordillo, quiosco o coche aparcado con trampolín
  function lk0(a, b) { return (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])) ? a + '|' + b : b + '|' + a; }
  const pieceOf = c => pieces.find(p => p.cell[0] === c[0] && p.cell[1] === c[1]);
  // canal del puerto con puente levadizo (calle x = -40, del muelle hacia el norte); el paso del circuito que lo cruza no lleva enlace: lo cruza el puente
  seedAt('canal');
  const CANAL = { x0: -48, x1: -32, z0: -283, z1: -214, bz: -240, bw: 10, skip: lk0([-1, -3], [0, -3]) };
  anchors.push({ type: 'canal', ...CANAL });
  const RES = [[CANAL.x0 - 4, CANAL.z0, CANAL.x1 + 4, CANAL.z1 + 2]];   // rectángulos reservados (las calles no ponen nada ahí)
  setT(0, 0, 0, 1, 1, 0);
  for (const x of [CANAL.x0 - .8, CANAL.x1 + .8]) for (const [a, b] of [[-279, CANAL.bz - CANAL.bw / 2 - 3], [CANAL.bz + CANAL.bw / 2 + 3, -217]]) rail([[x, a, 1], [x, b, 1]], false, true);   // barras en las orillas (cortadas en el puente)
  for (const x of [CANAL.x0 - .3, CANAL.x1 + .3]) B.box(.6, .25, CANAL.z1 - CANAL.z0, 0x6a6e76, x, .12, (CANAL.z0 + CANAL.z1) / 2, 0, false);   // bordillo del canal
  B.box(CANAL.x1 - CANAL.x0 + 1.2, .25, .6, 0x6a6e76, (CANAL.x0 + CANAL.x1) / 2, .12, CANAL.z1 + .3, 0, false);
  const laneNear = (x, z, m = 3.6) => LANES.some(({ h }) => (Math.abs(Math.abs(x) - h) < m && Math.abs(z) <= h + m) || (Math.abs(Math.abs(z) - h) < m && Math.abs(x) <= h + m));
  // ¿choca un rectángulo (centro, giro, medias medidas lateral/longitudinal) con algo ya construido, con el carril del tráfico o con el borde?
  function footBusy(cx, cz, rho, hw, hl, pad = .8) {
    const c = Math.cos(rho), s = Math.sin(rho), ex = Math.abs(c) * hw + Math.abs(s) * hl + 3, ez = Math.abs(s) * hw + Math.abs(c) * hl + 3;
    const x0 = cx - ex, x1 = cx + ex, z0 = cz - ez, z1 = cz + ez;
    const Bx = boxes.filter(b => b.x + b.hw > x0 && b.x - b.hw < x1 && b.z + b.hd > z0 && b.z - b.hd < z1);
    const Sx = surfs.filter(q => { const qx = q.x + q.s * q.end, qz = q.z + q.c * q.end, r = q.w / 2 + 1; return Math.max(q.x, qx) + r > x0 && Math.min(q.x, qx) - r < x1 && Math.max(q.z, qz) + r > z0 && Math.min(q.z, qz) - r < z1; });
    const Rx = rails.filter(r => r.maxx > x0 && r.minx < x1 && r.maxz > z0 && r.minz < z1);
    const Ox = list.filter(o => o.x > x0 - 2 && o.x < x1 + 2 && o.z > z0 - 2 && o.z < z1 + 2), Cx = cones.filter(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1);
    for (let u = -hw; u <= hw + 1e-6; u += Math.min(1.5, hw || 1.5)) for (let v = -hl; v <= hl + 1e-6; v += 1.5) {
      const X = cx + u * c + v * s, Z = cz - u * s + v * c;
      if (laneNear(X, Z) || Math.abs(X) > 266 || Math.abs(Z) > 266 || RES.some(([a, b, c2, d]) => X > a && X < c2 && Z > b && Z < d)) return true;
      for (const b of Bx) if (Math.abs(X - b.x) < b.hw + pad && Math.abs(Z - b.z) < b.hd + pad) return true;
      for (const q of Sx) { const dx = X - q.x, dz = Z - q.z, uu = dx * q.s + dz * q.c, vv = dx * q.c - dz * q.s; if (uu > -pad && uu < q.end + pad && Math.abs(vv) < q.w / 2 + pad) return true; }
      for (const r of Rx) for (const g of r.segs) { const t = clamp((X - g.ax) * g.dx + (Z - g.az) * g.dz, 0, g.len); if (Math.hypot(X - g.ax - g.dx * t, Z - g.az - g.dz * t) < 1.2 + pad) return true; }
      for (const o of Ox) if (Math.hypot(X - o.x, Z - o.z) < o.r + pad) return true;
      for (const [x, z] of Cx) if (Math.hypot(X - x, Z - z) < 1 + pad) return true;
    }
    return false;
  }
  // pasos del circuito entre celdas vecinas de tierra (los barcos van por cable)
  const links = new Map(), lk = lk0;
  const addLink = (a, b) => { if (!a || !b || a[1] < -3 || b[1] < -3 || Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) return; links.set(lk(a, b), { from: a, to: b }); };
  for (const [zone, cir] of Object.entries(CIRCUITS)) { if (zone === 'spurs') continue; const cs = cir.cells; cs.forEach((c, k) => addLink(c, k < cs.length - 1 ? cs[k + 1] : cir.closed ? cs[0] : cir.next)); }
  CIRCUITS.spurs.cells.forEach((c, k) => addLink(c, CIRCUITS.spurs.to[k]));
  // enlaces (marco local: +z = hacia la pieza siguiente, en metros reales)
  const LINK = {
    funbox: { hw: 4, hl: 12, f() { ramp(0, -12, 0, 7, 5, 1.8, 0, GR, false); platform(0, 0, 7, 14, 1.8); ramp(0, 12, Math.PI, 7, 5, 1.8, 0, GR, false); rail([[2.9, -6.5, 2.8], [2.9, 6.5, 2.8]]); } },
    puente: { hw: 1, hl: 13, f() { rail([[0, -13, 1.2], [0, -6, 1.7], [0, 6, 1.7], [0, 13, 1.2]]); } },
    salto: { hw: 4, hl: 12, f() { ramp(0, -12, 0, 7, 6, 2.2); ramp(0, 12, Math.PI, 8, 7, 2.2, 0, GR, false); } },
  };
  function linkConn({ from, to }) {
    seedAt('l' + lk(from, to));
    const mx = (from[0] + to[0]) / 2 * CELL, mz = (from[1] + to[1]) / 2 * CELL, rho = Math.atan2(to[0] - from[0], to[1] - from[1]), c = Math.cos(rho), s = Math.sin(rho);
    if (pieceOf(from).noLinkOut) return;
    const hint = pieceOf(from).exitAt, e = pieceOf(to).entry, [px, pz] = hint || [e.x, e.z], lat = clamp((px - mx) * c - (pz - mz) * s, hint ? -9 : -5, hint ? 9 : 5);   // alineado con la entrada siguiente (o con la barra de salida de la pieza)
    const at = (u, v) => [mx + u * c + v * s, mz - u * s + v * c];   // (lateral, a lo largo) → mundo
    let l0 = null, l1 = null; for (let v = -24; v <= 24; v += .5) { const [x, z] = at(lat, v); if (laneNear(x, z)) { if (l0 === null) l0 = v; l1 = v; } }
    if (l0 !== null) {   // cruza el carril: trampolín antes y rampa de caída después, a un lado de la línea de la marcha
      const H = l1 - l0 > 10 ? 3.2 : 2.4, L1 = 7, L2 = 8;
      for (const o of hint ? [0, 1.5, -1.5, 5, -5] : [5, -5, 9, -9]) {
        const [ax, az] = at(lat + o, l0 - .5 - L1 / 2), [bx, bz] = at(lat + o, l1 + .5 + L2 / 2);
        if (footBusy(ax, az, rho, 4, L1 / 2) || footBusy(bx, bz, rho, 4, L2 / 2)) continue;
        const [ox, oz] = at(lat + o, 0); setT(ox, oz, rho, 1, 1, 0); ramp(0, l0 - .5 - L1, 0, 7, L1, H); ramp(0, l1 + .5 + L2, Math.PI, 7, L2, H, 0, GR, false); return;
      }
      return;
    }
    const start = pieceOf(to).idx === 0;   // el paso que llega a la salida de una zona siempre es una barra-puente (sitio fijo, no al azar)
    const lkd = pieceOf(from).linkKind, opts = hint ? (lkd ? [[lkd, 0], [lkd, 1.5], [lkd, -1.5]] : [['salto', 0], ['funbox', 0], ['salto', 4], ['salto', -4]]) : start ? [['puente', 0], ['puente', 2.6], ['puente', -2.6], ['funbox', 0], ['salto', 5], ['salto', -5]] : [['funbox', 0], ['puente', 2.6], ['salto', 5], ['puente', -2.6], ['salto', -5]], k0 = hint || start ? 0 : Math.random() * opts.length | 0;
    for (let k = 0; k < opts.length; k++) {
      const [name, off] = opts[(k0 + k) % opts.length], E = LINK[name], [ox, oz] = at(lat + off, 0);
      if (footBusy(ox, oz, rho, E.hw, E.hl)) continue;
      setT(ox, oz, rho, 1, 1, 0); E.f();
      if (hint && name === 'salto') { const [x, z] = W(0, -6 + 7.7); anchors.push({ type: 'bigsign', x, z, y: 2.2 + 1.8, yaw: rho, col: 3 }); }   // salto alineado con una barra de salida: cartel gigante
      return;
    }
  }
  // mobiliario de un tramo suelto (marco local: +z a lo largo de la calle)
  const ALONG = {
    escalera: { hw: 3.5, hl: 18, f() { ramp(0, -18, 0, 5, 7, 1.8, 0, GR, false); platform(0, -6, 6, 10, 1.8); ramp(0, 8, Math.PI, 6, 9, 1.8, 0, [0xc4c4cc, 0x9a9aa4], false); for (const x of [-2.4, 2.4]) rail([[x, -1.5, 2.8], [x, 8, 1]]); } },
    banco: { hw: 1.5, hl: 8, f() {
      solid(1.2, .55, 14, 0x8a8a94, 0, 0, 0, true, true);
      decoR(1.36, .16, 14.16, 0x626672, 0, .08, 0, 0, false);                                      // zócalo
      decoR(1.05, .1, 13.4, 0x9a6842, 0, .58, 0, 0, false);                                        // tablones de madera
      for (const z of [-6, -2, 2, 6]) decoR(1.26, .22, .22, 0x2c2e38, 0, .56, z, 0, false);        // apoyabrazos metálicos
      rail([[0, -7, 1], [0, 7, 1]]);
    } },
    quiosco: { hw: 2.5, hl: 12, f() {
      ramp(0, -12, 0, 4, 6, 3, 0, GR, false);
      solid(4, 3, 10, 0x4c6278, 0, -1, 0, true, true);
      decoR(4.14, .45, 10.14, 0x344252, 0, .22, -1, 0, false);                                     // zócalo
      decoR(4.12, 1.25, 7.6, 0x283e58, 0, 1.85, -1, 0, false);                                     // mostrador acristalado
      decoR(4.16, .18, 7.8, 0xe8e2d6, 0, 1.2, -1, 0, false);                                       // repisa
      const [KX, KZ] = W(0, -1); WB.box(4.18, 1.05, 7.2, 0xffe6a0, KX, 1.85, KZ, T.rho, false, true);   // luz cálida de noche
      decoR(4.45, .36, 10.35, 0xd83a4a, 0, 3.05, -1, 0, false);                                    // toldo rojo
      for (const z of [-4.6, -2.2, .2, 2.6]) decoR(4.52, .38, 1.1, 0xf4f4ec, 0, 3.05, z, 0, false);   // rayas blancas del toldo
      rail([[1.6, -5, 3.9], [1.6, 3.5, 3.9]]);
    } },
    coche: { hw: 3, hl: 9, f() {
      ramp(0, -9, 0, 5, 5, 1.6);
      const cc = pick(CONT);
      solid(2.1, 1.4, 4.4, cc, 0, 3);
      decoR(1.9, .55, 2.2, 0x283e5e, 0, 1.65, 2.6, 0, false);
      decoR(1.5, .12, 2.0, shade(cc, 1.12), 0, 1.96, 2.6, 0, false);
      for (const sx of [-1.02, 1.02]) for (const sz of [-1.35, 1.35]) decoR(.28, .65, .65, 0x1a1a24, sx, .35, 3 + sz, 0, false);
      decoR(1.6, .22, .12, 0xfff0b8, 0, .85, 5.24, 0, false, true);
      decoR(1.6, .22, .12, 0xd83a4a, 0, .85, .76, 0, false, true);
    } },
  };
  const PAIRS = [[-2.25, 2.25], [4, 8.5], [-8.5, -4], [7, 11.5], [-11.5, -7]];   // desplazamientos laterales de las dos barras paralelas
  const lines = [];
  for (let i = -3; i <= 2; i++) lines.push({ vert: true, C: i * CELL + 40, segs: [-3, -2, -1, 0, 1, 2, 3].map(j => ({ a: [i, j], b: [i + 1, j], S: j * CELL })) });
  for (let j = -3; j <= 2; j++) lines.push({ vert: false, C: j * CELL + 40, segs: [-3, -2, -1, 0, 1, 2, 3].map(i => ({ a: [i, j], b: [i, j + 1], S: i * CELL })) });
  // monorraíl: viga a 5,5 m sobre las calles de ±127 (fuera del carril del tráfico), pilares que no tapan los pasos y dos estaciones elevadas
  const TRACK = ringPath(127, 1, 12), TRK_H = 5.5;
  const TRK_A = { type: 'train', h: TRK_H }; anchors.push(TRK_A);
  {
    seedAt('trk');
    setT(0, 0, 0, 1, 1, 0);
    const nearLink = (x, z) => [...links.values()].some(({ from, to }) => { const mx = (from[0] + to[0]) / 2 * CELL, mz = (from[1] + to[1]) / 2 * CELL, dx = to[0] - from[0], dz = to[1] - from[1], a = (x - mx) * dx + (z - mz) * dz, l = Math.abs((x - mx) * dz - (z - mz) * dx); return Math.abs(a) < 30 && l < 8; });
    for (const g of TRACK.segs) B.box(1.6, .7, g.len + .3, 0x3a3a46, g.ax + g.dx * g.len / 2, TRK_H - .35, g.az + g.dz * g.len / 2, Math.atan2(g.dx, g.dz));
    // la propia vía es una barra cerrada (sin postes: ya la sostienen los pilares); si el tren te alcanza en ella, te lanza por encima
    railPath(TRACK.segs.map(g => [g.ax, g.az, TRK_H + .1]), true, true); TRK_A.rail = rails[rails.length - 1]; TRK_A.rail.metal = true;
    for (let s0 = 6; s0 < TRACK.len; s0 += 16) {
      const p = pathAt(TRACK, s0); if (nearLink(p.x, p.z)) continue;
      boxes.push({ x: p.x, z: p.z, hw: .45, hd: .45, h: TRK_H - .7, floor: false }); B.box(.9, TRK_H - .7, .9, 0x5a5e66, p.x, (TRK_H - .7) / 2, p.z);
    }
    for (const sx of [1, -1]) {   // estaciones: andén a 7,5 m junto a la vía (desde ahí se salta al techo del tren) y rampa de subida
      const x = sx * 123, hP = 7.5;
      if (footBusy(x, -5, 0, 2.5, 22)) continue;
      setT(x, 0, 0, 1, 1, 0); platform(0, 6, 4, 20, hP); ramp(0, -26, 0, 4, 22, hP, 0, GR, false);   // la rampa acaba justo en el borde del andén (z = -4)
      decoR(.3, 2.6, 20, 0xd83a4a, -sx * 1.8, hP + 1.3, 6, 0, false); decoR(4.2, .3, 20.2, 0xf2c230, 0, hP + 2.7, 6, 0, false);   // marquesina
    }
  }
  for (const g of links.values()) if (lk(g.from, g.to) !== CANAL.skip) linkConn(g);
  const railPts = (P, o, a, b, h) => { const pts = []; for (let s = a; s < b; s += 3) pts.push([...P(o, s), h(s)]); pts.push([...P(o, b), h(b)]); return pts; };
  function longRails(ln, P, k0, k1, pr) {   // barras dobles de varias manzanas: suben a 3,7 m sobre cada cruce (se pasa por debajo)
    setT(0, 0, 0, 1, 1, 0);
    const S0 = ln.segs[k0].S - 22, S1 = ln.segs[k1].S + 22, I = []; for (let k = k0; k < k1; k++) I.push(ln.segs[k].S + 40);
    const h = s => { let v = 1.3 + .3 * Math.sin(s / 9); for (const c of I) { const t = clamp((22 - Math.abs(s - c)) / 7, 0, 1); v += (3.7 - v) * t * t * (3 - 2 * t); } return v; };
    pr.forEach((o, w) => {
      const gaps = []; for (let k = k0; k <= k1; k++) if ((k - k0) % 2 === (w ? 0 : 1)) gaps.push([ln.segs[k].S - 5, ln.segs[k].S + 5]);   // cortes alternos: una sigue donde la otra se acaba
      let a = S0;
      for (const [g0, g1] of [...gaps, [S1, S1]]) { if (g0 - a > 6) rail(railPts(P, o, a, g0, h), true, true).metal = true; a = g1; }
      for (let s = S0 + 1; s < S1; s += 4) { if (I.some(c => Math.abs(s - c) < 15) || gaps.some(([g0, g1]) => s > g0 - .5 && s < g1 + .5)) continue; const [x, z] = P(o, s), hh = h(s); B.box(.16, hh, .16, 0x4a4a56, x, hh / 2, z); }   // postes solo en la acera: los cruces quedan libres
    });
  }
  function single(ln, P, rho, g, pairs) {
    if (pairs.length && Math.random() < .5) {   // barras dobles cortas escalonadas: la primera acaba donde la otra ya va por la mitad
      setT(0, 0, 0, 1, 1, 0); const [o1, o2] = Math.random() < .5 ? pairs[0] : [...pairs[0]].reverse(), h = s => 1.3 + .3 * Math.sin(s / 6);
      rail(railPts(P, o1, g.S - 22, g.S + 6, h), false, true); rail(railPts(P, o2, g.S - 6, g.S + 22, h), false, true); return;
    }
    const names = Object.keys(ALONG), k0 = Math.random() * names.length | 0;
    for (let k = 0; k < names.length; k++) {
      const E = ALONG[names[(k0 + k) % names.length]];
      for (const o of [0, 4, -4, 7, -7, 10, -10]) { const [x, z] = P(o, g.S); if (footBusy(x, z, rho, E.hw, E.hl)) continue; setT(x, z, rho + (Math.random() < .5 ? Math.PI : 0), 1, 1, 0); E.f(); return; }
    }
  }
  for (const ln of lines) {
    const rho = ln.vert ? 0 : Math.PI / 2, P = (o, s) => ln.vert ? [ln.C + o, s] : [s, ln.C + o];
    const free = ln.segs.map(g => links.has(lk(g.a, g.b)) ? null : PAIRS.filter(pr => pr.every(o => { const [x, z] = P(o, g.S); return !footBusy(x, z, rho, .6, 23); })));
    const crossFree = (k, pr) => pr.every(o => { const [x, z] = P(o, ln.segs[k].S + 40); return !footBusy(x, z, rho, .6, 17); });
    for (let k = 0; k < ln.segs.length;) {
      if (!free[k]) { k++; continue; }
      seedAt('c' + (ln.vert ? 'v' : 'h') + ln.C + ':' + k);
      let best = { pr: null, e: k };
      for (const pr of free[k]) { let e = k; while (e + 1 < ln.segs.length && e - k < 3 && free[e + 1] && free[e + 1].includes(pr) && crossFree(e, pr)) e++; if (!best.pr || e > best.e) best = { pr, e }; }
      if (best.e > k) longRails(ln, P, k, best.e, best.pr); else single(ln, P, rho, ln.segs[k], free[k]);
      k = best.e + 1;
    }
  }
  // cables entre barcos y con tierra (excepción a la regla del margen: cruzan el agua). Mundo: barcos a lo largo de x, cubierta a 10,5 m.
  seedAt('cables');
  setT(0, 0, 0, 1, 1, 0);
  const cable = pts => rail(pts, true, true), kick = (x, z, yaw) => ramp(x, z, yaw, 5, 5, 1.2, 10.5, [0xe8ecf0, 0xc8ccd0]);
  cable([[162.5, -238, 11.8], [170, -238, 19], [176, -246, 20], [178, -258, 20.4], [178, -290, 18], [178, -300, 15], [177, -306, 13.4], [174, -310.5, 12.5], [170, -312, 12.1], [165, -312, 12]]);   // acaba mirando al oeste, hacia el salto   // embarque → barco A
  for (const x of [160, 80, 0, -80]) { kick(x - 14, -312, -Math.PI / 2); cable([[x - 21, -312, 12.4], [x - 40, -312, 16.5], [x - 58, -312, 12.2]]); }   // barco → barco (hacia el oeste)
  kick(-158, -312, -Math.PI / 2); cable([[-165, -312, 12.4], [-172, -311, 13.5], [-177, -307, 14.5], [-179, -300, 15], [-180, -284, 13], [-181, -268, 8], [-181, -262, 5.5], [-180, -254, 3.5], [-177, -248, 2.2], [-172, -244.5, 1.5], [-168, -243, 1.3]]);   // último barco → tierra: acaba mirando al este, hacia el funbox de la salida
  // carril sur de los barcos (z = -330, lado contrario al de siempre): cada salto tiene dos cables y eliges izquierda o derecha
  const kickS = (x, z) => ramp(x, z, -Math.PI / 2, 3.4, 5, 1.2, 10.5, [0xe8ecf0, 0xc8ccd0]);
  cable([[162.5, -242, 11.8], [170, -242, 19], [182, -250, 20], [186, -262, 20.4], [186, -300, 20], [184, -318, 15], [180, -326, 12.6], [176, -330, 12]]);   // embarque → barco A (sur)
  for (const x of [160, 80, 0]) { kickS(x - 14, -330); cable([[x - 21, -330, 12.4], [x - 40, -330, 16.5], [x - 58, -330, 12.2]]); }
  cable([[-104, -326, 16.2], [-120, -327, 17.5], [-138, -330, 12.2]]);   // ferry: desde el salto de su cubierta alta
  kickS(-158, -330); cable([[-165, -330, 12.4], [-172, -330, 13.5], [-180, -326, 14.5], [-186, -318, 15], [-187, -300, 15], [-188, -284, 13], [-188, -268, 8], [-188, -256, 5], [-186, -246, 3], [-181, -239, 1.8], [-174, -237, 1.3]]);   // último barco → tierra (sur), también hacia el funbox
  // aparcamientos de clase: uno por clase del taller, en un tramo libre de calle de su zona (después de todo lo demás y con semilla propia: no mueve nada).
  // Suelo con plazas, trampolín para saltar por encima de los coches y poste con el color de la clase; los coches los pone game.js (anchor 'parking').
  seedAt('aparc');
  {
    const LOTS = [['clasico', 'centro', 0xf2c230, [120, 40]], ['truck', 'poligono', 0x8a6a3a, [200, 200]], ['rally', 'parque', 0x5ad06a, [40, -40]], ['deportivo', 'centro', 0xff3a8a, [-120, 120]], ['rarezas', 'puerto', 0x8ad8f0, [0, -200]]];
    const used = [];
    for (const [cls, zone, col, [px, pz]] of LOTS) {
      const cand = [];
      for (const ln of lines) for (const g of ln.segs) for (const t of [-24, -12, 0, 12, 24]) for (const o of [0, 6, -6, 10, -10]) {
        const x = ln.vert ? ln.C + o : g.S + t, z = ln.vert ? g.S + t : ln.C + o;
        if (districtOf(x, z) !== zone || used.some(([a, b]) => Math.hypot(a - x, b - z) < 60)) continue;
        cand.push([Math.hypot(x - px, z - pz), x, z, ln.vert ? 0 : Math.PI / 2]);
      }
      cand.sort((a, b) => a[0] - b[0]);
      const hit = cand.find(([, x, z, rho]) => !footBusy(x, z, rho, 5.5, 12));
      if (!hit) continue;
      const [, x, z, rho] = hit; used.push([x, z]);
      setT(x, z, rho, 1, 1, 0);
      decoR(11, .04, 22, 0x3a3a46, 0, .03, 1, 0, false);   // asfalto del aparcamiento
      for (const v of [-5.2, -1.6, 2, 5.6, 9.2]) decoR(10, .05, .2, 0xf4f4ec, 0, .05, v, 0, false);   // rayas de las plazas
      ramp(0, -12, 0, 5, 5, 1.6);   // trampolín: salta por encima de la fila de coches
      decoR(.3, 4, .3, 0x3a3a46, 5, 2, -9); decoR(2.4, 1.4, .3, col, 4.2, 4.2, -9, 0, true, true);   // poste con el color de la clase
      const spots = [-3.4, .2, 3.8, 7.4].map(v => W(0, v));
      anchors.push({ type: 'parking', cls, x, z, rho, col, spots });
    }
  }
  // pasos de cebra en cruces y tapas de alcantarilla (decorado rasante sin colisión ni azar)
  {
    const inCanal = (x, z) => x > CANAL.x0 - 3 && x < CANAL.x1 + 3 && z > CANAL.z0 - 2 && z < CANAL.z1 + 4;
    const Cs = [-200, -120, -40, 40, 120, 200];
    for (const cx of Cs) for (const cz of Cs) {
      if (inCanal(cx, cz)) continue;
      // pasos de cebra en los 4 accesos del cruce (solo en suelo libre, sobre asfalto o calzada)
      for (const s of [-1, 1]) {
        const yZ = 0.072;
        if (!inCanal(cx, cz + s * 12.5)) {
          for (let k = -3; k <= 3; k++) B.box(.82, .012, 2.7, 0xf0f0ea, cx + k * 2.1, yZ, cz + s * 12.5, 0, false);
        }
        if (!inCanal(cx + s * 12.5, cz)) {
          for (let k = -3; k <= 3; k++) B.box(2.7, .012, .82, 0xf0f0ea, cx + s * 12.5, yZ, cz + k * 2.1, 0, false);
        }
      }
      // tapa de alcantarilla metálica en el centro del cruce
      B.box(1.5, .016, 1.5, 0x464a56, cx, .024, cz, 0, false);
      B.box(1.05, .02, 1.05, 0x5c606e, cx, .026, cz, Math.PI / 4, false);
    }
  }
  // muelle, bolardos de amarre, defensas de goma, boyas de canal y mar animado estilo toon
  B.box(560, .05, 18, 0x9aa0a4, 0, .02, -273, 0, false);
  B.box(560, .06, 2.4, 0x7e848a, 0, .03, -281.4, 0, false);                                        // franja borde del muelle
  for (let k = -270; k < 270; k += 4) B.box(2, .4, .5, (k / 4) % 2 ? 0x1a1a24 : 0xe8c870, k, .2, -282.8, 0, false);
  for (let k = -256; k <= 256; k += 24) {
    if (k > CANAL.x0 - 4 && k < CANAL.x1 + 4) continue;
    B.box(.65, .75, .65, 0x2c303a, k, .38, -281.5, 0, true);                                       // bolardo de amarre
    B.box(.82, .18, .82, 0xe8c870, k, .76, -281.5, 0, false);
    B.box(1.8, .55, .36, 0x1e2028, k + 8, .22, -283.1, 0, false);                                  // defensa de goma
  }
  // boyas de canal en el puerto (rojas y verdes con luz en la punta)
  for (const [bx, bz, bc] of [[-210, -296, 0xd83a4a], [210, -296, 0x2ea86a], [-220, -345, 0x2ea86a], [220, -345, 0xd83a4a], [-40, -290, 0x2ea86a], [-24, -290, 0xd83a4a]]) {
    B.box(1.9, .6, 1.9, bc, bx, .3, bz, .4, true);
    B.box(1.1, 1.4, 1.1, 0xf4f4ec, bx, 1.2, bz, .4, true);
    B.box(.42, .42, .42, bc, bx, 2.15, bz, 0, false, true);
  }
  const waterU = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color(0x1f5f92) },
    uMid: { value: new THREE.Color(0x2f7eb2) },
    uLight: { value: new THREE.Color(0x52a6d4) },
    uFoam: { value: new THREE.Color(0xdaf2ff) },
    uFogColor: { value: new THREE.Color(0xbfe6f4) },
    uFogNear: { value: 150 },
    uFogFar: { value: 700 },
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterU,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime, uFogNear, uFogFar; uniform vec3 uDeep, uMid, uLight, uFoam, uFogColor; varying vec3 vW;
      void main(){
        vec2 p = vW.xz * .065;
        float w1 = sin(p.x * 1.4 + uTime * .9 + sin(p.y * 1.1 - uTime * .5) * .9);
        float w2 = cos(p.y * 1.8 - uTime * 1.15 + sin(p.x * .9 + uTime * .4) * .7);
        float h = (w1 + w2) * .5;
        vec3 col = h > .42 ? uLight : h > -.22 ? uMid : uDeep;
        // destello de crestas escalonadas estilo anime
        float glint = step(.78, sin(p.x * 2.9 - p.y * 1.7 + uTime * 1.6) * cos(p.y * 2.3 + uTime * 1.1));
        col = mix(col, uFoam, glint * .38);
        // espuma viva junto al borde del muelle (z ≈ -283)
        float shore = abs(vW.z + 283.2);
        float f1 = 1. - smoothstep(.2, 2.8 + sin(vW.x * .16 + uTime * 2.2) * .9, shore);
        float f2 = step(.68, sin(shore * 2.2 - uTime * 2.8 + sin(vW.x * .12) * 2.)) * (1. - smoothstep(2.5, 9., shore));
        col = mix(col, uFoam, clamp(f1 * .85 + f2 * .45, 0., 1.));
        float d = length(cameraPosition - vW);
        float fog = clamp((d - uFogNear) / max(1., uFogFar - uFogNear), 0., 1.);
        gl_FragColor = vec4(mix(col, uFogColor, fog), 1.);
      }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2240, 820), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.set(0, .14, -283 - 410); water.userData.u = waterU; scene.add(water);

  for (const m of B.statMeshes(M)) world.add(m);
  const win = new THREE.Mesh(Batch.geo(WB.g), M.win); win.visible = false; world.add(win);
  const brkApi = makeBrkApi(BR, list, M, world);
  return { M, brk: brkApi, stat: B, anchors, cones, spawn, pieces, win, water };
}

// ---------- tráfico ligero: coches lentos que rodean la ciudad, se paran ante el jugador y la grúa sirve de rampa ----------
export function ringPath(h, dir, R = 9) {   // cuadrado de lado 2h con esquinas redondeadas, en sentido dir
  const pts = [];
  for (const [cx, cz, a0] of [[h - R, h - R, 0], [-(h - R), h - R, Math.PI / 2], [-(h - R), -(h - R), Math.PI], [h - R, -(h - R), Math.PI * 1.5]])
    for (let k = 0; k <= 6; k++) { const a = a0 + k / 6 * Math.PI / 2; pts.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
  if (dir < 0) pts.reverse(); pts.push(pts[0]);
  const segs = []; let s0 = 0;
  for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az); segs.push({ ax, az, dx: (bx - ax) / len, dz: (bz - az) / len, len, s0 }); s0 += len; }
  return { segs, len: s0 };
}
export function pathAt(p, s) { s = ((s % p.len) + p.len) % p.len; let g = p.segs[0]; for (const q of p.segs) { if (s >= q.s0) g = q; else break; } const t = s - g.s0; return { x: g.ax + g.dx * t, z: g.az + g.dz * t, yaw: Math.atan2(g.dx, g.dz) }; }

function carModel(type, c) {   // modelos de coche a lo largo de +z, con el suelo en y=0
  const B = new Batch(), W = 0x1a1a24, GL = 0x263a58;
  const wheels = (L, w) => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      B.box(.52, .84, .84, W, a * w / 2, .42, b * (L / 2 - .9));
      B.box(.56, .42, .42, 0xc8ccd6, a * w / 2, .42, b * (L / 2 - .9), 0, false);   // llanta
    }
  };
  if (type === 'rail') {   // góndola larga con una barra de grind amarilla encima: grind en marcha
    const L = 15, RH = 2.6;
    B.box(2.4, 2.2, 2.6, c, 0, 1.4, L / 2 - 1.4);
    B.box(2.5, .28, 2.75, 0x2a2c38, 0, .42, L / 2 - 1.4, 0, false);                // paragolpes
    B.box(2.44, .75, 1.05, GL, 0, 1.92, L / 2 - .5, 0, false);
    B.box(.55, .6, 1.08, 0x7ac4e4, -.5, 1.95, L / 2 - .5, 0, false);               // reflejo parabrisas
    B.box(2.5, .14, .45, shade(c, .75), 0, 2.42, L / 2 - .15, 0, false);           // visera
    B.box(1.5, .52, .12, 0x3a3e4c, 0, 1.0, L / 2 - .07, 0, false);                 // parrilla
    B.box(.5, .25, .1, 0xfff2c0, -.8, .8, L / 2 - .06, 0, false, true); B.box(.5, .25, .1, 0xfff2c0, .8, .8, L / 2 - .06, 0, false, true);
    B.box(.48, .22, .1, 0xff3040, -.9, .9, -L / 2 + .06, 0, false, true); B.box(.48, .22, .1, 0xff3040, .9, .9, -L / 2 + .06, 0, false, true);
    B.box(2.5, .5, L - 3, 0x3a3a46, 0, .9, -1.4); B.box(2.6, .2, L - 3, c, 0, 1.25, -1.4, 0, false);
    for (let z = -L / 2 + .6; z < L / 2 - 2.6; z += 2.4) B.box(.22, RH - 1.3, .22, 0x2a2a36, 0, (RH + 1.3) / 2, z);
    B.box(.26, .26, L - 2.4, 0xf2c230, 0, RH, -1.2); for (let z = -L / 2 + 1.5; z < L / 2 - 2.4; z += 4) B.box(.28, .27, .5, 0x2a2a36, 0, RH, z, 0, false);
    wheels(L, 2.5); return { B, L, w: 2.5, h: 1.4, rail: { a: -L / 2 + .2, b: L / 2 - 2.6, h: RH } };
  }
  // grúa portacoches: plataforma inclinada desde el suelo (detrás) hasta 2.6 m (delante): rampa en marcha
  B.box(2.4, 1.9, 2.4, c, 0, 1.25, 3.3);
  B.box(2.5, .28, 2.55, 0x2a2c38, 0, .42, 3.3, 0, false);
  B.box(2.44, .72, .95, GL, 0, 1.72, 4.1, 0, false);
  B.box(.5, .55, .98, 0x7ac4e4, -.5, 1.75, 4.1, 0, false);
  B.box(1.4, .45, .12, 0x3a3e4c, 0, .92, 4.5, 0, false);
  B.box(.5, .25, .1, 0xfff2c0, -.8, .8, 4.53, 0, false, true); B.box(.5, .25, .1, 0xfff2c0, .8, .8, 4.53, 0, false, true);
  B.box(.8, .3, 2.2, 0xffa020, 0, 2.35, 3.3, 0, false, true);   // rotativo
  B.box(1.6, .7, 6, 0x3a3a46, 0, .6, -.6);
  const RL = 6.5, RH = 3.2, len = Math.hypot(RH, RL);
  for (let k = 0; k < 7; k++) { const t = (k + .5) / 7; B.box(2.6, .25, len / 7 + .02, k % 2 ? 0xe8c870 : 0x2a2a36, 0, t * RH, -4.5 + t * RL, 0, true); }
  for (const a of [-1, 1]) B.box(.3, RH * .5, .3, 0x3a3a46, a * 1, RH * .25, 1.2);   // puntales
  B.box(2.8, .3, .4, 0xf2c230, 0, RH, -4.5 + RL, 0, false);
  wheels(9, 2.6); return { B, L: 9, w: 2.6, h: 1.2, ramp: { L: RL, H: RH, back: 4.5 } };
}

export function makeTraffic({ world, boxes, surfs, rails, M, blip, mkCar, seedAt }) {
  const cars = [], lanes = LANES.map(l => ({ ...l, p: ringPath(l.h, l.dir), cars: [] }));
  const cache = {};
  for (const ln of lanes) for (let k = 0; k < ln.n; k++) {
    const type = k % 2 ? 'tow' : 'rail', col = type === 'tow' ? 0xe8803a : pick([0x2e6ac8, 0xd83a4a, 0x3a8a4a, 0x8a3ab0]);   // solo vehículos con rampa o con barra
    const key = type + col; const md = cache[key] || (cache[key] = carModel(type, col));
    if (!md.meshes) md.meshes = md.B.meshes(M);
    const g = new THREE.Group(); for (const m of md.meshes) g.add(new THREE.Mesh(m.geometry, m.material));
    g.userData.dyn = true; world.add(g);
    const box = { x: 0, z: 0, hw: 1, hd: 1, h: md.h, floor: false, dyn: true }; boxes.push(box);
    let surf = null; if (md.ramp) { surf = { k: 'k', x: 0, z: 0, yaw: 0, w: md.w, L: md.ramp.L, H: md.ramp.H, b: 0, end: md.ramp.L, s: 0, c: 1, dyn: true }; surfs.push(surf); }
    const c0 = {}; let rail = null; if (md.rail) { const ln0 = md.rail.b - md.rail.a; rail = { segs: [{ ax: 0, az: 0, ah: md.rail.h, dx: 0, dz: 1, dh: 0, len: ln0, s0: 0 }], len: ln0, closed: false, minx: 0, maxx: 0, minz: 0, maxz: 0, moving: true, dyn: true }; rails.push(rail); c0.cab = { x: 0, z: 0, hw: 1.3, hd: 1.3, h: 2.5, floor: false, dyn: true }; boxes.push(c0.cab); }
    const c = { ...c0, g, md, box, surf, rail, ln, s: k / ln.n * ln.p.len + rnd(-8, 8), v: rnd(8, 10), vmax: rnd(8, 10.5), honk: 0 };
    cars.push(c); ln.cars.push(c);
  }
  if (mkCar) {   // coches de calle de las cinco clases entre los camiones (semilla propia; luego se sigue con la de antes, para no mover nada)
    const keep = Math.random; seedAt && seedAt('g:trafico-clases'); const md = { L: 4.8, w: 2.2, h: 1.5 };
    for (const ln of lanes) for (let k = 0; k < 2; k++) {
      const C = mkCar(), g = C.car; g.userData.dyn = true; world.add(g);
      const box = { x: 0, z: 0, hw: 1, hd: 1, h: md.h, floor: false, dyn: true }; boxes.push(box);
      const c = { g, C, md, box, surf: null, rail: null, ln, s: (k + .5) / 2 * ln.p.len + rnd(-6, 6), v: rnd(9, 11), vmax: rnd(9, 12), honk: 0 };
      cars.push(c); ln.cars.push(c);
    }
    Math.random = keep;
  }
  for (const ln of lanes) ln.cars.sort((a, b) => a.s - b.s);
  function update(dt, S) {
    for (const ln of lanes) for (let k = 0; k < ln.cars.length; k++) {
      const c = ln.cars[k], lead = ln.cars[(k + 1) % ln.cars.length], L = ln.p.len;
      if (c.fly) { flyStep(c, dt, S); continue; }
      const q = pathAt(ln.p, c.s), fx = Math.sin(q.yaw), fz = Math.cos(q.yaw);
      let tgt = c.vmax;
      // frena si el jugador está delante en su carril (o encima/al lado, para no atravesarlo)
      if (S && !S.grind) { const dx = S.x - q.x, dz = S.z - q.z, fwd = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx);
        if (S.y < c.md.h + 1.5 && lat < c.md.w / 2 + 1.6 && fwd > -c.md.L / 2 - 1 && fwd < c.md.L / 2 + 9) {
          if (c.C && fwd > 0) {   // coche de calle: se aparta hacia el lado contrario al tuyo y te pita con el claxon de su clase
            c.dodge = (dx * fz - dz * fx) > 0 ? -2.6 : 2.6; tgt = Math.min(tgt, 4);
            if (c.honk <= 0) { c.honk = 3; blip && blip(q.x, q.z, c.C.cfg.clase); }
          } else { tgt = 0; if (fwd > 0 && c.honk <= 0 && Math.hypot(S.vx, S.vz) < 3) { c.honk = 4; blip && blip(q.x, q.z); } } } }
      if (c.C) { c.dodgeT = (c.dodgeT || 0) + dt; if (S && Math.hypot(S.x - q.x, S.z - q.z) < 14) c.dodgeT = 0; if (c.dodgeT > 1.5) c.dodge = 0; c.off = (c.off || 0) + ((c.dodge || 0) - (c.off || 0)) * Math.min(1, dt * 3); }
      c.honk -= dt;
      const gap = ((lead.s - c.s) % L + L) % L - (lead.md.L + c.md.L) / 2;
      if (lead !== c) tgt = Math.min(tgt, Math.max(0, (gap - 4) * .8));
      c.v += Math.max(-14 * dt, Math.min(4 * dt, tgt - c.v)); c.s = (c.s + c.v * dt) % L;
      const p = pathAt(ln.p, c.s + c.md.L * .2), yaw = Math.atan2(p.x - q.x, p.z - q.z) || q.yaw;   // suaviza el giro en las esquinas
      const ox = c.off ? Math.cos(yaw) * c.off : 0, oz = c.off ? -Math.sin(yaw) * c.off : 0;   // desvío lateral (solo los coches de calle)
      c.g.position.set(q.x + ox, 0, q.z + oz); c.g.rotation.y = yaw + (c.dodge ? -(c.dodge - c.off) * .12 : 0);
      if (c.C) for (const w of c.C.wheels) { w.sp.rotation.x += c.v * dt / .4; if (w.front) w.piv.rotation.y = 0; }
      const sx = Math.abs(Math.sin(yaw)) > .7071; c.box.x = q.x + ox; c.box.z = q.z + oz; c.box.hw = (sx ? c.md.L : c.md.w) / 2; c.box.hd = (sx ? c.md.w : c.md.L) / 2;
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
  // destrucción masiva: el vehículo sale volando dando vueltas, sin colisión, y a los 10 s vuelve a su carril (si no estás cerca)
  const parts = c => [c.box, c.cab, c.surf, c.rail].filter(Boolean);
  function smash(c, S) {
    if (c.fly) return false;
    c.fly = { vx: S.vx * .75 + rnd(-3, 3), vy: rnd(8, 12), vz: S.vz * .75 + rnd(-3, 3), rx: rnd(-6, 6), rz: rnd(-6, 6), t: 0 };
    for (const o of parts(c)) o.off = true; c.v = 0; return true;
  }
  function flyStep(c, dt, S) {
    const f = c.fly, g = c.g; f.t += dt;
    if (dt > 0) {
      f.vy -= 26 * dt; g.position.x += f.vx * dt; g.position.y = Math.max(0, g.position.y + f.vy * dt); g.position.z += f.vz * dt;
      if (g.position.y > 0) { g.rotation.x += f.rx * dt; g.rotation.z += f.rz * dt; } else { f.vx *= .9; f.vz *= .9; f.vy = Math.abs(f.vy) > 4 ? -f.vy * .3 : 0; f.rx *= .8; f.rz *= .8; }
    }
    if (f.t > 10 && (!S || Math.hypot(S.x - c.box.x, S.z - c.box.z) > 14)) { c.fly = null; g.position.y = 0; g.rotation.set(0, g.rotation.y, 0); for (const o of parts(c)) o.off = false; }
  }
  return { update, cars, smash };
}
