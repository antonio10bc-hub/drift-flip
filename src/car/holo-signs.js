// Drift Flip · Las 20 proyecciones libres del taller (DISENO.md §17.13), con las mismas cajas y barras que las firmas de los jefes (src/rivals/rival-signs.js).
// c: color · trail: estela · floor: dibujo del suelo, de los de los jefes (DF en src/rivals/rival-fx.js) · f(t, v, B, box, bar, zig, X)
// En el sistema del coche: x izquierda, y arriba, z delante. Lo grande va por encima del techo o a los lados: por detrás está la cámara.
import { TAU } from '../core/math.js';
import { hash } from '../rivals/rival-signs.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, fr = v => v - Math.floor(v), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = u => u * u * (3 - 2 * u);
// un objeto que gira sobre sí mismo en (ox, oy, oz): b, cajas · p, un punto suyo en el sistema del coche
const spin = (box, w, ox, oy, oz, s = 1) => { const C = cos(w), S = sin(w), p = (x, y, z = 0) => [ox + (x * C + z * S) * s, oy + y * s, oz + (z * C - x * S) * s]; return { p, b: (x, y, z, a, h, l, c, rx = 0, rz = 0, ry = 0) => box(...p(x, y, z), a * s, h * s, l * s, c, w + ry, rx, rz) }; };
// un dibujo de cuadros: filas de letras, y el color de cada letra
const sprite = (rows, pal, g, put) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (pal[r[i]] !== undefined) put((i - (r.length - 1) / 2) * g, ((rows.length - 1) / 2 - j) * g, pal[r[i]], r[i]); });
// un pez: recorre camino(s) hacia atrás desde la cabeza
const WING = ['.aab....', 'aabbb...', 'abwbbb..', 'abbbbbb.', '.abbbbbb', '..aabbbb', '....abbb', '..aabbb.', '.abwbb..', '.abbb...', '..aa....'];
const HEART = ['.rr...rr.', 'rwrr.rrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'];
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };

export const HOLO = {
  // dragón oriental que vuela en ocho alrededor y por encima del coche
  dragon: { c: 0xff3a2a, trail: 3, floor: 2, f(t, v, B, box, bar) {
    const P = s => { const a = t * 1.25 - s * .115, r = 3.1 + .5 * sin(a * 2) + B * .6; return [sin(a) * r, 3.7 + sin(a * 2 + .6) * 1.7 + sin(s * .5 - t * 5) * .12, cos(a) * (r + .7)]; }, K = 38;
    for (let k = K; k > 0; k--) { const p = P(k), n = P(k - 1), s = .66 * (1 - (k / K) ** 2 * .8), g = Math.floor(k - t * 6) % 4 === 0; bar(p, n, s, g ? 0xffd23a : k % 2 ? 0xff3a2a : 0xd01a3a); box(p[0], p[1] + s * .68, p[2], .12, s * .6, s * .5, 0xffd23a, Math.atan2(n[0] - p[0], n[2] - p[2]), -.4);
      if (k === 8 || k === 22) for (const q of [-1, 1]) { const w = Math.atan2(n[0] - p[0], n[2] - p[2]); bar(p, [p[0] + q * cos(w) * .75, p[1] - .55, p[2] - q * sin(w) * .75], .17, 0xffd23a); } }
    const h = P(0), n = P(-1), w = Math.atan2(n[0] - h[0], n[2] - h[2]), j = .1 + .25 * abs(sin(t * 3)) + B * .3, D = spin(box, w, ...h, 1.15);
    D.b(0, .1, .3, .82, .5, .8, 0xff3a2a); D.b(0, .06, .95, .56, .3, .6, 0xff5a3a); D.b(0, -.2 - j * .3, .85, .5, .14, .8, 0xd01a3a, j); D.b(0, .28, 1.2, .5, .14, .16, 0xffd23a);
    for (const q of [-1, 1]) { D.b(q * .3, .42, .5, .2, .2, .2, 0xffffff); bar(D.p(q * .26, .35, .1), D.p(q * .5, 1.05, -.6), .13, 0xffd23a); bar(D.p(q * .4, .75, -.25), D.p(q * .75, .95, -.3), .1, 0xffd23a); bar(D.p(q * .3, .05, 1.2), D.p(q * (1 + .2 * sin(t * 4)), .3 + .2 * sin(t * 5), .5), .07, 0xffd23a); D.b(q * .48, .05, -.15, .3, .5, .6, 0xffa51f); }
    for (let k = 0; k < 12; k++) { const u = fr(t * 1.8 + k / 12), s = (.12 + u * .42) * (1 + B); D.b((hash(k) - .5) * u, -.05 + (hash(k, 1) - .5) * u, 1.3 + u * (1.4 + B * 2), s, s, s, u < .3 ? 0xffffff : u < .6 ? 0xffd23a : 0xff5a1f, k, t * 6); }
  } },
  // ángel: alas de plumas blancas y aureola
  angel: { c: 0xfff0b8, trail: 2, floor: 11, f(t, v, B, box, bar) {
    const fl = sin(t * 2.2) * .22 + B * .5;
    for (const q of [-1, 1]) { const S = i => { const s = i / 9; return [q * (.95 + s * 3.5), 1.5 + sin(s * 2.2) * (2.1 + fl) + s * fl * 1.3, -.5 - s * .9]; };
      for (let i = 0; i < 9; i++) { bar(S(i), S(i + 1), .34 - i * .02, 0xffffff); for (let r = 0; r < 3; r++) { const p = S(i + .5), L = [.7, 1.25, 1.75][r] * (.7 + .5 * sin((i + 1) / 10 * PI)) , a = q * (.12 + i * .1 + fl * .25); box(p[0] + q * sin(abs(a)) * L * .55, p[1] - cos(a) * L * .55, p[2] - .1 - r * .14, .4 - r * .03, L, .07, r === 0 ? 0xffffff : r === 1 ? 0xfff0b8 : 0xbfe4ff, 0, 0, a); } } }
    const y = 3.55 + sin(t * 1.8) * .1; for (let k = 0; k < 18; k++) { const p = i => { const a = i / 18 * TAU + t * .6; return [sin(a) * (1.05 + B * .3), y + sin(a) * .1, cos(a) * (1.05 + B * .3) + .1]; }; bar(p(k), p(k + 1), .17, k % 3 ? 0xffd23a : 0xffffff); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU - t * .4, l = 1.45 + .15 * sin(t * 4 + k) + B * .6; bar([sin(a) * 1.3, y, cos(a) * 1.3], [sin(a) * l * 1.2, y, cos(a) * l * 1.2], .06, 0xfff0b8); }
    for (let k = 0; k < 26; k++) { const u = fr(t * .16 + hash(k)), sw = sin(t * 2 + k) * .4; box((hash(k, 1) - .5) * 9 + sw, 5.6 - u * 5.4, (hash(k, 2) - .5) * 8, .15, .05, .42, k % 3 ? 0xffffff : 0xfff0b8, k, sw, sw); }
  } },
  // corona de rey y lluvia de monedas
  corona: { c: 0xffc82a, trail: 2, floor: 0, f(t, v, B, box, bar) {
    const y = 3.9 + sin(t * 1.7) * .15, w = t * .7, R = 1.7 + B * .35, at = (a, r, h) => [sin(a + w) * r, y + h, cos(a + w) * r];
    for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; bar(at(a, R, 0), at(a + TAU / 20, R, 0), .34, 0xffc82a); bar(at(a, R * 1.03, .5), at(a + TAU / 20, R * 1.03, .5), .14, 0xfff0a0); box(...at(a + .15, R * 1.02, .26), .5, .36, .12, 0xffa51f, a + w + .15); }
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, H = k % 2 ? 1.15 : 1.85; for (let i = 0; i < 4; i++) box(...at(a, R * (1.05 + i * .05), .6 + i * H * .24), .72 - i * .17, H * .27, .16, i % 2 ? 0xffe070 : 0xffc82a, a + w); const g = .28 + .06 * sin(t * 5 + k); box(...at(a, R * 1.24, .7 + H), g, g, g, [0xff3a5a, 0x4ad8ff, 0x5ef08a][k % 3], t * 2, t); box(...at(a, R * 1.12, 0), .24, .24, .2, [0x4ad8ff, 0xff3a5a][k % 2], a + w, 0, PI / 4); }
    for (let k = 0; k < 34; k++) { const u = fr(t * (.4 + hash(k) * .2) + hash(k, 1)), a = hash(k, 2) * TAU, r = 2 + hash(k, 3) * 2 + B; box(sin(a) * r, 5 * (1 - u * u) + .15, cos(a) * (r + .8), .42, .42, .09, k % 4 ? 0xffc82a : 0xffffff, t * 7 + k); }
  } },
  // tiburón que da vueltas al coche, con su aleta y el agua
  tiburon: { c: 0x3aa8ff, trail: 4, floor: 3, f(t, v, B, box, bar) {
    const leap = B > .02 ? sin(cl(1 - B) * PI) * 1.8 : 0, P = s => { const a = t * 1.35 - s * .15, r = 3.2; return [sin(a) * r, 1.75 + sin(t * 1.5 - s * .2) * .35 + leap, cos(a) * (r + 1)]; }, W = [.5, .85, 1.1, 1.25, 1.28, 1.2, 1.02, .8, .58, .38, .24];
    for (let i = 0; i < 11; i++) { const p = P(i), n = P(i - 1), w = Math.atan2(n[0] - p[0], n[2] - p[2]), sw = sin(t * 6 - i * .6) * .03 * i, x = p[0] + cos(w) * sw, z = p[2] - sin(w) * sw, s = W[i]; box(x, p[1] + s * .12, z, s * .82, s * .62, .62, i % 2 ? 0x3aa8ff : 0x2a88e8, w); box(x, p[1] - s * .3, z, s * .66, s * .28, .6, 0xffffff, w);
      const D = spin(box, w, x, p[1], z); if (i === 4) for (let k = 0; k < 4; k++) D.b(0, .75 + k * .27, .1 - k * .2, .14, .3, .8 - k * .18, 0x3aa8ff); if (i === 3) for (const q of [-1, 1]) for (let k = 0; k < 3; k++) D.b(q * (.7 + k * .32), -.2 - k * .13, -k * .18, .36, .1, .62 - k * .14, 0x2a88e8, 0, -q * .35); if (i === 10) for (const q of [1, -1]) for (let k = 0; k < 3; k++) D.b(0, q * (.2 + k * .3), -.1 - k * .22, .12, .34, .5 - k * .1, 0x3aa8ff);
      if (i === 0) { for (const q of [-1, 1]) D.b(q * .33, .12, .05, .1, .15, .15, 0x0a1a3a); for (let k = 0; k < 5; k++) D.b((k - 2) * .13, -.12, .34, .08, .15, .06, 0xffffff); } if (i === 2) for (const q of [-1, 1]) for (let k = 0; k < 3; k++) D.b(q * .5, 0, .15 - k * .16, .05, .4, .06, 0xbfe8ff); }
    for (let j = 0; j < 30; j++) { const a = j / 30 * TAU, w = sin(j * 1.3 + t * 3) * .14, r = 3.2; box(sin(a) * r, .32 + w, cos(a) * (r + 1), .75, .16, .4, j % 3 ? 0x5ac8ff : 0xffffff, a); }
    for (let k = 0; k < 34; k++) { const u = fr(t * .8 + hash(k)), p = P(hash(k, 1) * 11), s = .2 * (1 - u) + .05; box(p[0] + (hash(k, 2) - .5) * 2, .3 + sin(u * PI) * (1 + B * 2.5) + hash(k, 3) * .4, p[2] + (hash(k, 4) - .5) * 2, s, s, s, k % 2 ? 0xffffff : 0x9be0ff, k, t * 4); }
  } },
  // sistema solar
  planetas: { c: 0x8a7aff, trail: 1, floor: 13, f(t, v, B, box, bar) {
    const Y = 4.3, ball = (x, y, z, r, c, c2, w, n = 3) => { for (let i = -n; i <= n; i++) { const h = i / (n + .5), q = Math.sqrt(1 - h * h) * r * 2; box(x, y + h * r, z, q * .86, r * 2 / (2 * n + 1), q * .86, i % 2 ? c2 : c, w); box(x, y + h * r, z, q * .86, r * 1.9 / (2 * n + 1), q * .86, i % 2 ? c2 : c, w + PI / 4); } };
    ball(0, Y, 0, .8 + B * .3 + .03 * sin(t * 5), 0xffd23a, 0xff9a1f, t * .5); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + t * .5, l = 1.35 + .2 * sin(t * 6 + k * 2) + B * .7; bar([sin(a), Y, cos(a)], [sin(a) * l, Y, cos(a) * l], .11, 0xffe89a); }
    [[1.75, .24, 0xc8a080, 0xa87a5a, 2.1], [2.45, .36, 0x4ab8ff, 0x5ef08a, 1.5], [3.2, .3, 0xff6a3a, 0xd04a2a, 1.1], [4.15, .55, 0xffd0a0, 0xd89a6a, .72]].forEach(([r, s, c, c2, w], i) => { r *= 1 + B * .12; const ti = .16 + i * .07, q = a => [sin(a) * r, Y + cos(a + i) * r * ti, cos(a) * r]; for (let k = 0; k < 24; k++) if (k % 2) bar(q(k / 24 * TAU), q((k + 1) / 24 * TAU), .035, 0x8a9aff); const p = q(t * w + i * 2);
      ball(...p, s, c, c2, t * 2, 2); if (i === 3) for (let k = 0; k < 16; k++) { const g = m => { const a = m / 16 * TAU; return [p[0] + sin(a) * 1, p[1] + sin(a) * .32, p[2] + cos(a) * 1]; }; bar(g(k), g(k + 1), .1, k % 2 ? 0xfff0c8 : 0xc8a0ff); } if (i === 1) box(p[0] + sin(t * 5) * .7, p[1] + .12, p[2] + cos(t * 5) * .7, .15, .15, .15, 0xffffff, t); });
    for (let k = 0; k < 30; k++) { const s = (.05 + hash(k, 3) * .1) * (.5 + .5 * sin(t * 5 + k * 3)) + .02; box((hash(k) - .5) * 9, 1.9 + hash(k, 1) * 5, (hash(k, 2) - .5) * 9, s, s, s, k % 3 ? 0xffffff : 0xc8a0ff); }
    const u = fr(t * .3); if (u < .4) for (let k = 0; k < 7; k++) { const q = u * 2.5 - k * .04; box(5 - q * 10, 6.6 - q * 2.2, 2 - q * 3, .24 - k * .03, .24 - k * .03, .24 - k * .03, k ? 0x9be0ff : 0xffffff, t * 4); }
  } },
  // samurái: el casco y dos katanas que se cruzan
  samurai: { c: 0xff2a4a, trail: 1, floor: 9, f(t, v, B, box, bar) {
    const Y = 3.9 + sin(t * 1.5) * .12, D = spin(box, sin(t * .6) * .35, 0, Y, -.2, 1.15);
    for (let j = 0; j < 6; j++) { const r = 1.05 * cos(j / 6 * 1.35), h = .3 + j * .19; for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; D.b(sin(a) * r * .85, h, cos(a) * r * .85, r * .72, .2, .16, k % 2 ? 0x3a3a5a : 0xff2a4a, 0, 0, a); } }
    for (let j = 0; j < 4; j++) for (let k = 0; k < 9; k++) { const a = PI + (k - 4) * .42, r = 1.15 + j * .17; D.b(sin(a) * r, .1 - j * .23, cos(a) * r, .56 + j * .05, .2, .1, j % 2 ? 0xff2a4a : 0xffd23a, .4, 0, a); }
    D.b(0, .25, 1.12, 1.6, .15, .45, 0xffd23a, .3); for (const q of [-1, 1]) { const H = i => { const s = i / 6; return D.p(q * (.15 + sin(s * 1.9) * 1.25), .55 + s * 1.9, 1.05 - s * .1); }; for (let i = 0; i < 6; i++) bar(H(i), H(i + 1), .3 - i * .035, i > 4 ? 0xffffff : 0xffd23a); D.b(q * .3, -.12, 1.02, .3, .1 + B * .08, .1, 0xffffff, 0, q * .25); }
    D.b(0, .62, 1.12, .42, .42, .12, 0xff2a4a); D.b(0, .62, 1.18, .2, .2, .1, 0xffffff); D.b(0, -.55, .95, 1.05, .4, .3, 0x3a3a5a); for (let k = 0; k < 5; k++) D.b((k - 2) * .18, -.5, 1.12, .1, .18, .05, 0xffffff);
    const cut = ease(cl(1 - B * 1.4)); for (const q of [-1, 1]) { const a = q * (.85 - (1 - cut) * 1.5 + sin(t * 1.5) * .04), g = l => [q * -1.7 + sin(a) * l, 1.8 + cos(a) * l, -1.75 - q * .1]; bar(g(-.75), g(0), .19, 0x3a3a5a); for (let i = 0; i < 3; i++) box(...g(-.6 + i * .22), .23, .07, .23, 0xffd23a, 0, 0, -a); box(...g(.06), .6, .1, .5, 0xffd23a, 0, 0, -a); for (let i = 0; i < 6; i++) bar(g(.1 + i * .68), g(.78 + i * .68), .2 - (i === 5 ? .09 : 0), i % 2 ? 0xffffff : 0xcfe4ff); const u = fr(t * .5 + q * .2); box(...g(.2 + u * 3.9), .3, .3, .3, 0xffffff, 0, 0, t * 4); }
    for (let k = 0; k < 24; k++) { const u = fr(t * .22 + hash(k)); box((hash(k, 1) - .5) * 9 - u * 2, 6 - u * 5.8, (hash(k, 2) - .5) * 8, .26, .05, .16, k % 3 ? 0xff2a4a : 0xffa0b0, k + t, sin(t * 3 + k)); }
  } },
  // mariposa de cuadros que bate las alas sobre el techo
  mariposa: { c: 0x5ad0ff, trail: 6, floor: 10, f(t, v, B, box, bar) {
    const y = 3.9 + sin(t * 2) * .3 + B * .6, fl = .28 + .62 * (.5 + .5 * sin(t * (5 + B * 6))), g = .37, C = { a: 0x1a4ad0, b: Math.floor(t * 2) % 2 ? 0x5ad0ff : 0x7ae0ff, w: 0xffffff };
    for (const q of [-1, 1]) WING.forEach((r, j) => { for (let i = 0; i < 8; i++) { const c = C[r[i]]; if (c === undefined) continue; const d = (8 - i) * g; box(q * (.12 + d * cos(fl)), y + d * sin(fl), 1.4 - j * g + .4, .35, .07, .35, c, 0, 0, q * fl); } });
    for (let k = 0; k < 7; k++) box(0, y - .02, 1.5 - k * .42, .26 - k * .015, .26, .4, k % 2 ? 0x1a4ad0 : 0xffffff); for (const q of [-1, 1]) { bar([q * .06, y + .1, 1.7], [q * .5, y + .65, 2.4], .06, 0xffffff); box(q * .5, y + .65, 2.4, .16, .16, .16, 0xff7ad0); }
    for (let m = 0; m < 6; m++) { const a = t * .9 + m * TAU / 6, r = 3 + sin(t + m * 2) * .4 + B, f = .3 + .7 * abs(sin(t * 9 + m)), p = [sin(a) * r, 1.6 + sin(t * 1.7 + m * 1.9) * .9, cos(a) * (r + .8)], c = [0xff7ad0, 0xffe34d, 0x7affb0][m % 3], w = a + PI / 2, D = spin(box, w, ...p); D.b(0, 0, 0, .08, .08, .4, 0xffffff); for (const q of [-1, 1]) { D.b(q * .2 * cos(f), .2 * sin(f), .08, .34, .05, .34, c, 0, q * f); D.b(q * .16 * cos(f), .16 * sin(f), -.2, .24, .05, .22, 0xffffff, 0, q * f); } }
    for (let k = 0; k < 32; k++) { const u = fr(t * .5 + hash(k)), s = .13 * (1 - u) + .03; box((hash(k, 1) - .5) * 5, y - u * 3, -.5 + (hash(k, 2) - .5) * 4, s, s, s, k % 2 ? 0x9be8ff : 0xff9ae0, k + t); }
  } },
  // corazón que late, con pequeños que suben
  corazon: { c: 0xff3a7a, trail: 6, floor: 11, f(t, v, B, box, bar) {
    const u = fr(t * 1.15), bt = Math.max(0, 1 - u * 5) + .6 * Math.max(0, 1 - abs(u - .25) * 9), s = 1 + bt * .1 + B * .3, w = .25 + sin(t * .8) * .4, D = spin(box, w, 0, 4.7, -.2, s);
    for (const [z, k] of [[0, 1], [.3, .8], [-.3, .8]]) sprite(HEART, { r: z ? 0xff6a9a : 0xff2a6a, w: 0xffffff }, .37, (x, y, c) => D.b(x * k, y * k, z, .35 * k, .35 * k, .29, c));
    for (let j = 0; j < 2; j++) { const e = fr(u + j * .25), r = 1.9 + e * 1.8; for (let k = 0; k < 14; k++) { const h = i => { const a = i / 14 * TAU, x = sin(a) ** 3, y = (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16; return D.p(x * r, y * r, 0); }; bar(h(k), h(k + 1), .11 * (1 - e), j ? 0xffffff : 0xff3a7a); } }
    for (let k = 0; k < 14; k++) { const q = fr(t * .26 + hash(k)), a = hash(k, 1) * TAU, r = 2.3 + hash(k, 2) * 1.5, z = (.16 + hash(k, 3) * .16) * sin(Math.min(1, q * 1.1) * PI) * (1 + B), x0 = sin(a) * r + sin(t * 2 + k) * .25, y0 = .5 + q * 4.6, z0 = cos(a) * (r + .8), c = k % 3 ? 0xff6aa0 : 0xffffff; box(x0 - z * .5, y0 + z * .5, z0, z * 1.1, z * 1.1, z, c, 0, 0, PI / 4); box(x0 + z * .5, y0 + z * .5, z0, z * 1.1, z * 1.1, z, c, 0, 0, PI / 4); box(x0, y0, z0, z * 1.42, z * 1.42, z, c, 0, 0, PI / 4); }
  } },
  // dos dados que ruedan por el aire
  dados: { c: 0xff3a4a, trail: 5, floor: 5, f(t, v, B, box, bar) {
    for (const q of [-1, 1]) { const n = Math.floor(t / 1.6 + (q > 0 ? .5 : 0)), u = fr(t / 1.6 + (q > 0 ? .5 : 0)), r = ease(cl(u * 2)), hop = sin(cl(u * 2) * PI) * 1.1, w = (n + r) * PI / 2, y = 3.35 + hop + B * .8, x = q * 1.75, z = q * .4, s = .85 + B * .15, ax = n % 2, rx = ax ? r * PI / 2 : 0, rz = ax ? 0 : r * PI / 2, c0 = q > 0 ? 0xff3a4a : 0x2a2a3a;
      // giro del dado: primero la vuelta en el aire y luego un poco de escorzo
      const R = (a, b, c) => { let [X, Y, Z] = [a * cos(rz) - b * sin(rz), a * sin(rz) + b * cos(rz), c]; [Y, Z] = [Y * cos(rx) - Z * sin(rx), Y * sin(rx) + Z * cos(rx)]; const g = .5 + t * .3; return [x + (X * cos(g) + Z * sin(g)) * s, y + Y * s, z + (Z * cos(g) - X * sin(g)) * s]; }, g = .5 + t * .3;
      box(x, y, z, 1.72 * s, 1.72 * s, 1.72 * s, c0, g, rx, rz); for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) for (const i of [-1, 1]) for (const j of [-1, 1]) { const A = [0, 0, 0], E = [0, 0, 0], k = 3 - a - b; A[a] = E[a] = i; A[b] = E[b] = j; A[k] = -1; E[k] = 1; bar(R(...A.map(e => e * .9)), R(...E.map(e => e * .9)), .1, 0xffffff); }
      const f = (hash(n, q + 2) * 6 | 0) + 1; [[f, 1, 1], [7 - f, 1, -1], [f % 6 + 1, 2, 1], [6 - f % 6, 2, -1], [(f + 2) % 6 + 1, 0, 1], [6 - (f + 2) % 6, 0, -1]].forEach(([v, k, d]) => { for (const [a, b] of PIPS[v]) { const P = [0, 0, 0]; P[k] = d * .93; P[(k + 1) % 3] = a * .46; P[(k + 2) % 3] = b * .46; box(...R(...P), .3, .3, .3, 0xffffff, g, rx, rz); } }); }
    for (let k = 0; k < 26; k++) { const a = k / 26 * TAU - t * .8, on = (k + Math.floor(t * 8)) % 4 === 0, s = on ? .42 : .24; box(sin(a) * 3.4, .6 + (k % 2) * .22, cos(a) * 4.2, s, s, s, on ? 0xffe34d : k % 2 ? 0xff3a4a : 0xffffff, a); }
  } },
  // calavera que castañetea, con fuego azul en los ojos
  calavera: { c: 0x7af0ff, trail: 3, floor: 6, f(t, v, B, box, bar) {
    const j = abs(sin(t * 7)) * .16 * (Math.floor(t) % 3 ? 1 : 0) + B * .55, w = sin(t * .9) * .5, D = spin(box, w, 0, 4.6 + sin(t * 1.6) * .12, -.1, 1.12), W = 0xf4f8ff, G = 0xb8d4f0;
    const R = [[1.3, .5, 1.3], [1.75, 1.05, 1.75], [1.95, 1.35, 1.95], [2, 1.5, 2], [1.9, 1.55, 1.9]]; R.forEach(([a, , l], i) => { const y = 1.45 - i * .3; for (const q of [-1, 1]) { D.b(q * a / 2, y, 0, .22, .28, l * .85, i % 2 ? G : W); D.b(q * a * .25, y, -l * .45, a * .5, .28, .2, i % 2 ? G : W); if (i < 3) D.b(q * a * .25, y, l * .45, a * .5, .28, .2, W); } }); D.b(0, 1.68, 0, 1.2, .2, 1.2, W);
    D.b(0, .22, .86, .34, .75, .2, W); for (const q of [-1, 1]) { D.b(q * .86, .2, .7, .28, .7, .5, W); D.b(q * .6, -.14, .86, .6, .2, .24, G); D.b(q * .45, .52, .9, .55, .16, .2, W, 0, q * -.2); const f = .3 + .08 * sin(t * 11 + q) + B * .2; D.b(q * .5, .2, .66, f, f, .2, 0x2af0ff); D.b(q * .5, .2, .74, f * .45, f * .45, .16, 0xffffff); for (let k = 0; k < 7; k++) { const u = fr(t * 1.6 + k / 7), s = (1 - u) * .3; D.b(q * (.5 + u * .25), .3 + u * (1.4 + B), .85 - u * .2, s, s * 1.4, s, u < .3 ? 0xffffff : 0x2ac8ff, k); } }
    D.b(0, -.02, .97, .12, .26, .06, 0x1a2a4a, 0, .4); for (let k = 0; k < 6; k++) { D.b((k - 2.5) * .22, -.42, .86, .17, .3, .16, W); D.b((k - 2.5) * .22, -.72 - j, .82, .17, .24, .16, W); } D.b(0, -.96 - j, .7, 1.4, .26, .5, G); for (const q of [-1, 1]) { D.b(q * .76, -.62 - j * .6, .3, .2, .7, .7, G); D.b(q * .55, -.35, .5, .4, .3, .5, G); }
    for (const q of [-1, 1]) { const a = q * .75, y = 2.75, P = l => [sin(a) * l, y + cos(a) * l * .55 - .2, -1.7]; bar(P(-3.1), P(3.1), .26, W); for (const e of [-3.1, 3.1]) for (const d of [-.17, .17]) { const p = P(e); box(p[0] + d, p[1] + d * -Math.sign(e * q), p[2], .36, .36, .36, W); } }
    for (let k = 0; k < 40; k++) { const u = fr(t * (.6 + hash(k) * .4) + hash(k, 1)), a = k / 40 * TAU, s = (1 - u) * .5 + .04; box(sin(a) * 2.2, .2 + u * (1.3 + B * 2), cos(a) * 3.2, s, s * 1.5, s, u < .25 ? 0xffffff : u < .55 ? 0x7af0ff : 0x2a6aff, a + t); }
  } },
  // sakura: arcos torii que pasan y pétalos
  sakura: { c: 0xff8ac0, trail: 6, floor: 10, f(t, v, B, box, bar) {
    for (let k = 0; k < 3; k++) { const u = fr(t * .22 + k / 3), z = 5.2 - u * 10.4, s = Math.min(1, u * 6, (1 - u) * 6), r = 0xff3a4a, h = 4.4 * s + B * .4; if (s < .05) continue; for (const q of [-1, 1]) { box(q * 2.5, h / 2, z, .34, h, .34, r); box(q * 2.5, .18, z, .52, .36, .52, 0x2a2a3a); box(q * 3.1, h + .42, z, .9, .26, .5, 0x2a2a3a, 0, 0, q * .22); } box(0, h * .8, z, 5.5, .24, .3, r); box(0, h + .1, z, 5.9, .26, .4, r); box(0, h + .36, z, 5.5, .22, .5, 0x2a2a3a); box(0, h * .9, z, .5, .5 * s, .2, 0xffd23a); }
    for (const q of [-1, 1]) { const B0 = [[q * 2.9, .1, -.6], [q * 3.2, 1.3, -.4], [q * 2.7, 2.4, -.3], [q * 3.3, 3.5, 0]]; for (let i = 0; i < 3; i++) bar(B0[i], B0[i + 1], .32 - i * .07, 0x8a4a5a); bar(B0[2], [q * 1.9, 3.2, .7], .14, 0x8a4a5a); bar(B0[1], [q * 4, 2.3, .9], .14, 0x8a4a5a); for (let k = 0; k < 17; k++) { const c = [[3.3, 3.8, 0], [1.9, 3.4, .7], [4, 2.5, .9]][k % 3], s = .5 + hash(k) * .4 + .04 * sin(t * 2 + k); box(q * c[0] + (hash(k, 1) - .5) * 1.5, c[1] + (hash(k, 2) - .5) * .9, c[2] + (hash(k, 3) - .5) * 1.5, s, s * .7, s, k % 4 ? k % 2 ? 0xff8ac0 : 0xffb8d8 : 0xffffff, k); } }
    for (let k = 0; k < 95; k++) { const u = fr(t * (.16 + hash(k) * .1) + hash(k, 1)), a = t * 1.1 + hash(k, 2) * TAU + u * 3, r = 1.7 + hash(k, 3) * 2.8 + B * 1.6; box(sin(a) * r, 5.6 * (1 - u) + .1, cos(a) * (r + .8), .26, .05, .19, k % 3 ? 0xffa0cc : 0xffffff, a * 2, sin(t * 3 + k), cos(t * 2 + k)); }
  } },
  // dos carpas koi que nadan persiguiéndose
  koi: { c: 0xff7a3a, trail: 4, floor: 3, f(t, v, B, box, bar) {
    for (let d = 0; d < 2; d++) { const P = s => { const a = t * 1.05 + d * PI - s * .16, r = 2.6 + sin(t * .9 + d) * .25; return [sin(a) * r, 3.3 + sin(a * 2 + d) * .7 + B * .7, cos(a) * (r + .5)]; }, W = [.55, .82, 1, 1.05, 1, .86, .68, .48, .3];
      for (let i = 0; i < 9; i++) { const p = P(i), n = P(i - 1), w = Math.atan2(n[0] - p[0], n[2] - p[2]), sw = sin(t * 5 - i * .7 + d) * .035 * i, s = W[i], x = p[0] + cos(w) * sw, z = p[2] - sin(w) * sw, D = spin(box, w, x, p[1], z), c = d ? [0xffffff, 0x2a2a3a, 0xffffff, 0xff5a2a, 0xffffff, 0x2a2a3a, 0xffffff, 0xff5a2a, 0xffffff][i] : [0xff7a3a, 0xffffff, 0xff5a2a, 0xff7a3a, 0xffffff, 0xff5a2a, 0xffffff, 0xff7a3a, 0xff5a2a][i];
        D.b(0, 0, 0, s * .8, s * .86, .47, c); if (i > 1 && i < 6) D.b(0, s * .5 + .14, 0, .08, .36, .42, 0xffd0a0); if (i === 2) for (const q of [-1, 1]) for (let k = 0; k < 3; k++) D.b(q * (.55 + k * .26), -.2 - k * .05, -.1 - k * .16, .3, .06, .5 - k * .06, k === 2 ? 0xffffff : 0xffd0a0, 0, q * (-.3 + sin(t * 4) * .3)); if (i === 0) for (const q of [-1, 1]) { D.b(q * .24, .1, .1, .1, .14, .14, 0x101020); bar(D.p(q * .12, -.1, .22), D.p(q * .35, -.3, .5), .05, 0xffffff); } if (i === 8) for (let m = 0; m < 5; m++) for (const q of [-1, 1]) D.b(sin(t * 5 - 6 - m * .4) * .1 * m, q * (.1 + m * .16), -.15 - m * .24, .07, .3, .32, m > 2 ? 0xffffff : 0xffd0a0); } }
    for (let j = 0; j < 3; j++) { const u = fr(t * .4 + j / 3), r = .5 + u * 2.9; for (let k = 0; k < 16; k++) { const p = i => [sin(i / 16 * TAU) * r, 2.1, cos(i / 16 * TAU) * (r + .3)]; bar(p(k), p(k + 1), .07 * (1 - u) * (1 + B), 0x9be8ff); } }
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + t * .15, r = 3.5; for (let m = 0; m < 5; m++) { const e = m / 5 * TAU + t * .5; box(sin(a) * r + sin(e) * .2, .35, cos(a) * (r + .8) + cos(e) * .2, .26, .08, .36, m % 2 ? 0xffb8d8 : 0xffffff, e, -.5); } box(sin(a) * r, .38, cos(a) * (r + .8), .14, .14, .14, 0xffe34d); box(sin(a) * r, .2, cos(a) * (r + .8), .95, .05, .95, 0x4ad07a, a); }
  } },
  // doble hélice que envuelve el coche de punta a punta
  adn: { c: 0x3affc0, trail: 2, floor: 14, f(t, v, B, box, bar) {
    const K = 34, P = (i, d) => { const s = i / K, a = s * TAU * 1.9 + t * 1.7 + d * PI, r = 2.45 + B * .5 * sin(s * PI * 3 + t * 8); return [sin(a) * r * 1.05, Math.max(.1, 1.75 + cos(a) * r * .95), 4.1 - s * 8.2]; };
    for (let i = 0; i < K; i++) for (let d = 0; d < 2; d++) { bar(P(i, d), P(i + 1, d), .24, d ? 0xff4ad0 : 0x3affc0); if (i % 2 === 0) box(...P(i, d), .42, .42, .42, 0xffffff, t, t); }
    for (let i = 1; i < K; i += 2) { const a = P(i, 0), b = P(i, 1), c = [[0xffe34d, 0x4ab8ff], [0xff5a5a, 0x7aff7a]][(i >> 1) % 2]; for (const [p, q, k] of [[a, b, c[0]], [b, a, c[1]]]) { const e = m => [0, 1, 2].map(j => p[j] + (q[j] - p[j]) * m); bar(e(.03), e(.21), .13, k); } }
    for (let k = 0; k < 24; k++) { const u = fr(t * .45 + k / 24), p = P(u * K, k % 2), s = .16 + .1 * sin(t * 8 + k) + B * .15; box(p[0] * 1.28, p[1] + .2, p[2], s, s, s, k % 3 ? 0xffffff : 0x3affc0, t * 3 + k); }
  } },
  // reloj de luz con sus engranajes; en el momento cumbre, las agujas se vuelven locas
  reloj: { c: 0xffd07a, trail: 1, floor: 7, f(t, v, B, box, bar) {
    const Y = 4.75, D = spin(box, sin(t * .5) * .55, 0, Y, -.5), R = 2, c = (a, r, z = 0) => D.p(sin(a) * r, cos(a) * r, z);
    for (let k = 0; k < 30; k++) { bar(c(k / 30 * TAU, R), c((k + 1) / 30 * TAU, R), .24, 0xffc04a); if (k % 2) bar(c(k / 30 * TAU, R * 1.13), c((k + 1) / 30 * TAU, R * 1.13), .08, 0xffffff); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; bar(c(a, k % 3 ? 1.6 : 1.4), c(a, 1.8), k % 3 ? .09 : .18, k % 3 ? 0xffe8b8 : 0xffffff); }
    const go = B * B * 14, s = Math.floor(t * 2) + ease(cl(fr(t * 2) * 5)), h = [[s * TAU / 60 * 5 - go * 2, 1.55, .07, 0xff3a4a], [t * .35 - go, 1.35, .14, 0xffffff], [t * .06 + 1 - go * .4, .9, .2, 0xffffff]]; h.forEach(([a, l, w, k], i) => bar(c(a, -.3, .12 + i * .08), c(a, l, .12 + i * .08), w, k)); D.b(0, 0, .2, .3, .3, .5, 0xff3a4a);
    const gear = (x, y, z, r, n, a, k) => { for (let i = 0; i < n; i++) { const p = m => D.p(x + sin(a + m / n * TAU) * r, y + cos(a + m / n * TAU) * r, z); bar(p(i), p(i + 1), r * .18, k); const q = a + (i + .5) / n * TAU; D.b(x + sin(q) * r * 1.17, y + cos(q) * r * 1.17, z, r * .26, r * .28, .2, 0xffe8b8, 0, -q); } for (let i = 0; i < 3; i++) bar(D.p(x - sin(a + i * PI / 3) * r, y - cos(a + i * PI / 3) * r, z), D.p(x + sin(a + i * PI / 3) * r, y + cos(a + i * PI / 3) * r, z), r * .12, k); };
    const g = s * .13 - go; gear(-2.5, -1.1, -.35, .85, 10, g, 0xd9782d); gear(2.6, -.8, -.35, 1, 12, -g * .83, 0xffa04a); gear(.7, -.55, -.35, .6, 8, g * 1.4, 0xb8c0cc);
    const pd = sin(t * 3.14) * .5; bar(D.p(0, -2.1), D.p(sin(pd) * 1.1, -2.1 - cos(pd) * .75), .1, 0xffffff); D.b(sin(pd) * 1.1, -2.1 - cos(pd) * .75, 0, .5, .5, .2, 0xffc04a, 0, PI / 4);
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, on = 24 - Math.floor(t * 6) % 24 === k; box(sin(a) * 3.2, .5, cos(a) * 4, on ? .3 : .12, on ? 1 : .5, .3, on ? 0xffffff : 0xffc04a, a); }
  } },
  // fuegos artificiales
  fuegos: { c: 0xff5ae0, trail: 3, floor: 4, f(t, v, B, box, bar) {
    const Q = [0xff3a5a, 0xffe34d, 0x4ad8ff, 0x7aff8a, 0xff5ae0, 0xffffff];
    for (let j = 0; j < 4; j++) { const T = t * .62 + j * .25, n = Math.floor(T), u = fr(T), x = (hash(n, j) - .5) * 6.4, z = (hash(n, j + 5) - .5) * 5, Y = 4.4 + hash(n, j + 9) * 1.9, c = Q[(n + j * 2) % 5], c2 = Q[(n + j * 2 + 2) % 6];
      if (u < .3) { const e = 1 - (1 - u / .3) ** 2; for (let k = 0; k < 6; k++) { const h = Math.max(.2, e * Y - k * .28), s = .24 - k * .035; box(x + sin(h * 6 + j) * .06 + Math.sign(x) * 1.2 * (1 - e), h, z, s, s * 1.7, s, k ? 0xffc04a : 0xffffff, t * 5); } continue; }
      const e = (u - .3) / .7, r = (1 - (1 - e) ** 3) * (1.75 + hash(n, j + 2) * .5 + B * .7), s = (1 - e) ** .7; for (let k = 0; k < 42; k++) { const y = 1 - (k + .5) / 21, h = Math.sqrt(1 - y * y), a = k * 2.39996, D = q => [x + sin(a) * h * q, Y + y * q - e * e * .9, z + cos(a) * h * q]; if (k % 2) bar(D(r * (.55 + e * .3)), D(r), .11 * s, k % 3 ? c : c2); else box(...D(r * 1.06), .24 * s, .24 * s, .24 * s, k % 4 ? c2 : 0xffffff, t * 4 + k); }
      if (e < .18) box(x, Y, z, 1.1 - e * 5, 1.1 - e * 5, 1.1 - e * 5, 0xffffff, t * 5, t * 4); }
    for (const q of [-1, 1]) for (let k = 0; k < 18; k++) { const u = fr(t * 1.3 + k / 18), a = (hash(k, q + 2) - .5) * 1.5, s = .17 * (1 - u) + .03; box(q * 2.3 + sin(a) * u * 1.4, .3 + sin(u * 2.4) * (1.7 + B * 2), 1.6 + (hash(k, q + 5) - .5) * u * 1.6, s, s, s, u < .3 ? 0xffffff : k % 2 ? 0xffe34d : 0xff8a2a, k); }
  } },
  // un vinilo gigante que gira, con su aguja, altavoces y notas
  vinilo: { c: 0xff4a9a, trail: 5, floor: 12, f(t, v, B, box, bar) {
    const Y = 4.5 + sin(t * 1.4) * .1, bt = Math.max(0, 1 - fr(t * 2) * 3), ti = .42, w = t * 3.4 * (1 + B * .4), P = (a, r, h = 0) => { const x = sin(a) * r, z = cos(a) * r; return [x, Y - z * sin(ti) + h * cos(ti), z * cos(ti) + h * sin(ti)]; };
    [2.35, 1.95, 1.55, 1.15].forEach((r, j) => { for (let k = 0; k < 20; k++) bar(P(w + k / 20 * TAU, r), P(w + (k + 1) / 20 * TAU, r), .37, (k + j * 3) % 10 < 1 ? 0xffffff : j % 2 ? 0x3a3a5a : 0x24243a); }); for (let k = 0; k < 10; k++) bar(P(w + k / 10 * TAU, .55), P(w + (k + 1) / 10 * TAU, .55), .55, k % 5 ? 0xff4a9a : 0xffe34d); box(...P(0, 0, .1), .2, .3, .2, 0xffffff);
    const a = P(.8, 3.05, .3), b = P(.45 + sin(t * .4) * .08, 1.75, .3); bar(a, [a[0], a[1] + .1, a[2] - 1.2], .2, 0xb8c8e0); bar(a, b, .13, 0xffffff); box(...b, .3, .24, .42, 0xff4a9a, .5); box(...a, .4, .5, .4, 0xb8c8e0);
    for (const q of [-1, 1]) { box(q * 3.1, 1.45, 0, .8, 2.5, 1.2, 0x3a3a5a); for (const [y, r] of [[.85, .42], [2, .3]]) for (let k = 0; k < 8; k++) { const e = r * (1 + bt * .25 + B * .3), p = i => [q * 3.56, y + cos(i / 8 * TAU) * e, sin(i / 8 * TAU) * e]; bar(p(k), p(k + 1), .1, y < 1 ? 0xff4a9a : 0x4ad8ff); }
      for (let j = 0; j < 2; j++) { const u = fr(t * 2 / 2 + j / 2), r = .5 + u * 1.3, x = q * (3.6 + u * 1.2); for (let k = 0; k < 8; k++) { const p = i => [x, 1.35 + cos(i / 8 * TAU) * r, sin(i / 8 * TAU) * r]; bar(p(k), p(k + 1), .07 * (1 - u), 0xffffff); } } }
    for (let k = 0; k < 8; k++) { const u = fr(t * .25 + k / 8), g = k * 2.4 + t * .5, x = sin(g) * (1.9 + u), y = 2.6 + u * 3.6, z = cos(g) * (2.4 + u), s = (.9 + B * .5) * Math.min(1, u * 6, (1 - u) * 4), c = [0xffe34d, 0x4ad8ff, 0xff4a9a, 0x7aff8a][k % 4]; box(x, y, z, .32 * s, .24 * s, .2 * s, c, 0, 0, .3); box(x + .13 * s, y + .4 * s, z, .07 * s, .8 * s, .07 * s, c); box(x + .28 * s, y + .72 * s, z, .32 * s, .14 * s, .07 * s, c, 0, 0, -.4); }
  } },
  // un pulpo sentado en el aire que abraza el coche
  pulpo: { c: 0xb06aff, trail: 4, floor: 6, f(t, v, B, box, bar) {
    const br = .06 * sin(t * 2.2) + B * .15, Y = 3.8 + sin(t * 1.5) * .15; for (let j = 0; j < 7; j++) { const h = j / 6, r = (1.02 + br) * [1, 1.2, 1.28, 1.25, 1.1, .82, .45][j]; for (const a of [0, PI / 4]) box(0, Y + h * 2, -.3 - h * .5, r * 1.75, .36, r * 1.75, j % 2 ? 0x9a4af0 : 0xb06aff, a); }
    for (const q of [-1, 1]) { const bl = fr(t * .35) > .95 ? .1 : 1; box(q * .52, Y + .55, .88, .52, .6 * bl, .3, 0xffffff); box(q * .52 + sin(t * .9) * .08, Y + .52, 1.02, .24, .34 * bl, .16, 0x1a0a3a); box(q * .45, Y + .64, 1.1, .09, .1 * bl, .06, 0xffffff); } for (let k = 0; k < 6; k++) box((hash(k) - .5) * 1.7, Y + 1 + hash(k, 1) * .9, .35 - hash(k, 1) * .4, .24, .2, .7, 0xffa0f0);
    for (let k = 0; k < 8; k++) { const a0 = (k + .5) / 8 * TAU, P = i => { const s = i / 14, r = .8 + sin(Math.min(1, s * 1.4) * PI / 2) * (2 + B * .5) + sin(s * 7 - t * 3 + k) * .22 * s, a = a0 + sin(s * 4 - t * 1.6 + k * 1.3) * .28 * s, y = Y - .1 - s * s * 3.4 + s * (1 - s) * 1.4 + Math.max(0, s - .8) * 4 * (.5 + .5 * sin(t * 2.5 + k)); return [sin(a) * r, Math.max(.2, y), cos(a) * (r + s * .9) - .2 * (1 - s)]; }; for (let i = 0; i < 14; i++) { const w = .5 * (1 - i / 17); bar(P(i), P(i + 1), w, i % 2 ? 0xb06aff : 0x9a4af0); if (i % 3 === 2) { const p = P(i + .5); box(p[0], p[1] - w * .5, p[2], w * .5, .12, w * .5, 0xffa0f0, a0); } } }
    for (let k = 0; k < 22; k++) { const u = fr(t * .3 + hash(k)), s = .1 + hash(k, 3) * .2; box((hash(k, 1) - .5) * 7 + sin(t * 2 + k) * .2, .3 + u * 6, (hash(k, 2) - .5) * 7, s, s, s, k % 2 ? 0xbfeaff : 0xffffff, t, PI / 4); }
  } },
  // platillo volante que intenta llevarse el coche (y ya lleva una vaca)
  ovni: { c: 0x7aff5a, trail: 2, floor: 13, f(t, v, B, box, bar) {
    const Y = 5.1 + sin(t * 1.6) * .18, k0 = sin(t * 1.1) * .1, ring = (r, y, w, c, n = 18, z = 0) => { for (let k = 0; k < n; k++) { const p = i => { const a = i / n * TAU + z; return [sin(a) * r, y + sin(a) * r * k0, cos(a) * r]; }; bar(p(k), p(k + 1), w, typeof c === 'function' ? c(k) : c); } };
    ring(2.75, Y, .3, 0xdfe8f4); ring(2.2, Y + .2, .5, 0xb8c8d8, 16); ring(1.55, Y + .42, .5, 0xdfe8f4, 14); ring(2.05, Y - .22, .42, 0x8a9ab0, 16); ring(2.5, Y - .12, .26, k => (k + Math.floor(t * 8)) % 3 ? 0x2a5a3a : [0x7aff5a, 0xffe34d, 0xff4ad0][k % 3], 12, t * .8);
    for (let j = 0; j < 4; j++) { const r = [1.05, .98, .78, .42][j]; for (const a of [0, PI / 4]) box(0, Y + .75 + j * .26, 0, r * 1.6, .26, r * 1.6, 0x9be8ff, a); } box(0, Y + .8, .15, .5, .6, .4, 0x5ad04a); for (const q of [-1, 1]) box(q * .13, Y + .92, .36, .14, .2, .08, 0x0a1a0a, 0, 0, q * .4);
    for (let j = 0; j < 6; j++) { const u = fr(t * .5 + j / 6), y = .15 + u * (Y - .6), r = 2.7 - u * 1.5 + B * .4; ring(r, y, .07 + B * .06, j % 2 ? 0xffffff : 0x7aff5a, 12, t + j); } for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + t * .3; bar([sin(a) * 1.15, Y - .4, cos(a) * 1.15], [sin(a) * 2.8, .1, cos(a) * 2.8], .05, 0x7aff5a); }
    const u = fr(t * .16), h = .5 + ease(cl(u * 1.25)) * 3.4, z = cl((1 - u) * 6) * .95, D = spin(box, t * 1.3, 2 - u * .9, h, .5, z); if (z > .05) { D.b(0, 0, 0, .52, .5, .95, 0xffffff, .2); D.b(.2, .1, .12, .2, .32, .34, 0x2a2a3a, .2); D.b(-.2, .05, -.25, .2, .3, .3, 0x2a2a3a, .2); D.b(0, .3, .62, .34, .36, .38, 0xffffff, .2); D.b(0, .2, .84, .3, .18, .16, 0xffa0b8, .2); for (const q of [-1, 1]) { D.b(q * .16, .55, .6, .07, .16, .07, 0xffe8a0); for (const e of [-1, 1]) D.b(q * .17, -.42, e * .33, .13, .42, .13, 0xffffff, sin(t * 9 + q + e) * .5); } }
    for (let k = 0; k < 18; k++) { const u = fr(t * .5 + hash(k)), a = hash(k, 1) * TAU + t, r = (2.5 - u * 1.4) * Math.sqrt(hash(k, 2) * .5 + .5), s = .16 * (1 - u) + .05; box(sin(a) * r, .2 + u * 4.2, cos(a) * r, s, s, s, k % 2 ? 0xffffff : 0xb8ffa0, t * 4 + k, k); }
  } },
  // cubo de colores que se resuelve solo
  cubo: { c: 0x4a9aff, trail: 5, floor: 9, f(t, v, B, box, bar) {
    const n = Math.floor(t * 1.4), u = ease(cl(fr(t * 1.4) * 1.5)), ax = n % 3, la = (hash(n) * 3 | 0) - 1, dir = hash(n, 1) > .5 ? 1 : -1, Y = 4.6 + sin(t * 1.3) * .12, w = t * .5, C = [0xff3a4a, 0xff9a2a, 0xffffff, 0xffe34d, 0x3ae07a, 0x3a8aff], g = .84 * (1 + B * .55), tl = .5;
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { if (!x && !y && !z) continue; const on = [x, y, z][ax] === la, a = on ? u * dir * PI / 2 : 0, cs = cos(a), sn = sin(a), R = p => { let [X, Y0, Z] = p; if (a) { if (ax === 0) [Y0, Z] = [Y0 * cs - Z * sn, Y0 * sn + Z * cs]; else if (ax === 1) [X, Z] = [X * cs + Z * sn, Z * cs - X * sn]; else [X, Y0] = [X * cs - Y0 * sn, X * sn + Y0 * cs]; } [Y0, Z] = [Y0 * cos(tl) - Z * sin(tl), Y0 * sin(tl) + Z * cos(tl)]; return [X * cos(w) + Z * sin(w), Y + Y0, Z * cos(w) - X * sin(w)]; };
      const c = [x * g, y * g, z * g]; for (const [k, s] of [[0, x], [1, y], [2, z]]) if (s) { const q = c.map((e, i) => e + (i === k ? s * .4 : 0)), A = [0, 0, 0], E = [0, 0, 0]; A[(k + 1) % 3] = -.13; E[(k + 1) % 3] = .13; const N = [0, 0, 0]; N[(k + 2) % 3] = .19; const col = C[k * 2 + (s > 0 ? 0 : 1)]; for (const d of [-1, 1]) bar(R(q.map((e, i) => e + A[i] * 1.55 + N[i] * d)), R(q.map((e, i) => e + E[i] * 1.55 + N[i] * d)), .33, fr(hash(x * 9 + y * 3 + z, k + Math.floor(n / 9)) * 7) < .25 ? C[(k * 2 + 3) % 6] : col); } }
    for (let k = 0; k < 20; k++) { const a = k / 20 * TAU + Math.floor(t * 4) * .1, s = .3 + .12 * sin(t * 6 + k * 2) + B * .3; box(sin(a) * 3.2, .5 + (k % 3) * .3, cos(a) * 4, s, s, s, C[k % 6], a); }
  } },
  // diamante tallado, con destellos
  diamante: { c: 0x7ae8ff, trail: 2, floor: 0, f(t, v, B, box, bar) {
    const Y = 4.4 + sin(t * 1.5) * .15, s = 1.05 + B * .3, w = t * .9, n = 8, P = (k, r, h, o = 0) => { const a = (k + o) / n * TAU + w; return [sin(a) * r * s, Y + h * s, cos(a) * r * s]; }, lit = k => (sin((k / n) * TAU + w * 2) > .72 ? 0xffffff : 0x7ae8ff);
    for (let k = 0; k < n; k++) { const T = P(k, 1.05, 1.15), T2 = P(k + 1, 1.05, 1.15), M = P(k, 1.95, .35, .5), M1 = P(k - 1, 1.95, .35, .5), L = P(k, 1.05, -.75), A = [0, Y - 1.95 * s, 0]; bar(T, T2, .13, 0xffffff); bar(T, M, .09, lit(k)); bar(T, M1, .09, lit(k + 1)); bar(M, P(k + 1, 1.95, .35, .5), .15, 0xffffff); bar(M, L, .08, lit(k + 2)); bar(M1, L, .08, lit(k + 3)); bar(M, A, .1, lit(k + 4)); bar(L, A, .07, 0xbfa0ff);
      for (let i = 1; i < 4; i++) { const u = i / 4, a = (k + .5) / n * TAU + w; box(sin(a) * 1.45 * (1 - u) * s, Y + (.35 - 2.3 * u) * s + .2, cos(a) * 1.45 * (1 - u) * s, 1.15 * (1 - u) * s, .5 * s, .05, i % 2 ? 0x9af0ff : 0x5ac0ff, a, -.7); } box(...P(k, .55, 1.17, .5), .62 * s, .05, .8 * s, 0xc8f8ff, (k + .5) / n * TAU + w); }
    for (let k = 0; k < 7; k++) { const u = fr(t * .7 + hash(k)), z = sin(u * PI) * (.75 + B * .8), a = hash(k, Math.floor(t * .7 + hash(k))) * TAU, p = [sin(a) * 2, Y + (hash(k, 5) - .4) * 2.4, cos(a) * 2]; box(...p, z * 1.5, .07, .07, 0xffffff); box(...p, .07, z * 1.5, .07, 0xffffff); box(...p, z * .3, z * .3, z * .3, 0xffffff, 0, 0, PI / 4); }
    for (let k = 0; k < 18; k++) { const a = k / 18 * TAU - t * .5, y = .7 + sin(t * 2 + k * 1.3) * .3 + B, c = [0x7ae8ff, 0xffffff, 0xbfa0ff][k % 3], q = .3; box(sin(a) * 3.1, y, cos(a) * 3.9, q, q * 1.7, q, c, a + t, 0, PI / 4 * (k % 2)); }
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + t * .25, c = [0xff5a7a, 0xffb04a, 0xffff6a, 0x6aff8a, 0x5ab8ff, 0xb07aff][k]; bar([sin(a) * .9, Y - .6, cos(a) * .9], [sin(a) * 4.4, .3, cos(a) * 4.9], .07 + B * .1, c); }
  } },
};
