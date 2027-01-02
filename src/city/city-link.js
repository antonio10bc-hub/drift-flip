// Drift Flip · EL NUDO: lo que une la ciudad (z < 268) con el aeropuerto (z > 374). DISENO.md §18.
// Arriba, la autopista: un tablero a 18 m sobre la calle que separa los dos mapas, por el que cruza el tráfico del horizonte (city-vistas.js).
// Se sube desde la calle por seis rampas y por el parking en espiral, y dos ramales la llevan a la cubierta de la terminal.
// Abajo, el barrio del aeropuerto: una fila de siete celdas (j = 4), de este a oeste, que termina en la zona de carga.
// De lado a lado, el tren colgante: su vía es una barra que sale de la calle de la ciudad y baja a la cubierta de la terminal.
// Se construye con el kit del aeropuerto (airport.js lo llama al final, ya en coordenadas del mundo), en los mismos lotes. Semillas 'a:n…'.
import * as THREE from 'three';
import { buildBarrio } from '../airport/air-barrio.js';
import { LIT } from '../airport/air-around.js';
import { CELL, AIR_DZ, DECK, deckY, LINK_Z0, LINK_Z1, TERM_H } from './city-grid.js';
import { enGrupo, rueda, vagon } from './modelos.js';

const HP = Math.PI / 2, YEL = 0xf2c230, WHITE = 0xf4f4f0, INK = 0x0f0f1b;
const ASPH = 0x34363e, CONC = 0x9a9ea8, BEAM = 0x6a7080, PIER = 0x7e8796, BAR = 0x8c94a2;
const JN = 4, CZ = JN * CELL;                       // fila de celdas del barrio
export const LINK_CIRCUIT = { cells: [3, 2, 1, 0, -1, -2, -3].map(i => [i, JN]), next: [-3, JN + 1] };
const TRAIN = { x: 52, y: 27, z0: 212, z1: 500 + AIR_DZ };   // vía: eje, altura y tramo llano
const BR = { x: 40, w: 11, z1: 526 + AIR_DZ, y1: TERM_H };     // ramales a la cubierta de la terminal

export function buildLink(K) {
  const { B, seedAt, setT, solid, deco, paint, ramp, qp, rail, platform, suitcases, cart, palm, drums, cone, arrow, car, taxi, bus, pon, stanchions, boxes, surfs, rails, pieces } = K;
  const DARK = [0x3a3d46, 0x42454f], GREY = [0xa8a8b2, 0xb4b4be], glow = (w, h, d, c, x, y, z) => deco(w, h, d, c, x, y, z, 0, false, true);
  const world = () => setT(0, 0, 0, 1);
  // ¿hay sitio en el suelo para un pilar? (rampas, barras y cajas del aeropuerto; las de la ciudad se miraron al elegir la vía)
  const clear = (x, z, r) => !boxes.some(b => Math.abs(b.x - x) < b.hw + r && Math.abs(b.z - z) < b.hd + r && !(b.y0 > 14))
    && !surfs.some(s => { const dx = x - s.x, dz = z - s.z, u = dx * s.s + dz * s.c, v = dx * s.c - dz * s.s; return s.b < 14 && u > -7 - r && u < s.end + 7 + r && Math.abs(v) < s.w / 2 + r; })
    && !rails.some(q => q.segs.some(g => { const t = Math.max(-6, Math.min(g.len + 6, (x - g.ax) * g.dx + (z - g.az) * g.dz)); return g.ah < 14 && Math.hypot(x - g.ax - g.dx * t, z - g.az - g.dz * t) < r + 1.4; }));

  LIT.length = 0; buildBarrio(K, LIT, AIR_DZ);   // primero el barrio: los pilares de la autopista y del tren se ponen donde él deja sitio

  // ===================== SUELO =====================
  seedAt('a:n-suelo'); world();
  // el suelo del barrio lo pinta src/airport/air-ground.js, con el resto del norte

  // ===================== AUTOPISTA =====================
  const D = DECK, F = D.flat, zS = D.z - D.w / 2, zN = D.z + D.w / 2;
  solid(F * 2, 1.2, D.w, 0x3c3f49, 0, D.z, D.y - 1.2, true, true);
  for (const sx of [-1, 1]) ramp(sx * F, D.z, sx * HP, D.w, D.x1 - F, D.top - D.y, D.y, DARK, false, 1.2);
  // tramos de barandilla con huecos donde entran rampas, ramales, parking y estación
  const END = 240;   // las barras acaban antes del borde del mapa: queda sitio para bajar y dar la vuelta
  const edge = (z, gaps) => {
    const G = [...gaps.map(([a, b]) => [Math.min(a, b), Math.max(a, b)]), [END, END]].sort((a, b) => a[0] - b[0]); let a = -END;
    for (const [g0, g1] of G) {
      for (const [p, q] of [[a, Math.min(g0, -F)], [Math.max(a, -F), Math.min(g0, F)], [Math.max(a, F), g0]]) {
        if (q - p < 5) continue;
        const flat = Math.abs(p + q) / 2 < F;
        if (flat) { deco(q - p, .5, .6, BAR, (p + q) / 2, D.y + .25, z); glow(q - p, .14, .1, 0xffb84d, (p + q) / 2, D.y - .5, z + (z > D.z ? .5 : -.5)); }
        rail([[p + 1, z, deckY(p + 1) + 1], [q - 1, z, deckY(q - 1) + 1]], true);
        for (let x = p + 1.2; x < q; x += 6) deco(.2, 1, .2, 0x4a4a56, x, deckY(x) + .5, z, 0, false);
      }
      a = Math.max(a, g1);
    }
  };
  const cut = (...L) => L.flatMap(([a, b]) => [[a, b], [-b, -a]]);
  edge(zS + .5, cut([26, 57], [183, 212]));
  edge(zN - .5, [...cut([33.5, 46.5], [114, 126]), [136.5, 147.5], [55.5, 72.5]]);
  // mediana: barras a tramos, para cambiar de una a otra y poder cruzar de calzada en las salidas
  for (const [a, b] of [[-END, -216], [-206, -132], [-108, -52], [-28, 28], [52, 108], [132, 206], [216, END]]) {
    rail([[a, D.z, deckY(a) + .95], [b, D.z, deckY(b) + .95]], true);
    if (Math.abs(a + b) / 2 < F) deco(b - a - 2, .45, .7, BAR, (a + b) / 2, D.y + .22, D.z, 0, false);
    for (let x = a + 2; x < b; x += 6) deco(.2, .9, .2, 0x4a4a56, x, deckY(x) + .45, D.z, 0, false);
  }
  for (let x = -F + 5; x < F; x += 9) for (const z of [zS + 4.2, zN - 4.2]) deco(3.4, .03, .22, WHITE, x, D.y + .02, z, 0, false);
  for (const z of [zS + 1.4, zN - 1.4]) deco(F * 2, .03, .2, YEL, 0, D.y + .02, z, 0, false);
  // pilares gemelos, nunca en la boca de una calle, y farolas por fuera de la barandilla
  for (const ax of [12, 66, 94, 146, 174, 226, 254]) for (const x of [-ax, ax]) {
    const h = deckY(ax - 1) - 1.2;
    for (const z of [zS + 2.6, zN - 2.6]) { solid(1.8, h, 1.8, PIER, x, z); deco(2.3, .7, 2.3, YEL, x, 1.2, z, 0, false); }
    deco(2.2, 1.3, D.w - 1, BEAM, x, h - .5, D.z, 0, false);
    if (ax === 12 || ax === 94 || ax === 146 || ax === 226) { const y = deckY(ax); deco(.35, 7.6, .35, 0x3b4250, x, y + 2.6, zS - .5, 0, false); deco(.3, .3, 5, 0x3b4250, x, y + 6.4, zS + 1.9, 0, false); glow(.8, .25, 1.4, 0xffe49e, x, y + 6.2, zS + 3.8); }
  }
  // rampas del lado de la ciudad: por la calle del borde, entre boca y boca, con carril de incorporación arriba
  const rib = (x, z, yaw, w, L, H, top) => {   // rampa colgada con sus patas y bordes amarillos
    ramp(x, z, yaw, w, L, H, 0, GREY, false, 1);
    const s = Math.sin(yaw), c = Math.cos(yaw);
    for (let u = 16; u < L; u += 12) { const h = H * u / L - 1; for (const e of [.7 - w / 2, w / 2 - .7]) solid(1.1, h, 1.1, PIER, x + s * u + c * e, z + c * u - s * e); }   // a los lados: por debajo se pasa
    arrow(x - s * 8, z - c * 8, yaw);
  };
  const zR = zS - 4.6;
  for (const sx of [-1, 1]) {
    rib(sx * 106, zR, -sx * HP, 8, 52, D.y); solid(26, 1, 9.4, 0x4a4d57, sx * 41, zR + .1, D.y - 1, true, true);
    rib(sx * 134, zR, sx * HP, 8, 52, D.y); solid(26, 1, 9.4, 0x4a4d57, sx * 199, zR + .1, D.y - 1, true, true);
    // al norte: de la autopista a la calle que llega a las rampas de la cubierta
    rib(sx * 120, 347, Math.PI, 10, 55, D.y);
    // ramal a la cubierta de la terminal, por encima de llegadas
    const L = BR.z1 - zN;
    // (pendiente tan suave que los escalones de ramp() quedarían casi en el mismo plano: aquí van tramos de 9 m)
    surfs.push({ k: 'k', x: sx * BR.x, z: zN, yaw: 0, w: BR.w, L, H: BR.y1 - D.y, b: D.y, end: L, s: 0, c: 1, hang: true });   // de la autopista a la cubierta, que queda algo más alta
    const yB = z => BR.y1 + (D.y - BR.y1) * (BR.z1 - z) / L;
    { const n = 26, l = L / n; for (let k = 0; k < n; k++) { const z = zN + (k + .5) * l; deco(BR.w, .9, l, 0x3c3f49, sx * BR.x, yB(z) - .47, z, 0, false); if (k % 2) deco(.25, .03, 4, WHITE, sx * BR.x, yB(z), z, 0, false); for (const e of [-1, 1]) deco(.5, .4, l, BAR, sx * BR.x + e * (BR.w / 2 - .4), yB(z) + .12, z, 0, false); } }
    for (const e of [-1, 1]) for (const [a, b] of [[zN + 5, 380], [390, 460], [470, 540], [550, 612], [622, 678]]) {
      const x = sx * BR.x + e * (BR.w / 2 - .4); rail([[x, a, yB(a) + .95], [x, b, yB(b) + .95]], true);
      for (let z = a; z <= b; z += 6) deco(.2, .95, .2, 0x4a4a56, x, yB(z) + .47, z, 0, false);
    }
    for (const z0 of [320, 356, 400, 440, 480, 520, 560, 600, 640, 672]) for (const dz of [0, 5, -5, 9, -9]) {   // patas donde la calle esté libre
      const z = z0 + dz, X = [-4.4, 4.4].map(e => sx * BR.x + e); if (!X.every(x => clear(x, z, 1.2))) continue;
      for (const x of X) solid(1.2, yB(z) - 1.5, 1.2, PIER, x, z); deco(10.4, 1, 1.6, BEAM, sx * BR.x, yB(z) - 1.4, z, 0, false); break;
    }
  }
  // carteles de autopista: pórticos sobre el tablero
  for (const [x, c] of [[-80, 0x2e6ac8], [80, 0x2e8a5a]]) {
    for (const z of [zS - .7, zN + .7]) deco(.6, 9, .6, 0x5a6070, x, D.y + 3.5, z); deco(.6, .6, D.w + 2, 0x5a6070, x, D.y + 7.8, D.z);
    for (const e of [-3.9, 3.9]) { deco(.3, 2.4, 6.4, c, x, D.y + 6.7, D.z + e); for (const sd of [-1, 1]) { glow(.06, .3, 4.2, WHITE, x + sd * .2, D.y + 7.2, D.z + e); glow(.06, .3, 2.8, WHITE, x + sd * .2, D.y + 6.5, D.z + e - .7); } }
  }
  // debajo del tablero: barras entre pilares
  for (const [a, b] of [[-104, -56], [-22, 22], [56, 104], [-184, -136], [136, 184]]) rail([[a, D.z, 1], [(a + b) / 2, D.z, 1.9], [b, D.z, 1]]);

  // ===================== TREN COLGANTE (la vía) =====================
  const T = TRAIN; seedAt('a:n-tren');
  { const r = rail([[T.x, 140, .6], [T.x, T.z0, T.y], [T.x, T.z1, T.y], [T.x, 534 + AIR_DZ, TERM_H + .7]], true); Object.assign(r, { lift: 24, metal: true, straight: true, label: '¡TREN DEL AEROPUERTO!', comboName: 'TREN', comboPts: 300 }); }
  deco(1.1, 1, T.z1 - T.z0, 0xd8dce4, T.x, T.y - .75, (T.z0 + T.z1) / 2); deco(1.16, .3, T.z1 - T.z0, 0xd83a4a, T.x, T.y - .75, (T.z0 + T.z1) / 2, 0, false);
  let last = 205;
  for (let z = 222; z < T.z1 - 2; z += 3) {
    if (z - last < 34 || (z > zS - 12 && z < zN + 3)) continue;
    const e = [5, -5].find(e => clear(T.x + e, z, 1) && !(Math.abs(Math.abs(T.x + e) - BR.x) < BR.w / 2 + 1 && z > zN)); if (e === undefined || (z < LINK_Z0 && z > 226)) continue;
    solid(1.2, T.y + 1, 1.2, PIER, T.x + e, z); deco(Math.abs(e) + 1.6, .9, 1, PIER, T.x + e / 2, T.y + 1.4, z, 0, false); deco(.6, 1.4, .8, PIER, T.x, T.y + .4, z, 0, false); last = z;
  }

  // ===================== BARRIO: siete piezas de este a oeste =====================
  // Coordenadas de cada celda: z es la marcha (hacia el oeste) y x el lado (+x = norte, -x = la autopista)
  const PIECES = [
    { n: 'gasolinera', f() {   // marquesina transitable con barra encima; surtidores debajo
      ramp(13, -25, 0, 6, 14, 5.6, 0, GREY); solid(14, .7, 20, WHITE, 13, 0, 4.9, true, true); deco(14.1, .3, 20.1, 0xd83a4a, 13, 5.25, 0, 0, false);
      for (const x of [7.5, 18.5]) for (const z of [-7.5, 7.5]) solid(.8, 4.9, .8, 0xc8ccd4, x, z);
      rail([[13, -9, 6.5], [13, 9.5, 6.5]]);
      for (const z of [-3.5, 3.5]) { solid(1.2, 1.9, 2, 0xd83a4a, 13, z); glow(1.24, .5, 1.4, 0x8ad8f0, 13, 1.45, z); deco(2.4, .25, 5, CONC, 13, .13, z, 0, false); }
      platform(-18, 2, 12, 22, 3.4, 0xd8d0c0); ramp(-18, -20, 0, 6, 11, 3.4); deco(.2, 1.6, 16, 0x8ec8dc, -11.95, 1.7, 2, 0, false);
      rail([[0, -14, 1.1], [0, 14, 1.1]]);
      solid(1, 12, 1, 0x5a6070, 23.5, -22); deco(1.2, 4, 5, 0xd83a4a, 23.5, 12, -22); for (const s of [-.65, .65]) { glow(.06, 1, 3.6, WHITE, 23.5 + s, 13, -22); glow(.06, .5, 3.6, YEL, 23.5 + s, 11.4, -22); }
      drums(-8, 20); cone(6, 20); cone(-6, -20);
    } },
    { n: 'parking', f() {   // espiral cuadrada: vuelta y media hasta el tablero de la autopista
      const H = 3, c = [0xb4b8c2, 0xc0c4cc], w = 8;
      const run = [[18, -14, 0], [14, 18, -HP], [-18, 14, Math.PI], [-14, -18, HP]], cor = [[18, 18], [-18, 18], [-18, -18], [18, -18]];
      for (let k = 0; k < 6; k++) {
        const [x, z, y] = run[k % 4], [a, b] = cor[k % 4], h = (k + 1) * H; ramp(x, z, y, w, 28, H, k * H, c, false, k ? .6 : 0);
        solid(w, .6, w, 0xaab0ba, a, b, h - .6, true, true); deco(w + .1, .25, w + .1, YEL, a, h - .3, b, 0, false);
      }
      solid(6.6, .8, 9, 0xaab0ba, -25.2, 18, D.y - .8, true, true);   // pasarela a la autopista
      for (const [a, b] of [[13.2, 13.2], [-13.2, 13.2], [-13.2, -13.2]]) solid(1.1, 8.4, 1.1, PIER, a, b);
      for (const [a, b, h] of [[-22.8, 22.8, 17], [22.8, 22.8, 14], [-22.8, -22.8, 8], [22.8, -22.8, 11]]) solid(1.2, h, 1.2, PIER, a, b);
      // pretil exterior: una sola barra que sube con la rampa y te lleva sola
      const o = 21.6, q = 16, P = [[o, -13, .5]]; const pts = [[o, q, 0, 3], [q, o, 1, 0], [-q, o, 1, 3], [-o, q, 2, 0], [-o, -q, 2, 3], [-q, -o, 3, 0], [q, -o, 3, 3], [o, -q, 4, 0], [o, q, 4, 3], [q, o, 5, 0], [-10, o, 5, 2.6]];
      for (const [x, z, k, u] of pts) P.push([x, z, k * H + u + .95]);
      rail(P, true).lift = 20;
      rail([[0, -12, 1.1], [0, 12, 1.1]]);
      for (const [x, z, k] of [[-8.6, -8, 0xd83a4a], [-8.6, 0, 0xf4f4e8], [-8.6, 8, 0x3a8ae8], [8.6, 4, 0x5ad06a], [8.6, -4, 0x2a2a36]]) car(x, z, k, 0, true);
      solid(1, 21, 1, 0x5a6070, 25, -25); deco(1.2, 6, 6, 0x2e5ab8, 25, 21, -25);   // la P del parking, por las dos caras
      for (const s of [-.66, .66]) for (const [h, d, y, z] of [[4.4, .9, 0, -1.3], [.9, 2.6, 1.75, 0], [.9, 2.6, 0, 0], [2.6, .9, .85, 1.3]]) glow(.08, h, d, WHITE, 25 + s, 21 + y, -25 - z * Math.sign(s));
    } },
    { n: 'estación', f() {   // andén a la altura de la autopista (se entra rodando) y, abajo, el vestíbulo
      solid(54, .9, 16, 0xc8ccd4, -1, 16, D.y - .9, true, true);
      for (const x of [-22, 0, 22]) for (const z of [10, 22]) solid(1.3, D.y - .9, 1.3, WHITE, x, z);
      deco(53, .06, .5, YEL, -1, D.y + .03, 23.4, 0, false);
      for (const x of [-8, 8, 22]) { deco(.4, 4.6, .4, 0x5a6070, x, D.y + 2.3, 9); deco(9, .3, 7, 0x3a8ae8, x, D.y + 4.7, 11.5); }
      { const r = rail([[-17, 17, D.y + .7], [-4, 19, D.y + 2.5], [16, 26, D.y + 8.4], [30, 28, T.y + .1]], true); Object.assign(r, { lift: 20, straight: true, label: '¡SUBIDA AL TREN!', comboName: 'ESTACIÓN', comboPts: 200 }); }
      ramp(0, -23, 0, 7, 7, 2.2); platform(0, -9, 7, 14, 2.2); ramp(0, 5, Math.PI, 7, 7, 2.2);
      for (const x of [-7, 7]) rail([[x, -15, 1.1], [x, 3, 1.1]]);
      solid(8, 4, 9, 0x8ec8dc, 16.5, 11); deco(8.4, .6, 9.4, 0x3a4a6a, 16.5, 4.1, 11); solid(8, 4, 9, 0x8ec8dc, -20, -12); deco(8.4, .6, 9.4, 0x3a4a6a, -20, 4.1, -12);
      suitcases(17, -6); suitcases(-11, 16); stanchions(12, -20); palm(-23, 2); palm(23, 2);
    } },
    { n: 'plaza', f() {   // plaza de skate: dos cuartos de tubo enfrentados con barras en medio
      qp(14, 0, HP, 30, 6); qp(-14, 0, -HP, 30, 6);
      rail([[0, -18, .5], [0, -7, 1.7], [0, 7, 1.7], [0, 18, .5]]);
      for (const x of [-6.5, 6.5]) rail([[x, -11, 1], [x, 11, 1]]);
      for (const x of [-21, 21]) for (const z of [-22, 22]) palm(x, z);
      cone(9, -21); cone(-9, 21);
    } },
    { n: 'hotel', f() {   // fachada para wallride y marquesina de la que se sale volando
      solid(13, 17, 24, 0xe8d8c0, 18.5, -7); deco(13.4, .8, 24.4, 0xc86a4a, 18.5, 17.1, -7); solid(8, 3, 14, 0xd8c4a8, 19.5, -7, 17.4);
      for (const s of [-1, 1]) [0, 1, 2, 3, 4].forEach(k => glow(.2, 2.6, 1.8, 0xff5a9a, 19.5 + s * 4.1, 19, -12.6 + k * 2.8));
      ramp(6, -25, 0, 6, 12, 4.6); solid(8, .6, 14, WHITE, 6, -6, 4, true, true); deco(8.1, .3, 14.1, 0xc86a4a, 6, 4.35, -6, 0, false);
      for (const z of [-12, 0]) for (const x of [2.6, 9.4]) solid(.6, 4, .6, 0xc8ccd4, x, z);
      rail([[-5, -18, 1.1], [-5, 18, 1.1]]);
      platform(-18, 4, 10, 18, 1.2, 0x8a9ea8); ramp(-18, -11, 0, 8, 6, 1.2); rail([[-18, -4, 2.2], [-18, 12, 2.2]]);
      palm(-9.5, -20); palm(-24, 20); suitcases(10, 14); taxi(-11, 21);
    } },
    { n: 'alquiler', f() {   // coches de alquiler en fila con barra sobre los techos y un camión portacoches de trampolín
      const C = [0xd83a4a, 0x3a8ae8, 0xf2c230, 0x5ad06a, 0xf4f4e8]; [-16, -8, 0, 8, 16].forEach((z, k) => car(-13, z, C[k], 0, true)); rail([[-13, -21, 2.3], [-13, 21, 2.3]]);
      [-16, -8, 0, 8, 16].forEach((z, k) => { car(-21, z, C[(k + 2) % 5], 0, true); paint(5, .2, WHITE, -21, z + 4, .05); });
      ramp(0, -23, 0, 4.4, 9, 2.8, 0, GREY, false); solid(4.4, .5, 15, 0x5a6070, 0, -6.5, 2.3, true, true); for (const z of [-11, -9.4, -3.6, -2]) for (const x of [-1.9, 1.9]) rueda(pon(0, 0), x, z, .6, .5); for (const s of [-1, 1]) { deco(.16, .3, 14.6, 0xf2c230, s * 2.24, 2.55, -6.5, 0, false); for (let z = -13; z < 1; z += 2.4) deco(.2, .16, .3, 0xffb020, s * 2.26, 2.35, z, 0, false, true); deco(.3, .5, 12, 0x3a3e4c, s * 1.2, 2.05, -6.5, 0, false); } ramp(0, 1, 0, 4.4, 5, 1.4, 2.8, GREY, true, .5);
      platform(17, 6, 14, 18, 3.6, 0xd8dce4); deco(.2, 1.8, 14, 0x8ec8dc, 9.95, 1.8, 6, 0, false); ramp(17, -17, 0, 6, 14, 3.6); rail([[17, -2, 4.6], [17, 14, 4.6]]);
      deco(.5, 2, 9, 0x5ad06a, 10.4, 4.9, 6); for (const s of [-.3, .3]) glow(.06, .5, 7, WHITE, 10.4 + s, 5, 6);
      cone(7, -20); cart(7, 21);
    } },
    { n: 'taxis', turn: true, f() {   // parada de taxis y autobuses: la marcha gira al norte, hacia el aeropuerto
      const n = 14; rail(Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - i / n * HP; return [20 + 20 * Math.cos(a), -14 + 20 * Math.sin(a), 1.2]; }));
      ramp(-10, -25, 0, 3.4, 11, 3.4); bus(-10, -8); bus(-10, 10, false, 0xd83a4a); rail([[-10, 5, 4.4], [-10, 11, 4.4], [-9, 15, 4], [-6, 19, 3.2], [-1, 22, 2], [6, 23.5, 1.1]]);   // del techo del autobús hacia el aeropuerto
      for (const z of [-16, -9, -2, 5]) taxi(-20, z); deco(4, .3, 20, 0x3a8ae8, -16, 3.4, 15); for (const z of [7, 23]) deco(.4, 3.4, .4, 0x5a6070, -16, 1.7, z);
      ramp(12, 17, HP, 7, 8, 2.6); platform(16, -21, 14, 6, 1.2); rail([[10.5, -21, 2.1], [21.5, -21, 2.1]]);
      suitcases(2, 6); suitcases(5, 9); cone(8, -8);
    } },
  ];
  PIECES.forEach((p, idx) => {
    const i = 3 - idx, cx = i * CELL, r0 = rails.length; seedAt('a:n' + i); setT(cx, CZ, -HP, 1);
    p.f(); arrow(0, -24, 0); if (p.turn) arrow(24, 3, HP); else arrow(0, 24, 0);
    const yout = p.turn ? 0 : -HP;
    pieces.push({ zone: 'nudo', idx, n: PIECES.length, cell: [i, JN], cx, cz: CZ, yin: -HP, yout, din: [-1, 0], dout: p.turn ? [0, 1] : [-1, 0], entry: { x: cx + (idx ? 32 : 26), z: CZ, yaw: -HP }, sea: false, r0, r1: rails.length });
  });
  world();
}

// ===================== LO QUE SE MUEVE =====================
// El tren colgante va y viene entre la ciudad y la terminal con parada en la estación; y los coches de la autopista (los dibuja city-vistas.js,
// vienen del horizonte y se van por el otro lado) tienen colisión mientras cruzan el tablero y frenan detrás de ti o del que llevan delante.
export function makeLinkTrain(H) {
  const { world, part, glow, BOX, bake, boxes, deckCars, sfx, S } = H;
  const g = new THREE.Group(); g.userData.dyn = true; world.add(g);
  for (let k = -1; k <= 1; k++) {
    const z = k * 9.6, end = k !== 0;
    const p = enGrupo(g, part, glow); vagon((w, h, d, c, x, y, e, hull, br) => p(w, h, d, c, x, y, z + e, hull, br), 0xd83a4a, { w: 2.7, h: 2.9, L: 9, y: -4.85, morro: end ? k : 0 });
    for (const e of [-2.6, 2.6]) { p(.5, 1.5, 1, 0x3a3a46, 0, -1.4, z + e); p(1.3, .22, 1.7, 0x3a3a46, 0, -1.86, z + e); p(.9, .3, 1.4, 0xf2c230, 0, -.85, z + e); }   // colgadores
    p(1.7, .26, 2.4, 0xd4d8d0, 0, -1.88, z);   // aire acondicionado
  }
  bake(g, { geo: BOX });
  // paradas: ciudad, estación, terminal, estación (vuelta)
  const V0 = 17, STOP = 5, ST = [234, CZ, 480 + AIR_DZ], legs = []; let tot = 0;
  for (const [a, b] of [[ST[0], ST[1]], [ST[1], ST[2]], [ST[2], ST[1]], [ST[1], ST[0]]]) { const T = Math.abs(b - a) / V0 * 1.5; legs.push({ a, b, t0: tot, T }); tot += T + STOP; }
  const zAt = t => { const l = legs.findLast(l => t >= l.t0), u = Math.min(1, (t - l.t0) / l.T); return l.a + (l.b - l.a) * u * u * (3 - 2 * u); };
  const cars = deckCars.map(c => { const box = { x: 1e4, z: 1e4, hw: c.len / 2, hd: c.w / 2, h: 0, y0: 0, floor: true, dyn: true, off: true }; boxes.push(box); return { c, box }; });
  const J = { t: 0, horn: 0, leg: 0 };
  const place = () => g.position.set(TRAIN.x, TRAIN.y, zAt(J.t)); place();
  return {
    g, cars,
    update(dt, live) {
      const s = S(); J.t = (J.t + dt) % tot; place(); J.horn -= dt;
      const l = legs.findIndex(l => J.t >= l.t0 && J.t < l.t0 + l.T + STOP);
      if (l !== J.leg) { J.leg = l; if (live && J.horn <= 0 && Math.hypot(s.x - TRAIN.x, s.z - g.position.z) < 70) { J.horn = 9; sfx('horn', TRAIN.x, TRAIN.y - 3, g.position.z); } }
      const near = live && Math.abs(s.z - DECK.z) < 14 && s.y > DECK.y - 1;
      for (const { c, box } of cars) {
        const x = c.x ?? 1e4, on = Math.abs(x) < DECK.x1 + 4; box.off = !on; c.brake = 1; if (c.x === undefined) continue;
        if (on) { box.x = x; box.z = c.z; box.y0 = c.y; box.h = c.y + c.h; }   // la cola sigue fuera del mapa: nadie se amontona en el borde
        const d = c.dir ||= c.route.segs[0].dx > 0 ? 1 : -1; let gap = 1e9;
        if (near && on && Math.abs(s.z - c.z) < 2.4 && Math.abs(s.y - c.y) < 2.5) { const q = (s.x - x) * d; if (q > 0) gap = q - c.len / 2 - 2.6; }
        for (const { c: o } of cars) if (o !== c && o.route === c.route) { const q = (o.x - x) * d; if (q > 0) gap = Math.min(gap, q - (c.len + o.len) / 2 + 3); }
        if (gap < 22) c.brake = Math.max(0, (gap - 3) / 19);
      }
    },
    near: L => cars.filter(({ box }) => !box.off && Math.abs(box.x - L.x) < 90).map(({ c }, id) => ({ id, x: c.x, z: c.z, v: 26 * (c.brake ?? 1), tow: false })),
    next: () => { const t = (legs[2].t0 - J.t + tot) % tot; return { t, now: t <= STOP }; },   // s hasta que sale de la terminal hacia la ciudad (panel de salidas)
    snap(a) { a.push(J.t); },
    show(w, i) { J.t = w[i]; place(); return i + 1; },
  };
}
