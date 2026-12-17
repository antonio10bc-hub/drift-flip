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
  const fx = { chimneys: [], furnaces: [], fountains: [], sakuras: [], screens: [], beacons: [], buoys: [], plazas: [], lighthouse: null, portFloods: [] };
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
  const shadow = (w, d, x, z, ry = 0) => decoR(w, .024, d, 0x4a4e5c, x, .026, z, ry, false);   // sombra de contacto en suelo
  // guirnalda de cable aéreo con farolillos japoneses (chochin) o banderines cruzando una calle
  const lanternLine = (x1, z1, x2, z2, yTop, sag, count, pennant = false) => {
    const [X1, Z1] = W(x1, z1), [X2, Z2] = W(x2, z2);
    const L = Math.hypot(X2 - X1, Z2 - Z1); if (L < 4) return;
    const yaw = Math.atan2(X2 - X1, Z2 - Z1), R = rngOf(X1 + X2, Z1 + Z2, yTop);
    const LCOLS = pennant ? [0xd83a4a, 0xf2c230, 0x3a8ae8, 0x5ad06a, 0xf4f4ec] : [0xe84852, 0xf6a83a, 0xfff0d4, 0xe84852, 0x42c8e8];
    const segs = Math.max(6, count + 1);
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs, tm = (t0 + t1) / 2;
      const ym = yTop - sag * 4 * tm * (1 - tm);
      B.box(.08, .08, L / segs + .12, 0x1e202c, X1 + (X2 - X1) * tm, ym, Z1 + (Z2 - Z1) * tm, yaw, false);
    }
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1), lx = X1 + (X2 - X1) * t, lz = Z1 + (Z2 - Z1) * t, ly = yTop - sag * 4 * t * (1 - t);
      const col = LCOLS[(i + (R.next() * 5 | 0)) % LCOLS.length];
      if (pennant) {
        B.box(.12, .72, .56, col, lx, ly - .42, lz, yaw, false);
        WB.box(.16, .42, .42, col, lx, ly - .42, lz, yaw, false, true);
      } else {
        B.box(.06, .35, .06, 0x1e202c, lx, ly - .18, lz, 0, false);                                 // cordel
        B.box(.48, .12, .48, 0x1e202c, lx, ly - .38, lz, 0, false);                                 // tapa superior
        B.box(.62, .78, .62, col, lx, ly - .82, lz, 0, true);                                       // farolillo chochin
        B.box(.48, .12, .48, 0x1e202c, lx, ly - 1.24, lz, 0, false);                                // tapa inferior
        WB.box(.68, .64, .68, col === 0xe84852 ? 0xff7062 : col === 0x42c8e8 ? 0x6ce8ff : 0xffdf8c, lx, ly - .82, lz, 0, false, true);   // brilla de noche
      }
    }
  };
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
    if (mood < .14) fx.sakuras.push([X0, 4.4 * s + 1.2, Z0, s]);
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
      // antena / mástil de comunicaciones con baliza roja parpadeante en edificios altos
      if (h > 38) {
        const ah = R.rnd(5.5, 11);
        decoR(.34, ah * .55, .34, 0x6a7080, px, h + ph + ah * .275, pz, 0, false);
        decoR(.16, ah * .55, .16, 0x8a90a0, px, h + ph + ah * .75, pz, 0, false);
        decoR(2.2, .14, .14, 0x6a7080, px, h + ph + ah * .55, pz, 0, false);
        decoR(.3, .22, .3, 0x3a2028, px, h + ph + ah + .05, pz, 0, false);
        const [AX, AZ] = W(px, pz);
        fx.beacons.push([AX, h + ph + ah + .32, AZ]);                                              // baliza parpadeante en city-fx.js
      }
    }
    // pantallas gigantes tipo Shibuya en 4 rascacielos céntricos bien repartidos (y > 10 m: nunca estorba al wallride)
    if (h1 >= 18 && fx.screens.length < 5 && Math.hypot(BX, BZ) > 75 && Math.hypot(BX, BZ) < 235 && !fx.screens.some(sc => Math.hypot(sc.x - BX, sc.z - BZ) < 125)) {
      const faceX = Math.abs(x) >= Math.abs(z);
      const span = faceX ? D1 : W1;
      if (span >= 12.5) {
        const side = faceX ? (x >= 0 ? -1 : 1) : (z >= 0 ? -1 : 1);
        const lx = faceX ? x + side * (w / 2 + .28 / K) : x;
        const lz = faceX ? z : z + side * (d / 2 + .28 / K);
        const [SX, SZ] = W(lx, lz), [NX, NZ] = W(lx + (faceX ? side : 0), lz + (faceX ? 0 : side));
        const yaw = Math.atan2(NX - SX, NZ - SZ);
        const sw = Math.min(11.2, span - 2.6), sh = sw * .54, sy = Math.min(h1 - sh / 2 - 1.4, 14.5);
        if (sy - sh / 2 >= 8.5) {
          // marco metálico y soportes en la fachada
          const bx = faceX ? x + side * (w / 2 + .12 / K) : x, bz = faceX ? z : z + side * (d / 2 + .12 / K);
          decoR(faceX ? .32 : sw + .7, sh + .7, faceX ? sw + .7 : .32, 0x1a1c26, bx, sy, bz, 0, true);
          fx.screens.push({ x: SX, y: sy, z: SZ, yaw, w: sw, h: sh });
        }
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
    shadow(w + .8, d + .8, x, z);
    for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) for (let y = 0; y < ny; y++) {
      const p = (a - (nx - 1) / 2) * 2.5, q = (c - (nz - 1) / 2) * 6.1;
      const outer = y === ny - 1 || a === 0 || a === nx - 1 || c === 0 || c === nz - 1;
      container(x + (ax ? q : p), y * 2.6, z + (ax ? p : q), pick(CONT), ribs && outer, ax);
    }
  };
  // megacarguero oceánico (ULCV ~400 m de eslora × 42 m de manga, cubierta principal a 11 m, proa con bulbo al oeste y popa con helipuerto al este).
  // Ocupa las 5 celdas marinas de CIRCUITS.puerto (z = -346..-304, respetando el canal de la ballena en z = -296) como un único buque continuo.
  const SHIP_H = 11.0, SHIP_Z = -325;
  const SHIP_CONT = [0xc83c34, 0x2a6ec4, 0x229a6e, 0xe88628, 0x3a94d4, 0xdcb430, 0x5c6a7a, 0x863ea8];
  const shipStack = (x, z, nx, nz, ny, baseY = SHIP_H, floor = true) => {
    const R = rngOf(x, z, ny * 13 + nx);
    const w = nx * 6.25 - .15, d = nz * 2.62 - .12;
    boxes.push({ x, z, hw: w / 2, hd: d / 2, h: baseY + ny * 2.6, floor, top: true });
    for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) for (let y = 0; y < ny; y++) {
      const cx = x + (a - (nx - 1) / 2) * 6.25, cz = z + (c - (nz - 1) / 2) * 2.62;
      container(cx, baseY + y * 2.6, cz, R.pick(SHIP_CONT), y === ny - 1 || a === 0 || a === nx - 1, true);
    }
  };
  const shipCrane = x => {   // grúa pórtico amarilla/naranja a bordo que abraza las bodegas de contenedores (deja libre el carril norte)
    const zN = -305.4, zS = -344.6, topY = 33;
    // pies y raíles de grúa en ambos costados (fuera del carril de conducción z = -312)
    for (const z of [zN, zS]) {
      solid(2.2, topY - SHIP_H, 1.8, 0xe8a828, x, z, SHIP_H, true, false);
      decoR(3.6, 1.4, 2.4, 0x2c303a, x, SHIP_H + .7, z, 0, false);                                  // bogie sobre raíles
      for (const dy of [5, 11, 17]) decoR(2.3, .65, 1.9, 0xc83a2e, x, SHIP_H + dy, z, 0, false);    // bandas de aviso
    }
    // viga puente superior, carro con cabina y spreader colgado (sin colisión baja: se pasa por debajo y por los contenedores)
    B.box(3.0, 2.2, 46, 0xe8a828, x, topY + .8, SHIP_Z, 0, true);
    B.box(3.2, .45, 46.2, 0xc83a2e, x, topY + 2.0, SHIP_Z, 0, false);
    B.box(4.2, 2.6, 5.2, 0xd83a4a, x, topY - 1.4, -332, 0, true);                                   // carro y cabina del operador
    B.box(4.3, 1.1, 3.8, 0x2c5a88, x, topY - 1.4, -332, 0, false);
    WB.box(4.35, .9, 3.4, 0xffe498, x, topY - 1.4, -332, 0, false, true);
    for (const dz of [-1.4, 1.4]) B.box(.18, 5.2, .18, 0x2a2c38, x, topY - 5.2, -332 + dz, 0, false);   // cables del spreader
    B.box(6.4, .55, 2.8, 0xf2c230, x, topY - 7.8, -332, 0, true);                                   // spreader amarillo
    for (const dz of [-10, 0, 10]) WB.box(.9, .35, .9, 0xfff0c4, x, topY - .45, SHIP_Z + dz, 0, false, true);   // focos nocturnos de bodega
    fx.beacons.push([x, topY + 2.5, zN], [x, topY + 2.5, zS]);
  };
  const buildMegaHull = () => {
    setT(0, 0, 0, 1, 1, 0);
    const HULL_C = 0x1b2d48, RED_C = 0xb63228, DECK_C = 0x5c6674, COAM_C = 0x3b4554;
    // ---- casco principal continuo (x = -156..+176, manga 42 m, cubierta a 11 m) ----
    solid(332, SHIP_H, 42, HULL_C, 10, SHIP_Z, 0, true, true);
    decoR(332.3, 3.6, 42.3, RED_C, 10, 1.8, SHIP_Z, 0, false);                                      // obra viva roja
    decoR(332.4, .42, 42.4, 0xf2f2ec, 10, 3.75, SHIP_Z, 0, false);                                  // línea de flotación (Plimsoll)
    decoR(332.3, .45, 42.3, 0x314a6e, 10, 10.2, SHIP_Z, 0, false);                                  // cinta de borda metálica
    decoR(334, .18, 44.2, 0xd8f2ff, 10, .2, SHIP_Z, 0, false);                                      // collar de espuma en el agua
    decoR(331.2, .18, 41.2, DECK_C, 10, SHIP_H + .05, SHIP_Z, 0, false);                            // chapa de cubierta principal
    // líneas amarillas de paso seguro a lo largo de toda la cubierta + coamings oscuros de las bodegas
    for (const z of [-306.8, -317.8, -343.2]) decoR(324, .06, .35, 0xf2c230, 10, SHIP_H + .15, z, 0, false);
    for (const [bx, bl] of [[138, 28], [0, 74], [-82, 68]]) decoR(bl, .14, 21.5, COAM_C, bx, SHIP_H + .12, -332.5, 0, false);
    // detalles en ambos costados del casco (cuadernas soldadas, ojos de buey, calados y gran franja naviera hacia la ciudad)
    for (let x = -146; x <= 166; x += 22) decoR(.42, 6.2, 42.5, 0x132036, x, 7.1, SHIP_Z, 0, false);
    for (let x = -140; x <= 162; x += 14) {
      decoR(.85, .85, 42.45, 0x76c2e4, x, 8.6, SHIP_Z, 0, false);                                   // ojos de buey en el casco
      if (Math.abs(x) % 28 < 14) WB.box(.75, .75, 42.55, 0xffe4a0, x, 8.6, SHIP_Z, 0, false, true);
    }
    // gran banda corporativa y marcas gráficas en la amura norte (visible desde todo el puerto y la ciudad)
    decoR(190, 1.35, .14, 0xf4f4ec, -10, 7.0, -303.92, 0, false);
    decoR(190, .45, .16, 0xd83a4a, -10, 5.9, -303.9, 0, false);
    for (let k = 0; k < 10; k++) decoR(6.5, .72, .18, 0x1b2d48, -82 + k * 16, 7.0, -303.86, 0, false);   // rotulación naviera estilizada
    for (const dx of [-148, 0, 164]) {                                                              // marcas de calado y disco Plimsoll
      for (let dy = 4.6; dy <= 9.4; dy += 1.2) decoR(1.6, .22, 42.5, 0xf4f4ec, dx, dy, SHIP_Z, 0, false);
      decoR(2.2, 2.2, 42.48, 0x262a34, dx + 6, 5.2, SHIP_Z, 0, false);                              // defensa de remolcador (TUG)
    }
    // barandilla / candeleros continuos en ambas bordas (con huecos limpios en zonas de salto)
    for (let x = -152; x <= 172; x += 6) {
      if (Math.abs(x - 26) < 6) continue;                                                           // paso libre del trampolín hacia la ballena
      decoR(.26, .85, .26, 0xf2c230, x, SHIP_H + .48, -304.25, 0, false);
      decoR(.26, .85, .26, 0xe8ecf0, x, SHIP_H + .48, -345.75, 0, false);
    }
    decoR(178, .14, .14, 0xf0f2f6, -63, SHIP_H + .88, -304.25, 0, false);
    decoR(140, .14, .14, 0xf0f2f6, 102, SHIP_H + .88, -304.25, 0, false);
    decoR(328, .14, .14, 0xf0f2f6, 10, SHIP_H + .88, -345.75, 0, false);

    // ---- popa de espejo (este, x = +176..+190) ----
    solid(8, SHIP_H, 38, HULL_C, 180, SHIP_Z, 0, true, true);
    decoR(8.3, 3.6, 38.3, RED_C, 180, 1.8, SHIP_Z, 0, false);
    decoR(8.4, .42, 38.4, 0xf2f2ec, 180, 3.75, SHIP_Z, 0, false);
    decoR(7.6, .16, 37.2, DECK_C, 180, SHIP_H + .05, SHIP_Z, 0, false);
    solid(6, SHIP_H, 32, HULL_C, 187, SHIP_Z, 0, true, true);
    decoR(6.3, 3.6, 32.3, RED_C, 187, 1.8, SHIP_Z, 0, false);
    decoR(6.4, .42, 32.4, 0xf2f2ec, 187, 3.75, SHIP_Z, 0, false);
    decoR(5.4, .16, 31.2, DECK_C, 187, SHIP_H + .05, SHIP_Z, 0, false);
    decoR(.2, 1.1, 18, 0xf4f4ec, 190.1, 8.8, SHIP_Z, 0, false);                                     // espejo de popa con nombre
    decoR(3.5, 2.2, 2.2, 0xc89a38, 191, 1.4, SHIP_Z, 0, false);                                     // hélice / timón asomando

    // ---- proa escalonada, castillo de proa (14,5 m) y bulbo de proa (oeste, x = -156..-214) ----
    const BOW_H = 14.5;
    for (const [cx, L, Wd] of [[-164, 16, 40], [-178, 12, 34], [-189, 10, 24], [-198, 8, 14], [-204.5, 5, 6.5]]) {
      solid(L, BOW_H, Wd, HULL_C, cx, SHIP_Z, 0, true, true);
      decoR(L + .24, 3.6, Wd + .24, RED_C, cx, 1.8, SHIP_Z, 0, false);
      decoR(L + .3, .42, Wd + .3, 0xf2f2ec, cx, 3.75, SHIP_Z, 0, false);
      decoR(L + .24, .45, Wd + .24, 0x314a6e, cx, BOW_H - .8, SHIP_Z, 0, false);
      decoR(L - .6, .16, Wd - .8, 0x4e5866, cx, BOW_H + .05, SHIP_Z, 0, false);                     // cubierta del castillo de proa
    }
    // bulbo de proa sumergido rompiendo espuma + anclas en los escobenes
    decoR(9.5, 3.4, 7.4, RED_C, -209, 1.7, SHIP_Z, 0, true);
    decoR(4.5, 2.5, 4.6, RED_C, -214.5, 1.3, SHIP_Z, 0, true);
    decoR(14, .22, 12.5, 0xe2f6ff, -209, .24, SHIP_Z, 0, false);                                    // ola de proa blanca
    for (const sz of [-1, 1]) {
      decoR(2.6, 2.2, .7, 0x222630, -186, 9.6, SHIP_Z + sz * 15.2, 0, true);                        // escobén + uña de ancla
      decoR(1.6, 3.2, .85, 0x323846, -186, 8.2, SHIP_Z + sz * 15.6, 0, true);
    }
  };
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
    shadow(3 * K + 1.2, 3 * K + 1.2, x, z);
    decoR(3 * K + .6, 2.2, 3 * K + .6, 0x5c5e68, x, 1.1, z, 0, false);                            // base reforzada
    for (let y = H - 2; y > H - 12; y -= 4) decoR(3 * K + .14, 2, 3 * K + .14, 0xc83a2e, x, y, z, 0, false);
    decoR(3 * K + .7, 1.1, 3 * K + .7, 0x3a3a46, x, H + .55, z);
    decoR(3 * K + .25, .4, 3 * K + .25, 0x1a1a24, x, H + 1.15, z, 0, false);                      // boca con hollín
    const [CX, CZ] = W(x, z); fx.chimneys.push([CX, H + 1.4, CZ, 1]);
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
    pasillo: { t: 'S', f() {
      building(-20, -4, 10, 46, rnd(30, 75)); building(21, 4, 10, 44, rnd(30, 75));
      for (const z of [-12, 2, 16]) lanternLine(-15, z, 16, z, 12.2, 1.3, 6);                        // farolillos japoneses cruzando el callejón
      ramp(-6, -22, -.35, 6, 7, 2.2); ramp(6, 2, .35, 6, 7, 2.2); rail([[0, -14, 1.2], [-2, 6, 1.2], [1, 24, 1.2]]); lamp(-12, 26); lamp(12, 26);
    } },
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
        shadow(2.7 * K, 5.1 * K, 10, z);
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
      building(-27, 2, 8, 44, rnd(30, 60)); building(27, -2, 8, 44, rnd(30, 60));
      for (const z of [-10, 12]) lanternLine(-23, z, 23, z, 12.6, 1.5, 7);
      { const [PX, PZ] = W(6, -16); fx.plazas.push([PX, PZ]); }
      lamp(-12, -18); lamp(12, -18);
    } },
    fuente: { t: 'T', f() {   // plaza con fuente: aro de barra alrededor del agua y barra larga que sigue la curva por fuera
      ramp(0, -24, 0, 6, 6, 1.6);
      shadow(6.2 * K, 6.2 * K, 17, -17);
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
      { const [FX, FZ] = W(17, -17); fx.fountains.push([FX, 4.7, FZ]); fx.plazas.push([FX - 4, FZ + 8]); }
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
        shadow(4.6 * K, 3.6 * K, x, z);
        solid(4, 2.6, 3, 0xd4ccbe, x, z);
        deco(4.4, .45, 3.4, ac, x, 2.55, z, 0, false);
        deco(1.6, .48, 3.46, 0xf4f4ec, x, 2.55, z, 0, false);   // franja blanca del toldo
        deco(3.6, .95, 3.16, 0x3a4a64, x, 1.3, z, 0, false);    // mostrador
        crate(x + 3, 0, z);
      });
      building(-22, 22, 18, 18, rnd(30, 60));
      lanternLine(-14, 14, 16, -24, 10.6, 1.4, 7, true);                                            // banderines festivos sobre el mercado
      lanternLine(-14, 20, 24, -14, 10.2, 1.3, 6, false);                                           // farolillos del mercado
      { const [PX, PZ] = W(4, 4); fx.plazas.push([PX, PZ]); }
      drums(26, -24);
    } },
    esquina: { t: 'T', f() { building(-21, 21, 22, 22, rnd(45, 85)); building(25, -25, 14, 14, rnd(20, 40)); ramp(-2, -22, -.3, 7, 8, 2.6); rail(corner(26)); lamp(-4, 2); } },
    plaza: { t: 'T', f() { platform(-14, 2, 12, 20, 2.4); ramp(-14, -16, 0, 8, 8, 2.4, 0, GR, false); rail([[-8.6, -6, 3.4], [-8.6, 10, 3.4], [-4, 20, 1.2]]); building(-28.5, 4, 6, 30, rnd(25, 60)); building(4, 26.5, 40, 9, rnd(25, 60)); ramp(0, -24, 0, 8, 9, 2.8); tree(4, 6); tree(12, -4); tree(-2, 14); lamp(-4, -6); lamp(16, 8); const [PX, PZ] = W(6, 4); fx.plazas.push([PX, PZ]); } },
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
      { const [FX, FZ] = W(-14, 14); fx.furnaces.push([FX, 2.2, FZ]); }
      solid(3, 22, 3, 0xe8e4dc, -18, 18, 5); for (let y = 23; y > 13; y -= 4) decoR(3.14, 1.6, 3.14, 0xc83a2e, -18, y, 18, 0, false);
      { const [CX, CZ] = W(-18, 18); fx.chimneys.push([CX, 27.4, CZ, .9]); }
      // jarrones: mesas llenas por toda la nave (rompibles; se reponen al rato)
      for (let x = -18; x <= 18; x += 4.5) for (let z = -15; z <= 19; z += 4.25) if (!(x < -9 && z > 9)) vaseTable(x + rnd(-.4, .4), z + rnd(-.3, .3));
    } },
  };
  // ---- PUERTO (escala 1, ya medido para ±26 m): terminal marítima realista de oeste a este + megacarguero de este a oeste ----
  const forklift = (x, z, ry = 0) => {   // carretilla elevadora portuaria amarilla (decorado fuera de la línea de marcha)
    shadow(2.2, 3.6, x, z, ry);
    decoR(1.6, 1.15, 2.3, 0xe8a828, x, .78, z, ry);                                                 // chasis y contrapeso
    decoR(1.64, .32, .8, 0x262a34, x, .65, z - .95, ry, false);                                     // contrapeso trasero oscuro
    decoR(1.3, 1.35, 1.4, 0x222630, x, 1.75, z - .15, ry, false);                                   // jaula antivuelco
    decoR(1.38, .14, 1.45, 0xe8a828, x, 2.48, z - .15, ry, false);                                  // techo
    decoR(.26, .26, .26, 0xff9a20, x, 2.68, z - .15, ry, false, true);                              // rotativo ámbar
    for (const s of [-.45, .45]) {
      decoR(.18, 2.9, .2, 0x2c303a, x + s, 1.55, z + 1.25, ry, false);                              // mástil elevador
      decoR(.16, .12, 1.5, 0x4a505e, x + s, .24, z + 1.95, ry, false);                              // horquillas
    }
    for (const sx of [-.82, .82]) for (const sz of [-.75, .75]) decoR(.32, .68, .68, 0x1a1a24, x + sx, .34, z + sz, ry, false);
  };
  const H = {
    // (-2,-3) giro: control de acceso / aduanas de la terminal + funbox de contenedores alineado con el muro
    llegada: { t: 'T', f() {
      ramp(-4, 0, Math.PI / 2, 10, 10, 5.2, 0, CR, false); cblock(12.1, 0, 4, 2, 2, true, true, true);   // en línea con el muro de la pieza siguiente
      ramp(18.2, 0, Math.PI / 2, 6, 4, 1.4, 5.2, CR); rail([[6, -7.5, 6.2], [18, -7.5, 6.2], [25, -7.5, 1.4]]);
      { const [x, z] = W(-14, 0); PF.entry = { x, z, yaw: WY(Math.PI / 2) }; } arrow(-11, 0, Math.PI / 2);   // la salida del puerto, delante de la rampa
      PF.exitAt = W(25, 0); PF.linkKind = 'puente';   // barra-puente de la calle alineada con el funbox y el hueco del muro
      // garita de aduanas y control de acceso al puerto (esquina noroeste, donde antes estaba el contenedor suelto)
      shadow(6.4, 8.2, -16, 16);
      solid(5.4, 3.6, 7.2, 0xdce2e8, -16, 16, 0, true, true);
      decoR(5.7, .48, 7.5, 0x3b4554, -16, .24, 16, 0, false);                                       // zócalo de hormigón
      decoR(5.56, .65, 7.36, 0x265c9a, -16, 3.15, 16, 0, false);                                    // banda azul portuaria
      decoR(5.6, 1.35, 5.2, 0x284c74, -16, 1.95, 16, 0, false);                                     // ventanal de garita
      { const [GX, GZ] = W(-16, 16); WB.box(5.68, 1.15, 4.8, 0xffe49c, GX, 1.95, GZ, T.rho, false, true); }
      decoR(6.2, .26, 8.0, 0x4e5866, -16, 3.74, 16, 0, false);                                      // visera tejado
      decoR(1.6, .8, 1.4, 0xc4c8d0, -16, 4.25, 16.8, 0, false);                                     // aire acondicionado
      // barrera levantada a rayas rojas y blancas junto a la garita + pórtico metálico señalizado sobre la pista de llegada
      decoR(.5, 1.1, .5, 0xe8a828, -12.6, .55, 13.4, 0, true);
      for (let k = 0; k < 5; k++) decoR(.16, .85, .16, k % 2 ? 0xf4f4ec : 0xd83a4a, -12.6, 1.5 + k * .85, 13.4, 0, false);
      for (const sz of [-8.8, 8.8]) decoR(.55, 8.6, .55, 0x2e3642, -9.5, 4.3, sz, 0, true);         // pórtico de acceso (sin colisión baja: ancho libre 17 m)
      decoR(.7, 1.4, 18.2, 0x1e3858, -9.5, 8.8, 0, 0, true);
      decoR(.78, .75, 14, 0xf2c230, -9.5, 8.8, 0, 0, false, true);                                  // letrero luminoso de terminal
      // remolque portacontenedores estacionado en el extremo norte + palés
      shadow(3.2, 11.4, 16, 20);
      decoR(2.6, .55, 10.6, 0x383e4a, 16, .95, 20, 0, true);                                        // chasis portacontenedores
      for (const sz of [-3.6, -2.1, 3.4]) for (const sx of [-1.25, 1.25]) decoR(.42, .86, .86, 0x1a1a24, 16 + sx, .43, 20 + sz, 0, false);
      decoR(2.5, 2.5, 6.1, 0x2e6ac8, 16, 2.48, 21.5, 0, true);                                      // contenedor cargado en remolque
      decoR(2.58, .18, 6.16, 0x204d94, 16, 3.68, 21.5, 0, false);
      crates(4, 18);   // (sin bidones al sur: ahí caen los cables de retorno del megacarguero)
    } },
    muro: { t: 'S', f() {   // dos paredes de 21 m a 6 m + gran grúa pórtico de patio (RTG) abrazando todo el cañón
      cblock(-5.5, 0, 2, 6, 8, false, true); boxes.at(-1).top = true; cblock(5.5, 0, 2, 6, 8, false, true); boxes.at(-1).top = true; ramp(0, -26, 0, 5, 5, 1.6);   // top: se puede caer encima (y siguen siendo pared de wallride)
      for (const x of [-2.6, 2.6]) decoR(.2, .2, 36.6, 0xf2c230, x, 1.2, 0, 0, false);
      // marcas de callejón de contenedores en el suelo + racks de contenedores refrigerados (reefer) por fuera de los muros
      for (let z = -18; z <= 18; z += 6.1) decoR(5.4, .04, .22, 0xd8b848, 0, .05, z, 0, false);
      for (const sx of [-1, 1]) {
        for (const z of [-12, 0, 12]) {
          decoR(1.2, 4.8, .4, 0x525c6a, sx * 9.8, 2.4, z, 0, false);                                // torres de conexión reefer
          decoR(.35, .35, .35, 0x38e878, sx * 9.8, 4.5, z, 0, false, true);
        }
        decoR(.35, .28, 34, 0x626c7a, sx * 9.8, 4.8, 0, 0, false);                                  // pasarela técnica reefer
      }
      // gran grúa pórtico de neumáticos (RTG) roja/amarilla abrazando los 2 muros de 21 m (patas fuera en x = ±14,8)
      const GY = 25.5;
      for (const sx of [-1, 1]) {
        solid(1.8, GY, 2.2, 0xd83a4a, sx * 14.8, 0, 0, true, false);                                // columnas principales RTG
        decoR(2.2, 1.4, 8.5, 0x262a34, sx * 14.8, 1.1, 0, 0, true);                                 // viga bogie de neumáticos
        for (const wz of [-3.4, -1.6, 1.6, 3.4]) decoR(2.5, 1.5, 1.5, 0x1a1a24, sx * 14.8, .75, wz, 0, false);   // ruedas gigantes
        for (const dy of [6, 13, 20]) decoR(1.9, .7, 2.3, 0xf4f4ec, sx * 14.8, dy, 0, 0, false);
      }
      decoR(32.5, 2.2, 2.8, 0xd83a4a, 0, GY + .8, 0, 0, true);                                      // viga puente superior RTG
      decoR(32.8, .5, 2.9, 0xf2c230, 0, GY + 2.0, 0, 0, false);
      decoR(4.6, 2.4, 3.6, 0xe8a828, -2.5, GY - 1.2, 0, 0, true);                                   // carro y cabina operador
      { const [CX, CZ] = W(-2.5, 0); WB.box(3.8, 1.1, 3.7, 0xffe498, CX, GY - 1.2, CZ, T.rho, false, true); }
      { const [BX1, BZ1] = W(-14.8, 0), [BX2, BZ2] = W(14.8, 0); fx.beacons.push([BX1, GY + 2.5, BZ1], [BX2, GY + 2.5, BZ2]); }
      rail([[5.5, -17, 21.8], [5.5, 17, 21.8], [5.5, 25, 13]], true);
    } },
    nave: { t: 'S', f() {   // gran almacén logístico portuario con muelles de carga, puertas enrollables y tejado transitable
      ramp(0, -26, 0, 8, 12, 8, 0, CR, false);
      shadow(25.2, 37.2, 0, 4);
      solid(24, 8, 36, 0x2f6e78, 0, 4, 0, true, true);
      decoR(24.3, 1.35, 36.3, 0x5c6470, 0, .68, 4, 0, false);                                       // zócalo de hormigón armado
      decoR(24.35, .45, 36.35, 0xf2c230, 0, 7.6, 4, 0, false);                                      // franja amarilla de cornisa
      decoR(24.4, .35, 36.4, 0x3b4554, 0, 8.1, 4, 0, false);                                        // peto metálico
      // nervios verticales de chapa industrial y muelles de carga con puertas enrollables en ambos costados
      for (let z = -10; z <= 18; z += 7) {
        for (const sx of [-1, 1]) {
          decoR(.35, 6.2, .45, 0x215058, sx * 12.1, 4.4, z - 3.5, 0, false);                        // pilastra de fachada
          decoR(.26, 3.8, 4.2, 0x343e4c, sx * 12.08, 2.5, z, 0, false);                             // hueco de muelle de carga
          decoR(.3, 2.4, 3.9, 0x9aa4b2, sx * 12.14, 3.2, z, 0, false);                              // persiana enrollable medio abierta
          for (const dy of [2.5, 3.2, 3.9]) decoR(.34, .14, 3.95, 0x626c7a, sx * 12.16, dy, z, 0, false);
          if (Math.abs(z) % 14 < 7) {
            const [DX, DZ] = W(sx * 12.15, z);
            WB.box(.2, 1.35, 3.6, 0xffe49c, DX, 1.4, DZ, T.rho, false, true);                       // luz cálida saliendo del almacén de noche
          }
          decoR(1.3, .24, 4.8, 0x4e5866, sx * 12.6, 4.65, z, 0, false);                             // marquesina del muelle
          for (const dz of [-2.1, 2.1]) decoR(.42, 1.1, .34, 0x1a1c24, sx * 12.2, .65, z + dz, 0, false);   // topes de goma
        }
      }
      // lucernarios enmarcados con reflejo de cielo + marcas de pista en el tejado (despejado para los raíles y el salto)
      for (let k = -9; k <= 9; k += 6) {
        decoR(2.5, .14, 32.4, 0x3b4554, k, 8.2, 4, 0, false);
        decoR(1.9, .18, 31.8, 0x7acae8, k, 8.24, 4, 0, false);
        decoR(.55, .2, 31.2, 0xd8f4ff, k - .4, 8.26, 4, 0, false);
      }
      for (const z of [-10, -2, 6]) decoR(2.2, .06, 3.8, 0xf2c230, 0, 8.2, z, 0, false);            // guía central en el tejado
      // extractores industriales en las esquinas exteriores del tejado (fuera de las curvas de los raíles)
      for (const sx of [-10.5, 10.5]) for (const sz of [-12, 19]) {
        decoR(1.7, .9, 1.7, 0x8e96a2, sx, 8.6, sz, 0, true);
        decoR(1.1, .16, 1.1, 0x262c36, sx, 9.1, sz, 0, false);
      }
      for (const sd of [-1, 1]) rail(Array.from({ length: 15 }, (_, i) => { const t = Math.PI * (.1 + .8 * i / 14); return [sd * (2.5 + 7.5 * Math.sin(t)), 2 - 12.5 * Math.cos(t), 9.2]; }));   // dos barras curvas hacia fuera: se cogen junto a la entrada y te dejan junto a la salida
      ramp(0, 16, 0, 8, 6, 1.8, 8, [0x4a5260, 0x5a6270]); PF.noLinkOut = true;
      const [rx, rz] = W(0, 2); anchors.push({ type: 'roof', x: rx, z: rz, h: 8 });
    } },
    cajas: { t: 'S', f() {   // explanada de carga general (breakbulk): cajas rompibles, carretilla elevadora, bobinas de cable y cobertizo lateral
      PF.noLinkOut = true;
      ramp(0, -24, 0, 8, 10, 3, 0, CR);
      // marcas amarillas de zona de carga en la solera
      for (const sx of [-13.5, 13.5]) decoR(.32, .05, 34, 0xf2c230, sx, .04, 4, 0, false);
      for (const sz of [-12, 20]) decoR(27, .05, .32, 0xf2c230, 0, .04, sz, 0, false);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) crates(-7 + a * 7 + rnd(-1, 1), -4 + b * 9, 2 + (a + b) % 2);
      cblock(-14, 20, 1, 1, 2, true);
      // cobertizo metálico lateral de mercancías (x = -20, fuera del paso) + bobinas industriales de cable
      for (const z of [-12, -2, 8]) decoR(.45, 5.2, .45, 0x465060, -20.5, 2.6, z, 0, true);
      decoR(5.8, .35, 23, 0x5c6674, -20.5, 5.3, -2, 0, true);
      decoR(6.0, .28, 23.2, 0xe8a828, -20.5, 5.1, -2, 0, false);
      for (const z of [-8, 4]) { const [LX, LZ] = W(-20, z); WB.box(1.4, .22, .8, 0xfff0c0, LX, 5.0, LZ, T.rho, false, true); }
      // carretilla elevadora portuaria aparcada al costado + pilas de tubos y bobinas
      forklift(19.5, 6, -.35);
      for (const z of [-4, -1.2]) {
        decoR(2.2, 2.2, .9, 0x9a6a42, 19.5, 1.1, z, 0, true);                                       // bobinas gigantes de cable
        decoR(1.2, 1.2, 1.05, 0x2c303a, 19.5, 1.1, z, 0, false);
      }
      drums(14, -18);
    } },
    // (2,-3) giro hacia el mar: gran torre-pórtico de embarque con cabina, cabrestantes, señal luminosa y 2 cables hacia el megacarguero
    embarque: { t: 'T', f() {
      ramp(0, -26, 0, 10, 16, 10.4, 0, CR, false); cblock(0, -6.95, 4, 1, 4, true); ramp(0, -3.9, 0, 6, 3, 1, 10.4, CR);
      // pórtico monumental de embarque (celosía amarilla/roja de 27 m, zapatas de hormigón, cabina acristalada y cabrestantes)
      const EH = 26.5;
      for (const x of [-7.5, 7.5]) {
        solid(2.0, EH, 2.2, 0xe8a828, x, 6, 0, true, false);
        decoR(3.0, 1.4, 3.2, 0x525a66, x, .7, 6, 0, false);                                         // zapata de hormigón
        decoR(3.1, .35, 3.3, 0xf2c230, x, 1.45, 6, 0, false);
        for (const dy of [5, 11, 17, 22]) decoR(2.15, .75, 2.35, 0xc83a2e, x, dy, 6, 0, false);     // bandas rojas
        decoR(.4, EH - 2, .4, 0x3a404c, x + (x > 0 ? 1.25 : -1.25), EH / 2, 6, 0, false);           // jaula de escalera
      }
      decoR(19.5, 2.4, 3.0, 0xe8a828, 0, EH + .8, 6, 0, true);                                      // gran viga cabeza
      decoR(19.8, .55, 3.1, 0xc83a2e, 0, EH + 2.1, 6, 0, false);
      // sala de máquinas y cabina acristalada de control sobre el embarque
      decoR(6.2, 3.4, 4.6, 0xc83a2e, 0, EH - 2.0, 6, 0, true);
      decoR(6.35, 1.25, 3.4, 0x284e78, 0, EH - 2.1, 6, 0, false);
      { const [CX, CZ] = W(0, 6); WB.box(6.4, 1.05, 3.1, 0xffe49c, CX, EH - 2.1, CZ, T.rho, false, true); }
      // letrero luminoso de embarque bajo la viga + focos de suelo
      decoR(11.5, 1.3, .5, 0x1a2234, 0, 17.5, 6, 0, true);
      decoR(10.6, .7, .58, 0xf2c230, 0, 17.5, 6, 0, false, true);
      for (const sx of [-1, 1]) { const [BX, BZ] = W(sx * 7.5, 6); fx.beacons.push([BX, EH + 2.6, BZ]); }
      // caseta de despacho y contenedores refrigerados en la esquina interior
      shadow(6.6, 7.6, -18, -14);
      solid(5.8, 3.4, 6.8, 0xd8dfe6, -18, -14, 0, true, true);
      decoR(6.0, .6, 7.0, 0xc83a2e, -18, 2.95, -14, 0, false);
      decoR(5.95, 1.15, 4.6, 0x264c74, -18, 1.85, -14, 0, false);
      { const [DX, DZ] = W(-18, -14); WB.box(6.05, .95, 4.2, 0xffe49c, DX, 1.85, DZ, T.rho, false, true); }
      forklift(-17, 14, .4);
    } },
    // megacarguero continuo en 5 secciones (este → oeste: popa con helipuerto → puente/chimeneas → bodegas/grúas → tuberías → castillo de proa)
    barcoA: { t: 'T', f() {   // [2,-4] popa, helipuerto de llegada y primera bodega escalonada
      buildMegaHull();
      PF.entry = { x: 170, z: -312, yaw: -Math.PI / 2, y: 12 };
      // helipuerto de popa con H blanca, círculo amarillo y balizas verdes de esquina
      decoR(14.5, .14, 14.5, 0x323842, 171, SHIP_H + .12, -332, 0, false);
      decoR(13.2, .16, 13.2, 0xf2c230, 171, SHIP_H + .14, -332, 0, false);
      decoR(11.6, .18, 11.6, 0x3c4450, 171, SHIP_H + .16, -332, 0, false);
      for (const s of [-1, 1]) decoR(1.1, .2, 6.2, 0xf4f4ec, 171 + s * 2.1, SHIP_H + .19, -332, 0, false);
      decoR(4.2, .2, 1.1, 0xf4f4ec, 171, SHIP_H + .19, -332, 0, false);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        decoR(.42, .26, .42, 0x38e878, 171 + sx * 6.5, SHIP_H + .24, -332 + sz * 6.5, 0, false, true);
        WB.box(.5, .3, .5, 0x48ff8a, 171 + sx * 6.5, SHIP_H + .28, -332 + sz * 6.5, 0, false, true);
      }
      // molinetes de amarre y bitas en el espejo de popa
      for (const z of [-314, -325, -336]) {
        decoR(2.2, 1.2, 2.8, 0x2c3442, 185, SHIP_H + .65, z, 0, true);
        decoR(1.2, .7, 2.4, 0xd8b878, 185, SHIP_H + 1.15, z, 0, false);                             // tambor de cable enrollado
        decoR(.6, .9, .6, 0xe8b02e, 188, SHIP_H + .48, z, 0, false);                                // bita amarilla
      }
      // rampa de subida desde el helipuerto a la primera pila de contenedores + pilas escalonadas de popa
      ramp(158, -332, -Math.PI / 2, 9.5, 11, 5.2, SHIP_H, CR, false);
      shipStack(137, -332, 3, 3, 2);                                                                // 2 alturas transitables (16,2 m)
      shipStack(137, -341.2, 3, 2, 3);                                                              // pared sur 3 alturas (18,8 m)
      shipStack(137, -323, 3, 1, 2);                                                                // franja intermedia
      // raíles de la sección de popa: borda norte sobre la ballena + pasarela alta sobre contenedores hacia el puente
      rail([[172, -305.5, SHIP_H + 1.1], [122, -305.5, SHIP_H + 1.1]], false, true);
      rail([[150, -321, 16.5], [121, -321, 15.2]], false, true);
      ramp(132, -332, -Math.PI / 2, 8, 5, 1.6, SHIP_H + 5.2, CR);                                   // trampolín en el borde oeste de la pila hacia el puente
    } },
    barcoB: { t: 'S', f() {   // [1,-4] superestructura de 7 pisos, puente de mando de manga completa, botes salvavidas y doble chimenea
      setT(0, 0, 0, 1, 1, 0);
      PF.entry = { x: 108, z: -312, yaw: -Math.PI / 2, y: 12 };
      const BX = 81, BZ = -333, BW = 30, BD = 21, BH = 25;
      // torre de alojamientos (blanca, 7 cubiertas con ventanales, escaleras exteriores y camarotes iluminados de noche)
      solid(BW, BH, BD, 0xf2f2ec, BX, BZ, SHIP_H, true, true);
      decoR(BW + .4, .6, BD + .4, 0x1b2d48, BX, SHIP_H + .3, BZ, 0, false);                         // zócalo marino
      decoR(BW + .36, 1.2, BD + .36, 0xc83a2e, BX, SHIP_H + 4.4, BZ, 0, false);                     // franja naviera roja
      for (let floor = 0; floor < 6; floor++) {
        const y = SHIP_H + 3.0 + floor * 3.4;
        decoR(BW + .22, 1.05, BD + .22, 0x264c76, BX, y, BZ, 0, false);                             // banda de ventanas de camarote
        decoR(BW + .55, .24, BD + .55, 0xd8dce4, BX, y - .95, BZ, 0, false);                        // voladizo de cubierta
        // ventanillas cálidas encendidas de noche en la torre
        for (let k = -11; k <= 11; k += 4.4) if ((floor + Math.abs(k | 0)) % 2 === 0) {
          WB.box(2.1, .88, BD + .34, 0xffe4a0, BX + k, y, BZ, 0, false, true);
        }
      }
      // escaleras exteriores metálicas en el frente este de la superestructura
      for (let floor = 0; floor < 5; floor++) {
        const y = SHIP_H + 2.4 + floor * 3.4;
        decoR(.45, 3.6, 2.2, 0x5c6674, BX + BW / 2 + .35, y, BZ + (floor % 2 ? 4 : -4), 0, false);
      }
      // puente de mando panorámico de manga completa (vuela sobre los dos costados del barco; y0 = 31 m → libre abajo)
      const BY = SHIP_H + 20.5;
      B.box(11.5, 4.2, 48, 0xf4f4ec, BX + 1, BY + 2.1, SHIP_Z, 0, true);                            // alerones de navegación (48 m de ancho)
      B.box(11.9, 1.65, 48.2, 0x224a78, BX + 1, BY + 2.4, SHIP_Z, 0, false);                        // ventanal panorámico continuo
      B.box(12.2, .35, 48.6, 0xd4dae4, BX + 1, BY + 3.55, SHIP_Z, 0, false);                        // visera parasol
      WB.box(12.0, 1.25, 44, 0xffe6a4, BX + 1, BY + 2.35, SHIP_Z, 0, false, true);                  // luz interior del puente de noche
      B.box(10.5, .45, 46, 0x86909e, BX + 1, BY + 4.35, SHIP_Z, 0, false);                          // techo del puente
      // luces reglamentarias de navegación (babor roja / estribor verde)
      B.box(.65, .65, .65, 0xff3040, BX + 1, BY + 2.6, -349.3, 0, false, true);
      B.box(.65, .65, .65, 0x30e86a, BX + 1, BY + 2.6, -300.7, 0, false, true);
      // mástil de radar + antenas satélite + baliza aérea parpadeante
      B.box(1.1, 13.5, 1.1, 0xe8ecf0, BX + 2, BY + 11.2, BZ, 0, true);
      B.box(.45, .45, 9.5, 0xc8cfd8, BX + 2, BY + 13.5, BZ, 0, false);                              // cruceta de antenas
      B.box(4.8, .35, .45, 0xf8f8f4, BX + 2, BY + 16.4, BZ, 0, false);                              // barra de radar
      for (const sz of [-6, 6]) B.box(1.7, 1.7, 1.7, 0xf4f4ec, BX - 2, BY + 5.2, BZ + sz, 0, true); // radomos satélite
      fx.beacons.push([BX + 2, BY + 18.4, BZ]);
      // botes salvavidas naranjas de caída libre en pescantes amarillos (a ambos costados)
      for (const sz of [-1, 1]) {
        const lz = sz > 0 ? -321.5 : -344.5;
        decoR(5.8, 1.8, 2.2, 0xf25e1c, BX + 8, SHIP_H + 8.6, lz, 0, true);
        decoR(2.2, 1.1, 2.3, 0xf4f4ec, BX + 8.6, SHIP_H + 9.2, lz, 0, false);
        for (const ox of [-2.4, 2.4]) decoR(.45, 3.2, .45, 0xf2c230, BX + 8 + ox, SHIP_H + 7.2, lz, 0, false);
      }
      // gran bloque de doble chimenea a popa-centro del puente (roja, blanca y negra con humo real en city-fx.js)
      const FX = 55, FZ = -333;
      solid(14, 15, 14, 0x263854, FX, FZ, SHIP_H, true, true);                                      // guardacalor de máquinas
      for (const sz of [-3.4, 3.4]) {
        decoR(6.8, 8.2, 4.6, 0xc83a2e, FX, SHIP_H + 19.0, FZ + sz, 0, true);
        decoR(7.0, 1.3, 4.8, 0xf4f4ec, FX, SHIP_H + 19.4, FZ + sz, 0, false);
        decoR(7.1, 1.5, 4.9, 0x1a1c24, FX, SHIP_H + 22.8, FZ + sz, 0, false);
        fx.chimneys.push([FX, SHIP_H + 23.8, FZ + sz, 1.35]);                                       // doble columna de humo vóxel
      }
      // pasarela balcón de la superestructura (z = -321, y = 15 m: pasa justo por la letra fija en [80.5, -321, 15])
      ramp(120, -321, -Math.PI / 2, 4.5, 8, 3.8, SHIP_H, GR, false);
      rail([[114, -321, 15.0], [80.5, -321, 15.0], [44, -321, 15.0]], false, true);
      // carril norte limpio bajo el alerón gigante del puente + salto y barra junto a la borda
      ramp(94, -312, -Math.PI / 2, 7.5, 8, 2.2, SHIP_H, [0x4a5260, 0x5c6674]);
      rail([[118, -306.2, SHIP_H + 1.1], [81, -306.2, SHIP_H + 2.6], [44, -306.2, SHIP_H + 1.1]], false, true);
    } },
    barcoC: { t: 'S', f() {   // [0,-4] grandes bodegas de contenedores, 2 grúas pórtico gigantes a bordo y cañón de wallride
      setT(0, 0, 0, 1, 1, 0);
      PF.entry = { x: 34, z: -312, yaw: -Math.PI / 2, y: 12 };
      shipCrane(20); shipCrane(-22);
      // pilas colosales de contenedores al sur (2, 3 y 4 alturas escalonadas, transitables por arriba)
      ramp(39, -328, -Math.PI / 2, 8.5, 11, 5.2, SHIP_H, CR, false);                                // subida continua a los techos de contenedores
      shipStack(18, -328, 3, 2, 2);                                                                 // 16,2 m
      ramp(14, -328, -Math.PI / 2, 5.1, 6, 2.6, SHIP_H + 5.2, CR, false);                           // escalón al bloque central de 3 alturas
      shipStack(-2, -328, 3, 2, 3);                                                                 // 18,8 m (bloque central alto)
      shipStack(-22, -328, 3, 2, 2);                                                                // 16,2 m
      shipStack(18, -338.5, 3, 3, 4);                                                               // pared monumental 4 alturas (21,4 m)
      shipStack(-2, -338.5, 3, 3, 5);                                                               // 5 alturas (24 m!)
      shipStack(-22, -338.5, 3, 3, 4);                                                              // 4 alturas (21,4 m)
      // puentes metálicos de trincaje (lashing bridges) entre bloques de contenedores
      for (const lx of [8, -12]) {
        decoR(1.1, 6.2, 18, 0x626c7a, lx, SHIP_H + 3.1, -333, 0, false);
        decoR(1.3, .24, 18.2, 0xf2c230, lx, SHIP_H + 6.3, -333, 0, false);
      }
      // contenedor norte de 2 alturas para wallride junto al carril norte + trampolín opcional hacia la ballena
      shipStack(-2, -306.5, 3, 1, 2);
      ramp(26, -308.5, 0, 5.5, 5, 1.8, SHIP_H, [0xe8ecf0, 0xc8ccd0]);                               // salto directo desde el barco hacia la ballena (z = -296)
      // raíles nuevos de bodega central: dobles escalonados en el cañón + barra aérea sobre contenedores
      rail([[38, -313, SHIP_H + 1.2], [4, -313, SHIP_H + 1.2]], false, true);
      rail([[14, -318.5, SHIP_H + 1.2], [-34, -318.5, SHIP_H + 1.2]], false, true);
      rail([[36, -324.5, 17.4], [12, -324.5, 19.9], [-12, -324.5, 19.9], [-36, -324.5, 17.4]], false, true);
      ramp(-26, -328, -Math.PI / 2, 5.1, 5, 1.5, SHIP_H + 5.2, CR);
    } },
    barcoD: { t: 'S', f() {   // [-1,-4] cubierta de proa con tuberías-barra gemelas (pasan por la letra en -119.5,-312,16.4) y salto sobre bodega abierta
      setT(0, 0, 0, 1, 1, 0);
      PF.entry = { x: -46, z: -312, yaw: -Math.PI / 2, y: 12 };
      // contenedores de proa con bodega abierta en medio (salto de techo a techo)
      ramp(-43, -332, -Math.PI / 2, 8.5, 10, 5.2, SHIP_H, CR, false);
      shipStack(-62, -332, 3, 3, 2);                                                                // plataforma de salida (16,2 m)
      ramp(-66, -332, -Math.PI / 2, 7.6, 5, 1.5, SHIP_H + 5.2, [0xe8ecf0, 0xc8ccd0]);               // salto sobre el hueco de la bodega
      // bodega abierta con contenedor hundido abajo y marco amarillo
      decoR(16, .25, 13, 0x262c36, -84, SHIP_H + .14, -332, 0, false);
      decoR(16.6, .3, 13.6, 0xf2c230, -84, SHIP_H + .24, -332, 0, false);
      shipStack(-104, -332, 3, 3, 2);                                                               // plataforma de aterrizaje (16,2 m)
      shipStack(-62, -341.2, 3, 2, 3);
      shipStack(-104, -341.2, 3, 2, 3);
      // colectores y tuberías industriales de cubierta (plateadas y amarillas) + 2 raíles largos paralelos
      for (let x = -48; x >= -114; x -= 11) decoR(1.1, .9, 7.5, 0x465060, x, SHIP_H + .5, -315, 0, false);   // soportes de tubería
      // tubería norte que sube en ola hasta 16,4 m en x = -119,5 (exacto para la letra fija y salto al castillo de proa)
      rail([[-44, -312, SHIP_H + 1.2], [-72, -312, SHIP_H + 1.5], [-98, -312, 14.0], [-119.5, -312, 16.4], [-136, -312, 15.8]], false, true);
      // tubería paralela central + barra de la borda sur
      rail([[-44, -318, SHIP_H + 1.2], [-82, -318, SHIP_H + 2.8], [-122, -318, SHIP_H + 1.2]], false, true);
      rail([[-44, -344.2, SHIP_H + 1.1], [-124, -344.2, SHIP_H + 1.1]], false, true);
    } },
    barcoE: { t: 'T', f() {   // [-2,-4] castillo de proa elevado (14,5 m), rompeolas, molinetes de anclas, mástil de proa y trampolines de vuelta al muelle
      setT(0, 0, 0, 1, 1, 0);
      PF.entry = { x: -126, z: -312, yaw: -Math.PI / 2, y: 12 };
      const BOW_H = 14.5;
      // gran rampa ancha que sube de la cubierta principal (11 m) al castillo de proa (14,5 m)
      ramp(-138, SHIP_Z, -Math.PI / 2, 34, 18, BOW_H - SHIP_H, SHIP_H, [0x4e5866, 0x5c6674], false);
      // rompeolas sur + molinetes de anclas fuera de los carriles de salto (z = -312 y z = -325 totalmente despejados)
      solid(1.6, 2.2, 8.5, 0x243652, -162, -339, BOW_H, true, false);
      decoR(1.8, .35, 8.7, 0xf2c230, -162, BOW_H + 2.2, -339, 0, false);
      // molinetes pesados de anclas y cadenas de hierro hacia los escobenes
      for (const [wx, wz, sz] of [[-169, -318.2, 1], [-171, -334.5, -1]]) {
        decoR(3.0, 1.4, 2.4, 0x262c36, wx, BOW_H + .72, wz, 0, true);
        decoR(1.2, 1.6, 1.2, 0xe8a828, wx, BOW_H + .84, wz - sz * 1.1, 0, false);
        for (let k = 0; k < 4; k++) decoR(1.2, .3, .5, 0x3a404c, wx - 2.6 - k * 2.2, BOW_H + .2, wz + sz * (1.2 + k * 1.1), 0, false);   // cadena de ancla
      }
      // mástil de proa con cofa, luz de tope blanca y baliza roja parpadeante
      solid(1.2, 15.5, 1.2, 0xe8ecf0, -197, SHIP_Z, BOW_H, true, false);
      decoR(2.6, .6, 2.6, 0x465060, -197, BOW_H + 10.5, SHIP_Z, 0, false);                          // cofa de vigía
      decoR(.4, .4, 5.4, 0xd8dce4, -197, BOW_H + 13.0, SHIP_Z, 0, false);
      decoR(.55, .55, .55, 0xfff4c8, -197, BOW_H + 11.4, SHIP_Z, 0, false, true);                   // luz de tope
      fx.beacons.push([-197, BOW_H + 16.0, SHIP_Z]);
      // borda alta de la proa (amarilla arriba) y barra curva siguiendo la amura norte
      rail([[-154, -305.5, BOW_H + 1.1], [-172, -307.5, BOW_H + 1.1], [-186, -313.5, BOW_H + 1.1]], false, true);
      // dos trampolines de lanzamiento desde el castillo de proa hacia los cables de retorno al puerto
      ramp(-159, -312, -Math.PI / 2, 7.5, 7, 1.4, BOW_H, [0xe8ecf0, 0xc8ccd0]);                     // lanzador norte (exprés)
      ramp(-176, SHIP_Z, -Math.PI / 2, 8.5, 8, 1.6, BOW_H, [0xe8ecf0, 0xc8ccd0]);                   // lanzador de la punta de proa (héroe)
    } },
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
      // losas de patio integradas (z = -262..-218) entre el cantil de grúas y el vial de servicio norte
      const Pd = 44;
      B.box(S - 2, .016, Pd, 0x7e8790, cx, .022, cz, 0, false);
      for (const p of [-11, 0, 11]) B.box(S - 3, .018, .22, 0x646e78, cx, .024, cz + p, 0, false);
      for (const p of [-13, 0, 13]) B.box(.22, .018, Pd - 1, 0x646e78, cx + p, .024, cz, 0, false);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {                                         // esquineros amarillos de zona de patio
        B.box(4.2, .02, .42, 0xdcb848, cx + sx * (IN - 3.6), .028, cz + sz * (Pd / 2 - 1.2), 0, false);
        B.box(.42, .02, 4.2, 0xdcb848, cx + sx * (IN - 1.5), .028, cz + sz * (Pd / 2 - 3.3), 0, false);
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
      shadow(1.8, 14.8, 0, 0);
      solid(1.2, .55, 14, 0x8a8a94, 0, 0, 0, true, true);
      decoR(1.36, .16, 14.16, 0x626672, 0, .08, 0, 0, false);                                      // zócalo
      decoR(1.05, .1, 13.4, 0x9a6842, 0, .58, 0, 0, false);                                        // tablones de madera
      for (const z of [-6, -2, 2, 6]) decoR(1.26, .22, .22, 0x2c2e38, 0, .56, z, 0, false);        // apoyabrazos metálicos
      rail([[0, -7, 1], [0, 7, 1]]);
    } },
    quiosco: { hw: 2.5, hl: 12, f() {
      ramp(0, -12, 0, 4, 6, 3, 0, GR, false);
      shadow(4.8, 10.8, 0, -1);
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
      shadow(2.7, 5.1, 0, 3);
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
      boxes.push({ x: p.x, z: p.z, hw: .45, hd: .45, h: TRK_H - .7, floor: false });
      B.box(1.5, .03, 1.5, 0x4a4e5c, p.x, .025, p.z, 0, false);                                     // sombra de contacto del pilar
      B.box(.9, TRK_H - .7, .9, 0x5a5e66, p.x, (TRK_H - .7) / 2, p.z);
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
  // cables de embarque y desembarque del megacarguero (cierran el circuito del puerto sobre el agua)
  seedAt('cables');
  setT(0, 0, 0, 1, 1, 0);
  const cable = pts => rail(pts, true, true);
  // 1. Embarque norte (muelle → carril norte de cubierta del megacarguero, mirando al oeste)
  cable([[162.5, -238, 11.8], [170, -238, 19], [177, -246, 20.5], [180, -262, 20.5], [180, -290, 18], [179, -301, 15.2], [177, -307.5, 13.6], [173, -311, 12.6], [166, -312, 12.2]]);
  // 2. Embarque sur (muelle → helipuerto de popa del megacarguero, alineado con la rampa de contenedores)
  cable([[162.5, -242, 11.8], [170, -242, 19], [183, -250, 20.5], [188, -264, 20.8], [188, -298, 20], [186, -318, 16], [182, -328, 13.2], [175, -332, 12.2]]);
  // 3. Desembarque norte desde el castillo de proa → muelle de llegada (mirando al este hacia el funbox)
  cable([[-166, -312, 16.0], [-174, -310, 17.0], [-180, -304, 17.2], [-182, -292, 15.8], [-182, -274, 11.0], [-181, -258, 5.5], [-178, -248, 2.5], [-173, -244, 1.5], [-168, -243, 1.3]]);
  // 4. Desembarque heroico desde la punta de proa rodeando el bulbo → muelle de llegada
  cable([[-185, -325, 16.2], [-196, -325, 17.8], [-204, -320, 18.2], [-208, -310, 17.6], [-206, -294, 15.5], [-198, -274, 10.5], [-192, -256, 5.5], [-186, -244, 2.5], [-180, -238, 1.5], [-174, -237, 1.3]]);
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
  // mobiliario callejero vivo (semilla propia al final para no mover nada): máquinas expendedoras (jihanki), hidrantes con géiser y terrazas de cafetería
  {
    const R = createRng(90421);
    const brkW = (X, Z, r, h, cols, tag, fn) => {
      const st = [BR.b.length, BR.h.length, BR.g.length];
      fn(BR, X, Z);
      list.push({ x: X, z: Z, r, h, cols, st, en: [BR.b.length, BR.h.length, BR.g.length], broken: false, [tag]: true });
    };
    const putRot = (B, X, Z, ry, w, h, d, c, lx, ly, lz, hull = true, glow = false) => {
      const cs = Math.cos(ry), sn = Math.sin(ry);
      B.box(w, h, d, c, X + lx * cs + lz * sn, ly, Z - lx * sn + lz * cs, ry, hull, glow);
    };
    // 1. Hidrantes rojos en esquinas de aceras (rompibles: disparan géiser de agua en city-fx.js)
    const Cs = [-200, -120, -40, 40, 120, 200];
    let nHyd = 0;
    for (const cx of Cs) for (const cz of Cs) {
      if (nHyd >= 28 || R.next() > .62) continue;
      for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const hx = cx + sx * 14.5, hz = cz + sz * 14.5;
        const z = districtOf(hx, hz);
        if ((z !== 'centro' && z !== 'poligono') || footBusy(hx, hz, 0, .9, .9, .6)) continue;
        brkW(hx, hz, .55, 1.35, [0xd83a4a, 0xe8ecf0, 0xf2c230], 'hydrant', (B, X, Z) => {
          B.box(1.15, .025, 1.15, 0x4a4e5c, X, .025, Z, 0, false);                                  // sombra de contacto
          B.box(.68, .18, .68, 0x7c828e, X, .09, Z);                                                // base metálica
          B.box(.48, .82, .48, 0xd83a4a, X, .56, Z);                                                // cuerpo rojo
          B.box(.58, .12, .58, 0xf2c230, X, .98, Z, 0, false);                                      // aro amarillo
          B.box(.42, .22, .42, 0xd83a4a, X, 1.14, Z);                                               // cúpula
          B.box(.18, .12, .18, 0xe8ecf0, X, 1.3, Z, 0, false);                                      // tuerca superior
          B.box(.78, .22, .22, 0xe8ecf0, X, .74, Z, 0, false);                                      // bocas laterales
        });
        nHyd++;
        break;
      }
    }
    // 2. Máquinas expendedoras japonesas (jihanki) junto a aceras del centro (brillan de noche y sueltan latas de colores)
    const VCOLS = [0xd83a4a, 0x2e86d8, 0xf2f0e6, 0x2ea88a, 0xe88a2e];
    const CANS = [0xff3848, 0x38b8ff, 0x5ad06a, 0xf2c230, 0xf8f8f4, 0xff62b0];
    let nVend = 0;
    for (const p of pieces) {
      if (p.zone !== 'centro' || nVend >= 24 || R.next() > .68) continue;
      const tries = [[24.8, -10, -Math.PI / 2], [-24.8, 10, Math.PI / 2], [10, 24.8, Math.PI], [-10, -24.8, 0]];
      for (const [ox, oz, ry] of tries) {
        const vx = p.cx + ox, vz = p.cz + oz;
        if (footBusy(vx, vz, ry, 1.1, .9, .7)) continue;
        const bc = R.pick(VCOLS);
        brkW(vx, vz, .9, 2.4, [bc, ...CANS], 'vending', (B, X, Z) => {
          putRot(B, X, Z, ry, 2.0, .025, 1.45, 0x4a4e5c, 0, .025, 0, false);                        // sombra de contacto
          putRot(B, X, Z, ry, 1.5, 2.35, .95, bc, 0, 1.18, 0, true);                                // carcasa
          putRot(B, X, Z, ry, 1.56, .16, 1.0, shade(bc, .7), 0, .08, 0, false);                     // pie
          putRot(B, X, Z, ry, 1.24, 1.05, .08, 0x1e2838, 0, 1.62, .46, false);                      // vitrina
          putRot(B, X, Z, ry, 1.18, .96, .06, 0xe8f6ff, 0, 1.62, .49, false, true);                 // panel luminoso de noche (BR.g → M.lamp)
          for (let row = 0; row < 2; row++) for (let col = -2; col <= 2; col++) {
            putRot(B, X, Z, ry, .14, .22, .1, CANS[(row * 3 + col + 6) % CANS.length], col * .21, 1.44 + row * .36, .48, false);   // latas en fila
          }
          putRot(B, X, Z, ry, 1.12, .36, .08, 0x1c1e28, 0, .48, .46, false);                        // bandeja recogida
          putRot(B, X, Z, ry, .22, .32, .06, 0xff5060, .46, .95, .48, false, true);                 // botón iluminado
        });
        nVend++;
        break;
      }
    }
    // 3. Terrazas de cafetería (mesa + sillas + sombrilla a rayas) en zonas de mercado, fuente, escaleras y plaza
    const UCOLS = [0xd83a4a, 0x2e86d8, 0x38b86a, 0xf0a828, 0xe45a84];
    for (const [px, pz] of fx.plazas) {
      const nSet = 2;
      let placed = 0;
      for (let t = 0; t < 18 && placed < nSet; t++) {
        const a = R.rnd(0, TAU), dist = R.rnd(4.5, 13);
        const tx = px + Math.cos(a) * dist, tz = pz + Math.sin(a) * dist;
        if (Math.abs(tx) > 255 || Math.abs(tz) > 255 || footBusy(tx, tz, 0, 1.8, 1.8, .7)) continue;
        const uc = R.pick(UCOLS), ry = R.rnd(0, TAU);
        brkW(tx, tz, 1.5, 3.0, [uc, 0xf4f4ec, 0x9a6a42, 0x3a3e4c], 'cafe', (B, X, Z) => {
          B.box(3.1, .025, 3.1, 0x4a4e5c, X, .025, Z, ry, false);                                   // sombra de contacto
          // mesa central y mástil de sombrilla
          B.box(.18, .9, .18, 0x3a3e4c, X, .45, Z, ry, false);
          B.box(1.35, .12, 1.35, 0xc89a64, X, .92, Z, ry);
          B.box(.14, .18, .14, 0xf8f8f4, X + .28, 1.06, Z - .2, ry, false);                         // taza de café
          B.box(.12, 2.75, .12, 0x3a3e4c, X, 1.45, Z, ry, false);
          // sombrilla a rayas de colores
          B.box(2.75, .28, 2.75, uc, X, 2.75, Z, ry);
          B.box(1.05, .31, 2.8, 0xf4f4ec, X, 2.76, Z, ry, false);
          B.box(1.5, .22, 1.5, shade(uc, 1.12), X, 2.98, Z, ry, false);
          // 2 sillas enfrentadas
          for (const sd of [-1, 1]) {
            putRot(B, X, Z, ry, .58, .5, .58, 0x8a5e3c, sd * 1.05, .25, 0, false);
            putRot(B, X, Z, ry, .14, .58, .58, 0x764e30, sd * 1.28, .72, 0, false);
          }
        });
        placed++;
      }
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
  // explanada portuaria continua y unificada (z = -283..-210,5), muelle, vías de grúa, 3 grúas STS, faro, torre VTS y torres de focos
  {
    setT(0, 0, 0, 1, 1, 0);
    // 1. Gran losa continua de hormigón portuario que une las 5 parcelas, calles intermedias y muelle (rodeando limpio el canal)
    B.box(220, .02, 72.5, 0x747d86, -158, .012, -246.75, 0, false);                                 // terminal oeste (x = -268..-48)
    B.box(300, .02, 72.5, 0x747d86, 118, .012, -246.75, 0, false);                                  // terminal este (x = -32..+268)
    B.box(16.2, .02, 3.6, 0x747d86, -40, .012, -212.3, 0, false);                                   // cabecera norte del canal
    // 2. Franja reforzada del cantil de muelle (z = -283..-264) con juntas cada 16 m y canaleta de drenaje
    B.box(220, .016, 19, 0x66707a, -158, .018, -273.5, 0, false);
    B.box(300, .016, 19, 0x66707a, 118, .018, -273.5, 0, false);
    B.box(220, .02, 2.8, 0x565f68, -158, .022, -281.4, 0, false);                                   // borde oscuro del cantil
    B.box(300, .02, 2.8, 0x565f68, 118, .022, -281.4, 0, false);
    // juntas transversales de losas de hormigón por toda la explanada + línea amarilla de seguridad del cantil y canaleta
    for (let x = -256; x <= 256; x += 16) {
      if (x > CANAL.x0 - 1 && x < CANAL.x1 + 1) continue;
      B.box(.24, .018, 71, 0x616a74, x, .02, -246.5, 0, false);
    }
    B.box(220, .016, .34, 0xdcb848, -158, .028, -264.6, 0, false);                                  // línea amarilla de zona de grúas
    B.box(300, .016, .34, 0xdcb848, 118, .028, -264.6, 0, false);
    B.box(220, .016, .48, 0x3a424c, -158, .027, -266.2, 0, false);                                  // rejilla de drenaje continua
    B.box(300, .016, .48, 0x3a424c, 118, .027, -266.2, 0, false);
    // 3. Vial asfaltado continuo de servicio portuario (este-oeste junto a la ronda norte, z = -218..-211,2) y acceso al puente levadizo
    B.box(536, .018, 6.8, 0x565e68, 0, .023, -214.6, 0, false);
    B.box(536, .016, .24, 0xdce2e8, 0, .031, -211.4, 0, false);
    B.box(536, .016, .24, 0xdce2e8, 0, .031, -217.8, 0, false);
    for (let x = -256; x <= 256; x += 9) B.box(4.2, .016, .24, 0xdcb848, x, .032, -214.6, 0, false);
    // calzada de aproximación al puente levadizo con franjas de aviso amarillas/negras
    for (const [ax, aw] of [[-55, 14], [-25, 14]]) B.box(aw, .018, 10.6, 0x505862, ax, .024, CANAL.bz, 0, false);
    for (const ax of [-49.8, -30.2]) for (let k = -4; k <= 4; k++) B.box(1.1, .02, .9, k % 2 ? 0x1e2028 : 0xf2c230, ax, .029, CANAL.bz + k * 1.1, 0, false);
    // vías metálicas empotradas para las grúas Ship-to-Shore a todo lo largo del cantil (salvo el canal)
    for (const zr of [-280.6, -268.2]) {
      B.box(220, .035, .36, 0x363d48, -158, .034, zr, 0, false);
      B.box(300, .035, .36, 0x363d48, 118, .034, zr, 0, false);
    }
    for (let k = -270; k < 270; k += 4) {
      if (k > CANAL.x0 - 2 && k < CANAL.x1 + 2) continue;
      B.box(2, .4, .5, (k / 4) % 2 ? 0x1a1a24 : 0xe8c870, k, .2, -282.8, 0, false);
    }
    for (let k = -256; k <= 256; k += 24) {
      if (k > CANAL.x0 - 4 && k < CANAL.x1 + 4) continue;
      B.box(.68, .78, .68, 0x2c303a, k, .39, -281.6, 0, true);                                      // bolardo de amarre
      B.box(.86, .2, .86, 0xe8c870, k, .79, -281.6, 0, false);
      B.box(2.1, .6, .42, 0x1e2028, k + 8, .24, -283.1, 0, false);                                  // defensa de goma
      if (Math.abs(k) % 48 === 16) {                                                                // puesto de salvavidas naranja junto al cantil
        B.box(.18, 1.7, .18, 0xe8ecf0, k + 4, .85, -281.4, 0, false);
        B.box(.75, .75, .24, 0xf25e1c, k + 4, 1.35, -281.4, 0, false);
      }
    }
    // detalles en las orillas del canal del puente levadizo (defensas y bolardos)
    for (const cx of [CANAL.x0 - .8, CANAL.x1 + .8]) for (let z = -276; z <= -220; z += 14) {
      if (Math.abs(z - CANAL.bz) < 9) continue;
      B.box(.5, .55, .5, 0x2c303a, cx, .3, z, 0, false);
      B.box(.64, .14, .64, 0xe8c870, cx, .6, z, 0, false);
    }
    // 3 grúas gigantes Ship-to-Shore (STS) en azul/blanco/rojo con plumas de 42 m volando hacia el megacarguero (paso libre de 10 m abajo)
    for (const [gx, colMain, colAcc] of [[-142, 0x2a66a8, 0xf2f2ec], [-6, 0xc83a34, 0xf2f2ec], [66, 0x2a66a8, 0xf2f2ec]]) {
      const zS = -280.6, zN = -268.2, H0 = 28.5;
      for (const z of [zS, zN]) {
        for (const dx of [-3.4, 3.4]) {
          solid(1.35, H0, 1.35, colMain, gx + dx, z, 0, true, false);                               // 4 patas pórtico sobre los raíles
          B.box(2.1, 1.2, 2.2, 0x262c36, gx + dx, .6, z, 0, false);                                 // carro bogie sobre vía
        }
        B.box(8.4, 1.2, 1.6, colMain, gx, 11.5, z, 0, true);                                        // travesaño inferior (paso libre 10,8 m)
        B.box(8.4, 1.4, 1.6, colAcc, gx, 22.0, z, 0, false);
      }
      // gran viga-pluma horizontal de 48 m saliendo hacia el mar (hacia el megacarguero) + tirantes superiores en A
      B.box(3.8, 2.4, 52, colMain, gx, H0 + 1.1, -288, 0, true);
      B.box(4.0, .5, 52.2, colAcc, gx, H0 + 2.4, -288, 0, false);
      // cúspide A-frame superior y tirantes de acero hacia la punta de la pluma
      B.box(3.4, 11.5, 2.2, colMain, gx, H0 + 7.5, -274.4, 0, true);
      B.box(4.2, 1.1, 3.0, colAcc, gx, H0 + 13.4, -274.4, 0, false);
      B.box(.42, .42, 34, 0x2c3442, gx, H0 + 7.5, -290, 0, false);                                  // tirante frontal
      // sala de máquinas blanca + carro operador con spreader sobre el agua
      B.box(5.6, 3.8, 8.8, colAcc, gx, H0 + 3.8, -273, 0, true);
      B.box(5.7, 1.2, 6.4, 0x264c76, gx, H0 + 4.1, -273, 0, false);
      WB.box(5.76, 1.0, 5.8, 0xffe49c, gx, H0 + 4.1, -273, 0, false, true);
      B.box(3.6, 2.2, 4.2, 0xe8a828, gx, H0 - 1.4, -296, 0, true);                                  // carro del operador sobre el canal
      WB.box(3.68, .9, 3.2, 0xfff0b8, gx, H0 - 1.5, -296, 0, false, true);
      for (const dz of [-1.2, 1.2]) B.box(.16, 6.5, .16, 0x262a34, gx, H0 - 5.6, -296 + dz, 0, false);
      B.box(5.8, .55, 2.6, 0xf2c230, gx, H0 - 8.9, -296, 0, true);                                  // spreader amarillo
      fx.beacons.push([gx, H0 + 14.3, -274.4], [gx, H0 + 2.9, -313.5]);
    }
    // faro marítimo a rayas rojas y blancas en el espigón oeste (x = -256, z = -274) con haz giratorio de noche
    {
      const lx = -256, lz = -274;
      solid(10, 3.4, 10, 0x6c7480, lx, lz, 0, true, true);                                          // bastión de piedra del faro
      B.box(10.5, .5, 10.5, 0x8e96a2, lx, 3.55, lz, 0, false);
      const bands = [[5.6, 3.6, 0xf4f4ec], [5.1, 3.6, 0xc83a34], [4.6, 3.6, 0xf4f4ec], [4.1, 3.6, 0xc83a34], [3.6, 3.6, 0xf4f4ec]];
      let y = 3.4;
      for (const [w, h, col] of bands) { solid(w, h, w, col, lx, lz, y, true, false); y += h; }
      B.box(4.8, .55, 4.8, 0x2a303c, lx, y + .25, lz, 0, true);                                     // galería exterior
      B.box(3.1, 2.6, 3.1, 0x8ad8f0, lx, y + 1.8, lz, 0, false);                                    // linterna acristalada
      B.box(2.5, 2.0, 2.5, 0xfff0b0, lx, y + 1.8, lz, 0, false, true);                              // foco interior cálido
      WB.box(3.2, 2.2, 3.2, 0xffe890, lx, y + 1.8, lz, 0, false, true);
      B.box(3.8, .75, 3.8, 0xc83a34, lx, y + 3.45, lz, 0, true);                                    // cúpula roja
      B.box(2.1, .95, 2.1, 0xc83a34, lx, y + 4.25, lz, 0, true);
      B.box(.26, 2.4, .26, 0x3a404c, lx, y + 5.7, lz, 0, false);
      fx.beacons.push([lx, y + 7.1, lz]);
      fx.lighthouse = [lx, y + 1.8, lz];
    }
    // torre de control marítimo (VTS / Autoridad Portuaria) en el extremo este del muelle (x = +252, z = -272)
    {
      const vx = 252, vz = -272;
      solid(9, 4, 9, 0x5c6470, vx, vz, 0, true, true);                                              // base técnica
      solid(5.4, 14, 5.4, 0xe4e8ee, vx, vz, 4, true, false);                                        // fuste blanco
      for (let y = 7; y <= 15; y += 4) B.box(5.6, .8, 5.6, 0x2a4e78, vx, y, vz, 0, false);
      B.box(9.8, 3.6, 9.8, 0xf2f2ec, vx, 19.8, vz, 0, true);                                        // sala de control en voladizo
      B.box(10.0, 1.75, 10.0, 0x224c78, vx, 20.0, vz, 0, false);
      WB.box(10.08, 1.45, 9.4, 0xffe498, vx, 20.0, vz, 0, false, true);                             // luz interior VTS de noche
      B.box(10.5, .45, 10.5, 0x2a66a8, vx, 21.8, vz, 0, false);
      B.box(.45, 5.5, .45, 0x5a6270, vx, 24.7, vz, 0, false);                                       // mástil radar VTS
      B.box(4.2, .35, .4, 0xf4f4ec, vx, 26.8, vz, 0, false);                                        // antena radar
      fx.beacons.push([vx, 27.9, vz]);
    }
    // 6 torres altas de iluminación de la terminal portuaria (iluminan el muelle de noche)
    for (const mx of [-220, -96, -18, 42, 126, 216]) {
      const mz = -267.5;
      solid(.75, 17, .75, 0x5a6270, mx, mz, 0, true, false);
      B.box(1.3, 1.1, 1.3, 0x3b424c, mx, .55, mz, 0, false);
      B.box(3.6, .95, .75, 0x2c323e, mx, 17.3, mz, 0, true);
      B.box(3.2, .6, .22, 0xfff4d4, mx, 17.3, mz - .42, 0, false, true);                            // parrilla de focos hacia el muelle
      WB.box(3.3, .75, .28, 0xfff4d0, mx, 17.3, mz - .45, 0, false, true);
      fx.portFloods.push([mx, 17.1, mz - .5]);
    }
  }
  // boyas de canal en el puerto (enmarcando la fosa del megacarguero; animadas en city-fx.js)
  for (const [bx, bz, bc] of [[-232, -296, 0xd83a4a], [218, -296, 0x2ea86a], [-238, -358, 0x2ea86a], [224, -358, 0xd83a4a], [-40, -290, 0x2ea86a], [-24, -290, 0xd83a4a]]) {
    fx.buoys.push([bx, bz, bc]);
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
  return { M, brk: brkApi, stat: B, anchors, cones, spawn, pieces, win, water, fx };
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
    // la barra sube en cuña y acaba ENCIMA de la cabina (antes moría delante de ella y te estampabas contra el parabrisas)
    const z0 = -L / 2 + .2, z1 = 2.8, z2 = 4.6, z3 = L / 2 - .4, RT = 3.4;
    B.box(.26, .26, z1 - z0 + .3, 0xf2c230, 0, RH, (z0 + z1) / 2 - .15); for (let z = -L / 2 + 1.5; z < z1; z += 4) B.box(.28, .27, .5, 0x2a2a36, 0, RH, z, 0, false);
    B.box(.26, .26, z3 - z2 + .3, 0xf2c230, 0, RT, (z2 + z3) / 2 + .15); B.box(.28, .27, .5, 0x2a2a36, 0, RT, z3 - .6, 0, false);
    B.box(.22, RH - 1.3 + .2, .22, 0x2a2a36, 0, (RH + 1.3) / 2 + .1, 3.7);                                              // puntal bajo la cuña
    for (const z of [5.3, 6.7]) B.box(.22, RT - 2.5, .22, 0x2a2a36, 0, (RT + 2.5) / 2, z);                         // puntales sobre el techo de la cabina
    const W2 = new Batch(); W2.box(.26, .26, Math.hypot(z2 - z1, RT - RH) + .2, 0xf2c230, 0, 0, 0);
    wheels(L, 2.5); return { B, L, w: 2.5, h: 1.4, rail: { a: z0, pts: [[z0, RH], [z1, RH], [z2, RT], [z3, RT]] },
      slope: { B: W2, ang: Math.atan2(RT - RH, z2 - z1), y: (RH + RT) / 2, z: (z1 + z2) / 2 } };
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

export function makeTraffic({ world, boxes, surfs, rails, M, blip, mkCar, seedAt, beamTex }) {
  const cars = [], lanes = LANES.map(l => ({ ...l, p: ringPath(l.h, l.dir), cars: [] }));
  const cache = {};
  const BOX1 = new THREE.BoxGeometry(1, 1, 1);
  const brkOffM = new THREE.MeshBasicMaterial({ color: 0x7c1420 });
  const brkOnM = new THREE.MeshBasicMaterial({ color: 0xff2838, fog: false });
  const sigOnM = new THREE.MeshBasicMaterial({ color: 0xffb820, fog: false });
  const sigOffM = new THREE.MeshBasicMaterial({ color: 0x5a4218 });
  const tBeamM = beamTex ? new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffe6b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) : null;
  const tBeamGeo = tBeamM ? new THREE.PlaneGeometry(5.6, 11).rotateX(-Math.PI / 2).rotateY(Math.PI) : null;
  const tBeams = [];
  let nightK = 0, sigClock = 0;
  const addHeadBeam = (g, zFront) => {
    if (!tBeamM) return;
    const bm = new THREE.Mesh(tBeamGeo, tBeamM);
    bm.position.set(0, .09, zFront + 5.6);
    bm.visible = false; bm.userData.noMini = true;
    g.add(bm); tBeams.push(bm);
  };
  for (const ln of lanes) for (let k = 0; k < ln.n; k++) {
    const type = k % 2 ? 'tow' : 'rail', col = type === 'tow' ? 0xe8803a : pick([0x2e6ac8, 0xd83a4a, 0x3a8a4a, 0x8a3ab0]);   // solo vehículos con rampa o con barra
    const key = type + col; const md = cache[key] || (cache[key] = carModel(type, col));
    if (!md.meshes) { md.meshes = md.B.meshes(M); if (md.slope) for (const m of md.slope.B.meshes(M)) { m.geometry.rotateX(-md.slope.ang).translate(0, md.slope.y, md.slope.z); md.meshes.push(m); } }   // tramo inclinado de la barra (Batch solo gira en Y)
    const g = new THREE.Group(); for (const m of md.meshes) g.add(new THREE.Mesh(m.geometry, m.material));
    // pilotos de freno traseros reactivos (se encienden al frenar ante el jugador o el tráfico)
    const brkLights = [];
    for (const sx of [-.9, .9]) {
      const lm = new THREE.Mesh(BOX1, brkOffM);
      lm.scale.set(.54, .26, .16);
      lm.position.set(sx, type === 'rail' ? .9 : .62, -md.L / 2 + .02);
      g.add(lm); brkLights.push(lm);
    }
    addHeadBeam(g, md.L / 2);
    g.userData.dyn = true; world.add(g);
    const box = { x: 0, z: 0, hw: 1, hd: 1, h: md.h, floor: false, dyn: true }; boxes.push(box);
    let surf = null; if (md.ramp) { surf = { k: 'k', x: 0, z: 0, yaw: 0, w: md.w, L: md.ramp.L, H: md.ramp.H, b: 0, end: md.ramp.L, s: 0, c: 1, dyn: true }; surfs.push(surf); }
    const c0 = {}; let rail = null; if (md.rail) { const P = md.rail.pts, segs = []; let ln0 = 0; for (let i = 0; i + 1 < P.length; i++) { const len = P[i + 1][0] - P[i][0]; segs.push({ ax: 0, az: 0, ah: P[i][1], dx: 0, dz: 1, dh: (P[i + 1][1] - P[i][1]) / len, len, s0: ln0, lz: P[i][0] }); ln0 += len; } rail = { segs, len: ln0, closed: false, minx: 0, maxx: 0, minz: 0, maxz: 0, moving: true, dyn: true }; rails.push(rail); c0.cab = { x: 0, z: 0, hw: 1.3, hd: 1.3, h: 2.5, floor: false, dyn: true }; boxes.push(c0.cab); }
    const c = { ...c0, g, md, box, surf, rail, ln, brkLights, s: k / ln.n * ln.p.len + rnd(-8, 8), v: rnd(8, 10), vmax: rnd(8, 10.5), honk: 0 };
    cars.push(c); ln.cars.push(c);
  }
  if (mkCar) {   // coches de calle de las cinco clases entre los camiones (semilla propia; luego se sigue con la de antes, para no mover nada)
    const keep = Math.random; seedAt && seedAt('g:trafico-clases'); const md = { L: 4.8, w: 2.2, h: 1.5 };
    for (const ln of lanes) for (let k = 0; k < 2; k++) {
      const C = mkCar(), g = C.car; g.userData.dyn = true; world.add(g);
      // intermitentes laterales (parpadean al apartarse del jugador) y haz de faros nocturno
      const sigL = new THREE.Mesh(BOX1, sigOffM), sigR = new THREE.Mesh(BOX1, sigOffM);
      sigL.scale.set(.18, .18, .26); sigR.scale.set(.18, .18, .26);
      sigL.position.set(1.06, .68, 2.05); sigR.position.set(-1.06, .68, 2.05);
      sigL.visible = sigR.visible = false; g.add(sigL, sigR);
      addHeadBeam(g, 2.2);
      const box = { x: 0, z: 0, hw: 1, hd: 1, h: md.h, floor: false, dyn: true }; boxes.push(box);
      const c = { g, C, md, box, surf: null, rail: null, ln, sigL, sigR, s: (k + .5) / 2 * ln.p.len + rnd(-6, 6), v: rnd(9, 11), vmax: rnd(9, 12), honk: 0 };
      cars.push(c); ln.cars.push(c);
    }
    Math.random = keep;
  }
  for (const ln of lanes) ln.cars.sort((a, b) => a.s - b.s);
  function setNight(k) {
    nightK = k;
    if (tBeamM) { tBeamM.opacity = .22 * k; for (const bm of tBeams) bm.visible = k > .05; }
    for (const c of cars) if (c.C) {
      c.C.headM.color.setHex(k > .4 ? 0xfff0b8 : 0xd4d0c2);
      c.C.tailM.color.setHex(k > .2 ? 0xc81e30 : 0x9a1a28);
    }
  }
  function update(dt, S) {
    sigClock += dt;
    const blinkOn = Math.sin(sigClock * 13) > 0;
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
      const braking = tgt < c.v - .6 || c.v < 2.2;
      if (c.brkLights) { const bm = braking ? brkOnM : brkOffM; if (c.brkLights[0].material !== bm) for (const lm of c.brkLights) lm.material = bm; }
      if (c.C) {
        c.C.tailM.color.setHex(braking ? 0xff2838 : nightK > .2 ? 0xc81e30 : 0x9a1a28);
        const dg = c.dodge || 0;
        c.sigL.visible = dg > .2; c.sigR.visible = dg < -.2;
        if (c.sigL.visible) c.sigL.material = blinkOn ? sigOnM : sigOffM;
        if (c.sigR.visible) c.sigR.material = blinkOn ? sigOnM : sigOffM;
      }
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
        const r = c.rail, sy = Math.sin(yaw), cy = Math.cos(yaw);
        for (const g of r.segs) { g.ax = q.x + sy * g.lz; g.az = q.z + cy * g.lz; g.dx = sy; g.dz = cy; }
        const g = r.segs[0], bx = g.ax + sy * r.len, bz = g.az + cy * r.len;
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
  return { update, cars, smash, setNight };
}
