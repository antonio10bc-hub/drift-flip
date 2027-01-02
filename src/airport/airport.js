// Drift Flip · AEROPUERTO: el norte del mapa de la ciudad (se carga aparte, con import(), mientras sale la pantalla de carga).
// Todo este archivo está en coordenadas propias (llegadas al norte, pista al sur). Al terminar de construir, relocate() lo gira 180° y lo pone al
// norte de la ciudad: mundo = (-x, 640 - z). Así se entra por llegadas y la pista queda al fondo. Mismas reglas que la ciudad (DISENO.md):
// cuadrícula de 7×7 celdas de 80 m, una pieza por celda dentro de ±26 m, calles de 28 m (aquí, calles de rodaje),
// cinco zonas con su circuito entrada → salida, enlaces alineados en cada paso y barras dobles en las calles sin paso.
// Al sur, fuera de la cuadrícula, la pista de despegue con su locura: el avión de carga que despega cada ~55 s.
// Tres alturas: el suelo; lo de media altura (alas a 3 m, lomos a 5,6 m, plataformas y aparcamiento); y la CUBIERTA de la terminal a 19,4 m,
// a la que se sube por dos rampas largas desde llegadas y de la que se salta a la PLATAFORMA (las pistas: explanada casi vacía para correr).
// Lo que está en alto es una losa (.y0): por debajo se pasa, así que no hay muros invisibles bajo alas, fuselajes ni la cubierta.
// Cada trozo arranca su azar desde su propia semilla (claves 'a:…'), así que tocar una pieza no mueve las demás.
import * as THREE from 'three';
import { floorMat, skinMat } from '../render/floor.js';
import { glassMat } from '../render/glass.js';
import { AIR_DZ, CELL, IN, LINK_Z1, TERM_H } from '../city/city-grid.js';
import { Batch, makeBrkApi, makeMoverRail } from '../city/map-kit.js';
import { buildZones } from './air-zones.js';
import { buildStories } from './air-stories.js';
import { LIT } from './air-around.js';
import { buildLink } from '../city/city-link.js';
import { BARRIO_CIRCUITS, BARRIO_SPURS, barrioOf } from './air-barrio.js';
import { buildTerminal } from './air-terminal.js';
import { buildTower } from './air-tower.js';
import { arenaOf } from './air-arenas.js';
import { fixRamps, AIR_RAMPS } from '../city/flow-fixes.js';

const rnd = (a = 0, b = 1) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const INK = 0x0f0f1b, YEL = 0xf2c230, WHITE = 0xf0f2f4;
const ci = v => Math.max(-3, Math.min(3, v));

// ---------- zonas y circuitos ----------
export const AIR_ZONES = ['terminal', 'llegadas', 'hangares', 'pistas', 'carga'];
export const LINK_ZONES = ['hoteles', 'mercado'];   // los distritos del barrio van al final para no cambiar las teclas del mapa
export const AIR_NAME = { nudo: 'EL NUDO', hoteles: 'HOTELES', mercado: 'EL MERCADO', terminal: 'TERMINAL', llegadas: 'LLEGADAS', hangares: 'HANGARES', pistas: 'PLATAFORMA', carga: 'CARGA', runway: 'LA PISTA', nave: 'HANGAR GIGANTE', cintas: 'CLASIFICADORA' };
export const AIR_COL = { nudo: '#b08af0', hoteles: '#ff6ab0', mercado: '#40c8b0', terminal: '#8ad8f0', llegadas: '#f2c230', hangares: '#5ad06a', pistas: '#e86a8a', carga: '#ff8a30', runway: '#4a8cff', nave: '#c8e04a', cintas: '#a06aff' };
export const airZoneOf = (i, j) => Math.abs(i) <= 1 ? (j >= 2 ? 'llegadas' : j <= -2 ? 'pistas' : 'terminal') : i <= -2 ? 'hangares' : 'carga';
export const RUNWAY = { x0: -262, x1: 262, z0: -348, z1: -312, zc: -330 };
// CUBIERTA de la terminal (losa a TERM_H sobre las 3×3 celdas del centro y sus calles, con el atrio del carrusel abierto) y PLATAFORMA (explanada de las pistas)
export const ROOF = { x: 126, z0: -112, z1: 114, hole: 26, top: TERM_H, y0: TERM_H - .6 };
export const APRON = { x: 120, z0: -312, z1: -120 };
export const JUMBO_X = 190;   // donde espera el avión de carga antes de despegar (junto a su camión escalera y su rampa de embarque)
const Z0 = 640 + AIR_DZ;   // el centro del aeropuerto cae en (0, 800) del mundo
const localDistrict = (x, z) => arenaOf(-x, Z0 - z) || (z < -290 ? 'runway' : airZoneOf(ci(Math.round(x / CELL)), ci(Math.round(z / CELL))));
// terminal (centro) → llegadas (norte) → hangares; pistas y carga son circuitos cerrados. La salida de cada pieza apunta a la siguiente.
export const AIR_CIRCUITS = {
  terminal: { cells: [[0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1]], closed: true },   // anillo alrededor del carrusel (AIR_SPURS)
  llegadas: { cells: [[1, 2], [1, 3], [0, 3], [0, 2], [-1, 2], [-1, 3]], prev: [1, 1], next: [-2, 3] },
  hangares: { cells: [[-2, 3], [-3, 3], [-3, 2], [-3, 1], [-3, 0], [-2, 0], [-2, 1], [-2, 2]], closed: true },
  pistas: { cells: [[-1, -2], [0, -2], [1, -2], [1, -3], [0, -3], [-1, -3]], closed: true },
  carga: { cells: [[2, 3], [3, 3], [3, 2], [3, 1], [3, 0], [2, 0], [2, 1], [2, 2]], closed: true },
};

// piezas sueltas (fuera de un circuito) y a cuál apuntan
export const AIR_SPURS = { cells: [[0, 0]], to: [[0, 1]] };

// ---------- al mundo ----------
export const airDistrictOf = (x, z) => z < 360 ? 'nudo' : z < LINK_Z1 ? barrioOf(x) : localDistrict(-x, Z0 - z);
export const AIR_ZC = Z0 - RUNWAY.zc;   // eje de la pista
const wCell = ([i, j]) => [-i, Z0 / CELL - j];
export const AIR_CIRCUITS_W = Object.fromEntries(Object.entries(AIR_CIRCUITS).map(([k, c]) => [k, { ...c, cells: c.cells.map(wCell), next: c.next && wCell(c.next), prev: c.prev && wCell(c.prev) }]).concat(Object.entries(BARRIO_CIRCUITS)));
export const AIR_SPURS_W = { cells: [...AIR_SPURS.cells.map(wCell), ...BARRIO_SPURS.cells], to: [...AIR_SPURS.to.map(wCell), ...BARRIO_SPURS.to] };
// gira 180° y traslada todo lo construido (las cajas son simétricas: su giro no cambia)
function relocate({ B, BR, list, cones, anchors, pieces, spawn, boxes, surfs, rails }) {
  const flip = o => { o.x = -o.x; o.z = Z0 - o.z; }, turn = o => { flip(o); o.yaw += Math.PI; };
  for (const L of [B.b, B.h, B.g, BR.b, BR.h, BR.g]) for (const e of L) { e[4] = -e[4]; e[6] = Z0 - e[6]; }
  for (const L of [list, boxes]) L.forEach(flip);
  for (const s of surfs) { turn(s); s.s = -s.s; s.c = -s.c; }
  for (const r of rails) {
    for (const g of r.segs) { g.ax = -g.ax; g.az = Z0 - g.az; g.dx = -g.dx; g.dz = -g.dz; }
    [r.minx, r.maxx, r.minz, r.maxz] = [-r.maxx, -r.minx, Z0 - r.maxz, Z0 - r.minz];
  }
  for (const c of cones) { c[0] = -c[0]; c[1] = Z0 - c[1]; }
  for (const a of anchors) { if (a.x !== undefined) flip(a); if (a.yaw !== undefined) a.yaw += Math.PI; if (a.zc !== undefined) a.zc = Z0 - a.zc; }
  const E = new Set([spawn]);
  for (const p of pieces) {
    p.cell = wCell(p.cell); p.cx = -p.cx; p.cz = Z0 - p.cz; p.yin += Math.PI; p.yout += Math.PI; p.din = p.din.map(v => -v); p.dout = p.dout.map(v => -v);
    E.add(p.entry); if (p.exitAt && typeof p.exitAt === 'object') E.add(p.exitAt);
  }
  for (const e of E) if (Array.isArray(e)) { e[0] = -e[0]; e[1] = Z0 - e[1]; } else { flip(e); if (e.yaw !== undefined) e.yaw += Math.PI; }
}

export function buildAirport({ world, boxes, surfs, rails, grad, railPath, arcPts, seedAt = () => {} }) {
  const M = {
    toon: new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: grad }),
    hull: new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }),
    glow: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, fog: false }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, fog: false }),
  };
  const B = new Batch(), BR = new Batch(), list = [], anchors = [], cones = [];
  // ---- transformación local → mundo de la celda (giro en múltiplos de 90° y espejo en x; escala 1, sin desplazamiento: todo va alineado) ----
  let T;
  const setT = (cx, cz, rho, m) => { T = { cx, cz, rho, m, c: Math.cos(rho), s: Math.sin(rho), odd: Math.round(rho / (Math.PI / 2)) & 1 }; };
  const W = (x, z) => { x *= T.m; return [T.cx + x * T.c + z * T.s, T.cz - x * T.s + z * T.c]; };
  const WY = y => T.rho + T.m * y;
  // ---- kit (coordenadas locales: se entra por z = -32 hacia +z; las rectas salen por z = +32 y los giros por x = +32) ----
  // caja sólida; si empieza en el aire (y0 > 0,3) es una losa: solo choca a su altura y por debajo se pasa (groundH y blocked, en src/drive/, miran .y0)
  // hit: solo la colisión, para lo que se dibuja con un modelo (src/city/modelos.js)
  const hit = (w, h, d, x, z, y0 = 0, floor = false) => { const [X, Z] = W(x, z), b = { x: X, z: Z, hw: (T.odd ? d : w) / 2, hd: (T.odd ? w : d) / 2, h: y0 + h, floor }; if (y0 > .3) b.y0 = y0; boxes.push(b); return b; };
  const solid = (w, h, d, c, x, z, y0 = 0, hull = true, floor = false) => { const [X, Z] = W(x, z); B.box(w, h, d, c, X, y0 + h / 2, Z, T.rho, hull); return hit(w, h, d, x, z, y0, floor); };
  const deco = (w, h, d, c, x, y, z, ry = 0, hull = true, glow = false) => { const [X, Z] = W(x, z); B.box(w, h, d, c, X, y, Z, WY(ry), hull, glow); };
  const pon = (x, z, ry = 0, y = 0) => MOD.enLote(deco, x, z, ry, y);   // dónde va un modelo: pon(x, z, giro, altura)
  const paint = (w, d, c, x, z, y = .04, ry = 0) => deco(w, .02, d, c, x, y, z, ry, false);
  // rampa: se dibuja desde su base b; con hang > 0 es una rampa colgada (solo una losa de ese grosor: por debajo se pasa)
  function ramp(x, z, yaw, w, L, H, b = 0, cols = [0xa8a8b2, 0xb4b4be], lip = true, hang = 0) {
    const [X, Z] = W(x, z), Y = WY(yaw); const s = { k: 'k', x: X, z: Z, yaw: Y, w, L, H, b, end: L, s: Math.sin(Y), c: Math.cos(Y) }; if (hang) s.hang = true; surfs.push(s);
    const n = Math.max(8, Math.round(L / 1.3)), b0 = B.b.length, g0 = B.g.length;
    for (let i = 0; i < n; i++) { const h = b + (i + .6) / n * H, u = (i + .5) * L / n, y0 = hang ? Math.max(0, h - hang) : b; B.box(w, h - y0, L / n, cols[i % cols.length], X + s.s * u, y0 + (h - y0) / 2, Z + s.c * u, Y); }
    if (lip) B.box(w + .2, .22, .3, YEL, X + s.s * (L - .15), b + H, Z + s.c * (L - .15), Y, false, true);
    s.parts = [b0, B.b.length, g0, B.g.length];   // para fixRamps
    return s;
  }
  const qpH = (R, u) => R - Math.sqrt(R * R - u * u);
  function qp(x, z, yaw, w, R, cols = [0xa4a4b0, 0xb0b0bc], back = 0x8e8e9a) {   // cuarto de tubo (misma física que el half pipe del parque)
    const [X, Z] = W(x, z), Y = WY(yaw), dm = R * .96, Hc = qpH(R, dm), s = { k: 'q', x: X, z: Z, yaw: Y, w, R, dm, Hc, end: dm + 3, s: Math.sin(Y), c: Math.cos(Y) }; surfs.push(s);
    for (let i = 0; i < 16; i++) { const u0 = i * dm / 16, u1 = (i + 1) * dm / 16, um = (u0 + u1) / 2, h = qpH(R, um) + .05; B.box(w, h, u1 - u0, cols[i % 2], X + s.s * um, h / 2, Z + s.c * um, Y); }
    B.box(w, Hc, 3, back, X + s.s * (dm + 1.5), Hc / 2, Z + s.c * (dm + 1.5), Y);
    B.box(w + .1, .32, .32, 0xd8dce6, X + s.s * (dm + .1), Hc + .1, Z + s.c * (dm + .1), Y, false, true);
    return Hc;
  }
  const rail = (pts, np = false) => { railPath(pts.map(([x, z, h]) => [...W(x, z), h]), false, np); return rails[rails.length - 1]; };
  const arc = (cx, cz, r, a0, a1, h0, h1 = h0, n = 24) => arcPts(cx, cz, r, a0, a1, h0, h1, n);
  // barra que sigue la curva de un giro (centro en la esquina interior); se recorta para no salir de ±26 m
  const corner = (r, h = 1.2, h2 = h) => { const a = Math.asin(Math.min(1, 7 / r)) + .02; return arc(32, -32, r, Math.PI - a, Math.PI / 2 + a, h, h2, Math.max(10, r * .6 | 0)); };
  const onArc = (r, th) => [32 + r * Math.cos(th), -32 + r * Math.sin(th)];   // punto de la curva de un giro (th de π a π/2)
  const arcYaw = th => Math.atan2(Math.sin(th), -Math.cos(th));                 // rumbo de la marcha en ese punto
  const roofBox = (x, z, w, d, h, c) => { const y = ROOF.top; solid(w, h, d, c, x, z, y, true, true); deco(w + .1, .3, d + .1, YEL, x, y + h - .15, z, 0, false, true); };   // bloque sobre la cubierta (losa)
  const platform = (x, z, w, d, h, c = 0x9c9ca8) => { solid(w, h, d, c, x, z, 0, true, true); deco(w - .4, .06, d - .4, 0xbcbcc6, x, h + .03, z, 0, false); deco(w + .1, .3, d + .1, YEL, x, h - .15, z, 0, false, true); };
  // rompibles: van en su propio lote; romper uno = colapsar sus vértices (sin colisión dura)
  const brk = (x, z, r, h, cols, fn, y0 = 0) => { const [X, Z] = W(x, z), st = [BR.b.length, BR.h.length, BR.g.length]; fn(BR, X, Z, y0); list.push({ x: X, z: Z, r, h: y0 + h, cols, st, en: [BR.b.length, BR.h.length, BR.g.length], broken: false }); };
  const SUIT = [0xd83a4a, 0x3a8ae8, 0xf2c230, 0x5ad06a, 0xe86a8a, 0x2a2a36, 0xff8a30, 0x8a3ab0, 0x2ea88a];
  const suitcases = (x, z, y0 = 0) => brk(x, z, 1.1, 1.8, [pick(SUIT), pick(SUIT), 0xe8c870], (B, X, Z, y) => {
    for (let k = 0; k < 3; k++) { const w = rnd(.7, 1), h = rnd(.5, .7), c = pick(SUIT); B.box(w, h, .45, c, X + rnd(-.3, .3), y + h / 2 + k * .62, Z + rnd(-.3, .3), WY(rnd(-.4, .4))); B.box(.3, .08, .1, INK, X, y + h + k * .62 + .05, Z, WY(0), false); }
  }, y0);
  const cart = (x, z, ry = 0) => brk(x, z, 1.5, 1.9, [0x8a8e96, pick(SUIT), 0xe8c870], (B, X, Z) => {   // carro de equipaje con maletas
    const r = WY(ry); B.box(1.6, .15, 2.6, 0x8a8e96, X, .55, Z, r); for (const a of [-.65, .65]) for (const b of [-1, 1]) B.box(.3, .4, .3, INK, X + a * Math.cos(r) + b * Math.sin(r), .2, Z - a * Math.sin(r) + b * Math.cos(r), r, false);
    for (let k = 0; k < 3; k++) B.box(rnd(.8, 1.2), rnd(.5, .8), rnd(.5, .7), pick(SUIT), X + Math.sin(r) * (k - 1) * .8, .95, Z + Math.cos(r) * (k - 1) * .8, r + rnd(-.3, .3));
  });
  const stanchions = (x, z) => brk(x, z, 2.4, 1.1, [0xc8ccd4, 0xd83a4a], (B, X, Z) => {   // postes de fila con cinta roja
    for (const a of [-2, 0, 2]) { const [px, pz] = W(x + a, z); B.box(.5, .08, .5, 0x8a8e96, px, .04, pz); B.box(.14, 1, .14, 0xc8ccd4, px, .5, pz); }
    const [cx, cz] = W(x, z); B.box(4, .12, .06, 0xd83a4a, cx, .9, cz, WY(0), false);
  });
  const palm = (x, z, y0 = 0) => brk(x, z, 1.2, 6.5, [0x4f9a4a, 0x67b85a, 0x8a6a4a, 0x9a8a78], (B, X, Z, y) => {
    B.box(1.4, .8, 1.4, 0x9a8a78, X, y + .4, Z); for (let k = 0; k < 5; k++) B.box(.45 - k * .03, 1.1, .45 - k * .03, 0x8a6a4a, X + k * .08, y + 1.2 + k * 1.05, Z);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; B.box(.7, .2, 2.8, k % 2 ? 0x4f9a4a : 0x67b85a, X + Math.sin(a) * 1.3, y + 6.2 - (k % 2) * .3, Z + Math.cos(a) * 1.3, a); }
  }, y0);
  const drums = (x, z) => { for (let k = 0; k < 4; k++) { const c = pick([0x2e6ac8, 0xc83a2e, 0x3a8a4a, 0xe8c870]); brk(x + (k % 2) * 1.2, z + (k >> 1) * 1.2, .55, 1.2, [c, 0x2a2a36], (B, X, Z) => { B.box(1, 1.2, 1, c, X, .6, Z); B.box(1.04, .12, 1.04, 0x2a2a36, X, .9, Z, 0, false); }); } };
  const pallets = (x, z, n = 3) => brk(x, z, 1.3, n * .9, [0xb08a5a, 0x6a4a2a, 0xe8c870], (B, X, Z) => {
    for (let k = 0; k < n; k++) { B.box(1.8, .2, 1.8, 0xb08a5a, X, k * .9 + .1, Z, WY(0)); B.box(1.6, .65, 1.6, pick([0xc49a62, 0xe8dcc0, 0x8ab0d8]), X, k * .9 + .55, Z, WY(rnd(-.1, .1))); }
  });
  const cone = (x, z) => cones.push(W(x, z));
  // ---- piezas de decorado ----
  const arrow = (x, z, yaw) => { const fx = Math.sin(yaw), fz = Math.cos(yaw); for (const k of [-1, 1]) deco(.5, .05, 2.6, YEL, x - fx * .7 + fz * k * 1.1, .05, z - fz * .7 - fx * k * 1.1, yaw - k * .6, false); };
  // pared de cristal de la terminal: 4,2 m de grosor y 9 de alto, así sirve de pared de wallride
  const glassWall = (x, z, len, alongZ, h = 9) => {
    const w = alongZ ? 4.2 : len, d = alongZ ? len : 4.2; solid(w, h, d, 0x8ec8dc, x, z);
    for (let a = -len / 2 + 2; a < len / 2 - 1; a += 4) deco(alongZ ? w + .12 : .35, h, alongZ ? .35 : d + .12, 0x3a4a6a, alongZ ? x : x + a, h / 2, alongZ ? z + a : z, 0, false);
    deco(w + .2, .9, d + .2, 0x3a4a6a, x, h - .45, z, 0, false); deco(w + .2, .6, d + .2, 0x5a6878, x, .3, z, 0, false);
  };
  const column = (x, z, h = 15) => { solid(1.2, h, 1.2, 0xe8e8ee, x, z); deco(1.8, .6, 1.8, 0xc8ccd4, x, h - .3, z, 0, false); };
  // cinta transportadora: barra con tracción (te lleva sola a 14-18 m/s) sobre una base gris con banda negra
  const belt = (x, z0, z1, h = 1.1, lift = 16, h1 = h) => {
    const L = z1 - z0, n = Math.max(1, Math.round(L / 2));
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, hh = h + (h1 - h) * t; deco(1.8, Math.max(.2, hh - .25), L / n + .04, 0x5a5e66, x, Math.max(.2, hh - .25) / 2, z0 + t * L, 0, false); deco(1.5, .1, L / n + .04, 0x1a1a24, x, hh - .2, z0 + t * L, 0, false); }
    const r = rail([[x, z0, h], [x, z1, h1]]); r.lift = lift; r.metal = true; return r;
  };
  // cinta en rampa por puntos: losa fina escalonada (por debajo se pasa) con la barra por el centro y maletas a los lados
  const belts = (P, lift, closed = false) => {   // closed: P repite al final su primer punto
    for (let i = 1; i < P.length; i++) { const [xa, za, ha] = P[i - 1], [xb, zb, hb] = P[i], L = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(L / 1.2)), ry = Math.atan2(xb - xa, zb - za);
      for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = xa + (xb - xa) * t, z = za + (zb - za) * t, h = ha + (hb - ha) * t - .75; deco(4.2, .4, L / n + .05, k % 2 ? 0x1a1a24 : 0x2a2a36, x, Math.max(.2, h), z, ry, false); for (const e of [-2.2, 2.2]) deco(.2, .5, L / n + .05, YEL, x + e * Math.cos(ry), Math.max(.3, h + .1), z - e * Math.sin(ry), ry, false); } }
    if (closed) railPath(P.slice(0, -1).map(([x, z, h]) => [...W(x, z), h]), true, true); else rail(P, true);
    return Object.assign(rails[rails.length - 1], { lift, metal: true, steady: .5, bag: true });
  };
  const arch = (x, z) => { for (const a of [-1.8, 1.8]) deco(.4, 3.6, .6, 0xc8ccd4, x + a, 1.8, z, 0); deco(4, .5, .6, 0xc8ccd4, x, 3.75, z, 0); deco(.5, .25, .62, 0x5ad06a, x, 3.75, z, 0, false, true); };
  const screen = (x, y, z, w = 3, ry = 0) => { deco(w, 1.4, .3, 0x1a2a4a, x, y, z, ry); for (let k = 0; k < 3; k++) deco(w * .8, .14, .32, k % 2 ? 0xf2c230 : 0x8ad8f0, x, y + .4 - k * .4, z, ry, false, true); };
  const car = (x, z, c, ry = 0, floor = false, o = {}) => { const b = hit(2.1, 1.4, 4.4, x, z, 0, floor), [X, Z] = W(x, z); MOD.coche(pon(x, z), c, { forma: MOD.formaDe(X, Z), ...o }); return b; };
  const taxi = (x, z) => { car(x, z, YEL, 0, false, { forma: 'sedan', taxi: true }); };
  const bus = (x, z, alongX = false, c = 0x3a8ae8) => {   // autobús de plataforma: techo transitable a 3,4 m
    hit(alongX ? 12 : 3, 3.4, alongX ? 3 : 12, x, z, 0, true); MOD.autobus(pon(x, z, alongX ? Math.PI / 2 : 0), c);
  };
  // avión de pasajeros aparcado, morro hacia +z. Todo lo que está en alto es losa (por debajo de las alas se pasa) y la cola es doble,
  // así el lomo queda libre: opt.tail = rampa por detrás de la cola que llega a ras del techo (5,6 m) y te mete en la barra del lomo;
  // opt.wings = [-1, 1] = rampa pegada al borde de salida de cada ala (3,1 m). Se baja por el morro o saltando del ala.
  const jetliner = (x, z, L = 30, span = 28, liv = 0x3a8ae8, opt = {}) => {
    const fw = 4.2, fy = 1.4, fh = 4.2, top = fy + fh, t0 = z - L / 2, nose = z + L / 2;
    const half = span / 2 - fw / 2, sw = half / 3, te = [];
    hit(fw, fh, L - 4, x, z - 2, fy, true);   // fuselaje de la cola hasta el morro (techo transitable)
    hit(13, .4, 2.8, x, t0 + 2.6, top - .9, true); for (const sd of [-1, 1]) hit(.6, 4.4, 3.4, x + sd * 6.2, t0 + 2.4, top - .5);   // estabilizador, con cola doble en las puntas
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const d = 6 - k * 1.5, zc = z - 1 - k * 1.8; hit(sw + .05, .5, d, x + sd * (fw / 2 + sw * (k + .5)), zc, 2.6, true); te[k] = zc - d / 2; }
    for (const sd of [-1, 1]) hit(2.2, 2.2, 4, x + sd * (fw / 2 + 3.4), z + .8, .5);   // motores (sólidos: se ven, chocan)
    MOD.avion(pon(x, z), { w: fw, h: fh, y: fy, zA: -L / 2, zB: L / 2 - 4, nl: 4.8, c: liv, ala: { sw, d: 6, dd: 1.5, z: -1, dz: 1.8, y: 2.85 }, est: { w: 13, z: 2.6 - L / 2, y: top - .7, d: 2.8 }, mot: [[fw / 2 + 3.4, 1.6, .8, 2.2, 4]], tren: [L / 2 - 5, 1.6, -2] });
    if (opt.spine !== false) rail([[x, t0 + 2.5, top + .5], [x, nose - 5, top + .5]]);
    if (opt.tail) ramp(x, t0 - 13, 0, 3.4, 13, top, 0, [0xd8dce4, 0xb8bcc4], false);
    for (const sd of opt.wings || []) ramp(x + sd * (fw / 2 + sw * 1.5), te[1] - 8, 0, Math.min(3.6, sw * .9), 8, 3.1, 0, [0xd8dce4, 0xb8bcc4], false);
    return { top, wingTop: 3.1, half, fw, t0, nose };
  };
  // avioneta de ala alta, fuselaje a lo largo de x y ala a lo largo de z: el ala lleva una barra a 2,7 m
  const lightPlane = (x, z, c = 0xd83a4a) => {
    hit(8, 1.5, 1.6, x, z, .5); MOD.avioneta(pon(x, z, Math.PI / 2), c);
    return rail([[x + .8, z - 5.4, 2.7], [x + .8, z + 5.4, 2.7]]);
  };
  const uldStack = (x, z, nx, nz, ny, floor = true) => {   // contenedores de avión (ULD) de 2 × 2 × 1,8 m con el canto achaflanado
    const b = solid(nx * 2, ny * 1.8, nz * 2, 0xc8ccd4, x, z, 0, true, floor);
    for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) for (let y = 0; y < ny; y++) {
      const px = x + (a - (nx - 1) / 2) * 2, pz = z + (c - (nz - 1) / 2) * 2;
      deco(2.04, .12, 2.04, 0x8a8e96, px, y * 1.8 + 1.74, pz, 0, false); deco(.08, 1.6, 2.04, y % 2 ? 0x8ab0d8 : 0xe8902e, px + .98, y * 1.8 + .9, pz, 0, false);
    }
    return b;
  };
  const tank = (x, z, r = 4, h = 8) => { solid(r * 2, h, r * 2, 0xe8e8e0, x, z); deco(r * 2.06, h * .2, r * 1.2, 0xe8e8e0, x, h / 2, z); deco(r * 1.2, h, r * 2.06, 0xe8e8e0, x, h / 2, z); deco(r * 2.1, .5, r * 2.1, 0xd83a4a, x, h * .7, z, 0, false); deco(r * 1.6, .4, r * 1.6, 0x8a8e96, x, h + .2, z, 0, false); };
  const heli = (x, z, c = 0xd83a4a, y0 = 0) => { hit(2.4, 2.2, 5, x, z, y0 + .4); MOD.helicoptero(pon(x, z, 0, y0), c); for (const a of [.5, -1.07]) { deco(11, .1, .42, INK, x, y0 + 3.42, z - .3, a, false); deco(11.04, .06, .12, 0x5a5e66, x, y0 + 3.5, z - .3, a, false); } };
  const stairTruck = (x, z, H = 4, L = 9, c = 0xf2c230, lip = true) => { ramp(x, z, 0, 3.2, L, H, 0, [0xd8dce4, 0xb8bcc4], lip); hit(2.6, 2.2, 3.4, x + 3.1, z + 1.9, 0, true); { const p = pon(x + 3.1, z + 1.9); MOD.cabina(p, 2.4, 1.72, 2.5, c, 0, .35); p(2.3, .5, .8, 0x2c2e3a, 0, .9, -1.25, true); for (const e of [-1.05, 1.05]) for (const s of [-1, 1]) MOD.rueda(p, s * 1.05, e, .42, .34); } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) MOD.rueda(pon(x, z), s * 1.66, L * (.42 + k * .2), .4, .24); };   // cabina al lado: la entrada de la rampa queda libre

  // ===================== PIEZAS =====================
  // ---- TERMINAL: vestíbulo de cristal; la estrella son las cintas (barras con tracción que te llevan solas) ----
  const TE = {
    controles: { t: 'S', f() {   // control de seguridad: dos cintas de rayos X (elige carril) con arcos detectores y salto final
      for (const sx of [-1, 1]) { belt(sx * 6, -22, 10, 1.1, 16); for (const z of [-14, -4, 6]) arch(sx * 6, z); deco(2.6, 2.2, 3.4, 0x8a8e96, sx * 6, 1.1, -18, 0); deco(2.62, .5, .4, INK, sx * 6, 1.5, -16.3, 0, false); }
      stanchions(0, -16);
      ramp(0, 14, 0, 8, 6, 2.2);
      for (const sx of [-1, 1]) screen(sx * 15, 4, -6, 4, sx * Math.PI / 2);
    } },
    mostradores: { t: 'S', f() {   // facturación: dos mostradores largos con barra en el canto (izquierda o derecha) y filas en medio
      for (const sx of [-1, 1]) {
        solid(2.4, 1.1, 30, 0xd8d0c0, sx * 9.4, 0, 0, true, true); deco(2.5, .2, 30.1, 0x3a8ae8, sx * 9.4, .9, 0, 0, false);
        rail([[sx * 8.2, -15, 1.45], [sx * 8.2, 15, 1.45]]); ramp(sx * 8.2, -26, 0, 4, 6, 1.6);
        for (const z of [-10, 0, 10]) screen(sx * 10.6, 3.4, z, 2.2, sx * Math.PI / 2);
      }
      stanchions(0, -12);
      ramp(0, 18, 0, 7, 6, 2.4);
    } },
    carrusel: { t: 'S', f() {   // CARRUSEL GIGANTE (centro de la terminal): óvalo de barra con tracción a 4,6 m que no para de girar
      const R = 9, H0 = 4.6, pts = [];
      for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI; pts.push([R * Math.cos(a), 10 + R * Math.sin(a)]); }
      for (let k = 0; k <= 12; k++) { const a = Math.PI + k / 12 * Math.PI; pts.push([R * Math.cos(a), -10 + R * Math.sin(a)]); }
      railPath(pts.map(([x, z]) => [...W(x, z), H0]), true, false); Object.assign(rails[rails.length - 1], { lift: 20, metal: true, label: '¡CARRUSEL!' });
      for (let k = 0; k < pts.length - 1; k += 2) { const [x, z] = pts[k]; deco(1.4, .5, 1.4, 0x1a1a24, x * .86, 1.4, z * .93, 0, false); deco(.9, .7, .5, pick(SUIT), x * .86, 1.95, z * .93, rnd(0, 3)); }   // maletas en la banda de abajo
      solid(9, 2, 15, 0x5a5e66, 0, 0, 0, true, true); deco(9.2, .3, 15.2, YEL, 0, 1.9, 0, 0, false, true);
      solid(3.2, ROOF.top - .4, 3.2, 0x2a2a36, 0, 0); for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const [dx, dz] = [Math.sin(ry) * 1.7, Math.cos(ry) * 1.7]; screen(dx, 9, dz, 2.8, ry); screen(dx, 11, dz, 2.8, ry); }
      for (const sx of [-1, 1]) ramp(sx * R, -27, 0, 5, 7, 3.2);   // trampolines alineados con los dos lados rectos del óvalo
      ramp(0, 19, 0, 7, 6, 2.2);
      // dos cintas suben por el atrio hasta la cubierta, una hacia cada lado
      for (const sx of [-1, 1]) Object.assign(belts([[-18, -24, 1.1], [-18, -18, 1.5], [-18, 23, ROOF.top + .5], [-18, 30, ROOF.top + .7]].map(([x, z, h]) => [x * sx, z * sx, h]), 24), { label: '¡FACTURADO!', comboName: 'FACTURADO', comboPts: 300 });
    } },
    pasarelas: { t: 'S', f() {   // pasillos rodantes: cuatro pasamanos con tracción (cambia de uno a otro: TRANSFER) y salto al final de cada pasillo
      for (const sx of [-1, 1]) {
        deco(3.6, .35, 36, 0x4a5260, sx * 7, .17, 0, 0); deco(3, .04, 35.6, 0x2a2a36, sx * 7, .36, 0, 0, false);
        for (const side of [-1.7, 1.7]) { const r = rail([[sx * 7 + side, -17, 1.1], [sx * 7 + side, 17, 1.1]]); r.lift = 18; r.metal = true; }
        ramp(sx * 7, 19, 0, 4.4, 5, 1.6);
      }
      for (const z of [-10, 10]) { deco(7, 1.6, .3, 0x1a2a4a, 0, 6.5, z); deco(5.5, .3, .32, YEL, 0, 6.8, z, 0, false, true); deco(.15, 3, .15, 0x5a5e66, -3, 8.5, z, 0, false); deco(.15, 3, .15, 0x5a5e66, 3, 8.5, z, 0, false); }
    } },
    escaleras: { t: 'T', f() {   // escalera mecánica arriba (pasamanos con tracción), entreplanta y escalera de bajada hacia la salida
      ramp(0, -26, 0, 8, 14, 5, 0, [0x8a8e96, 0x5a5e66], false); platform(4, -4, 18, 16, 5);
      for (const sx of [-4.4, 4.4]) { const r = rail([[sx, -25, 1.1], [sx, -12.5, 6.1]]); r.lift = 16; r.metal = true; }
      ramp(26, -4, -Math.PI / 2, 8, 13, 5, 0, [0x8a8e96, 0x5a5e66], false);
      rail([[13.5, .5, 6.1], [25.5, .5, 1.1]]); rail([[13.5, -8.5, 6.1], [25.5, -8.5, 1.1]]);
      rail(corner(20));
      glassWall(-24, 1, 50, true); screen(4, 8.5, 3.6, 5);
    } },
    puertas: { t: 'T', f() {   // puertas de embarque: ventanal en L por fuera del giro (wallride en la esquina), bancos con barra en curva
      glassWall(-23.9, 2, 48, true); glassWall(.1, 23.9, 44, false);
      rail(corner(24, .95)); for (const p of corner(24, .5).filter((_, i) => i % 2)) deco(1.4, .5, 1.4, 0x5a6a7a, p[0], .25, p[1], 0);
      ramp(5.5, -13.5, Math.PI / 4, 6, 6, 2);
      solid(4, 1.2, 2, 0xd8d0c0, -16, 8, 0, true, true); screen(-16, 3.6, 9.3, 3);
      for (const [x, z] of [[-10, 18], [-16, 14]]) suitcases(x, z);
    } },
    mirador: { t: 'T', f() {   // mirador de dos alturas sobre las pistas; barandilla que baja hacia la salida
      ramp(-6, -26, 0, 8, 8, 2.4, 0, [0xa8a8b2, 0xb4b4be], false); platform(-6, -11, 14, 14, 2.4);
      ramp(-6, -4, 0, 8, 6, 2.2, 2.4, [0xa8a8b2, 0xb4b4be], false); platform(-6, 8, 14, 12, 4.6);
      rail([[1.6, 8, 5.6], [14, 8, 3.4], [25.5, 8, 1.2]]); rail([[1.6, -11, 3.4], [14, -11, 2.2], [24, -11, 1.2]]);
      rail(corner(22));
      glassWall(-24, 2, 48, true, 10); for (const x of [-12, -6, 0]) deco(1.4, 1.4, 1.4, 0x3a3a46, x, 5.3, 13, 0);   // prismáticos
    } },
    jardin: { t: 'T', f() {   // jardín interior: dos barras en curva paralelas (TRANSFER) y palmeras en jardineras
      rail(corner(26, 1.2)); rail(corner(20.5, 1.2));
      platform(24, -24, 8, 8, .8, 0x6a8a5a); palm(24, -24, .8);
      for (const [x, z] of [[-16, 10], [-8, 18], [-18, 20]]) { solid(4, .8, 4, 0x6a8a5a, x, z, 0, true, true); palm(x, z, .8); }
      deco(20, .05, 20, 0x5aa04a, -12, .05, 12, 0, false);
    } },
    dutyfree: { t: 'S', f() {   // tienda libre de impuestos: pasarela central con salto y escaparates con barra a los lados
      ramp(0, -26, 0, 8, 8, 1.8, 0, [0xe8e0f0, 0xd8d0e4], false); platform(0, -10, 8, 16, 1.8, 0xd8d0e4); ramp(0, -2, 0, 8, 5, 1.4, 1.8, [0xe8e0f0, 0xd8d0e4]);
      ramp(0, 18.5, Math.PI, 9, 9, 2.4, 0, [0xe8e0f0, 0xd8d0e4], false);
      for (const sx of [-1, 1]) {
        rail([[sx * 9, -18, 1.3], [sx * 9, 18, 1.3]]); solid(3, 2.4, 34, 0xf4f0f8, sx * 12.5, 0, 0, true, true); deco(3.1, .3, 34.1, 0xe86a8a, sx * 12.5, 2.3, 0, 0, false, true);
        for (let z = -14; z <= 14; z += 4) { deco(.2, 1.1, 3, 0x2a2a46, sx * 10.95, 1.2, z, 0, false); for (let k = -1; k <= 1; k++) deco(.4, .7, .5, SUIT[(z + 20 + k * 3) % 9], sx * 10.85, 1.1, z + k * .85, 0, false); }
      }
      screen(-20, 5, 0, 5, Math.PI / 2); screen(20, 5, 0, 5, Math.PI / 2);
    } },
  };
  // ---- LLEGADAS: bordillo, aparcamiento, taxis, autobuses; la estrella es saltar de techo en techo ----
  const LL = {
    bordillo: { t: 'S', f() {   // bordillo de llegadas: barra larga, taxis aparcados con trampolín y marquesina
      solid(1.4, .45, 44, 0x9a9aa4, -6, 0, 0, true, true); rail([[-6, -21, .95], [-6, 21, .95]]);
      for (const z of [-16, 0, 16]) { ramp(8, z - 9.5, 0, 4, 4, 1.4); taxi(8, z); }
      for (let z = -18; z <= 18; z += 6) cone(-9, z);
      for (const x of [-14, 15]) { deco(.3, 8, .3, 0x5a5e66, x, 4, -18, 0); deco(.3, 8, .3, 0x5a5e66, x, 4, 18, 0); }
      deco(32, .4, 40, 0xe8e8ee, 0, 8.2, 0, 0); deco(32.1, .3, .4, YEL, 0, 7.9, -20, 0, false, true);
    } },
    parking: { t: 'T', f() {   // aparcamiento de dos plantas: subes, saltas desde el último piso hacia la salida (cartel gigante)
      ramp(-8, -26, 0, 10, 12, 4, 0, [0x8a8e96, 0x9a9ea6], false); platform(-2, -4, 22, 20, 4, 0x8a8e96);
      ramp(-8, 6, 0, 8, 10, 4, 4, [0x8a8e96, 0x9a9ea6], false); platform(-2, 20, 22, 8, 8, 0x8a8e96);
      ramp(4, 18, Math.PI / 2, 6, 5, 1.2, 8);   // trampolín del tejado: hacia la salida
      rail([[9.6, 23, 9], [20, 23, 5], [25.5, 23, 1.2]]);
      for (const [x, z] of [[-10, -10], [-10, 2], [6, -10]]) car(x, z, pick([0xd83a4a, 0x3a8ae8, 0xe8e8ee, 0x2a2a36]), 0, true).h = 4 + 1.4;
      for (const [x, z] of [[-13, -14], [9, -14], [-13, 6], [9, 6]]) deco(.8, 4, .8, 0x6a6e76, x, 2, z, 0, false);
      const [sx, sz] = W(20, 18); anchors.push({ type: 'bigsign', x: sx, z: sz, y: 9.5, yaw: WY(Math.PI / 2), col: 4 });
    } },
    taxis: { t: 'T', f() {   // parada de taxis: dos barras en curva (TRANSFER) y fila de taxis para saltar por encima
      rail(corner(19)); rail(corner(24.5));
      ramp(-15, -27, 0, 4, 5, 1.8); for (const z of [-15, -6, 3]) taxi(-15, z);
      deco(4, .3, 30, 0xe8e8ee, -21, 4, -6, 0); for (const z of [-20, 8]) deco(.3, 4, .3, 0x5a5e66, -21, 2, z, 0, false);
      paint(3, 32, 0xf2c230, -15, -6);
      // tras los taxis, la marquesina de recogida: rampa al techo, giro a lo largo con barra en el borde y rampa de bajada hacia la salida
      ramp(-9.5, 7, 0, 7, 9, 3.4, 0, [0x8a8e96, 0x9a9ea6], false); solid(38, .6, 8, 0xe8e8ee, 0, 20, 2.8, true, true); ramp(28, 20, -Math.PI / 2, 7, 9, 3.4, 0, [0x8a8e96, 0x9a9ea6], false);
      deco(38.1, .3, .3, 0xf2c230, 0, 3.25, 24, 0, false, true); deco(26, .3, .3, 0xf2c230, 6, 3.25, 16, 0, false, true); rail([[-6, 23, 4], [18, 23, 4]]);
      for (const x of [-8, 2, 12]) for (const z of [16.8, 23.2]) solid(.4, 2.8, .4, 0x5a5e66, x, z);
      for (const x of [-3, 7]) { stanchions(x, 20); suitcases(x + 3, 21); } screen(2, 2.1, 16.4, 5);
    } },
    alquiler: { t: 'T', f() {   // alquiler de coches: filas de coches con trampolín (salta la fila) y caseta con barra en el tejado
      for (const [x, z] of [[-18, -8], [-18, 0], [-18, 8], [-10, 16], [-2, 16]]) car(x, z, pick([0xd83a4a, 0x3a8ae8, 0xe8e8ee, 0x5ad06a, 0xff8a30]), 0);
      ramp(-18, -22, 0, 4, 5, 1.8);
      solid(5, 3, 5, 0xe8e8ee, 18, -20, 0, true, true); deco(5.2, .5, 5.2, 0xff8a30, 18, 2.9, -20, 0, false);
      rail(corner(22));
      for (const x of [-22, -14]) paint(.2, 26, 0xf4f4f0, x, 0);
    } },
    autobuses: { t: 'T', f() {   // autobuses de plataforma: rampa al techo del primero, salto al segundo y barra hacia la salida
      ramp(0, -26, 0, 3, 7, 3.4, 0, [0x8a8e96, 0x9a9ea6], false); bus(0, -12.5);
      ramp(0, -7.5, 0, 3, 3, 1, 3.4);
      bus(12, 6, true, 0x5ad06a); rail([[6.4, 7.7, 3.95], [17.6, 7.7, 3.95], [25.5, 7.7, 1.2]]);
      rail(corner(19));
    } },
    helipuerto: { t: 'T', f() {   // helipuerto elevado: subida, pista con la H y barra que baja hacia los hangares
      ramp(-4, -26, 0, 8, 14, 5, 0, [0x8a8e96, 0x9a9ea6], false); platform(-4, -4, 16, 16, 5, 0x5a5e66);
      for (const x of [-6.5, -1.5]) deco(1, .06, 6, 0xf4f4f0, x, 5.08, -4, 0, false); deco(4, .06, 1, 0xf4f4f0, -4, 5.08, -4, 0, false);
      ramp(0, -4, Math.PI / 2, 6, 4, 1, 5);
      rail([[4.6, 3.6, 5.6], [16, 3.6, 3], [25.5, 3.6, 1.2]]);
      heli(-16, 14, 0xd83a4a); rail(corner(20));
    } },
  };
  // ---- HANGARES: aviones aparcados para grindar; la estrella es el hangar-tubo (el único half pipe del mapa) ----
  const HA = {
    hangar: { t: 'S', f() {   // EL hangar: dos cuartos de tubo enfrentados bajo una nave en arco; cubiertas con barra a los lados
      const R = 11, Hc = qp(6, 0, Math.PI / 2, 48, R); qp(-6, 0, -Math.PI / 2, 48, R);
      for (const sd of [1, -1]) { platform(sd * 22, 4, 4.4, 40, Hc); ramp(sd * 22, -26, 0, 4.4, 10, Hc, 0, [0x8a8e96, 0x9a9ea6], false); rail([[sd * 21, -12, Hc + 1], [sd * 21, 22, Hc + 1]]); }
      for (let z = -22; z <= 22; z += 11) for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI; deco(1.2, 1.2, .8, 0x6a7a6a, Math.cos(a) * 24.5, Hc + 2 + Math.sin(a) * 13, z, 0, true); }
      for (const z of [-22, 22]) deco(49, 1, 1, 0x6a7a6a, 0, Hc + 2, z, 0);
      paint(10, 3, YEL, 0, -24); paint(10, 3, YEL, 0, 24);
    } },
    avionetas: { t: 'S', f() {   // fila de avionetas: sus alas son barras cortadas (salta de ala en ala) por la izquierda y por la derecha
      for (const z of [-16, 0, 16]) lightPlane(-7.8, z, pick([0xd83a4a, 0x3a8ae8, 0xf2c230]));
      for (const z of [-8, 8]) lightPlane(6.2, z, pick([0x5ad06a, 0xe86a8a, 0xff8a30]));
      ramp(-7, -27.5, 0, 4, 5, 1.8); ramp(7, -20, 0, 4, 5, 1.8);
    } },
    combustible: { t: 'S', f() {   // depósitos de combustible (wallride) y tuberías-barra cortadas a tramos (TRANSFER)
      tank(-15, -12, 4.2, 9); tank(-15, 10, 4.2, 9);
      rail([[-4, -22, 2], [-4, -4, 2]]); rail([[-4, 4, 2], [-4, 22, 2]]); rail([[.4, -13, 2], [.4, 13, 2]]);
      ramp(-4, -28.5, 0, 4, 5, 1.6);
      hit(3, 3.2, 10, 14, 2, 0, true); MOD.cisterna(pon(14, 3.5), 0xd83a4a, { L: 13, w: 2.96, h: 3.2 });
      ramp(14, -12, 0, 3, 9, 3.2, 0, [0x8a8e96, 0x9a9ea6], false); rail([[15.2, -2.6, 3.7], [15.2, 6.6, 3.7]]);
    } },
    motores: { t: 'S', f() {   // banco de pruebas de motores: la valla antichorro es un trampolín enorme; carril bajo a cada lado
      ramp(0, -8, 0, 12, 10, 6, 0, [0xd83a4a, 0xf4f4f0]); ramp(0, 26, Math.PI, 12, 9, 3, 0, [0xa8a8b2, 0xb4b4be], false);
      for (const sx of [-1, 1]) rail([[sx * 10, -22, 1.3], [sx * 10, 22, 1.3]]);
      MOD.motor(pon(0, -20), 0, 3, 0, 4, 7, 0xd83a4a); for (const s of [-1, 1]) { deco(.4, 1.8, .4, YEL, s * 1.3, .9, -18.2, 0); deco(.4, 1.8, .4, YEL, s * 1.3, .9, -21.8, 0); } deco(3.4, .3, 6, 0x5a5e66, 0, .15, -20, 0);
      for (const [x, z] of [[18, -18], [-18, 14]]) drums(x, z);
    } },
    jet: { t: 'T', f() {   // avión de pasajeros aparcado: rampa de cola al lomo o rampa al ala derecha; del ala o del morro, giro hacia la salida por la barra curva
      jetliner(-8, 0, 32, 28, 0x3a8ae8, { tail: true, wings: [1] });
      rail(corner(22));
    } },
    taller: { t: 'T', f() {   // taller de mantenimiento: andamio con barandilla que baja hacia la salida, morro de avión al fondo
      ramp(-6, -26, 0, 6, 10, 4, 0, [0x8a8e96, 0x9a9ea6], false); platform(-6, -8.5, 10, 14, 4, 0x6a7a6a);
      for (const [x, z] of [[-10.6, -15], [-1.4, -15], [-10.6, -2], [-1.4, -2]]) deco(.3, 4, .3, 0xf2c230, x, 2, z, 0, false);
      rail([[-1, -1, 5], [14, -1, 3], [25.5, -1, 1.2]]); rail([[-11.4, -14, 5], [-11.4, -2, 5]]);
      hit(6, 6, 10, -17, 17, 0, true); MOD.avion(pon(-17, 17), { w: 6, h: 5.4, y: .6, zA: -5, zB: 5, nl: 3.6, c: 0x5ad06a, cola: null }); for (const z of [-3.6, 0, 3.6]) deco(4.4, .6, .8, YEL, -17, .3, 17 + z, 0);
      rail(corner(19)); drums(20, -22);
    } },
    helis: { t: 'T', f() {   // helipuertos en escalera sobre la curva: salta de uno a otro
      const pads = [[163, 1.8], [138, 2.8], [112, 1.8]].map(([deg, h]) => { const th = deg * Math.PI / 180, [x, z] = onArc(32, th); platform(x, z, 8, 8, h, 0x5a5e66); deco(3, .06, .8, 0xf4f4f0, x, h + .08, z, 0, false); return { x, z, h, th }; });
      ramp(pads[0].x, pads[0].z - 10, 0, 6, 6, pads[0].h, 0, [0x8a8e96, 0x9a9ea6], false);
      for (const p of pads.slice(0, 2)) ramp(p.x + Math.sin(arcYaw(p.th)) * 1.2, p.z + Math.cos(arcYaw(p.th)) * 1.2, arcYaw(p.th), 4, 2.6, .9, p.h);
      heli(-14, 8, 0x3a8ae8); heli(-6, 18, 0xf2c230);
      rail(corner(19));
    } },
  };
  // ---- (sigue HANGARES) pantalla antichorro en curva: el cuarto de tubo de fuera acompaña el giro. Va en la esquina del mapa: para lo que venga lanzado antes del muro ----
  HA.antichorro = { t: 'T', f() {
    const C = [0xd83a4a, 0xf4f4f0]; qp(-11, -6, -Math.PI / 2, 30, 9, C); qp(8, 11, 0, 30, 9, C);
    rail(corner(20)); for (const [x, z] of [[20, -22], [14, -18]]) cone(x, z);
  } };
  // ---- CARGA: contenedores de avión, cintas y el carguero gigante (se cruza por dentro) ----
  const CA = {
    carguero: { t: 'S', noScatter: true, f() {   // CARGUERO GIGANTE: entras por el morro abierto, cruzas la bodega y sales por la rampa de cola; cinta al ala y barras en el lomo
      ramp(0, -27, 0, 8, 6, 2, 0, [0x8a8e96, 0x9a9ea6], false); platform(0, 0, 9, 40, 2, 0x6a6e76);
      for (const sx of [-1, 1]) { solid(3, 10, 40, 0xe4e6ea, sx * 6, 0, 0, true, true); rail([[sx * 6, -19, 10.6], [sx * 6, 19, 10.6]]); deco(3.06, .8, 40.1, 0x3a8ae8, sx * 6, 6, 0, 0, false); deco(3.06, .2, 40.1, YEL, sx * 6, 6.8, 0, 0, false); for (let z = -17; z <= 17; z += 2) deco(3.1, .8, .8, 0x2a3a5a, sx * 6, 8, z, 0, false); for (let z = -16; z <= 16; z += 8) deco(3.05, 9.6, .12, 0xb4bac4, sx * 6, 5, z, 0, false); for (const z of [-15, 15]) { deco(3.1, 3.2, 1.8, 0x8a929e, sx * 6, 3.4, z, 0, false); deco(3.16, 3, 1.6, WHITE, sx * 6, 3.4, z, 0, false); } }
      for (let z = -18; z <= 18; z += 4) deco(15, .6, .6, 0xe4e6ea, 0, 10.6, z, 0);
      deco(9, 4, 2, 0xe4e6ea, 0, 13, -21, 0); deco(6, 2, 2, 0x2a3a5a, 0, 11.6, -20.3, 0, false);   // morro levantado (visera abierta)
      for (const sx of [-1, 1]) { solid(16, .8, 8, 0xe4e6ea, sx * 15.5, -2, 8.6, true, true); for (const x of [11, 19]) { MOD.motor(pon(0, 1), sx * x, 7, 0, 2.6, 5, 0x3a8ae8, { pilon: .3 }); } deco(16.02, .5, .4, 0xc4cad4, sx * 15.5, 9, 2.15, 0, false); deco(15, .86, 1.4, 0xc2c8d2, sx * 15.5, 9, -5.2, 0, false); }
      deco(1, 5, 6, 0x3a8ae8, 0, 13, 19, 0); deco(1, 4, 4.6, 0x3a8ae8, 0, 17.4, 19.7, 0); deco(1.08, 7.6, .16, 0x2a5a9a, 0, 14.8, 20.6, 0, false); deco(1.1, 2, 2, WHITE, 0, 16, 19, 0, false); deco(1.2, 1, 1, YEL, 0, 16, 19, 0, false); deco(17.4, .66, 1, 0xc2c8d2, 0, 11, 21.6, 0, false); deco(18, .6, 4, 0xe4e6ea, 0, 11, 20, 0);
      for (const sx of [-1, 1]) for (const z of [-12, -4, 4, 12]) brk(sx * 3.4, z, 1, 1.6, [0xb08a5a, 0x6a4a2a, 0xe8c870], (B, X, Z, y) => { B.box(1.5, 1.5, 1.5, 0xc49a62, X, y + .75, Z, WY(0)); B.box(1.56, .2, 1.56, 0x6a4a2a, X, y + 1.2, Z, WY(0), false); }, 2);
      ramp(0, 15, 0, 8, 5, 1.6, 2);   // rampa de cola: trampolín de salida
      const r = belt(-15, -26, -7, 1.2, 15, 9.9); r.label = '¡CINTA AL CIELO!';
    } },
    uld: { t: 'S', f() {   // funbox de contenedores de avión con barras en los dos cantos; pilas altas a los lados (wallride)
      ramp(0, -24, 0, 8, 7, 3.6, 0, [0xc8ccd4, 0xb8bcc4], false); uldStack(0, -4, 4, 13, 2); ramp(0, 22, Math.PI, 8, 8, 3.6, 0, [0xc8ccd4, 0xb8bcc4], false);
      for (const sx of [-1, 1]) rail([[sx * 3.6, -15, 4.2], [sx * 3.6, 7, 4.2]]);
      uldStack(-17, -8, 3, 6, 4, false); uldStack(17, 8, 3, 6, 4, false);
    } },
    cinta: { t: 'S', f() {   // cinta de carga que sube a 6,6 m, plataforma y trampolín; carriles bajos a los lados
      belt(0, -24, -2, 1.1, 14, 6.6); platform(0, 6, 8, 12, 6, 0x6a6e76); ramp(0, 8, 0, 6, 4, 1, 6); ramp(0, 30, Math.PI, 8, 7, 3, 0, [0xa8a8b2, 0xb4b4be], false);
      for (const sx of [-1, 1]) rail([[sx * 9, -20, 1.3], [sx * 9, 20, 1.3]]);
      for (const z of [-14, 4]) pallets(-16, z); pallets(16, -6, 2);
    } },
    pales: { t: 'S', f() {   // campo de palés que se rompen, con salto por encima y barras a los lados
      for (let k = 0; k < 8; k++) pallets(k % 2 ? 4 : -4, -16 + k * 4.6, 2 + (k % 3 ? 1 : 0));
      ramp(-9, -22, 0, 5, 6, 2.4); ramp(9, -22, 0, 5, 6, 2.4);
      for (const sx of [-1, 1]) rail([[sx * 13, -18, 1.3], [sx * 13, 18, 1.3]]);
      hit(2.4, 1.8, 4, 18, 14); MOD.carretilla(pon(18, 14));
    } },
    almacen: { t: 'T', f() {   // almacén: estanterías altas en L por fuera del giro (techo con barra), rampa de subida
      platform(-15, -6, 4, 30, 5, 0x5a6878); platform(1, 15, 30, 4, 5, 0x5a6878);
      ramp(-15, -28, 0, 4, 7, 5, 0, [0x8a8e96, 0x9a9ea6], false);
      rail([[-13.4, -18, 5.6], [-13.4, 7, 5.6]]); rail([[-12, 13.4, 5.6], [15.5, 13.4, 5.6], [25.5, 13.4, 1.2]]);
      for (let k = 0; k < 6; k++) { deco(4.1, .2, 4.8, 0xff8a30, -15, 1.7 + (k % 2) * 1.6, -18 + k * 5, 0, false); deco(4.8, .2, 4.1, 0xff8a30, -12 + k * 5, 1.7 + (k % 2) * 1.6, 15, 0, false); }
      rail(corner(20)); pallets(16, -20); pallets(20, -16, 2);
    } },
    muelles: { t: 'T', f() {   // muelles de carga: andén en L con barra en el borde y remolques de camión para saltar
      platform(-19, -4, 6, 36, 1.4, 0x6a6e76); platform(2, 19, 36, 6, 1.4, 0x6a6e76);
      rail([[-15.6, -20, 1.9], [-15.6, 14, 1.9]]); rail([[-14, 15.6, 1.9], [20, 15.6, 1.9]]);
      for (const z of [-14, -2]) { hit(8, 4, 2.8, -9, z, 0, true); const p = pon(-9, z, Math.PI / 2); MOD.contenedor(p, 2.8, 2.9, 8, 0xe8e8ee, 0, 1.1, 0); p(2.94, .4, 7.4, 0xd83a4a, 0, 3.2, 0); p(2, .3, 7.8, 0x2c2e3a, 0, .95, 0); for (const e of [-3, -1.9]) for (const s of [-1, 1]) MOD.rueda(p, s * 1.16, e, .45, .36); for (const s of [-1, 1]) p(.18, 1, .18, 0x5a5e66, s * .8, .5, 2.8); }
      ramp(-9, -27, 0, 2.8, 8, 4, 0, [0x8a8e96, 0x9a9ea6], false);
      rail(corner(20));
    } },
    carros: { t: 'T', f() {   // trenes de carros de equipaje en curva (rompibles) y dos barras en curva (TRANSFER)
      rail(corner(19)); rail(corner(24.5));
      for (let k = 0; k < 5; k++) { const th = (160 - k * 13) * Math.PI / 180, [x, z] = onArc(36.5, th); if (Math.abs(x) < 24 && Math.abs(z) < 24) cart(x, z, arcYaw(th)); }
      hit(2.2, 1.5, 3, -16, 14); MOD.tractor(pon(-16, 14), 0, 0xff8a30);
      for (const [x, z] of [[18, -22], [22, -18]]) suitcases(x, z);
    } },
  };
  CA.escaner = { t: 'T', f() {   // túnel de rayos X: la cinta en curva pasa por dentro; por fuera, rampa al techo y barra que baja hacia la salida
    solid(36, .6, 10, 0x5a6878, -2, -9, 6.4, true, true); deco(36.1, .3, 10.1, YEL, -2, 6.85, -9, 0, false, true);
    solid(2.6, 6.4, 10, 0x5a6878, -7.5, -9); solid(1.6, 6.4, 1.6, 0x5a6878, 14.5, -13.2); solid(1.6, 6.4, 1.6, 0x5a6878, -19, -5);
    for (const z of [-13.6, -4.4]) deco(20, .5, .2, 0x5ad06a, 4, 5.9, z, 0, false, true); screen(-7.5, 4, -14.2, 2.4);
    ramp(-16, -30.5, 0, 6, 16.5, 7, 0, [0x8a8e96, 0x9a9ea6], false); rail([[-11, -5.4, 7.6], [8, -5.4, 7.6], [25.5, -3.6, 1.2]]);
    const r = rail(corner(21)); r.lift = 18; r.metal = true;
  } };
  // ---- PLATAFORMA (las pistas): explanada abierta para correr. Una cosa grande por celda, sin relleno, sin enlaces ni calles por dentro ----
  const PI = {
    pasarela: { t: 'T', f() {   // pasarela de embarque (losa: por debajo se pasa): subes al tubo y, desde la rotonda, el brazo que gira (src/airport/air-convoys.js) te lanza hacia la salida o hacia el centro
      ramp(-6, -31.5, 0, 3.6, 13.5, 6, 0, [0x8a8e96, 0x9a9ea6], false); solid(3.6, 2.6, 18, 0xc8ccd4, -6, -9, 3.4, true, true);
      solid(6, 2.6, 6, 0xc8ccd4, -6, 2, 3.4, true, true); deco(6.1, .3, 6.1, YEL, -6, 5.9, 2, 0, false, true);
      { const [x, z] = W(-6, 2); anchors.push({ type: 'bridge', x, z, yaw: WY(Math.PI / 2), d: -T.m * .9 }); }
      for (const [x, z] of [[-6, -14], [-6, 2]]) solid(.8, 3.4, .8, 0x5a5e66, x, z);
      deco(3.7, .3, 18.1, 0x3a8ae8, -6, 5, -9, 0, false);
      rail([[-4.3, -17, 6.6], [-4.3, -1.2, 6.6]]);
      hit(12, 4.4, 4.6, -20, 2, 1.4, true);   // avión en la puerta
      MOD.avion(pon(-20, 2, Math.PI / 2), { w: 4.6, h: 4.4, zA: -6, zB: 6, nl: 3.4, c: 0xe8893a, est: { w: 11, z: -4.4, y: 5.4, d: 2.6 }, cola: 'simple', dh: 4.2, dd: 3.2, tren: [5, 1.5, -2, 1] });
    } },
    escalerilla: { t: 'T', f() {   // camiones escalera en la curva (trampolines) sobre la barra curva
      for (const deg of [150, 118]) { const th = deg * Math.PI / 180, y = arcYaw(th), [ex, ez] = onArc(32, th); const L = 7; ramp(ex - Math.sin(y) * L, ez - Math.cos(y) * L, y, 3.6, L, 3.4, 0, [0xd8dce4, 0xb8bcc4]); }
      rail(corner(20));
    } },
    deshielo: { t: 'T', f() {   // deshielo: el brazo del camión es una barra en curva que sube de 1,2 a 7 m y te suelta en el aire
      rail(arc(32, -32, 32, Math.PI - .24, Math.PI * .63, 1.2, 7, 18));
      for (const deg of [160, 140]) { const [x, z] = onArc(32, deg * Math.PI / 180); const p = pon(x - 6, z + 3); MOD.cabina(p, 2.7, 2.1, 2, 0xff8a30, 0, 2); p(2.8, 1.9, 3.8, 0xff8a30, 0, 2, -1, true); p(2.86, .3, 3.84, WHITE, 0, 1.5, -1); p(2.4, .3, 5.6, 0x2c2e3a, 0, .8, 0); p(1.2, .5, 1.2, 0x5a5e66, 0, 3.2, -1, true); for (const e of [-2, -.9, 1.9]) for (const s of [-1, 1]) MOD.rueda(p, s * 1.2, e, .45, .36); }
      rail(corner(21)); paint(30, 30, 0x5ad06a, -6, 6, .03);
    } },
    balizas: { t: 'T', f() {   // luces de aproximación: barras bajas cortadas a tramos en dos curvas paralelas (salta de una a otra)
      for (let k = 0; k < 4; k++) { const a0 = Math.PI * (.93 - k * .1); rail(arc(32, -32, 28, a0, a0 - .2, 1, 1, 6)); }
      for (let k = 0; k < 4; k++) { const a0 = Math.PI * (.88 - k * .1); if (a0 - .2 > Math.PI * .56) rail(arc(32, -32, 33.5, a0, a0 - .2, 1, 1, 6)); }
      for (let k = 0; k < 10; k++) { const [x, z] = onArc(30.8, Math.PI * (.95 - k * .04)); deco(.5, .3, .5, 0xffe070, x, 1.25, z, 0, false, true); }
      deco(.3, 6, .3, 0x5a5e66, -16, 3, 14, 0); deco(1, .9, 3, 0xff8a30, -16, 5.6, 15.6, 0); deco(.9, .7, 1.4, 0xf4f4f0, -16, 5.6, 17.6, 0);   // manga de viento
    } },
    avion: { t: 'S', f() {   // EL AVIÓN DE LA PLATAFORMA: tres subidas (rampa de cola al lomo o una rampa a cada ala); se baja por el morro
      jetliner(0, 2, 34, 30, 0xd83a4a, { tail: true, wings: [-1, 1] });
    } },
    rotonda: { t: 'S', f() {   // rotonda de derrape: círculo pintado y dos medias barras a su alrededor (izquierda o derecha); el centro, libre para dar vueltas
      const R = 15;
      rail(arc(0, 0, R, -Math.PI / 2 + .32, Math.PI / 2 - .32, 1.1, 1.1, 20)); rail(arc(0, 0, R, Math.PI / 2 + .32, Math.PI * 1.5 - .32, 1.1, 1.1, 20));
      for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; paint(1.6, .7, k % 2 ? YEL : WHITE, Math.cos(a) * (R - 3), Math.sin(a) * (R - 3), .05, -a); }
      paint(4, 4, YEL, 0, 0, .05, Math.PI / 4);
    } },
  };
  const ASSIGN = {
    terminal: { '0,1': TE.mostradores, '-1,1': TE.escaleras, '-1,0': TE.controles, '-1,-1': TE.mirador, '0,-1': TE.pasarelas, '1,-1': TE.puertas, '1,0': TE.dutyfree, '1,1': TE.jardin, '0,0': TE.carrusel },
    llegadas: { '1,2': LL.bordillo, '1,3': LL.parking, '0,3': LL.taxis, '0,2': LL.alquiler, '-1,2': LL.autobuses, '-1,3': LL.helipuerto },
    hangares: { '-2,3': HA.jet, '-3,3': HA.antichorro, '-3,2': HA.avionetas, '-3,1': HA.hangar, '-3,0': HA.taller, '-2,0': HA.helis, '-2,1': HA.motores, '-2,2': HA.combustible },
    carga: { '2,3': CA.almacen, '3,3': CA.muelles, '3,2': CA.uld, '3,1': CA.carguero, '3,0': CA.carros, '2,0': CA.escaner, '2,1': CA.cinta, '2,2': CA.pales },
    pistas: { '-1,-2': PI.escalerilla, '0,-2': PI.avion, '1,-2': PI.pasarela, '1,-3': PI.deshielo, '0,-3': PI.rotonda, '-1,-3': PI.balizas },
  };
  const ROT = {
    terminal: { S: [TE.pasarelas], T: [TE.puertas] }, llegadas: { S: [LL.bordillo], T: [LL.taxis, LL.alquiler] },
    hangares: { S: [HA.avionetas, HA.combustible, HA.motores], T: [HA.jet, HA.taller, HA.helis] },
    carga: { S: [CA.uld, CA.cinta, CA.pales], T: [CA.almacen, CA.muelles, CA.carros] },
    pistas: { S: [PI.avion, PI.rotonda], T: [PI.escalerilla, PI.deshielo, PI.balizas, PI.pasarela] },
  };
  const rot = Object.fromEntries(AIR_ZONES.map(z => [z, { S: 0, T: 0 }]));
  const yawOf = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
  const TAXI_RING = 120;   // por el anillo de calles que rodea la terminal circulan los vehículos de rampa: carriles a ±5 m libres
  const floorBlob = () => { for (let k = 0; k < 30; k++) Math.random(); };   // el suelo lo pinta src/airport/air-ground.js; aquí solo se gasta el mismo azar que antes, para que no se mueva nada
  function hall() { for (const x of [-24, 24]) for (const z of [-24, 24]) column(x, z, ROOF.y0); }   // vestíbulo de la terminal: columnas que sujetan la cubierta
  // relleno: rompibles donde no estorban (nunca en la línea de marcha ni encima de nada)
  function scatter(zone, turn, b0, s0, r0) {
    const kinds = { terminal: [suitcases, palm, (x, z) => stanchions(x, z)], llegadas: [suitcases, palm, cone], hangares: [drums, cone, (x, z) => pallets(x, z, 2)], pistas: [cart, cone, suitcases], carga: [cart, (x, z) => pallets(x, z), drums] }[zone];
    for (let n = 0, tries = 0; n < 3 && tries < 40; tries++) {   // poco relleno: el aeropuerto respira
      const x = rnd(-24, 24), z = rnd(-24, 24);
      if (turn ? Math.abs(Math.hypot(x - 32, z + 32) - 32) < 8 : Math.abs(x) < 7) continue;
      const [X, Z] = W(x, z);
      if (boxes.slice(b0).some(b => Math.abs(X - b.x) < b.hw + 2.5 && Math.abs(Z - b.z) < b.hd + 2.5)) continue;
      if (surfs.slice(s0).some(s => { const dx = X - s.x, dz = Z - s.z, u = dx * s.s + dz * s.c, v = dx * s.c - dz * s.s; return u > -3 && u < s.end + 3 && Math.abs(v) < s.w / 2 + 2.5; })) continue;
      if (rails.slice(r0).some(r => r.segs.some(g => { const t = clamp((X - g.ax) * g.dx + (Z - g.az) * g.dz, 0, g.len); return Math.hypot(X - g.ax - g.dx * t, Z - g.az - g.dz * t) < 3; }))) continue;
      pick(kinds)(x, z); n++;
    }
  }
  let spawn = null, PF = {}; const pieces = [];
  const place = (zone, c, yin, yout, idx, n) => {
    seedAt('a:p' + c);
    const d = ((yout - yin + Math.PI * 3) % TAU) - Math.PI, turn = Math.abs(d) > .5;
    setT(c[0] * CELL, c[1] * CELL, yin, d < 0 ? -1 : 1);
    const cx = c[0] * CELL, cz = c[1] * CELL, [ex, ez] = W(0, -30); let entry = { x: ex, z: ez, yaw: yin };
    let pc = (ASSIGN[zone] || {})[c.join(',')]; const t = turn ? 'T' : 'S';
    if (!pc || pc.t !== t) { const L = ROT[zone][t]; pc = L[rot[zone][t]++ % L.length]; }
    const apron = zone === 'pistas';
    if (!apron) floorBlob(); arrow(0, -24, 0); if (turn) arrow(24, 0, Math.PI / 2); else arrow(0, 24, 0);
    if (zone === 'terminal') hall();
    const b0 = boxes.length, s0 = surfs.length, r0 = rails.length; PF = {};
    pc.f(); if (PF.entry) entry = PF.entry;
    if (apron) PF.noLinkOut = true; else if (!pc.noScatter) scatter(zone, turn, b0, s0, r0);
    pieces.push({ ...PF, zone, idx, n, cell: c, cx, cz, yin, yout, din: [Math.sin(yin), Math.cos(yin)], dout: [Math.sin(yout), Math.cos(yout)], entry, sea: false, r0, r1: rails.length });
    if (!spawn) spawn = { ...entry };
  };
  for (const [zone, cir] of Object.entries(AIR_CIRCUITS)) {
    const cs = cir.cells, n = cs.length;
    cs.forEach((c, k) => {
      const prev = k > 0 ? cs[k - 1] : cir.closed ? cs[n - 1] : cir.prev, next = k < n - 1 ? cs[k + 1] : cir.closed ? cs[0] : cir.next;
      const yin = prev ? yawOf(prev, c) : yawOf(c, next), yout = next ? yawOf(c, next) : yin;
      place(zone, c, yin, yout, k, n);
    });
  }
  AIR_SPURS.cells.forEach((c, k) => { const y = yawOf(c, AIR_SPURS.to[k]); place(airZoneOf(...c), c, y, y, -1, 0); });

  // ===================== CUBIERTA DE LA TERMINAL (tercera altura, TERM_H) =====================
  // Una losa sobre las 3×3 celdas del centro (se pasa por debajo: dentro sigue el vestíbulo) con el atrio del carrusel abierto.
  // Se sube por dos rampas colgadas largas desde llegadas (por las calles x = ±120) y se baja saltando: al sur, tres trampolines
  // lanzan a la plataforma (el central, con cartel gigante); a los lados, barras de borde. Arriba casi no hay nada: es para correr.
  seedAt('a:cubierta'); setT(0, 0, 0, 1);
  {
    const { x: RX, z0, z1, hole: Hh, top, y0 } = ROOF, th = top - y0;
    const slab = (xa, xb, za, zb) => { solid(xb - xa, th, zb - za, 0xe4e8ee, (xa + xb) / 2, (za + zb) / 2, y0, true, true); };
    slab(-RX, RX, Hh, z1); slab(-RX, RX, z0, -Hh); slab(-RX, -Hh, -Hh, Hh); slab(Hh, RX, -Hh, Hh);
    // lucernarios pintados (sin hueco) y bordes amarillos
    for (let x = -112; x <= 112; x += 16) if (Math.abs(x) > Hh + 4) for (const [za, zb] of [[Hh + 6, z1 - 10], [z0 + 14, -Hh - 6]]) deco(6, .04, zb - za, 0x8ec8dc, x, top + .02, (za + zb) / 2, 0, false);
    for (const [w, d, x, z] of [[RX * 2, .5, 0, z1], [RX * 2, .5, 0, z0], [.5, z1 - z0, -RX, (z0 + z1) / 2], [.5, z1 - z0, RX, (z0 + z1) / 2],
      [Hh * 2, .5, 0, Hh], [Hh * 2, .5, 0, -Hh], [.5, Hh * 2, -Hh, 0], [.5, Hh * 2, Hh, 0]]) deco(w + .1, .3, d + .1, YEL, x, top - .1, z, 0, false, true);
    // barras: dos bordes del atrio (los otros dos son la llegada de las cintas) y bordes largos este y oeste (no te caes sin querer)
    for (const sd of [-1, 1]) { rail([[sd * (Hh + 1.2), -Hh + 4, top + .5], [sd * (Hh + 1.2), Hh - 4, top + .5]]); }
    for (const sd of [-1, 1]) rail([[sd * (RX - 1.4), z0 + 10, top + .5], [sd * (RX - 1.4), z1 - 22, top + .5]]);
    // la torre del carrusel asoma por el atrio: su tejado es un islote a la altura de la cubierta
    platform(0, 0, 4, 4, top - .4, 0x2a2a36);
    // RAMPAS DE SALIDAS: de llegadas a la cubierta, colgadas sobre las calles x = ±120 (pilares a los lados; por debajo se pasa)
    const RL = 86, rz = z1 + RL;
    for (const sd of [-1, 1]) {
      ramp(sd * 120, rz, Math.PI, 11, RL, top, 0, [0xc8ccd4, 0xd4d8de], false, .8);
      for (let u = 16; u < RL; u += 14) { const h = top * u / RL - .8; for (const e of [-6, 6]) solid(.8, h, .8, 0x8a8e96, sd * 120 + e, rz - u); }
      arrow(sd * 120, rz + 10, Math.PI);
      // en la línea de la rampa: funbox-lucernario y, al final, trampolín al sur (a la plataforma)
      const fx = sd * 119; ramp(fx, 74, Math.PI, 7, 6, 1.8, top, [0xc8ccd4, 0xb8bcc4], false); roofBox(fx, 61, 7, 14, 1.8, 0x8ec8dc); ramp(fx, 48, 0, 7, 6, 1.8, top, [0xc8ccd4, 0xb8bcc4], false);
    }
    // SALTO DE LA TERMINAL: trampolines en el borde sur, a la plataforma (el central con cartel gigante en el vuelo)
    for (const x of [-119, 0, 119]) ramp(x, z0 + 10, Math.PI, 8, 8, 2.2, top);
    anchors.push({ type: 'bigsign', x: 0, z: z0 - 14, y: top + 3.5, yaw: Math.PI, col: 1 });
  }

  buildTerminal({ solid, deco, rail, rails, railPath, W, ramp, roofBox, arrow, ROOF, setT, belts });

  // ===================== CALLES DE RODAJE =====================
  // Asfalto con línea amarilla y luces azules en los bordes. Igual que en la ciudad: cada paso del circuito lleva un enlace
  // (funbox, barra-puente o salto) alineado con la entrada siguiente; las calles sin paso llevan barras dobles cortadas a tramos (TRANSFER)
  // o mobiliario: camión escalera, bancos, carros o tractor con trampolín.
  setT(0, 0, 0, 1);
  for (let k = -5; k <= 5; k++) B.box(1.1, .02, 7, 0xf4f4f0, 80 + k * 2.2, .04, TAXI_RING, 0, false);   // paso de la terminal a llegadas (sin enlace: por aquí cruza el tráfico)
  B.box(3100, .01, 1226 + AIR_DZ, 0x86b86a, 0, .006, -347 + AIR_DZ / 2, 0, false);   // césped de fondo, desde el barrio del nudo hasta detrás de la pista
  // la plataforma (explanada de las pistas) no tiene calles por dentro: es un solo asfalto claro con líneas de guiado
  const inApron = (x, z) => Math.abs(x) < APRON.x - 8 && z < APRON.z1 - 8 || Math.abs(x) > 128 && z < -50;   // tampoco las explanadas del hangar gigante y la clasificadora (src/airport/air-yards.js)
  for (const c of [-200, -120, -40, 40, 120, 200]) for (const vert of [true, false]) {
    for (let t = -262; t <= 262; t += 16) for (const e of [-9.3, 9.3]) { const [X, Z] = vert ? [c + e, t] : [t, c + e]; if (!inApron(X, Z) && Math.abs(X) > 130) B.box(.4, .35, .4, 0x3a8ae8, X, .18, Z, 0, false, true); }
  }
  function lk(a, b) { return (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])) ? a + '|' + b : b + '|' + a; }
  const pieceOf = c => pieces.find(p => p.cell[0] === c[0] && p.cell[1] === c[1]);
  function footBusy(cx, cz, rho, hw, hl, pad = .8) {   // ¿choca un rectángulo con algo ya construido o con el borde?
    const c = Math.cos(rho), s = Math.sin(rho), ex = Math.abs(c) * hw + Math.abs(s) * hl + 3, ez = Math.abs(s) * hw + Math.abs(c) * hl + 3;
    const x0 = cx - ex, x1 = cx + ex, z0 = cz - ez, z1 = cz + ez;
    const Bx = boxes.filter(b => !(b.y0 > 4) && b.x + b.hw > x0 && b.x - b.hw < x1 && b.z + b.hd > z0 && b.z - b.hd < z1);   // las losas altas (cubierta) no estorban: se pasa por debajo
    const Sx = surfs.filter(q => { const qx = q.x + q.s * q.end, qz = q.z + q.c * q.end, r = q.w / 2 + 1; return Math.max(q.x, qx) + r > x0 && Math.min(q.x, qx) - r < x1 && Math.max(q.z, qz) + r > z0 && Math.min(q.z, qz) - r < z1; });
    const Rx = rails.filter(r => r.maxx > x0 && r.minx < x1 && r.maxz > z0 && r.minz < z1);
    const Ox = list.filter(o => o.x > x0 - 2 && o.x < x1 + 2 && o.z > z0 - 2 && o.z < z1 + 2), Cx = cones.filter(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1);
    for (let u = -hw; u <= hw + 1e-6; u += Math.min(1.5, hw || 1.5)) for (let v = -hl; v <= hl + 1e-6; v += 1.5) {
      const X = cx + u * c + v * s, Z = cz - u * s + v * c;
      if (Math.abs(X) > 266 || Math.abs(Z) > 266) return true;
      for (const b of Bx) if (Math.abs(X - b.x) < b.hw + pad && Math.abs(Z - b.z) < b.hd + pad) return true;
      for (const q of Sx) { const dx = X - q.x, dz = Z - q.z, uu = dx * q.s + dz * q.c, vv = dx * q.c - dz * q.s; if (uu > -pad && uu < q.end + pad && Math.abs(vv) < q.w / 2 + pad) return true; }
      for (const r of Rx) for (const g of r.segs) { const t = clamp((X - g.ax) * g.dx + (Z - g.az) * g.dz, 0, g.len); if (Math.hypot(X - g.ax - g.dx * t, Z - g.az - g.dz * t) < 1.2 + pad) return true; }
      for (const o of Ox) if (Math.hypot(X - o.x, Z - o.z) < o.r + pad) return true;
      for (const [x, z] of Cx) if (Math.hypot(X - x, Z - z) < 1 + pad) return true;
    }
    return false;
  }
  const links = new Map();
  const addLink = (a, b) => { if (!a || !b || Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) return; links.set(lk(a, b), { from: a, to: b }); };
  for (const cir of Object.values(AIR_CIRCUITS)) { const cs = cir.cells; cs.forEach((c, k) => addLink(c, k < cs.length - 1 ? cs[k + 1] : cir.closed ? cs[0] : cir.next)); }
  const LINK = {
    funbox: { hw: 4, hl: 12, f() { ramp(0, -12, 0, 7, 5, 1.8, 0, [0xc8ccd4, 0xb8bcc4], false); platform(0, 0, 7, 14, 1.8, 0x8a8e96); ramp(0, 12, Math.PI, 7, 5, 1.8, 0, [0xc8ccd4, 0xb8bcc4], false); rail([[2.9, -6.5, 2.8], [2.9, 6.5, 2.8]]); for (const z of [-6, 0, 6]) deco(7.05, .12, 1, YEL, 0, 1.75, z, 0, false); } },
    puente: { hw: 1, hl: 13, f() { rail([[0, -13, 1.2], [0, -6, 1.7], [0, 6, 1.7], [0, 13, 1.2]]); } },
    salto: { hw: 4, hl: 12, f() { ramp(0, -12, 0, 7, 6, 2.2); ramp(0, 12, Math.PI, 8, 7, 2.2, 0, [0xa8a8b2, 0xb4b4be], false); } },
  };
  function linkConn({ from, to }) {
    seedAt('a:l' + lk(from, to));
    const mx = (from[0] + to[0]) / 2 * CELL, mz = (from[1] + to[1]) / 2 * CELL, rho = Math.atan2(to[0] - from[0], to[1] - from[1]), c = Math.cos(rho), s = Math.sin(rho);
    if (lk(from, to) === '3,1|3,2') return;   // recta libre delante del carguero: a su bodega se entra centrado
    if (pieceOf(from).noLinkOut || (from[0] === to[0] && from[1] + to[1] === 5 && Math.abs(from[0]) <= 1)) return;   // por la calle central de llegadas circula el tren de autobuses: sin enlaces
    const hint = pieceOf(from).exitAt, e = pieceOf(to).entry, [px, pz] = hint || [e.x, e.z], lat = clamp((px - mx) * c - (pz - mz) * s, hint ? -9 : -5, hint ? 9 : 5);
    const at = (u, v) => [mx + u * c + v * s, mz - u * s + v * c];
    const start = pieceOf(to).idx === 0, lkd = pieceOf(from).linkKind;
    const opts = hint ? (lkd ? [[lkd, 0], [lkd, 1.5], [lkd, -1.5]] : [['salto', 0], ['funbox', 0], ['salto', 4], ['salto', -4]])
      : start ? [['puente', 0], ['puente', 2.6], ['puente', -2.6], ['funbox', 0], ['salto', 5], ['salto', -5]]
      : [['funbox', 0], ['puente', 2.6], ['salto', 0], ['puente', -2.6], ['funbox', 5], ['funbox', -5], ['salto', 6], ['salto', -6]];
    const k0 = hint || start ? 0 : Math.random() * opts.length | 0;
    for (let k = 0; k < opts.length; k++) {
      const [name, off] = opts[(k0 + k) % opts.length], E = LINK[name], [ox, oz] = at(lat + off, 0);
      if (footBusy(ox, oz, rho, E.hw, E.hl)) continue;
      setT(ox, oz, rho, 1); E.f(); return;
    }
  }
  for (const g of links.values()) linkConn(g);
  const ALONG = {
    escalerilla: { hw: 2.5, hl: 9, f() { stairTruck(0, -6, 3, 9); } },
    bancos: { hw: 1.5, hl: 8, f() { solid(1.2, .55, 14, 0x5a6a7a, 0, 0, 0, true, true); rail([[0, -7, 1], [0, 7, 1]]); } },
    carros: { hw: 2, hl: 10, f() { for (let k = 0; k < 4; k++) cart(0, -7.5 + k * 5); } },
    tractor: { hw: 3, hl: 9, f() { ramp(0, -9, 0, 5, 5, 1.6); solid(2.4, 1.6, 4, 0xff8a30, 0, 3); deco(1.8, 1, 1.4, 0x2a3a5a, 0, 2.1, 2.4, 0, false); } },
  };
  const PAIRS = [[-2.25, 2.25], [4, 8.5], [-8.5, -4], [7, 11.5], [-11.5, -7]];
  const railPts = (P, o, a, b, h) => { const pts = []; for (let s = a; s < b; s += 3) pts.push([...P(o, s), h(s)]); pts.push([...P(o, b), h(b)]); return pts; };
  const lines = [];
  for (let i = -3; i <= 2; i++) lines.push({ vert: true, C: i * CELL + 40, segs: [-3, -2, -1, 0, 1, 2, 3].map(j => ({ a: [i, j], b: [i + 1, j], S: j * CELL })) });
  for (let j = -3; j <= 2; j++) lines.push({ vert: false, C: j * CELL + 40, segs: [-3, -2, -1, 0, 1, 2, 3].map(i => ({ a: [i, j], b: [i, j + 1], S: i * CELL })) });
  function longRails(ln, P, k0, k1, pr) {   // barras dobles de varias manzanas: suben a 3,7 m sobre cada cruce y se cortan en tramos alternos
    setT(0, 0, 0, 1);
    const S0 = ln.segs[k0].S - 22, S1 = ln.segs[k1].S + 22, I = []; for (let k = k0; k < k1; k++) I.push(ln.segs[k].S + 40);
    const h = s => { let v = 1.3 + .3 * Math.sin(s / 9); for (const c of I) { const t = clamp((22 - Math.abs(s - c)) / 7, 0, 1); v += (3.7 - v) * t * t * (3 - 2 * t); } return v; };
    pr.forEach((o, w) => {
      const gaps = []; for (let k = k0; k <= k1; k++) if ((k - k0) % 2 === (w ? 0 : 1)) gaps.push([ln.segs[k].S - 5, ln.segs[k].S + 5]);
      let a = S0;
      for (const [g0, g1] of [...gaps, [S1, S1]]) { if (g0 - a > 6) { railPath(railPts(P, o, a, g0, h), false, true); rails[rails.length - 1].metal = true; } a = g1; }
      for (let s = S0 + 1; s < S1; s += 4) { if (I.some(c => Math.abs(s - c) < 15) || gaps.some(([g0, g1]) => s > g0 - .5 && s < g1 + .5)) continue; const [x, z] = P(o, s), hh = h(s); B.box(.16, hh, .16, 0x4a4a56, x, hh / 2, z); }
    });
  }
  function single(ln, P, rho, g, pairs, ring) {
    const r = Math.random(); if (r < .35) return;   // tramo libre: calle de rodaje para correr
    if (pairs.length && r < .7) {
      setT(0, 0, 0, 1); const [o1, o2] = Math.random() < .5 ? pairs[0] : [...pairs[0]].reverse(), h = s => 1.3 + .3 * Math.sin(s / 6);
      railPath(railPts(P, o1, g.S - 22, g.S + 6, h), false, true); railPath(railPts(P, o2, g.S - 6, g.S + 22, h), false, true); return;
    }
    const names = Object.keys(ALONG), k0 = Math.random() * names.length | 0;
    for (let k = 0; k < names.length; k++) {
      const E = ALONG[names[(k0 + k) % names.length]];
      for (const o of ring ? [0] : [0, 4, -4, 7, -7, 10, -10]) { const [x, z] = P(o, g.S); if (footBusy(x, z, rho, E.hw, E.hl)) continue; setT(x, z, rho + (Math.random() < .5 ? Math.PI : 0), 1); E.f(); return; }
    }
  }
  const onRing = (ln, g) => Math.abs(ln.C) === TAXI_RING && Math.abs(g.S) <= TAXI_RING;
  for (const ln of lines) {
    const rho = ln.vert ? 0 : Math.PI / 2, P = (o, s) => ln.vert ? [ln.C + o, s] : [s, ln.C + o];
    const free = ln.segs.map(g => links.has(lk(g.a, g.b)) || (airZoneOf(...g.a) === 'pistas' && airZoneOf(...g.b) === 'pistas') || (ln.vert && ln.C === -120 && g.S === -240) || (ln.vert ? Math.abs(ln.C) === 200 && g.S < -40 || Math.abs(ln.C) === 120 && g.S === -160 : ln.C < 0 && Math.abs(g.S) > (ln.C === -40 ? 160 : 120)) ? null : (onRing(ln, g) ? PAIRS.slice(0, 1) : PAIRS).filter(pr => pr.every(o => { const [x, z] = P(o, g.S); return !footBusy(x, z, rho, .6, 23); })));
    const crossFree = (k, pr) => pr.every(o => { const [x, z] = P(o, ln.segs[k].S + 40); return !footBusy(x, z, rho, .6, 17); });
    for (let k = 0; k < ln.segs.length;) {
      if (!free[k]) { k++; continue; }
      seedAt('a:c' + (ln.vert ? 'v' : 'h') + ln.C + ':' + k);
      let best = { pr: null, e: k };
      for (const pr of free[k]) { let e = k; while (e + 1 < ln.segs.length && e - k < 3 && free[e + 1] && free[e + 1].includes(pr) && crossFree(e, pr)) e++; if (!best.pr || e > best.e) best = { pr, e }; }
      if (best.e > k) longRails(ln, P, k, best.e, best.pr); else single(ln, P, rho, ln.segs[k], free[k], onRing(ln, ln.segs[k]));
      k = best.e + 1;
    }
  }

  // ===================== PISTA DE DESPEGUE (al sur, fuera de la cuadrícula) =====================
  seedAt('a:pista'); setT(0, 0, 0, 1);
  const R = RUNWAY, rl = R.x1 - R.x0;
  B.box(580, .01, 200, 0x86b86a, 0, .006, -378, 0, false);
  B.box(rl, .03, R.z1 - R.z0, 0x34363e, 0, .03, R.zc, 0, false);
  for (const z of [R.z0 + .8, R.z1 - .8]) B.box(rl, .02, .5, 0xf4f4f0, 0, .05, z, 0, false);
  for (let x = R.x0 + 30; x < R.x1 - 30; x += 14) B.box(7, .02, .6, 0xf4f4f0, x, .05, R.zc, 0, false);
  for (const sx of [-1, 1]) {
    for (let k = -4; k <= 4; k++) if (k) B.box(10, .02, 1.6, 0xf4f4f0, sx * (R.x1 - 9), .05, R.zc + k * 3.4, 0, false);   // pianos
    // números de la cabecera: se leen bien desde el avión que llega por ese lado
    const digits = sx > 0 ? '27' : '09', D = { 0: ['111', '101', '101', '101', '111'], 2: ['111', '001', '111', '100', '111'], 7: ['111', '001', '001', '001', '001'], 9: ['111', '101', '111', '001', '111'] };
    [...digits].forEach((ch, n) => D[ch].forEach((row, ry) => [...row].forEach((v, rx) => { if (v === '1') B.box(1.6, .02, 1.6, 0xf4f4f0, sx * (R.x1 - 26) - sx * (4 - ry) * 1.7, .05, R.zc - sx * ((n - .5) * 6.5 + (rx - 1) * 1.7), 0, false); })));
  }
  for (let x = R.x0; x <= R.x1; x += 20) for (const z of [R.z0 - 1.5, R.z1 + 1.5]) B.box(.5, .5, .5, 0xf4f4f0, x, .25, z, 0, false, true);
  for (const x of [-120, 0, 120]) { const L = -282 - R.z1 + 2; B.box(18, .02, L, 0x3c3e46, x, .022, (R.z1 - 282) / 2, 0, false); B.box(.35, .02, L, YEL, x, .034, (R.z1 - 282) / 2, 0, false); }
  // camión escalera pegado al ala del avión aparcado (sube rodando al ala) y tres camiones de intercepción en el borde de la plataforma:
  // trampolines hacia la pista para caer en el avión cuando pasa rodando
  setT(JUMBO_X + 1, R.z1 + 18, Math.PI, 1); stairTruck(0, 4.6, 3.75, 10, 0xd83a4a, false);
  for (const x of [-80, 0, 80]) { setT(x, R.z1 + 18, Math.PI, 1); stairTruck(0, -6, 3.6, 11, pick([0xf2c230, 0xd83a4a, 0x3a8ae8])); }
  // antenas del localizador al final de la pista (barra baja a lo largo) y manga de viento
  setT(0, 0, 0, 1); railPath([[R.x0 - 4, R.zc - 14, 1.6], [R.x0 - 4, R.zc + 14, 1.6]], false, false);
  for (let z = R.zc - 14; z <= R.zc + 14; z += 2) B.box(.25, 1.4, .25, z % 4 ? 0xd83a4a : 0xf4f4f0, R.x0 - 4, .7, z);
  B.box(.3, 7, .3, 0x5a5e66, -180, 3.5, R.z1 + 12); B.box(1.2, 1, 3, 0xff8a30, -180, 6.6, R.z1 + 13.6); B.box(1, .8, 1.6, 0xf4f4f0, -180, 6.6, R.z1 + 15.8);
  anchors.push({ type: 'jumbo', zc: R.zc });

  buildYards({ B, setT, solid, hit, deco, paint, ramp, rail, belts, arrow, screen, drums, pallets, platform, cone });

  relocate({ B, BR, list, cones, anchors, pieces, spawn, boxes, surfs, rails });
  // EL NUDO (src/city/city-link.js): se construye con este mismo kit, ya en coordenadas del mundo, y va en los mismos lotes
  buildLink({ B, seedAt, setT, W, WY, solid, deco, paint, ramp, qp, rail, platform, suitcases, cart, stanchions, palm, drums, pallets, cone, arrow, screen, car, taxi, bus, brk, hit, pon, boxes, surfs, rails, pieces, anchors });
  buildTower({ B, setT, solid, deco, paint, arrow, rail, rails, boxes, anchors });
  const tools = buildZones({ B, BR, list, cones, seedAt, setT, W, solid, hit, pon, deco, palm, suitcases, stanchions, cone, drums, pallets, cart, brk, boxes, surfs, rails, pieces }, LIT, AIR_DZ);
  buildStories({ B, setT, seedAt, solid, deco, arrow, rail, rails, railPath, brk, suitcases, stanchions, cone, drums, pallets, cart, anchors }, tools);
  buildAround({ B });
  buildEdges({ B, seedAt }, LIT);
  const deck = buildGround({ B, BR, seedAt, list, boxes, surfs, rails });
  buildEvents({ B });
  fixRamps(surfs, B, AIR_RAMPS);   // salidas corregidas a mano (src/city/flow-fixes.js)

  for (const m of B.statMeshes({ ...M, toon: glassMat(skinMat(M.toon.clone())) })) { m.userData.k = .7; world.add(m); }   // los detalles de menos de 1 píxel no se dibujan (en la ciudad, .7)
  {   // la pintura de la cubierta de la terminal
    const { cv, x0, x1, z0, z1 } = deck, tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.magFilter = THREE.NearestFilter; tex.anisotropy = 8;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), floorMat(new THREE.MeshToonMaterial({ map: tex, gradientMap: grad, alphaTest: .5 })));
    o.position.set((x0 + x1) / 2, ROOF.top + .05, (z0 + z1) / 2); o.userData.dyn = true; world.add(o);
  }
  const brkApi = makeBrkApi(BR, list, M, world);
  return { M, brk: brkApi, stat: B, anchors, cones, spawn, pieces };
}

// ===================== LOCURA DE LAS PISTAS: EL AVIÓN DE CARGA QUE DESPEGA =====================
// (x de la pista en coordenadas propias: en el mundo rueda y despega de oeste a este.) Entra rodando y espera 20 s en la cabecera: un camión escalera pegado al ala y, detrás de la cola, una rampa de embarque
// hidráulica que sale del suelo cuando el avión para y llega a ras del techo (se sube rodando y el lomo te engancha solo). Luego acelera por la pista y despega.
// Su lomo es una barra, el techo y las alas son suelo que te lleva. Si sigues encima al despegar: ¡DESPEGUE!; al salir del mapa te suelta
// en el aire (con el paracaídas). Barras móviles como las de src/city/locuras2.js: se definen en el marco del avión y se recolocan cada frame.
export function makeJumbo(H) {
  const { world, part, glow, BOX, bake, railPath, rails, boxes, surfs, drawPoly, mat, RAIL, HULL, addCombo, showTrick, pop, sfx, spawn, V, zc } = H;
  const S = H.S;
  const MT = { r: mat(RAIL), i: HULL, s: mat(0x2a2a36) };
  const g = new THREE.Group(); g.userData.dyn = true; g.rotation.order = 'YXZ'; world.add(g);
  const RED = 0xd83a4a, BLUE = 0x2e5ab8;
  MOD.avion(MOD.enGrupo(g, part, glow), { w: 5.4, h: 5.6, y: 1.8, zA: -17, zB: 17, nl: 5, c: RED, c2: BLUE, carga: true, ala: { sw: 6, d: 9, dd: 2.4, z: 1, dz: 2.4, y: 3.4, e: .7 }, est: { w: 16, z: -18.5, y: 6.4, d: 4 }, dx: 7.4, dh: 6.5, dd: 4.4, mot: [[8, 1.75, 3.6, 2.6, 5], [14, 1.75, 1.2, 2.6, 5]], tren: [15, 2.4, -1, 3] });
  part(g, 4.4, 4.2, 4, WHITE, 0, 5.2, -19); part(g, 3, 3, 3, WHITE, 0, 5.8, -22.2); part(g, 1.6, 1.6, 1.6, WHITE, 0, 6.2, -24.2); part(g, 4.46, .6, 3.8, RED, 0, 4.4, -19, false); part(g, .7, .7, .4, 0x2c2e3a, 0, 6.2, -25.1, false);   // cono de cola: el lomo queda libre hasta la punta
  // rótulo en los dos costados
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace;
  const drawLogo = () => { const x = cv.getContext('2d'); x.clearRect(0, 0, 512, 64); x.font = "44px 'Dela Gothic One', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#d83a4a'; x.fillText('DRIFT FLIP CARGO', 256, 36); tex.needsUpdate = true; };
  drawLogo(); document.fonts?.ready.then(drawLogo);
  for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(20, 2.5), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); m.position.set(sd * 2.76, 6.6, -2); m.rotation.y = sd * Math.PI / 2; g.add(m); }
  bake(g, { geo: BOX });
  // barras: el lomo (de cola a morro) y el borde de salida de cada ala
  const movers = [], { moverRail: mkMover, placeRail } = makeMoverRail(railPath, rails, drawPoly, MT);
  const moverRail = (pts, opt = {}) => { const r = mkMover(g, pts, opt); movers.push(r); return r; };
  moverRail([[0, 7.7, -15], [0, 7.7, 15]], { label: '¡LOMO DEL AVIÓN!', comboName: 'AVIÓN', comboPts: 300 });
  for (const sd of [-1, 1]) moverRail([[sd * 3.4, 4.1, -3.6], [sd * 20, 4.1, -8.2]], { label: '¡ALA!', comboName: 'ALA', comboPts: 250 });
  // suelos que se mueven con el avión (techo y alas): quien está encima viaja con él. Rumbo fijo: este (+x), así que las cajas no giran
  const YAW = Math.PI / 2;
  // Cada caja, a la medida de lo que se ve: el ala son tres tramos cada vez más estrechos y atrasados, y por debajo se pasa (también bajo la panza). Solo paran los motores y el tren (de más de 3 m: por debajo de eso una caja es suelo y te subiría)
  const mk = (along, side, hw, hd, top, low, floor = true) => { const b = { x: 0, z: 0, hw, hd, h: top, y0: low, floor, dyn: true, off: false, ox: along, oz: side, alto: top, low }; boxes.push(b); return b; };   // along: hacia el morro · side: a un lado
  const parts = [mk(-3.4, 0, 20.4, 2.7, 7.4, 1.8)], stops = [mk(15, 0, .7, .5, 3.05, 0, false)];   // el techo llega hasta la cola
  for (const sd of [-1, 1]) {
    for (let k = 0; k < 3; k++) parts.push(mk(1 - k * 2.4, sd * (5.7 + k * 6), 4.5 - k * 1.2, 3, 3.75, 3.05));
    for (const [x, z] of [[8, 3.6], [14, 1.2]]) stops.push(mk(z, sd * x, 2.5, 1.3, 3.05, 0, false)); stops.push(mk(-1, sd * 2.4, 1.7, .5, 3.05, 0, false));
  }
  const J = { t: 0, n: 0, x: -430, y: 0, v: 0, pitch: 0, dx: 0, dz: 0, aboard: false, lifted: false, roll: false, race: false, hold: false };   // race: sale a tope (carrera de src/airport/air-events.js); hold: espera fuera del mapa
  const A = 3.4, VR = 38, TR = VR / A, WX = JUMBO_X, ROLL = 32, X0 = WX - .5 * A * TR * TR, AR = 9, TRR = Math.sqrt(2 * (WX - X0) / AR);   // AR: aceleración en carrera; despega en el mismo sitio, pero antes
  const pose = t => {
    if (t < 12) { const k = t / 12; return [430 - (430 - WX) * (1 - (1 - k) * (1 - k)), 0, 2 * (430 - WX) / 12 * (1 - k), 0]; }
    if (t < ROLL) return [WX, 0, 0, 0];
    const u = t - ROLL, a = J.race ? AR : A, T1 = J.race ? TRR : TR, v1 = a * T1; if (u < T1) return [WX - .5 * a * u * u, 0, a * u, u > T1 - 1.2 ? (u - T1 + 1.2) / 1.2 * .08 : 0];
    const w = u - T1; return [X0 - (v1 * w + .75 * w * w), 4 * w + .3 * w * w, v1 + 1.5 * w, .08];
  };
  const end = () => ROLL + (J.race ? TRR : TR) + 11.5;
  // rampa de embarque hidráulica detrás de la cola: plana mientras el avión llega rodando por encima; sube cuando para y baja 6 s después de que empiece a rodar
  const RLEN = 20, RTOP = 7.4, rx0 = -(WX + 24 + RLEN), rg = new THREE.Group(); rg.userData.dyn = true; rg.position.set(rx0, 0, zc); rg.rotation.y = Math.PI / 2; world.add(rg);
  for (let i = 0; i < 16; i++) { const h = (i + .6) / 16 * RTOP, u = (i + .5) * RLEN / 16; part(rg, 4.4, h, RLEN / 16, i % 2 ? 0xd8dce4 : 0xb8bcc4, 0, h / 2, u); }
  part(rg, 4.6, .3, .4, 0xf2c230, 0, RTOP - .15, RLEN - .2, false, glow(0xf2c230));   // labio amarillo
  bake(rg, { geo: BOX });
  const rs = { k: 'k', x: rx0, z: zc, yaw: Math.PI / 2, w: 4.4, L: RLEN, H: RTOP, b: 0, end: RLEN, s: 1, c: 0 }; surfs.push(rs);
  for (let i = -2; i <= 2; i++) part(world, .5, .04, 1, i % 2 ? INK : 0xf2c230, rx0 - .6, .02, zc + i * 1.1, false);   // franjas de aviso en el suelo
  const rampK = t => clamp(Math.min(t - 12.5, ROLL + 6 - t) / 1.5, .04, 1);
  J.place = (dt = 0) => {
    const [px, y, v, p] = pose(J.t), x = -px; J.dx = x - J.x; J.dz = 0; J.x = x; J.y = y; J.v = v; J.pitch = p;
    const k = rampK(J.t); rs.H = RTOP * k; rg.scale.y = k;
    g.position.set(x, y, zc); g.rotation.set(-p, YAW, 0);
    for (const r of movers) placeRail(r, x, y, zc, YAW, dt);
    for (const L of [parts, stops]) for (const b of L) { b.x = x + b.ox; b.z = zc + b.oz; b.h = y + b.alto; b.y0 = b.low && y + b.low; }
  };
  const onIt = s => s.grind ? movers.includes(s.grind.r) : parts.some(b => !b.off && Math.abs(s.x - b.x) <= b.hw && Math.abs(s.z - b.z) <= b.hd && Math.abs(s.y - b.h) < .7);
  J.update = (dt, live) => {
    const s = S();
    J.t += dt; if (J.t > end()) { if (J.hold) J.t = end(); else { J.t = 0; J.n++; J.lifted = J.roll = J.race = false; } }
    J.place(dt);
    // en el aire, las cajas solo existen si estás encima (si no, pasar por debajo te subiría al avión)
    J.free = Math.max(0, (J.free || 0) - dt);   // tras soltarte, el avión deja de ser suelo un rato (si no, te volvería a recoger)
    for (const b of stops) b.off = J.y > .4;
    for (const b of parts) b.off = J.free > 0 || (J.y > .4 && !(Math.abs(s.x - b.x) <= b.hw + 1 && Math.abs(s.z - b.z) <= b.hd + 1 && s.y > b.h - 2.5));
    if (live && s.grounded && !s.grind) for (const b of parts) { if (b.off || Math.abs(s.y - b.h) > .45 || Math.abs(s.x - b.x) > b.hw || Math.abs(s.z - b.z) > b.hd) continue; s.x += J.dx; s.z += J.dz; break; }
    const aboard = J.aboard = live && onIt(s);
    if (J.t > ROLL && !J.roll) { J.roll = true; sfx('horn', J.x, 4, zc); }
    if (J.y > 2.5 && !J.lifted) { J.lifted = true; sfx('catapult', J.x, 4, zc); if (aboard) showTrick('¡DESPEGUE!', addCombo('DESPEGUE', 800)); }
    if (aboard && J.y > 26) {   // ya muy alto: te suelta en el aire y caes con el paracaídas dentro del mapa
      s.grind = null; s.grounded = false; s.vy = 9; s.vx = J.v * .3; s.vz = 0; s.railCd = .5; s.trauma = Math.min(1, s.trauma + .4); J.free = 2.5;
      showTrick('¡SALTO DEL AVIÓN!', addCombo('PARACAIDISTA', 1200));
    }
    if (J.v > 4 && Math.random() < .7) for (const sd of [-1, 1]) spawn(0xe8e8f0, V(J.x - 6, J.y + 1.9, zc + sd * 11), V(-rnd(2, 6) - J.v * .1, rnd(0, 1.5), rnd(-1, 1)), 1.4, .9, { drag: 1.2, grow: true });
  };
  J.place();
  return {
    J, update: J.update, end, ROLL,
    marker: () => [J.x, zc, '#f4f4e8'],
    snap(a) { a.push(J.t, J.race ? 1 : 0); },
    show(w, i) { J.t = w[i]; J.race = !!w[i + 1]; J.place(0); return i + 2; },
  };
}
import * as MOD from '../city/modelos.js';
export { makeBarrioLife } from './air-barrio.js';
export { makeEvents } from './air-events.js';
export { ARENA_ZONES, ARENA_CIRCUITS, arenaPieces } from './air-arenas.js';
import { buildEvents } from './air-events.js';
export { LINK_CIRCUIT, makeLinkTrain } from '../city/city-link.js';
export { makeTerminalLife } from './air-terminal.js';
import { buildYards } from './air-yards.js';
import { buildAround } from './air-around.js';
import { buildEdges } from './air-edges.js';
export { makeEdges } from './air-edges.js';
import { buildGround } from './air-ground.js';
import { TAU, clamp } from '../core/math.js';
export { makeAround } from './air-around.js';
export { makeStories } from './air-stories.js';
export { makeYardLife } from './air-yards.js';
export { makeConvoys } from './air-convoys.js';
export { makeSquadron } from './air-tower.js';
