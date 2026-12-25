// Drift Flip · SUELOS Y CALLES DEL NORTE (DISENO.md §12.1), en coordenadas del mundo. Se monta al final, cuando ya se sabe qué hay encima: solo pinta
// a ras de suelo y pone mobiliario rompible en los bordes de las celdas, así que no mueve ni tapa ninguna línea.
// Dos mundos con una frontera clara. Lado público (el nudo y llegadas): calles con carriles, cruces, aceras y un pavimento distinto por celda.
// Lado aire (carga, hangares, plataforma): hormigón continuo con juntas, viales de servicio, puestos numerados, manchas y rodadas. En medio, la terminal.
import { AIR_DZ } from '../city/city-grid.js';
import { shade } from '../race/deco/kit.js';

const YEL = 0xf2c230, WHITE = 0xf0f0ea, INK = 0x1c1e28, RED = 0xc83a3a, BLUE = 0x2e6ac8, GREEN = 0x3a9a5a, ORANGE = 0xf08030;
const CELL = 80, IN = 27, HP = Math.PI / 2;
// alturas de cada capa: se pintan de la más baja a la más alta
const Y = { base: .014, slab: .019, tint: .023, joint: .027, stain: .031, road: .035, rut: .038, mark: .044, top: .054, text: .06 };
const FONT = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['111', '100', '100', '100', '111'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], G: ['111', '100', '101', '101', '111'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'], N: ['101', '111', '111', '111', '101'], O: ['111', '101', '101', '101', '111'], P: ['111', '101', '111', '100', '100'], R: ['110', '101', '110', '101', '101'], S: ['111', '100', '111', '001', '111'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'], X: ['101', '101', '010', '101', '101'],
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '001', '001', '001'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'] };

export function buildGround(K) {
  const { B, BR, seedAt, list, boxes, surfs, rails } = K, R = Math.random, rnd = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0];
  let DZ = 0;   // el nudo se escribe en su sitio; el aeropuerto, en sus coordenadas de antes más AIR_DZ
  const L = (w, d, c, x, z, top, ry = 0) => B.box(w, .01, d, c, x, top - .005, z + DZ, ry, false);
  const rect = (x0, x1, z0, z1, c, top) => L(x1 - x0, z1 - z0, c, (x0 + x1) / 2, (z0 + z1) / 2, top);
  const frame = (x, z, w, d, t, c, top) => { for (const s of [-1, 1]) { L(w, t, c, x, z + s * (d - t) / 2, top); L(t, d, c, x + s * (w - t) / 2, z, top); } };
  // texto pintado: se lee yendo hacia yaw; s = lado de cada punto
  function text(str, x, z, s, c, yaw = 0, top = Y.text) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx;
    [...str].forEach((ch, n) => { const G = FONT[ch]; if (!G) return; const o = (n - (str.length - 1) / 2) * 4; G.forEach((row, j) => [...row].forEach((v, i) => { if (v !== '1') return; const u = (o + i - 1) * s, f = (2 - j) * s * 1.25; L(Math.abs(rx) > .5 ? s : s * 1.27, Math.abs(rx) > .5 ? s * 1.27 : s, c, x + rx * u + fx * f, z + rz * u + fz * f, top); })); });
  }
  const dash = (vert, c, a, b, step, len, w, col, top = Y.mark, skip = () => false) => { for (let t = a + step / 2; t < b; t += step) if (!skip(t)) L(vert ? w : len, vert ? len : w, col, vert ? c : t, vert ? t : c, top); };
  const arrowUp = (x, z, yaw, c = WHITE, k = 1) => { const f = [Math.sin(yaw), Math.cos(yaw)]; L(.5 * k, 3.4 * k, c, x - f[0] * .8 * k, z - f[1] * .8 * k, Y.mark, yaw); for (const s of [-1, 1]) L(.5 * k, 1.9 * k, c, x + f[0] * .9 * k + f[1] * s * .55 * k, z + f[1] * .9 * k - f[0] * s * .55 * k, Y.mark, yaw - s * .7); };
  const hatch = (x, z, w, d, c, step = 2.2, top = Y.mark) => { frame(x, z, w, d, .25, c, top); const n = Math.floor((w - 1) / step); for (let k = 0; k < n; k++) L(.32, Math.min(d - .8, 9) , c, x - w / 2 + 1 + (k + .5) * step, z, top - .002, d > 3 ? 0 : .5); };

  // ---------- desgaste: manchas, parches, grietas selladas, rodadas de derrape ----------
  function wear(x0, x1, z0, z1, c, n) {
    for (let k = 0; k < n; k++) { const x = rnd(x0 + 3, x1 - 3), z = rnd(z0 + 3, z1 - 3), q = R();
      if (q < .4) { const s = rnd(.8, 2.6); L(s, s * rnd(.6, 1.2), shade(c, .8), x, z, Y.stain, 0); L(s * .5, s * .5, shade(c, .66), x + s * .3, z + s * .15, Y.stain + .001); L(.4, .4, shade(c, .74), x - s * .8, z + s * .5, Y.stain); }   // aceite
      else if (q < .6) { const w = rnd(3, 7), d = rnd(2, 5); L(w, d, shade(c, rnd(.88, 1.07)), x, z, Y.tint + .001); frame(x, z, w, d, .16, shade(c, .76), Y.joint); }   // parche
      else if (q < .8) { let a = rnd(0, 6.28), X = x, Z = z; for (let i = 0; i < 5; i++) { const l = rnd(1.4, 3); L(.13, l + .1, shade(c, .7), X + Math.sin(a) * l / 2, Z + Math.cos(a) * l / 2, Y.stain, a); X += Math.sin(a) * l; Z += Math.cos(a) * l; a += rnd(-.7, .7); } }   // grieta
      else skid(x, z, rnd(0, 6.28), rnd(9, 20), rnd(.6, 1.7), c); }
  }
  function skid(x, z, a0, r, sweep, c) { const n = Math.max(5, Math.ceil(r * sweep / 2)), sg = R() < .5 ? 1 : -1; for (const o of [-.8, .8]) for (let i = 0; i < n; i++) { const a = a0 + sg * sweep * i / n, q = r + o; L(.42, q * sweep / n + .1, shade(c, .72 + .12 * Math.abs(i / n - .5)), x + Math.cos(a) * q - Math.cos(a0) * r, z - Math.sin(a) * q + Math.sin(a0) * r, Y.rut, a); } }
  // losa continua de hormigón con juntas y paños de tono algo distinto
  function concrete(x0, x1, z0, z1, c, step = 10, n = 20) {
    rect(x0, x1, z0, z1, c, Y.slab); const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (R() < .34) L(sx, sz, shade(c, pick([.94, .97, 1.03, 1.05])), x0 + (i + .5) * sx, z0 + (j + .5) * sz, Y.tint);
    for (let i = 1; i < nx; i++) L(.16, z1 - z0, shade(c, .84), x0 + i * sx, (z0 + z1) / 2, Y.joint); for (let j = 1; j < nz; j++) L(x1 - x0, .16, shade(c, .84), (x0 + x1) / 2, z0 + j * sz, Y.joint);
    wear(x0, x1, z0, z1, c, n);
  }
  const drain = (vert, c, a, b) => { L(vert ? .7 : b - a, vert ? b - a : .7, 0x4a4e58, vert ? c : (a + b) / 2, vert ? (a + b) / 2 : c, Y.road); for (let t = a + 1; t < b; t += 2) L(vert ? .5 : .9, vert ? .9 : .5, 0x2e3038, vert ? c : t, vert ? t : c, Y.rut); };
  const cover = (x, z, c = 0x5c606e) => { L(1.7, 1.7, 0x464a56, x, z, Y.rut); L(1.15, 1.15, c, x, z, Y.mark, Math.PI / 4); };

  // ===================== LADO PÚBLICO: calles con carriles, cruces y aceras =====================
  seedAt('a:suelo-publico');
  const ROAD = 0x42454e, CX = [-200, -120, -40, 40, 120, 200], PX = [-120, -40, 40, 120];
  rect(-276, 276, 268, 534, ROAD, Y.base); rect(-133, 133, 534, 671, ROAD, Y.base);
  const near = (t, l, r) => l.some(c => Math.abs(t - c) < r);
  function street(vert, c, a, b, X) {   // doble sentido con cuatro carriles: raya doble al centro, discontinua entre carriles y línea de borde
    const sk = r => t => near(t, X, r);
    for (const o of [-.35, .35]) dash(vert, c + o, a, b, 4, 4.02, .22, YEL, Y.mark, sk(17)); for (const o of [-6.4, 6.4]) dash(vert, c + o, a, b, 7, 3, .24, WHITE, Y.mark, sk(18)); for (const o of [-12.2, 12.2]) dash(vert, c + o, a, b, 4, 4.02, .2, 0xc8ccd0, Y.mark, sk(14));
    for (const x of X) if (x > a && x < b) for (const s of [-1, 1]) { const t = x + s * 25; if (t < a + 3 || t > b - 3) continue; const o = s * (vert ? 1 : -1); arrowUp(vert ? c + o * 3.4 : t, vert ? t : c + o * 3.4, vert ? (s > 0 ? Math.PI : 0) : -s * HP); L(vert ? 11.4 : .6, vert ? .6 : 11.4, WHITE, vert ? c + o * 6.2 : x + s * 18.6, vert ? x + s * 18.6 : c + o * 6.2, Y.mark); }
  }
  const HZ = [360, 440, 520];
  for (const z of HZ) street(false, z, -270, 270, CX); street(false, 600, -131, 131, PX);
  for (const x of CX) street(true, x, 296, 534, HZ); for (const x of PX) street(true, x, 534, 670, [600]);
  for (const [X, z] of [...HZ.map(z => [CX, z]), [PX, 600]]) for (const x of X) {   // cruces: pasos de cebra, tapa y rodadas
    for (const s of [-1, 1]) { if (!(z === 520 && s > 0 && Math.abs(x) > 130)) for (let k = -5; k <= 5; k++) L(.95, 3.2, WHITE, x + k * 2.2, z + s * 15.2, Y.mark); if (z < 530 || Math.abs(x + s * 15) < 130) for (let k = -5; k <= 5; k++) L(3.2, .95, WHITE, x + s * 15.2, z + k * 2.2, Y.mark); }
    cover(x + 2, z - 3); if (R() < .6) skid(x + rnd(-4, 4), z + rnd(-4, 4), rnd(0, 6.28), rnd(8, 13), rnd(1, 2), ROAD);
  }
  for (const z of HZ) wear(-265, 265, z - 13, z + 13, ROAD, 26); wear(-125, 125, 587, 613, ROAD, 16); for (const x of CX) for (const z of [320, 400, 480]) wear(x - 12, x + 12, z - 24, z + 26, ROAD, 5);
  for (let x = -240; x <= 240; x += 40) for (const z of HZ) { drain(false, z + 12.6, x - 1.6, x + 1.6); drain(false, z - 12.6, x + 9, x + 12); }

  // acera: bordillo claro, franja de losas y dentro el pavimento propio de la celda
  function pavement(cx, cz, kerb, walk, inner) {
    L(IN * 2, IN * 2, 0xd6d8dc, cx, cz, Y.slab); L(IN * 2 - 1, IN * 2 - 1, walk, cx, cz, Y.slab + .002);
    if (kerb) for (const s of [-1, 1]) for (let k = -12; k < 13; k++) { L(2, .52, k & 1 ? kerb : WHITE, cx + k * 2, cz + s * (IN - .26), Y.tint); L(.52, 2, k & 1 ? kerb : WHITE, cx + s * (IN - .26), cz + k * 2, Y.tint); }
    for (let k = -8; k <= 8; k++) for (const s of [-1, 1]) { L(.13, 5, shade(walk, .82), cx + k * 3, cz + s * 23.8, Y.joint); L(5, .13, shade(walk, .82), cx + s * 23.8, cz + k * 3, Y.joint); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { L(5.4, 1.1, 0xe0b840, cx + a * 22.6, cz + b * 25.4, Y.joint); L(1.1, 5.4, 0xe0b840, cx + a * 25.4, cz + b * 22.6, Y.joint); }   // pavimento táctil de las esquinas
    L(43.4, 43.4, shade(walk, .72), cx, cz, Y.tint); L(42.6, 42.6, inner, cx, cz, Y.tint + .001);
  }
  const H = 21;   // medio lado del pavimento interior
  const PAT = {
    damero(x, z, a, n = 7) { const s = H * 2 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i + j & 1) L(s, s, a, x - H + (i + .5) * s, z - H + (j + .5) * s, Y.joint); },
    listas(x, z, a, n = 7) { const s = H * 2 / (n * 2); for (let i = 0; i < n; i++) L(s, H * 2, a, x - H + (i * 2 + .5) * s, z, Y.joint); },
    rombos(x, z, a) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { L(9, 9, a, x + i * 14, z + j * 14, Y.joint, Math.PI / 4); L(5, 5, shade(a, 1.15), x + i * 14, z + j * 14, Y.stain, Math.PI / 4); } for (const k of [-7, 7]) { L(H * 2, .3, a, x, z + k, Y.joint); L(.3, H * 2, a, x + k, z, Y.joint); } },
    losas(x, z, a, s = 6) { for (let k = -H + s; k < H - 1; k += s) { L(H * 2, .16, a, x, z + k, Y.joint); L(.16, H * 2, a, x + k, z, Y.joint); } },
    plazas(x, z, a, vert = false) { for (let k = -18; k <= 18; k += 4.5) for (const s of [-1, 1]) L(vert ? 9 : .2, vert ? .2 : 9, a, x + (vert ? s * 15 : k), z + (vert ? k : s * 15), Y.mark); },
  };
  // [celda, bordillo, acera, dentro, dibujo]
  const PUB = [
    [3, 4, RED, 0xa8a4a0, 0x5a5c64, (x, z) => { PAT.losas(x, z, 0x4c4e56, 8.4); for (const s of [-1, 1]) L(H * 2, .5, RED, x, z + s * 19.6, Y.mark); wear(x - 20, x + 20, z - 20, z + 20, 0x5a5c64, 12); }],
    [2, 4, 0, 0x9ca0aa, 0x555862, (x, z) => { PAT.plazas(x, z, WHITE); text('P', x, z, 1.5, 0x4a86e0, -HP); wear(x - 20, x + 20, z - 20, z + 20, 0x555862, 10); }],
    [1, 4, BLUE, 0xc4c8d0, 0xd4d8e0, (x, z) => { PAT.damero(x, z, 0xb4c4dc); for (const s of [-1, 1]) L(H * 2, 1, 0xe0b840, x, z + s * 9, Y.stain); }],
    [0, 4, ORANGE, 0xb0b4bc, 0xa8acb4, (x, z) => { PAT.losas(x, z, 0x989ca6, 10.5); const C = [0xe85a8a, 0x38b0d8, 0xf2c230, 0x8a5ad0]; for (let k = 0; k < 11; k++) { const a = rnd(0, 6.28), r = rnd(4, 17), s = rnd(3, 7); L(s, s * rnd(.4, 1), C[k & 3], x + Math.cos(a) * r, z + Math.sin(a) * r, Y.stain + k * .0005, k & 1 ? Math.PI / 4 : 0); } for (let k = 0; k < 4; k++) skid(x + rnd(-9, 9), z + rnd(-9, 9), rnd(0, 6), rnd(5, 10), 2, 0x888c96); }],
    [-1, 4, 0, 0xc8b8a0, 0xe4d4b8, (x, z) => { PAT.damero(x, z, 0xc87a5a, 9); L(H * 2, 5, 0xa82a3a, x, z, Y.stain); for (const s of [-1, 1]) L(H * 2, .35, 0xe4b43c, x, z + s * 2.2, Y.mark); }],
    [-2, 4, GREEN, 0xa8aca8, 0x565a62, (x, z) => { PAT.plazas(x, z, 0xe8f0e8, true); L(H * 2, .5, 0x5ad06a, x, z - 8.5, Y.mark); L(H * 2, .5, 0x5ad06a, x, z + 8.5, Y.mark); wear(x - 20, x + 20, z - 20, z + 20, 0x565a62, 8); }],
    [-3, 4, YEL, 0xacaca8, 0x54565e, (x, z) => { for (let k = -2; k <= 2; k++) L(H * 2, .22, YEL, x, z + k * 7, Y.mark); text('TAXI', x - 2, z - 3.6, .9, YEL, -HP); text('BUS', x + 4, z + 10.6, .9, WHITE, -HP); wear(x - 20, x + 20, z - 20, z + 20, 0x54565e, 8); }],
    [-1, 8, RED, 0xc0c4cc, 0xccd0d8, (x, z) => { PAT.listas(x, z, 0xb4bcc8); text('STOP', x, z - 17, .9, RED); }],
    [-1, 7, 0, 0xacb0b8, 0x585b64, (x, z) => { PAT.plazas(x, z, WHITE, true); for (const s of [-1, 1]) arrowUp(x + s * 5, z, s > 0 ? 0 : Math.PI); text('P2', x, z + 16, .9, 0x4a86e0); }],
    [0, 7, YEL, 0xc4c0b0, 0x5a5a5e, (x, z) => { for (const k of [-14, -7, 7, 14]) L(.25, H * 2, YEL, x + k, z, Y.mark); text('TAXI', x, z + 12, 1.1, YEL); text('TAXI', x, z - 14, 1.1, YEL, Math.PI); }],
    [0, 8, GREEN, 0xb8c0b8, 0xb0b8b4, (x, z) => { PAT.rombos(x, z, 0x8ab49a); }],
    [1, 8, BLUE, 0xb8c0cc, 0x586070, (x, z) => { for (const k of [-14, -7, 7, 14]) L(.3, H * 2, 0x8ab8f0, x + k, z, Y.mark); text('BUS', x, z + 13, 1.2, WHITE); text('BUS', x, z - 14, 1.2, WHITE, Math.PI); hatch(x, z, 9, 10, YEL); }],
    [1, 7, ORANGE, 0xb4b0a8, 0x8a8e96, (x, z) => { PAT.losas(x, z, 0x7a7e88, 7); frame(x, z, 40, 40, .6, YEL, Y.mark); frame(x, z, 37.6, 37.6, .3, WHITE, Y.mark); }],
    // hoteles: rosa y turquesa
    [3, 5, 0xe8609a, 0xd8c0b8, 0xe0b0a4, (x, z) => { PAT.damero(x, z, 0xc88a90, 9); }],
    [2, 5, 0xd8a840, 0xc8c0d0, 0x8a7a9a, (x, z) => { PAT.listas(x, z, 0x9a8aac, 6); L(H * 2, 7, 0x6a3a6a, x, z, Y.stain); for (const s of [-1, 1]) L(H * 2, .3, 0xffd060, x, z + s * 3.2, Y.mark); }],
    [1, 5, RED, 0xc4ccd4, 0xd8e4ea, (x, z) => { PAT.damero(x, z, 0x2a2c38, 11); }],
    [1, 6, 0x38b0c8, 0xd8d0c0, 0xe8dcc8, (x, z) => { PAT.rombos(x, z, 0x6ac0cc); }],
    [2, 6, 0x2a8ac8, 0xb0bcc4, 0x5a6870, (x, z) => { PAT.losas(x, z, 0x4a5860, 7); for (const s of [-1, 1]) L(H * 2, .4, 0x3ae0e0, x, z + s * 7, Y.mark); arrowUp(x - 15, z, HP, WHITE, 1.4); }],
    [3, 6, 0x8a5ad0, 0xa8a0b0, 0x4a4656, (x, z) => { PAT.plazas(x, z, 0xd8c8f0, true); wear(x - 20, x + 20, z - 20, z + 20, 0x4a4656, 6); }],
    // el mercado: barro, albero y adoquín
    [-1, 5, 0x3a9a8a, 0xc8b8a0, 0xc88a68, (x, z) => { PAT.damero(x, z, 0xb87858, 14); }],
    [-2, 5, 0, 0xc0ac94, 0xb8a084, (x, z) => { PAT.losas(x, z, 0xa08a70, 4.2); L(5, H * 2, 0xa89074, x, z, Y.joint); cover(x + 9, z + 3); }],
    [-3, 5, YEL, 0xa8a49c, 0x6a6660, (x, z) => { PAT.losas(x, z, 0x5a5650, 10.5); for (const s of [-1, 1]) L(H * 2, .4, YEL, x, z + s * 11, Y.mark); wear(x - 20, x + 20, z - 20, z + 20, 0x6a6660, 16); }],
    [-3, 6, 0xc85a4a, 0xccb498, 0xd0a078, (x, z) => { PAT.rombos(x, z, 0xb87858); }],
    [-2, 6, 0, 0xc4b8a4, 0xa8a090, (x, z) => { PAT.losas(x, z, 0x908878, 3); L(8, 8, 0xb85a4a, x + 16, z - 15, Y.stain, HP / 2); L(8, 8, 0x3a8a8a, x - 16, z + 15, Y.stain, HP / 2); }],
    [-1, 6, GREEN, 0xbcae98, 0x9a8a78, (x, z) => { PAT.listas(x, z, 0x8a7a68, 10); }],
    // en medio: el parque y el avión-bar
    [0, 5, GREEN, 0xc8c4b4, 0x88b468, (x, z) => { for (let k = 0; k < 40; k++) L(rnd(1, 3), rnd(1, 3), k & 1 ? 0x7ca85c : 0x94c074, x + rnd(-19, 19), z + rnd(-19, 19), Y.joint + k * .00005); for (const v of [0, 1]) L(v ? 5 : H * 2, v ? H * 2 : 5, 0xd8ccb0, x, z, Y.stain); }],
    [0, 6, 0xd8a840, 0xc4b8a8, 0xb89a78, (x, z) => { PAT.listas(x, z, 0xa88a68, 12); frame(x, z, 41, 41, .4, 0xffd060, Y.mark); }],
  ];
  for (const [i, j, kerb, walk, inner, f] of PUB) { pavement(i * CELL, j * CELL, kerb, walk, inner); f(i * CELL, j * CELL); }

  // ===================== TERMINAL: suelo pulido, con un color por sala y caminos que guían =====================
  seedAt('a:suelo-terminal'); DZ = AIR_DZ;
  rect(-133, 133, 511, 769, 0x7e828a, Y.base); rect(-127, 127, 526, 753, 0xc2c8d2, Y.slab);
  for (let x = -120; x <= 120; x += 8) L(.12, 226, 0xa4acb8, x, 639.5, Y.joint); for (let z = 530; z < 752; z += 8) L(252, .12, 0xa4acb8, 0, z, Y.joint);
  for (let i = -15; i < 15; i++) for (let j = 0; j < 28; j++) if ((i * 7 + j * 3) % 5 === 0) L(8, 8, 0xb4bcca, i * 8 + 4, j * 8 + 534, Y.tint);
  for (const [vert, c, col] of [[true, -40, 0x3a8ae8], [true, 40, 0x3a8ae8], [false, 600, 0xf0a030], [false, 680, 0x2ea88a]]) {   // paseos de lado a lado con su línea de color
    const [m, l] = vert ? [639.5, 226] : [0, 252]; L(vert ? 14 : l, vert ? l : 14, 0x5a6478, vert ? c : m, vert ? m : c, Y.stain); for (const o of [-6.4, 6.4]) L(vert ? .4 : l, vert ? l : .4, 0xc8d0dc, vert ? c + o : m, vert ? m : c + o, Y.road);
    dash(vert, c + 4, vert ? 530 : -122, vert ? 750 : 122, 8, 5, .5, col, Y.road); for (let t = -100; t <= 100; t += 40) { const x = vert ? c - 3 : t, z = vert ? 640 + t : c - 3; arrowUp(x, z, vert ? 0 : HP, col, .8); }
  }
  for (const x of [-40, 40]) for (const z of [600, 680]) { L(16, 16, 0xd0d5de, x, z, Y.rut); L(11, 11, 0x3a5a8a, x, z, Y.mark, Math.PI / 4); L(6.4, 6.4, YEL, x, z, Y.mark + .002, Math.PI / 4); L(4, 4, 0x3a5a8a, x, z, Y.mark + .004, Math.PI / 4); }   // rosa de los vientos en cada cruce
  const HALLS = [[0, 7, 0x9ab8e0, 'damero', 'A'], [1, 7, 0xc8b890, 'listas', 'B'], [1, 8, 0xb8bcc4, 'losas', 'C'], [1, 9, 0x90c8b8, 'rombos', 'D'], [0, 9, 0x6a88b8, 'listas', 'E'], [-1, 9, 0x5aa8a0, 'damero', 'F'], [-1, 8, 0x3a3a48, 'damero', 'G'], [-1, 7, 0x8ac070, 'rombos', 'H'], [0, 8, 0x8a90a0, 'losas', 'I']];
  for (const [i, j, c, p, ch] of HALLS) { const x = i * CELL, z = j * CELL; L(50, 50, shade(c, .75), x, z, Y.tint + .001); L(49, 49, 0xccd1da, x, z, Y.tint + .002); PAT[p](x, z, c); if (ch !== 'I') { L(5, 6, 0x24304a, x + 20, z - 20, Y.mark); text(ch, x + 20, z - 20, .8, YEL); } }
  // anillo de servicio alrededor de la terminal: dos carriles, bordes blancos y pasos hacia cada sala
  const svc = (vert, c, a, b, c0 = 0x4c4f58) => { const m = (a + b) / 2, l = b - a; L(vert ? 18 : l, vert ? l : 18, c0, vert ? c : m, vert ? m : c, Y.road); for (const o of [-8.5, 8.5]) L(vert ? .22 : l, vert ? l : .22, WHITE, vert ? c + o : m, vert ? m : c + o, Y.mark); dash(vert, c, a, b, 7, 3.4, .22, WHITE); };
  svc(false, 520, -129, 129); svc(false, 760, -129, 129); svc(true, -120, 511, 769); svc(true, 120, 511, 769);
  for (const x of [-120, 120]) for (const z of [520, 760]) L(18, 18, 0x4c4f58, x, z, Y.mark + .003);
  for (const c of [560, 640, 720]) for (const s of [-1, 1]) for (let k = -4; k <= 4; k++) L(4.4, .9, k & 1 ? WHITE : RED, s * 120, c + k * 1.9, Y.top);   // pasos rojos y blancos: aquí mandan los aviones
  for (const x of [-80, 0, 80]) for (let k = -4; k <= 4; k++) L(.9, 4.4, k & 1 ? WHITE : RED, x + k * 1.9, 760, Y.top);

  // ===================== LADO AIRE =====================
  seedAt('a:suelo-aire');
  const CARGO = 0xb0a48e, HANG = 0x9aa69c, APR = 0xa6aab0;
  for (const [s, c, tag] of [[-1, CARGO, 'C'], [1, HANG, 'H']]) {   // carga al oeste, hangares al este
    const x0 = s < 0 ? -272 : 131, x1 = s < 0 ? -131 : 272, a = s < 0 ? ORANGE : 0x2e9a5a, b = s < 0 ? BLUE : 0x8a4a2e;
    concrete(x0, x1, 374, 690, c, 9, 90); concrete(x0, x1, 690, 928, shade(c, .97), 12, 60);
    // viales de servicio: algo más oscuros que la losa, con borde pintado del color de la zona
    svc(true, s * 200, 374, 690, shade(c, .62)); for (const z of [440, 520, 600, 680]) svc(false, z, x0, x1, shade(c, .62));
    for (const z of [440, 520, 600, 680]) { L(18, 18, shade(c, .62), s * 200, z, Y.mark + .003); for (const e of [-1, 1]) { L(.7, 8, WHITE, s * 200 + e * 12, z - e * 4.2, Y.top); for (let k = 0; k < 4; k++) L(1.4, .5, k & 1 ? INK : YEL, s * 200 + e * 13.6, z - 7 + k * 1.1, Y.top); } }
    for (let i = 2; i <= 3; i++) for (let j = 5; j <= 8; j++) {   // cada celda: puesto con marco de color, número y zona rayada de equipos
      const x = s * i * CELL, z = j * CELL, n = (i - 2) * 4 + j - 4;
      L(47, 47, shade(c, 1.07), x, z, Y.tint + .001); frame(x, z, 50, 50, .55, a, Y.mark); frame(x, z, 48.4, 48.4, .2, WHITE, Y.mark);
      for (const u of [-1, 1]) for (const v of [-1, 1]) for (let k = 0; k < 4; k++) L(.8, 2.4, k & 1 ? INK : YEL, x + u * (18.6 + k * 1.5), z + v * 22.6, Y.top, .6);   // esquinas de aviso
      L(8.6, 6, a, x - s * 18, z - 17, Y.top - .002); text(tag + n, x - s * 18, z - 17, .75, WHITE);
      if (n & 1) { hatch(x + s * 15, z + 17, 13, 8, b); } else { L(9, 9, shade(c, .8), x + s * 15, z + 15, Y.stain, .1); frame(x + s * 15, z + 15, 10, 10, .22, RED, Y.mark); }
      wear(x - 24, x + 24, z - 24, z + 24, c, 7);
    }
    // explanada del norte: calles de guiado, plazas de contenedor o de avión y franja de aviso delante de la nave
    for (const o of [-1, 1]) dash(true, s * 200 + o * 14, 694, 716, 4, 2, .4, a); frame(s * 200, 788, 132, 156, .7, a, Y.mark); for (let z = 716; z < 866; z += 12) for (const e of [-1, 1]) L(1.4, 5, YEL, s * 200 + e * 67.5, z, Y.mark);
    for (let k = -4; k <= 4; k++) { if (s < 0) { frame(s * 200 + k * 13, 900, 11, 26, .3, k & 1 ? BLUE : ORANGE, Y.mark); text('' + (k + 5), s * 200 + k * 13, 891, .8, WHITE); } else if (!(k % 2)) { L(.4, 44, YEL, s * 200 + k * 14, 892, Y.mark); L(6, .4, YEL, s * 200 + k * 14, 876, Y.mark); frame(s * 200 + k * 14, 892, 24, 40, .22, RED, Y.mark - .002); text('' + (k / 2 + 3), s * 200 + k * 14 + 5, 908, .8, YEL); } }
    // puerta entre el lado público y el lado aire: línea roja continua y PASO
    for (let z = 376; z < 510; z += 4) L(.8, 2.6, RED, s * 132, z, Y.top); for (const z of [440]) { for (let k = -5; k <= 5; k++) L(3, 1, k & 1 ? YEL : INK, s * 133, z + k * 1.6, Y.text); }
  }
  // plataforma: losas grandes, líneas de guiado con borde negro, puestos numerados, vial de servicio y rodadas
  concrete(-121, 121, 769, 953, APR, 11, 70); rect(-131, -121, 769, 953, shade(APR, .9), Y.slab); rect(121, 131, 769, 953, shade(APR, .9), Y.slab);
  const guide = (vert, c, a, b) => { const m = (a + b) / 2, l = b - a; L(vert ? 1.1 : l, vert ? l : 1.1, INK, vert ? c : m, vert ? m : c, Y.rut); L(vert ? .4 : l, vert ? l : .4, YEL, vert ? c : m, vert ? m : c, Y.mark); };
  for (const x of [-80, 0, 80]) guide(true, x, 770, 951); guide(false, 840, -119, 119);
  for (const [k, x] of [-80, 0, 80].entries()) for (const z of [800, 880]) { const n = k + (z > 850 ? 4 : 1); frame(x, z, 62, 58, .3, RED, Y.mark - .002); L(7, 7, YEL, x + 27, z - 24, Y.top - .002); text('' + n, x + 27, z - 24, 1, INK); hatch(x - 27, z - 23, 10, 10, WHITE, 2); for (let q = -2; q <= 2; q++) L(5, .35, YEL, x, z + q * 5, Y.mark); }
  for (const x of [-112, 112]) { L(12, 180, shade(APR, .72), x, 861, Y.road); for (const o of [-5.6, 5.6]) L(.25, 180, WHITE, x + o, 861, Y.mark); dash(true, x, 772, 950, 7, 3, .22, WHITE); }
  for (const x of [-80, 0, 80]) { L(24, 1, YEL, x, 944, Y.mark); L(24, .4, YEL, x, 942.4, Y.mark); dash(false, 946, x - 12, x + 12, 2.4, 1.3, .5, YEL); L(9, 4.4, RED, x + 18, 944, Y.top - .002); text('STOP', x + 18, 944, .42, WHITE); }   // punto de espera antes de la pista
  // junto a la pista: hierba segada a franjas, arcén de hormigón y goma en la zona de toma
  const GR = [0x7cb460, 0x8cc26c]; for (let k = 0, x = -276; x < 276; x += 12, k++) { rect(x, x + 12, 989, 1041, GR[k & 1], Y.base); if (Math.abs(x + 6) > 131) rect(x, x + 12, 928, 951, GR[k & 1], Y.base); }
  for (const z of [950, 990]) L(552, 3.4, 0x8a8e94, 0, z, Y.slab + .003); for (const s of [-1, 1]) for (let k = 0; k < 26; k++) L(rnd(10, 26), rnd(.3, .7), 0x24262c, s * rnd(150, 215), 970 + rnd(-6, 6), .052);

  // ===================== MOBILIARIO de borde: todo rompible, nunca en la línea de marcha =====================
  seedAt('a:mobiliario');
  const free = (x, z, r) => !boxes.some(b => !(b.y0 > 6) && Math.abs(b.x - x) < b.hw + r && Math.abs(b.z - z) < b.hd + r)
    && !surfs.some(s => { const dx = x - s.x, dz = z - s.z, u = dx * s.s + dz * s.c, v = dx * s.c - dz * s.s; return s.b < 6 && u > -9 - r && u < s.end + 9 + r && Math.abs(v) < s.w / 2 + r + .5; })
    && !rails.some(q => q.maxx > x - 12 && q.minx < x + 12 && q.maxz > z - 12 && q.minz < z + 12 && q.segs.some(g => { const t = Math.max(-7, Math.min(g.len + 7, (x - g.ax) * g.dx + (z - g.az) * g.dz)); return g.ah < 6 && Math.hypot(x - g.ax - g.dx * t, z - g.az - g.dz * t) < r + 1.4; }))
    && !list.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r + .4);
  const P = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return (w, h, d, col, lx, ly, lz, glow = false) => BR.box(w, h, d, col, x + lx * c + lz * s, ly, z - lx * s + lz * c, ry, h > .5 && !glow, glow); };
  // cada mueble: [radio, alto, colores de los trozos, dibujo(p)], con el frente hacia la calle (+z)
  const M = {
    farola: [.6, 8, [0x3a4250, 0xffe4a0], p => { p(.9, .5, .9, 0x2a303a, 0, .25, 0); p(.28, 7.4, .28, 0x3a4250, 0, 3.7, 0); p(.2, .2, 2.6, 0x3a4250, 0, 7.4, 1.2); p(.6, .2, 1.3, 0xffe4a0, 0, 7.25, 2.2, true); p(.7, 1.6, .1, BLUE, 0, 5, .2); p(.8, .1, .12, WHITE, 0, 5.85, .2); }],
    parada: [2.6, 3, [0x8ec8dc, 0x3a4250, WHITE], p => { for (const x of [-2.2, 2.2]) p(.16, 2.7, .16, 0x3a4250, x, 1.35, -.6); p(4.9, .16, 1.9, 0x3a4250, 0, 2.75, 0); p(4.3, 1.8, .1, 0x8ec8dc, 0, 1.4, -.65); p(3, .14, .6, 0xc89a64, -.4, .6, -.2); p(.1, 1.7, 1, WHITE, 2.2, 1.4, .1, true); p(.14, .5, .8, RED, 2.2, 1.5, .1); p(1.5, .4, .1, BLUE, -1.4, 2.6, .98, true); }],
    banco: [1.3, 1, [0xc89a64, 0x3a4250], p => { for (const x of [-1, 1]) p(.16, .5, .6, 0x3a4250, x, .25, 0); p(2.6, .14, .7, 0xc89a64, 0, .55, 0); p(2.6, .5, .12, 0xb08450, 0, .95, -.35); }],
    papelera: [.5, 1.1, [GREEN, 0x3a4250], p => { p(.7, .9, .7, GREEN, 0, .5, 0); p(.8, .14, .8, 0x24303a, 0, 1, 0); p(.36, .3, .04, WHITE, 0, .6, .37); p(.25, .12, .3, 0xe8dcc0, .7, .06, .4); }],
    arbol: [1.1, 5.5, [0x4f9a4a, 0x67b85a, 0x7a5a3a], p => { p(1.9, .5, 1.9, 0xb8b0a4, 0, .25, 0); p(1.6, .1, 1.6, 0x6a4a34, 0, .52, 0); p(.4, 2.4, .4, 0x7a5a3a, 0, 1.6, 0); p(2.6, 1.6, 2.6, 0x4f9a4a, 0, 3.5, 0); p(1.8, 1.2, 1.8, 0x67b85a, .2, 4.6, -.1); }],
    jardinera: [1.5, 1.2, [0x4f9a4a, 0xe86a8a, 0xb8b0a4], p => { p(3, .6, 1, 0xb8b0a4, 0, .3, 0); for (let k = -1; k <= 1; k++) { p(.85, .5, .7, k ? 0x4f9a4a : 0x67b85a, k * .9, .8, 0); p(.3, .2, .3, [0xe86a8a, YEL, WHITE][k + 1], k * .9 + .1, 1.12, .1); } }],
    rotulo: [.8, 4, [BLUE, WHITE, 0x5a6070], p => { for (const x of [-1, 1]) p(.14, 3.8, .14, 0x5a6070, x, 1.9, 0); p(2.8, 1.5, .16, BLUE, 0, 3.1, 0); p(1.4, .2, .06, WHITE, -.4, 3.4, .1, true); p(1, .2, .06, WHITE, -.6, 2.9, .1, true); p(.5, .5, .06, YEL, .9, 3.1, .1, true); }],
    buzon: [.5, 1.5, [YEL, 0x3a4250], p => { p(.7, 1.1, .6, YEL, 0, .7, 0); p(.8, .2, .7, 0xd8a820, 0, 1.3, 0); p(.44, .07, .04, INK, 0, 1.05, .32); p(.3, .2, .3, 0x3a4250, 0, .1, 0); }],
    bolardos: [1.6, 1, [YEL, INK], p => { for (const x of [-1.4, 0, 1.4]) { p(.3, .95, .3, YEL, x, .47, 0); p(.34, .2, .34, INK, x, .62, 0); } }],
    foco: [.8, 9, [0x5a6672, 0xfff2c0], p => { p(1.2, .6, 1.2, YEL, 0, .3, 0); p(.4, 8.4, .4, 0x5a6672, 0, 4.4, 0); p(2.6, .9, .4, 0x3a4450, 0, 8.6, .1); for (const x of [-.8, 0, .8]) p(.6, .6, .1, 0xfff2c0, x, 8.6, .34, true); }],
    grupo: [1.4, 1.9, [YEL, 0x3a4250], p => { p(1.5, 1.2, 2.4, YEL, 0, .95, 0); p(1.54, .3, 1.6, INK, 0, 1.1, 0); p(.5, .4, .1, 0x5ad06a, .2, 1.3, 1.22, true); for (const x of [-.7, .7]) for (const z of [-.8, .8]) p(.25, .5, .5, INK, x, .25, z); p(.2, .2, 1.4, 0x5a6070, 0, .5, 1.8); p(.25, .25, 1.6, 0x24262e, 1.2, .14, .3); }],
    extintor: [.6, 1.5, [RED, INK], p => { p(.55, 1, .55, RED, 0, .75, 0); p(.3, .25, .3, INK, 0, 1.35, 0); p(.9, .4, .3, INK, 0, .2, -.2); p(.12, .7, .12, INK, .4, .9, .1); }],
    herramientas: [1, 1.5, [RED, 0xc8ccd4], p => { p(1.6, 1.1, .8, RED, 0, .75, 0); for (let k = 0; k < 3; k++) p(1.4, .06, .04, 0xe8ecf0, 0, .5 + k * .3, .42); p(1.7, .1, .9, 0x3a4250, 0, 1.34, 0); p(.6, .12, .2, 0xc8ccd4, -.3, 1.45, 0); p(.2, .3, .2, WHITE, .5, 1.54, .1); }],   // con el café encima
    motor: [1.6, 2.4, [0xc8ccd4, 0x8a4a2e], p => { p(2.4, .3, 3, 0x8a4a2e, 0, .3, 0); p(1.7, 1.7, 2.2, 0xc8ccd4, 0, 1.4, 0); p(1.3, 1.3, .3, INK, 0, 1.4, 1.2); p(.4, .4, .3, YEL, 0, 1.4, 1.35); p(1.75, .25, .6, 0x2e9a5a, 0, 1.4, -.4); }],
    aviso: [.6, 1.7, [YEL, INK], p => { p(1, 1.1, .1, YEL, 0, .9, 0); p(.16, .5, .04, INK, 0, 1, .07); p(.16, .14, .04, INK, 0, .6, .07); for (const x of [-.4, .4]) p(.1, .5, .5, 0x3a4250, x, .25, 0); }],
    contenedor: [1.9, 2.4, [BLUE, ORANGE, 0xc8ccd4], (p, c = pick([BLUE, ORANGE, 0x2e9a5a, 0xd8dce2])) => { p(3, 2.2, 2.2, c, 0, 1.2, 0); p(3.04, .16, 2.24, shade(c, .7), 0, 2.2, 0); for (const x of [-1, 0, 1]) p(.12, 1.8, .06, shade(c, .8), x, 1.2, 1.12); p(.9, .5, .04, WHITE, .6, 1.6, 1.13); }],
    carretilla: [1.7, 2.6, [ORANGE, INK], p => { p(1.4, .9, 2, ORANGE, 0, .8, -.4); p(.1, 1.3, .1, INK, .6, 1.8, .4); p(.1, 1.3, .1, INK, -.6, 1.8, .4); p(1.4, .1, 1.5, INK, 0, 2.45, -.2); p(.9, 2.2, .16, 0x3a4250, 0, 1.2, .8); for (const x of [-.4, .4]) p(.16, .1, 1.3, 0x8a8e96, x, .15, 1.5); p(1.1, .7, 1, 0xc49a62, 0, .56, 1.5); }],
    bidones: [1.1, 1.3, [BLUE, RED, 0x2e9a5a], p => { [[-.6, 0, BLUE], [.6, .1, RED], [0, -.9, 0x2e9a5a]].forEach(([x, z, c]) => { p(.9, 1.15, .9, c, x, .58, z); p(.94, .1, .94, INK, x, .8, z); }); p(1.2, .02, .9, 0x3a3a40, .9, .05, .7); }],
    bobina: [1.1, 2, [0xb08a5a, INK], p => { for (const x of [-.6, .6]) p(.2, 1.9, 1.9, 0xb08a5a, x, .95, 0); p(1, 1.2, 1.2, INK, 0, .95, 0); }],
  };
  const put = (k, x, z, ry) => { z += DZ; const [r, h, cols, f] = M[k]; if (!free(x, z, r)) return false; const st = [BR.b.length, BR.h.length, BR.g.length]; f(P(x, z, ry)); list.push({ x, z, r, h, cols, st, en: [BR.b.length, BR.h.length, BR.g.length], broken: false }); return true; };
  const SETS = {
    calle: ['farola', 'arbol', 'banco', 'papelera', 'jardinera', 'rotulo', 'buzon', 'parada', 'arbol', 'bolardos'],
    hangar: ['foco', 'grupo', 'herramientas', 'motor', 'extintor', 'aviso', 'bidones', 'bobina'],
    carga: ['foco', 'contenedor', 'carretilla', 'bidones', 'aviso', 'contenedor', 'bobina', 'grupo'],
  };
  function edgeSet(cx, cz, set, n, off) {   // reparte por el borde de la celda, lejos de las cuatro entradas; uno de cada tipo antes de repetir
    const S = []; for (const [a, ry] of [[0, 0], [1, HP], [2, Math.PI], [3, -HP]]) for (const t of [-20, -13, 13, 20]) S.push([a, t, ry]);
    for (let k = S.length; --k;) { const q = R() * (k + 1) | 0; [S[k], S[q]] = [S[q], S[k]]; }
    const K0 = R() * set.length | 0; let k = 0;
    for (const [a, t, ry] of S) { if (k >= n) break; const [x, z] = a === 0 ? [t, off] : a === 1 ? [off, t] : a === 2 ? [t, -off] : [-off, t]; for (let q = 0; q < 3; q++) if (put(set[(K0 + k + q) % set.length], cx + x, cz + z, ry)) { k++; break; } }
  }
  DZ = 0; for (const [i, j] of PUB) edgeSet(i * CELL, j * CELL, SETS.calle, 10, 24.4);
  DZ = AIR_DZ;
  for (const s of [-1, 1]) for (let i = 2; i <= 3; i++) for (let j = 5; j <= 8; j++) edgeSet(s * i * CELL, j * CELL, s < 0 ? SETS.carga : SETS.hangar, 7, 23.6);
  for (const x of [-118, 118]) for (let z = 784; z < 940; z += 26) put(pick(['foco', 'aviso', 'extintor', 'grupo']), x, z, x < 0 ? HP : -HP);
  for (const s of [-1, 1]) for (const z of [430, 450]) put('bolardos', s * 133, z, HP);

  // ===================== CUBIERTA DE LA TERMINAL: solo pintura, nada que estorbe =====================
  // Fondo gris azulado (el blanco se comía el relieve), circuito de derrape alrededor del atrio, tres pasillos de color hacia los trampolines y dianas donde se aterriza
  seedAt('a:suelo-cubierta'); DZ = 0;
  // Va en una sola textura (6 puntos por metro): apilar placas a esta altura parpadearía, porque la cubierta no es una capa de suelo
  const PPM = 6, x0 = -124, x1 = 124, z0 = 688, z1 = 910, cv = document.createElement('canvas'); cv.width = (x1 - x0) * PPM; cv.height = (z1 - z0) * PPM;
  { const T = 0, Q = { base: 0, tint: 1, joint: 2, road: 3, mark: 4, top: 5, text: 6 }, ZT = 800, H = 27, BASE = 0x8c98ac, ops = [];
    const L = (w, d, c, x, z, top, ry = 0) => ops.push([top, w, d, c, x, z, ry]), rect = (a, b, c, d, col, top) => L(b - a, d - c, col, (a + b) / 2, (c + d) / 2, top);
    const around = (w, c, top, r = H) => { rect(-w, w, ZT - w, ZT - r, c, top); rect(-w, w, ZT + r, ZT + w, c, top); rect(-w, -r, ZT - r, ZT + r, c, top); rect(r, w, ZT - r, ZT + r, c, top); };   // marco cuadrado alrededor del atrio
    rect(x0, x1, z0, ZT - H, BASE, Q.base); rect(x0, x1, ZT + H, z1, BASE, Q.base); rect(x0, -H, ZT - H, ZT + H, BASE, Q.base); rect(H, x1, ZT - H, ZT + H, BASE, Q.base);
    const hole = (x, z, m) => Math.abs(x) < H + m && Math.abs(z - ZT) < H + m;
    for (let x = x0 + 8; x < x1; x += 16) for (let z = z0 + 8; z < z1; z += 16) if (!hole(x, z, 9) && R() < .4) L(15.6, 15.6, shade(BASE, pick([.92, .96, 1.05, 1.09])), x, z, Q.tint);
    for (let x = x0 + 16; x < x1; x += 16) if (Math.abs(x) > H) L(.18, z1 - z0, shade(BASE, .78), x, (z0 + z1) / 2, Q.joint); for (let z = z0 + 16; z < z1; z += 16) if (Math.abs(z - ZT) > H) L(x1 - x0, .18, shade(BASE, .78), 0, z, Q.joint);
    // circuito de derrape: anillo oscuro de 20 m con pianos rojos y blancos en las esquinas y flechas de sentido
    around(66, 0x4a5164, Q.road, 44); for (const r of [44.6, 65.4]) for (const s of [-1, 1]) { L(r * 2, .5, WHITE, 0, ZT + s * r, Q.mark); L(.5, r * 2, WHITE, s * r, ZT, Q.mark); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 9; k++) { const c = k & 1 ? WHITE : RED; L(2.2, 1.6, c, sx * (65 - k * 2.2), ZT + sz * 67, Q.top); L(1.6, 2.2, c, sx * 67, ZT + sz * (65 - k * 2.2), Q.top); }
    const chev = (x, z, yaw, c, k = 1) => { const f = [Math.sin(yaw), Math.cos(yaw)]; for (const s of [-1, 1]) L(1.1 * k, 4.4 * k, c, x + f[1] * s * 1.35 * k, z - f[0] * s * 1.35 * k, Q.top, yaw - s * .75); };
    for (const o of [-24, 0, 24]) { chev(o, ZT - 55, HP, 0x58e4ff); chev(o, ZT + 55, -HP, 0x58e4ff); chev(55, ZT + o, 0, 0x58e4ff); chev(-55, ZT + o, Math.PI, 0x58e4ff); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const a0 = rnd(0, 6), r = rnd(9, 13); for (const o of [-.8, .8]) for (let i = 0; i < 12; i++) { const a = a0 + i * .13, q = r + o; L(.42, q * .13 + .1, 0x363c4c, sx * 55 + Math.cos(a) * q - Math.cos(a0 + .8) * r, ZT + sz * 55 - Math.sin(a) * q + Math.sin(a0 + .8) * r, Q.road + .5, a); } }   // rodadas
    // pasillos hacia los tres trampolines del norte: el color crece hasta el borde
    for (const [x, c] of [[-118, ORANGE], [0, YEL], [118, 0x3ab87a]]) { const a = x ? 846 : 870; L(9, 896 - a, shade(c, .62), x, (a + 896) / 2, Q.road); for (const s of [-1, 1]) L(.5, 896 - a, c, x + s * 4.5, (a + 896) / 2, Q.mark); for (let z = a + 5; z < 894; z += 9) chev(x, z, 0, c, .9); }
    const word = (s, x, z, k, c, yaw) => { const d = [Math.sin(yaw), Math.cos(yaw)]; [...s].forEach((ch, n) => { const G = FONT[ch], o = (n - (s.length - 1) / 2) * 4; if (G) G.forEach((row, j) => [...row].forEach((v, i) => { if (v !== '1') return; const u = (o + i - 1) * k, f = (2 - j) * k * 1.25; L(k, k * 1.27, c, x - d[1] * u, z + d[1] * f, Q.text); })); }); };
    word('PISTA', -34, 884, 1.7, WHITE, 0); word('PISTA', 34, 884, 1.7, WHITE, 0); word('CIUDAD', 0, 712, 2, WHITE, Math.PI); for (const x of [-30, 30]) chev(x, 712, Math.PI, WHITE, 1.2);
    // dianas: donde caen la tirolina, la escuadrilla y los saltos del hangar
    for (const [x, z, c] of [[-84, 884, 0x40c8e8], [84, 884, 0xff6ab0], [-88, 716, 0xff6ab0], [88, 716, 0x40c8e8]]) [[15, c], [12, WHITE], [9, c], [5.4, WHITE], [2.4, RED]].forEach(([s, k], i) => { L(s, s, k, x, z, Q.road + i * .1); L(s, s, k, x, z, Q.road + i * .1 + .05, Math.PI / 4); });
    // bordes de aviso: el atrio (hay hueco) en negro y amarillo; el canto de la cubierta, en rojo y blanco
    for (let k = 0; k < 28; k++) { const u = -27 + k * 2 + 0, c = k & 1 ? YEL : INK; for (const s of [-1, 1]) { L(2, 1.6, c, u, ZT + s * 28, Q.top); L(1.6, 2, c, s * 28, ZT + u, Q.top); } }
    for (let x = x0 + 1.5; x < x1; x += 3) { const c = (x - x0) / 3 & 1 ? WHITE : RED; if (Math.abs(Math.abs(x) - 40) > 7 && Math.abs(Math.abs(x) - 118) > 7) L(3, 1.2, c, x, z0 + .8, Q.top); L(3, 1.2, c, x, z1 - .8, Q.top); }
    const g = cv.getContext('2d'); ops.map((o, i) => [o, i]).sort((a, b) => a[0][0] - b[0][0] || a[1] - b[1]).forEach(([[, w, d, c, x, z, ry]]) => { g.setTransform(PPM, 0, 0, PPM, (x - x0) * PPM, (z - z0) * PPM); g.rotate(-ry); g.fillStyle = '#' + (c & 0xffffff).toString(16).padStart(6, '0'); g.fillRect(-w / 2, -d / 2, w, d); });
    g.setTransform(PPM, 0, 0, PPM, 0, 0); g.clearRect(-H - x0, ZT - H - z0, H * 2, H * 2);   // el atrio
  }
  return { cv, x0, x1, z0, z1 };   // airport.js la coloca sobre la cubierta
}
