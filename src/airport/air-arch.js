// Drift Flip · ARQUITECTURA DEL BARRIO DEL NUDO (DISENO.md §18): fachadas con ventanas, balcones, toldos, puertas, rótulos y azoteas, hechas de cajas.
// Cada edificio es un cuerpo sólido (el único que choca) vestido por fuera; lo que sobresale es solo dibujo. Coordenadas de la celda (kit de airport.js).
import { shade } from '../race/deco/kit.js';

const WHITE = 0xf4f0e8, INK = 0x1a1c28, STEEL = 0x5a6070, WOOD = 0x9a6a42;
const F35 = {
  A: '010101111101101', B: '110101110101110', C: '111100100100111', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '111100101101111', H: '101101111101101', I: '111010010010111', J: '001001001101111',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '111101101101111', P: '111101111100100', Q: '111101101111001', R: '111101110101101', S: '111100111001111', T: '111010010010010', U: '101101101101111',
  V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 3: '111001011001111', 5: '111100111001111', 6: '111100111101111', 8: '111101111101111', 9: '111101111001111', 2: '111001111100111', 4: '101101111001001', 7: '111001010010010', '-': '000000111000000', '&': '010101010101011',
};
const CLOTH = [0xe85a6a, 0x4a9ae0, 0xf2c84a, 0xf4f0e8, 0x5ac08a, 0xc87ad8, 0xf0924a, 0x3a4a6a];

// K: kit (deco, solid, W, T de la celda); lit: lista de ventanas que se encienden de noche [ancho, alto, fondo, x, y, z, color]
export function makeArch({ deco, solid, W, lit, dz }) {
  const R = Math.random, pick = a => a[R() * a.length | 0], rnd = (a, b) => a + (b - a) * R();
  // cara de un edificio: p(ancho, alto, grueso, color, u a lo largo, y, cuánto sale, brilla, contorno); u crece hacia la derecha de quien la mira
  function face(x, z, w, d, side) {
    const [nx, nz] = { n: [0, 1], s: [0, -1], e: [1, 0], o: [-1, 0] }[side], len = nx ? d : w, D = (nx ? w : d) / 2;
    const at = (u, o) => [x + nx * (D + o) + nz * u, z + nz * (D + o) - nx * u];
    const p = (w, h, t, c, u, y, o = 0, glow = false, hull = false) => { const [X, Z] = at(u, o); deco(nx ? t : w, h, nx ? w : t, c, X, y, Z, 0, hull, glow); };
    p.len = len; p.lit = (w, h, u, y, c, o = .1) => { const [X, Z] = W(...at(u, o)), [a, b] = W(1, 0), [q] = W(0, 0), odd = Math.abs(a - q) < .5, al = !!nx !== odd; lit.push([al ? .08 : w, h, al ? w : .08, X, y, Z - dz, c]); };
    return p;
  }
  // rótulo de letras de neón: s = lado de cada punto; vert = una letra debajo de otra
  function sign(p, str, u, y, s, c, { vert = false, o = .35, board = 0, glow = true } = {}) {
    const n = str.length, W0 = vert ? 3 * s : (n * 4 - 1) * s, H0 = vert ? (n * 6 - 1) * s : 5 * s;
    if (board) p(W0 + s * 2, H0 + s * 2, .3, board, u, y, o - .22, false, true);
    [...str].forEach((ch, k) => { const G = F35[ch]; if (!G) return; const cu = vert ? u : u - W0 / 2 + (k * 4 + 1.5) * s, cy = vert ? y + H0 / 2 - (k * 6 + 2.5) * s : y;
      for (let r = 0; r < 5; r++) for (let a = 0; a < 3;) { if (G[r * 3 + a] !== '1') { a++; continue; } let b = a; while (b < 3 && G[r * 3 + b] === '1') b++; p((b - a) * s, s * .98, .16, c, cu + ((a + b) / 2 - 1.5) * s, cy + (2 - r) * s, o, glow); a = b; } });
  }
  const awning = (p, w, u, y, c, c2 = WHITE, out = 1.5) => { const n = Math.max(3, Math.round(w / .9)); for (let k = 0; k < n; k++) { p(w / n, .14, out, k & 1 ? c2 : c, u - w / 2 + (k + .5) * w / n, y, out / 2); p(w / n, .4, .1, k & 1 ? c2 : c, u - w / 2 + (k + .5) * w / n, y - .25, out); } };
  const door = (p, u, c, h = 2.5) => { p(1.7, h + .25, .14, shade(c, .6), u, h / 2 + .1, .05); p(1.3, h, .2, c, u, h / 2, .06); p(.14, .14, .1, 0xf2c84a, u + .45, 1.2, .2); p(2, .16, .7, 0xb8b4ac, u, .1, .35); };
  const ac = (p, u, y) => { p(1.1, .75, .6, 0xd8dce0, u, y, .32); p(.6, .55, .06, 0x6a7078, u - .12, y, .64); p(.08, 1.6, .08, 0x8a8e96, u + .5, y - 1, .08); };
  // ropa tendida entre dos puntos de una cara o de fachada a fachada (alongX: la cuerda va a lo largo de x)
  function line(x0, z0, x1, z1, y, n) { const L = Math.hypot(x1 - x0, z1 - z0), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0); deco(ax ? L : .06, .05, ax ? .06 : L, 0xd8d4cc, (x0 + x1) / 2, y, (z0 + z1) / 2, 0, false);
    for (let k = 0; k < n; k++) { const t = (k + .5) / n, w = rnd(.7, L / n * .8), h = rnd(.8, 1.6), c = pick(CLOTH); deco(ax ? w : .08, h, ax ? .08 : w, c, x0 + (x1 - x0) * t, y - h / 2, z0 + (z1 - z0) * t, 0, false); } }
  // escaparate a pie de calle
  function shop(p, u, w, o = {}) {
    const c = o.c || pick(CLOTH), g = o.g || 0x9ad4e4; p(w, 3.1, .12, shade(c, .55), u, 1.55, .04); p(w - 2.4, 2, .16, g, u - 1, 1.6, .06); p(w - 2.4, .5, .2, shade(c, .8), u - 1, .3, .08); p(.12, 2, .2, WHITE, u - 1, 1.6, .08); door(p, u + w / 2 - 1, c, 2.3);
    for (let k = 0; k < 3; k++) p(rnd(.4, .8), rnd(.4, .9), .1, pick(CLOTH), u - w / 2 + 1 + k * (w - 3.4) / 3, 1.1, .15);
    p.lit(w - 2.6, 1.8, u - 1, 1.6, 0xffdf9a, .16); if (o.sign) sign(p, o.sign, u, 3.75, o.s || .22, o.sc || 0xffe08a, { board: shade(c, .45), o: .3 }); else p(w, .6, .2, shade(c, .8), u, 3.4, .1); awning(p, w, u, o.sign ? 2.95 : 3, c);
  }
  // ---- fachadas por estilo ----
  const STY = {
    // pisos: ventanas con marco y persiana, balcones con plantas, ropa o trastos, aire acondicionado
    pisos(p, y0, h, c, o) {
      const n = Math.max(1, Math.floor((p.len - 1) / 3.4)), sp = p.len / n, fl = Math.max(1, Math.round((h - y0) / 3.05));
      for (let f = 0; f < fl; f++) { const y = y0 + f * 3.05 + 1.55; p(p.len, .16, .14, shade(c, .84), 0, y - 1.5, .05);
        for (let k = 0; k < n; k++) { const u = (k + .5) * sp - p.len / 2, q = R();
          p(1.75, 1.75, .12, o.trim || WHITE, u, y, .04); p(1.35, 1.4, .16, q < .3 ? 0x7ab0c8 : 0x44607a, u, y, .06); if (q > .72) p(1.4, rnd(.4, 1), .2, o.blind || 0xc8b890, u, y + .4, .07);
          if (R() < .5) p.lit(1.3, 1.35, u, y, pick([0xffd890, 0xffc870, 0xffe8b8, 0x9ad0ff]), .15);
          if ((k + f * (o.zig ? 1 : 0)) % 2 === 0) { p(2.7, .16, 1.15, shade(c, .8), u, y - 1.05, .55); p(2.7, .1, .08, STEEL, u, y - .25, 1.1); for (const e of [-1.3, -.45, .45, 1.3]) p(.07, .75, .07, STEEL, u + e, y - .62, 1.1);
            const r = R(); if (r < .4) { for (let j = 0; j < 3; j++) p(.55, rnd(.5, .95), .07, pick(CLOTH), u - .8 + j * .8, y - .72, 1.18); } else if (r < .75) for (const e of [-.8, .1, .9]) { p(.45, .3, .35, 0xb8603a, u + e, y - .8, .8); p(.55, .45, .45, pick([0x4f9a4a, 0x67b85a, 0xe86a8a]), u + e, y - .45, .8); } else p(.7, .8, .5, pick([0xe8dcc0, 0x4a9ae0, 0x8a5a3a]), u + .6, y - .6, .6); }
          else if (R() < .35) ac(p, u + .2, y - 1.25); } }
    },
    // hotel: pilastras, cristal de suelo a techo por habitación y cornisas
    hotel(p, y0, h, c, o) {
      const n = Math.max(2, Math.round(p.len / 4)), sp = p.len / n, fl = Math.max(1, Math.round((h - y0) / 3.2)), t = o.trim || WHITE;
      for (let k = 0; k <= n; k++) p(.5, h - y0, .34, t, k * sp - p.len / 2 + (k ? k === n ? -.25 : 0 : .25), (h + y0) / 2, .12);
      for (let f = 0; f < fl; f++) { const y = y0 + f * 3.2 + 1.6; p(p.len, .3, .3, shade(c, .82), 0, y - 1.5, .1); for (let k = 0; k < n; k++) { const u = (k + .5) * sp - p.len / 2; p(sp - 1.1, 2, .1, (k + f) % 3 ? 0x3a6a92 : 0x7ab8d8, u, y, .03); p(.1, 2, .14, t, u, y, .05); if (R() < .45) p((sp - 1.1) / 2 - .1, 1.95, .12, 0xe8dcc8, u + (sp - 1.1) / 4, y, .05); if (R() < .55) p.lit(sp - 1.2, 1.9, u, y, pick([0xffd890, 0xffc870, 0xffe8b8, 0xff9ac8]), .12); } }
    },
    // galería de motel: puertas de colores, ventana, pasillo volado con barandilla
    motel(p, y0, h, c, o) {
      const n = Math.max(2, Math.round(p.len / 5)), sp = p.len / n, fl = Math.max(1, Math.round((h - y0) / 3.2));
      for (let f = 0; f < fl; f++) { const y = y0 + f * 3.2; if (f) { p(p.len, .18, 1.5, 0xe8e0d4, 0, y, .75); p(p.len, .1, .1, o.trim || WHITE, 0, y + 1, 1.45); for (let u = -p.len / 2 + .3; u < p.len / 2; u += 1.2) p(.08, .95, .08, o.trim || WHITE, u, y + .5, 1.45); }
        for (let k = 0; k < n; k++) { const u = (k + .5) * sp - p.len / 2, dc = o.doors[(k + f) % o.doors.length]; p(1.2, 2.3, .16, dc, u - 1.2, y + 1.25, .05); p(.3, .3, .2, 0xf2c84a, u - 1.2, y + 1.9, .06); p(2, 1.4, .12, WHITE, u + .9, y + 1.6, .04); p(1.7, 1.1, .16, 0x3a6a92, u + .9, y + 1.6, .06); p(.7, 1.1, .2, dc, u + .5, y + 1.6, .07); p.lit(1.6, 1, u + .9, y + 1.6, 0xffd890, .16); if (!f) { p(.18, h - y0, .18, 0xe8e0d4, u + sp / 2 - .1, (h + y0) / 2, 1.4); } else if (R() < .5) ac(p, u + 2.1, y + .5); } }
    },
    // nave o taller: portones, ventanas corridas arriba y zócalo de color
    nave(p, y0, h, c, o) {
      const n = Math.max(1, Math.round(p.len / 7)), sp = p.len / n; p(p.len, .9, .14, o.trim || shade(c, .6), 0, .45, .05); p(p.len, .3, .2, o.trim || shade(c, .6), 0, h - .4, .08);
      for (let k = 0; k < n; k++) { const u = (k + .5) * sp - p.len / 2; if (h > 4.4) { const gh = Math.min(4, h - 2.2); if (k % 2 === (o.odd ? 1 : 0)) { p(sp - 1.6, gh, .16, INK, u, gh / 2, .05); p(sp - 1.6, gh * .35, .22, 0xc8ccd4, u, gh * .85, .06); p.lit(sp - 1.8, gh * .6, u, gh * .32, 0xffdf9a, .15); } else { for (let j = 0; j < 6; j++) p(sp - 1.6, gh / 6 - .06, .2, j & 1 ? 0xc0c4cc : 0xb0b4bc, u, (j + .5) * gh / 6, .06); } p(sp - 1.6, .8, .12, 0x7ab8d8, u, h - 1.2, .05); } else p(sp - 1.4, 1.4, .12, 0x7ab8d8, u, h - 1.4, .05); }
    },
    // muro ciego con mural geométrico
    mural(p, y0, h, c, o) { const C = o.cols || [0xe85a8a, 0x38b0d8, 0xf2c84a, 0x5ac08a, 0x8a5ad0]; for (let k = 0; k < 14; k++) { const w = rnd(1.5, 4.5), q = rnd(1.2, 3.8); p(w, q, .06 + k * .012, C[k % C.length], rnd(-1, 1) * (p.len / 2 - w / 2 - .2), Math.min(h - q / 2 - .3, rnd(1, h - 1) + q / 2), .02); } p(p.len, .5, .1, shade(c, .7), 0, .25, .05); },
    liso(p, y0, h, c) { p(p.len, .5, .12, shade(c, .7), 0, .25, .05); p(p.len, .25, .14, shade(c, .8), 0, h - .3, .05); },
  };
  // azotea con trastos (solo donde no se conduce)
  function roof(x, z, w, d, h, c) {
    for (const s of [-1, 1]) { deco(w + .3, .8, .35, shade(c, .85), x, h + .35, z + s * d / 2, 0, false); deco(.35, .8, d + .3, shade(c, .85), x + s * w / 2, h + .35, z, 0, false); }
    const q = R(); deco(3, 2.4, 2.6, shade(c, .92), x - w * .2, h + 1.2, z + d * .22); deco(1.1, 1.9, .1, 0x6a4a34, x - w * .2, h + 1, z + d * .22 - 1.34, 0, false);
    if (q < .6) { for (const e of [-.7, .7]) deco(.16, 1.4, 1.5, STEEL, x + w * .22 + e, h + .7, z - d * .2, 0, false); deco(2.1, 1.9, 2.1, pick([WOOD, 0x4a9ae0, 0xc8ccd4]), x + w * .22, h + 2.3, z - d * .2); deco(2.2, .15, 2.2, INK, x + w * .22, h + 2.6, z - d * .2, 0, false); }
    for (let k = 0; k < 2; k++) { const X = x + rnd(-.3, .3) * w, Z = z + rnd(-.35, .05) * d; deco(1.5, .9, 1.2, 0xc8ccd0, X, h + .45, Z, 0, false); deco(.9, .06, .8, 0x4a4e58, X, h + .93, Z, 0, false); }
    deco(.1, 3.6, .1, STEEL, x + w * .4, h + 1.8, z + d * .38, 0, false); for (const y of [2.4, 2.9, 3.4]) deco(1.4, .07, .07, STEEL, x + w * .4, h + y, z + d * .38, 0, false);
    if (d > 9) line(x - w * .36, z - d * .4, x + w * .36, z - d * .4, h + 2, 5);
  }
  // edificio completo. o: st (estilo), sides, y0 (donde empieza el estilo; abajo, tiendas o portal), roof, floor (azotea transitable), shops {lado: [[u, ancho, {…}]]}
  function edif(x, z, w, d, h, c, o = {}) {
    if (!o.skin) solid(w, h, d, c, x, z, 0, true, !!o.floor);
    const P = {}; for (const s of o.sides || 'nseo') { const p = P[s] = face(x, z, w, d, s), y0 = o.y0 ?? 3.4; (STY[(o.by && o.by[s]) || o.st || 'pisos'])(p, y0, h - .2, c, o);
      if (y0 > 1) { p(p.len + .1, .3, .34, shade(c, .78), 0, y0 - .1, .12); const L = o.shops?.[s]; if (L) for (const [u, ww, q] of L) shop(p, u, ww, q); else if (o.shops !== 0) { p(p.len, .7, .14, shade(c, .7), 0, .35, .05); const n = Math.floor(p.len / 6); for (let k = 0; k < n; k++) { const u = (k + .5) * p.len / n - p.len / 2; k === (n >> 1) ? door(p, u, o.door || 0x8a4a3a) : (p(2.2, 1.5, .14, 0x44607a, u, 1.8, .05), p(2.4, .15, .3, WHITE, u, 1, .1)); } } } }
    if (o.floor) { for (const [ww, dd, a, b] of [[w, .3, 0, d / 2], [w, .3, 0, -d / 2], [.3, d, w / 2, 0], [.3, d, -w / 2, 0]]) deco(ww + .1, .28, dd + .1, o.edge || 0xf2c230, x + a, h - .13, z + b, 0, false, true); deco(w - .6, .04, d - .6, o.deck || shade(c, 1.05), x, h + .02, z, 0, false); } else if (o.roof !== false) roof(x, z, w, d, h, c);
    return P;
  }
  // toldo grande de puesto con género debajo (decorado: se atraviesa)
  function stall(x, z, c, alongX = true, goods = CLOTH) { const w = alongX ? 4 : 2.2, d = alongX ? 2.2 : 4; for (const a of [-1, 1]) for (const b of [-1, 1]) deco(.12, 2.6, .12, WOOD, x + a * w * .46, 1.3, z + b * d * .46, 0, false); for (let k = 0; k < 6; k++) { const u = (k - 2.5) / 6; deco(alongX ? w / 6 : w + .5, .16, alongX ? d + .5 : d / 6, k & 1 ? WHITE : c, x + (alongX ? u * w : 0), 2.7, z + (alongX ? 0 : u * d), 0, false); }
    deco(w * .9, .8, d * .6, WOOD, x, .4, z); for (let k = 0; k < 4; k++) { const u = (k - 1.5) / 4; deco(alongX ? w * .2 : d * .3, .35, alongX ? d * .5 : d * .2, goods[k % goods.length], x + (alongX ? u * w * .9 : 0), .95, z + (alongX ? 0 : u * d * .9), 0, false); } deco(.3, .4, .3, 0xffd070, x, 2.35, z, 0, false, true); }
  // guirnalda de bombillas o farolillos entre dos puntos
  function lights(x0, z0, x1, z1, y, n, cols = [0xffe08a], sag = 1) { let px = x0, py = y, pz = z0; for (let k = 1; k <= n; k++) { const t = k / n, X = x0 + (x1 - x0) * t, Z = z0 + (z1 - z0) * t, Y = y - Math.sin(t * Math.PI) * sag, L = Math.hypot(X - px, Z - pz); deco(.05, .05, L + .1, INK, (X + px) / 2, (Y + py) / 2, (Z + pz) / 2, Math.atan2(X - px, Z - pz), false); if (k < n) deco(.42, .5, .42, cols[k % cols.length], X, Y - .3, Z, 0, false, true); px = X; py = Y; pz = Z; } }
  return { face, sign, edif, shop, awning, door, ac, line, stall, lights, STY, CLOTH, pick, rnd };
}
