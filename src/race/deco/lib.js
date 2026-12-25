// Drift Flip · BIBLIOTECA DE PIEZAS de los decorados detallados (DISENO.md §17.8): árboles de cada clima, rocas, animales, mobiliario, coches,
// ventanas y tejados. Cada pieza es un Prefab (src/race/deco/kit.js) que se crea la primera vez que se usa y se repite con instancias.
import { Prefab, TAU, shade, rngFor } from './kit.js';

export const GLASS = 0x2c3846, FR = 0xf4efe4, STONE = 0xe6dcc8, IRON = 0x2a2c34, TILE = 0xc4643c, TILE2 = 0xb0562f, SLATE = 0x5a6474;
export const CARS = [0xd83a3a, 0x3a6ad8, 0xf4f4f0, 0xf2c230, 0x6ad0b0, 0x2a2a30, 0xb8bcc4, 0x8a2a3a, 0x4a8a5a, 0xe87a3a];
export const AWN = [[0xd83a4a, 0xf4f4f0], [0x2a7ab8, 0xf4f4f0], [0x3a8a5a, 0xf4ecd8], [0xe8a030, 0xf4f4f0], [0x2a2a36, 0xf2e8d0]];

// octógono hecho con cuatro cajas (fuentes, torres, cúpulas)
export function oct(B, x, z, s, h, y, c, hull = true) { for (let k = 0; k < 4; k++) B.box(s, h, s * .414, c, x, y, z, k * Math.PI / 4, hull && !k); }
// tejado a dos aguas con la cumbrera en el lado largo, hastial escalonado por debajo de las tejas, filas de teja y chimeneas. Devuelve la altura de arriba
export function tileRoof(B, cx, cz, w, dd, H, wall, lod, o = {}) {
  const tile = o.tile ?? TILE, tile2 = o.tile2 ?? TILE2, ang = o.ang ?? .5;
  const alongX = w >= dd, L = Math.max(w, dd), Sd = Math.min(w, dd), half = Sd / 2 + (o.eave ?? .45), rise = Sd / 2 * Math.tan(ang), ry = alongX ? 0 : Math.PI / 2;
  const P = (across, y, sw, sh, sd2, c, hull, rx) => alongX ? B.box(sw, sh, sd2, c, cx, y, cz + across, 0, hull, rx) : B.box(sw, sh, sd2, c, cx + across, y, cz, ry, hull, rx);
  const yAt = a => H + .12 + rise * (1 - a / (Sd / 2));
  for (const s of [-1, 1]) {
    const ac = half / 2; P(s * ac, yAt(ac) + .06, L + .7, .32, half / Math.cos(ang), s > 0 ? tile : shade(tile, .93), true, s * ang);
    if (!lod) for (const f of [.3, .62, .9]) { const a = Sd / 2 * f; P(s * a, yAt(a) + .24, L + .66, .07, .14, tile2, false, s * ang); }
  }
  P(0, H + .12 + rise + .14, L + .8, .3, .5, tile2, true, 0);
  P(0, H + rise * .16, L - .1, rise * .32, Sd * .62, wall, false, 0); P(0, H + rise * .47, L - .1, rise * .3, Sd * .28, wall, false, 0);
  if (!lod && o.chim !== false) {
    const h1 = Math.abs(Math.sin(cx * 12.9898 + cz * 78.233)) % 1;
    const u = (h1 - .5) * (L - 3), a = -Sd * .18, [x, z] = alongX ? [cx + u, cz + a] : [cx + a, cz + u], y = H + rise * .7 + .9;
    B.box(.8, 1.9, .8, shade(wall, .9), x, y, z); B.box(1.1, .2, 1.1, shade(wall, .75), x, y + 1, z, 0, false);
  }
  return H + rise + .5;
}

// ---------- la biblioteca: cada pieza se crea la primera vez que se pide ----------
export function library(pf) {
  const L = {}, memo = new Map();
  const def = (k, f) => Object.defineProperty(L, k, { get() { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); } });

  // ventanas: vidrio medio metido en la pared, montante, dintel, alféizar y contraventanas
  const wins = new Map();
  L.win = sc => {
    if (wins.has(sc)) return wins.get(sc);
    const sl = shade(sc, .72), w = {
      open: pf(B => { B.box(1, 1.65, .14, GLASS, 0, 0, 0, 0, false); B.box(.07, 1.6, .05, FR, 0, 0, .08, 0, false); B.box(1.24, .16, .2, FR, 0, .9, .06, 0, false); B.box(1.34, .1, .3, STONE, 0, -.88, .12, 0, false); for (const s of [-1, 1]) { B.box(.52, 1.62, .06, sc, s * .8, 0, .05); B.box(.4, .05, .02, sl, s * .8, .35, .09, 0, false); B.box(.4, .05, .02, sl, s * .8, -.35, .09, 0, false); } }),
      closed: pf(B => { B.box(1, 1.65, .14, GLASS, 0, 0, 0, 0, false); B.box(1.24, .16, .2, FR, 0, .9, .06, 0, false); B.box(1.34, .1, .3, STONE, 0, -.88, .12, 0, false); for (const s of [-1, 1]) { B.box(.5, 1.62, .08, sc, s * .26, 0, .1); for (const y of [-.45, 0, .45]) B.box(.4, .05, .02, sl, s * .26, y, .15, 0, false); } }),
      flower: pf(B => { B.box(1, 1.65, .14, GLASS, 0, 0, 0, 0, false); B.box(.07, 1.6, .05, FR, 0, 0, .08, 0, false); B.box(1.24, .16, .2, FR, 0, .9, .06, 0, false); for (const s of [-1, 1]) B.box(.52, 1.62, .06, sc, s * .8, 0, .05); B.box(1.2, .26, .32, 0xa85a36, 0, -.8, .2); B.box(1.1, .14, .28, 0x4a8a3a, 0, -.62, .2, 0, false); for (let k = 0; k < 4; k++) B.box(.2, .18, .2, [0xe0304a, 0xf06aa0, 0xf4f4f0, 0xe0304a][k], -.4 + k * .27, -.5, .22 + (k % 2) * .06, 0, false); }),
      balc: pf(B => { B.box(1, 2.2, .14, GLASS, 0, -.25, 0, 0, false); B.box(.07, 2.1, .05, FR, 0, -.25, .08, 0, false); B.box(1.24, .16, .2, FR, 0, .92, .06, 0, false); for (const s of [-1, 1]) B.box(.52, 2.16, .06, sc, s * .8, -.25, .05); B.box(1.9, .14, .8, STONE, 0, -1.38, .4); B.box(1.9, .07, .06, IRON, 0, -.42, .78, 0, false); B.box(1.9, .06, .05, IRON, 0, -1.2, .78, 0, false); for (let k = 0; k < 7; k++) B.box(.04, .8, .04, IRON, -.9 + k * .3, -.8, .78, 0, false); for (const s of [-1, 1]) B.box(.05, .06, .76, IRON, s * .93, -.42, .4, 0, false); }),
      lo: pf(B => { B.box(2.05, 1.6, .08, sc, 0, 0, .01, 0, false); B.box(1, 1.62, .12, GLASS, 0, 0, .03, 0, false); }),
    };
    wins.set(sc, w); return w;
  };
  // ventana iluminada (noche): marco y vidrio que brilla (M.glow) · ventana apagada de oficina · ventana de cueva (Capadocia)
  const lit = new Map();
  L.litWin = (c, w = 1.3, h = 1.6, fr = 0x2a2c34) => { const k = c + '|' + w + '|' + h + '|' + fr; if (!lit.has(k)) lit.set(k, pf(B => { B.box(w + .3, h + .3, .1, fr, 0, 0, .01, 0, false); B.glow(w, h, .14, c, 0, 0, .03); })); return lit.get(k); };
  def('hwin', () => pf(B => { B.box(1.1, 2.3, .14, GLASS, 0, 0, 0, 0, false); B.box(.07, 2.2, .05, FR, 0, 0, .08, 0, false); B.box(.07, .05, .05, FR, 0, .4, .08, 0, false); for (const s of [-1, 1]) B.box(.16, 2.5, .14, FR, s * .64, 0, .05, 0, false); B.box(1.6, .3, .24, FR, 0, 1.32, .08, 0, false); B.box(.32, .44, .28, FR, 0, 1.36, .1, 0, false); }));
  def('hwinLo', () => pf(B => { B.box(1.4, 2.4, .1, FR, 0, 0, .01, 0, false); B.box(1.1, 2.3, .12, GLASS, 0, 0, .03, 0, false); }));
  def('arch', () => pf(B => { B.box(1.6, 3.4, .14, GLASS, 0, 0, 0, 0, false); B.box(.08, 3.3, .05, FR, 0, 0, .08, 0, false); for (const s of [-1, 1]) B.box(.22, 3.6, .2, FR, s * .9, 0, .06, 0, false); B.box(1.4, .26, .2, FR, 0, 1.86, .06, 0, false); B.box(.9, .24, .2, FR, 0, 2.08, .06, 0, false); B.box(.4, .22, .22, FR, 0, 2.28, .07, 0, false); B.box(2.1, .14, .34, FR, 0, -1.78, .14, 0, false); }));

  // ---------- árboles ----------
  const palm = (h, lean, leaf = [0x4a9a48, 0x3c8a40], trunk = [0x9a7a52, 0x86683f]) => pf(B => {
    const n = 8, sh = h / n; let tx = 0;
    for (let k = 0; k < n; k++) { tx = Math.sin(k / n * 1.3) * lean; const w = .66 - k * .025; B.box(w, sh + .05, w, trunk[k % 2], tx, sh * (k + .5), 0, k * .35); }
    B.box(1, .9, 1, 0x5a7a3a, tx, h + .15, 0); for (const [a, b] of [[.35, .2], [-.3, .25], [.1, -.35]]) B.box(.42, .5, .42, 0xd8862e, tx + a, h - .35, b, 0, false);
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * TAU + .3, t1 = -.38 + (k % 3) * .12, L1 = 2.5, t2 = .55 + (k % 2) * .25, L2 = 2.7;
      const d1 = [Math.sin(a) * Math.cos(t1), -Math.sin(t1), Math.cos(a) * Math.cos(t1)], d2 = [Math.sin(a) * Math.cos(t2), -Math.sin(t2), Math.cos(a) * Math.cos(t2)];
      const o = [tx, h + .35, 0], c1 = o.map((v, i) => v + d1[i] * L1 / 2), e1 = o.map((v, i) => v + d1[i] * L1), c2 = e1.map((v, i) => v + d2[i] * L2 / 2);
      B.box(.62, .12, L1, leaf[k % 2], c1[0], c1[1], c1[2], a, true, t1);
      B.box(.5, .1, L2, shade(leaf[k % 2], .88), c2[0], c2[1], c2[2], a, true, t2);
    }
  });
  def('palms', () => [palm(8, .5), palm(10, .9), palm(11.5, 1.4)]);
  def('coconuts', () => [palm(9, 1.6, [0x5aa848, 0x4a9a40], [0xa88a62, 0x96784e]), palm(12, 2.2, [0x5aa848, 0x4a9a40], [0xa88a62, 0x96784e])]);
  const stonePine = (h, lean) => pf(B => {
    const tx = lean;
    for (let k = 0; k < 4; k++) B.box(.6 - k * .05, h / 4 + .1, .6 - k * .05, k % 2 ? 0x7a5a42 : 0x6a4c38, tx * Math.sin(k / 4 * 1.4), h / 8 + k * h / 4, 0, k * .4);
    for (const s of [-1, 1]) B.box(.3, 2.6, .3, 0x6a4c38, tx + s * 1.1, h - .9, 0, 0, true, 0, s * .7);
    B.box(7.4, 1.3, 6.4, 0x3f6a3a, tx, h + .2, 0, .3); B.box(5.6, 1.1, 5.2, 0x4d7a44, tx + .5, h + 1.1, .3, .8); B.box(4.4, .9, 5.6, 0x365e34, tx - .8, h - .5, -.5, 1.3); B.box(3, .7, 3, 0x5a8a4c, tx + .2, h + 1.8, -.2, .2, false);
  });
  def('pines', () => [stonePine(9, .6), stonePine(11, 1.2)]);
  const column = (h, cols, ws, trunk = 0x5a4030) => pf(B => {
    B.box(.4, 1, .4, trunk, 0, .5, 0);
    const y0 = .8, hh = (h - y0) / ws.length;
    ws.forEach((w, k) => B.box(w, hh + .1, w * .92, cols[k % 2], 0, y0 + hh * (k + .5), 0, k * .45));
  });
  def('cypresses', () => [9, 11.5].map(h => column(h, [0x3a6a40, 0x2f5a36], [1.7, 1.9, 1.75, 1.5, 1.15, .75, .4])));
  def('poplars', () => [12, 15].map(h => column(h, [0x7aaa48, 0x6a9a3a], [2.2, 2.6, 2.7, 2.5, 2.1, 1.5, .8], 0x8a8070)));
  const round = (h, cols, trunk = [0xc8bca8, 0x9a9a84], spread = 1) => pf(B => {
    B.box(.7, h * .45, .7, trunk[0], 0, h * .225, 0); B.box(.72, .6, .5, trunk[1], .02, h * .15, .1, 0, false);
    B.box(.4, 2, .4, trunk[0], .6, h * .5, 0, 0, true, 0, -.5); B.box(.4, 2, .4, trunk[0], -.5, h * .52, .2, 0, true, 0, .5);
    const s = spread;
    B.box(5.2 * s, 2.6, 5 * s, cols[0], 0, h * .62, 0, .2); B.box(4.4 * s, 2.2, 4.4 * s, cols[1], .6, h * .78, .4, .7); B.box(3.4 * s, 1.8, 3.4 * s, cols[2], -.4, h * .92, -.3, 1.2); B.box(2.6 * s, 1.6, 2.6 * s, cols[3] ?? cols[1], 1.4 * s, h * .66, -1.2, .4, false);
  });
  def('planes', () => [round(8, [0x5a9a40, 0x6aa84a, 0x7ab858, 0x84c060]), round(9.5, [0x5a9a40, 0x6aa84a, 0x7ab858, 0x84c060])]);
  def('jacarandas', () => [round(8, [0x8a6ac8, 0x9a7ad8, 0xb08ae0, 0x6a9a50], [0x5a4a40, 0x4a3a30], 1.1), round(10, [0x9a7ad8, 0x8a6ac8, 0xb894e4, 0x9a7ad8], [0x5a4a40, 0x4a3a30], 1.15)]);
  def('sakuras', () => [round(7, [0xf0a8c8, 0xf8c0d8, 0xe890b8, 0xfad0e0], [0x4a3430, 0x3a2824], 1.05), round(8.5, [0xf8c0d8, 0xf0a8c8, 0xfad0e0, 0xe890b8], [0x4a3430, 0x3a2824], 1.1)]);
  def('fruit', () => round(5.5, [0x5a9a40, 0x6aa84a, 0x5a9a40, 0xe8902e], [0x6a5040, 0x5a4030], .75));
  def('olive', () => pf(B => {
    B.box(.55, 1.4, .55, 0x7a6a5a, 0, .7, 0, .3); B.box(.45, 1.3, .45, 0x6a5a4a, .3, 1.8, .1, .9, true, 0, -.35);
    B.box(4, 1.5, 3.6, 0x8aa07a, .4, 3, 0, .4); B.box(3.2, 1.2, 3, 0x9ab08a, -.4, 3.7, .3, 1); B.box(2.4, 1, 2.6, 0x7a9070, .8, 3.9, -.6, .2, false);
  }));
  const bush = (c, g = [0x4a8a3e, 0x5a9a48]) => pf(B => { B.box(1.8, 1.2, 1.5, g[0], 0, .6, 0, .3); B.box(1.2, .9, 1.1, g[1], .3, 1.2, .1, .9, false); if (c != null) for (let k = 0; k < 6; k++) B.box(.32, .3, .32, c, Math.cos(k * 1.7) * .7, .9 + (k % 3) * .25, Math.sin(k * 1.7) * .55, 0, false); });
  def('bushes', () => [0xf088b0, 0xf8f4f0, 0xe04a5a, 0xd84aa0].map(c => bush(c)));
  def('shrubs', () => [bush(null, [0x6a7a3a, 0x7a8a44]), bush(null, [0x5a6a34, 0x6a7a3e]), bush(0xe8d060, [0x6a7a3a, 0x7a8a44])]);
  def('agave', () => pf(B => { for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; B.box(.22, 1.4, .1, 0x7a9a8a, Math.sin(a) * .35, .65, Math.cos(a) * .35, a, false, .5); } }));
  // acacia de copa plana, baobab y termitero (sabana)
  const acacia = (h, w) => pf(B => {
    B.box(.5, h * .45, .5, 0x5a4030, 0, h * .22, 0);
    for (const [s, r] of [[-1, .2], [1, -.3], [.4, 1.6]]) B.box(.3, h * .55, .3, 0x5a4030, Math.cos(r) * s * h * .14, h * .62, Math.sin(r) * h * .1, r, true, 0, s * .5);
    B.box(w, .7, w * .8, 0x6a8a3a, 0, h, 0, .2); B.box(w * .8, .5, w * .62, 0x7a9a44, w * .06, h + .55, w * .04, .9); B.box(w * .5, .45, w * .5, 0x5a7a30, -w * .14, h - .4, -w * .1, .4, false); B.box(w * .36, .4, w * .4, 0x7a9a44, w * .3, h - .2, w * .2, 1.4, false);
  });
  def('acacias', () => [acacia(6, 7), acacia(7.5, 9), acacia(5, 6)]);
  def('baobabs', () => [11, 14].map(h => pf(B => {
    B.box(3.6, h * .3, 3.4, 0x9a8070, 0, h * .15, 0, .2); B.box(3.2, h * .4, 3, 0x8e7464, 0, h * .5, 0, .5); B.box(2.4, h * .2, 2.3, 0x9a8070, 0, h * .8, 0, .9);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .4; B.box(.5, 3.2, .5, 0x8a7060, Math.sin(a) * 1.6, h + .9, Math.cos(a) * 1.6, a, true, .7); B.box(1.8, .8, 1.8, 0x6a8a3a, Math.sin(a) * 2.8, h + 2.3, Math.cos(a) * 2.8, a, false); }
  })));
  def('termites', () => [4, 6].map(h => pf(B => { for (let k = 0; k < 4; k++) B.box(2.2 - k * .45, h / 4 + .05, 2 - k * .4, k % 2 ? 0xb08050 : 0xa87448, k * .1, h / 8 + k * h / 4, 0, k * .3); B.box(.9, h * .55, .9, 0xb08050, .9, h * .28, .5, .4); B.box(.7, h * .35, .7, 0xa87448, -.8, h * .18, -.4, .8, false); })));
  // hierba y matas
  const tuft = (cols, h) => pf(B => { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + k * .3; B.box(.1, h * (.7 + (k % 3) * .2), .26, cols[k % cols.length], Math.sin(a) * .16, h * .38, Math.cos(a) * .16, a, false, Math.cos(a) * .35, Math.sin(a) * .35); } });
  def('grassDry', () => [tuft([0xd8c070, 0xc8a860, 0xe0cc88], 1.1), tuft([0xc8b060, 0xb89a50, 0xd8c070], .8), tuft([0xb8a858, 0xd0b868], 1.4)]);
  def('grassGreen', () => [tuft([0x6aa84a, 0x5a9a3e, 0x7ab858], .8), tuft([0x5a9a3e, 0x4a8a34, 0x6aa84a], 1.1)]);
  def('ferns', () => [1, 1.4].map(s => pf(B => { for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; B.box(.5 * s, .08, 1.8 * s, k % 2 ? 0x3a8a3a : 0x4a9a44, Math.sin(a) * .8 * s, .5 * s, Math.cos(a) * .8 * s, a, false, -.5); } })));
  def('bananas', () => [3.5, 5].map(h => pf(B => {
    B.box(.5, h, .5, 0x7a8a4a, 0, h / 2, 0); B.box(.45, .4, .45, 0x6a7a3a, .05, h * .4, 0, 0, false);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3, t = -.25 + (k % 2) * .5; B.box(1, .08, 3, k % 2 ? 0x5aa848 : 0x4a9a3e, Math.sin(a) * 1.4, h + .2 - (k % 2) * .4, Math.cos(a) * 1.4, a, true, t); }
  })));
  // abetos (con nieve o sin ella), pino chino de copas planas, bambú, eucalipto, ceiba y árbol de la selva
  const conifer = (h, snow, cols = [0x2f5a3a, 0x3a6a44]) => pf(B => {
    B.box(.6, h * .25, .6, 0x5a4030, 0, h * .12, 0);
    const n = 5;
    for (let k = 0; k < n; k++) { const w = h * (.55 - k * .095), y = h * (.22 + k * .16); B.box(w, h * .2, w, cols[k % 2], 0, y, 0, k * .4); if (snow) { B.box(w * .82, .3, w * .82, 0xf4f8fc, 0, y + h * .1, 0, k * .4, false); B.box(w * .4, .2, w * .9, 0xeaf0f8, 0, y - h * .04, 0, k * .4 + .8, false); } }
    B.box(.4, h * .12, .4, cols[0], 0, h * .98, 0); if (snow) B.box(.46, .3, .46, 0xf4f8fc, 0, h * 1.04, 0, 0, false);
  });
  def('snowPines', () => [8, 11, 14].map(h => conifer(h, true)));
  def('conifers', () => [8, 11, 14].map(h => conifer(h, false)));
  def('chinaPines', () => [7, 9.5].map(h => pf(B => {
    B.box(.6, h * .5, .6, 0x7a4a30, 0, h * .25, 0, 0, true, 0, .15); B.box(.5, h * .45, .5, 0x6a4028, .7, h * .65, 0, .3, true, 0, -.3);
    for (const [x, y, z, w] of [[-.4, h * .55, .2, 4.6], [1.6, h * .82, -.6, 4], [.4, h * 1.02, .4, 3.2], [-1.8, h * .72, -1, 2.8]]) { B.box(w, .7, w * .7, 0x2f5a3a, x, y, z, x); B.box(w * .7, .4, w * .5, 0x3a6a44, x + .2, y + .5, z, x + .5, false); }
  })));
  def('bamboo', () => [0, 1].map(v => pf(B => { const r = rngFor('bambu' + v); for (let k = 0; k < 9; k++) { const x = r.rnd(-1.1, 1.1), z = r.rnd(-1.1, 1.1), h = r.rnd(6, 10); B.box(.18, h, .18, k % 2 ? 0x8ab04a : 0x7aa040, x, h / 2, z, 0, false, r.rnd(-.06, .06), r.rnd(-.06, .06)); for (let q = 0; q < 3; q++) B.box(1.2, .06, .3, 0x6aa040, x + .4, h * (.6 + q * .14), z, r.rnd(0, TAU), false, 0, -.4); } })));
  def('eucalyptus', () => [12, 15].map(h => pf(B => {
    B.box(.6, h * .6, .6, 0xd8d0c0, 0, h * .3, 0, 0, true, 0, .06); B.box(.62, h * .15, .5, 0xb8a898, .1, h * .25, .05, 0, false); B.box(.4, h * .35, .4, 0xd0c8b8, .6, h * .7, 0, 0, true, 0, -.35);
    for (const [x, y, z, w] of [[0, h * .88, 0, 4], [1.8, h * .78, .8, 3], [-1.6, h * .72, -.6, 3.2], [.6, h * 1.0, -1, 2.6]]) { B.box(w, 1.6, w * .8, 0x7a9a7a, x, y, z, x * .5); B.box(w * .6, 1, w * .6, 0x8aaa88, x + .3, y + .8, z, x, false); }
  })));
  def('ceibas', () => [16, 20].map(h => pf(B => {
    B.box(2.6, 1.6, 2.6, 0x7a6a58, 0, .8, 0); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; B.box(.5, 2.4, 2.4, 0x7a6a58, Math.sin(a) * 1.6, 1.2, Math.cos(a) * 1.6, a); }
    B.box(1.6, h * .7, 1.6, 0x8a7a66, 0, h * .38, 0); for (const s of [-1, 1]) B.box(.7, 5, .7, 0x7a6a58, s * 2.4, h * .72, 0, 0, true, 0, -s * .8);
    B.box(16, 2.2, 14, 0x2a6a2a, 0, h * .82, 0, .3); B.box(13, 2, 12, 0x3a7a32, 1, h * .82 + 1.8, .5, .9); B.box(9, 1.6, 9, 0x2a5a2e, -1.5, h * .82 + 3.4, -1, .5); B.box(6, 1.2, 7, 0x4a8a3a, 3, h * .82 - 1.6, 3, 1.3, false);
    for (let k = 0; k < 6; k++) { const a = k * 1.1; B.box(.12, h * .4, .12, 0x3a7a3a, Math.sin(a) * 5, h * .6, Math.cos(a) * 5, 0, false); }
  })));
  def('jungle', () => [10, 13, 9].map((h, v) => pf(B => {
    B.box(.9, h * .7, .9, v === 2 ? 0x6a5a48 : 0x5a4a38, 0, h * .35, 0);
    const G = [0x2a6a2a, 0x3a7a2a, 0x2a5a3a, 0x4a8a3a];
    B.box(6.5, 2.4, 6, G[v], 0, h * .78, 0, .3); B.box(5, 2.2, 5, G[(v + 1) % 4], .9, h * .92, .5, .9); B.box(4, 1.8, 3.6, G[(v + 2) % 4], -1.2, h, -.8, .2); B.box(3, 1.4, 3, G[(v + 3) % 4], 1.8, h * .7, -1.6, 1.1, false);
    B.box(.1, h * .35, .1, 0x3a7a3a, 2.4, h * .55, 1, 0, false);
  })));
  // viña (fila de 8 m con postes y racimos)
  def('vines', () => pf(B => { for (let k = -2; k <= 2; k++) B.box(.12, 1.6, .12, 0x7a6a50, k * 2, .8, 0, 0, false); B.box(8, .07, .07, 0x5a5a5a, 0, 1.45, 0, 0, false); B.box(8, 1, .7, 0x6a9a3a, 0, 1.15, 0); B.box(7.6, .4, .8, 0x5a8a34, 0, 1.7, 0, 0, false); for (let k = 0; k < 6; k++) B.box(.22, .3, .22, 0x6a3a6a, -3.3 + k * 1.3, .65, .38 * (k % 2 ? 1 : -1), 0, false); }));
  // rocas
  const rockSet = (key, cols) => [0, 1, 2, 3].map(v => pf(B => { const r = rngFor(key + v); for (let k = 0; k < 4; k++) B.box(r.rnd(1.4, 2.6), r.rnd(1, 2), r.rnd(1.4, 2.4), r.pick(cols), r.rnd(-.9, .9), r.rnd(.4, 1), r.rnd(-.9, .9), r.rnd(0, TAU), true, r.rnd(-.4, .4), r.rnd(-.4, .4)); }));
  def('rocks', () => rockSet('roca', [0x9a968c, 0x8a867c, 0xaaa69c, 0x7e7a72]));
  L.rocksOf = (key, cols) => { const k = 'rocas:' + key; if (!memo.has(k)) memo.set(k, rockSet(key, cols)); return memo.get(k); };

  // ---------- animales ----------
  def('elephant', () => pf(B => { const g = 0x8a8a92, d = 0x7a7a82; B.box(2.6, 2.2, 4, g, 0, 2.5, 0); for (const [x, z] of [[-.8, -1.3], [.8, -1.3], [-.8, 1.3], [.8, 1.3]]) B.box(.8, 1.7, .8, d, x, .85, z); B.box(1.7, 1.7, 1.4, g, 0, 3.1, 2.4); for (const s of [-1, 1]) B.box(.2, 1.7, 1.5, d, s * 1, 3.1, 2.1, s * .3); B.box(.5, 1.2, .5, d, 0, 2.1, 3.1); B.box(.4, 1, .4, d, 0, 1.2, 3.3, 0, true, -.3); for (const s of [-1, 1]) B.box(.14, .14, .8, 0xf4f0e4, s * .4, 2.3, 3.3, 0, false, -.4); B.box(.14, 1, .14, d, 0, 2.6, -2.1, 0, false, .3); }));
  def('zebra', () => pf(B => { B.box(1, 1.05, 2.1, 0xf4f4f0, 0, 1.45, 0); for (const z of [-.7, -.2, .3, .7]) B.box(1.04, 1.08, .16, 0x1a1a1e, 0, 1.45, z, 0, false); for (const [x, z] of [[-.3, -.8], [.3, -.8], [-.3, .8], [.3, .8]]) B.box(.22, 1, .22, 0xe8e8e4, x, .5, z, 0, false); B.box(.4, 1, .5, 0xf4f4f0, 0, 2.2, 1.1, 0, true, -.5); B.box(.42, .45, .9, 0xf4f4f0, 0, 2.55, 1.55); B.box(.12, .5, .8, 0x1a1a1e, 0, 2.45, .95, 0, false, -.5); B.box(.36, .3, .3, 0x2a2a2e, 0, 2.5, 2.0, 0, false); }));
  def('yak', () => pf(B => { const c = 0x3a2a22; B.box(1.4, 1.3, 2.4, c, 0, 1.4, 0); B.box(1.5, .6, 2.5, 0x2e2018, 0, .9, 0, 0, false); B.box(1.3, .5, 1, c, 0, 2.15, -.2, 0, false); for (const [x, z] of [[-.45, -.85], [.45, -.85], [-.45, .85], [.45, .85]]) B.box(.3, .8, .3, 0x2a1e18, x, .4, z, 0, false); B.box(.8, .8, .9, c, 0, 1.5, 1.5); B.box(.5, .4, .4, 0x4a3a30, 0, 1.35, 2.0, 0, false); for (const s of [-1, 1]) B.box(.12, .5, .12, 0xe8e0d0, s * .5, 2.05, 1.5, 0, false, 0, -s * .6); }));
  def('goat', () => pf(B => { B.box(.6, .6, 1.1, 0xe8e0d0, 0, .9, 0); B.box(.35, .4, .5, 0xe8e0d0, 0, 1.25, .6); for (const [x, z] of [[-.2, -.4], [.2, -.4], [-.2, .4], [.2, .4]]) B.box(.12, .6, .12, 0x8a7a6a, x, .3, z, 0, false); }));

  // ---------- mobiliario, coches y cosas de cada sitio (los que se pintan con tinte van en blanco) ----------
  def('lamp', () => pf(B => { const c = 0x2e3a36; B.box(.5, .5, .5, c, 0, .25, 0); B.box(.2, 4.4, .2, c, 0, 2.6, 0); B.box(.3, .3, .3, c, 0, 4.85, 0); B.box(.55, .12, .55, c, 0, 5.05, 0, 0, false); B.lamp(.4, .55, .4, 0xffe6a0, 0, 5.38, 0); B.box(.62, .14, .62, c, 0, 5.72, 0); B.box(.2, .3, .2, c, 0, 5.92, 0, 0, false); }));
  def('lamp2', () => pf(B => { const c = 0x2e3a36; B.box(.6, .6, .6, c, 0, .3, 0); B.box(.22, 5, .22, c, 0, 2.9, 0); B.box(2.4, .14, .14, c, 0, 5.2, 0); for (const s of [-1, 1]) { B.box(.5, .1, .5, c, s * 1.1, 5.32, 0, 0, false); B.lamp(.38, .5, .38, 0xffe6a0, s * 1.1, 5.62, 0); B.box(.56, .12, .56, c, s * 1.1, 5.93, 0); } B.box(.18, .5, .18, c, 0, 5.6, 0, 0, false); }));
  def('streetLamp', () => pf(B => { const c = 0x6a6e78; B.box(.3, 7, .3, c, 0, 3.5, 0); B.box(.2, .2, 2.4, c, 0, 7, .9); B.box(.5, .2, .9, c, 0, 6.9, 2); B.lamp(.4, .1, .7, 0xfff0c8, 0, 6.78, 2); }));
  def('bench', () => pf(B => { B.box(1.8, .08, .5, 0x9a6a3a, 0, .48, 0); B.box(1.8, .42, .06, 0x9a6a3a, 0, .78, -.24, 0, true, -.15); for (const s of [-1, 1]) B.box(.08, .5, .5, 0x2e3a36, s * .8, .24, 0, 0, false); }));
  def('chairBlue', () => pf(B => { const c = 0x3a6ad8; B.box(.6, .06, .5, c, 0, .44, .02); B.box(.6, .62, .06, c, 0, .78, -.26, 0, true, -.25); for (const s of [-1, 1]) { B.box(.05, .44, .05, 0xe8e8e8, s * .27, .22, .2, 0, false); B.box(.05, .5, .05, 0xe8e8e8, s * .27, .25, -.2, 0, false); B.box(.05, .05, .5, 0xe8e8e8, s * .29, .62, 0, 0, false); } }));
  def('table', () => pf(B => { B.box(.8, .06, .8, 0xf4f4f0, 0, .76, 0); B.box(.08, .74, .08, 0x3a3a40, 0, .38, 0, 0, false); for (const s of [-1, 1]) { B.box(.44, .05, .44, 0x2e3a36, s * .75, .45, 0, 0, false); B.box(.44, .5, .05, 0x2e3a36, s * .75, .72, 0, Math.PI / 2, false); B.box(.05, .45, .4, 0x2e3a36, s * .95, .7, 0, 0, false); } }));
  def('parasol', () => pf(B => { B.box(.08, 2.5, .08, 0xe8e8e8, 0, 1.25, 0, 0, false); B.box(2.8, .12, 2.8, 0xffffff, 0, 2.45, 0); B.box(1.9, .3, 1.9, 0xffffff, 0, 2.65, 0, 0, false); B.box(.18, .3, .18, 0xffffff, 0, 2.9, 0, 0, false); }));
  def('pot', () => pf(B => { B.box(.6, .55, .6, 0xb0603a, 0, .28, 0); B.box(.68, .1, .68, 0xc07048, 0, .56, 0, 0, false); B.box(.6, .55, .6, 0x4a8a3e, 0, .85, 0, .4, false); B.box(.24, .2, .24, 0xe0304a, .15, 1.15, .1, 0, false); B.box(.2, .2, .2, 0xf088b0, -.15, 1.05, -.12, 0, false); }));
  def('bin', () => pf(B => { B.box(.55, .9, .55, 0x3a6a4a, 0, .45, 0); B.box(.62, .1, .62, 0x2a4a3a, 0, .92, 0, 0, false); }));
  def('bollard', () => pf(B => { B.box(.24, .9, .24, 0x2e3a36, 0, .45, 0); B.box(.26, .12, .26, 0xf4f4f0, 0, .72, 0, 0, false); }));
  def('carHatch', () => pf(B => { for (const [x, z] of [[-.8, 1.15], [.8, 1.15], [-.8, -1.15], [.8, -1.15]]) B.box(.28, .56, .6, 0x1a1a1e, x, .28, z, 0, false); B.box(2, .02, 4, 0x55555e, 0, .02, 0, 0, false); B.box(1.72, .72, 3.7, 0xffffff, 0, .68, 0); B.box(1.6, .5, 1.9, GLASS, 0, 1.27, -.25, 0, false); B.box(1.56, .14, 1.7, 0xffffff, 0, 1.57, -.3); B.box(1.5, .16, .05, 0xfff2d0, 0, .82, 1.86, 0, false); B.box(1.5, .16, .05, 0xc83040, 0, .82, -1.86, 0, false); for (const s of [-1, 1]) B.box(1.76, .18, .12, 0x3a3a40, 0, .4, s * 1.86, 0, false); }));
  def('carSedan', () => pf(B => { for (const [x, z] of [[-.84, 1.35], [.84, 1.35], [-.84, -1.35], [.84, -1.35]]) B.box(.28, .58, .62, 0x1a1a1e, x, .29, z, 0, false); B.box(2.1, .02, 4.6, 0x55555e, 0, .02, 0, 0, false); B.box(1.78, .66, 4.4, 0xffffff, 0, .66, 0); B.box(1.62, .52, 2.2, GLASS, 0, 1.24, -.1, 0, false); B.box(1.58, .14, 1.9, 0xffffff, 0, 1.55, -.15); B.box(1.5, .16, .05, 0xfff2d0, 0, .8, 2.21, 0, false); B.box(1.5, .16, .05, 0xc83040, 0, .8, -2.21, 0, false); }));
  def('jeep', () => pf(B => { for (const [x, z] of [[-.9, 1.4], [.9, 1.4], [-.9, -1.4], [.9, -1.4]]) B.box(.36, .8, .8, 0x1a1a1e, x, .4, z, 0, false); B.box(2, .9, 4.4, 0xffffff, 0, .95, 0); B.box(1.9, .8, 2.6, 0xffffff, 0, 1.8, -.5); B.box(1.95, .5, 2.4, GLASS, 0, 1.9, -.4, 0, false); B.box(1.9, .12, 2.7, 0x3a3a3a, 0, 2.26, -.5, 0, false); B.box(.9, .9, .3, 0x2a2a2a, 0, 1.3, -2.3, 0, false); }));
  def('scooter', () => pf(B => { B.box(.14, .5, .5, 0x1a1a1e, 0, .25, .62, 0, false); B.box(.14, .5, .5, 0x1a1a1e, 0, .25, -.6, 0, false); B.box(.56, .5, 1.1, 0xffffff, 0, .62, -.25); B.box(.48, .12, .7, 0x3a2a24, 0, .92, -.3, 0, false); B.box(.3, .8, .3, 0xffffff, 0, .75, .55); B.box(.7, .06, .06, 0x2a2a30, 0, 1.18, .58, 0, false); }));
  def('stall', () => pf(B => { B.box(3, .9, 1.6, 0x9a7a56, 0, .45, 0); B.box(2.9, .12, 1.5, 0xc8a878, 0, .96, 0, 0, false); for (let k = 0; k < 6; k++) B.box(.6, .3, .5, [0xe0402a, 0xf2a030, 0x6aa84a, 0xf2d040, 0x9a3a6a, 0x88c040][k], -1.1 + (k % 3) * 1.1, 1.17, k < 3 ? -.35 : .35, 0, false); for (const s of [-1, 1]) for (const t of [-1, 1]) B.box(.1, 2.4, .1, 0xd8d0c0, s * 1.4, 1.2, t * .75, 0, false); B.box(3.4, .12, 2.2, 0xffffff, 0, 2.5, 0, 0, true, .18); }));
  def('vending', () => pf(B => { B.box(1, 1.9, .8, 0xffffff, 0, .95, 0); B.glow(.8, .9, .06, 0xe8f4ff, 0, 1.3, .41); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) B.glow(.12, .2, .04, [0xd83a3a, 0x3a7ad8, 0xf2c230, 0x5ad06a][(k + r) % 4], -.27 + k * .18, 1.05 + r * .28, .45); B.box(.5, .18, .1, 0x1a1a1e, 0, .45, .41, 0, false); }));
  def('lantern', () => pf(B => { B.box(.06, .3, .06, 0x2a2a2a, 0, .55, 0, 0, false); B.lamp(.5, .62, .5, 0xff4a32, 0, 0, 0); B.box(.56, .08, .56, 0x2a2a2a, 0, .34, 0, 0, false); B.box(.56, .08, .56, 0x2a2a2a, 0, -.34, 0, 0, false); }));
  def('tent', () => pf(B => { B.box(3, 1.1, 3, 0xffffff, 0, .55, 0); B.box(2.4, .7, 2.4, 0xffffff, 0, 1.4, 0, 0, false); B.box(1.4, .45, 1.4, 0xffffff, 0, 1.95, 0, 0, false); B.box(1, 1, .1, 0x2a2a30, 0, .6, 1.51, 0, false); for (const s of [-1, 1]) B.box(.06, .06, 3.6, 0xe8e8e8, s * 1.3, .2, 0, 0, false, -.3); }));
  def('crate', () => pf(B => { B.box(1.2, 1, 1.2, 0xb08a5a, 0, .5, 0); B.box(1.24, .12, 1.24, 0x8a6a40, 0, .9, 0, 0, false); }));
  return L;
}

// guirnalda (banderas de oración, farolillos de papel, banderines) entre dos puntos con algo de comba
export function garland(B, a, b, n, cols, o = {}) {
  const sag = o.sag ?? 1.2, sz = o.size ?? [.5, .6];
  B.box(.04, .04, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), 0x3a3a3a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag * .6, (a[2] + b[2]) / 2, Math.atan2(b[0] - a[0], b[2] - a[2]), false);
  const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
  for (let k = 1; k < n; k++) {
    const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), z = a[2] + (b[2] - a[2]) * t, c = cols[k % cols.length];
    if (o.lamp) B.lamp(sz[0], sz[1], sz[0], c, x, y - sz[1] / 2, z); else B.box(.04, sz[1], sz[0], c, x, y - sz[1] / 2, z, yaw, false);
  }
}
// estupa (chorten) blanca con la punta dorada
export function stupa(B, x, z, s = 1, y0 = 0) {
  for (let k = 0; k < 3; k++) B.box((5 - k * 1) * s, .9 * s, (5 - k * 1) * s, 0xf4f2ec, x, y0 + (.45 + k * .9) * s, z, 0, k === 0);
  oct(B, x, z, 3.2 * s, 2.4 * s, y0 + 3.9 * s, 0xf8f6f0); B.box(1.6 * s, .8 * s, 1.6 * s, 0xf4f2ec, x, y0 + 5.5 * s, z);
  for (let k = 0; k < 6; k++) B.box((1 - k * .12) * s, .45 * s, (1 - k * .12) * s, 0xd8a838, x, y0 + (6.1 + k * .45) * s, z, 0, false);
  B.box(.2 * s, 1 * s, .2 * s, 0xe8c050, x, y0 + 9.2 * s, z, 0, false);
}

// ---------- torre de ciudad con detalle (Tokio, Río, Sídney) ----------
// o: { x, z, w, d, h, c, night, lit: [colores de ventana], glass, style: 'grid' | 'curtain', balc, lod: 0 cerca · 1 media · 2 lejos,
//      roof: 'neon' | 'garden' | 'plain', sign: { c, s } letrero vertical en el lado ±x, shop: [colores de escaparate] }
// Todo sale de la posición (hp): la misma torre se ve igual cada vez. La caja de colisión del circuito (w × h × d) la envuelve entera:
// los retranqueos solo empiezan por encima de los 24 m, lejos de cualquier coche.
const thp = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
export function cityTower(B, o) {
  const { x, z, h, c } = o, w = o.w, d = o.d ?? o.w, lod = o.lod ?? 0, night = !!o.night, LIT = o.lit || [0xffe8a0], r = k => thp(x, z, k);
  const wallD = shade(c, .72), pil = shade(c, 1.12), corn = shade(c, .86), curtain = o.style === 'curtain';
  const glassC = o.glass ?? 0x2a3a4e, litC = LIT[r(1) * LIT.length | 0];
  const pane = (pw, ph, pd, col, px, py, pz) => night ? B.glow(pw, ph, pd, col, px, py, pz) : B.box(pw, ph, pd, col, px, py, pz, 0, false);
  // tramos (retranqueos)
  const T = [];
  if (h > 40 && r(2) < .6) { const s0 = Math.max(h * .6, 24); if (s0 < h - 8) { if (r(3) < .5) T.push([0, s0, w, d], [s0, h, w * .8, d * .8]); else { const s1 = s0 + (h - s0) * .6; T.push([0, s0, w, d], [s0, s1, w * .82, d * .82], [s1, h, w * .62, d * .62]); } } }
  if (!T.length) T.push([0, h, w, d]);
  const pod = Math.min(4.6, h * .3);
  T.forEach(([y0, y1, tw, td], ti) => {
    B.box(tw, y1 - y0, td, c, x, (y0 + y1) / 2, z, 0, true);
    const ya = y0 + (ti ? 1.2 : pod + .8), yb = y1 - 1.2, P = 3.5, rows = Math.max(0, Math.floor((yb - ya) / P));
    if (!rows) return;
    const hh = rows * P, ym = ya + hh / 2;
    if (lod >= 1) {   // media y lejos: franjas de ventanas por planta, de largo y sitio distintos
      for (let k = 0; k < rows; k += lod) {
        const y = ya + P * (k + .5), u = thp(x + k, z, 4), v = thp(x, z + k, 5);
        if (!night || u < .75) { const L = tw * (.45 + .55 * u); pane(L, 1.5, td + .12, night ? LIT[k % LIT.length] : glassC, x + (tw - L) / 2 * (v - .5), y, z); }
        if (!night || v < .75) { const L = td * (.45 + .55 * v); pane(tw + .12, 1.5, L, night ? LIT[(k + 1) % LIT.length] : glassC, x, y, z + (td - L) / 2 * (u - .5)); }
      }
      B.box(tw + .5, .6, td + .5, corn, x, y1 + .1, z, 0, false);
      return;
    }
    // cerca: paño de ventanas en cada cara, forjados que rodean la torre, montantes y ventanas apagadas
    const gc = night ? litC : glassC;
    pane(tw - .8, hh, td + .1, gc, x, ym, z); pane(tw + .1, hh, td - .8, gc, x, ym, z);
    const sp = curtain ? .32 : 1.1, cols = curtain ? 2 : 2.6;
    for (let k = 0; k <= rows; k++) B.box(tw + .3, sp, td + .3, curtain ? shade(c, 1.15) : c, x, ya + k * P - (k === rows ? 0 : 0) - (curtain ? 0 : .05), z, 0, false);
    const nx = Math.max(1, Math.round(tw / cols)), nz = Math.max(1, Math.round(td / cols));
    for (let k = 1; k < nx; k++) B.box(curtain ? .16 : .5, hh, td + .28, curtain ? shade(c, 1.2) : c, x - tw / 2 + k * tw / nx, ym, z, 0, false);
    for (let k = 1; k < nz; k++) B.box(tw + .28, hh, curtain ? .16 : .5, curtain ? shade(c, 1.2) : c, x, ym, z - td / 2 + k * td / nz, 0, false);
    if (night) for (let k = 0; k < rows; k++) {   // plantas apagadas a trozos (y alguna de otro color)
      const y = ya + P * (k + .5);
      for (const [ax, sd] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
        const u = thp(x + k * 3.1, z + ax * 7 + sd, 6), un = o.unlit ?? .42; if (u > un) continue;
        const L = (ax ? td : tw) * Math.min(1, .25 + u * .75 / un), off = ((ax ? td : tw) - L) / 2 * (thp(x, z + k, 7 + ax + sd) * 2 - 1);
        if (ax) B.box(.08, 2.3, L, 0x1c1e2a, x + sd * (tw / 2 + .1), y + .1, z + off, 0, false); else B.box(L, 2.3, .08, 0x1c1e2a, x + off, y + .1, z + sd * (td / 2 + .1), 0, false);
      }
    }
    if (o.balc) for (let k = 1; k <= rows; k++) { const y = ya + k * P - 1.6; for (const sd of [-1, 1]) { B.box(tw * .86, .22, 1.3, shade(c, 1.05), x, y, z + sd * (td / 2 + .6), 0, false); B.box(tw * .86, .9, .08, 0x9ac0d0, x, y + .55, z + sd * (td / 2 + 1.22), 0, false); } }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(.7, y1 - y0, .7, pil, x + sx * tw / 2, (y0 + y1) / 2, z + sz * td / 2, 0, false);
    B.box(tw + .7, .7, td + .7, corn, x, y1 + .05, z, 0, false);
    if (ti < T.length - 1) { const [, , nw, nd] = T[ti + 1]; B.box(tw - .4, .8, td - .4, shade(c, .8), x, y1 + .5, z, 0, false); B.box(tw - .2, .9, .12, 0x6a6e78, x, y1 + .9, z + td / 2 - .2, 0, false); void nw; void nd; }
  });
  // zócalo con escaparates, marquesina y rótulos
  if (lod < 2) {
    B.box(w + .4, pod, d + .4, wallD, x, pod / 2, z, 0, false);
    const SH = o.shop || [night ? 0xffd890 : 0x3a5a6a];
    for (const [ax, sd] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
      const L = (ax ? d : w) - 2, sc = SH[thp(x + ax, z + sd, 8) * SH.length | 0], px = ax ? x + sd * (w / 2 + .22) : x, pz = ax ? z : z + sd * (d / 2 + .22);
      if (ax) pane(.1, pod * .55, L, sc, px, pod * .42, pz); else pane(L, pod * .55, .1, sc, px, pod * .42, pz);
      if (lod === 0) for (let k = 1; k < 4; k++) { const t = -L / 2 + k * L / 4; if (ax) B.box(.14, pod * .58, .25, 0x2a2a30, px + sd * .04, pod * .42, z + t, 0, false); else B.box(.25, pod * .58, .14, 0x2a2a30, x + t, pod * .42, pz + sd * .04, 0, false); }
    }
    B.box(w + 1.8, .28, d + 1.8, 0x3a3a44, x, pod + .1, z, 0, false);
    if (lod === 0 && o.signs) for (let k = 0; k < 2; k++) { const ax = k, sd = thp(x, z, 9 + k) < .5 ? -1 : 1, col = o.signs[thp(x, z, 11 + k) * o.signs.length | 0], L = (ax ? d : w) * .55; if (ax) B.glow(.2, 1.1, L, col, x + sd * (w / 2 + .95), pod + .95, z); else B.glow(L, 1.1, .2, col, x, pod + .95, z + sd * (d / 2 + .95)); }
  }
  // azotea
  const [, top, rw, rd] = T.at(-1), R = r(12);
  B.box(rw + .2, .9, rd + .2, corn, x, top + .45, z, 0, false);
  if (lod === 2) return;
  B.box(rw * .4, 3, rd * .35, shade(c, .9), x - rw * .18, top + 1.5, z + rd * .2);   // casetón de máquinas
  if (lod === 0) B.box(rw * .4 + .1, .4, .1, 0x4a4e58, x - rw * .18, top + 2.4, z + rd * .2 + rd * .175 + .05, 0, false);
  if (o.roof === 'garden' && R < .35) { B.box(rw * .8, .6, rd * .5, 0x5a8a3a, x + rw * .05, top + 1.2, z - rd * .2, 0, false); for (let k = 0; k < 3; k++) B.box(1.6, 1.8, 1.6, 0x4a8a3a, x - rw * .25 + k * rw * .25, top + 2.2, z - rd * .2, k, false); }
  else if (R < .3) { oct(B, x + rw * .22, z - rd * .2, 2.6, 2.8, top + 3.5, 0x8a6a4a); B.box(1.8, .6, 1.8, 0x6a5040, x + rw * .22, top + 5.2, z - rd * .2, .4, false); for (const [sx, sz] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) B.box(.2, 2.1, .2, 0x4a4a52, x + rw * .22 + sx * .9, top + 1.4, z - rd * .2 + sz * .9, 0, false); }
  else if (R < .6) for (let k = 0; k < 4; k++) { const ax = x + rw * (k % 2 ? .25 : .05), az = z - rd * (.32 - (k >> 1) * .2); B.box(1.6, 1, 1.2, 0xb8bcc4, ax, top + 1.4, az, 0, false); B.box(.9, .12, .9, 0x3a3e46, ax, top + 1.96, az, 0, false); }
  if (h > 60 && r(13) < .5) { B.box(rw * .7, .3, rd * .7, 0x4a4e58, x, top + 3.2, z, 0, false); for (const [a, b, cc] of [[.3, 3, 0], [.3, 3, 1], [1.6, .3, 2]]) B.box(a, .12, b, 0xf4f4f4, x + (cc === 0 ? -.8 : cc === 1 ? .8 : 0), top + 3.4, z, 0, false); for (const sx of [-1, 1]) for (const sz of [-1, 1]) (night ? B.glow : B.box).call(B, .3, .3, .3, 0x8aff8a, x + sx * rw * .33, top + 3.5, z + sz * rd * .33); }
  else if (h > 24 && r(14) < .4) { B.box(.3, 8, .3, 0xc8ccd4, x + rw * .1, top + 4.5, z + rd * .1, 0, false); B.box(1.4, .1, .1, 0xc8ccd4, x + rw * .1, top + 6.5, z + rd * .1, 0, false); B.glow(.6, .6, .6, 0xff3030, x + rw * .1, top + 8.7, z + rd * .1); }
  if (o.roof === 'neon' && r(15) < .35) { const col = o.signs?.[r(16) * o.signs.length | 0] ?? 0xff4fd8, ax = r(17) < .5, L = (ax ? rd : rw) * .8; for (const s of [-1, 1]) B.box(.3, 4, .3, 0x2a2a34, x + (ax ? 0 : s * L * .4), top + 2.5, z + (ax ? s * L * .4 : 0), 0, false); if (ax) { B.box(.3, 3.4, L + .4, 0x1e1e28, x, top + 5.4, z); B.glow(.42, 2.8, L - .2, col, x, top + 5.4, z); } else { B.box(L + .4, 3.4, .3, 0x1e1e28, x, top + 5.4, z); B.glow(L - .2, 2.8, .42, col, x, top + 5.4, z); } }
  // letrero vertical de neón en un lado (Tokio): marco, panel que brilla por las dos caras y trazos oscuros que hacen de letras
  if (o.sign && lod < 2) {
    const sh = Math.min(h - 6, 12), sx = x + o.sign.s * (w / 2 + .6), sy = h * .5;
    B.box(.5, sh + .5, 2.9, 0x1e1e28, sx, sy, z); B.glow(.62, sh - .2, 2.5, o.sign.c, sx, sy, z);
    if (lod === 0) for (let k = 0; k < Math.floor(sh / 1.6); k++) { const yy = sy - sh / 2 + .9 + k * 1.6, u = thp(x, z + k, 18); B.box(.7, .22, 1.5 * (.5 + u * .5), 0x1e1e28, sx, yy, z, 0, false); if (u < .5) B.box(.7, .9, .2, 0x1e1e28, sx, yy + .3, z + (u - .25) * 2, 0, false); }
    for (const yy of [sy - sh / 2 - .4, sy + sh / 2 + .4]) B.box(1.2, .3, .3, 0x3a3a44, sx - o.sign.s * .6, yy, z, 0, false);
  }
}
