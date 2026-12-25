// Drift Flip · LOS LATERALES DEL NORTE (DISENO.md §12.1): lo que se ve por encima del muro al este y al oeste del barrio y del aeropuerto. Coordenadas del mundo.
// Decorado sin colisiones, fuera de |x| = 276. La densidad baja al alejarse: bulevar arbolado, distrito, campo y, al pie de los montes, bosque.
//   ESTE: motel de carretera, minigolf, gasolinera, casitas, fábrica, desguace de aviones e invernaderos.  OESTE: bloques con ropa tendida, fútbol, silos, patio de contenedores con su tren y huertas.
import { makeArch } from './air-arch.js';
import { bodyKit } from './air-convoys.js';
import { aEscala, camion, coche as modeloCoche, contenedor, enGrupo, enLote, formaDe, avion, locomotora, plataforma } from '../city/modelos.js';

const YEL = 0xf2c230, WHITE = 0xf4f0e8, INK = 0x1a1c28, RED = 0xd83a4a, BLUE = 0x3a6ab8, GREEN = 0x4a9a6a, ORANGE = 0xe8803a, STEEL = 0x6a7480, WOOD = 0x9a6a42, GLASS = 0x2a3a5a, ROAD = 0x3c3e46, WALK = 0xb0aca4, PINK = 0xff5aa0;
const GRASS = 0x7cae5c, EARTH = 0xa8845a, LEAF = [0x4f8a4a, 0x3f7448, 0x5f9a4c], MILL = [[452, 742], [470, 860], [458, 980], [-452, 760], [-470, 880], [-456, 1000]], TRACK = -327, T0 = 604, T1 = 1186;

export function buildEdges({ B, seedAt }, lit) {
  seedAt('a:laterales'); const R = Math.random, rnd = (a, b) => a + (b - a) * R(), pick = L => L[R() * L.length | 0];
  let s = 1;   // lado: 1 este, -1 oeste. x se escribe siempre hacia fuera
  const b = (w, h, d, c, x, y, z, hull = false, glow = false, ry = 0) => B.box(w, h, d, c, s * x, y, z, ry, hull, glow);
  const A = makeArch({ deco: (w, h, d, c, x, y, z, ry = 0, hull = true, glow = false) => B.box(w, h, d, c, x, y, z, ry, hull, glow), solid: (w, h, d, c, x, z, y0 = 0, hull = true) => { B.box(w, h, d, c, x, y0 + h / 2, z, 0, hull); return {}; }, W: (x, z) => [x, z], lit, dz: 160 });
  const NO = Object.assign(() => {}, { len: 1, lit() {} }), fr = () => s > 0 ? 'o' : 'e', cara = (x, z, w, d, q = fr()) => A.face(s * x, z, w, d, q);
  // casa vestida solo por las caras que se ven desde el mapa
  const casa = (x, z, w, d, h, c, o = {}) => { const P = A.edif(s * x, z, w, d, h, c, { sides: fr() + 'sn', ...o, shops: o.shops && { [fr()]: o.shops } }); return P[fr()] || NO; };
  const arbol = (x, z, k = 1) => { const h = rnd(1.6, 2.6) * k; b(.6 * k, h, .6 * k, 0x5a4434, x, h / 2, z); b(3.4 * k, 2.6 * k, 3.4 * k, pick(LEAF), x, h + 1.1 * k, z, k > 1); b(2.2 * k, 1.4 * k, 2.2 * k, pick(LEAF), x, h + 2.9 * k, z); };
  const solar = (x0, x1, z0, z1, c, y = .3) => b(x1 - x0, y, z1 - z0, c, (x0 + x1) / 2, y / 2, (z0 + z1) / 2);
  const en = (x, z, ry = 0, y = 0) => enLote((w, h, d, c, X, Y, Z, r, hull, glow) => b(w, h, d, c, X, Y, Z, hull, glow, r), x, z, ry, y);   // un modelo en este lado
  const CAR = [RED, BLUE, WHITE, YEL, 0x2a2a36, 0x8a92a0, 0x2ea88a], coche = (x, z, ry = 0, c = pick(CAR)) => modeloCoche(en(x, z, ry, .2), c, { forma: formaDe(x, z), simple: true });
  const farola = (x, z, d = 1) => { b(.3, 7, .3, STEEL, x, 3.5, z); b(2.4, .25, .4, STEEL, x + d, 7, z); b(1, .2, .5, 0xfff2c0, x + d * 1.8, 6.85, z, false, true); };
  const casita = (x, z, c, t) => {   // chalé con tejado a dos aguas, jardín, valla y buzón
    solar(x - 10, x + 10, z - 8.4, z + 8.4, pick([GRASS, 0x8aba62, 0x72a656]), .34); b(8, 3.6, 9, c, x, 2.1, z, true); for (let k = 0; k < 4; k++) b(9.4 - k * 2.3, .8, 10, t, x, 4.3 + k * .7, z, k === 0); b(1.1, 2.2, 1.1, 0x9a5a48, x + 2.2, 6.4, z + 2.6);
    const p = cara(x, z, 8, 9); A.door(p, 0, t, 2.2); for (const u of [-2.9, 2.9]) { p(1.9, 1.6, .16, WHITE, u, 2.3); p(1.6, 1.3, .1, 0x7ab0c8, u, 2.3, .1); p.lit(1.5, 1.2, u, 2.3, pick([0xffe0a0, 0xffd080, 0xfff0d0])); }
    b(5, .04, 1.4, WALK, x - 7, .37, z); if (R() < .6) coche(x - 7.4, z + 4.6, Math.PI / 2); else arbol(x - 7.4, z + 5, .8); for (const e of [-8.2, 8.2]) b(19, .8, .16, WHITE, x, .75, z + e); if (R() < .5) arbol(x + 7.4, z - 4.6); if (R() < .3) b(3.4, .3, 5, 0x58c8e8, x + 7, .4, z + 2.4);
  };
  const cartel = (x, z, str, c, tx, k = .5, y = 9) => { const w = str.length * 4 * k + 2; for (const e of [-w * .3, w * .3]) b(.5, y, .5, STEEL, x, y / 2, z + e); b(.5, 5 * k + 1.8, w, c, x, y, z, true); const p = cara(x, z, .5, w); A.sign(p, str, 0, y, k, tx, { o: .1 }); p(w, .2, .3, 0xfff2c0, 0, y - 2.5 * k - 1, .3, true); };
  const nave = (x, z, w, d, h, c, c2) => {   // nave de fábrica con tejado en diente de sierra
    const p = casa(x, z, w, d, h, c, { st: 'nave', y0: 0, trim: c2, roof: false }); for (let u = -d / 2 + 4; u < d / 2; u += 8) for (let k = 0; k < 3; k++) { b(w, 1, 7 - k * 2.2, c2, x, h + .5 + k, z + u + k * 1.1, k === 0); if (k === 1) lit.push([w - 2, 1.4, .1, s * x, h + 1.4, z + u - 3.4 - 160, 0xffe0a0]); } return p;
  };
  const chimenea = (x, z, h) => { b(3, h, 3, 0xb06c58, x, h / 2, z, true); for (const f of [.7, .9]) b(3.1, h * .08, 3.1, WHITE, x, h * f, z); b(3.6, .8, 3.6, INK, x, h, z); b(.6, .6, .6, 0xff3030, x, h + .8, z, false, true); for (let k = 0; k < 4; k++) b(2.4 + k * 1.3, 1.8 + k * .5, 2.4 + k * 1.3, 0xe4e8ee, x + k * 2.2, h + 3 + k * 2.6, z + k * 1.4); };

  for (s of [1, -1]) {
    // ---- borde: bulevar prolongado hasta la carretera de acceso, arbolado y farolas ----
    b(13.5, .1, 480, ROAD, 283.5, .16, 975); for (let z = 330; z < 1210; z += 15) b(.3, .04, 6, WHITE, 283.5, .24, z); for (const x of [276.2, 290.8]) b(1.2, .24, 850, WALK, x, .14, 766);
    solar(293, 524, 694, 1206, s > 0 ? GRASS : 0x86b060, .2); solar(524, 620, 760, 1206, 0x6f9f58, .16);
    for (let z = 332; z < 1090; z += 13) { const q = Math.abs(z - (Math.round((z - 40) / 80) * 80 + 40)); if (z < 700 && q < 13) continue; if ((z / 13 | 0) % 3) arbol(292.6, z, rnd(1.15, 1.6)); else farola(291.6, z, -1); }
    for (let z = 336; z < 1080; z += 26) b(1.6, 2.2, 9, pick(LEAF), 277.2, 1.1, z);   // seto pegado al muro
    // pórticos de salida donde las calles del mapa siguen por fuera
    const T = s > 0 ? ['MOTEL', 'GOLF', 'FABRICA', 'DESGUACE', 'HUERTA'] : ['BARRIO', 'ESTADIO', 'SILOS', 'PUERTO SECO', 'GRANJA'];
    T.forEach((t, k) => { const z = 360 + k * 80, w = 22; for (const e of [-12, 12]) b(.8, 11, .8, STEEL, 278, 5.5, z + e, true); b(.6, .6, 25, STEEL, 278, 10.8, z); b(.5, 3.4, w, k & 1 ? 0x2a4a8a : 0x2a6a48, 278, 9.4, z, true); const p = cara(278, z, .5, w); A.sign(p, t, 0, 9.4, Math.min(.42, 19 / (t.length * 4)), WHITE, { o: .06 }); });
    // campos: solares de los distritos sobre el asfalto viejo
    const COL = [[319, 348], [372, 428], [452, 508]], FIL = [[372, 428], [452, 508], [532, 588], [612, 668]];
    FIL.forEach(([z0, z1], j) => COL.forEach(([x0, x1], i) => solar(x0 - 1, x1 + 1, z0 - 1, z1 + 1, j < 2 ? [WALK, 0xa8c878, 0x86b060][i] : [0x8a8c88, 0x94907e, 0x86a060][i])));
    for (const x of [360, 440]) for (let z = 372; z < 690; z += 28) farola(x - 11, z, 1);
    // bosque al pie de los montes: cada vez más cerrado
    for (let k = 0; k < 150; k++) { const u = R(), x = 445 + u * 110, z = 700 + R() * 380; arbol(x, z, rnd(1.4, 2.4)); }
    // lomas escalonadas con arbolado: cosen el campo con los montes
    for (const [x, z, w, d, h] of [[566, 742, 84, 90, 26], [590, 838, 90, 84, 34], [560, 922, 70, 74, 20], [606, 1006, 96, 90, 30], [574, 1090, 76, 60, 16], [650, 1120, 90, 80, 26]]) {
      const n = Math.round(h / 5); let ox = 0, oz = 0; for (let k = 0; k < n; k++) { const q = 1 - k / n * .8; ox += rnd(-3, 3); oz += rnd(-3, 3); b(w * q, 5.2, d * q, [0x6a9c54, 0x5c8e50, 0x4f8250, 0x4a7852][Math.min(3, k * 4 / n | 0)], x + ox, 2.6 + k * 5, z + oz, k === 0); }
      for (let k = 0; k < 14; k++) { const e = rnd(.42, .56) * (R() < .5 ? -1 : 1), u = rnd(-.5, .5); R() < .5 ? arbol(x + e * w, z + u * d, rnd(1.4, 2.4)) : arbol(x + u * w, z + e * d, rnd(1.4, 2.4)); }
    }
    for (let k = 0; k < 46; k++) arbol(rnd(512, 546), rnd(340, 690), rnd(1.4, 2.2));
  }

  s = 1; for (const [x, z] of MILL) { b(2, 38, 2, 0xf4f4f0, x, 19, z, true); b(5, 2.4, 2.4, 0xf4f4f0, x, 38, z, true); }   // molinos: aquí el mástil; las aspas las gira makeEdges

  // ===================== ESTE =====================
  s = 1;
  { const p = casa(336, 401, 22, 50, 7.4, 0xf0a0b8, { st: 'motel', y0: 0, trim: 0x40d0d0, doors: [YEL, BLUE, RED, 0x40b0b0] }); A.sign(p, 'PALMERA', 0, 9.4, .7, PINK, { board: 0x3a1a34, o: .1 }); for (let z = 380; z < 425; z += 5.5) if (R() < .7) coche(321.6, z, Math.PI / 2); for (const z of [376, 426]) { b(.7, 9, .7, 0xb08a5a, 320, 4.5, z); for (const a of [0, .8, 1.6, 2.4]) b(6, .4, 1, 0x4f9a4a, 320, 9, z, false, false, a); } }
  const PAL = [0xf4d8b0, 0xb8d8e0, 0xf0b8a8, 0xd8e0b0, 0xe0c8e8, 0xf4ecd4], TEJ = [0xb8584a, 0x4a6a8a, 0x7a5a48, 0x4a8a7a];
  for (const [x, z] of [[384, 382], [384, 400], [384, 418], [414, 382], [414, 400], [414, 418], [384, 462], [384, 480], [384, 498], [470, 384], [470, 414], [472, 470], [494, 492]]) casita(x, z, pick(PAL), pick(TEJ));
  // minigolf con molino y volcán
  solar(402, 427, 453, 507, 0x5aba5a, .4); for (const [x, z, w, d] of [[408, 462, 4, 14], [418, 470, 12, 4], [420, 484, 4, 18], [410, 496, 14, 4]]) { b(w + .8, .3, d + .8, RED, x, .45, z); b(w, .32, d, 0x8ae07a, x, .48, z); b(.12, 2, .12, WHITE, x, 1.5, z); b(.9, .5, .1, YEL, x + .45, 2.3, z); }
  b(4, 7, 4, WHITE, 408, 3.9, 476, true); b(4.8, 1.6, 4.8, RED, 408, 8, 476, true); for (const a of [0, 1]) b(.3, a ? 9 : 1, a ? 1 : 9, WOOD, 405.6, 6.4, 476); for (let k = 0; k < 4; k++) b(9 - k * 2.2, 1.6, 9 - k * 2.2, 0x7a4a3a, 420, 1.2 + k * 1.6, 500, k === 0); b(2, .8, 2, 0xff7a30, 420, 7, 500, false, true);
  // gasolinera
  b(18, 1.2, 30, WHITE, 333, 7, 474, true); b(18.2, .5, 30.2, RED, 333, 7, 474); for (const z of [464, 484]) for (const x of [328, 338]) { b(.8, 6.4, .8, STEEL, x, 3.2, z); b(1, 2, 1.6, RED, x, 1.3, z + 3); } b(14, .1, 22, 0xfff6d8, 333, 6.36, 474, false, true); coche(331, 470); coche(335, 486); const pg = casa(337, 500, 18, 12, 5, 0xf4f0e0, { st: 'liso', y0: 0 }); pg(9, 2.4, .12, 0x7ab0c8, 0, 2, .1); pg.lit(9, 2.4, 0, 2, 0xffe8b0); A.sign(pg, 'SHOP', 0, 4.2, .24, WHITE, { board: RED, o: .2 }); cartel(320, 456, 'GAS', RED, YEL, .7, 12);
  // fábrica con chimeneas y depósito
  nave(335, 560, 24, 50, 9, 0xb06a4a, 0x7a8a94); nave(398, 548, 46, 26, 11, 0x8a9a8a, 0xb8604a); chimenea(382, 578, 34); chimenea(394, 578, 27); for (const x of [410, 422]) { b(9, 12, 9, 0xd8dce4, x, 6, 577, true); b(9.2, 1, 9.2, ORANGE, x, 9, 577); } nave(480, 560, 40, 40, 8, 0x9a8a7a, 0x5a7a6a); for (let z = 538; z < 586; z += 6) coche(422, z > 566 ? 566 : z, Math.PI / 2);
  // desguace de aviones: fuselajes sin alas, colas apiladas y la grúa del imán
  const fus = (x, z, c, ry, L = 26) => { const dx = Math.sin(ry), dz = Math.cos(ry); const p = en(x, z, ry); avion(p, { y: .5, zA: -L / 2, zB: L / 2, c, cola: null, romo: true }); p(3.2, 3.2, .3, INK, 0, 2.6, L / 2); for (let k = -3; k <= 3; k++) p(.14, 3.2, .4, STEEL, k * .5, 2.6, L / 2); for (const e of [-1, 1]) { p(1.4, .5, 5, STEEL, e * 2.4, 1.7, 0); p(1, .3, 1, 0x8a5a44, e * 2.2, 3.9, L * .2 * e); } if (R() < .6) { p(.6, 3.2, 4, c, 0, 6, -L * .42, true); p(.6, 2.3, 3, c, 0, 8.6, -L * .42 - .5, true); p(.7, .16, 3, WHITE, 0, 6.6, -L * .42); p(.7, 4, .16, INK, 0, 6.6, -L * .42 - 1.3); } };
  fus(334, 628, BLUE, .2, 28); fus(334, 656, ORANGE, 1.4, 22); fus(384, 624, GREEN, 1.7); fus(388, 640, RED, 1.5); fus(386, 658, 0x7a4ac8, 1.62); fus(480, 640, YEL, .4, 30);
  for (let k = 0; k < 5; k++) b(10 - k, .7, 4, [BLUE, RED, WHITE, ORANGE, GREEN][k], 418, .7 + k * .72, 622, true, false, k * .5); for (let k = 0; k < 16; k++) b(rnd(1, 3), rnd(.8, 2.4), rnd(1, 3), pick([STEEL, 0x8a5a44, 0xb8bcc4, RED]), rnd(408, 426), .9, rnd(636, 664), false, false, R() * 3);
  b(4, 3, 5, YEL, 404, 1.8, 648, true); b(1, 20, 1, YEL, 404, 13, 648, true); b(20, 1, 1, YEL, 411, 23, 648, true); b(.15, 9, .15, INK, 420, 18.5, 648); b(3, .8, 3, RED, 420, 13.8, 648, true); b(2, 1.4, 4, 0x8a92a0, 420, 12.6, 648); cartel(320, 641, 'AVIONES USADOS', 0x2a4a3a, YEL, .3, 9);
  // invernaderos: túneles de cristal en hileras, encendidos de noche
  for (let j = 0; j < 7; j++) { const z = 712 + j * 24; for (let i = 0; i < 2; i++) { const x = 330 + i * 62; b(54, 2.4, 14, 0xb8e4e4, x, 1.4, z, true); b(54, 1.4, 10.4, 0xcaf0ee, x, 3.2, z, true); b(54, .9, 5.6, 0xdcf8f4, x, 4.2, z); for (let u = -24; u <= 24; u += 12) { b(.4, 2.6, 14.3, WHITE, x + u, 1.4, z); b(.4, 1.5, 10.7, WHITE, x + u, 3.2, z); } b(54.2, .7, 14.2, 0x6aa84a, x, .7, z); lit.push([.1, 2, 12, x - 27.1, 1.7, z - 160, 0xff9ae0], [50, 1.6, .1, x, 1.7, z - 7.2 - 160, j % 2 ? 0xffa8e8 : 0xffe8b0]); } }
  // placas solares, lavanda y girasoles
  for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { b(8, .2, 4.4, 0x24407a, 304 + i * 10.4, 2, 890 + j * 9, false, false); b(8.2, .1, .3, WHITE, 304 + i * 10.4, 2.12, 890 + j * 9); b(.3, 2, .3, STEEL, 304 + i * 10.4, 1, 890 + j * 9); }
  for (let j = 0; j < 26; j++) b(120, .9, 1.6, j < 13 ? 0x9a6ad0 : 0xf0c030, 360, .6, 966 + j * 4.2 + (j > 12 ? 6 : 0)); cartel(300, 1010, 'LAVANDA', 0x6a3aa0, WHITE, .5, 7);

  // ===================== OESTE =====================
  s = -1;
  for (const [x, z, d, h, c, o] of [[335, 386, 26, 19, 0xe8a878, 0], [335, 416, 22, 15, 0xc8d8b0, 1], [386, 384, 22, 22, 0xb8c8d8, 1], [414, 412, 26, 17, 0xf0c8a0, 0], [335, 466, 26, 16, 0xd8b0a0, 1]]) casa(x, z, 16, d, h, c, { st: 'pisos', y0: 4.2, odd: !!o, shops: o ? 0 : [[-6, 9, { sign: 'BAR', c: RED }], [5, 9, { sign: 'PAN', c: ORANGE }]] });
  for (const [z0, z1, y] of [[399, 405, 9], [399, 405, 13]]) A.line(-329, z0, -329, z1, y, 6); for (let k = 0; k < 9; k++) arbol(rnd(396, 404), 374 + k * 6.5, rnd(.9, 1.4)); for (let z = 376; z < 426; z += 6) coche(425, z, Math.PI / 2);
  for (const [x, z] of [[470, 384], [470, 414], [494, 400], [472, 470], [472, 494]]) casita(x, z, pick(PAL), pick(TEJ));
  // campo de fútbol de barrio, con gradas, focos y marcador
  solar(374, 426, 454, 506, 0x4a9a4a, .4); for (let k = 0; k < 6; k++) if (k % 2) b(50, .03, 8.4, 0x58aa54, 400, .42, 459 + k * 8.4); for (const [w, d, x, z] of [[46, .4, 400, 460], [46, .4, 400, 500], [.4, 40, 377, 480], [.4, 40, 423, 480], [.4, 40, 400, 480], [9, .4, 381, 472], [9, .4, 381, 488], [.4, 16, 385.6, 480], [9, .4, 419, 472], [9, .4, 419, 488], [.4, 16, 414.4, 480]]) b(w, .03, d, WHITE, x, .46, z);
  for (const x of [376.6, 423.4]) { b(.2, 2.4, .2, WHITE, x, 1.6, 476.4); b(.2, 2.4, .2, WHITE, x, 1.6, 483.6); b(.2, .2, 7.4, WHITE, x, 2.8, 480); } for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) b(4.6, .9, 1.4, (i + k) % 2 ? RED : WHITE, 380 + i * 5, .8 + k * .9, 503 + k * 1.3);
  for (const [x, z] of [[374, 455], [426, 455], [374, 507], [426, 507]]) { b(.7, 17, .7, STEEL, x, 8.5, z, true); b(.6, 2.6, 4.4, 0xfff6d8, x, 17.6, z, false, true); } for (let k = 0; k < 11; k++) { const c = k % 2 ? RED : BLUE, x = rnd(382, 418), z = rnd(464, 496); b(.6, .8, .4, c, x, 1.5, z); b(.4, .7, .3, WHITE, x, .8, z); b(.4, .4, .4, 0xe8b088, x, 2.1, z); } cartel(322, 490, 'C D NUDO', 0x1a3a6a, YEL, .5, 11);
  // silos y harinera
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const x = 340 + i * 10 - 2, z = 540 + j * 11; b(8, 20, 5.6, 0xe4e0d4, x, 10, z, true); b(5.6, 20, 8, 0xe4e0d4, x, 10, z, true); b(6.4, 1.4, 6.4, 0xb8b4a8, x, 20.6, z); b(8.1, .5, 5.7, 0x4a78b8, x, 15, z); b(5.7, .5, 8.1, 0x4a78b8, x, 15, z); } b(6, 27, 6, 0x4a78b8, 340, 13.5, 584, true); b(3, 1.6, 46, STEEL, 342, 22.4, 562, true); cartel(321, 560, 'HARINAS', 0x4a78b8, WHITE, .5, 8);
  nave(398, 546, 44, 24, 9, 0x4a78b8, 0xe8803a); for (let k = 0; k < 7; k++) { const x = 380 + k * 6.4; camion(aEscala(en(x, 575, Math.PI), 1, 1.1, 1.16), [ORANGE, WHITE, GREEN, BLUE][k % 4], { cab: pick([RED, WHITE, YEL]), w: 2.8 }); } nave(480, 560, 38, 36, 8, 0xc8a878, 0x4a78b8);
  // puerto seco: vía con su tren (lo mueve makeEdges), grúa pórtico y pilas de contenedores
  for (const e of [-.8, .8]) b(.16, .2, T1 - T0, 0xb0b4bc, -TRACK + e, .5, (T0 + T1) / 2); b(5, .24, T1 - T0, 0x7a7064, -TRACK, .3, (T0 + T1) / 2); for (let z = T0 + 2; z < T1; z += 3) b(3.2, .12, .5, 0x4a3a30, -TRACK, .43, z);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const n = 1 + (R() * 4 | 0), x = 344 + (i > 0 ? 24 : 0) + i * 9; if (x > 356 && x < 372) continue; for (let k = 0; k < n; k++) { const c = pick([ORANGE, BLUE, GREEN, RED, 0x7a4ac8, YEL]); contenedor(en(x, 620 + j * 14), 5.4, 2.8, 12, c, 0, .3 + k * 2.8, 0); } }
  for (const z of [632, 648]) for (const x of [321, 350]) b(1.2, 19, 1.2, YEL, x, 9.5, z, true); for (const z of [632, 648]) b(38, 1.4, 1.4, YEL, 337, 19.4, z, true); b(5, 2.4, 18, INK, 333, 20.8, 640); b(.2, 7, .2, INK, 333, 16, 640); contenedor(en(333, 640), 3, 2.8, 12, ORANGE, 0, 9.6, 0); nave(480, 640, 36, 44, 8, 0xe8803a, 0x4a78b8);
  // embocaduras del tren: cochera al sur y túnel en la loma al norte
  b(10, 8, 14, 0xb06a4a, -TRACK, 4.2, T0 - 5, true); b(6, 5.4, .3, INK, -TRACK, 2.9, T0 + 2.2); for (let k = 0; k < 4; k++) b(44 - k * 9, 4, 26 - k * 5, pick(LEAF), -TRACK, 2 + k * 4, T1 + 10 + k, k === 0); b(8, 7, 2, 0x9a9a94, -TRACK, 3.5, T1 - 3, true); b(6, 5.4, .3, INK, -TRACK, 2.9, T1 - 4.1);
  // granja: granero, silo, vacas, huerta en bancales, estanque y espantapájaros
  b(18, 9, 24, 0xb03a34, 372, 4.7, 716, true); for (let k = 0; k < 4; k++) b(20 - k * 5, 1.4, 25, 0x5a4a48, 372, 9.6 + k * 1.3, 716, k === 0); { const p = cara(372, 716, 18, 24); p(8, 6, .2, WHITE, 0, 3.4); p(7.2, 5.4, .2, 0x8a2a28, 0, 3.4, .08); p(3, 2, .16, WHITE, 0, 8); p.lit(2.4, 1.5, 0, 8, 0xffd080); } b(7, 15, 7, 0xd0d4d8, 390, 7.5, 712, true); b(5, 2, 5, 0xb8584a, 390, 16, 712); casita(350, 714, WHITE, 0x4a6a8a);
  for (let k = 0; k < 12; k++) { const x = rnd(342, 425), z = rnd(742, 790), q = R() < .5; b(q ? 3 : 1.4, 1.3, q ? 1.4 : 3, WHITE, x, 1.6, z); b(q ? 1 : 1.5, .9, q ? 1.5 : 1, INK, x, 1.8, z); b(.9, .9, .9, WHITE, x + (q ? 1.8 : 0), 2.1, z + (q ? 0 : 1.8)); b(q ? 2.4 : 1, 1, q ? 1 : 2.4, INK, x, .7, z); } for (const z of [736, 796]) { b(90, .16, .2, WOOD, 384, 1.4, z); b(90, .16, .2, WOOD, 384, .8, z); for (let x = 340; x < 430; x += 6) b(.3, 1.8, .3, WOOD, x, .9, z); }
  for (let j = 0; j < 5; j++) { const z0 = 806 + j * 27; b(88, .3, 23, EARTH, 384, .3, z0 + 11); for (let k = 0; k < 7; k++) b(86, .8 + (j % 2) * .6, 1.6, [0x5aa84a, 0xb8c848, 0x3f8a4a, 0xe08a3a, 0x7ab85a][j], 384, .8, z0 + 2 + k * 3); } b(.3, 3.4, .3, WOOD, 366, 1.9, 845); b(3, .3, .3, WOOD, 366, 2.7, 845); b(1.4, 1.4, .8, RED, 366, 2.4, 845); b(.8, .8, .8, YEL, 366, 3.6, 845); b(1.6, .2, 1.6, WOOD, 366, 4.1, 845);
  b(34, .14, 22, 0x58b8d8, 374, .3, 968); b(22, .15, 30, 0x58b8d8, 374, .3, 968); for (let k = 0; k < 14; k++) arbol(374 + Math.cos(k * .45) * 24, 968 + Math.sin(k * .45) * 21, rnd(.9, 1.5)); for (let j = 0; j < 9; j++) b(92, 1.2, 1.8, j % 2 ? 0xd8b850 : 0xe4c864, 390, .7, 1004 + j * 8); cartel(300, 900, 'TOMATES', RED, WHITE, .5, 7);
  s = 1;
}

// lo que se mueve: coches por los dos bulevares, el mercancías y los molinos de viento de la ladera
export function makeEdges(H) {
  const { world, part, glow } = H, { copies } = bodyKit(H), P = (g, w, h, d, c, x, y, z, hull, m) => part(g, w, h, d, c, x, y, z, hull, m);
  const NC = 12, Z0 = 322, LEN = 880, cars = copies(NC * 2, g => modeloCoche(aEscala(enGrupo(g, part, glow), 1.14), 0xe8ecf0, { forma: 'suv', simple: true }));
  const loco = copies(1, g => locomotora(enGrupo(g, part, glow), ORANGE)), NW = 9, wag = copies(NW, g => plataforma(enGrupo(g, part, glow), [RED, BLUE]));
  const blade = copies(MILL.length, g => { for (let k = 0; k < 2; k++) P(g, k ? 34 : 1.3, k ? 1.3 : 34, .4, 0xf4f4f0, 0, 0, 0, false); });
  const J = { t: 0 }, wrap = v => ((v % LEN) + LEN) % LEN;
  const place = () => {
    for (let i = 0; i < NC * 2; i++) { const e = i < NC ? 1 : -1, d = i & 1 ? 1 : -1; cars.set(i, e * 283.5 - d * 3.2, Z0 + wrap(i * 71 + d * J.t * (13 + i % 4)), d > 0 ? 0 : Math.PI); }
    const L = T1 - T0 + 190, u = (J.t * 13) % L, hid = z => z > T0 + 2 && z < T1 - 10; const z0 = T0 - 20 + u; loco.set(0, TRACK, z0, 0, hid(z0) ? 0 : -60); for (let k = 0; k < NW; k++) { const z = z0 - 14 * (k + 1); wag.set(k, TRACK, z, 0, hid(z) ? 0 : -60); }
    MILL.forEach(([x, z], i) => blade.set(i, x - Math.sign(x) * 3, z, x > 0 ? -Math.PI / 2 : Math.PI / 2, 38, 0, J.t * (.7 + i * .06)));
  };
  place();
  return { J, update(dt) { J.t += dt; place(); }, snap(a) { a.push(J.t); }, show(w, i) { J.t = w[i]; place(); return i + 1; } };
}
