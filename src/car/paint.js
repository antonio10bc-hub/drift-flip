// Drift Flip · pintura del coche: colores, neones, lunas, acabados y los materiales que salen de ellos.
import * as THREE from 'three';
import { finishMat } from '../render/finishes.js';

export const DK = 0x1c1e2b, GL = 0x26305a, CY = 0x8ad8f0, MET = 0x5e5a64, CARB = 0x2c2c36, W = 0xf4f4ec, TIRE = 0x24242e;
export const GOLD = 0xe8c870, RED = 0xd83a4a, SILV = 0xb8bcc8, YEL = 0xf2c230;
export const NEON = { neon: true };   // material centinela: la caja va al grupo de neón (una malla, color animado)
export const BL = { r: { blink: 'r' }, b: { blink: 'b' }, a: { blink: 'a' } };   // centinelas de luces que parpadean (sirena, balizas): no se fusionan, tick() las anima

const ENV = {};   // gradiente toon del juego (para lunas transparentes); lo pasa game.js
export function carSetup(o) { Object.assign(ENV, o); }

// ---------- colores ----------
// Pintura = capa de color que leen todos los módulos (m = principal, d = sombra, a = acento del vinilo)
export const PAINTS = {
  naranja: { m: 0xf07a1c, d: 0xc85a14, a: W },
  rojo:    { m: 0xd83a4a, d: 0xa02434, a: W },
  azul:    { m: 0x3a6ad8, d: 0x2a4aa8, a: GOLD },
  blanco:  { m: 0xe8ecdc, d: 0xb8bcb0, a: RED },
  negro:   { m: 0x34343e, d: 0x24242c, a: GOLD },
  lima:    { m: 0x9ad83a, d: 0x6aa82a, a: DK },
  rosa:    { m: 0xf08ab8, d: 0xc86a98, a: W },
  amarillo:{ m: 0xf2c230, d: 0xc89a20, a: DK },
  morado:  { m: 0x8a4ad8, d: 0x6a34a8, a: YEL },
  cian:    { m: 0x4ac8e8, d: 0x2a98b8, a: DK },
  oro:     { m: 0xd8a83a, d: 0xa87a2a, a: DK },
  plata:   { m: 0xb8bcc8, d: 0x8a8e9a, a: RED },
  camuflaje:{ m: 0x6a7a4a, d: 0x4a5a34, a: 0x9a8a5a },
  granate: { m: 0x8a2434, d: 0x6a1a26, a: GOLD },
  coral:   { m: 0xf08a6a, d: 0xc86a4e, a: W },
  arena:   { m: 0xd8c49a, d: 0xa8946a, a: DK },
  marron:  { m: 0x7a5034, d: 0x5a3a24, a: GOLD },
  verde:   { m: 0x3a9a5a, d: 0x2a7444, a: W },
  menta:   { m: 0x8ae0c0, d: 0x5ab098, a: DK },
  celeste: { m: 0x8ab8f0, d: 0x6a90c8, a: W },
  marino:  { m: 0x24346a, d: 0x1a2650, a: GOLD },
  lila:    { m: 0xb89ae8, d: 0x9074c0, a: W },
  fucsia:  { m: 0xe03aa8, d: 0xb02a84, a: W },
  grafito: { m: 0x5a5e6a, d: 0x44474f, a: YEL },
  crema:   { m: 0xf0e6c8, d: 0xc8bc9c, a: RED },
  // las nuevas, siempre al final: el código DF-… guarda la posición de cada una
  fluor:   { m: 0xe0ff3a, d: 0xaac81e, a: DK },
  mandarina:{ m: 0xffa23a, d: 0xd07c20, a: 0x24346a },
  sandia:  { m: 0xff5a6e, d: 0xc83c50, a: 0x5ad08a },
  chicle:  { m: 0xffb0dc, d: 0xd488b4, a: 0x4ac8e8 },
  turquesa:{ m: 0x20c8b0, d: 0x149484, a: W },
  petroleo:{ m: 0x1c5a68, d: 0x12404c, a: 0xf07a1c },
  electrico:{ m: 0x2a4aff, d: 0x1c30c0, a: 0xe0ff3a },
  uva:     { m: 0x5a2a7a, d: 0x401c5a, a: 0x9ad83a },
  cobre:   { m: 0xc87848, d: 0x985630, a: 0x1c5a68 },
  bosque:  { m: 0x24503a, d: 0x183828, a: GOLD },
  hielo:   { m: 0xd0ecf8, d: 0xa0c0d0, a: 0x2a4aff },
  humo:    { m: 0x8a8494, d: 0x686272, a: 0xff5a6e },
};
export const PAINT0 = Object.keys(PAINTS).slice(0, 25);   // las de siempre: en PINTURA, «de serie» va justo detrás (posición que ya usan los códigos)
export const PAL = Object.fromEntries(Object.entries(PAINTS).map(([k, p]) => [k, p.m]));
export const NEONS = { cian: 0x40e0ff, rosa: 0xff4fd8, morado: 0xa050ff, verde: 0x50ff80, rojo: 0xff3040, ambar: 0xffb020, azul: 0x3a6aff, blanco: 0xf0f4ff, naranja: 0xff7020, lima: 0xb8ff30, turquesa: 0x30ffd0, fucsia: 0xff2090, oro: 0xffd060 };
export const LUNAS = {
  serie:   { gl: GL, cy: CY, op: 1 },
  oscuras: { gl: 0x101018, cy: 0x3a4a6a, op: 1 },
  espejo:  { gl: 0xa8b8d0, cy: 0xe8f0ff, op: 1 },
  claras:  { gl: 0x6a8ab8, cy: 0xc8ecff, op: .4 },
  ambar:   { gl: 0xd89a3a, cy: 0xffe0a0, op: .55 },
  moradas: { gl: 0x6a3a98, cy: 0xd8a0ff, op: .55 },
  rosas:   { gl: 0xc8508a, cy: 0xffc0e0, op: .55 },
  verdes:  { gl: 0x2a7a5a, cy: 0xa0ffd0, op: .55 },
  fuego:   { gl: 0xb8341c, cy: 0xffb050, op: 1 },
};
export const FAROS = { blanco: 0xffffff, xenon: 0xc8dcff, amarillo: 0xffd060, azul: 0x70a0ff, verde: 0x80ffa0, rosa: 0xff90d8, morado: 0xb890ff, rojo: 0xff7060 };

// acabados: otra rampa toon (más o menos contraste) y un retoque del color
const gradTex = a => { const t = new THREE.DataTexture(new Uint8Array(a), a.length, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
export const FIN = {
  brillo: null,
  mate: { g: [150, 190, 222], l: -.04 },
  metal: { g: [80, 175, 255], l: .04 },
  perla: { g: [175, 220, 255], l: .12 },
  cromado: { g: [30, 150, 255], l: .1, fx: 'cromo' },   // cromo del color de la pintura
  oxido: { g: [140, 180, 215], l: -.08 },
  carbono: { g: [110, 170, 230], l: 0 },
  satinado: { g: [135, 185, 235], l: .02 },
  caramelo: { g: [60, 165, 255], l: -.05 },
  // especiales (src/render/finishes.js), siempre al final. fx: su sombreador · m, d: color fijo (sin él, el de PINTURA) · all: baña también molduras, piezas y llantas
  platino: { g: [90, 180, 255], l: 0, fx: 'cromo', m: 0xe6eaf2, d: 0xc4cad8, all: true },
  oroliq: { g: [90, 180, 255], l: 0, fx: 'oroliq', m: 0xffc84a, d: 0xe0a02c, all: true },
  led: { g: [90, 180, 255], l: 0, fx: 'led', m: 0x14141c, d: 0x101018 },
  ledpulso: { g: [90, 180, 255], l: 0, fx: 'pulso' },   // del COLOR NEÓN
  iridis: { g: [110, 190, 255], l: 0, fx: 'iridis' },
  camaleon: { g: [110, 190, 255], l: 0, fx: 'camaleon' },
  holo: { g: [110, 190, 255], l: 0, fx: 'holo', m: 0xd8dce8, d: 0xb8bccc },
  galaxia: { g: [110, 190, 255], l: 0, fx: 'galaxia', m: 0x2a1650, d: 0x1c0f38 },
  lava: { g: [110, 190, 255], l: 0, fx: 'lava', m: 0x2c2022, d: 0x201718 },
};
for (const f of Object.values(FIN)) if (f) f.t = gradTex(f.g);
export const FIN_FX = new Set(Object.keys(FIN).filter(k => FIN[k]?.fx && k !== 'cromado'));   // no salen en los coches de la ciudad ni en los rivales: ahí el sorteo no cambia
export const finCache = new Map(), glassCache = new Map(), _c = new THREE.Color();
export const _hsl = {}, lighten = (c, l) => { if (!l) return c; _c.setHex(c).getHSL(_hsl); return _c.setHSL(_hsl.h, Math.max(0, Math.min(1, _hsl.s + Math.min(0, l))), Math.min(1, Math.max(_hsl.l * .6, _hsl.l + l))).getHex(); };   // como mucho un 40 % más oscuro: los tonos oscuros no se quedan en negro
export function finMat(f, c) { const k = f + c; let m = finCache.get(k); if (!m) finCache.set(k, m = FIN[f].fx ? finishMat(FIN[f].fx, c, FIN[f].t) : new THREE.MeshToonMaterial({ color: c, gradientMap: FIN[f].t })); return m; }
// lunas: reflejo en diagonal (dos franjas claras) pintado como luz propia, así se ve igual de día y de noche
const STRIPE = (() => { const N = 16, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const t = (x + y) / (2 * N - 2), i = (y * N + x) * 4, v = t > .5 && t < .64 ? 80 : t > .72 && t < .78 ? 55 : 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export function glassMat(c, op) { const k = c + '|' + op; let m = glassCache.get(k); if (!m) glassCache.set(k, m = new THREE.MeshToonMaterial({ color: c, gradientMap: ENV.grad, transparent: op < 1, opacity: op, depthWrite: op >= 1, emissive: 0xffffff, emissiveMap: STRIPE })); return m; }
// halo de faros y pilotos: brillo redondo que se suma (sprites; game.js los enciende según la hora y el freno)
export const HALO = (() => { const N = 32, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x + .5 - N / 2, y + .5 - N / 2) / (N / 2), i = (y * N + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.max(0, 1 - r) ** 2.2); }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
export const TAU5 = Math.PI * 2 / 5;
const glowCache = new Map(); export function glowM(c) { let m = glowCache.get(c); if (!m) glowCache.set(c, m = new THREE.MeshBasicMaterial({ color: c })); return m; }
