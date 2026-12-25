// Drift Flip · MODELOS: los vehículos que no son del taller (coches de calle, taxis, autobuses, camiones, aviones, helicópteros, trenes y barcos), hechos
// con detalle una sola vez. Los usan la ciudad, el aeropuerto y los circuitos (DISENO.md §17.12).
// Cada modelo se dibuja con p(w, h, d, color, x, y, z, contorno, brillo): morro hacia +z, suelo en y = 0 y centrado en x. No gastan azar (moverían el mapa)
// y no ponen colisiones: el que los coloca pone las suyas, así que las medidas de fuera son las de siempre.
// Lo que sobresale de una cara lo hace 3 cm o más: menos, y a lo lejos parpadea.
import { shade } from './city-util.js';

const RUBBER = 0x1a1a24, HUB = 0xb8bec8, DARK = 0x2c2e3a, GLASS = 0x2a3a5a, SHINE = 0x6f9cc2, LAMP = 0xfff2c0, TAIL = 0xff3040, AMBER = 0xffb020, WHITE = 0xf2f3f4, METAL = 0xc4cad4, YEL = 0xf2c230;
const S2 = [-1, 1];

// ---------- dónde se dibuja ----------
// en un grupo de piezas sueltas (part y glow de render.js)
export const enGrupo = (g, part, glow) => (w, h, d, c, x, y, z, hull = false, br = false) => part(g, w, h, d, c, x, y, z, hull, br && glow ? glow(c) : undefined);
// en un lote, colocado y girado: box(w, h, d, c, x, y, z, ry, contorno, brillo)
export const enLote = (box, x = 0, z = 0, ry = 0, y = 0) => { const n = Math.sin(ry), k = Math.cos(ry); return (w, h, d, c, a, b, e, hull = false, br = false) => box(w, h, d, c, x + a * k + e * n, y + b, z - a * n + e * k, ry, hull, br); };
// el mismo modelo a otra escala o movido
export const aEscala = (p, kx, ky = kx, kz = kx, x = 0, y = 0, z = 0) => (w, h, d, c, a, b, e, hull, br) => p(w * kx, h * ky, d * kz, c, x + a * kx, y + b * ky, z + e * kz, hull, br);

// ---------- piezas comunes ----------
// bloque con las aristas comidas: dos cajas en cruz, para que no sea un cubo
function chaflan(p, w, h, d, c, x, y, z, e, hull = true) { p(w, h - 2 * e, d, c, x, y, z, hull); p(w - 2 * e, h, d, c, x, y, z, hull); }
export function rueda(p, x, z, r = .4, w = .32) { p(w, r * 2, r * 1.3, RUBBER, x, r, z); p(w - .06, r * 1.3, r * 2, RUBBER, x, r, z); p(w + .07, r, r, HUB, x, r, z); }
function ruedas(p, x, zs, r, w) { for (const z of zs) for (const s of S2) rueda(p, s * x, z, r, w); }
function luces(p, x, y, z0, z1, w = .42, h = .2) { for (const s of S2) { if (z1 != null) p(w, h, .1, LAMP, s * x, y, z1, false, true); if (z0 != null) p(w, h, .1, TAIL, s * x, y, z0, false, true); } }
function espejos(p, x, y, z, c, h = .16) { for (const s of S2) p(.24, h, .2, c, s * x, y, z); }
function rotativo(p, x, y, z, c = AMBER) { p(.42, .1, .42, DARK, x, y + .05, z); p(.3, .24, .3, c, x, y + .2, z, false, true); }

// ---------- coches ----------
// a: cristal de abajo y t: techo, en metros desde la trasera y desde el morro; up: más alto
const FORMA = {
  sedan: { a: [.72, 1.12], t: [1.1, 1.66] }, compacto: { a: [.16, 1.1], t: [.34, 1.62] }, familiar: { a: [.12, 1.12], t: [.22, 1.62] },
  suv: { a: [.12, 1.08], t: [.2, 1.55], up: .2 }, pickup: { a: [1.75, 1.08], t: [1.88, 1.58], up: .16 },
};
export const FORMAS = Object.keys(FORMA);
// 2,1 × 1,56 × 4,4 m. o.forma, o.taxi, o.L (limusina) y o.simple (lejos y a montones: solo silueta, cristales y ruedas)
export function coche(p, c, { forma = 'sedan', taxi = false, L = 4.3, simple = false } = {}) {
  const F = FORMA[forma], u = F.up || 0, f = L / 2, c1 = shade(c, 1.1), c2 = shade(c, .78);
  const tramo = (w, h, a, b, col, y, hull) => p(w, h, L - a - b, col, 0, y, (a - b) / 2, hull), mid = [(F.a[0] + F.t[0]) / 2, (F.a[1] + F.t[1]) / 2], cab = (F.t[0] - F.t[1]) / 2;
  if (simple) for (const z of [f - .78, .78 - f]) p(2.08, .62, .62, RUBBER, 0, .31, z); else ruedas(p, .92, [f - .78, .78 - f], .34, .28);
  p(1.88, .24, L - .3, DARK, 0, .3 + u / 2, 0);
  p(2, .5, L, c, 0, .64 + u / 2, 0, true);
  if (!simple) for (const z of [f - .78, .78 - f]) p(2.06, .42, .84, DARK, 0, .5 + u / 2, z);   // pasos de rueda
  p(1.8, .12, F.a[1] + .3, c1, 0, .94 + u / 2, f - F.a[1] / 2 - .1); if (F.a[0] > .5) p(1.8, .14, F.a[0] + .2, forma === 'pickup' ? DARK : c1, 0, .95 + u / 2, F.a[0] / 2 - f + .06);
  tramo(1.76, .36 + u / 2, F.a[0], F.a[1], GLASS, 1.06 + u * .75); tramo(1.64, .28, mid[0], mid[1], GLASS, 1.34 + u);
  tramo(1.58, .12, F.t[0], F.t[1], c, 1.5 + u, true);
  if (forma === 'pickup') for (const s of S2) p(.16, .3, 1.7, c, s * .93, 1.06 + u / 2, .85 - f);
  luces(p, .72, .74 + u / 2, -f - .02, f + .02);
  if (simple) return;
  const roof0 = F.t[0] - f, roof1 = f - F.t[1];
  p(1.84, .56, .2, c, 0, 1.18 + u, roof0 + .1); p(1.84, .56, .11, c, 0, 1.18 + u, cab + (forma === 'pickup' ? .2 : -.1)); if (L > 6) for (const z of [-1.3, 1.1]) p(1.84, .56, .11, c, 0, 1.18 + u, z);   // montantes
  p(1.2, .1, .08, SHINE, -.1, 1.33 + u, (roof1 + f - mid[1]) / 2 + (f - mid[1] - roof1) / 2 + .02);   // brillo del parabrisas
  for (const z of S2) { p(2.06, .2, .24, c2, 0, .42 + u / 2, z * (f + .02)); p(.52, .17, .08, WHITE, 0, .46 + u / 2, z * (f + .15)); }   // parachoques y matrículas
  p(.86, .2, .1, RUBBER, 0, .75 + u / 2, f + .01); p(.9, .05, .14, METAL, 0, .75 + u / 2, f + .02);   // parrilla
  espejos(p, 1.1, 1.0 + u, f - F.a[1] - .28, c2);
  for (const z of [cab + .5, cab - .55]) p(2.07, .05, .22, METAL, 0, .8 + u / 2, z);   // tiradores
  p(.16, .1, .2, METAL, .6, .28, -f - .06);   // escape
  if (forma === 'familiar' || forma === 'suv') for (const s of S2) p(.08, .09, L - F.t[0] - F.t[1] - .3, DARK, s * .66, 1.6 + u, cab);   // barras del techo
  if (taxi) {
    for (let k = 0; k < 6; k++) p(2.08, .13, .17, k & 1 ? WHITE : RUBBER, 0, .6 + (k & 1) * .02, -.78 + k * .31 + .0); p(2.05, .05, 1.8, RUBBER, 0, .72, 0);
    p(.96, .08, .4, DARK, 0, 1.6 + u, cab); p(.84, .26, .28, 0xfff0b0, 0, 1.76 + u, cab, false, true); for (const s of S2) p(.16, .16, .34, RUBBER, s * .26, 1.76 + u, cab);
  }
}
// forma que le toca a un coche por su sitio, sin gastar azar
export const formaDe = (x, z) => FORMAS[Math.abs(Math.round(x * 7.3) + Math.round(z * 3.1)) % 4];
// coche guía FOLLOW ME: a cuadros y con su cartel
export function sigueme(p) { coche(p, YEL, { forma: 'suv' }); for (let k = 0; k < 5; k++) p(1.1, .08, .3, k & 1 ? WHITE : RUBBER, 0, 1.79, -1.5 + k * .32); p(.12, .3, .12, DARK, 0, 1.9, -.4); p(1.7, .56, .2, RUBBER, 0, 2.3, -.4, true); for (const [x, w] of [[-.42, .6], [.42, .5]]) p(w, .2, .26, YEL, x, 2.3, -.4, false, true); rotativo(p, 0, 2.58, -.4); }
export function moto(p, c) {
  for (const z of [-.66, .66]) { p(.16, .6, .4, RUBBER, 0, .3, z); p(.14, .4, .6, RUBBER, 0, .3, z); p(.22, .22, .22, HUB, 0, .3, z); }
  p(.34, .34, .9, c, 0, .62, -.3, true); p(.3, .3, .42, shade(c, 1.12), 0, .86, .18, true); p(.3, .14, .8, 0x3a2a24, 0, .92, -.42); p(.3, .3, .36, DARK, 0, .42, .02);
  for (const s of S2) p(.07, .78, .1, METAL, s * .15, .72, .58); p(.82, .07, .08, DARK, 0, 1.14, .5); p(.24, .22, .14, LAMP, 0, .96, .68, false, true); p(.2, .12, .08, TAIL, 0, .78, -.78, false, true); p(.12, .12, .8, METAL, .24, .34, -.4); p(.3, .06, .4, c, 0, .66, .66);
}

// ---------- autobús: 3 × 3,4 × 12 m, techo liso (se rueda por él) ----------
export function autobus(p, c, { base = WHITE, L = 12, w = 3, h = 3.4, fuelle = false } = {}) {
  const f = L / 2, y0 = .5; chaflan(p, w, h - y0, L, base, 0, (h + y0) / 2, 0, .16); p(w + .06, .62, L + .06, c, 0, .92, 0); p(w + .08, .1, L + .08, shade(c, .7), 0, 1.3, 0); p(w - .3, .3, L - .4, DARK, 0, .42, 0);
  const n = Math.round((L - 1.4) / 1.35), q = (L - 1.4) / n; for (let k = 0; k < n; k++) { p(w + .07, .98, q - .2, GLASS, 0, 2.28, -f + .9 + q * (k + .5) - .2); p(w + .13, .1, q - .5, SHINE, 0, 2.62, -f + .9 + q * (k + .5) - .2); }
  p(w + .07, .2, L - .4, c, 0, 2.98, 0);   // franja bajo el techo
  for (const z of [f - 1.5, -.4]) { p(.12, 2, 1.2, DARK, w / 2 + .02, 1.68, z); for (const e of [-.29, .29]) p(.12, 1.7, .48, SHINE, w / 2 + .08, 1.74, z + e); }   // puertas a la derecha
  p(w - .44, 1.24, .12, GLASS, 0, 2.02, f + .02); p(.08, 1.24, .16, base, 0, 2.02, f + .03); p(w - 1, .34, .14, RUBBER, 0, 2.94, f + .02); p(w - 1.5, .16, .2, 0xffb840, 0, 2.94, f + .02, false, true);   // parabrisas y destino
  p(w - .7, .8, .12, GLASS, 0, 2.3, -f - .02); p(w - .9, .5, .12, DARK, 0, 1.0, -f - .04); luces(p, w / 2 - .4, .92, -f - .06, f + .06, .44, .26);
  for (const z of S2) p(w - .1, .26, .26, DARK, 0, .52, z * (f + .02)); espejos(p, w / 2 + .14, 2.5, f - .1, DARK, .5);
  for (const z of [f - 2.5, 2 - f]) p(w + .1, .7, 1.16, DARK, 0, .66, z); ruedas(p, w / 2 - .12, [f - 2.5, 2 - f], .46, .34);
  if (fuelle) for (let k = 0; k < 4; k++) p(w - .3 - (k & 1) * .2, 2.4, .36, k & 1 ? 0x3a3c48 : RUBBER, 0, 1.95, f + .24 + k * .36);
}

// ---------- camiones y máquinas ----------
// cabina: parabrisas, ventanillas, parrilla, faros, visera, espejos y peldaño. z: centro
export function cabina(p, w, h, d, c, x, z, y0 = .5) {
  const q = (...a) => p(a[0], a[1], a[2], a[3], x + a[4], a[5], z + a[6], a[7], a[8]), f = d / 2, y = y0 + h;
  q(w, h * .56, d, c, 0, y0 + h * .28, 0, true); q(w - .12, h * .46, d - .28, c, 0, y - h * .23, -.12, true); q(w - .04, .1, d - .2, shade(c, 1.12), 0, y + .02, -.1);
  q(w - .36, h * .32, .14, GLASS, 0, y - h * .27, f - .22); q(w * .4, .08, .1, SHINE, -w * .14, y - h * .18, f - .16); q(w + .02, h * .28, d * .44, GLASS, 0, y - h * .27, .06); q(w - .1, .1, .3, shade(c, .75), 0, y - h * .06, f - .12);
  q(w * .6, h * .2, .12, DARK, 0, y0 + h * .32, f + .01); for (const k of [-.05, .05]) q(w * .62, .05, .18, METAL, 0, y0 + h * (.32 + k), f + .01); q(w + .04, .28, .3, DARK, 0, y0 + .06, f);
  for (const s of S2) { q(.36, .22, .1, LAMP, s * (w / 2 - .3), y0 + .34, f + .03, false, true); q(.16, .44, .2, DARK, s * (w / 2 + .1), y - h * .28, f - .3); } q(w + .08, .06, .24, METAL, 0, y0 + h * .46, -d * .14);
}
// contenedor de chapa ondulada con cantoneras y puertas. y: su base
export function contenedor(p, w, h, L, c, x, y, z, hull = true) {
  p(w, h, L, c, x, y + h / 2, z, hull); const n = Math.max(3, Math.round(L / 1.1)), d = shade(c, .8); for (let k = 0; k < n; k++) p(w + .08, h - .5, .26, d, x, y + h / 2, z - L / 2 + (k + .5) * L / n);
  for (const e of S2) { p(w + .1, .2, L + .06, d, x, y + h / 2 + e * (h / 2 - .07), z); for (const s of S2) { p(.24, h + .02, .24, METAL, x + s * (w / 2 - .06), y + h / 2, z + e * (L / 2 - .06)); } }
  for (const s of S2) { p(.07, h - .5, .1, METAL, x + s * w * .12, y + h / 2, z - L / 2 - .04); p(.07, h - .5, .1, METAL, x + s * w * .34, y + h / 2, z - L / 2 - .04); }
}
// camión de caja: z de -L/2 a L/2
export function camion(p, c, { cab = WHITE, w = 2.6, h = 3.5, L = 11.4 } = {}) {
  const f = L / 2, B = L - 2.9; cabina(p, w - .1, h * .68, 2.3, cab, 0, f - 1.2); p(w - .5, .3, L - 1, DARK, 0, .75, -.4);
  p(w, h - 1, B, c, 0, 1 + (h - 1) / 2, B / 2 - f, true); p(w + .07, .2, B + .04, shade(c, .75), 0, 1.12, B / 2 - f); p(w + .07, .16, B + .04, shade(c, 1.15), 0, h - .1, B / 2 - f); for (let k = 0; k < 4; k++) p(w + .06, h - 1.5, .09, shade(c, .86), 0, 1 + (h - 1) / 2, -f + B * (k + .5) / 4);
  p(w - .3, .9, .1, WHITE, 0, h - 1, -f - .02); p(.07, h - 1.3, .14, METAL, 0, 1 + (h - 1) / 2, -f - .03); luces(p, w / 2 - .35, .82, -f - .04, null); ruedas(p, w / 2 - .16, [f - 1.2, 1.1 - f, 2.15 - f], .45, .36); p(.36, .5, 1.3, METAL, w / 2 - .25, .66, .9);
}
// furgoneta de reparto: 2,3 × 2,6 × 5,6
export function furgoneta(p, c, { base = 0xf4ead8, toldo = null } = {}) {
  p(2.3, 1.9, 3.7, base, 0, 1.6, -.9, true); p(2.1, .14, 3.5, shade(base, .9), 0, 2.6, -.9); p(2.37, .36, 3.74, c, 0, 1.12, -.9); p(2, .26, 5.2, DARK, 0, .44, 0);
  p(2.22, .84, 1.7, c, 0, .94, 1.88, true); p(1.96, .62, 1.0, GLASS, 0, 1.66, 1.38); p(2.04, .62, .1, c, 0, 1.66, 1.2); p(1.7, .16, 1, c, 0, 2.04, 1.3, true); p(1, .08, .1, SHINE, -.2, 1.8, 1.89); p(.9, .24, .1, RUBBER, 0, .92, 2.75); p(2.24, .22, .22, DARK, 0, .5, 2.72); p(2.24, .2, .2, DARK, 0, .5, -2.74);
  for (const s of S2) p(.08, 1.5, .92, shade(base, .9), s * 1.16, 1.75, -.1); p(.06, 1.6, .1, DARK, 0, 1.6, -2.77); p(1.5, .5, .1, GLASS, 0, 2.05, -2.76); espejos(p, 1.2, 1.5, 1.9, DARK, .28); luces(p, .82, .92, -2.77, 2.75); ruedas(p, 1, [-1.8, 1.8], .4, .32);
  if (toldo) { p(1.4, .22, 1.4, toldo, 0, 2.76, -1); p(1, .3, 1, shade(toldo, 1.1), 0, 2.98, -1); }
}
// tractor de equipajes: tira hacia +z, con el conductor a la vista. z: centro
export function tractor(p, z = 0, c = YEL) {
  p(1.9, .5, 2.7, c, 0, .72, z, true); p(1.7, .32, 1.1, shade(c, 1.1), 0, 1.1, z + .75, true); p(1.96, .2, 2.76, DARK, 0, .5, z); p(1.3, .28, .1, DARK, 0, 1.08, z + 1.33); p(.9, .2, .6, DARK, 0, 1.06, z - .45); p(.9, .6, .16, DARK, 0, 1.36, z - .8);
  for (const s of S2) for (const e of [-1.1, .3]) p(.1, 1.3, .1, DARK, s * .78, 1.6, z + e); p(1.8, .12, 1.7, c, 0, 2.28, z - .4, true); p(1.5, .5, .06, SHINE, 0, 1.7, z + .33); p(.42, .5, .3, 0x3a7ad0, 0, 1.44, z - .5); p(.28, .28, .28, 0xe8b088, 0, 1.84, z - .5); rotativo(p, 0, 2.32, z - .4); luces(p, .66, .82, z - 1.37, z + 1.37, .3, .2); ruedas(p, .92, [z - .85, z + .9], .4, .32); p(.16, .14, .5, DARK, 0, .55, z - 1.55);
}
// carro de equipaje con toldo y maletas. C: sus colores
export function carro(p, z, C, L = 3.4) {
  p(1.8, .16, L, 0x8a8e96, 0, .7, z, true); p(1.86, .08, L + .06, YEL, 0, .62, z); for (const s of S2) for (const e of S2) p(.09, 1.7, .09, METAL, s * .82, 1.6, z + e * (L / 2 - .1)); p(1.86, .1, L, 0x3a8ae8, 0, 2.45, z, true);
  C.forEach((c, i) => { const n = Math.ceil(C.length / 2), k = i % n, a = (k + .5) / n - .5, y = i < n ? 1.06 : 1.62; p(1.3 - (i % 3) * .12, .52, L / n - .2, c, (i % 2 - .5) * .14, y, z + a * (L - .2), true); p(.3, .1, .12, DARK, (i % 2 - .5) * .14, y + .29, z + a * (L - .2)); p(1.34 - (i % 3) * .12, .08, L / n - .5, shade(c, .7), (i % 2 - .5) * .14, y, z + a * (L - .2)); });
  ruedas(p, .84, [z - L / 2 + .6, z + L / 2 - .6], .3, .24); p(.12, .12, .9, DARK, 0, .5, z + L / 2 + .4);
}
// camión cisterna: 2,6 × 3,1 × 9
export function cisterna(p, c, { L = 9, w = 2.5, h = 3 } = {}) {
  const f = L / 2, B = L - 2.7, z = B / 2 - f; cabina(p, w - .1, h * .72, 2.2, c, 0, f - 1.15); p(1.5, .34, L - .8, DARK, 0, .8, -.3);
  chaflan(p, w, h - 1, B, WHITE, 0, 1 + (h - 1) / 2, z, .36); p(w + .07, .36, B - .1, c, 0, 1 + (h - 1) / 2, z); for (const k of [-.36, 0, .36]) { p(w + .12, h - 1.68, .14, METAL, 0, 1 + (h - 1) / 2, z + k * B); p(w - .64, h - .92, .14, METAL, 0, 1 + (h - 1) / 2, z + k * B); }
  p(w - 1, h - 1.7, .1, METAL, 0, 1 + (h - 1) / 2, -f - .03); p(.8, .8, .16, YEL, 0, 1.5, -f - .05); p(.5, .4, .2, RUBBER, 0, 1.5, -f - .06); for (const s of S2) p(.12, .5, 2.4, DARK, s * (w / 2 - .1), .78, z); luces(p, w / 2 - .3, .85, -f - .06, null); ruedas(p, w / 2 - .14, [f - 1.2, 1 - f, 2.05 - f], .44, .34);
}
// camión de bomberos del aeropuerto: 3 × 3,3 × 8, con cañón
export function bomberos(p, c = 0xd83a4a) {
  cabina(p, 2.9, 2.5, 2.5, c, 0, 2.75, .7); p(3, 2.3, 5.3, c, 0, 1.95, -1.3, true); p(3.07, .3, 5.34, WHITE, 0, 1.36, -1.3); p(3.07, .1, 5.34, YEL, 0, 1.62, -1.3); p(2.6, .4, 7.6, DARK, 0, .72, 0);
  for (const z of [-3.1, -1.8, -.5]) { p(3.09, 1, 1.06, METAL, 0, 2.36, z); for (const k of [-.3, 0, .3]) p(3.15, .06, 1.06, 0x8a929e, 0, 2.36 + k, z); }   // persianas
  p(2.2, .16, 4.4, 0x8a929e, 0, 3.18, -1.5); for (const s of S2) { p(.1, .1, 4.6, YEL, s * .5 - .5, 3.42, -1.5); p(.12, 1.4, .1, METAL, s * .5, 2.2, -4.02); } for (let k = 0; k < 6; k++) p(1, .08, .1, YEL, -.5, 3.42, -3.5 + k * .8); for (let k = 0; k < 4; k++) p(1, .08, .12, METAL, 0, 1.7 + k * .35, -4.02);
  p(.7, .5, .7, 0x8a929e, 0, 3.5, 2); p(.4, .4, .9, DARK, 0, 3.92, 2.1); p(.26, .26, 1.6, RUBBER, 0, 3.98, 3.1); p(.4, .36, .3, YEL, 0, 3.98, 3.9); for (const s of S2) { p(.8, .12, .5, DARK, s * .9, 3.28, 3); p(.74, .32, .42, s > 0 ? 0x3a8aff : 0xff3030, s * .9, 3.46, 3, false, true); } luces(p, 1.2, .95, -4, null); ruedas(p, 1.32, [-2.7, -1.3, 2.6], .6, .46);
}
export function carretilla(p, c = YEL) {
  p(1.9, .8, 2.4, c, 0, .85, -.5, true); p(1.96, .5, .7, DARK, 0, .8, -1.5); for (const s of S2) { for (const z of [-1.2, .5]) p(.12, 1.5, .12, DARK, s * .8, 1.9, z); p(.2, 3, .2, DARK, s * .5, 1.7, .95); p(.22, .1, 1.5, METAL, s * .45, .18, 1.75); } p(1.8, .12, 1.9, c, 0, 2.7, -.35, true); p(1.5, .5, .1, METAL, 0, .55, 1.1); p(.8, .5, .16, DARK, 0, 1.6, -.9); p(.8, .16, .7, DARK, 0, 1.33, -.55); rotativo(p, 0, 2.74, -.4); ruedas(p, .92, [-1.3, .5], .4, .34);
}

// ---------- aviones ----------
export function motor(p, x, y, z, D, L, c, { fuego = false, pilon = 0 } = {}) {
  const f = L / 2, b = fuego ? DARK : 0xdde1e8, e = D * .17; chaflan(p, D, D, L * .82, b, x, y, z + L * .09, e); chaflan(p, D + .07, D + .07, .4, METAL, x, y, z + f - .2, e, false); chaflan(p, D + .07, D + .07, .3, fuego ? 0x4a2a24 : c, x, y, z, e, false);
  p(D * .74, D * .74, .1, RUBBER, x, y, z + f + .02); for (const k of [0, 1]) p(k ? .12 : D * .66, k ? D * .66 : .12, .08, 0x7a828e, x, y, z + f + .08); p(D * .46, D * .46, .08, 0x5a616c, x, y, z + f + .06); p(D * .22, D * .22, .22, WHITE, x, y, z + f + .1);
  p(D * .66, D * .66, L * .2, 0x7a828e, x, y, z - f + L * .1); p(D * .36, D * .36, .3, DARK, x, y, z - f - .1); if (pilon) p(.34, pilon, L * .7, b, x, y + D / 2 + pilon / 2 - .06, z - L * .12);
}
function pata(p, x, z, h, ejes = 1) { p(.24, h, .24, METAL, x, h / 2 + .2, z); p(.5, .6, .1, WHITE, x, h * .75, z - .24); for (let k = 0; k < ejes; k++) { const e = (k - (ejes - 1) / 2) * .95; for (const s of S2) { p(.3, .84, .56, RUBBER, x + s * .32, .42, z + e); p(.28, .56, .84, RUBBER, x + s * .32, .42, z + e); p(.36, .34, .34, HUB, x + s * .32, .42, z + e); } p(.5, .14, .14, METAL, x, .42, z + e); } }
// avión de línea. w, h: fuselaje; y: su panza; zA, zB: del final de la cola al principio del morro (el morro mide nl más)
//   ala: { sw: ancho de tramo, n, d: fondo, dd: lo que mengua, z, dz: flecha, y, e: grosor }   est: { w, z, y, d }: estabilizador
//   cola: 'doble' (dos derivas en ±dx, deja libre el lomo), 'simple' o nada   mot: [x, y, z, diámetro, largo] de los del lado derecho
//   carga: sin ventanillas y con portón   simple: para los que se ven de lejos   averia: motor derecho quemado
export function avion(p, { w = 4.2, h = 4.2, y = 1.4, zA = -12.5, zB = 12.5, nl = 3.8, c = 0x3a8ae8, c2 = YEL, ala, est, cola = 'doble', dx = 6.2, dh = 4.4, dd = 3.4, mot = [], tren = null, carga = false, simple = false, averia = false, romo = false } = {}) {
  const L = zB - zA, m = (zA + zB) / 2, top = y + h, cy = y + h / 2, e = Math.min(.36, w * .075), wy = y + h * .66;
  // fuselaje: aristas comidas, panza gris, franja doble
  chaflan(p, w, h, L, WHITE, 0, cy, m, e); p(w - e * 2 - .2, .1, L - .4, 0xb4bac4, 0, y, m); p(w + .06, h * .13, L - .3, c, 0, y + h * .32, m); p(w + .06, .1, L - .3, c2, 0, y + h * .43, m);
  // ventanillas una a una (o en franja si está lejos)
  if (simple) p(w + .08, h * .1, L * .84, GLASS, 0, wy, m); else if (!carga) { const n = Math.floor((L - 5.2) / .95); for (let k = 0; k < n; k++) p(w + .08, .5, .42, GLASS, 0, wy, m + (k - (n - 1) / 2) * .95); }
  if (!simple) {   // puertas con su marco, y el portón del carguero
    for (const z of [zB - 1.3, zA + 1.5]) { p(w + .1, h * .46, 1, 0x8a929e, 0, y + h * .6, z); p(w + .16, h * .42, .82, WHITE, 0, y + h * .6, z); p(w + .22, .32, .26, GLASS, 0, wy + .1, z); }
    if (carga) { const z = zA + L * .3; p(w + .1, h * .56, 4.6, 0x8a929e, 0, y + h * .62, z); p(w + .16, h * .52, 4.4, 0xe2e5ea, 0, y + h * .62, z); }
    for (let z = zA + 3; z < zB - 2; z += 4.4) p(w + .04, h - e * 2 - .1, .07, 0xc6ccd6, 0, cy, z);   // juntas de chapa
  }
  // morro en escalones, con cabina de seis cristales y radomo
  if (!romo) {
    const N = [[.86, .87, .4, -.02], [.66, .68, .33, -.06], [.42, .44, .2, -.1], [.2, .2, .07, -.12]]; let z = zB; N.forEach(([a, b, l, o], k) => { const q = nl * l; p(w * a, h * b, q, k === 3 ? DARK : WHITE, 0, cy + h * o, z + q / 2, k < 3); if (k < 2) p(w * a + .06, h * .1, q - .1, c, 0, y + h * .32, z + q / 2 - .06); z += q; });
    const zc = zB + nl * .4; p(w * .72, h * .18, .5, GLASS, 0, top - h * .235, zc + .02); p(w * .86 + .08, h * .15, nl * .22, GLASS, 0, top - h * .24, zc - nl * .15); for (const x of [-.18, .18]) p(.12, h * .18, .56, WHITE, x * w, top - h * .235, zc + .03); p(w * .4, .07, .1, SHINE, -w * .1, top - h * .18, zc + .28);
  }
  // alas: borde de ataque metálico, flaps, carenados, luz de punta y aletita
  if (ala) { const { sw, n = 3, d = 6, dd: q = 1.4, z = 0, dz = 1.6, y: ya = 2.85, e: g = .5, x0 = w / 2 } = ala; for (const s of S2) for (let k = 0; k < n; k++) {
    const D = d - k * q, x = s * (x0 + sw * (k + .5)), zc = z - k * dz; p(sw + .05, g, D, k === n - 1 && n > 1 ? c : WHITE, x, ya, zc, true); p(sw + .02, g * .6, .22, METAL, x, ya, zc + D / 2 + .06); p(sw - .3, g + .06, D * .2, 0xc2c8d2, x, ya, zc - D * .4);
    if (!simple) { p(sw * .46, g + .12, .08, 0x8a929e, x, ya, zc - D * .28); if (k < n - 1) p(.3, .34, D * .42, 0xdde1e8, x + s * sw * .25, ya - g / 2 - .12, zc - D * .42); }
    if (k === n - 1 && n > 1) { const xt = s * (x0 + sw * n); p(.24, .5, D * .5, c2, xt - s * .1, ya + .3, zc - D * .2); p(.22, .2, .3, s > 0 ? 0x40ff80 : TAIL, xt + s * .04, ya, zc + D / 2 - .3, false, true); }
  } }
  if (est) { p(est.w, .4, est.d, WHITE, 0, est.y, est.z, true); p(est.w - .5, .46, est.d * .24, 0xc2c8d2, 0, est.y, est.z - est.d * .37); p(est.w - .1, .24, .2, METAL, 0, est.y, est.z + est.d / 2 + .04); }
  const deriva = (x, y0, z, H, D, g = .6) => { p(g, H * .5, D, c, x, y0 + H * .25, z, true); p(g, H * .34, D * .8, c, x, y0 + H * .66, z - D * .1, true); p(g - .06, H * .17, D * .62, c2, x, y0 + H * .915, z - D * .19, true); p(g + .08, H * .8, .12, shade(c, .7), x, y0 + H * .42, z - D * .26); p(g + .1, D * .3, D * .3, WHITE, x, y0 + H * .54, z + D * .06); p(g + .18, D * .15, D * .15, c2, x, y0 + H * .54, z + D * .06); };
  if (cola === 'doble') for (const s of S2) deriva(s * dx, est.y - .1, est.z - (averia ? 0 : .1), dh, dd);
  else if (cola === 'simple') { deriva(0, top - .2, zA + dd / 2 - .3, dh, dd, .7); [[.8, .8, 1.6, .06], [.52, .56, 1.5, .1], [.26, .3, 1.1, .14]].reduce((z, [a, b, l, o]) => { p(w * a, h * b, l, WHITE, 0, cy + h * o, z - l / 2, true); return z - l; }, zA); p(.4, .4, .3, DARK, 0, cy + h * .14, zA - 4.3); }
  for (const [x, my, z, D, l] of mot) for (const s of S2) motor(p, s * x, my, z, D, l, c, { fuego: averia && s > 0, pilon: ala ? Math.max(0, (ala.y ?? 2.85) - (ala.e ?? .5) / 2 - my - D / 2) : 0 });
  if (tren) { const [zn, xm, zm, ejes = 2] = tren; pata(p, 0, zn, y); for (const s of S2) pata(p, s * xm, zm, y + .3, ejes); }
  if (!simple) { p(.2, .3, .5, DARK, 0, y - .12, m + 3); p(.3, .22, .3, TAIL, 0, y - .1, m - 2, false, true); }
}
// los tres aviones de rodaje, el averiado y los aparcados comparten medidas: barras, suelos y rampas están hechos para ellas
export const LINEA = { ala: { sw: 3, n: 3, d: 6, dd: 1.4, z: 1, dz: 1.6, y: 2.85, x0: 2.1 }, est: { w: 13, z: -11, y: 4.9, d: 2.8 }, mot: [[5.4, 1.55, 2.4, 2, 4]], tren: [11, 1.5, -2] };
// avioneta de ala alta: 8 m de fuselaje y ala de 11, con barra encima a 2,7 m
export function avioneta(p, c) {
  chaflan(p, 1.6, 1.5, 4.6, WHITE, 0, 1.25, 1.3, .18); p(1.3, 1.2, 1.8, WHITE, 0, 1.35, -1.8, true); p(.9, .8, 1.6, WHITE, 0, 1.5, -3.3, true); p(1.66, .26, 4.5, c, 0, 1.1, 1.3); p(1.36, .22, 1.8, c, 0, 1.25, -1.8); p(.96, .18, 1.5, c, 0, 1.42, -3.3);
  p(1.36, 1.14, .9, c, 0, 1.2, 3.95, true); p(1.1, .8, .4, 0xdde1e8, 0, 1.2, 4.5); p(1.42, .1, .5, DARK, 0, 1.45, 4.05); p(.4, .4, .5, DARK, 0, 1.25, 4.85); p(.16, 2.6, .12, DARK, 0, 1.4, 5.05); p(2.6, .16, .1, DARK, 0, 1.25, 5.07); for (const s of S2) { p(.2, .3, .14, YEL, 0, 1.4 + s * 1.2, 5.05); p(.3, .2, .12, YEL, s * 1.2, 1.25, 5.07); }
  p(1.46, .56, 2.5, GLASS, 0, 2.05, .9); for (const z of [-.2, .8, 2.05]) p(1.52, .56, .1, WHITE, 0, 2.05, z); p(1.2, .08, .1, SHINE, 0, 2.18, 2.16); p(1.7, 1, .06, 0x9aa2ae, 0, 1.5, .1);
  p(11, .22, 1.9, WHITE, 0, 2.45, .8, true); p(11.05, .14, .5, c, 0, 2.52, 1.55); for (const s of S2) { p(4, .27, .34, 0xc2c8d2, s * 3.2, 2.45, -.1); p(1.3, .26, 1.94, c, s * 4.8, 2.46, .8); p(.2, .18, .3, s > 0 ? 0x40ff80 : TAIL, s * 5.56, 2.45, 1.4, false, true); for (let k = 0; k < 4; k++) p(.5, .14, .16, METAL, s * (1 + k * .5), 1.05 + k * .37, .8); }   // montantes en diagonal
  p(.2, 1.1, 1.5, c, 0, 2.3, -3.6, true); p(.2, .8, 1, c, 0, 3.1, -3.85, true); p(.26, 1.5, .1, shade(c, .7), 0, 2.6, -4); p(4, .16, 1.1, WHITE, 0, 1.8, -3.7, true); p(3.6, .2, .3, c, 0, 1.8, -4.15); p(.2, .2, .2, TAIL, 0, 3.58, -3.9, false, true);
  p(.16, .8, .16, METAL, 0, .7, 3.5); p(.26, .6, .4, RUBBER, 0, .3, 3.5); p(.24, .4, .6, RUBBER, 0, .3, 3.5); for (const s of S2) { p(.5, .12, .2, METAL, s * .8, .72, .3); p(.12, .5, .2, METAL, s * 1.08, .55, .3); p(.26, .7, .46, RUBBER, s * 1.16, .35, .3); p(.24, .46, .7, RUBBER, s * 1.16, .35, .3); p(.34, .24, .24, HUB, s * 1.16, .35, .3); p(.36, .2, .9, c, s * 1.16, .66, .3); }
}
export function helicoptero(p, c) {
  const y = .5; chaflan(p, 2.4, 2, 3.6, c, 0, y + 1.1, -.5, .24); p(2.1, 1.7, 1, c, 0, y + 1, 1.7, true); p(1.6, 1.1, .7, WHITE, 0, y + .72, 2.45, true); p(1.7, .84, .8, GLASS, 0, y + 1.5, 2.1); p(2.16, .8, .8, GLASS, 0, y + 1.4, 1.4); p(1.2, .1, .1, SHINE, -.1, y + 1.76, 2.52); p(.1, .9, .9, c, 0, y + 1.5, 2.14);
  p(2.46, .26, 3.5, WHITE, 0, y + .6, -.5); for (const s of S2) { p(.1, 1.44, 1.3, shade(c, .8), s * 1.2, y + 1.15, -.3); p(.16, .7, 1, GLASS, s * 1.2, y + 1.45, -.3); p(.14, .08, .26, METAL, s * 1.24, y + .95, .15); }
  p(1.5, .5, 2.4, shade(c, .85), 0, y + 2.3, -.6, true); p(.5, .4, .5, DARK, .5, y + 2.3, -1.9); p(.5, .4, .5, DARK, -.5, y + 2.3, -1.9); p(.3, .7, .3, METAL, 0, y + 2.8, -.3); p(.7, .16, .7, DARK, 0, y + 3.05, -.3);
  p(1.3, 1.1, 1.2, c, 0, y + 1.5, -2.8, true); p(.7, .7, 2, c, 0, y + 1.65, -4.2, true); p(.46, .46, 2, WHITE, 0, y + 1.75, -6, true); p(.26, 1.7, .9, c, 0, y + 2.3, -7, true); p(.3, .4, .6, WHITE, 0, y + 2.95, -7.1); p(2, .14, .7, c, 0, y + 1.8, -6, true); p(.1, 1.5, .18, DARK, .26, y + 2.2, -7.1); p(.1, .18, 1.5, DARK, .29, y + 2.2, -7.1); p(.2, .2, .2, TAIL, 0, y + 3.24, -7.2, false, true);
  for (const s of S2) { p(.16, .16, 4.4, METAL, s * 1.1, .14, -.1); p(.16, .16, .4, METAL, s * 1.1, .26, 2.2); for (const z of [-1.4, 1]) p(.14, .6, .14, METAL, s * 1, .4, z); } p(.4, .2, .4, LAMP, 0, y + .06, 1.5, false, true);
}

// ---------- trenes ----------
// vagón de viajeros. y: altura de su suelo; morro: 1 o -1 = lleva cabina por ese lado
export function vagon(p, c, { w = 2.6, h = 2.8, L = 9, y = .2, morro = 0, base = 0xf4f4e8, faldon = true } = {}) {
  const f = L / 2, cy = y + h / 2, n = Math.max(3, Math.round((L - 2.6) / 1.15)), q = (L - 2.6) / n; chaflan(p, w, h, L, base, 0, cy, 0, .18); p(w + .06, h * .17, L + .04, c, 0, y + h * .14, 0); p(w + .06, .08, L + .04, shade(c, .7), 0, y + h * .3, 0); p(w + .06, .14, L - .2, c, 0, y + h * .9, 0);
  for (let k = 0; k < n; k++) { const z = (k - (n - 1) / 2) * q; if (k === n >> 1) { p(w + .1, h * .7, q * .96, 0x8a929e, 0, y + h * .5, z); for (const e of S2) { p(w + .16, h * .64, q * .42, base, 0, y + h * .5, z + e * q * .23); p(w + .22, h * .3, q * .28, GLASS, 0, y + h * .64, z + e * q * .23); } } else { p(w + .1, h * .32, q - .24, GLASS, 0, y + h * .63, z); p(w + .16, .08, q - .6, SHINE, 0, y + h * .74, z); } }   // la del medio es la puerta
  if (faldon) p(w - .3, .3, L - .6, DARK, 0, y - .06, 0);
  for (const s of S2) { if (morro === s) { p(w - .16, h * .9, .8, base, 0, cy - .06, s * (f + .4), true); p(w - .5, h * .68, .6, base, 0, cy - h * .13, s * (f + 1.1), true); p(w - .1, h * .16, .84, c, 0, y + h * .16, s * (f + .42)); p(w - .44, h * .16, .6, c, 0, y + h * .16, s * (f + 1.14)); p(w - .5, h * .36, .5, GLASS, 0, y + h * .68, s * (f + .62)); p(.09, h * .36, .56, base, 0, y + h * .68, s * (f + .63)); p(w * .4, .16, .1, 0xffb840, 0, y + h * .91, s * (f + .8), false, true); for (const x of S2) { p(.42, .22, .1, LAMP, x * (w / 2 - .55), y + h * .32, s * (f + 1.41), false, true); } p(.6, .16, .3, DARK, 0, y + .16, s * (f + 1.42)); }
    else { p(w * .5, h * .78, .14, DARK, 0, cy - .06, s * (f + .03)); p(w * .36, h * .62, .2, 0x3a3c48, 0, cy - .1, s * (f + .05)); } }
}
export function locomotora(p, c, { w = 3.2, L = 13 } = {}) {
  const f = L / 2; p(w, .5, L, DARK, 0, 1.1, 0, true); p(w - .7, 2.2, L * .6, c, 0, 2.4, -L * .14, true); p(w - .64, .3, L * .6, YEL, 0, 1.8, -L * .14); p(w - 1.1, .3, L * .5, DARK, 0, 3.6, -L * .14); for (let k = 0; k < 6; k++) p(w - .6, 1, .5, shade(c, .7), 0, 2.75, -f + 1.6 + k * 1.05); for (const z of [-3.6, -1.4]) p(1.1, .3, 1.1, 0x5a616c, 0, 3.86, z); p(.4, .7, .5, DARK, 0, 4, .6);
  p(w - .06, 3.4, 2.8, c, 0, 3, f - 3.4, true); p(w + .1, .16, 3, WHITE, 0, 4.76, f - 3.4); p(w, .9, 1.8, GLASS, 0, 3.9, f - 3.4); p(w - .7, .8, .1, GLASS, 0, 3.9, f - 1.98); p(w - .5, 1.7, 1.9, c, 0, 2.15, f - 1.05, true); p(w - .44, .3, 1.96, YEL, 0, 1.8, f - 1.05); luces(p, .8, 2.6, -f - .02, f - .06, .36, .3); p(w - .2, .5, .3, YEL, 0, .9, f + .1); for (let k = 0; k < 4; k++) p(.3, .5, .34, DARK, -1.1 + k * .74, .9, f + .1); for (const s of S2) p(.07, .1, L * .6, METAL, s * (w / 2 - .06), 2.3, -L * .14); for (const z of [-4.6, -3.2, 3.2, 4.6]) for (const s of S2) { p(.3, .8, .56, RUBBER, s * 1, .5, z); p(.28, .56, .8, RUBBER, s * 1, .5, z); p(.36, .3, .3, HUB, s * 1, .5, z); }
}
export function plataforma(p, C, { w = 2.9, L = 12.4 } = {}) {   // vagón de mercancías con un contenedor por color
  p(w - .1, .34, L + .6, DARK, 0, .95, 0, true); const l = L / C.length; C.forEach((c, i) => contenedor(p, w, 2.7, l - .2, c, 0, 1.12, (i + .5) * l - L / 2)); for (const z of [-L / 2 + 1.6, L / 2 - 1.6]) { p(2, .3, 2, 0x4a4e5a, 0, .62, z); for (const e of [-.6, .6]) for (const s of S2) { p(.26, .7, .5, RUBBER, s * .85, .45, z + e); p(.24, .5, .7, RUBBER, s * .85, .45, z + e); } } p(.3, .24, L + 1.5, DARK, 0, .8, 0);
}

// ---------- barcos (la línea de flotación, en y = 0) ----------
function casco(p, w, L, y0, y1, c, raya, quilla) {   // proa en punta por escalones
  const h = y1 - y0, y = (y0 + y1) / 2, B = L * .7, z = -L * .15; p(w, h, B, c, 0, y, z, true); [[.82, .1], [.56, .1], [.26, .08]].reduce((a, [k, l], i) => { p(w * k, h + .06 * (i + 1), L * l + .04, c, 0, y + .03 * (i + 1), a + L * l / 2, true); p(w * k + .07, h * .16, L * l, raya, 0, y1 - h * .24, a + L * l / 2); return a + L * l; }, z + B / 2); p(w + .07, h * .16, B + .04, raya, 0, y1 - h * .24, z); if (quilla) p(w + .05, .34, B + .02, quilla, 0, .1, z);
}
export function velero(p, c, { alto = 11, vela = true, L = 7.6, w = 2.4 } = {}) {
  casco(p, w, L, -.2, .95, c, WHITE, 0xa83a3a); p(w - .4, .12, L * .68, 0xc8945a, 0, 1, -L * .14); for (let k = -2; k <= 2; k++) p(.05, .14, L * .66, 0x9a6a3a, k * .36, 1.01, -L * .14);
  p(w * .62, .55, L * .34, WHITE, 0, 1.3, L * .04, true); p(w * .5, .2, L * .24, WHITE, 0, 1.66, L * .02); p(w * .62 + .07, .2, L * .26, GLASS, 0, 1.36, L * .04); p(w * .6, .3, L * .2, 0x8a5a34, 0, 1.02, -L * .32); p(.1, .5, .1, METAL, 0, 1.36, -L * .32); p(.6, .6, .08, METAL, 0, 1.6, -L * .3); p(.42, .42, .1, 0xc8945a, 0, 1.6, -L * .3);
  const m = L * .1; p(.18, alto, .18, 0xe8e8e0, 0, 1 + alto / 2, m); p(1.4, .08, .08, METAL, 0, 1 + alto * .62, m); p(.14, .14, L * .52, 0xc8c8c0, 0, 2.3, m - L * .26); p(.2, .2, .2, 0xffffff, 0, 1.1 + alto, m, false, true); p(.05, .36, .7, 0xd83a4a, 0, .9 + alto, m - .4);
  for (const s of S2) { for (let k = 0; k < 4; k++) p(.05, .5, .05, METAL, s * (w / 2 - .1), 1.2, -L * .45 + k * L * .22); p(.05, .05, L * .68, METAL, s * (w / 2 - .1), 1.45, -L * .12); p(.2, .44, .2, WHITE, s * (w / 2 + .12), .6, -L * .2); p(.2, .44, .2, WHITE, s * (w / 2 + .12), .6, L * .06); }
  if (vela) for (let k = 0; k < 6; k++) { const u = k / 6, l = L * .5 * (1 - u) + .3; p(.09, alto * .15, l, k & 1 ? 0xf0ece0 : 0xffffff, 0, 2.5 + alto * .14 * (k + .5), m - .15 - l / 2); if (k < 5) p(.07, alto * .15, l * .7, WHITE, 0, 1.7 + alto * .13 * (k + .5), m + .2 + l * .35); }
  else p(.4, .36, L * .48, 0x2a4a8a, 0, 2.5, m - L * .26);   // vela recogida en la botavara, con su funda
}
export function lancha(p, c, { L = 9.4, w = 2.8 } = {}) {
  casco(p, w, L, -.2, 1.1, c, WHITE, 0x2a3a5a); p(w - .4, .12, L * .64, 0xc8945a, 0, 1.15, -L * .15); p(w * .8, .8, L * .42, WHITE, 0, 1.55, L * .0, true); p(w * .62, .3, L * .2, WHITE, 0, 1.4, L * .26, true); p(w * .8 + .07, .36, L * .32, GLASS, 0, 1.62, -L * .01); p(w * .7, .4, .24, GLASS, 0, 1.76, L * .215); p(w * .5, .07, .1, SHINE, 0, 1.86, L * .23);
  p(w * .74, .14, L * .36, WHITE, 0, 2.02, -L * .05, true); for (const s of S2) { p(.1, .9, .1, METAL, s * w * .33, 2.5, -L * .16); p(.05, .05, L * .5, METAL, s * (w / 2 - .12), 1.62, L * .1); for (let k = 0; k < 4; k++) p(.05, .46, .05, METAL, s * (w / 2 - .12), 1.38, -L * .1 + k * L * .13); p(.2, .44, .2, 0x2a3a5a, s * (w / 2 + .12), .7, -L * .2); p(.5, .9, .5, DARK, s * .5, .7, -L / 2 - .15); p(.54, .2, .54, WHITE, s * .5, 1.05, -L / 2 - .15); }
  p(w * .74, .12, .6, METAL, 0, 2.98, -L * .16); p(.7, .14, .24, WHITE, 0, 3.16, -L * .16); p(w * .6, .34, .7, 0xd8c8a8, 0, 1.36, -L * .36); p(w * .6, .4, .2, 0xd8c8a8, 0, 1.6, -L * .41); luces(p, w * .3, .9, null, L * .37, .2, .16);
}
export function ferry(p, c = 0x2a7a4a, c2 = 0xf2d040) {
  casco(p, 6, 22, -.4, 1.7, c, c2, 0xa83a3a); p(5.4, 1.7, 14, c2, 0, 2.6, -2, true); p(5.8, .16, 15, WHITE, 0, 3.5, -2, true); for (let k = 0; k < 8; k++) { p(5.48, .8, 1.2, GLASS, 0, 2.7, -7.9 + k * 1.68); if (k < 5) p(4.68, .7, 1.1, GLASS, 0, 4.4, -5.6 + k * 1.6); } p(4.6, 1.4, 8.6, WHITE, 0, 4.2, -2.4, true); p(5, .14, 9.4, c, 0, 4.98, -2.4); p(2.8, 1.1, 2.2, WHITE, 0, 5.6, .6, true); p(2.86, .5, 1.6, GLASS, 0, 5.74, .8); p(3.2, .12, 2.6, c, 0, 6.2, .6);
  p(1.2, 2, 1.4, c2, 0, 6, -3.6, true); p(1.27, .5, 1.46, DARK, 0, 6.8, -3.6); for (const s of S2) { p(.06, .06, 14.6, WHITE, s * 2.8, 4.1, -2); for (let k = 0; k < 9; k++) p(.06, .56, .06, WHITE, s * 2.8, 3.86, -9 + k * 1.76); p(.5, .6, 2.2, 0xff8a30, s * 2.7, 4.5, -4.4, true); for (let k = 0; k < 4; k++) p(.24, .7, .7, RUBBER, s * 3.06, .9, -8 + k * 3.6); } p(.12, 2.4, .12, METAL, 0, 7.2, .4); p(1, .1, .3, WHITE, 0, 7.8, .4);
}
export function carguero(p, c, C, { L = 52, w = 9 } = {}) {   // C: colores de sus contenedores (cuatro columnas a lo ancho)
  casco(p, w, L, -.6, 3.3, c, WHITE, 0xb83a3a); p(w - .5, .2, L * .8, 0x5a6470, 0, 3.4, -L * .08); const n = 6, l = L * .56 / n;
  for (let k = 0; k < n; k++) { const z = -L * .2 + k * l + l / 2; for (let j = 0; j < 3; j++) { const N = 1 + (k * 5 + j * 3) % 3; for (let i = 0; i < N; i++) contenedorLejos(p, w / 3 - .25, 2, l - .5, C[(k * 3 + j * 2 + i) % C.length], (j - 1) * w / 3, 3.5 + i * 2.06, z); } }
  const z = -L * .31; p(w - .8, 6.6, L * .1, WHITE, 0, 6.8, z, true); for (let k = 0; k < 4; k++) p(w - .72, .6, L * .08, GLASS, 0, 4.8 + k * 1.4, z); p(w + .8, 1.5, L * .07, WHITE, 0, 10.7, z + .4, true); p(w + .88, .7, L * .075, GLASS, 0, 10.8, z + .5); p(w * .5, .3, 2, c, 0, 11.6, z + .3); p(.3, 4, .3, METAL, 0, 13.3, z + .6); p(2.4, .2, .3, METAL, 0, 13.6, z + .6); p(1.8, .4, .4, WHITE, 0, 14.6, z + .6);
  p(2.6, 4, 2.4, c, 0, 8.6, z - L * .08, true); p(2.68, .8, 2.48, 0xd83a3a, 0, 9.2, z - L * .08); p(2.2, .4, 2, DARK, 0, 10.7, z - L * .08); for (const s of S2) { p(.9, .9, 3, 0xff8a30, s * (w / 2 - .3), 5.6, z, true); p(.08, .08, L * .8, WHITE, s * (w / 2 - .1), 4, -L * .08); p(.3, 1.1, .7, DARK, s * w * .32, 2, L * .28); } p(.3, 3.6, .3, YEL, 0, 5.2, L * .4); p(1.6, .7, 1.6, DARK, 0, 3.8, L * .36);
}
function contenedorLejos(p, w, h, L, c, x, y, z) { p(w, h, L, c, x, y + h / 2, z, true); for (const k of [-.36, -.12, .12, .36]) p(w + .07, h - .4, .3, shade(c, .8), x, y + h / 2, z + k * L); }

// todoterreno de safari, para pintar de cualquier color (blanco = lo que tiñe el circuito)
export function todoterreno(p, c) {
  p(2, .7, 4.4, c, 0, .98, 0, true); p(1.9, .24, 4.2, DARK, 0, .58, 0); for (const z of [-1.4, 1.4]) p(2.12, .5, 1, DARK, 0, .78, z); p(1.8, .14, 1.4, shade(c, .92), 0, 1.38, 1.42); p(1.86, .66, 2.7, GLASS, 0, 1.68, -.55); for (const z of [.72, -.4, -1.8]) p(1.95, .7, .14, c, 0, 1.68, z); p(1.9, .14, 2.8, c, 0, 2.08, -.55, true);
  for (const s of S2) { p(.08, .1, 2.6, DARK, s * .8, 2.28, -.55); p(.12, 1, .12, DARK, s * .92, 1.7, .95); } for (let k = 0; k < 4; k++) p(1.7, .08, .1, DARK, 0, 2.3, -1.6 + k * .7); p(1.1, .4, 1, 0x9a7a50, 0, 2.52, -1, true); p(1.2, .34, .1, RUBBER, 0, 1.05, 2.22); for (let k = 0; k < 4; k++) p(.1, .36, .14, METAL, -.36 + k * .24, 1.05, 2.22); luces(p, .8, 1.05, -2.22, 2.22, .28, .28);
  p(2.1, .24, .26, DARK, 0, .62, 2.26); p(2.1, .24, .22, DARK, 0, .62, -2.26); p(.8, .5, .3, RUBBER, 0, 1.3, -2.36); p(.5, .8, .28, RUBBER, 0, 1.3, -2.36); p(.34, .34, .36, HUB, 0, 1.3, -2.38); espejos(p, 1.08, 1.5, .9, DARK, .26); ruedas(p, .92, [-1.4, 1.4], .42, .36);
}
