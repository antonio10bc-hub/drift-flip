// Drift Flip · EL BARRIO DEL NUDO (DISENO.md §18): las dos filas que hay entre la autopista y el aeropuerto (j = 5 y 6), y la fachada de la primera (j = 4).
// Al este, HOTELES: neones rosas y turquesas para el que duerme de paso. Al oeste, EL MERCADO: ladrillo, toldos y ropa tendida, donde vive la gente.
// En medio, un parque y el AVIÓN-BAR. Se construye con el kit del aeropuerto, en coordenadas de cada celda: se entra por z = -32; las rectas salen por
// z = +32 y los giros por x = +32. El coche pasa por el centro (o por la curva de 32 m con centro en la esquina interior); los edificios van en las franjas de fuera.
import * as THREE from 'three';
import { CELL } from '../city/city-grid.js';
import { bodyKit, loop } from './air-convoys.js';
import { makeArch } from './air-arch.js';
import { coche, enGrupo, enLote, furgoneta, moto as modeloMoto, motor, rueda as ruedaDe } from '../city/modelos.js';

const HP = Math.PI / 2, PI = Math.PI, YEL = 0xf2c230, WHITE = 0xf4f0e8, INK = 0x1a1c28, STEEL = 0x5a6070, RED = 0xd83a4a, BLUE = 0x3a7ad0, WOOD = 0x9a6a42;
const PINK = 0xff5aa0, AQUA = 0x3ae0e0, GOLD = 0xffd060, LIME = 0x8aff7a, WATER = 0x58c8e8;
export const BARRIO_CIRCUITS = {
  hoteles: { cells: [[3, 5], [2, 5], [1, 5], [1, 6], [2, 6], [3, 6]], closed: true },
  mercado: { cells: [[-1, 5], [-2, 5], [-3, 5], [-3, 6], [-2, 6], [-1, 6]], closed: true },
};
export const BARRIO_SPURS = { cells: [[0, 5], [0, 6]], to: [[0, 6], [0, 7]] };
export const barrioOf = x => x > 40 ? 'hoteles' : x < -40 ? 'mercado' : 'nudo';
export const PEOPLE = [];   // vecinos y viajeros: [x, z, rumbo, altura del suelo]

export function buildBarrio(K, lit, dz) {
  const { seedAt, setT, W, solid, deco, ramp, qp, rail, platform, palm, cone, suitcases, drums, pallets, arrow, car, taxi, brk, pon, rails, pieces } = K;
  const A = makeArch({ deco, solid, W, lit, dz }), { edif, sign, face, stall, lights, line, awning, shop, pick, rnd } = A; PEOPLE.length = 0;
  const GREY = [0xa8a8b2, 0xb4b4be], glow = (w, h, d, c, x, y, z, ry = 0) => deco(w, h, d, c, x, y, z, ry, false, true), flat = (w, d, c, x, z, y = .075) => deco(w, .02, d, c, x, y, z, 0, false);
  const curva = (r, h, a0 = .12, a1 = .12) => rail(Array.from({ length: 13 }, (_, i) => { const a = PI - a0 - (HP - a0 - a1) * i / 12; return [32 + r * Math.cos(a), -32 + r * Math.sin(a), typeof h === 'function' ? h(i / 12) : h]; }));
  const gente = (x, z, n = 1, y = 0) => { for (let k = 0; k < n; k++) { const [X, Z] = W(x + rnd(-1.6, 1.6) * (n > 1), z + rnd(-1.6, 1.6) * (n > 1)); PEOPLE.push([X, Z, rnd(0, 6.28), y]); } };
  const mesa = (x, z, c = RED) => brk(x, z, 1.3, 2.7, [c, WHITE, WOOD], (B, X, Z) => { B.box(1.2, .1, 1.2, WHITE, X, .85, Z); B.box(.14, .85, .14, INK, X, .42, Z, 0, false); B.box(2.6, .14, 2.6, c, X, 2.5, Z); B.box(1.3, .18, 1.3, WHITE, X, 2.65, Z, 0, false); B.box(.1, 1.7, .1, WHITE, X, 1.7, Z, 0, false); for (const a of [-1, 1]) { B.box(.5, .5, .5, c, X + a, .25, Z); } });
  const arbol = (x, z, c = 0x4f9a4a, c2 = 0x67b85a) => brk(x, z, 1.1, 6, [c, c2, 0x7a5a3a], (B, X, Z) => { B.box(1.8, .5, 1.8, 0xb8b0a4, X, .25, Z); B.box(.45, 2.8, .45, 0x7a5a3a, X, 1.8, Z); B.box(3, 1.8, 3, c, X, 4, Z); B.box(2, 1.3, 2, c2, X + .2, 5.4, Z - .1); });
  const moto = (x, z, c) => brk(x, z, .9, 1.3, [c, INK], (B, X, Z) => modeloMoto(enLote((...a) => B.box(...a), X, Z), c));
  const cajas = (x, z, C) => brk(x, z, 1, 1.5, [WOOD, ...C], (B, X, Z) => { for (let k = 0; k < 3; k++) { const a = X + (k % 2 - .5) * 1.1, y = k > 1 ? .75 : 0; B.box(1, .6, .9, WOOD, k > 1 ? X : a, y + .3, Z); B.box(.85, .25, .75, C[k % C.length], k > 1 ? X : a, y + .68, Z, 0, false); } });
  const rueda = (x, z) => brk(x, z, .8, 1.7, [INK, 0x3a3c46], (B, X, Z) => { for (let k = 0; k < 4; k++) { B.box(1.3, .38, 1.3, k & 1 ? 0x2a2c36 : INK, X + (k & 1) * .1, .2 + k * .4, Z, k * .2); } });
  const poste = (x, z, str, c, h = 13, bc = 0x2a2438) => {   // tótem de carretera con el nombre en vertical, visible por las dos caras
    const H = str.length * 6 * .42 + .4; solid(.9, h, .9, STEEL, x, z); deco(2.4, H, 1.1, bc, x, h - H / 2 + .4, z); for (const s of ['n', 's', 'e', 'o']) if (s === 'n' || s === 's') sign(face(x, z, 2.4, 1.1, s), str, 0, h - H / 2 + .4, .42, c, { vert: true, o: .08 }); glow(2.7, .25, 1.3, c, x, h + .5, z);
  };

  const HOTELES = [
    { turn: true, f() {   // MOTEL: dos plantas en L con galería; se sube por la rampa del patio y se corre por el tejado
      const D = [0xe8607a, 0x38b8b8, 0xf2b840], c = 0xf4d8c8;
      ramp(-18.5, -26, 0, 8, 16, 6.4, 0, [0xd8a8a0, 0xe4b8ac]);
      edif(-18.5, 1.5, 13, 23, 6.4, c, { st: 'motel', y0: 0, doors: D, sides: 'eo', floor: true, edge: PINK, deck: 0xc88a90 }); edif(6.5, 19.5, 39, 13, 6.4, c, { st: 'motel', y0: 0, doors: D, sides: 'sne', floor: true, edge: PINK, deck: 0xc88a90 }); solid(12, 6.4, 13, c, -19, 19.5, 0, true, true); flat(11.4, 12.4, 0xc88a90, -19, 19.5, 6.42);
      rail([[-12.6, -9, 7.3], [-12.6, 6, 7.3], [-11.2, 11, 7.3], [-7, 13.6, 7.3], [0, 13.7, 7.3], [22, 13.7, 7.3]]);
      flat(9, 9, WHITE, 21, -21); flat(7.6, 7.6, WATER, 21, -21, .085); for (const k of [-2, 0, 2]) flat(5, .3, 0xa8ecf8, 21 + k * .4, -21 + k, .095);   // piscina del patio
      for (const [x, z] of [[14.6, -24], [24, -14.6]]) mesa(x, z, AQUA); poste(-24.5, -23, 'MOTEL', PINK, 15);
      curva(32, 1.2); palm(25, 9.5); suitcases(-10, -21); gente(20, -14.6, 2); gente(-10, 9.5, 2);
    } },
    { f() {   // HOTEL SOL y HOTEL LUNA: dos torres gemelas con puente de cristal; sus fachadas son para el wallride
      for (const [s, c, t, n, C, h] of [[-1, 0xf0b88a, 0xfff0d8, 'SOL', GOLD, 27], [1, 0x6a7ac0, 0xd8e0ff, 'LUNA', AQUA, 34]]) {
        const P = edif(s * 19, 0, 14, 40, h, c, { st: 'hotel', trim: t, y0: 5, shops: { e: [], o: [] } }), p = P[s < 0 ? 'e' : 'o'];
        for (let u = -16; u <= 16; u += 4) { p(2.8, 3.6, .1, 0x9ad4e4, u, 2.2, .03); p.lit(2.6, 3.2, u, 2.2, 0xffd890, .12); } p(40, .5, .5, C, 0, 4.9, .1, true);
        sign(P.s, n, 0, h - 3.2, 1.05, C, { board: 0x241c3a }); sign(P.n, n, 0, h - 3.2, 1.05, C, { board: 0x241c3a }); sign(p, 'HOTEL', -s * 17, h * .56, .5, C, { vert: true, board: 0x241c3a, o: .5 });
        deco(9, .5, 9, t, s * 19, h + 2.6, 4); deco(6, 1.4, 6, C, s * 19, h + 3.5, 4, 0, false, true);
      }
      solid(23, 3.4, 5, 0x9ad4e4, 0, 3, 19.6, true, true); deco(23.1, .5, 5.2, WHITE, 0, 23.1, 3, 0, false); deco(23.1, .5, 5.2, WHITE, 0, 19.7, 3, 0, false); for (let x = -9; x <= 9; x += 3) deco(.2, 3, 5.1, WHITE, x, 21.3, 3, 0, false); glow(23, .16, .16, PINK, 0, 19.4, .4);
      ramp(0, -19, 0, 7, 6, 2, 0, GREY, false); platform(0, 0, 7, 26, 2, 0xb8a8c0); ramp(0, 19, PI, 7, 6, 2, 0, GREY, false); rail([[0, -12, 3], [0, 12, 3]]);
      for (const s of [-1, 1]) { flat(2.6, 34, 0xa82a4a, s * 9.6, 0); for (const z of [-22, 22]) palm(s * 9.8, z); gente(s * 10, 4, 2); } suitcases(9.8, -8); suitcases(-9.8, 9);
    } },
    { turn: true, f() {   // DINER cromado de los cincuenta: por el tejado y abajo por la barra
      ramp(-18.5, -26, 0, 7, 12, 4.4, 0, [0xc8ccd4, 0xd8dce4]);
      const P = edif(-18.5, 1, 12, 30, 4.4, 0xd8e4ea, { st: 'liso', y0: 0, sides: 'nseo', floor: true, edge: RED, deck: 0xc0ccd4 }); for (const s of ['e', 'o', 's', 'n']) { const p = P[s]; p(p.len + .1, .5, .16, RED, 0, 3.6, .06); p(p.len + .1, .12, .2, AQUA, 0, 3.1, .08, true); p(p.len - 2, 1.5, .1, 0x3a6a8a, 0, 2, .04); for (let u = -p.len / 2 + 2; u < p.len / 2 - 1; u += 2.2) p(.16, 1.5, .14, 0xf0f4f8, u, 2, .05); p.lit(p.len - 2.4, 1.3, 0, 2, 0xffe0a0); p(p.len, .8, .14, 0x9aa8b4, 0, .5, .05); }
      sign(P.e, 'DINER', 0, 5.9, .55, PINK, { o: -.4, board: 0x2a2438 });
      rail([[-15, 9, 5.3], [-14.6, 15, 5.2], [-11.5, 17.6, 4.6], [-6, 18, 3.6], [2, 17.4, 2.2], [10, 16.8, 1.1]]);
      edif(4, 23.2, 44, 6.6, 7.4, 0xf0e0b8, { st: 'pisos', y0: 3.9, sides: 'sn', shops: { s: [[-15, 9, { sign: 'CAFE', c: 0xc8604a }], [-4, 9, { sign: 'BAR', c: 0x3a8a7a }], [7, 9, { sign: 'PIZZA', c: 0xd8903a }], [17, 8, { sign: 'KEBAB', c: 0x8a4ab0, s: .2 }]] } });
      solid(1, 11, 1, STEEL, 21.5, -21.5); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; deco(1.7, 1.7, 1.8, k % 3 ? 0xf08ab8 : 0xffc0d8, 21.5 + Math.cos(a) * 2.7, 13 + Math.sin(a) * 2.7, -21.5, 0, k % 2 === 0); glow(.3, .3, 1.9, [GOLD, AQUA, WHITE][k % 3], 21.5 + Math.cos(a) * 2.7, 13 + Math.sin(a) * 2.7, -21.5); }   // el dónut gigante
      for (const [x, z] of [[17, 13], [21, 17.5]]) mesa(x, z, RED); curva(32, 1.2); [[24, -17, 0x8a3ab0], [18, -24, 0x3ab8b0]].forEach(([x, z, c]) => moto(x, z, c)); gente(14, 13.4, 3); gente(-10.5, 6, 2);
    } },
    { turn: true, f() {   // PISCINA del hotel: una terraza a 3 m con agua, trampolín y un tobogán que da la vuelta a su torre
      const c = 0xe8dcc8; ramp(-18.5, -26, 0, 8, 10, 3, 0, [0xd8ccb8, 0xe4d8c4], false);
      platform(-18.5, 5, 13, 42, 3, c); platform(1, 19.5, 26, 13, 3, c); ramp(26, 19.5, -HP, 9, 12, 3, 0, [0xd8ccb8, 0xe4d8c4], false);
      for (const [x, z, w, d] of [[-18.5, -2, 7, 16], [2, 21.6, 18, 5]]) { flat(w + 1, d + 1, 0x3a9ac0, x, z, 3.08); flat(w, d, WATER, x, z, 3.1); for (let k = 0; k < 5; k++) flat(rnd(1, 3), .2, 0xc0f4fc, x + rnd(-.3, .3) * w, z + rnd(-.4, .4) * d, 3.12); }
      for (const s of ['e', 's']) { const p = face(s === 'e' ? -18.5 : 1, s === 'e' ? 5 : 19.5, s === 'e' ? 13 : 26, s === 'e' ? 42 : 13, s); for (let u = -p.len / 2 + 1; u < p.len / 2; u += 1.5) p(.7, 2.2, .06, u % 3 ? 0x38b0c8 : WHITE, u, 1.2, .02); }
      solid(3.4, 9.6, 3.4, 0xf0924a, -19, 18.5, 3); deco(4.4, .4, 4.4, WHITE, -19, 12.8, 18.5); deco(5, .3, 5, RED, -19, 15.6, 18.5); for (const a of [-2, 2]) for (const b of [-2, 2]) deco(.18, 2.8, .18, WHITE, -19 + a, 14.2, 18.5 + b, 0, false);
      const r = rail([[-14, 2, 3.7], [-14, 9, 5], [-14, 18, 9.4], [-14.6, 22.5, 10.6], [-18, 24.6, 10], [-23, 23.6, 9], [-24.4, 18.5, 8], [-22.6, 13.8, 7], [-18, 12.8, 6], [-11, 14.6, 5], [-2, 15.4, 4.2], [10, 15.4, 3.7]], true); Object.assign(r, { lift: 18, label: '¡TOBOGÁN!', comboName: 'TOBOGÁN', comboPts: 250 });
      edif(20.5, -20.5, 10, 10, 9.6, 0x58b8b0, { st: 'hotel', y0: 3.4, trim: WHITE }); curva(32, 1.2); palm(24, 9); mesa(-10, -22, 0xf0924a); gente(-12.8, -8, 2, 3); gente(8, 15, 3, 3);
    } },
    { f() {   // LAVACOCHES: túnel con rodillos y espuma; por encima, el tejado termina en trampolín
      ramp(-17, -26, 0, 8, 14, 5.6, 0, [0x7ab8d8, 0x8ac8e4]);
      edif(-16.8, 3, 18, 30, 5.6, 0xe8f0f4, { st: 'nave', y0: 0, trim: 0x2a8ac8, sides: 'nso', floor: true, edge: AQUA, deck: 0xb8ccd8 });
      solid(1, 5, 30, 0x2a8ac8, 7.3, 3); solid(15.6, .6, 30, 0xe8f0f4, 0, 3, 5, true, true); deco(15.8, .3, 30.2, AQUA, 0, 5.45, 3, 0, false, true); flat(15, 29.4, 0xb8ccd8, 0, 3, 5.62);
      ramp(0, 11.5, 0, 9, 6.5, 1.8, 5.6, [0x2a8ac8, 0x3a9ad8]);
      for (const z of [-7, 1, 9]) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) deco(1.5, 1.05, 1.5, k & 1 ? [RED, 0x3a7ad0, 0xf2c84a][(z + 7) / 8] : WHITE, s * 6, .7 + k * 1.05, z, k * .4, false);   // rodillos
      for (let k = 0; k < 16; k++) flat(rnd(.8, 2.6), rnd(.6, 2), k % 3 ? 0xd8f4fc : 0xf0c8e8, rnd(-5, 5), rnd(-10, 24), .08 + k * .0004); glow(12, .3, .3, LIME, 0, 4.8, -12.1);
      const F = face(0, 3, 15.6, 30, 's'); sign(F, 'WASH', 0, 7.2, .6, AQUA, { board: 0x1a3a5a, o: .2 }); rail([[0, -11, 1], [0, 16, 1]]);
      edif(19.5, 0, 13, 40, 13, 0xd890a8, { st: 'hotel', trim: 0xfff0f4, y0: 3.8, shops: { o: [[-13, 9, { sign: 'RENT', c: 0x3a9a6a }], [0, 9, { sign: 'TAXI', c: 0xc89a20 }], [13, 9, { sign: 'CAFE', c: 0xb0584a }]] } });
      car(-22.5, 23, 0xe85a8a, HP); cone(10, -22); cone(-6, 23); gente(11, 2, 3); moto(10.6, 14, 0xf2c84a);
    } },
    { turn: true, f() {   // AUTOCINE: pantalla gigante, coches aparcados con una barra por los techos y el bar de las palomitas
      ramp(-19, -26, 0, 7, 12, 4.6, 0, [0x7a5a9a, 0x8a6aaa]); const P = edif(-19, -3, 11, 22, 4.6, 0x6a4a8a, { st: 'liso', y0: 0, floor: true, edge: GOLD, deck: 0x5a3a7a }); sign(P.e, 'CINE', 0, 3.4, .4, GOLD, { board: 0x241c3a }); P.e(16, 1.1, .16, INK, 0, 1.8, .05); P.e.lit(15.6, .9, 0, 1.8, 0xffd890, .16); awning(P.e, 16, 0, 2.5, RED);
      solid(34, 13, 1.6, 0x3a3448, 2, 25.4, 2); for (const x of [-11, 2, 15]) solid(1.4, 2.4, 1.4, STEEL, x, 25.4); const S = face(2, 25.4, 34, 1.6, 's'); S(31, 11, .1, 0x182a5a, 0, 8.6, .02, true);
      { const px = (w, h, c, u, y) => S(w, h, .1, c, u, y, .1, true); for (let k = 0; k < 18; k++) px(.35, .35, WHITE, rnd(-15, 15), rnd(8, 13.6)); px(5, 5, 0xfff0b0, 8, 11); px(3, 6.6, 0xfff0b0, 8, 11); px(6.6, 3, 0xfff0b0, 8, 11); S(31, 2.4, .1, 0x3a7a5a, 0, 4.3, .12, true); S(31, .3, .1, WHITE, 0, 4, .2, true); S(9, 1.6, .1, RED, -4, 6.6, .2, true); S(4.6, 1.4, .1, 0x8ad8f0, -4.4, 8, .2, true); for (const u of [-7, -1.2]) S(1.6, 1.6, .1, INK, u, 5.7, .3, true); }   // en la pantalla, un coche que salta delante de la luna
      const C = [0xe85a5a, 0x3ab8b0, 0xf2c84a, 0x8a5ad0, 0xf4f0e8]; [-15, -8, -1, 6, 13].forEach((x, k) => { car(x, 16, C[k], 0, true); flat(.2, 6, WHITE, x + 3.5, 16); }); rail([[-18, 16, 2.4], [16, 16, 2.4], [21, 15.4, 1.1]]);
      curva(32, 1.2); edif(21, -21, 9, 9, 6.4, 0x3a5a8a, { st: 'nave', y0: 0, trim: PINK }); poste(24.6, 22, 'CINE', GOLD, 14); gente(-11, -6, 3); mesa(-10.6, 6, GOLD); gente(-6, 11.4, 2);
    } },
  ];

  const MERCADO = [
    { turn: true, f() {   // MERCADO cubierto: puestos debajo y toldos por encima, que se cruzan rodando
      const FR = [0xe85a4a, 0xf2a83a, 0x7ac04a, 0xf2e04a, 0x9a4a8a]; ramp(-18.5, -26, 0, 8, 13, 4.7, 0, [WOOD, 0xa87850]);
      for (const [x, z, w, d] of [[-18.5, 6.5, 13, 39], [6, 19.5, 36, 13]]) { solid(w, .5, d, 0xd87a4a, x, z, 4.2, true, true); const al = w > d, n = Math.round((al ? w : d) / 2.6); for (let k = 0; k < n; k++) { const u = (k + .5) / n - .5; flat(al ? w / n : w, al ? d : d / n, k & 1 ? 0xf4ead8 : [0xd8584a, 0x3a9a8a][al ? 1 : 0], x + (al ? u * w : 0), z + (al ? 0 : u * d), 4.72); } deco(w + .2, .5, d + .2, 0xb85a3a, x, 4.35, z, 0, false); }
      for (const [x, z] of [[-24, -11], [-13, -11], [-24, 3], [-13, 3], [-24, 14], [-13, 14], [-24, 25], [-10, 25], [4, 25], [18, 25], [4, 14], [18, 14]]) solid(.6, 4.2, .6, WOOD, x, z);
      for (const [x, z, a] of [[-21, -7, false], [-21, 0, false], [-21, 7.5, false], [-21, 14, false], [-14, 22, true], [-6, 22, true], [1, 22, true], [9, 22, true], [15, 22, true]]) stall(x, z, pick(A.CLOTH), a, [pick(FR), pick(FR), pick(FR), pick(FR)]);
      lights(-12.4, -12, -12.4, 13, 4.2, 9, [0xff6a4a, 0xffc850]); lights(-12, 13.4, 23, 13.4, 4.2, 12, [0xff6a4a, 0xffc850]); cajas(-11, -6, FR); cajas(-10.6, 8, FR); cajas(8, 12, FR); cajas(14, 11.6, FR);
      rail([[-12.6, -10, 5.6], [-12.6, 8, 5.6], [-10.6, 12, 5.6], [-7, 13.6, 5.6], [8, 13.4, 5.6], [15, 11.4, 5.2], [22, 8.6, 4]]); curva(32, 1.2);
      edif(21, -21, 10, 10, 9.6, 0xc87a5a, { st: 'pisos', y0: 3.4, shops: { o: [[0, 8, { c: 0x3a8a5a }]] } }); gente(-15.6, 0, 3); gente(4, 16.5, 4); gente(-11, 15, 2);
    } },
    { f() {   // PATIO DE VECINOS: cuerdas de ropa de fachada a fachada y una barra que las imita
      edif(-19, 0, 13, 46, 16, 0xd88a62, { st: 'pisos', zig: true, y0: 3.9, shops: { e: [[-16, 8, { sign: 'PAN', c: 0xd8a04a }], [-5, 8, { c: 0x4a8ab0 }], [6, 8, { c: 0x8a5a9a }], [16.5, 8, { sign: 'BAR', c: 0x3a8a6a }]] } });
      edif(19, -12.5, 13, 21, 9.9, 0xe8c08a, { st: 'pisos', y0: 3.9, shops: { o: [[-5, 8, { sign: 'FLOR', c: 0xe06a8a, s: .2 }], [5, 8, { c: 0x5a9a6a }]] } }); edif(19, 11.5, 13, 23, 13, 0x7aa8a0, { st: 'pisos', zig: true, y0: 3.9, trim: 0xf8f4ea, shops: { o: [[-6, 9, { sign: 'RADIO', c: 0x4a5a9a, s: .2 }], [5, 9, { c: 0xc85a4a }]] } });
      for (const [z, y] of [[-18, 8.6], [-7, 9.4], [3, 11], [10, 8.4], [18, 11.6]]) line(-12.4, z, 12.4, z, y, 9);
      rail([[0, -20, .8], [0, -10, 2], [0, 0, 4.2], [0, 10, 2], [0, 20, .8]]); for (const z of [-10, 0, 10]) solid(.3, z ? 1.5 : 3.7, .3, WOOD, 0, z);
      for (const s of [-1, 1]) { ramp(s * 7, -13, 0, 4.4, 6, 1.6, 0, [WOOD, 0xa87850]); }
      moto(-11, -20, 0xe85a4a); moto(-11, -17.5, 0x4a9ae0); arbol(11, 22); mesa(-10.8, 18.5, 0x3a8a6a); gente(-11, 1, 2); gente(11, -3, 3); gente(-10.8, 21.5, 1);
    } },
    { turn: true, f() {   // TALLER DE TAXIS: naves con dientes de sierra, una grúa con la plataforma bajada y torres de neumáticos
      edif(-19.5, -16.5, 12, 17, 7, 0xb87848, { st: 'nave', y0: 0, trim: YEL, roof: false }); solid(12, 2, 33, 0xb87848, -19.5, 8.5, 5); for (const s of ['e', 'o']) { const p = face(-19.5, 8.5, 12, 33, s); p(33, .5, .2, YEL, 0, 5.3, .05); for (let u = -14; u <= 14; u += 4) p(2.6, .8, .1, 0x9ad4e4, u, 6.2, .04); }
      for (const x of [-24.8, -14.2]) for (const z of [8.6, 24.4]) solid(.8, 5, .8, STEEL, x, z); for (const z of [2, 14]) glow(8, .16, .4, 0xfff2c0, -19.5, 4.9, z);   // nave abierta: se cruza al venir de la parada de taxis
      for (let z = -21; z <= 21; z += 7) { for (let k = 0; k < 4; k++) deco(12, .7, 1.7 * (4 - k) - .4, 0x8a5a3a, -19.5, 7.3 + k * .7, z - k * .85, 0, k === 0); deco(11, 2, .12, 0x9ad4e4, -19.5, 8.6, z + 3, 0, false); }
      { const p = face(-19.5, 0, 12, 50, 'e'); sign(p, 'TAXI', 3, 6, .42, YEL, { board: INK, o: .4 }); }
      const T = (x, z, y = 0) => { deco(2.1, .8, 4.4, YEL, x, y + .8, z); deco(1.9, .6, 2.3, 0x2a3a5a, x, y + 1.45, z - .2, 0, false); deco(2.14, .25, 4.42, INK, x, y + .8, z, 0, false); for (const a of [-1.05, 1.05]) for (const b of [-1.4, 1.4]) deco(.3, .7, .7, INK, x + a, y + .35, z + b, 0, false); };
      for (const z of [-12, 10]) { for (const s of [-1.6, 1.6]) solid(.4, 3.6, .4, RED, -11.4 + s, z); deco(3.4, .3, 4.6, RED, -11.4, 2.4, z, 0, false); T(-11.4, z, 2.5); }   // coches en el elevador
      ramp(-8, 19.5, HP, 4.6, 9, 3, 0, [0xc8ccd4, 0xb0b4bc]); solid(4, 3, 4.6, 0xd8903a, 3, 19.5, 0, true, true); solid(3, 2.4, 4, 0xe0a040, 6.8, 19.5); deco(3.1, .8, 3, 0x2a3a5a, 7, 2, 19.5, 0, false); glow(.5, .3, 2, 0xffa020, 6.4, 2.6, 19.5); for (const x of [-4, 0, 6.6]) for (const s of [-2.2, 2.2]) deco(1.2, 1.2, .5, INK, x, .6, 19.5 + s, 0, false);
      for (const [x, z] of [[14, 23], [17, 21], [16, 24.6], [-11, -22], [20, -16.4], [17, -20]]) rueda(x, z); T(22, 21); T(22, -22); for (let k = 0; k < 8; k++) flat(rnd(1, 3), rnd(.8, 2.4), 0x2a2a30, rnd(-10, 16), rnd(-14, 14), .078); curva(32, 1.2); drums(12, -24); gente(-10, 0, 3); gente(12, 16, 1);
    } },
    { turn: true, f() {   // AZOTEAS: cinco casas en escalera, de tejado en tejado y vuelta a la calle
      const H = (x, z, w, d, h, c, o = {}) => edif(x, z, w, d, h, c, { st: 'pisos', y0: h > 5 ? 3.4 : 0, floor: true, edge: 0xf0e0c0, ...o });
      ramp(-18.5, -26, 0, 7, 10, 3.4, 0, [0xc87a5a, 0xd88a6a]); H(-18.5, -10, 12, 12, 3.4, 0xe8a87a, { st: 'nave', trim: 0x3a8a8a, deck: 0xc8785a }); ramp(-18.5, -10, 0, 7, 6, 2.2, 3.4, [0xc87a5a, 0xd88a6a], false);
      H(-18.5, 2.5, 13, 13, 5.6, 0x68a8b0, { deck: 0xb86a50 }); ramp(-18.5, 3, 0, 7, 6, 2.2, 5.6, [0xc87a5a, 0xd88a6a], false); H(-18, 17.5, 15, 17, 7.8, 0xd8a0a8, { deck: 0xc8785a, y0: 4 });
      H(-3.5, 19.5, 14, 13, 5.6, 0xe8d090, { deck: 0xb86a50 }); H(10.5, 19.5, 14, 13, 3.4, 0x8ab08a, { st: 'nave', trim: 0xb85a4a, deck: 0xc8785a });
      for (const [x, z, y, c] of [[-23, 6.5, 5.6, WOOD], [-23.5, 24, 7.8, 0x4a9ae0], [-8, 24.3, 5.6, WOOD]]) { solid(2, 2.4, 2, c, x, z, y); deco(2.2, .2, 2.2, INK, x, y + 2, z, 0, false); deco(2.6, .3, 2.6, 0x8a4a3a, x, y + 2.5, z, 0, false); }
      line(-24.4, 12, -24.4, 21, 9.8, 5); line(-8, 25.6, 3, 25.6, 7.6, 6); rail([[-12.6, -4, 6.5], [-11.5, 1, 6.4], [-8, 5, 5.6], [-2, 7, 4], [4, 7.6, 2.4]]); rail([[-9, 13.6, 6.5], [3, 13.6, 6.5]]); rail([[5, 13.6, 4.3], [17, 13.6, 4.3]]);
      curva(32, 1.2); edif(21, -21, 10, 10, 13, 0xd87a5a, { st: 'pisos', zig: true, y0: 3.9 }); arbol(-10, -22, 0xe07a9a, 0xf0a0b8); gente(-22, 20, 2, 7.8); gente(8, 24, 2, 3.4); gente(-10, 6, 2); moto(23, 11, 0x5ac08a);
    } },
    { f() {   // ESCALINATA: escaleras anchas entre casas, una placita arriba y pasamanos a los lados
      const ST = [0xc8bca8, 0xb4a894]; ramp(0, -25, 0, 14, 13, 3.6, 0, ST, false); platform(0, 0, 14, 24, 3.6, 0xc8bca8); ramp(0, 25, PI, 14, 13, 3.6, 0, ST, false);
      for (const s of [-1, 1]) { rail([[s * 6.6, -25, 1], [s * 6.6, -12, 4.6], [s * 6.6, 12, 4.6], [s * 6.6, 25, 1]]); }
      for (let k = 0; k < 6; k++) for (let j = 0; j < 10; j++) if (k + j & 1) flat(2.1, 2.1, 0xb85a4a, -5.2 + k * 2.1, -10 + j * 2.2, 3.68);   // baldosas de la placita
      const L = edif(-19.5, -11, 12, 25, 12.8, 0x5a90a8, { st: 'pisos', zig: true, y0: 3.7, trim: WHITE }), Rr = edif(19.5, 9, 12, 29, 12.8, 0xe09a5a, { st: 'pisos', y0: 3.7 }); edif(-19.5, 13.5, 12, 22, 9.8, 0xe8d8b8, { st: 'pisos', y0: 3.7, by: { n: 'mural' } }); edif(19.5, -16.5, 12, 19, 9.8, 0xc86a7a, { st: 'pisos', y0: 3.7, by: { s: 'mural', n: 'liso' } });
      sign(L.e, 'BAR', 4, 6.9, .4, LIME, { board: 0x1a3a2a, o: .9 }); sign(Rr.o, 'HOSTAL', 0, 10, .34, GOLD, { vert: false, board: 0x3a2438, o: 1.3 });
      lights(-13.2, -8, 13.2, -4, 10, 10, [0xffe08a, 0xff8ab0]); lights(-13.2, 8, 13.2, 4, 10, 10, [0xffe08a, 0x8ae0ff]); line(-13.2, 0, 13.2, 0, 12.2, 8);
      for (const [x, z] of [[-10.4, -20], [10.4, 20]]) arbol(x, z, 0xe07a9a, 0xf0a0b8); cajas(10.5, -20, [0xf2a83a, 0x7ac04a]); moto(-10.4, 21, 0xf2c84a); gente(-5.2, 5, 2, 3.6); gente(10.4, 2, 2); gente(-10.4, -4, 2);
    } },
    { turn: true, f() {   // TRANVÍA-BAR: un tranvía viejo que ya no va a ninguna parte; se recorre por el techo
      const X = -15.5, c = 0x2e8a6a; ramp(X, -26, 0, 3.4, 12, 4, 0, [WOOD, 0xa87850]);
      for (const z of [-6.8, 6.6]) { solid(3.4, 3.2, 13, c, X, z, .8, true, true); deco(3.5, 1.1, 12, 0xfff0c0, X, 2.7, z, 0, false); deco(3.52, .3, 13.04, 0xf2e0b0, X, 1.8, z, 0, false); for (let k = -5; k <= 5; k += 2) deco(3.54, 1.1, .25, c, X, 2.7, z + k, 0, false); for (const e of [-4, 4]) { deco(2.7, .5, 2.6, INK, X, .55, z + e, 0, false); for (const o of [-.8, .8]) for (const s of [-1, 1]) ruedaDe(pon(X, z), s * 1.3, e + o, .38, .24); } deco(3.56, .16, 13.06, GOLD, X, 3.5, z, 0, false); for (const e of [-1, 1]) { const f = z + e * 6.5; if (Math.abs(f) < 3) continue; deco(2.6, 1, .16, 0x2a3a5a, X, 2.75, f, 0, false); deco(.12, 1, .24, c, X, 2.75, f, 0, false); deco(.6, .5, .3, 0xfff2c0, X, 1.5, f, 0, false, true); deco(3, .3, .5, INK, X, .95, f, 0, false); deco(1.4, .3, .2, GOLD, X, 3.62, f, 0, false); } for (const u of [-4.6, 4.6]) { deco(3.6, 2.3, 1.2, 0x8a6a3a, X, 2.05, z + u, 0, false); deco(3.68, 2.1, .46, 0xfff0c0, X, 2.05, z + u - .27, 0, false); deco(3.68, 2.1, .46, 0xfff0c0, X, 2.05, z + u + .27, 0, false); } } deco(2.8, 2.6, .8, INK, X, 2, -.1, 0, false); { const p = face(X, -.1, 3.4, 26, 'e'); p.lit(24, 1, 0, 2.7, 0xffd890, .12); sign(p, 'TRAM-BAR', 0, 4.9, .34, GOLD, { board: 0x3a1a24, o: -.5 }); }
      rail([[X, -12, 4.9], [X, 13, 4.9], [X + 1.2, 16, 4.6], [X + 5, 17.4, 3.8], [-2, 17.4, 2.6], [8, 16.4, 1.1]], true); for (const s of [-.9, .9]) deco(.2, .12, 50, STEEL, X + s, .07, 0, 0, false);
      edif(-23.4, 0, 6.4, 50, 10, 0xc88a5a, { st: 'pisos', zig: true, y0: 3.7, sides: 'ens' }); edif(5, 23.4, 42, 6.4, 7, 0xa85a5a, { st: 'pisos', y0: 3.7, sides: 'sne', shops: { s: [[-15, 9, { c: 0x4a8ab0, sign: 'LIBROS', s: .2 }], [-4, 9, { c: 0xd8a04a }], [7, 9, { c: 0x5a9a6a, sign: 'TE' }], [17, 8, { c: 0x8a5a9a }]] } });
      for (const [x, z, q] of [[-10.4, -14, RED], [-10.4, -4, 0x2e8a6a], [-10.4, 6, GOLD]]) mesa(x, z, q); lights(-13.6, -13, -9, 14, 4.4, 9, [0xffe08a]); curva(32, 1.2); edif(21, -21, 9, 9, 6.6, 0xe8c890, { st: 'pisos', y0: 3.4 }); arbol(12, 18); gente(-10.6, 1, 4); gente(14, 18, 2);
    } },
  ];

  const CENTRO = [
    { c: [0, 5], f() {   // PARQUE DE ESPERA: un montículo con cerezos donde se mira pasar aviones
      const ST = [0x9ab878, 0xa8c488]; ramp(0, -22, 0, 12, 10, 2.8, 0, ST, false); platform(0, 0, 12, 24, 2.8, 0x8aa868); ramp(0, 22, PI, 12, 10, 2.8, 0, ST, false); flat(4, 24, 0xd8ccb0, 0, 0, 2.9); for (const s of [-1, 1]) rail([[s * 5.4, -11, 3.7], [s * 5.4, 11, 3.7]]);
      for (const s of [-1, 1]) { qp(s * 17, 0, s * HP, 20, 5, [0x9aa8b8, 0xa8b4c4]); for (const z of [-22, -16, 16, 22]) arbol(s * 18, z, 0xe07a9a, 0xf0a0b8); for (let k = 0; k < 14; k++) flat(.5, .4, 0xf0a0b8, s * rnd(8, 24), pick([-1, 1]) * rnd(12, 25), .08); }
      for (const s of [-1, 1]) { deco(.16, 1.2, .16, STEEL, s * 3, 3.4, 10.6, 0, false); deco(.5, .4, .9, 0xf2c84a, s * 3, 4.1, 10.8, 0, false); } gente(-3, 8, 2, 2.8); gente(3.4, 6, 2, 2.8); gente(20, 13, 2); gente(-20, -13, 2);
    } },
    { c: [0, 6], f() {   // AVIÓN-BAR: el primer avión que aterrizó aquí, varado y lleno de bombillas. Escalera a la cola, barra por el lomo y ala de pista de baile
      const x = 14; ramp(x, -27, 0, 4.4, 13, 7, 0, [0xd8dce4, 0xb8bcc4]);
      solid(5, 5, 36, 0xf0ece0, x, 4, 2, true, true); deco(5.1, .9, 36, RED, x, 3.6, 4, 0, false); deco(5.12, .3, 36, GOLD, x, 4.25, 4, 0, false); deco(4.3, 4.3, 2, 0xf0ece0, x, 4.2, 22.9); deco(3.4, 3.4, 1.4, 0xf0ece0, x, 4, 24.5); deco(2.3, 2.3, 1, 0xf0ece0, x, 3.8, 25.6); deco(1.1, 1.1, .5, INK, x, 3.7, 26.3); deco(4.36, .8, 1.9, RED, x, 3.6, 22.9, 0, false); deco(3.6, .8, .5, 0x2a3a5a, x, 5.95, 23.9, 0, false); for (const u of [-.7, .7]) deco(.14, .8, .6, 0xf0ece0, x + u, 5.95, 23.9, 0, false); deco(4.38, .7, .9, 0x2a3a5a, x, 5.6, 23.1, 0, false); for (let z = -11; z < 20; z += 5) deco(5.05, 4.6, .1, 0xcac4b4, x, 4.4, z, 0, false);
      for (const s of ['e', 'o']) { const p = face(x, 4, 5, 36, s); for (let u = -16; u <= 16; u += 2) { p(1, .9, .08, 0x2a3a5a, u, 5.4, .04); p.lit(.9, .8, u, 5.4, 0xffc870, .1); } sign(p, 'AVION-BAR', 0, 9.6, .4, PINK, { o: -1.2, board: 0x2a1a34 }); p(3, 3.4, .2, INK, 8, 3.8, .05); p(3.4, .2, 1.6, WOOD, 8, 2, .8); }
      for (const [y, w, c] of [[8.6, 3.2, RED], [10.6, 2.6, RED], [12.4, 2, GOLD]]) for (const s of [-1, 1]) deco(.5, 2.1, w, c, x + s * 3.4, y, -12 - (y - 8) * .3);
      solid(25, .7, 8, 0xe0dccc, -1, 2, 3.7, true, true); deco(25.1, .25, 8.1, GOLD, -1, 4.3, 2, 0, false, true); for (let k = 0; k < 6; k++) for (let j = 0; j < 4; j++) flat(1.9, 1.9, [PINK, AQUA, GOLD, 0x8a5ad0][(k * 3 + j) % 4], -11 + k * 2, -1 + j * 2, 4.42);   // el ala, con su pista de baile
      solid(8, .7, 6, 0xe0dccc, x + 6.6, 3, 3.7, true, true); for (const s of [-1, 1]) { motor(pon(s > 0 ? 21 : -6, 4), 0, 2.4, 0, 2.4, 5, RED, { pilon: .3 }); glow(1.2, 1.2, .1, 0xffb050, s > 0 ? 21 : -6, 2.4, 6.72); } solid(1, 3.7, 1, STEEL, -12.6, 2);
      ramp(-9.5, -19.5, 0, 5, 17.5, 4.4, 0, [WOOD, 0xa87850], false); rail([[x, -13, 7.9], [x, 21, 7.9], [x, 26, 6.4]]);
      for (const [a, b] of [[-20, -18], [-20, -6], [-20, 6], [-16, 16], [-21, 20], [8, 16]]) mesa(a, b, pick([RED, GOLD, AQUA])); lights(-24, -20, x - 2, -8, 7.4, 13, [0xffe08a, 0xff8ab0, 0x8ae0ff]); lights(-24, 22, x - 2, 10, 7.4, 13, [0xffe08a, 0xff8ab0, 0x8ae0ff]); for (const z of [-20, 22]) solid(.4, 7.4, .4, WOOD, -24, z);
      gente(-20, 0, 3); gente(-17, 11, 3); gente(-4, 3, 4, 4.4); gente(8.6, 13, 2);
    } },
  ];

  const place = (p, zone, idx, n, c, yin, yout) => {
    const [i, j] = c, cx = i * CELL, cz = j * CELL, r0 = rails.length; seedAt('a:b' + i + ',' + j); setT(cx, cz, yin, 1); p.f(); arrow(0, -24, 0); if (p.turn) arrow(24, 0, HP); else arrow(0, 24, 0);
    const [ex, ez] = W(0, -30); pieces.push({ zone, idx, n, cell: c, cx, cz, yin, yout, din: [Math.round(Math.sin(yin)), Math.round(Math.cos(yin))], dout: [Math.round(Math.sin(yout)), Math.round(Math.cos(yout))], entry: { x: ex, z: ez, yaw: yin }, sea: false, r0, r1: rails.length });
  };
  const yawOf = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
  for (const [zone, L] of [['hoteles', HOTELES], ['mercado', MERCADO]]) { const cs = BARRIO_CIRCUITS[zone].cells, n = cs.length; L.forEach((p, k) => place(p, zone, k, n, cs[k], yawOf(cs[(k + n - 1) % n], cs[k]), yawOf(cs[k], cs[(k + 1) % n]))); }
  for (const p of CENTRO) place(p, 'nudo', -1, 0, p.c, 0, 0);

  // enlaces en las bocacalles: barra corta o cajón, alternos, en el eje de la marcha
  seedAt('a:b-enlaces');
  for (const s of [-1, 1]) for (const [x, z, yaw, k] of [[200, 400, -HP, 0], [120, 400, -HP, 1], [80, 440, 0, 0], [120, 480, HP, 1], [200, 480, HP, 0], [240, 440, PI, 1]]) {
    setT(s * x, z, s < 0 ? (Math.abs(yaw) === HP ? yaw : PI - yaw) : yaw, 1); if (s < 0 && x === 240) setT(-240, 440, 0, 1); if (s < 0 && x === 80) setT(-80, 440, PI, 1);
    if (k) { const c = s > 0 ? [0xd890a8, 0xe4a8bc] : [WOOD, 0xa87850]; ramp(0, -10, 0, 6, 4.5, 1.5, 0, c, false); platform(0, 0, 6, 11, 1.5, s > 0 ? 0xc87898 : 0xb07a4a); ramp(0, 10, PI, 6, 4.5, 1.5, 0, c, false); } else rail([[0, -11, 1], [0, -5, 1.5], [0, 5, 1.5], [0, 11, 1]]);
  }

  // ---------- la primera fila (j = 4) estrena fachada: lo que había eran cajas lisas ----------
  const skin = (i, fn) => { seedAt('a:b-piel' + i); setT(i * CELL, 4 * CELL, -HP, 1); fn(); }, S = { skin: true };
  skin(3, () => { edif(-18, 2, 12, 22, 3.4, 0xd8d0c0, { ...S, st: 'nave', y0: 0, trim: RED, roof: false }); sign(face(13, 0, 14, 20, 's'), 'GAS', 0, 6.6, .4, RED, { board: WHITE, o: -.3 }); sign(face(-18, 2, 12, 22, 'e'), 'SHOP', 0, 4.4, .36, GOLD, { board: 0x3a2438, o: -.3 }); gente(-9.5, 6, 2); });
  skin(2, () => { for (const s of ['e', 'o']) { const p = face(0, 0, 44, 44, s); for (let k = 0; k < 6; k++) p(2.4, .9, .08, [RED, GOLD, AQUA, LIME, PINK, BLUE][k], 10, 1.7 + k * 3 - (s === 'e' ? 0 : .8), -.2); } gente(24.6, 6, 2); });
  skin(1, () => { for (const [x, z] of [[16.5, 11], [-20, -12]]) { const P = edif(x, z, 8, 9, 4, 0x8ec8dc, { ...S, st: 'liso', y0: 0, roof: false }); for (const s of ['e', 'o', 'n', 's']) { P[s](P[s].len - 1.4, 2, .1, 0x2a4a6a, 0, 2, .04); for (let u = -2.6; u < 3; u += 1.3) P[s](.12, 2, .14, WHITE, u, 2, .05); P[s].lit(P[s].len - 1.6, 1.8, 0, 2, 0xffe0a0); } } for (const s of ['s', 'n']) sign(face(-1, 16, 54, 16, s), 'TREN', s === 's' ? 12 : -12, 16.9, .3, WHITE, { board: 0x2a4a8a, o: .3 }); for (const x of [-22, 0, 22]) for (const z of [10, 22]) for (let y = 2; y < 16; y += 3.5) deco(1.4, .4, 1.4, [RED, BLUE][(y | 0) % 2], x, y, z, 0, false); gente(-3, 13, 4, 18); gente(12, -14, 3); });
  skin(0, () => { for (const s of [-1, 1]) { const p = face(s * 22, 0, 6, 30, s > 0 ? 'e' : 'o'); A.STY.mural(p, 0, 5, 0x8a8e9a, {}); } gente(-9, -20, 3); gente(9.5, 20, 3); });
  skin(-1, () => { const P = edif(18.5, -7, 13, 24, 17, 0xe8d8c0, { ...S, st: 'hotel', trim: 0xfff4e4, y0: 5.2, roof: false, shops: { o: [[7, 8, { c: 0xc86a4a }]] } }); sign(P.s, 'HOTEL', 0, 14.6, .5, PINK, { board: 0x3a1a34, o: .5 }); sign(P.n, 'HOTEL', 0, 14.6, .5, PINK, { board: 0x3a1a34, o: .5 }); edif(19.5, -7, 8, 14, 20.4, 0xd8c4a8, { ...S, st: 'liso', y0: 0, sides: '', roof: true }); gente(6, 5, 2); });
  skin(-2, () => { const P = edif(17, 6, 14, 18, 3.6, 0xd8dce4, { ...S, st: 'liso', y0: 0, roof: false }); P.n(11, 1.8, .1, 0x3a6a8a, 0, 2, .04); P.e(15, 1.8, .1, 0x3a6a8a, 0, 2, .04); sign(P.o, 'RENT', 0, 5, .3, WHITE, { board: 0x2e8a4a, o: .6 }); gente(8.6, 8, 2); });
  skin(-3, () => { stall(20, -8, YEL, false, [0xf2a83a, RED, WHITE, 0x7ac04a]); sign(face(-16, 15, 4, 20, 'e'), 'TAXI', 0, 4.4, .34, YEL, { board: INK, o: -.4 }); gente(-13.6, 12, 3); gente(18, -5, 2); });
  // farolillos de acera a acera en las calles del mercado
  setT(0, 0, 0, 1); seedAt('a:b-calles');
  for (const z of [381, 417, 463]) { for (const x of [-108, -132]) solid(.35, 6.4, .35, WOOD, x, z); lights(-108, z, -132, z, 6.3, 7, [0xff6a4a, 0xffc850, 0x8ae0a0], .8); }
}

// ===================== LO QUE SE MUEVE: taxis y furgonetas por el barrio, y gente que salta cuando haces trucos cerca =====================
export function makeBarrioLife(H) {
  const { world, part, glow, BOX, mat, sfx, S } = H, { body, copies } = bodyKit(H);
  const P = (g, w, h, d, c, x, y, z, hull, m) => part(g, w, h, d, c, x, y, z, hull, m);
  const KIND = {
    taxi: { len: 4.4, w: 2.1, h: 1.5, make(g) { coche(enGrupo(g, part, glow), YEL, { taxi: true }); } },
    furgo: { len: 5.6, w: 2.3, h: 2.6, make(g) { furgoneta(enGrupo(g, part, glow), 0xd8584a, { toldo: 0xf2a83a }); } },
    limo: { len: 7.6, w: 2.1, h: 1.5, make(g) { coche(enGrupo(g, part, glow), 0xf4f0f4, { L: 7.5 }); P(g, 1.94, .1, 6.6, PINK, 0, .2, 0, false, glow(PINK)); for (const s of [-1, 1]) for (const z of [-1.4, 0, 1.4]) P(g, .1, .1, .7, PINK, s * .5, 1.6, z, false, glow(PINK)); } },
  };
  // dos vueltas: la corta rodea el parque y el avión-bar; la larga, los dos distritos
  const R1 = loop(-40, 40, 358, 522, 11), R2 = loop(-200, 200, 367, 513, 11), V = 9;
  const mk = (kind, route, off) => { const T = KIND[kind]; return { ...T, kind, route, s: off, v: V, o: {}, b: body({ hit: [[0, 0, T.w, T.len, T.h]] }) }; };
  const cars = [mk('taxi', R1, 0), mk('taxi', R1, 90), mk('furgo', R1, 185), mk('taxi', R1, 300), mk('furgo', R2, 0), mk('limo', R2, 150), mk('taxi', R2, 300), mk('furgo', R2, 470), mk('limo', R2, 620), mk('taxi', R2, 790), mk('taxi', R2, 930)];
  const model = {}; for (const k in KIND) { const L = cars.filter(c => c.kind === k); L.forEach((c, i) => c.id = i); model[k] = copies(L.length, KIND[k].make); }
  const J = { t: 0, honk: 0, hype: 0 };
  const place = dt => { for (const c of cars) { c.route.at(c.s, c.o); c.b.place(c.o.x, c.o.z, c.o.yaw, dt); model[c.kind].set(c.id, c.o.x, c.o.z, c.o.yaw); } }; place(0);
  // gente: tres mallas instanciadas (piernas, cuerpo, cabeza)
  const N = PEOPLE.length, SHIRT = [0xe85a6a, 0x4a9ae0, 0xf2c84a, 0xf4f0e8, 0x5ac08a, 0xc87ad8, 0xf0924a, 0x3a4a6a], SKIN = [0xf0c8a0, 0xc88a5a, 0x8a5a3a, 0xe8b088], PANT = [0x2a3a5a, 0x4a3a34, 0x5a6070, 0x3a2a4a], col = new THREE.Color();
  const im = [0, 1, 2].map(k => { const m = new THREE.InstancedMesh(BOX, mat(0xffffff), N); m.userData.dyn = m.userData.noMini = true; m.frustumCulled = false; for (let i = 0; i < N; i++) m.setColorAt(i, col.setHex([PANT, SHIRT, SKIN][k][(i * 7 + (i >> 2)) % [PANT, SHIRT, SKIN][k].length])); world.add(m); return m; });
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), DIM = [[.42, .8, .3, .4], [.62, .75, .36, 1.17], [.4, .42, .4, 1.76]], off = PEOPLE.map(() => [0, 0]);
  function people(s, dt) {
    for (let i = 0; i < N; i++) { const o0 = off[i], [x, z, yaw, y] = PEOPLE[i], d = s ? Math.hypot(s.x - x, s.z - z) : 1e9; if (s && d > 140 && !(Math.abs(o0[0]) + Math.abs(o0[1]) > .05)) continue; let a = yaw + Math.sin(J.t * .4 + i) * .5, hop = 0, o = off[i];
      if (d < 34) { a = Math.atan2(s.x - x, s.z - z); if (J.hype > 0) hop = Math.abs(Math.sin(J.t * 9 + i * 1.7)) * .7 * Math.min(1, J.hype); }
      const push = s && Math.abs(s.y - y) < 2.5 ? Math.max(0, 1 - d / 5) * 2.4 : 0; if (push > 0 && d > .01) { o[0] += (push * (x - s.x) / d - o[0]) * Math.min(1, dt * 14); o[1] += (push * (z - s.z) / d - o[1]) * Math.min(1, dt * 14); } else { o[0] *= 1 - Math.min(1, dt * 2); o[1] *= 1 - Math.min(1, dt * 2); }   // se apartan de un salto
      _q.setFromAxisAngle(UP, a); DIM.forEach(([w, h, t, cy], k) => im[k].setMatrixAt(i, _m.compose(_p.set(x + o[0], y + cy + hop + push * .25, z + o[1]), _q, _s.set(w, h, t)))); }
    for (const m of im) m.instanceMatrix.needsUpdate = true;
  }
  people(null, 0);
  return {
    J, cars,
    update(dt, live) {
      const s = S(); J.t += dt; J.honk -= dt; J.hype = live && s && (s.grind || (s.combo && s.combo.items.length > 0)) ? 1.5 : Math.max(0, J.hype - dt);
      for (const c of cars) {
        let gap = 1e9; const fx = Math.sin(c.o.yaw), fz = Math.cos(c.o.yaw), see = (x, z, m) => { const dx = x - c.o.x, dz = z - c.o.z, u = dx * fx + dz * fz; if (u > 0 && u < 30 && Math.abs(dx * fz - dz * fx) < 2.8) gap = Math.min(gap, u - c.len / 2 - m); };
        if (live && s && s.y < 2) { see(s.x, s.z, 2.6); if (gap < 4 && J.honk <= 0) { J.honk = 5; sfx('horn', c.o.x, 2, c.o.z); } } for (const o of cars) if (o !== c && o.route === c.route) see(o.o.x, o.o.z, o.len / 2);
        c.v += (V * Math.max(0, Math.min(1, (gap - 2) / 8)) - c.v) * Math.min(1, dt * 4); c.s = (c.s + c.v * dt) % c.route.len;
      }
      place(dt); if (s && s.z > 230) people(live ? s : null, dt);
    },
    near: L => cars.filter(c => Math.hypot(c.o.x - L.x, c.o.z - L.z) < 90).map((c, i) => ({ id: 80 + i, x: c.o.x, z: c.o.z, v: c.v, tow: false })),
    snap(a) { a.push(J.t); for (const c of cars) a.push(c.s); }, show(w, i) { J.t = w[i++]; for (const c of cars) c.s = w[i++]; place(0); return i; },
  };
}
