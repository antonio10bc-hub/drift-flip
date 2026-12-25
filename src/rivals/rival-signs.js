// Drift Flip · La firma de cada jefe (DISENO.md §20.10), pintada con cajas y barras de holograma. La pone en el mundo src/rivals/rival-fx.js.
// En el sistema del coche: x izquierda, y arriba, z delante; el coche mide unos 2 × 1,4 × 4,6 y nada lo tapa: lo grande va por encima o a los lados.
import { TAU } from '../core/math.js';
import { HOLE } from './cero-hole.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, fr = v => v - Math.floor(v), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const hash = (a, b = 0) => fr(sin(a * 127.1 + b * 311.7) * 43758.5453);
const INV = [['00100000100', '00010001000', '00111111100', '01101110110', '11111111111', '10111111101', '10100000101', '00011011000'], ['00100000100', '10010001001', '10111111101', '11101110111', '11111111111', '01111111110', '00100000100', '01000000010']];

// c: su color · trail: estela · f(t, v, B, box, bar, zig, X): t reloj, v velocidad, B momento cumbre (1 → 0)
// box(x, y, z, ancho, alto, largo, color, giroY, giroX, giroZ) · bar(de, a, grosor, color) · zig(tramos, de, a, amplitud, semilla, grosor, color)
export const SIGN = {
  // chispa: estrellas unidas por arcos eléctricos y un rayo gigante encima
  chispa: { c: 0xffd23a, trail: 1, f(t, v, B, box, bar, zig) {
    const S = []; for (let k = 0; k < 6; k++) { const a = t * 1.7 + k / 6 * TAU, r = 1 + B * .45, y = 1.9 + sin(t * 3 + k * 2) * .7, p = [sin(a) * 2.9 * r, y, cos(a) * 3.7 * r]; S.push(p); const s = 1.1 + B * .9 + sin(t * 9 + k) * .12;
      box(...p, s, .2, .2, 0xffe34d, a); box(...p, .2, s, .2, 0xffe34d, a); box(...p, s * .55, .14, .14, 0xffffff, a, 0, PI / 4); box(...p, s * .55, .14, .14, 0xffffff, a, 0, -PI / 4); }
    const q = Math.floor(t * 14); for (let k = 0; k < 6; k++) if (B > .2 || hash(q, k) < .6) zig(5, S[k], S[(k + 1) % 6], .9, q + k * 5, .07 + B * .08, k % 2 ? 0xffffff : 0xffe34d);
    for (let k = 0; k < 6; k++) { const a = hash(q, k) * TAU; if (hash(q, k + 9) < .7) zig(3, [sin(a) * .9, .7, cos(a) * 2], [sin(a) * 2.7, .15 + hash(q, k + 3) * 2, cos(a) * 3.5], 1, q + k * 7, .1, 0xffe34d); }
    const w = t * 2, y = 4.7 + sin(t * 2.4) * .2, P = [[.55, 1.3], [-.5, .05], [.5, .1], [-.55, -1.3]].map(([x, h]) => [x * cos(w) * (1 + B * .4), y + h * (1 + B * .4), -x * sin(w) * (1 + B * .4)]); for (let k = 0; k < 3; k++) bar(P[k], P[k + 1], .34, k === 1 ? 0xffffff : 0xffd23a);
  } },
  // neon: túnel de formas de luz con un ecualizador a cada lado
  neon: { c: 0xb05cff, trail: 2, f(t, v, B, box, bar) {
    for (let k = 0; k < 8; k++) { const u = fr(t * .55 + k / 8), n = [4, 6, 3][k % 3], z = 5 - u * 12, r = 2.5 + u * 1.1 + B * .8 * sin(u * PI), g = (.12 + B * .08) * Math.min(1, u * 8, (1 - u) * 5), c = [0x35f0ff, 0xff4df0, 0xb05cff][k % 3], a0 = (n === 4 ? PI / 4 : n === 3 ? 0 : PI / 6) + u * .9 * (k % 2 ? 1 : -1);
      const P = i => { const a = a0 + i / n * TAU; return [sin(a) * r * 1.1, Math.max(.12, 1.6 + cos(a) * r), z]; }; for (let i = 0; i < n; i++) bar(P(i), P(i + 1), g, c); }
    for (let k = 0; k < 24; k++) { const sd = k % 2 ? 1 : -1, j = k >> 1, h = .3 + (.5 + .5 * sin(t * 7 + j * 1.3 + sd)) * hash(j, Math.floor(t * 6)) * (1 + B * 1.8); box(sd * 3.7, .1 + h / 2, 4 - j * .8, .3, h, .42, j % 2 ? 0x35f0ff : 0xff4df0); box(sd * 3.7, .3 + h, 4 - j * .8, .34, .09, .46, 0xffffff); }
  } },
  // brasa: alas de fuego y corona, como un fénix
  brasa: { c: 0xff5a1f, trail: 3, f(t, v, B, box, bar) {
    const fl = .72 + .28 * sin(t * 3.4) + B * .45; for (const sd of [-1, 1]) for (let j = 0; j < 5; j++) { const L = 3.7 - j * .42 + B * .8; for (let i = 0; i < 8; i++) { const s = i / 7, e = sin(t * 8 - i * .9 + j) * .1 * s, w = .62 * (1 - s * .6); box(sd * (1.05 + s * L * .82), .95 + s * (2.9 - j * .62) * fl - s * s * .5 + e, -.7 - j * .5 - s * (1 + j * .28), w * 1.15, w * .62, w, s < .2 ? 0xfff0a0 : s < .5 ? 0xffa51f : s < .8 ? 0xff5a1f : 0xd01a2a, 0, 0, sd * .7 * fl); } }
    for (let k = 0; k < 40; k++) { const u = fr(t * (1.1 + hash(k) * .7) + hash(k, 2)), sd = k % 2 ? 1 : -1, s = (1 - u) * .5 + .05; box(sd * (1.1 + hash(k, 3) * .5 + sin(t * 9 + k) * .1), .25 + u * (2 + B * 2.5), (k % 3 ? -1.7 : 1.4) - u * (1.4 + v * .06), s, s * 1.3, s, u < .22 ? 0xfff0a0 : u < .5 ? 0xffa51f : 0xff4a1a, t * 2 + k, k); }
    const y = 3.9 + sin(t * 2) * .12; for (let k = 0; k < 7; k++) { const x = (k - 3) * .34, h = (.5 + (3 - Math.abs(k - 3)) * .36) * (1 + .25 * sin(t * 9 + k * 2)) + B * .7; box(x, y + h / 2, -1.1, .3, h, .3, k % 2 ? 0xffa51f : 0xff4a1a); box(x, y + .1, -1.1, .2, .3, .34, 0xfff0a0); }
  } },
  // marea: olas que rompen a los lados y delfines que saltan por encima
  marea: { c: 0x38c8ff, trail: 4, f(t, v, B, box) {
    for (const sd of [-1, 1]) for (let j = 0; j < 9; j++) { const z = 3.4 - j * .95, H = .55 + .32 * sin(j * .8 + t * 4) + B * .4; for (let i = 0; i < 8; i++) { const q = i / 7, x = 2.05 + 1.9 * sin(q * 2.75), y = .15 + 2.5 * H * sin(q * 1.75); box(sd * x, y, z, i > 5 ? .5 : .4, .42, .84, i > 5 ? 0xffffff : i > 3 ? 0x9be8ff : i % 2 ? 0x38c8ff : 0x1f7ae0, 0, 0, sd * (q * 2.6 - .7)); } }
    for (let d = 0; d < 2; d++) { const u = fr(t * .38 + d * .5), at = s => { const w = cl(u * 1.3 - .12 - s * .06, 0, 1.1); return [(d ? 1 : -1) * 1.15, .1 + sin(w * PI) * (4.7 + B), -5.4 + w * 10.8]; }; if (u > .93) continue;
      for (let i = 0; i < 9; i++) { const p = at(i), n = at(i + .5), a = Math.atan2(p[1] - n[1], p[2] - n[2]), w = [.24, .5, .68, .74, .7, .58, .42, .26, .16][i]; box(...p, w, w, .66, i ? 0x5ad8ff : 0xffffff, 0, -a); if (i === 3) box(p[0], p[1] + .55 * cos(a), p[2] - .55 * sin(a), .12, .6, .4, 0xffffff, 0, -a - .5); if (i === 2) for (const q of [-1, 1]) box(p[0] + q * .5, p[1] - .15, p[2], .6, .1, .34, 0x9be8ff, 0, -a, q * -.5); if (i === 8) box(...p, 1.1, .1, .42, 0xffffff, 0, -a); } }
    for (let k = 0; k < 28; k++) { const u = fr(t * .9 + hash(k)), sd = k % 2 ? 1 : -1, s = .2 * (1 - u) + .04; box(sd * (1.6 + u * 2.6), .2 + sin(u * PI) * (1.6 + hash(k, 1) * 2 + B * 2), 3 - hash(k, 2) * 7 - u, s, s, s, 0xffffff, k, t * 4); }
  } },
  // rayo: su propia nube de tormenta y dos anillos eléctricos
  rayo: { c: 0xffef5a, trail: 1, f(t, v, B, box, bar, zig) {
    const n = Math.floor(t / .8), u = fr(t / .8) * .8, hot = Math.max(B, u < .2 ? 1 - u * 5 : 0), Y = 6.1;
    for (let k = 0; k < 20; k++) { const a = hash(k) * TAU + t * .25, r = Math.sqrt(hash(k, 1)), s = 1.2 - r * .5; box(sin(a) * r * 2.9, Y + hash(k, 2) * .9 + sin(t * 2 + k) * .1, cos(a) * r * 3.2, s * 1.3, s * .75, s * 1.4, hash(k, Math.floor(t * 12)) < hot * .8 ? 0xffffff : k % 3 ? 0x6f7cff : 0xbfeaff); }
    const C = B > .15 ? 5 : u < .34 ? 2 : 0; for (let k = 0; k < C; k++) { const g = k && hash(n, k) * TAU, to = k ? [sin(g) * 4.2, .05, cos(g) * 4.6] : [0, 1.45, -.2], a = [(hash(n, k) - .5) * 3, Y, (hash(n, k + 4) - .5) * 3]; zig(9, a, to, 1.5, n * 7 + k + Math.floor(t * 18), k ? .13 : .3, k % 2 ? 0xffef5a : 0xffffff); const b = [(a[0] + to[0]) / 2, 3.6, (a[2] + to[2]) / 2]; zig(4, b, [b[0] + (hash(n, k + 8) - .5) * 5, 1.6, b[2] + (hash(n, k + 11) - .5) * 5], 1, n + k, .08, 0xbfeaff); }
    const q = Math.floor(t * 12); for (let j = 0; j < 2; j++) for (let k = 0; k < 7; k++) { const P = i => { const a = i / 7 * TAU + t * (j ? -1.6 : 1.6); return [sin(a) * (2.1 + j * .8), .5 + j * 1.1 + (hash(q, i % 7 + j * 9) - .5) * .5, cos(a) * (3 + j * .7)]; }; zig(3, P(k), P(k + 1), .6, q + k + j * 20, .08 + B * .06, j ? 0xbfeaff : 0xffef5a); }
  } },
  // pixel: un marciano de videojuego que revienta y se vuelve a montar
  pixel: { c: 0xff5ec8, trail: 5, f(t, v, B, box) {
    const F = INV[Math.floor(t * 2.5) % 2], w = Math.round(t * 1.6) * PI / 8, g = .33; let i = 0; for (let r = 0; r < 8; r++) for (let c = 0; c < 11; c++) { if (F[r][c] !== '1') continue; i++; const e = B * B * 3.4, st = v => Math.round(v / .33) * .33, x = st((c - 5) * g + (hash(i) - .5) * 4 * e), y = 5.6 - r * g + st((hash(i, 1) - .4) * 2.4 * e), z = st((hash(i, 2) - .5) * 4 * e); box(x * cos(w) + z * sin(w), y, -x * sin(w) + z * cos(w), .31, .31, .31, B > .1 ? [0xff5ec8, 0xffffff, 0x4de8ff, 0xffe34d][i % 4] : r === 3 ? 0xffffff : 0xff5ec8, w); }
    for (let k = 0; k < 12; k++) { const a = Math.floor((t * 1.5 + k) * 2) / 2 / 12 * TAU, on = (Math.floor(t * 6) + k) % 12, s = on < 2 ? .5 : .26; box(Math.round(sin(a) * 3.1 / g) * g, .7, Math.round(cos(a) * 4 / g) * g, s, s, s, 0xffe34d); }
    for (let k = 0; k < 40; k++) { const u = fr(t * .7 + hash(k)), st = Math.floor(u * 7), s = u > .85 ? .2 : .4; box(Math.round((hash(k, 1) - .5) * 9) * .44, Math.round(1 + hash(k, 2) * 3 + st * .8) * .44, -Math.round(4 + st * 1.8 + hash(k, 3) * 3) * .44, s, s, s, [0xff5ec8, 0xffffff, 0x4de8ff, 0xffe34d][k % 4]); }
  } },
  // cobra: la serpiente se alza detrás del coche y ataca
  cobra: { c: 0x5ee05a, trail: 6, f(t, v, B, box, bar) {
    const sw = sin(t * 2.1) * .6 * (1 - B), hd = [sw, 4.5 - B * .5, -1.3 + B * 2.1], K = 46, P = k => { if (k < 14) { const u = k / 14, a = [hd, [sw * 1.2, 5.1, -3.1], [sw * .2, 2.4, -4.6], [0, .5, -3.4]], q = 1 - u; return [0, 1, 2].map(i => q ** 3 * a[0][i] + 3 * q * q * u * a[1][i] + 3 * q * u * u * a[2][i] + u ** 3 * a[3][i]); } const j = k - 14, a = PI + j * .3; return [sin(a) * (2.4 + sin(t * 3 - j * .5) * .16), .5 + sin(t * 3 - j * .7) * .12 + j * .022, cos(a) * 3.4]; };
    for (let k = 0; k < K; k++) { const p = P(k), n = P(k + 1), h = k > 0 && k < 7 ? [0, .9, 1.7, 2, 1.7, 1.2, .8][k] : 0, s = k < 14 ? .62 : .66 * (1 - (k - 14) / 40), st = Math.floor(k * .5 - t * 5) % 4; bar(n, p, s, st === 0 ? 0xeaff9a : st % 2 ? 0x2fae4a : 0x5ee05a); if (h) { box(p[0], p[1], p[2] - .08, h * (1 + B * .25), .5, .16, k === 3 ? 0xfff04a : 0x5ee05a, 0, -.35); } }
    box(hd[0], hd[1] + .05, hd[2] + .3, .95, .5, 1.15, 0x5ee05a, 0, .25); for (const s of [-1, 1]) { box(hd[0] + s * .36, hd[1] + .28, hd[2] + .55, .2, .2, .24, 0xfff04a); box(hd[0] + s * .24, hd[1] - .4, hd[2] + .7, .1, .45 + B * .3, .1, 0xffffff); }
    const l = .4 + .5 * Math.max(0, sin(t * 9)) + B * .6, m = [hd[0], hd[1] - .1, hd[2] + .9 + l]; bar([hd[0], hd[1] - .1, hd[2] + .8], m, .08, 0xff3a5a); for (const s of [-1, 1]) bar(m, [m[0] + s * .22, m[1], m[2] + .32], .07, 0xff3a5a);
  } },
  // oxido: tres engranajes que encajan, tuercas y humo
  oxido: { c: 0xd9782d, trail: 3, f(t, v, B, box, bar) {
    const gear = (x, y, z, r, n, a, c, c2) => { const P = (k, q = r) => [x + sin(a + k / n * TAU) * q, y + cos(a + k / n * TAU) * q, z]; for (let k = 0; k < n; k++) { bar(P(k), P(k + 1), r * .17, c); const p = P(k + .5, r * 1.14); box(...p, r * .24, r * .28, .42, c2, 0, 0, -(a + (k + .5) / n * TAU)); } for (let k = 0; k < 4; k++) bar(P(k * n / 4, r * .2), P(k * n / 4, r * .95), r * .12, c2); for (let k = 0; k < 6; k++) bar([x + sin(k / 6 * TAU - a) * r * .24, y + cos(k / 6 * TAU - a) * r * .24, z], [x + sin((k + 1) / 6 * TAU - a) * r * .24, y + cos((k + 1) / 6 * TAU - a) * r * .24, z], .12, 0xffe0a0); };
    const a = Math.floor(t * 4) * .16 + Math.min(1, fr(t * 4) * 3) * .16; gear(0, 4.5, -3.3, 1.8, 14, a, 0xd9782d, 0xffa04a); gear(-2.6, 5.9, -3.3, 1.05, 8, -a * 1.75 + .2, 0xb8c0cc, 0xd9782d); gear(2.6, 5.9, -3.3, 1.05, 8, -a * 1.75 - .2, 0xb8c0cc, 0xd9782d);
    for (let k = 0; k < 30; k++) { const u = fr(t * .75 + k / 30), x = (hash(k, 1) - .5) * 3.4, y = Math.abs(sin(u * PI * 2.5)) * (1 - u) * (2.2 + B * 3) + .15, s = .2 + hash(k, 2) * .3; box(x * (1 + u * 1.3), y, -2.4 - u * (2 + v * .17), s * 1.5, s * .4, s * 1.3, k % 3 ? 0xd9782d : 0xb8c0cc, t * 6 + k, t * 8 + k, k); }
    for (let k = 0; k < 16; k++) { const u = fr(t * .6 + k / 16), s = .25 + u * 1.1; box(.85 + sin(k * 2 + t) * .3 * u, 2.2 + u * 4, -.7 - u * (1 + v * .1), s, s, s, u < .2 ? 0xff8a2a : k % 2 ? 0x6a5a64 : 0x4a4250, k + u, k); }
    const q = Math.floor(t * 16); for (let k = 0; k < 14; k++) { const u = hash(q, k), sd = k % 2 ? 1 : -1; box(sd * (1.5 + u * 1.3), 5.6 - u * 1.6, -3.3 - hash(q, k + 5), .07, .07, .4 + B * .5, 0xfff0a0, k, k); }
  } },
  // ciclon: un tornado que nace por encima del techo
  ciclon: { c: 0xdff2ff, trail: 4, f(t, v, B, box) {
    for (let k = 0; k < 130; k++) { const h = Math.floor(k / 10), y = .25 + h * .55, m = h < 3 ? 2.9 : 2.1 + (h - 2) ** 1.25 * .17, r = m * (1 + B * .28), a = t * (6.4 - h * .28) + (k % 10) * TAU / 10 + h * .55, ox = sin(t * 1.7 + h * .35) * h * .07, oz = cos(t * 1.4 + h * .35) * h * .06; if (h === 1 || h === 2) continue; box(sin(a) * r + ox, y, cos(a) * (r + .95 - Math.min(h, 9) * .1) + oz, .1, .26, 1 + h * .11, k % 10 === 0 ? 0xff3a4a : k % 5 === 2 ? 0x8fd4ff : 0xffffff, a + PI / 2, 0, .16); }
    for (let k = 0; k < 34; k++) { const u = fr(t * .35 + hash(k)), a = t * 5 + hash(k, 1) * TAU + u * 9, r = 2.6 + u * 2.4 + B * 1.5, s = .14 + hash(k, 3) * .24; box(sin(a) * r, .2 + u * 7, cos(a) * r, s * 1.6, s * .4, s, k % 4 ? 0xffffff : 0xff3a4a, t * 6 + k, t * 5 + k); }
  } },
  // titan: dos puños que golpean el suelo: de ahí salen las ondas
  titan: { c: 0xffa21f, trail: 5, f(t, v, B, box, bar) {
    for (const sd of [-1, 1]) { const u = fr(t * .8 + (sd > 0 ? .5 : 0)), k = u < .6 ? sin(u / .6 * PI / 2) : u < .7 ? 1 - ((u - .6) / .1) ** 2 : 0, y = .75 + k * 2.7 * (1 - B * .2) + B * .5, x = sd * (3.35 + k * .3), z = .3, s = 1 + B * .22, c = 0xffa21f, b = (dx, dy, dz, w, h, l, col) => box(x + sd * dx * s, y + dy * s, z + dz * s, w * s, h * s, l * s, col);
      b(0, 0, 0, 1.35, 1.15, 1.35, c); for (let i = 0; i < 4; i++) b((i - 1.5) * .35, -.1, .82, .3, .85, .42, i % 2 ? 0xffd070 : 0xffa21f); b(-.8, .05, .35, .34, .42, .95, 0xffd070); b(0, .1, -.95, 1.5, 1.3, .4, 0xffffff); for (let i = 0; i < 4; i++) b(0, .15 + i * .16, -1.45 - i * .55, 1.15 - i * .1, 1.05 - i * .1, .48, i % 2 ? 0x3a3a4a : 0xffa21f);
      const e = fr(u - .7), g = .34 * (1 - e) * (1 - e); if (e < .75) for (let j = 0; j < 2; j++) { const r = .8 + e * (6 + j * 2.4) + j * .4, P = [[-r, -r], [r, -r], [r, r], [-r, r]]; for (let i = 0; i < 4; i++) bar([x + P[i][0], .16, z + P[i][1]], [x + P[(i + 1) % 4][0], .16, z + P[(i + 1) % 4][1]], g, j ? 0xffffff : 0xffa21f); }
      for (let i = 0; i < 16; i++) { const w = hash(i, sd + 3) * TAU, r = .7 + e * (2 + hash(i) * 2), q = .42 * (1 - e); box(x + sin(w) * r, .15 + sin(cl(e * 1.6) * PI) * (1.2 + hash(i, 2) * 1.6), z + cos(w) * r, q, q, q, i % 3 ? 0x8a8a96 : 0xffa21f, i, t * 5 + i); } }
    for (let k = 0; k < 4; k++) { const a = t * 3 + k * TAU / 4; bar([sin(a) * .5, 4.1, cos(a) * .5], [sin(a) * 4.4, 4.5, cos(a) * 4.4], .2, k % 2 ? 0xffd070 : 0xff8a00); }
  } },
  // menta: una flor abierta alrededor del coche y hojas que suben
  menta: { c: 0x4ff0a0, trail: 6, f(t, v, B, box) {
    const br = .5 + .5 * sin(t * 1.5); for (let j = 0; j < 3; j++) for (let k = 0; k < 10; k++) { const a = (k + j * .5) / 10 * TAU + t * (j % 2 ? -.22 : .22), o = [.25, .5, .8][j] - br * .22 - B * .32, L = [2.3, 2, 1.6][j] + B * .5; for (let i = 0; i < 4; i++) { const s = (i + .5) / 4, bend = o + s * .5, x = 2.15 - j * .12 + s * L * cos(bend), y = .15 + s * L * sin(bend), w = [.62, .85, .7, .32][i]; box(sin(a) * x, y, cos(a) * (x + .9), w, .07, L / 3.7, i === 3 ? 0xffffff : j === 1 ? 0xa8ffd4 : 0x4ff0a0, a, -bend); } }
    for (let k = 0; k < 60; k++) { const u = fr(t * .24 + k / 60), a = t * 1.8 + k * 2.4, r = 2 + sin(u * PI) * (1 + B * 2.2); box(sin(a) * r, .3 + u * 5.6, cos(a) * (r + .8), .46, .06, .24, k % 3 ? 0x4ff0a0 : 0xe8fff2, a, sin(t * 5 + k) * .8, cos(t * 4 + k) * .8); }
  } },
  // farol: coronas de farolillos y dos coches falsos de luz, uno a cada lado
  farol: { c: 0xff7a2a, trail: 3, f(t, v, B, box, bar, zig, X) {
    const L = (x, y, z, s, a, c) => { box(x, y, z, .62 * s, .56 * s, .62 * s, c, a); box(x, y, z, .74 * s, .18 * s, .74 * s, 0xffe89a, a); box(x, y + .37 * s, z, .34 * s, .16 * s, .34 * s, 0xffffff, a); box(x, y - .52 * s, z, .08 * s, .42 * s, .08 * s, 0xff3a2a, a); };
    for (let j = 0; j < 2; j++) { const n = j ? 7 : 9, P = k => { const a = t * (j ? -.7 : .8) + k / n * TAU, r = j ? 2 : 3; return [sin(a) * r, (j ? 4.1 : 2.3) + sin(t * 2 + (k % n) * 1.7) * .28 + B * (.4 + j * .6), cos(a) * (r + .8), a]; }; for (let k = 0; k < n; k++) { const p = P(k), q = P(k + 1); L(p[0], p[1], p[2], j ? .85 : 1.05, p[3], k % 2 ? 0xff4a2a : 0xffa02a); const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + .15, (p[2] + q[2]) / 2]; bar([p[0], p[1] + .5, p[2]], m, .05, 0xffe89a); bar(m, [q[0], q[1] + .5, q[2]], .05, 0xffe89a); } }
    const on = hash(Math.floor(t * 9)) > .12 || B > .1; if (on) { const y = 5.9 + sin(t * 1.6) * .15, a = t * .7, s = 1 + B * .35; for (const [h, w, l, c] of [[0, 1.7, .75, 0xff7a2a], [.55, 1.35, .3, 0xff4a2a], [-.55, 1.35, .3, 0xff4a2a], [.82, .7, .2, 0xffe89a], [-.82, .7, .2, 0xffe89a], [0, .9, 1, 0xffffff], [-1.3, .16, .8, 0xff3a2a]]) box(0, y + h * s, 0, w * s, l * s, w * s, c, a); }
    for (let k = 0; k < 24; k++) { const u = fr(t * .3 + hash(k)), s = .16 * (1 - u) + .05; box((hash(k, 1) - .5) * 8, u * 6.5, (hash(k, 2) - .5) * 9, s, s, s, 0xffc04a, t + k); }
    X.decoy = 4.2 + sin(t * 1.3) * .7 + B * 1.2; 
  } },
  // turbina: tres aros de álabes con el coche en el hueco, y el chorro
  turbina: { c: 0x4a8cff, trail: 2, f(t, v, B, box, bar) {
    const Y = 1.3; [[2.9, 16, -2.3, 5], [2.6, 13, -3.1, -7], [2.3, 10, -3.9, 9]].forEach(([r, n, z, w], j) => { for (let k = 0; k < n; k++) { const a = t * w + k / n * TAU; if (cos(a) > -.5) box(sin(a) * r * .87, Y + cos(a) * r * .87, z, .2 + .05 * r, r * .26, .3, k % 3 ? [0xdfe8f4, 0x8fd4ff, 0xffffff][j] : 0x4a8cff, 0, 0, -a); } const m = 14; for (let k = 0; k < m; k++) { const p = i => [sin(i / m * TAU) * r * 1.08, Math.max(.12, Y + cos(i / m * TAU) * r * 1.08), z]; bar(p(k), p(k + 1), .1, j ? 0x4a8cff : 0xffffff); } });
    for (let k = 0; k < 34; k++) { const u = fr(t * 2.4 + k / 34), s = (1 - u) * (.62 + B * .4) + .06; box(sin(k * 9) * .16 * (1 + u), .85 + cos(k * 7) * .16 * (1 + u), -3 - u * (3 + v * .2 + B * 5), s, s, .8, u < .18 ? 0xffffff : u < .5 ? 0x8fd4ff : u < .78 ? 0x4a8cff : 0xff8a2a, 0, 0, t * 4 + k); }
    for (let k = 0; k < 5; k++) { const z = -4 - k * 1.45 - B * k * .5, r = (.62 - k * .08) * (1 + .15 * sin(t * 40 + k)), P = [[0, .85 + r, z], [r, .85, z], [0, .85 - r, z], [-r, .85, z]]; for (let i = 0; i < 4; i++) bar(P[i], P[(i + 1) % 4], .09, k % 2 ? 0xff8a2a : 0xffffff); }
    for (let j = 0; j < 3; j++) { const u = fr((1 - B) * 1.2 - j * .13), on = B > .02 ? B : 0; if (!on) continue; const r = .6 + u * 5, z = 3.2 - u * 7.5; for (let k = 0; k < 18; k++) { const p = i => [sin(i / 18 * TAU) * r, Math.max(.1, 1 + cos(i / 18 * TAU) * r), z]; bar(p(k), p(k + 1), .16 * (1 - u), j ? 0x8fd4ff : 0xffffff); } }
  } },
  // helice: un biplano de luz montado sobre el coche
  helice: { c: 0xd8f05a, trail: 1, f(t, v, B, box, bar) {
    const lift = sin(t * 1.8) * .12 + B * 1.1, bank = sin(t * 1.3) * .12, W = (x, y, z, w, h, l, c, rx = 0) => box(x, y + x * bank + lift, z, w, h, l, c, 0, rx, bank);
    for (let k = -5; k <= 5; k++) W(k * .82, 3.35, .2 - Math.abs(k) * .05, .76, .1, 1.5, Math.abs(k) === 4 ? 0xff3a4a : k % 2 ? 0xffffff : 0xd8f05a);
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) W(s * (1.7 + k * .82), .75, .2, .76, .1, 1.3, k === 2 ? 0xff3a4a : k % 2 ? 0xffffff : 0xd8f05a); for (const x of [1.7, 3.3]) for (const z of [-.35, .75]) bar([s * x, .8 + s * x * bank + lift, z], [s * x, 3.3 + s * x * bank + lift, z], .08, 0xffffff); bar([s * 1.7, .8 + lift + s * 1.7 * bank, .2], [s * 3.3, 3.3 + lift + s * 3.3 * bank, .2], .05, 0xd8f05a); bar([s * 3.3, .8 + lift + s * 3.3 * bank, .2], [s * 1.7, 3.3 + lift + s * 1.7 * bank, .2], .05, 0xd8f05a);
      W(s * .85, 1.75, -3.3, 1.5, .1, .85, s > 0 ? 0xffffff : 0xd8f05a); W(s * 4.6, 3.35, .2, .12, .5, 1.2, 0xffffff); }
    W(0, 2.45, -3.45, .1, 1.4, .95, 0xff3a4a);
    const R = 2.15 + B * .5; for (let k = 0; k < 3; k++) { const a = t * 12 + k / 3 * TAU; for (const [r, l, c] of [[.4, .8, 0xffffff], [.75, .5, 0xffffff], [.95, .25, 0xff3a4a]]) box(sin(a) * r * R, Math.max(.1, 1.5 + cos(a) * r * R * .92), 3.1, .34, l * R * .5, .12, c, 0, 0, -a); } for (let k = 0; k < 20; k++) { const p = i => [sin(i / 20 * TAU) * R * 1.07, Math.max(.12, 1.5 + cos(i / 20 * TAU) * R), 3.1]; if ((k + Math.floor(t * 20)) % 5) bar(p(k), p(k + 1), .07, 0xd8f05a); } box(0, 1.5, 3.15, .55, .55, .6, 0xf2c230, 0, 0, t * 6);
    for (let k = 0; k < 44; k++) { const u = (k >> 1) / 22, a = u * 9 - t * 7 + (k % 2) * PI, r = 1.7 + u * .9 + B * .8, s = .28 * (1 - u) + .07; box(sin(a) * r, Math.max(.1, 1.7 + cos(a) * r * .85), 2.6 - u * (9 + v * .08), s, s, .6, k % 2 ? 0xffffff : 0xd8f05a); }
  } },
  // iman: un imán de dos polos, sus líneas de campo y chatarra
  iman: { c: 0xa06aff, trail: 5, f(t, v, B, box, bar) {
    const y = 4.9 + sin(t * 2.4) * .18 - B * .5, a = t * 1.1, cs = cos(a), sn = sin(a), s = 1.15 + B * .3, P = (x, h) => [x * s * cs, y + h * s, -x * s * sn], fl = B > .1 && hash(Math.floor(t * 14)) > .5, rd = fl ? 0x4a8cff : 0xff1f3d, bl = fl ? 0xff1f3d : 0x4a8cff;
    for (let k = 0; k < 9; k++) { const p = i => P(cos(i / 9 * PI) * .85, .35 + sin(i / 9 * PI) * .85); bar(p(k), p(k + 1), .5 * s, k < 4.5 ? rd : bl); } for (const d of [-1, 1]) { bar(P(d * .85, .35), P(d * .85, -.35), .5 * s, d > 0 ? rd : bl); bar(P(d * .85, -.4), P(d * .85, -.8), .52 * s, 0xffffff); }
    for (let k = 0; k < 7; k++) { const f = (k - 3) * .5 + sin(t * .8) * .15, L = 5 + B * 1.4, p = i => { const h = .3 + i / 14 * 2.54, r = L * sin(h) ** 2; return [r * sin(h) * sin(f), Math.max(.12, .9 + r * sin(h) * cos(f) * .78), r * cos(h) * 1.5]; }; for (let i = 0; i < 14; i++) { const m = p(i + .5); if (Math.abs(m[0]) < 1.2 && m[1] < 1.7 && Math.abs(m[2]) < 2.7) continue; const on = (i + Math.floor(t * 16) + k * 2) % 5; bar(p(i), p(i + 1), on === 0 ? .17 : .06, on === 0 ? 0xffffff : i < 7 ? 0xff4a7a : 0x6a8aff); } }
    for (let k = 0; k < 60; k++) { const u = fr(t * (.5 + hash(k) * .3) + hash(k, 1)), b = hash(k, 2) * TAU + u * 2.4, r = 1.4 + (1 - u) * (4.2 + B * 1.5), q = (.18 + hash(k, 3) * .28) * Math.min(1, u * 6); box(sin(b) * r, .3 + hash(k, 4) * 2.4 + u * u * .6, cos(b) * (r + .9), q * 1.8, q * .55, q, k % 3 ? 0xb8c0cc : 0xc8a0ff, t * 5 + k, t * 4 + k); }
  } },
  // cero: tres ceros en giroscopio alrededor del agujero negro (cero-hole.js)
  cero: { c: 0xffffff, trail: 2, f(t, v, B, box, bar, zig, X) {
    const W = X.inv ? 0x15151c : 0xffffff, K = X.inv ? 0xffffff : 0x15151c, [, Y, Z] = HOLE;   // en el universo en negativo, el cero también se invierte
    for (let j = 0; j < 3; j++) { const n = 24, w = t * .8 + (sin(t * [.5, .7, .4][j] + j) * 1.3 + j * 1.05) * (1 - B) ** 4, ti = [0, .28, -.28][j] * (1 - B), R = [1, 1.14, 1.27][j] + B * (.05 + j * .1), pt = (a, r) => { const x = sin(a) * 1.95 * r, y0 = cos(a) * 2.45 * r, z = y0 * sin(ti); return [x * cos(w) + z * sin(w), Y + y0 * cos(ti), Z - x * sin(w) + z * cos(w)]; };
      for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1.04) / n * TAU; if (hash(Math.floor(t * 8), k + j * 40) < .04) continue; bar(pt(a, R), pt(b, R), [.32, .14, .08][j], j === 1 ? K : W); if (!j) bar(pt(a, R * 1.08), pt(b, R * 1.08), .1, K); } }
  } },
};
