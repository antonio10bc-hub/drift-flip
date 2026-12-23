// Coche voxel modular: cada módulo tiene variantes intercambiables en caliente (taller con la tecla G).
// Coordenadas del coche: +z = morro, x = lateral (+x = lado izquierdo), y = altura (las ruedas tocan el suelo en y = 0).
// Config plana { módulo: variante } (+ textos de serigrafía): se guarda en localStorage y en MIS COCHES; norm() rellena lo que falte.
import * as THREE from 'three';
import { bake, disposeBaked } from './bake.js';
import { MOB } from './mobile.js';
import { VEH, VEH_KEYS } from './car-oddballs.js';
import { SPORT } from './car-sport.js';
import { STREET, TRUCKS } from './car-street.js';
import { finishMat, finishTick } from './finishes.js';

const DK = 0x1c1e2b, GL = 0x26305a, CY = 0x8ad8f0, MET = 0x5e5a64, CARB = 0x2c2c36, W = 0xf4f4ec, TIRE = 0x24242e;
const GOLD = 0xe8c870, RED = 0xd83a4a, SILV = 0xb8bcc8, YEL = 0xf2c230;
const NEON = { neon: true };   // material centinela: la caja va al grupo de neón (una malla, color animado)
const BL = { r: { blink: 'r' }, b: { blink: 'b' }, a: { blink: 'a' } };   // centinelas de luces que parpadean (sirena, balizas): no se fusionan, tick() las anima

const ENV = {};   // gradiente toon del juego (para lunas transparentes); lo pasa game.js
export function carSetup(o) { Object.assign(ENV, o); }

// ---------- colores ----------
// Pintura = capa de color que leen todos los módulos (m = principal, d = sombra, a = acento del vinilo)
const PAINTS = {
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
const PAINT0 = Object.keys(PAINTS).slice(0, 25);   // las de siempre: en PINTURA, «de serie» va justo detrás (posición que ya usan los códigos)
const PAL = Object.fromEntries(Object.entries(PAINTS).map(([k, p]) => [k, p.m]));
const NEONS = { cian: 0x40e0ff, rosa: 0xff4fd8, morado: 0xa050ff, verde: 0x50ff80, rojo: 0xff3040, ambar: 0xffb020, azul: 0x3a6aff, blanco: 0xf0f4ff, naranja: 0xff7020, lima: 0xb8ff30, turquesa: 0x30ffd0, fucsia: 0xff2090, oro: 0xffd060 };
const LUNAS = {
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
const FAROS = { blanco: 0xffffff, xenon: 0xc8dcff, amarillo: 0xffd060, azul: 0x70a0ff, verde: 0x80ffa0, rosa: 0xff90d8, morado: 0xb890ff, rojo: 0xff7060 };

// acabados: otra rampa toon (más o menos contraste) y un retoque del color
const gradTex = a => { const t = new THREE.DataTexture(new Uint8Array(a), a.length, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
const FIN = {
  brillo: null,
  mate: { g: [150, 190, 222], l: -.04 },
  metal: { g: [80, 175, 255], l: .04 },
  perla: { g: [175, 220, 255], l: .12 },
  cromado: { g: [30, 150, 255], l: .1, fx: 'cromo' },   // cromo del color de la pintura
  oxido: { g: [140, 180, 215], l: -.08 },
  carbono: { g: [110, 170, 230], l: 0 },
  satinado: { g: [135, 185, 235], l: .02 },
  caramelo: { g: [60, 165, 255], l: -.05 },
  // especiales (src/finishes.js), siempre al final. fx: su sombreador · m, d: color fijo (sin él, el de PINTURA) · all: baña también molduras, piezas y llantas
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
const FIN_FX = new Set(Object.keys(FIN).filter(k => FIN[k]?.fx && k !== 'cromado'));   // no salen en los coches de la ciudad ni en los rivales: ahí el sorteo no cambia
const finCache = new Map(), glassCache = new Map(), _c = new THREE.Color();
const _hsl = {}, lighten = (c, l) => { if (!l) return c; _c.setHex(c).getHSL(_hsl); return _c.setHSL(_hsl.h, Math.max(0, Math.min(1, _hsl.s + Math.min(0, l))), Math.min(1, Math.max(_hsl.l * .6, _hsl.l + l))).getHex(); };   // como mucho un 40 % más oscuro: los tonos oscuros no se quedan en negro
function finMat(f, c) { const k = f + c; let m = finCache.get(k); if (!m) finCache.set(k, m = FIN[f].fx ? finishMat(FIN[f].fx, c, FIN[f].t) : new THREE.MeshToonMaterial({ color: c, gradientMap: FIN[f].t })); return m; }
// lunas: reflejo en diagonal (dos franjas claras) pintado como luz propia, así se ve igual de día y de noche
const STRIPE = (() => { const N = 16, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const t = (x + y) / (2 * N - 2), i = (y * N + x) * 4, v = t > .5 && t < .64 ? 80 : t > .72 && t < .78 ? 55 : 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
function glassMat(c, op) { const k = c + '|' + op; let m = glassCache.get(k); if (!m) glassCache.set(k, m = new THREE.MeshToonMaterial({ color: c, gradientMap: ENV.grad, transparent: op < 1, opacity: op, depthWrite: op >= 1, emissive: 0xffffff, emissiveMap: STRIPE })); return m; }
// halo de faros y pilotos: brillo redondo que se suma (sprites; game.js los enciende según la hora y el freno)
export const HALO = (() => { const N = 32, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x + .5 - N / 2, y + .5 - N / 2) / (N / 2), i = (y * N + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.max(0, 1 - r) ** 2.2); }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const TAU5 = Math.PI * 2 / 5;
const glowCache = new Map(); function glowM(c) { let m = glowCache.get(c); if (!m) glowCache.set(c, m = new THREE.MeshBasicMaterial({ color: c })); return m; }

// ---------- fuente 3×5 para dorsales, banda del parabrisas y matrícula ----------
const FONT = {};
'A25755 B65656 C34443 D65556 E74647 F74644 G34553 H55755 I72227 J11152 K55655 L44447 M57755 N65555 Ñ70655 O25552 P65644 Q25563 R65655 S34216 T72222 U55557 V55552 W55775 X55255 Y55222 Z71247 075557 126227 261247 361216 455711 574616 634652 771222 825252 925316 -00700 !22202 .00002 ?61202'
  .split(' ').forEach(s => { FONT[s[0]] = [...s.slice(1)].map(Number); }); FONT[' '] = [0, 0, 0, 0, 0];
const clean = (s, max) => String(s || '').toUpperCase().split('').filter(ch => FONT[ch]).join('').slice(0, max);
function textRows(s, fg, bg, pad = 1) {   // texto → filas de caracteres (fg letra, bg fondo)
  const rows = []; const w = s.length * 4 - 1 + pad * 2;
  for (let j = -pad; j < 5 + pad; j++) {
    let r = '';
    for (let i = -pad; i < w - pad; i++) { const ci = Math.floor(i / 4), cx = i % 4, g = j >= 0 && j < 5 && i >= 0 && ci < s.length && cx < 3 ? FONT[s[ci]][j] : 0; r += (g >> (2 - cx)) & 1 ? fg : bg; }
    rows.push(r);
  }
  return rows;
}

// ---------- serigrafías: mapas de píxeles → cajas finas (las celdas seguidas del mismo color, una sola caja) ----------
// o: centro, u: eje "derecha" del dibujo, v: eje "arriba" (ejes del coche con signo: 'x','-x','y','z','-z')
const AX = { x: [0, 1], '-x': [0, -1], y: [1, 1], '-y': [1, -1], z: [2, 1], '-z': [2, -1] };
let zAxis = -1;   // eje del grosor de la serigrafía que se está estampando: sus píxeles solo crecen en ese eje (si no, los vecinos se solapan)
function stamp(put, rows, pal, o, u, v, px, th = .02) {
  zAxis = 3 - AX[u][0] - AX[v][0]; try { stamp0(put, rows, pal, o, u, v, px, th); } finally { zAxis = -1; }
}
function stamp0(put, rows, pal, o, u, v, px, th) {
  const H = rows.length, Wd = Math.max(...rows.map(r => r.length)), [ua, us] = AX[u], [va, vs] = AX[v], na = 3 - ua - va;
  for (let j = 0; j < H; j++) {
    const r = rows[j];
    for (let i = 0; i < r.length;) {
      const ch = r[i]; if (pal[ch] == null) { i++; continue; }
      let e = i; while (e + 1 < r.length && r[e + 1] === ch) e++;
      const cu = ((i + e) / 2 - (Wd - 1) / 2) * px * us, cv = ((H - 1) / 2 - j) * px * vs, sz = [0, 0, 0], p = [...o];
      sz[ua] = (e - i + 1) * px; sz[va] = px; sz[na] = th; p[ua] += cu; p[va] += cv;
      put(sz[0], sz[1], sz[2], pal[ch], p[0], p[1], p[2], false);
      i = e + 1;
    }
  }
}
const GEN = (h, w, f) => Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => f(i, j)).join(''));
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const SPR = {   // lados: la izquierda del dibujo es el morro
  kana: ['.a.a.' + '.' + 'a..a.' + '.' + 'aaaa.' + '.' + '.a...', '.a..a' + '.' + 'a..a.' + '.' + '...a.' + '.' + '.a...', '.aa..' + '.' + 'a..a.' + '.' + '...a.' + '.' + '.aa..',
    '.a.a.' + '.' + '...a.' + '.' + '..a..' + '.' + '.a.a.', '.a...' + '.' + '..a..' + '.' + '.a...' + '.' + '.a...', '.a...' + '.' + '.a...' + '.' + 'a....' + '.' + '.a...'],
  tribal: ['aa........................', '.aaaa.......aa............', '..aaaaaa...aaaa.....aa....', '...aaaaaaaaaaaaaaaaaaaaaa.', '.....aaaa......aaaa....aaa', '........................aa'],
  estrellas: ['..a........a.........a...', '.aaa......aaa.......aaa..', 'aaaaa....aaaaa.....aaaaa.', '.aaa......aaa.......aaa..', '.a.a......a.a.......a.a..'],
  ajedrez: GEN(2, 20, (i, j) => (i + j) % 2 ? 'k' : 'w'),
  degradado: GEN(6, 28, (i, j) => (i / 27) * 16 > BAYER[j % 4][i % 4] + .5 ? 'a' : '.'),
  grafiti: ['.rrr..yyy...ccc..ppp.', 'rrrrryyyyy.ccccc.pppp', 'rr.rryy.yy.cc....pp.p', 'rrrrryyyy..cc.cc.ppp.', 'rr.rryy.yy.ccccc.pp..', 'rr.rryyyyy..ccc..pp..'],
  chevrones: GEN(6, 24, (i, j) => (i + j) % 6 < 3 ? 'y' : 'k'),
  tiburon: ['.kkkkkkkkkkkkkkkkkkkkkkkk.', 'kwwkwwkwwkwwkwwkwwkwwkwwkk', 'kkwkkwkkwkkwkkwkkwkkwkkwkk', '.kkkkkkkkkkkkkkkkkkkkkkkk.'],
};
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };   // azar fijo: el dibujo sale siempre igual
Object.assign(SPR, {
  oleaje: ['....aa.........aa.........aa..', '..aaaaa......aaaaa......aaaaa.', '.aaw.aaa....aaw.aaa....aaw.aaa', 'aaw...aa...aaw...aa...aaw...aa', 'aaaw...aa.aaaaw...aa.aaaaw...a', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'],
  cerezos: ['.p.p......................p.p.', 'ppwpp...p.p..........p...ppwpp', '.ppp...ppwpp...p.p......p.ppp.', '..p..p..ppp...ppwpp..........p', '......p..p.....ppp....p.p.....', '...p.............p...ppwpp..p.'],
  dragon: ['aaa......................aa...', 'ayaaa...aaa......aaa....a..a..', 'aaaaaa.aaaaa....aaaaa..a....a.', '.a.aaaaaa.aaa..aaa.aaa.a...aa.', '....aaaa...aaaaaa...aaaa......', '......a.....aaaa.....aa.......'],
  relampago: ['...................aaaaaaaaaaa', '............aaaaaaaaaaaa......', 'aaaaaaaa...aaaaa..............', '..aaaaaaaaaaaaaaaaaa..........', '.........aaaa...aaaaaaaa......', '....................aaaaaaaaaa'],
  huesos: ['.www....................www...', 'wwwww..ww......ww......wwwww..', 'wkwkw.wwwwwwwwwwww.....wkwkw..', 'wwwww.wwwwwwwwwwww.....wwwww..', '.wkw...ww......ww.......wkw...'],
  goteo: GEN(6, 30, (i, j) => j < 1 + Math.floor(hash(i, 3) * 5.4) ? 'a' : '.'),
  mosaico: GEN(5, 26, (i, j) => 'rycpgwoa'[hash((i / 3 | 0) + (j / 2 | 0) * 7, j / 2 | 0) * 8 | 0]),
  llamarada: GEN(6, 30, (i, j) => { const k = i / 30 + Math.abs(j - 3) * .1 + hash(i >> 1, j) * .22; return k < .4 ? 'y' : k < .62 ? 'o' : k < .84 ? 'r' : '.'; }),
  latido: ['...........a..................', '..........aaa.................', '..........a.a.......a.........', 'aaaaaaaaaaa.a..aaaaaaaaaaaaaaa', '............a.aa....a.........', '............aaa...............'],
});
// vinilos de costado entero: del morro (izquierda) a la cola; la segunda cifra de cada uno, su parte del capó
const SW = 58, WRAP = {
  retro: { f: (i, j) => { const k = j + (i > 34 ? -Math.min(4, (i - 34) / 3 | 0) : 0); return k === 1 ? 'y' : k === 2 ? 'o' : k === 3 ? 'r' : '.'; }, c: i => i > 6 && i < 14 ? 'yyoorr'[(i - 7) * 6 / 7 | 0] : '.' },
  cebra: { f: (i, j) => (i + Math.round(Math.sin(j * .9 + i * .35) * 1.4) + j) % 6 < 2 ? 'k' : '.', c: (i, j) => (j + Math.round(Math.sin(i * .8) * 1.3) + 9) % 4 < 1 ? 'k' : '.' },
  leopardo: { f: (i, j) => { const h = hash(i >> 1, (j + (i >> 1 & 1)) >> 1); return h < .34 ? 'k' : h < .46 ? 'a' : '.'; }, c: (i, j) => { const h = hash((i >> 1) + 40, j >> 1); return h < .3 ? 'k' : h < .42 ? 'a' : '.'; } },
  salpicado: { f: (i, j) => hash(i >> 1, j) < (i / SW) ** 1.6 * 1.05 ? 'a' : '.', c: () => '.' },
  pixel: { f: (i, j) => { const h = hash(i / 3 | 0, j / 2 | 0); return h < .28 ? 'a' : h < .5 ? 'd' : h < .6 ? 'k' : '.'; }, c: (i, j) => { const h = hash((i / 3 | 0) + 50, j / 2 | 0); return h < .28 ? 'a' : h < .5 ? 'd' : h < .6 ? 'k' : '.'; } },
  marea: { f: (i, j) => { const y = 5 - j, s = 2.4 + Math.sin(i * .42) * 1.5; return y < s - 1 ? 'a' : y < s ? 'w' : '.'; }, c: (i, j) => { const s = 3 + Math.sin(i * .7) * 1.4; return j < s - 1 ? 'a' : j < s ? 'w' : '.'; } },
  zigzag: { f: (i, j) => { const k = Math.abs(i % 10 - 5); return j === k || j === k + 1 ? 'a' : '.'; }, c: (i, j) => { const k = Math.abs(i % 8 - 4) + 3; return j === k || j === k + 1 ? 'a' : '.'; } },
  placa: { f: (i, j) => j === [1, 4, 2, 3][(i / 7 | 0) % 4] || (i % 7 === 0 && j > 0 && j < 5) ? 'c' : i % 14 === 3 && j === 5 ? 'y' : '.', c: (i, j) => (i % 5 === 2 && j < 8) || (j === 4 && i % 10 < 6) ? 'c' : '.' },   // circuito impreso
};
const wrapCache = {}, wrapRows = k => wrapCache[k] ??= [GEN(6, SW, WRAP[k].f), GEN(11, 21, WRAP[k].c)];
const TOP = {   // capó y techo (vistos desde arriba, la parte de arriba del dibujo es el morro)
  sol: GEN(10, 21, (i, j) => { const dx = i - 10, dy = 10 - j, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); return r < 3.6 ? 'r' : r < 11 && Math.floor(a / (Math.PI / 9)) % 2 === 0 ? 'r' : '.'; }),
  calavera: ['..wwwww..', '.wwwwwww.', 'wwwwwwwww', 'wkkwwwkkw', 'wkkwwwkkw', 'wwwwkwwww', '.wwwwwww.', '..wkwkw..', '..wwwww..'],
  ojos: ['kk.........kk', 'wwkk.....kkww', 'wwwwk...kwwww', 'wwkkw...wkkww', 'wwkkw...wkkww', '.www.....www.'],
  llamas: ['yyyyyyyyyyyyyyyyyyyyyy', 'yyoyyyoyyyyoyyyoyyyoyy', 'oyooyoooyyoooyoooyooyo', 'ooorooroooorooroooroor', '.orr.orr..orr.orr.orr.', '.rr...rr..rr...rr..rr.', '..r....r...r....r...r.'],
  novato: ['y...g', 'yy.gg', 'yyggg', 'yyggg', '.ygg.'],
  estrella: ['....a....', '....a....', '...aaa...', 'aaaaaaaaa', '.aaaaaaa.', '..aaaaa..', '..aa.aa..', '.aa...aa.', '.a.....a.'],
  ajedrez: GEN(8, 12, (i, j) => (i + j) % 2 ? 'k' : 'w'),
};
Object.assign(TOP, {
  gato: ['a.......a', 'aa.....aa', 'aaaaaaaaa', 'aawaaawaa', 'aakaaakaa', 'aaaapaaaa', 'waaaaaaaw', '.aaaaaaa.', '..aaaaa..'],
  corona: ['a...a...a', 'aa.aaa.aa', 'aaaaaaaaa', 'aaraaaraa', 'aaaaaaaaa', '.........', 'aaaaaaaaa'],
  corazon: ['.rr...rr.', 'rwwr.rrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'],
  trueno: ['....aaaa.', '...aaaa..', '..aaaa...', '.aaaaaaa.', '...aaaa..', '..aaa....', '.aaa.....', '.aa......', '.a.......'],
  fantasma: ['..wwwww..', '.wwwwwww.', 'wwkwwwkww', 'wwkwwwkww', 'wwwwwwwww', 'wwwkkkwww', 'wwwwwwwww', 'wwwwwwwww', 'w.ww.ww.w'],
  as: ['....k....', '...kkk...', '..kkkkk..', '.kkkkkkk.', 'kkkkkkkkk', 'kkkkkkkkk', '.kk.k.kk.', '...kkk...'],
  diana: GEN(9, 9, (i, j) => { const r = Math.hypot(i - 4, j - 4); return r < 1.2 ? 'r' : r < 2.6 ? 'w' : r < 3.6 ? 'r' : r < 4.6 ? 'w' : '.'; }),
  dado: ['wwwwwwwww', 'wkkwwwkkw', 'wkkwwwkkw', 'wwwwwwwww', 'wwwkkkwww', 'wwwwwwwww', 'wkkwwwkkw', 'wkkwwwkkw', 'wwwwwwwww'],
  marciano: ['..g...g..', '...g.g...', '..ggggg..', '.ggkgkgg.', 'ggggggggg', 'g.ggggg.g', 'g.g...g.g', '...g.g...'],
  sonrisa: ['..yyyyy..', '.yyyyyyy.', 'yykyyykyy', 'yykyyykyy', 'yyyyyyyyy', 'ykyyyyyky', 'yykkkkkyy', '.yyyyyyy.', '..yyyyy..'],
});
function roundel(n, fg = 'k', bg = 'w') {   // dorsal: placa con esquinas recortadas
  const t = textRows(String(n), fg, bg, 1), w = t[0].length + 2, rows = [bg.repeat(w), ...t.map(r => bg + r + bg), bg.repeat(w)];
  const H = rows.length; return rows.map((r, j) => (j === 0 || j === H - 1) ? '.' + r.slice(1, -1) + '.' : r);
}

// ---------- módulos ----------
// Cada variante: (g, P, put, c, X) -> añade piezas. put(w,h,d,color,x,y,z,hull,mat). c = config, X = ayudas (luces, techo...).
// Las que definen puntas de alerón o salidas de escape devuelven esos puntos.
const MODULES = {
  cuerpo: { label: 'CUERPO', v: {
    serie: (g, P, put) => { put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.86, .24, 1.1, P.m, 0, .88, -1.6); },
    ancho: (g, P, put) => {
      put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.86, .24, 1.1, P.m, 0, .88, -1.6);
      for (const z of [1.4, -1.4]) for (const s of [1, -1]) { put(.16, .34, 1.06, P.m, s * 1.02, .62, z); put(.18, .06, 1.1, DK, s * 1.03, .44, z); }
    },
    shooting: (g, P, put, c) => {   // shooting brake: trasera alargada y cuadrada
      put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.86, .5, 1.3, P.m, 0, 1.0, -1.5); put(1.5, .3, .9, P.gl, 0, 1.12, -1.3);
    },
    muscle: (g, P, put) => { put(1.96, .5, 4.4, P.m, 0, .6, 0); put(1.9, .2, 1.1, P.m, 0, .94, -1.6); put(1.98, .06, 4.3, P.d, 0, .78, 0, false); },
    rally: (g, P, put) => {
      put(1.9, .42, 4.4, P.m, 0, .62, 0); put(1.86, .24, 1.1, P.m, 0, .94, -1.6);
      for (const z of [1.4, -1.4]) for (const s of [1, -1]) put(.12, .2, 1.0, DK, s * 1.0, .76, z);
      for (const s of [1, -1]) put(.36, .3, .04, RED, s * .88, .28, -1.92, false);   // faldillas
    },
    cuna: (g, P, put) => {   // cuña ochentera: morro escalonado muy bajo
      put(1.9, .36, 4.4, P.m, 0, .53, 0); put(1.86, .14, 1.5, P.m, 0, .78, 1.2); put(1.86, .3, 1.4, P.m, 0, .86, -1.5); put(1.92, .05, 4.3, DK, 0, .6, 0, false);
    },
    remaches: (g, P, put) => {   // ensanche atornillado: aletines añadidos con remaches
      put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.86, .24, 1.1, P.m, 0, .88, -1.6);
      for (const z of [1.4, -1.4]) for (const s of [1, -1]) {
        put(.2, .4, 1.24, P.d, s * 1.04, .6, z); put(.22, .06, 1.28, DK, s * 1.05, .42, z);
        for (const dz of [-.5, -.25, 0, .25, .5]) put(.03, .04, .04, MET, s * 1.15, .74, z + dz, false);
      }
    },
    furgo: (g, P, put) => {   // furgoneta: caja trasera alta con ventanilla corrida
      put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.86, .62, 2.3, P.m, 0, 1.08, -1.05);
      for (const s of [1, -1]) put(.02, .2, 1.4, P.gl, s * .935, 1.15, -.95, false);
    },
    pickup: (g, P, put) => {   // pickup: caja abierta detrás de la cabina
      put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.74, .04, .86, DK, 0, .79, -1.78, false);
      for (const s of [1, -1]) put(.08, .2, .86, P.m, s * .91, .89, -1.76); put(1.9, .22, .08, P.m, 0, .88, -2.17);
    },
    hatch: (g, P, put) => {   // compacto de rally: portón trasero que sigue la línea del techo
      put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.86, .5, .86, P.m, 0, 1.02, -1.77); put(1.48, .1, .86, P.m, 0, 1.3, -1.77);
      put(1.4, .24, .04, P.gl, 0, 1.1, -2.205, false); for (const s of [1, -1]) put(.02, .22, .6, P.gl, s * .935, 1.07, -1.7, false);
    },
    jeep: (g, P, put) => {   // todoterreno: caja trasera alta con ventanillas y aletines de goma
      put(1.9, .46, 4.4, P.m, 0, .58, 0); put(1.86, .6, 2.0, P.m, 0, 1.08, -1.2);
      for (const s of [1, -1]) { put(.02, .22, 1.2, P.gl, s * .935, 1.15, -1.2, false); for (const z of [1.4, -1.4]) put(.14, .1, 1.1, DK, s * 1.0, .84, z); }
    },
    aletas: (g, P, put) => {   // clásico de los 50: aletas traseras con piloto y moldura cromada
      put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.86, .24, 1.1, P.m, 0, .88, -1.6);
      for (const s of [1, -1]) { put(.1, .3, 1.0, P.m, s * .88, 1.08, -1.7); put(.08, .1, .1, RED, s * .88, 1.12, -2.2, false); put(.02, .04, 4.0, SILV, s * .96, .62, 0, false); }
    },
  }, n: { cuna: 'CUÑA', hatch: 'COMPACTO', shooting: 'SHOOTING BRAKE', remaches: 'ENSANCHE REMACHES', furgo: 'FURGONETA', jeep: 'TODOTERRENO', aletas: 'ALETAS 50S' } },
  capo: { label: 'CAPÓ', v: {
    serie: (g, P, put) => { put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8); },
    toma: (g, P, put) => { put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8); put(.7, .2, .6, P.d, 0, 1.04, 1.25); put(.5, .1, .06, DK, 0, 1.06, 1.56, false); },
    carbono: (g, P, put) => { put(1.82, .2, 1.5, CARB, 0, .86, 1.35); put(1.5, .14, .9, CARB, 0, .98, .8); for (const x of [-.45, .45]) for (let i = 0; i < 3; i++) put(.36, .03, .08, DK, x, .97, 1.1 + i * .18, false); },
    rejilla: (g, P, put) => { put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8); for (let i = 0; i < 5; i++) put(1.1, .03, .08, DK, 0, .97, .85 + i * .2, false); },
    compresor: (g, P, put) => {
      put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8);
      put(.6, .3, .7, MET, 0, 1.1, 1.0); put(.5, .2, .3, DK, 0, 1.34, 1.05); put(.4, .06, .2, GOLD, 0, 1.46, 1.05, false);
    },
    pintado: (g, P, put) => { put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8); put(1.1, .02, 1.3, P.a, 0, .97, 1.35, false); put(.9, .02, .8, P.a, 0, 1.06, .8, false); },
    cierres: (g, P, put) => {   // cierres de capó de competición
      put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8);
      for (const s of [1, -1]) { put(.1, .03, .1, MET, s * .6, .97, 1.95, false); put(.04, .05, .04, SILV, s * .6, 1.0, 1.95, false); put(.12, .02, .03, RED, s * .6, .975, 1.86, false); }
    },
    shaker: (g, P, put) => {   // toma de aire que sale del motor a través del capó
      put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8);
      put(.56, .2, .64, DK, 0, 1.12, 1.15); put(.44, .12, .02, 0x101018, 0, 1.14, 1.48, false); put(.5, .03, .5, P.a, 0, 1.235, 1.12, false);
    },
    v8: (g, P, put) => {   // motor a la vista: compresor cromado con trompetas
      put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8);
      put(.7, .22, .56, SILV, 0, 1.12, 1.15); put(.62, .08, .5, DK, 0, 1.26, 1.15, false);
      for (const x of [-.22, 0, .22]) for (const z of [1.02, 1.28]) put(.1, .16, .1, SILV, x, 1.36, z, false);
    },
    figura: (g, P, put) => {   // figura cromada en la punta del capó
      put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8);
      put(.06, .1, .12, SILV, 0, 1.01, 1.98); put(.04, .06, .22, GOLD, 0, 1.08, 2.0, false); put(.16, .02, .06, GOLD, 0, 1.1, 1.94, false);
    },
  }, n: { toma: 'TOMA DE AIRE', compresor: 'COMPRESOR', v8: 'MOTOR V8', shaker: 'TOMA SHAKER', figura: 'FIGURA CROMADA' } },
  techo: { label: 'TECHO', v: {
    coupe: (g, P, put) => { put(1.62, .46, 1.9, P.gl, 0, 1.0, -.4); put(1.4, .1, .5, P.cy, 0, 1.1, .45, false); put(1.48, .14, 1.3, P.m, 0, 1.3, -.5); },
    targa: (g, P, put) => { put(1.62, .46, 1.9, P.gl, 0, 1.0, -.4); put(1.4, .1, .5, P.cy, 0, 1.1, .45, false); put(1.48, .14, .6, DK, 0, 1.3, -.15); put(1.48, .16, .5, P.m, 0, 1.3, -.88); },
    descapotable: (g, P, put) => {
      put(1.6, .32, .12, P.gl, 0, 1.05, .4); put(1.3, .06, .08, P.cy, 0, 1.12, .47, false);
      for (const s of [1, -1]) { put(.5, .14, .5, DK, s * .4, .84, -.5); put(.5, .5, .14, DK, s * .4, 1.02, -.78); }
      put(1.5, .1, .1, MET, 0, 1.32, -.95); for (const s of [1, -1]) put(.1, .42, .1, MET, s * .7, 1.1, -.95);
    },
    ventilado: (g, P, put) => { put(1.62, .46, 1.9, P.gl, 0, 1.0, -.4); put(1.4, .1, .5, P.cy, 0, 1.1, .45, false); put(1.48, .14, 1.3, P.m, 0, 1.3, -.5); put(.5, .14, .5, P.d, 0, 1.42, -.2); put(.36, .08, .04, DK, 0, 1.43, .06, false); },
    baca: (g, P, put) => {   // portaequipajes con caja
      put(1.62, .46, 1.9, P.gl, 0, 1.0, -.4); put(1.4, .1, .5, P.cy, 0, 1.1, .45, false); put(1.48, .14, 1.3, P.m, 0, 1.3, -.5);
      for (const s of [1, -1]) put(.06, .06, 1.4, MET, s * .66, 1.42, -.5, false); for (const z of [-1.0, 0]) put(1.4, .06, .06, MET, 0, 1.42, z, false);
      put(1.0, .34, .9, DK, 0, 1.54, -.5);
    },
    burbuja: (g, P, put) => { put(1.62, .46, 1.9, P.gl, 0, 1.0, -.4); put(1.4, .1, .5, P.cy, 0, 1.1, .45, false); put(1.48, .1, 1.3, P.m, 0, 1.28, -.5); for (const s of [1, -1]) put(.6, .1, 1.1, P.m, s * .38, 1.36, -.5); },
  }, n: { coupe: 'COUPÉ' } },
  accesorio: { label: 'EN EL TECHO', v: {
    ninguno: () => {},
    aleta: (g, P, put, c, X) => { if (X.top == null) return; put(.06, .1, .34, P.d, 0, X.top + .05, -.95); put(.06, .06, .16, P.d, 0, X.top + .13, -1.02); },
    naca: (g, P, put, c, X) => { if (X.top == null) return; put(.44, .06, .56, P.d, 0, X.top + .03, -.3); put(.32, .04, .04, DK, 0, X.top + .05, -.03, false); },
    skate: (g, P, put, c, X) => {   // monopatín en la baca
      if (X.top == null) return; const y = X.top;
      for (const z of [-1.0, 0]) { put(1.2, .04, .05, MET, 0, y + .05, z, false); for (const s of [1, -1]) put(.05, .08, .05, MET, s * .58, y + .02, z, false); }
      put(.42, .04, 1.5, P.a, 0, y + .17, -.5); put(.44, .02, 1.5, DK, 0, y + .195, -.5, false);
      for (const z of [-.05, -.95]) { put(.34, .04, .06, SILV, 0, y + .13, z, false); for (const s of [1, -1]) put(.06, .08, .08, W, s * .19, y + .1, z, false); }
    },
    surf: (g, P, put, c, X) => {
      if (X.top == null) return; const y = X.top;
      for (const z of [-1.0, .1]) put(1.3, .04, .06, MET, 0, y + .04, z, false);
      put(.52, .05, 2.0, W, 0, y + .1, -.45); put(.08, .055, 2.0, P.a, 0, y + .1, -.45, false); put(.36, .05, .2, W, 0, y + .1, .64);
      for (const z of [-.8, -.1]) put(.56, .03, .06, DK, 0, y + .13, z, false);
    },
    antena: (g, P, put, c, X) => { if (X.top == null) return; put(.03, .7, .03, DK, .55, X.top + .35, -1.05, false); put(.08, .08, .08, RED, .55, X.top + .72, -1.05); },
    rueda: (g, P, put, c, X) => { if (X.top == null) return; put(.7, .18, .7, TIRE, 0, X.top + .09, -.6); put(.36, .19, .36, SILV, 0, X.top + .1, -.6, false); },
    snorkel: (g, P, put) => { put(.12, .44, .12, DK, .98, .78, .9); put(.12, .6, .12, DK, .98, 1.2, .66); put(.16, .12, .26, DK, .98, 1.52, .74); put(.12, .08, .02, 0x101018, .98, 1.52, .875, false); },
  }, n: { naca: 'TOMA NACA', aleta: 'ALETA DE TIBURÓN', skate: 'MONOPATÍN', surf: 'TABLA DE SURF', rueda: 'RUEDA DE REPUESTO' } },
  retro: { label: 'RETROVISORES', v: {
    serie: (g, P, put, c, X) => { for (const s of [1, -1]) { put(.16, .1, .14, DK, s * .98, X.my - .06, .3); put(.14, .04, .05, DK, s * .86, X.my - .07, .3, false); } },
    aero: (g, P, put, c, X) => { for (const s of [1, -1]) { put(.16, .04, .06, DK, s * .86, X.my - .08, .32, false); put(.2, .07, .1, CARB, s * 1.0, X.my - .04, .3); } },
    aleta: (g, P, put) => { for (const s of [1, -1]) { put(.03, .16, .03, DK, s * .78, 1.04, 1.75, false); put(.12, .08, .06, P.m, s * .8, 1.14, 1.75); put(.08, .05, .02, 0xd8e8f0, s * .8, 1.14, 1.72, false); } },
    ninguno: () => {},
  }, n: { aleta: 'EN LAS ALETAS' } },
  ventana: { label: 'VENTANAS', v: {
    ninguna: () => {},
    red: (g, P, put, c, X) => {   // red de ventanilla en el lado del piloto (derecha, -x)
      if (!X.cab) return;
      for (let z = -.3; z <= .41; z += .14) put(.02, .4, .025, DK, -.825, 1.0, z, false);
      for (const y of [.84, .96, 1.08, 1.2]) put(.02, .025, .76, DK, -.825, y, .05, false);
    },
    lamas: (g, P, put, c, X) => { if (!X.cab) return; for (let y = .84; y < 1.22; y += .07) put(1.5, .03, .08, DK, 0, y, -1.38, false); },
    parasol: (g, P, put, c, X) => { if (!X.cab) return; put(1.56, .05, .24, DK, 0, 1.25, .66); },
    deflectores: (g, P, put, c, X) => { if (!X.cab) return; for (const s of [1, -1]) put(.05, .05, 1.4, DK, s * .83, 1.2, -.25, false); },
  }, n: { red: 'RED DE VENTANILLA', lamas: 'LAMAS TRASERAS', parasol: 'VISERA', deflectores: 'DEFLECTORES' } },
  aleron: { label: 'ALERÓN', v: {
    gt: (g, P, put) => {
      put(.1, .26, .14, DK, .72, 1.12, -1.95); put(.1, .26, .14, DK, -.72, 1.12, -1.95); put(2.0, .08, .42, P.m, 0, 1.28, -2.0);
      put(.1, .2, .5, DK, .99, 1.33, -2.0, false); put(.1, .2, .5, DK, -.99, 1.33, -2.0, false);
      return { tips: [[1.0, 1.3, -2.0], [-1.0, 1.3, -2.0]] };
    },
    pato: (g, P, put) => { put(1.8, .1, .34, P.d, 0, 1.05, -2.02); put(1.7, .08, .1, DK, 0, 1.1, -2.17, false); return { tips: [[.9, 1.08, -2.1], [-.9, 1.08, -2.1]] }; },
    gigante: (g, P, put) => {
      for (const s of [1, -1]) put(.1, .6, .14, DK, s * .7, 1.28, -1.95);
      put(2.3, .08, .5, P.a, 0, 1.6, -2.05); put(2.3, .06, .2, P.m, 0, 1.68, -2.22);
      put(.1, .32, .64, DK, 1.15, 1.62, -2.05, false); put(.1, .32, .64, DK, -1.15, 1.62, -2.05, false);
      return { tips: [[1.16, 1.62, -2.05], [-1.16, 1.62, -2.05]] };
    },
    ninguno: () => ({ tips: [[.75, 1.3, -1.1], [-.75, 1.3, -1.1]] }),
    doble: (g, P, put) => {
      for (const s of [1, -1]) put(.1, .5, .14, DK, s * .72, 1.22, -1.95);
      put(2.0, .08, .4, P.m, 0, 1.3, -2.0); put(2.0, .08, .36, P.a, 0, 1.5, -2.06);
      for (const s of [1, -1]) put(.1, .4, .6, DK, s * 1.0, 1.42, -2.02, false);
      return { tips: [[1.02, 1.5, -2.05], [-1.02, 1.5, -2.05]] };
    },
    cisne: (g, P, put) => {   // soportes que bajan desde arriba
      for (const s of [1, -1]) { put(.08, .5, .1, MET, s * .6, 1.24, -1.88); put(.08, .08, .26, MET, s * .6, 1.48, -1.98, false); }
      put(2.1, .08, .46, CARB, 0, 1.44, -2.08); for (const s of [1, -1]) put(.08, .3, .6, CARB, s * 1.05, 1.4, -2.08, false);
      return { tips: [[1.06, 1.44, -2.08], [-1.06, 1.44, -2.08]] };
    },
    techo: (g, P, put) => { put(1.5, .08, .4, P.d, 0, 1.38, -1.18); for (const s of [1, -1]) put(.08, .14, .4, DK, s * .74, 1.36, -1.18, false); return { tips: [[.76, 1.38, -1.2], [-.76, 1.38, -1.2]] }; },
    neon: (g, P, put) => {   // GT con canto de neón
      for (const s of [1, -1]) put(.1, .32, .14, DK, s * .72, 1.15, -1.95);
      put(2.1, .08, .44, CARB, 0, 1.34, -2.02); put(2.1, .04, .04, 0, 0, 1.34, -2.26, false, NEON);
      for (const s of [1, -1]) { put(.1, .24, .56, DK, s * 1.06, 1.38, -2.02, false); put(.03, .03, .56, 0, s * 1.12, 1.5, -2.02, false, NEON); }
      return { tips: [[1.07, 1.38, -2.02], [-1.07, 1.38, -2.02]] };
    },
  }, n: { gt: 'GT', pato: 'COLA DE PATO', cisne: 'CUELLO DE CISNE', techo: 'DE TECHO', neon: 'GT NEÓN' } },
  paraD: { label: 'PARACHOQUES DEL.', v: {
    serie: (g, P, put) => { put(1.98, .14, .32, DK, 0, .34, 2.14); },
    splitter: (g, P, put) => { put(1.98, .14, .32, DK, 0, .38, 2.14); put(2.14, .05, .5, CARB, 0, .26, 2.26); for (const s of [1, -1]) put(.3, .05, .22, CARB, s * .92, .5, 2.18); },
    bullbar: (g, P, put) => { put(1.98, .14, .32, DK, 0, .34, 2.14); put(1.6, .08, .08, MET, 0, .56, 2.42); put(1.6, .08, .08, MET, 0, .34, 2.42); for (const x of [-.5, 0, .5]) put(.08, .3, .08, MET, x, .45, 2.42, false); for (const s of [1, -1]) put(.08, .08, .26, MET, s * .7, .45, 2.3, false); },
    labio: (g, P, put) => { put(1.98, .14, .32, DK, 0, .38, 2.14); put(2.0, .06, .34, P.a, 0, .28, 2.2); },
    faros: (g, P, put) => { put(1.98, .14, .32, DK, 0, .34, 2.14); put(1.5, .06, .06, MET, 0, .52, 2.36, false); for (const x of [-.54, -.18, .18, .54]) { put(.28, .24, .1, DK, x, .62, 2.38); put(.2, .16, .02, 0, x, .62, 2.44, false, glowM(0xfff6c0)); } },
    tubo: (g, P, put) => { put(1.98, .14, .32, DK, 0, .34, 2.14); put(1.8, .1, .1, MET, 0, .38, 2.36); for (const s of [1, -1]) put(.1, .1, .3, MET, s * .86, .38, 2.24, false); },
    canards: (g, P, put) => {
      put(1.98, .14, .32, DK, 0, .38, 2.14); put(2.1, .05, .42, CARB, 0, .27, 2.24);
      for (const s of [1, -1]) for (const [y, w] of [[.5, .3], [.62, .24]]) put(w, .04, .2, CARB, s * (.96 + w / 2 - .1), y, 2.12);
    },
    kaido: (g, P, put) => {   // morro bosozoku: babero largo que sube hacia delante
      put(1.98, .14, .32, DK, 0, .34, 2.14);
      put(1.9, .1, .5, P.d, 0, .3, 2.5); put(1.9, .12, .4, P.d, 0, .4, 2.86); put(1.9, .16, .3, P.d, 0, .54, 3.12); put(1.9, .06, .1, P.a, 0, .64, 3.26, false);
    },
    cabrestante: (g, P, put) => {
      put(1.98, .14, .32, DK, 0, .34, 2.14); put(1.7, .16, .16, MET, 0, .4, 2.4); for (const s of [1, -1]) put(.08, .42, .08, MET, s * .72, .62, 2.4);
      put(.5, .2, .2, DK, 0, .4, 2.52); put(.06, .1, .06, RED, 0, .3, 2.64, false);
    },
    cromo: (g, P, put) => { put(2.04, .18, .3, SILV, 0, .36, 2.18); for (const s of [1, -1]) put(.14, .22, .12, SILV, s * .5, .4, 2.36); },
  }, n: { labio: 'LABIO', faros: 'FAROS DE RALLY', bullbar: 'DEFENSA', kaido: 'MORRO KAIDO', cabrestante: 'CABRESTANTE', cromo: 'CROMADO' } },
  paraT: { label: 'PARACHOQUES TRAS.', v: {
    serie: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); },
    difusor: (g, P, put) => { put(1.98, .16, .3, DK, 0, .44, -2.16); put(1.6, .06, .4, CARB, 0, .3, -2.2); for (const x of [-.6, -.2, .2, .6]) put(.05, .16, .4, CARB, x, .32, -2.2, false); },
    gancho: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); put(.14, .14, .3, RED, .62, .36, -2.4); put(.14, .06, .1, RED, .62, .26, -2.5, false); },
    tubo: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); put(1.8, .1, .1, MET, 0, .36, -2.38); for (const s of [1, -1]) put(.1, .1, .3, MET, s * .86, .36, -2.26, false); },
    ancho: (g, P, put) => { put(2.1, .22, .34, P.d, 0, .38, -2.16); for (const s of [1, -1]) put(.3, .1, .04, RED, s * .8, .44, -2.34, false); },
    rejilla: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); put(1.4, .14, .04, CARB, 0, .58, -2.22, false); for (const x of [-.5, -.25, 0, .25, .5]) put(.04, .14, .05, MET, x, .58, -2.23, false); },
    anilla: (g, P, put) => {   // anilla colgante (tsurikawa)
      put(1.98, .16, .3, DK, 0, .4, -2.16); put(.04, .16, .04, DK, -.55, .26, -2.3, false);
      for (const [y, h] of [[.18, .03], [.04, .03]]) put(.03, h, .16, GOLD, -.55, y, -2.3, false); for (const z of [-2.23, -2.37]) put(.03, .14, .03, GOLD, -.55, .11, z, false);
    },
    faldillas: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); for (const s of [1, -1]) { put(.34, .32, .04, P.a, s * .88, .3, -1.92); put(.3, .05, .045, DK, s * .88, .2, -1.92, false); } },
    repuesto: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); put(.62, .62, .2, TIRE, .58, .8, -2.36); put(.32, .32, .21, SILV, .58, .8, -2.36, false); },
    cromo: (g, P, put) => { put(2.04, .18, .3, SILV, 0, .4, -2.18); for (const s of [1, -1]) put(.14, .22, .12, SILV, s * .5, .44, -2.36); },
  }, n: { gancho: 'GANCHO', anilla: 'ANILLA COLGANTE', repuesto: 'RUEDA DE REPUESTO', cromo: 'CROMADO' } },
  escape: { label: 'ESCAPE', v: {
    doble: (g, P, put) => { put(.2, .2, .12, MET, .45, .42, -2.26); put(.2, .2, .12, MET, -.45, .42, -2.26); return { ex: [[.45, .42, -2.4], [-.45, .42, -2.4]] }; },
    central: (g, P, put) => { put(.4, .26, .14, MET, 0, .38, -2.28); put(.28, .16, .02, DK, 0, .38, -2.36, false); return { ex: [[.1, .38, -2.44], [-.1, .38, -2.44]] }; },
    cuadruple: (g, P, put) => { for (const x of [.62, .38, -.38, -.62]) put(.16, .16, .12, MET, x, .4, -2.26); return { ex: [[.5, .4, -2.4], [-.5, .4, -2.4]] }; },
    lateral: (g, P, put) => { for (const s of [1, -1]) { put(.12, .16, .5, MET, s * 1.02, .36, .3); put(.1, .1, .04, DK, s * 1.02, .36, .04, false); } return { ex: [[1.05, .36, 0], [-1.05, .36, 0]] }; },
    zoomies: (g, P, put) => { for (const s of [1, -1]) for (const z of [.8, .55]) { put(.12, .4, .12, MET, s * 1.0, .72, z); put(.1, .04, .1, DK, s * 1.0, .93, z, false); } return { ex: [[1.0, .98, .7], [-1.0, .98, .7]] }; },
    ovalado: (g, P, put) => { put(.56, .3, .16, MET, .5, .38, -2.28); put(.42, .18, .02, DK, .5, .38, -2.37, false); return { ex: [[.55, .38, -2.44], [.45, .38, -2.44]] }; },
    rally: (g, P, put) => { put(.18, .18, .4, MET, -.7, .3, -2.3); put(.2, .2, .06, GOLD, -.7, .3, -2.52, false); return { ex: [[-.66, .3, -2.58], [-.74, .3, -2.58]] }; },
    titanio: (g, P, put) => { for (const s of [1, -1]) { put(.22, .22, .12, 0x6a6ad0, s * .45, .42, -2.26); put(.24, .24, .04, 0xd8a86a, s * .45, .42, -2.21, false); put(.14, .14, .02, DK, s * .45, .42, -2.33, false); } return { ex: [[.45, .42, -2.4], [-.45, .42, -2.4]] }; },
    takeyari: (g, P, put) => {   // escapes bosozoku: dos tubos que suben muy altos hacia atrás
      for (const s of [1, -1]) { for (let i = 0; i < 8; i++) { const w = i % 2 ? .13 : .12; put(w, .2, w, i % 2 ? P.a : MET, s * .55, .44 + i * .18, -2.3 - i * .06); } put(.16, .06, .16, DK, s * .55, 1.83, -2.72, false); }
      return { ex: [[.55, 1.88, -2.74], [-.55, 1.88, -2.74]] };
    },
    chimenea: (g, P, put) => {   // chimeneas de camión detrás de la cabina
      for (const s of [1, -1]) { put(.14, 1.16, .14, SILV, s * .86, 1.37, -1.45); put(.18, .06, .18, DK, s * .86, 1.97, -1.45, false); }
      return { ex: [[.86, 2.02, -1.45], [-.86, 2.02, -1.45]] };
    },
  }, n: { cuadruple: 'CUÁDRUPLE', ovalado: 'OVALADO', titanio: 'TITANIO', takeyari: 'TAKEYARI', chimenea: 'CHIMENEAS' } },
  faldones: { label: 'FALDONES', v: {
    serie: (g, P, put) => { put(1.96, .12, 2.5, DK, 0, .36, 0); },
    aero: (g, P, put) => { put(2.08, .1, 2.5, CARB, 0, .3, 0); for (const s of [1, -1]) put(.04, .04, 2.3, P.a, s * 1.05, .36, 0, false); },
    ninguno: (g, P, put) => { put(1.7, .1, 2.5, DK, 0, .32, 0, false); },
    neon: (g, P, put) => { put(1.7, .1, 2.5, DK, 0, .32, 0, false); for (const s of [1, -1]) put(.06, .04, 2.6, 0, s * .9, .27, 0, false, NEON); put(1.6, .04, .06, 0, 0, .27, 1.3, false, NEON); },
    tubos: (g, P, put) => { put(1.96, .12, 2.5, DK, 0, .36, 0); for (const s of [1, -1]) { put(.1, .1, 1.8, MET, s * 1.08, .42, 0); for (const z of [-.7, .7]) put(.12, .06, .06, MET, s * 1.03, .42, z, false); } },
    bicolor: (g, P, put) => { put(1.96, .12, 2.5, P.d, 0, .36, 0); for (const s of [1, -1]) put(.03, .06, 3.9, P.a, s * .97, .46, 0, false); },
    aletas: (g, P, put) => { put(2.08, .1, 2.5, CARB, 0, .3, 0); for (const s of [1, -1]) for (const z of [1.05, -1.05]) put(.2, .16, .04, CARB, s * 1.1, .4, z); },
  }, n: { neon: 'NEÓN', tubos: 'TUBOS', aletas: 'CON ALETAS' } },
  ruedas: { label: 'LLANTAS', wheel: true, v: {
    serie: (g, P, put, c, R) => { put(.36, .38, .38, R ?? SILV, 0, 0, 0, false); put(.37, .1, .5, 0x8a8e9a, 0, 0, 0, false); },
    radios: (g, P, put, c, R) => { put(.36, .46, .46, R ?? GOLD, 0, 0, 0, false); put(.37, .08, .44, DK, 0, 0, 0, false); put(.37, .44, .08, DK, 0, 0, 0, false); put(.38, .12, .12, R ?? GOLD, 0, 0, 0, false); },
    plato: (g, P, put, c, R) => { put(.36, .52, .52, R ?? W, 0, 0, 0, false); put(.37, .4, .4, DK, 0, 0, 0, false); put(.38, .14, .14, P.m, 0, 0, 0, false); },
    neon: (g, P, put, c, R, X) => { put(.36, .4, .4, 0, 0, 0, 0, false, glowM(X.neon)); put(.37, .26, .26, DK, 0, 0, 0, false); },
    blanca: (g, P, put, c, R) => { put(.35, .58, .58, W, 0, 0, 0, false); put(.36, .5, .5, TIRE, 0, 0, 0, false); put(.37, .3, .3, R ?? SILV, 0, 0, 0, false); },
    tapacubos: (g, P, put, c, R) => { put(.36, .5, .5, R ?? P.m, 0, 0, 0, false); put(.37, .16, .16, P.a, 0, 0, 0, false); },
    malla: (g, P, put, c, R) => { put(.36, .48, .48, R ?? SILV, 0, 0, 0, false); for (const a of [-.12, 0, .12]) { put(.37, .44, .04, 0x6a6e7a, 0, 0, a, false); put(.37, .04, .44, 0x6a6e7a, 0, a, 0, false); } },
    tacos: (g, P, put, c, R) => { put(.4, .76, .76, TIRE, 0, 0, 0); for (const [y, z] of [[.36, 0], [-.36, 0], [0, .36], [0, -.36], [.26, .26], [-.26, .26], [.26, -.26], [-.26, -.26]]) put(.42, .1, .1, 0x34343e, 0, y, z, false); put(.42, .3, .3, R ?? GOLD, 0, 0, 0, false); },
    cinco: (g, P, put, c, R) => { put(.36, .5, .5, 0x34343e, 0, 0, 0, false); spokes(put, 5, R ?? SILV, [.06, .13, .2], .09); put(.38, .12, .12, R ?? SILV, 0, 0, 0, false); },
    multi: (g, P, put, c, R) => { put(.36, .5, .5, 0x34343e, 0, 0, 0, false); spokes(put, 10, R ?? GOLD, [.09, .15, .21], .05); put(.37, .16, .16, R ?? GOLD, 0, 0, 0, false); },
    labio: (g, P, put, c, R) => { put(.37, .56, .56, R ?? 0xe8ecf0, 0, 0, 0, false); put(.375, .44, .44, DK, 0, 0, 0, false); spokes(put, 6, R ?? 0xe8ecf0, [.08, .15], .06, .38); },
    acero: (g, P, put, c, R) => { put(.36, .5, .5, R ?? DK, 0, 0, 0, false); for (const [y, z] of [[.13, .13], [-.13, .13], [.13, -.13], [-.13, -.13]]) put(.37, .08, .08, 0x101018, 0, y, z, false); put(.38, .1, .1, SILV, 0, 0, 0, false); },
    mono: (g, P, put, c, R) => { put(.36, .5, .5, R ?? P.m, 0, 0, 0, false); put(.37, .1, .1, DK, 0, 0, 0, false); },
    turbina: (g, P, put, c, R) => { put(.36, .52, .52, R ?? W, 0, 0, 0, false); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; put(.37, .06, .1, DK, 0, Math.sin(a) * .17, Math.cos(a) * .17, false); } put(.38, .1, .1, DK, 0, 0, 0, false); },
    aero: (g, P, put, c, R) => { put(.37, .56, .56, R ?? W, 0, 0, 0, false); put(.375, .12, .12, DK, 0, 0, 0, false); },
  }, n: { radios: 'CUATRO RADIOS', plato: 'PLATO', neon: 'NEÓN', blanca: 'BANDA BLANCA', malla: 'MALLA', tacos: 'TACOS (TODO)', cinco: 'CINCO RADIOS', multi: 'MULTIRRADIO', labio: 'LABIO HONDO', acero: 'DE CHAPA', mono: 'MONOBLOQUE', turbina: 'TURBINA', aero: 'TAPA AERO' } },
  neumatico: { label: 'NEUMÁTICOS', v: {
    serie: (put) => put(.34, .72, .72, TIRE, 0, 0, 0),
    bajo: (put) => put(.34, .72, .72, TIRE, 0, 0, 0),
    estirado: (put) => put(.28, .72, .72, TIRE, 0, 0, 0),
    slick: (put) => { put(.44, .72, .72, 0x1c1c22, 0, 0, 0); put(.45, .1, .74, YEL, 0, 0, 0, false); },
    letras: (put) => { put(.34, .72, .72, TIRE, 0, 0, 0); for (const [y, z, h, d] of [[.3, 0, .05, .18], [-.3, 0, .05, .18], [0, .3, .18, .05], [0, -.3, .18, .05]]) put(.35, h, d, W, 0, y, z, false); },
  }, n: { bajo: 'PERFIL BAJO', estirado: 'ESTIRADOS', slick: 'SLICK', letras: 'LETRAS BLANCAS' } },
  llantaC: { label: 'COLOR LLANTAS', color: true, v: ['auto', ...Object.keys(PAINTS)] },
  pinzaC: { label: 'PINZAS DE FRENO', color: true, v: ['ninguna', ...Object.keys(PAINTS)] },
  discos: { label: 'DISCOS AL ROJO', v: ['no', 'si'], n: { si: 'SÍ (AL FRENAR)' } },
  altura: { label: 'ALTURA', v: ['serie', 'ras', 'rally', 'monster'], n: { ras: 'A RAS', monster: 'MONSTRUO' } },
  caida: { label: 'CAÍDA DE RUEDA', v: ['serie', 'leve', 'fuerte', 'extrema'] },
  via: { label: 'ANCHO DE VÍA', v: ['serie', 'metida', 'fuera'], n: { metida: 'METIDAS', fuera: 'HACIA FUERA' } },
  huella: { label: 'HUELLAS', v: ['goma', 'fuego', 'acido', 'rayo', 'hielo', 'lava', 'neon', 'arcoiris'], n: { goma: 'DE GOMA', fuego: 'DE FUEGO', acido: 'DE ÁCIDO', rayo: 'ELÉCTRICAS', hielo: 'DE HIELO', lava: 'DE LAVA', neon: 'COLOR NEÓN', arcoiris: 'ARCOÍRIS' } },   // src/trails.js
  pintura: { label: 'PINTURA', color: true, v: [...PAINT0, 'auto', ...Object.keys(PAINTS).slice(25)], n: { auto: 'DE SERIE' } },   // DE SERIE: la de la clase (en las rarezas, la de cada vehículo)
  acabado: { label: 'ACABADO', v: Object.keys(FIN), n: { metal: 'METALIZADO', perla: 'PERLADO', oxido: 'ÓXIDO', platino: 'BAÑO DE CROMO', oroliq: 'BAÑO DE ORO', led: 'TECLADO LED', ledpulso: 'LED ECUALIZADOR', iridis: 'IRIDISCENTE', camaleon: 'CAMALEÓN', holo: 'HOLOGRÁFICO', lava: 'LAVA VIVA' } },
  patron: { label: 'SEGUNDO COLOR', v: ['ninguno', 'bajos', 'cintura', 'morro', 'cola', 'aletas', 'mitad', 'arlequin'], n: { bajos: 'BAJOS', cintura: 'DE CINTURA ARRIBA', morro: 'MORRO', cola: 'COLA', aletas: 'ALETAS', mitad: 'MITAD Y MITAD', arlequin: 'ARLEQUÍN' } },
  patronC: { label: 'TONO DEL SEGUNDO', color: true, v: ['auto', ...Object.keys(PAINTS)] },
  serC: { label: 'COLOR PEGATINAS', color: true, v: ['auto', ...Object.keys(PAINTS)] },
  techoC: { label: 'COLOR TECHO', color: true, v: ['auto', ...Object.keys(PAINTS)] },
  acento: { label: 'COLOR ACENTO', color: true, v: ['auto', ...Object.keys(PAINTS)] },
  lunas: { label: 'LUNAS', v: Object.keys(LUNAS), n: { claras: 'CLARAS (SE VE DENTRO)', ambar: 'ÁMBAR' } },
  vinilo: { label: 'VINILO', v: {
    ninguno: () => {},
    franjas: (g, P, put, c) => {
      for (const x of [-.22, .22]) {
        put(.22, .02, 1.5, P.a, x, .97, 1.35, false); put(.22, .02, .9, P.a, x, 1.06, .8, false);
        if (c.techo === 'coupe') put(.22, .02, 1.3, P.a, x, 1.38, -.5, false);
        put(.22, .02, 1.1, P.a, x, 1.01, -1.6, false);
      }
    },
    numero: (g, P, put) => {
      for (const s of [1, -1]) {
        const x = s * .96;
        put(.04, .34, .44, W, x, .58, -.1, false);   // placa con un 7
        put(.05, .06, .26, DK, x, .7, -.1, false); put(.05, .26, .07, DK, x, .54, -.15, false);
        put(.03, .05, 3.8, P.a, s * .96, .4, 0, false);
      }
    },
    llamas: (g, P, put) => {
      const F = [0xffe070, 0xff8a20, RED];
      for (const s of [1, -1]) for (let i = 0; i < 5; i++) put(.04 + i * .003, .1, .9 - i * .14, F[i % 3], s * .96, .48 + i * .08, 1.6 - i * .2 - (.9 - i * .14) / 2, false);
    },
    cuadros: (g, P, put) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) put(.28, .02, .24, (i + j) % 4 === 1 ? DK : W, -.42 + j * .28, .97, .75 + i * .24, false); },
    rayo: (g, P, put) => { for (const s of [1, -1]) { const x = s * .96; put(.04, .08, 1.1, P.a, x, .7, .9, false); put(.04, .08, .7, P.a, x, .56, .1, false); put(.04, .08, 1.0, P.a, x, .7, -.7, false); put(.04, .2, .08, P.a, x, .63, .35, false); put(.04, .2, .08, P.a, x, .63, -.2, false); } },
    bicolor: (g, P, put) => { for (const s of [1, -1]) put(.03, .2, 4.2, P.d, s * .96, .44, 0, false); put(1.84, .03, .2, P.d, 0, .98, -.5, false); },
    patrocinio: (g, P, put) => { for (const s of [1, -1]) { put(.04, .14, .9, W, s * .96, .66, .9, false); put(.05, .06, .6, RED, s * .97, .66, .9, false); put(.04, .12, .5, 0x3a6ad8, s * .96, .5, -1.1, false); } put(.6, .02, .3, W, 0, 1.38, -.9, false); },
  }, n: { numero: 'NÚMERO 7', cuadros: 'CUADROS' } },
  serLado: { label: 'LATERAL', v: ['ninguna', 'kana', 'tribal', 'estrellas', 'ajedrez', 'degradado', 'grafiti', 'chevrones', 'tiburon'], n: { kana: 'ドリフト', degradado: 'DEGRADADO', chevrones: 'GALONES DE PISTA', tiburon: 'BOCA DE TIBURÓN' } },
  serCapo: { label: 'CAPÓ', v: ['ninguna', 'sol', 'llamas', 'calavera', 'ojos', 'novato', 'estrella'], n: { sol: 'SOL NACIENTE', ojos: 'OJOS DE ENFADO', novato: 'HOJA DE NOVATO' } },
  serTecho: { label: 'TECHO', v: ['ninguna', 'dorsal', 'estrella', 'ajedrez'], n: { dorsal: 'DORSAL' } },
  dorsal: { label: 'DORSAL', v: ['ninguno', ...Array.from({ length: 99 }, (_, i) => String(i + 1))] },
  banda: { label: 'BANDA PARABRISAS', text: 12 },
  placa: { label: 'MATRÍCULA', text: 7 },
  faros: { label: 'FAROS', v: ['serie', 'redondos', 'tira', 'angel', 'cuadruple', 'enfado', 'escamoteables'], n: { tira: 'TIRA LED', angel: 'ANILLOS DE LUZ', cuadruple: 'CUÁDRUPLES', enfado: 'MIRADA DE ENFADO', escamoteables: 'ESCAMOTEABLES' } },
  faroC: { label: 'COLOR FAROS', v: Object.keys(FAROS), n: { xenon: 'XENÓN' } },
  pilotos: { label: 'PILOTOS', v: ['serie', 'redondos', 'tira', 'separados', 'led'], n: { tira: 'TIRA FINA', led: 'SEGMENTOS LED' } },
  extra: { label: 'LUCES EXTRA', v: ['ninguna', 'barra', 'focos', 'antiniebla', 'cejas'], n: { barra: 'BARRA LED EN TECHO', focos: 'FOCOS DE RALLY', cejas: 'CEJAS DE NEÓN' } },
  neon: { label: 'NEÓN', v: ['ninguno', 'bajos', 'faldones', 'pasos', 'ventanas', 'rejilla', 'completo'], n: { bajos: 'SOLO BAJOS', pasos: 'PASOS DE RUEDA' } },
  neonC: { label: 'COLOR NEÓN', color: true, sw: NEONS, v: Object.keys(NEONS) },
  neonModo: { label: 'MODO NEÓN', v: ['fijo', 'respira', 'motor', 'combo', 'trucos', 'arcoiris'], n: { motor: 'LATE CON EL MOTOR', combo: 'SEGÚN EL COMBO', trucos: 'DESTELLO EN TRUCOS', arcoiris: 'ARCOÍRIS' } },
  estela: { label: 'ESTELAS DE LUZ', v: ['no', 'pilotos', 'neon'], n: { pilotos: 'ROJAS (PILOTOS)', neon: 'COLOR NEÓN' } },
  cabina: { label: 'INTERIOR', v: ['serie', 'baquets', 'jaula', 'piloto', 'completo'], n: { baquets: 'BAQUETS', jaula: 'JAULA', piloto: 'PILOTO CON CASCO', completo: 'TODO' } },
  colgante: { label: 'DETALLE', v: ['ninguno', 'dados', 'muneco', 'ambientador'], n: { dados: 'DADOS COLGANTES', muneco: 'MUÑECO CABEZÓN', ambientador: 'AMBIENTADOR' } },
  humo: { label: 'HUMO DE RUEDAS', v: ['blanco', 'negro', 'rojo', 'azul', 'rosa', 'verde', 'amarillo', 'morado', 'arcoiris'], n: { arcoiris: 'ARCOÍRIS' } },
  chispas: { label: 'CHISPAS', v: ['auto', 'oro', 'cromo', 'confeti', 'azul', 'verde', 'rosa', 'blanco', 'neon'], n: { neon: 'COLOR NEÓN', auto: 'DE LA CLASE', confeti: 'CONFETI' } },
  llama: { label: 'LLAMA DEL TURBO', v: ['auto', 'azul', 'morado', 'verde', 'rosa'], n: { auto: 'DE SERIE' } },
  motor: { label: 'VOZ DEL MOTOR', v: ['auto', 'doble', 'central', 'cuadruple', 'lateral', 'zoomies', 'ovalado', 'rally', 'v10', 'diesel', 'clasico', 'petardo'], n: { auto: 'DE LA CLASE', v10: 'V10 AGUDO', diesel: 'TURBODIÉSEL', clasico: 'V8 CLÁSICO', petardo: 'BICILÍNDRICO', doble: '6 EN LÍNEA TURBO', central: '4 CILINDROS', cuadruple: 'V8 CRUZADO', lateral: 'V8 PLANO', zoomies: 'V8 DE DRAG', ovalado: 'BÓXER', rally: '5 CIL. ANTILAG' } },
  turbo: { label: 'SILBIDO TURBO', v: ['auto', 'si', 'no'], n: { auto: 'DE SERIE', si: 'SÍ' } },
  petardeo: { label: 'PETARDEO', v: ['auto', 'suave', 'fuerte', 'no'], n: { auto: 'DE SERIE' } },
  claxon: { label: 'CLAXON (B)', v: ['auto', 'doble', 'triple', 'bocinita', 'melodia', 'barco', 'cucaracha', 'pato'], n: { auto: 'DE LA CLASE', barco: 'BOCINA DE BARCO', cucaracha: 'LA CUCARACHA', pato: 'CUAC', doble: 'DOS TONOS', triple: 'TRES TONOS', melodia: 'MELODÍA' } },
  tDer: { label: 'DERRAPE', tune: true, v: ['0', '1', '2', '3', '4'] },
  tGir: { label: 'GIRO EN EL AIRE', tune: true, v: ['0', '1', '2', '3', '4'] },
  tTur: { label: 'CARGA DEL TURBO', tune: true, v: ['0', '1', '2', '3', '4'] },
};
// ---------- piezas propias de cada clase (se suman a MODULES; CLASES decide dónde valen) ----------
const ADD = (k, v, n = {}) => { Object.assign(MODULES[k].v, v); MODULES[k].n = Object.assign(MODULES[k].n || {}, n); };
const BR = 0x6a4a2a, WOOD = 0x9a6a3a, FIRE = [0xffe070, 0xff8a20, RED];
const coupeGlass = (P, put) => { put(1.62, .46, 1.9, P.gl, 0, 1.0, -.4); put(1.4, .1, .5, P.cy, 0, 1.1, .45, false); };
const hood = (P, put) => { put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8); };
ADD('cuerpo', {
  curvas: (g, P, put) => {   // GT de los 90 redondeado: aletas abultadas, morro bajo y trasera en escalón suave
    put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.86, .22, 1.1, P.m, 0, .87, -1.6); put(1.6, .08, .8, P.m, 0, 1.01, -1.7);
    for (const s of [1, -1]) for (const z of [1.4, -1.4]) put(.12, .3, 1.3, P.m, s * .99, .66, z);
    put(1.5, .1, .3, P.d, 0, .38, 2.2);
  },
  caja: (g, P, put) => {   // coupé cuadrado de los 90: costados rectos, aletas cortadas a escuadra y maletero alto con cola de pato
    put(1.94, .46, 4.4, P.m, 0, .58, 0); put(1.9, .3, 1.1, P.m, 0, .92, -1.6); put(1.86, .06, .26, P.m, 0, 1.1, -2.04);
    for (const s of [1, -1]) for (const z of [1.4, -1.4]) put(.1, .26, 1.1, P.d, s * 1.0, .7, z);
    put(1.6, .06, 1.2, P.d, 0, .82, 1.5); put(1.9, .12, .14, DK, 0, .5, 2.2);
  },
  camion: (g, P, put) => {   // camión de reparto: caja de carga alta detrás de la cabina
    put(1.9, .46, 4.4, P.m, 0, .58, 0); put(1.96, .92, 2.3, W, 0, 1.25, -1.05);
    for (const s of [1, -1]) { put(.02, .12, 2.2, P.m, s * .985, 1.32, -1.05, false); put(.02, .06, 2.2, P.a, s * .985, 1.18, -1.05, false); }
    put(1.9, .9, .04, MET, 0, 1.25, -2.205, false); put(.04, .86, .02, DK, 0, 1.25, -2.23, false);
  },
  woodie: (g, P, put) => {   // familiar de los 50 con paneles de madera
    put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.86, .5, 1.3, P.m, 0, 1.0, -1.5); put(1.5, .3, .9, P.gl, 0, 1.12, -1.3);
    for (const s of [1, -1]) { put(.02, .3, 3.0, WOOD, s * .958, .56, -.4, false); for (const y of [.4, .72]) put(.025, .04, 3.0, 0xe8d8b0, s * .962, y, -.4, false); put(.025, .3, .04, 0xe8d8b0, s * .962, .56, -.4, false); }
  },
}, { camion: 'CAMIÓN DE REPARTO', woodie: 'FAMILIAR DE MADERA' });
ADD('cuerpo', Object.fromEntries(VEH_KEYS.slice(0, 19).map(k => [k, null])), Object.fromEntries(VEH_KEYS.map(k => [k, VEH[k].label])));   // rarezas: vehículos enteros (los dibuja car-oddballs.js)
ADD('cuerpo', { prototipo: null, hiper: null, colalarga: null }, { hiper: 'V10 A LA VISTA', colalarga: 'COLA LARGA' });   // solo deportivos (los dibuja car-sport.js)
// de calle y truck (car-street.js) y las rarezas nuevas: detrás de todo lo anterior, por los códigos. Lo próximo, después de esto
ADD('cuerpo', Object.fromEntries(['cinque', 'utilitario', 'berlina', 'taxi', 'familiar', 'suv', 'mono', 'micro', 'furgon', 'escarabajo', 'kombi', 'cuatrolatas', 'volquete', 'grua', 'cabeza', 'basura', 'cisterna', 'blindado', ...VEH_KEYS.slice(19)].map(k => [k, null])),
  { cinque: 'MINI ITALIANO', mono: 'MONOVOLUMEN', micro: 'MICROCOCHE', furgon: 'FURGÓN', kombi: 'FURGO SURFERA', cuatrolatas: 'CUATRO LATAS', grua: 'GRÚA', cabeza: 'CABEZA TRACTORA', basura: 'CAMIÓN DE BASURA' });
ADD('capo', {
  rendijas: (g, P, put) => { hood(P, put); for (const s of [1, -1]) for (let i = 0; i < 4; i++) put(.36, .02, .06, DK, s * .45, .965, 1.4 + i * .14, false); },
  abultado: (g, P, put) => { hood(P, put); put(.9, .14, 1.3, P.m, 0, 1.03, 1.3); for (const s of [1, -1]) put(.2, .03, .5, DK, s * .25, 1.1, 1.5, false); },
  rally: (g, P, put) => { hood(P, put); put(.5, .12, .5, DK, 0, 1.03, 1.6); put(.4, .06, .02, 0x101018, 0, 1.05, 1.86, false); for (const s of [1, -1]) put(.3, .02, .4, DK, s * .56, .965, 1.5, false); },
  doble: (g, P, put) => { hood(P, put); for (const s of [1, -1]) { put(.4, .12, .5, P.d, s * .4, 1.03, 1.45); put(.3, .06, .02, 0x101018, s * .4, 1.05, 1.71, false); } },
}, { rendijas: 'RENDIJAS', abultado: 'ABULTADO', rally: 'RALLY', doble: 'DOBLE TOMA' });
ADD('techo', {
  alto: (g, P, put) => { put(1.62, .62, 1.9, P.gl, 0, 1.08, -.4); put(1.4, .14, .5, P.cy, 0, 1.18, .45, false); put(1.48, .2, 1.3, P.m, 0, 1.47, -.5); },
  vinilo: (g, P, put) => { coupeGlass(P, put); put(1.5, .15, 1.32, 0x24242c, 0, 1.3, -.5); put(1.52, .02, .03, 0x3a3a44, 0, 1.38, -.5, false); },
  fastback: (g, P, put) => { coupeGlass(P, put); put(1.48, .14, 1.0, P.m, 0, 1.3, -.35); put(1.48, .12, .4, P.m, 0, 1.2, -1.05); put(1.48, .1, .4, P.m, 0, 1.07, -1.42); },
}, { alto: 'TECHO ALTO', vinilo: 'TECHO DE VINILO', fastback: 'FASTBACK' });
ADD('accesorio', {
  tienda: (g, P, put, c, X) => { if (X.top == null) return; const y = X.top; put(1.4, .3, 1.6, 0x6a7a4a, 0, y + .15, -.5); put(1.42, .04, 1.62, DK, 0, y + .31, -.5, false); put(.04, .5, .04, MET, .74, y - .1, -1.2, false); },
  kayak: (g, P, put, c, X) => { if (X.top == null) return; const y = X.top; for (const z of [-1.0, .1]) put(1.3, .04, .06, MET, 0, y + .04, z, false); put(.36, .14, 2.6, RED, 0, y + .13, -.45); put(.24, .06, .5, DK, 0, y + .21, -.45, false); },
  escotilla: (g, P, put, c, X) => { if (X.top == null) return; put(.5, .1, .5, DK, 0, X.top + .05, -.1); put(.4, .08, .04, 0x101018, 0, X.top + .08, .16, false); },
  airbox: (g, P, put, c, X) => { if (X.top == null) return; put(.36, .3, .6, CARB, 0, X.top + .15, -.15); put(.28, .2, .02, 0x101018, 0, X.top + .17, .16, false); },
  maletero: (g, P, put) => {   // baca cromada con maleta sobre el maletero
    for (const s of [1, -1]) put(.04, .04, .9, SILV, s * .6, 1.03, -1.65, false); for (const z of [-2.05, -1.25]) put(1.24, .04, .04, SILV, 0, 1.03, z, false);
    put(.8, .24, .5, 0x7a5034, 0, 1.15, -1.65); put(.82, .02, .06, GOLD, 0, 1.28, -1.65, false);
  },
}, { tienda: 'TIENDA DE TECHO', kayak: 'KAYAK', escotilla: 'ESCOTILLA', airbox: 'TOMA DE TECHO', maletero: 'MALETA EN BACA' });
ADD('ventana', {
  rejillas: (g, P, put, c, X) => { if (!X.cab) return; for (const s of [1, -1]) { for (let z = -1.15; z < .5; z += .25) put(.02, .42, .02, MET, s * .825, 1.0, z, false); for (const y of [.88, 1.0, 1.12]) put(.02, .02, 1.7, MET, s * .825, y, -.4, false); } },
}, { rejillas: 'REJILLAS ANTIPIEDRAS' });
ADD('aleron', {
  arco: (g, P, put) => {   // alerón en arco del color del coche (deportivo japonés de los 90): patas altas en los cantos y hoja que cruza la trasera
    for (const s of [1, -1]) { put(.12, .36, .26, P.m, s * .8, 1.12, -1.92); put(.14, .1, .4, P.m, s * .8, 1.32, -1.95); }
    put(1.74, .1, .4, P.m, 0, 1.36, -1.97); put(1.2, .06, .34, P.m, 0, 1.43, -1.97); put(1.7, .04, .12, DK, 0, 1.33, -2.18, false);
    return { tips: [[.88, 1.38, -1.97], [-.88, 1.38, -1.97]] };
  },
  wrc: (g, P, put) => {
    for (const s of [1, -1]) { put(.08, .5, .1, DK, s * .6, 1.24, -1.95); put(.08, .36, .7, DK, s * 1.0, 1.44, -2.0, false); }
    put(2.0, .1, .5, P.m, 0, 1.5, -2.0); put(2.0, .04, .14, P.a, 0, 1.56, -2.2, false);
    return { tips: [[1.0, 1.48, -2.0], [-1.0, 1.48, -2.0]] };
  },
  activo: (g, P, put) => {
    for (const s of [1, -1]) { put(.06, .4, .1, MET, s * .5, 1.2, -1.9); put(.06, .24, .5, CARB, s * .96, 1.44, -1.97, false); }
    put(1.9, .06, .44, CARB, 0, 1.42, -1.95); put(1.9, .04, .2, P.a, 0, 1.5, -2.15);
    return { tips: [[.97, 1.44, -1.97], [-.97, 1.44, -1.97]] };
  },
}, { wrc: 'WRC', activo: 'ACTIVO' });
ADD('paraD', {
  pala: (g, P, put) => { put(1.98, .14, .32, DK, 0, .34, 2.14); put(2.3, .5, .12, YEL, 0, .46, 2.6); put(2.3, .08, .2, DK, 0, .22, 2.66); for (const s of [1, -1]) put(.1, .1, .4, MET, s * .6, .4, 2.38); },
  guarda: (g, P, put) => { put(1.98, .14, .32, DK, 0, .34, 2.14); for (const y of [.32, .9]) put(1.9, .08, .08, MET, 0, y, 2.42); for (const x of [-.9, -.6, -.3, 0, .3, .6, .9]) put(.06, .58, .06, MET, x, .61, 2.42, false); },
  protector: (g, P, put) => { put(1.98, .14, .32, DK, 0, .36, 2.14); put(1.6, .06, .6, SILV, 0, .26, 2.0); for (const s of [1, -1]) { for (const y of [.68, .74, .8]) put(.56, .02, .02, MET, s * .58, y, 2.27, false); for (const x of [.3, .86]) put(.02, .16, .08, MET, s * x, .74, 2.24, false); } },
  aero: (g, P, put) => { put(1.98, .14, .32, DK, 0, .36, 2.14); put(2.1, .04, .4, CARB, 0, .27, 2.25); for (const s of [1, -1]) put(.5, .22, .04, 0x101018, s * .6, .48, 2.22, false); put(.5, .16, .04, 0x101018, 0, .46, 2.22, false); },
  dientes: (g, P, put) => { put(2.04, .18, .3, SILV, 0, .36, 2.18); put(1.2, .26, .04, SILV, 0, .6, 2.22); for (let x = -.5; x <= .51; x += .125) put(.06, .2, .06, SILV, x, .6, 2.24, false); },
}, { pala: 'PALA QUITANIEVES', guarda: 'DEFENSA INTEGRAL', protector: 'PROTECTOR Y REJILLAS', aero: 'TOMAS GRANDES', dientes: 'PARRILLA DE DIENTES' });
ADD('paraT', {
  enganche: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); put(.2, .12, .4, DK, 0, .34, -2.4); put(.12, .12, .12, SILV, 0, .44, -2.56, false); for (const s of [1, -1]) put(.03, .12, .03, SILV, s * .12, .28, -2.5, false); },
  cinta: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); put(.12, .06, .3, RED, -.55, .3, -2.36); put(.12, .2, .04, RED, -.55, .22, -2.5, false); },
  f1: (g, P, put) => { put(1.98, .16, .3, DK, 0, .44, -2.16); put(1.6, .06, .4, CARB, 0, .3, -2.2); for (const x of [-.5, 0, .5]) put(.05, .16, .4, CARB, x, .3, -2.2, false); put(.16, .1, .02, 0, 0, .3, -2.41, false, glowM(RED)); },
  continental: (g, P, put) => { put(2.04, .18, .3, SILV, 0, .4, -2.18); put(.7, .7, .24, P.m, 0, .86, -2.42); put(.46, .46, .25, SILV, 0, .86, -2.42, false); put(.6, .06, .3, SILV, 0, .5, -2.38); },
}, { enganche: 'BOLA DE REMOLQUE', cinta: 'CINTA DE REMOLQUE', f1: 'DIFUSOR CON LUZ', continental: 'KIT CONTINENTAL' });
ADD('escape', {
  bajo: (g, P, put) => { put(.12, .12, .5, MET, -.9, .3, -.6); put(.1, .1, .02, DK, -.9, .3, -.86, false); return { ex: [[-.9, .3, -.9], [-.9, .3, -.9]] }; },
  turbo: (g, P, put) => { put(.3, .3, .3, MET, -.6, .36, -2.3); put(.22, .22, .04, DK, -.6, .36, -2.46, false); return { ex: [[-.6, .36, -2.5], [-.6, .36, -2.5]] }; },
  trapecio: (g, P, put) => { put(.7, .16, .14, MET, 0, .36, -2.28); put(.6, .08, .02, DK, 0, .36, -2.36, false); return { ex: [[.2, .36, -2.44], [-.2, .36, -2.44]] }; },
  gemelo: (g, P, put) => { for (const s of [1, -1]) { put(.14, .14, .44, SILV, s * .7, .32, -2.3); put(.1, .1, .02, DK, s * .7, .32, -2.53, false); } return { ex: [[.7, .32, -2.56], [-.7, .32, -2.56]] }; },
}, { bajo: 'LATERAL BAJO', turbo: 'TURBO GORDO', trapecio: 'TRAPECIO', gemelo: 'GEMELOS CROMADOS' });
ADD('faldones', {
  estribos: (g, P, put) => { put(1.96, .12, 2.5, DK, 0, .36, 0); for (const s of [1, -1]) put(.3, .06, 2.2, MET, s * 1.08, .42, 0); },
  barro: (g, P, put) => { put(1.96, .12, 2.5, BR, 0, .36, 0); for (const s of [1, -1]) for (const z of [-.8, -.2, .5, 1.0]) put(.03, .1, .26, 0x5a3a24, s * .97, .46, z, false); },
  cromo: (g, P, put) => { put(1.96, .12, 2.5, DK, 0, .36, 0); for (const s of [1, -1]) put(.03, .08, 3.6, SILV, s * .99, .42, 0, false); },
}, { estribos: 'ESTRIBOS', barro: 'CON BARRO', cromo: 'CROMADOS' });
ADD('ruedas', {
  beadlock: (g, P, put, c, R) => { put(.36, .5, .5, R ?? DK, 0, 0, 0, false); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; put(.38, .04, .04, SILV, 0, Math.sin(a) * .22, Math.cos(a) * .22, false); } put(.37, .14, .14, SILV, 0, 0, 0, false); },
  grava: (g, P, put, c, R) => { put(.36, .5, .5, R ?? W, 0, 0, 0, false); spokes(put, 6, DK, [.15], .09, .375); put(.38, .1, .1, DK, 0, 0, 0, false); },
  cromo: (g, P, put, c, R) => { put(.36, .52, .52, R ?? SILV, 0, 0, 0, false); put(.37, .3, .3, 0xe8ecf0, 0, 0, 0, false); put(.38, .06, .36, GOLD, 0, 0, 0, false); put(.38, .36, .06, GOLD, 0, 0, 0, false); },
  centrolock: (g, P, put, c, R) => { put(.36, .5, .5, 0x34343e, 0, 0, 0, false); spokes(put, 10, R ?? SILV, [.1, .18], .05); put(.38, .12, .12, RED, 0, 0, 0, false); },
}, { beadlock: 'BEADLOCK', grava: 'DE GRAVA', cromo: 'CROMO CON HÉLICE', centrolock: 'TUERCA CENTRAL' });
ADD('vinilo', {
  lineas: (g, P, put) => { for (const s of [1, -1]) { put(.03, .03, 4.2, P.a, s * .96, .66, 0, false); put(.03, .03, 4.2, RED, s * .96, .61, 0, false); } for (const x of [-.12, .12]) put(.06, .02, 1.5, P.a, x, .97, 1.35, false); },
  damero: (g, P, put) => { for (const s of [1, -1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) put(.03, .12, .2, W, s * .962, .48 + j * .12, -2.0 + i * .2, false); for (const s of [1, -1]) put(.03, .36, 1.0, DK, s * .96, .6, -1.6, false); },
  wrc: (g, P, put, c, X) => {
    for (const s of [1, -1]) { const x = s * .96; put(.03, .36, 1.0, P.a, x, .56, 1.5, false); put(.03, .24, .6, P.a, x, .62, .7, false); put(.03, .12, .4, P.a, x, .68, .2, false); put(.035, .24, .5, W, s * .962, .6, -.35, false); put(.04, .04, 4.3, P.a, x, .38, 0, false); }
    if (X.top != null) put(1.3, .02, 1.08, P.a, 0, X.top + .01, -.51, false);
  },
  camo: (g, P, put) => {
    const C = [0x4a5a34, 0x3a3a2a, 0x8a8a5a, 0x6a7a4a];
    for (const s of [1, -1]) [[.5, 1.6, .2, .6], [.62, .8, .16, .5], [.46, .1, .18, .7], [.6, -.7, .2, .5], [.48, -1.5, .16, .6], [.66, -1.9, .1, .3]].forEach(([y, z, h, d], i) => put(.03, h, d, C[i % 4], s * .96, y, z, false));
    [[-.5, 1.7, .4, .3], [.3, 1.4, .3, .4], [-.1, 1.0, .5, .3], [.5, .8, .3, .3]].forEach(([x, z, w, d], i) => put(w, .02, d, C[(i + 1) % 4], x, .965, z, false));
  },
  barro: (g, P, put) => { for (const s of [1, -1]) { put(.03, .16, 4.3, BR, s * .96, .44, 0, false); for (const [y, z] of [[.58, 1.9], [.6, .9], [.56, -.3], [.62, -1.2], [.57, -2.0]]) put(.03, .12, .3, 0x7a5434, s * .965, y, z, false); } },
  pinstripe: (g, P, put) => { for (const s of [1, -1]) { put(.03, .02, 3.6, GOLD, s * .96, .74, 0, false); put(.03, .02, .9, GOLD, s * .3, .97, 1.55, false); put(.2, .02, .03, GOLD, s * .2, .97, 1.1, false); put(.03, .02, .3, GOLD, s * .1, .97, 1.0, false); } },
  llamas50: (g, P, put) => {
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const len = 1.7 - Math.abs(i - 2.5) * .34 + i * .02; put(.04 + i * .002, .06, len, FIRE[i % 3], s * .96, .42 + i * .06, 2.12 - len / 2 + i * .004, false); }
    for (let i = 0; i < 5; i++) { const len = .6 + (i % 2) * .4; put(.16, .02, len, FIRE[i % 3], -.6 + i * .3, .97, 2.08 - len / 2, false); }
  },
}, { lineas: 'LÍNEAS', damero: 'DAMERO', wrc: 'WRC', camo: 'CAMUFLAJE', barro: 'BARRO', pinstripe: 'PINSTRIPE', llamas50: 'LLAMAS HOT ROD' });
ADD('ruedas', {
  aspas: (g, P, put, c, R) => { put(.36, .52, .52, 0x24242c, 0, 0, 0, false); spokes(put, 3, R ?? SILV, [.07, .14, .21], .13); put(.38, .15, .15, DK, 0, 0, 0, false); },   // tres aspas anchas
  estrella: (g, P, put, c, R) => { put(.36, .54, .54, R ?? GOLD, 0, 0, 0, false); spokes(put, 5, DK, [.19], .13, .37); put(.375, .1, .1, W, 0, 0, 0, false); },
  bitono: (g, P, put, c, R) => { put(.36, .54, .54, R ?? W, 0, 0, 0, false); put(.37, .27, .54, P.a, 0, .135, 0, false); put(.38, .16, .16, DK, 0, 0, 0, false); },   // media llanta de cada color: se ve girar
  diana: (g, P, put, c, R) => { put(.36, .56, .56, R ?? RED, 0, 0, 0, false); put(.37, .4, .4, W, 0, 0, 0, false); put(.38, .24, .24, R ?? RED, 0, 0, 0, false); put(.385, .1, .1, W, 0, 0, 0, false); },
  huecas: (g, P, put, c, R, X) => { put(.36, .56, .56, R ?? SILV, 0, 0, 0, false); put(.365, .46, .46, 0x101018, 0, 0, 0, false); put(.37, .06, .46, R ?? SILV, 0, 0, 0, false); put(.37, .46, .06, R ?? SILV, 0, 0, 0, false); put(.38, .1, .1, 0, 0, 0, 0, false, glowM(X.neon)); },   // buje de luz
}, { aspas: 'TRES ASPAS', bitono: 'MITAD Y MITAD', diana: 'DIANA', huecas: 'BUJE DE LUZ' });
ADD('vinilo', Object.fromEntries(Object.keys(WRAP).map(k => [k, (g, P, put, c, X) => {   // de costado entero (WRAP)
  const pal = { a: P.s, d: P.d, k: DK, w: W, r: RED, y: YEL, o: 0xff8a20, c: 0x4ac8e8 }, [side, top] = wrapRows(k);
  for (const s of [1, -1]) stamp(put, side, pal, [s * (X.sx - .007), .565, 0], '-z', 'y', .072);
  stamp(put, top, pal, [0, .961, 1.68], '-x', 'z', .072);
}])), { retro: 'BANDAS RETRO', leopardo: 'LEOPARDO', pixel: 'CAMUFLAJE PÍXEL', placa: 'CIRCUITO IMPRESO', marea: 'OLAS' });
MODULES.extra.v.push('balizas', 'pod', 'spot'); Object.assign(MODULES.extra.n, { balizas: 'BALIZAS ÁMBAR', pod: 'FAROS EN EL CAPÓ', spot: 'FOCO CROMADO' });
// más opciones de las listas simples (al final de cada una, por los códigos)
const MORE = (k, o) => { MODULES[k].v.push(...Object.keys(o)); Object.assign(MODULES[k].n ||= {}, o); };
MORE('serLado', { oleaje: 'OLEAJE', cerezos: 'FLOR DE CEREZO', dragon: 'DRAGÓN', relampago: 'RELÁMPAGO', huesos: 'HUESOS', goteo: 'PINTURA QUE GOTEA', mosaico: 'MOSAICO DE PEGATINAS', llamarada: 'LLAMARADA', latido: 'LATIDO' });
const TOPS = { gato: 'GATO', corona: 'CORONA', corazon: 'CORAZÓN', trueno: 'RAYO', fantasma: 'FANTASMA', as: 'AS DE PICAS', diana: 'DIANA', dado: 'DADO', marciano: 'MARCIANO', sonrisa: 'SONRISA' };
MORE('serCapo', TOPS); MORE('serTecho', { calavera: 'CALAVERA', ...TOPS });
MORE('faros', { rendija: 'RENDIJA', colmillos: 'COLMILLOS', pixel: 'PÍXELES', cruz: 'EN CRUZ', ciclope: 'CÍCLOPE' });
MORE('pilotos', { barras: 'BARRAS VERTICALES', aros: 'AROS', cruz: 'EN CRUZ', flechas: 'FLECHAS', ala: 'ALA' });
MORE('neon', { contorno: 'CONTORNO', techo: 'TECHO', aletas: 'CANTOS DEL MORRO' });
MORE('neonModo', { derrape: 'AL DERRAPAR', freno: 'ROJO AL FRENAR', dos: 'DOS COLORES' });
MORE('estela', { acento: 'COLOR ACENTO', arcoiris: 'ARCOÍRIS' });
MORE('colgante', { gato: 'GATO DE LA SUERTE', pato: 'PATITO DE GOMA' });
MORE('humo', { naranja: 'NARANJA', turquesa: 'TURQUESA', acento: 'COLOR ACENTO' });
MORE('chispas', { morado: 'MORADO', rojo: 'ROJO' });
MORE('llama', { rojo: 'ROJA', arcoiris: 'ARCOÍRIS' });
// las listas simples pasan a { valor: null }
for (const M of Object.values(MODULES)) if (Array.isArray(M.v)) M.v = Object.fromEntries(M.v.map(k => [k, null]));
for (const M of Object.values(MODULES)) if (M.color && !M.sw) M.n = { fluor: 'FLÚOR', sandia: 'SANDÍA', petroleo: 'PETRÓLEO', electrico: 'ELÉCTRICO', ...M.n };   // nombres con tilde
const TUNE_PTS = 6;
function spokes(put, n, col, rs, sz, x = .37) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.PI / 2; for (const r of rs) put(x, sz, sz, col, 0, Math.sin(a) * r, Math.cos(a) * r, false); } }

// pestañas del taller
export const TABS = [
  ['CARROCERÍA', ['cuerpo', 'capo', 'techo', 'accesorio', 'retro', 'ventana']],
  ['AERO', ['aleron', 'paraD', 'paraT', 'faldones', 'escape']],
  ['RUEDAS', ['ruedas', 'neumatico', 'llantaC', 'pinzaC', 'discos', 'altura', 'caida', 'via', 'huella']],
  ['PINTURA', ['pintura', 'acabado', 'patron', 'patronC', 'techoC', 'acento', 'lunas']],
  ['SERIGRAFÍA', ['vinilo', 'serLado', 'serCapo', 'serTecho', 'serC', 'dorsal', 'banda', 'placa']],
  ['LUCES', ['faros', 'faroC', 'pilotos', 'extra', 'neon', 'neonC', 'neonModo', 'estela']],
  ['CABINA', ['cabina', 'colgante', 'humo', 'chispas', 'llama']],
  ['MOTOR', ['motor', 'turbo', 'petardeo', 'claxon', 'tDer', 'tGir', 'tTur']],
];
const ORDER = TABS.flatMap(t => t[1]);
const DEFAULT = Object.fromEntries(ORDER.map(k => [k, MODULES[k].text ? '' : MODULES[k].tune ? '2' : Object.keys(MODULES[k].v)[0]]));
DEFAULT.placa = 'DRIFT';

// clases: solo estética (mismo tamaño y conducción). Cada una limita las piezas de forma; el primer valor de cada lista es su pieza de serie.
// Pintura, serigrafía, luces de color, neón, efectos y motor son comunes. Los coches de antes (o de la antigua OG) pasan a la clase que obliga a cambiar menos piezas.
const VIN = ['ninguno', 'franjas', 'numero', 'llamas', 'cuadros', 'rayo', 'bicolor', 'patrocinio', ...Object.keys(WRAP)];   // vinilos comunes; cada clase suma los suyos
export const CLASES = {
  deportivo: { label: 'DEPORTIVO', base: { pintura: 'naranja', acento: 'auto', vinilo: 'lineas' }, p: {
    cuerpo: ['serie', 'ancho', 'cuna', 'remaches', 'shooting', 'curvas', 'caja', 'prototipo', 'hiper', 'colalarga'], capo: ['serie', 'rendijas', 'toma', 'carbono', 'rejilla', 'pintado', 'cierres'],
    techo: ['coupe', 'fastback', 'targa', 'descapotable', 'ventilado', 'burbuja'], accesorio: ['ninguno', 'aleta', 'naca', 'airbox', 'antena'], ventana: ['ninguna', 'parasol', 'deflectores', 'lamas'],
    aleron: ['gt', 'activo', 'pato', 'gigante', 'ninguno', 'doble', 'cisne', 'techo', 'neon', 'arco'], paraD: ['serie', 'splitter', 'aero', 'labio', 'canards', 'kaido'], paraT: ['serie', 'difusor', 'f1', 'gancho', 'ancho', 'rejilla', 'anilla'],
    escape: ['doble', 'central', 'trapecio', 'cuadruple', 'ovalado', 'titanio', 'takeyari'], faldones: ['serie', 'aero', 'ninguno', 'neon', 'bicolor', 'aletas'],
    ruedas: ['serie', 'centrolock', 'radios', 'plato', 'neon', 'cinco', 'multi', 'labio', 'mono', 'turbina', 'aero', 'aspas', 'estrella', 'bitono', 'diana', 'huecas'], neumatico: ['serie', 'bajo', 'estirado', 'slick'], altura: ['serie', 'ras'], extra: ['ninguna', 'cejas', 'antiniebla', 'barra'],
    vinilo: [...VIN, 'lineas', 'damero'] } },
  truck: { label: 'TRUCK', base: { pintura: 'rojo', acento: 'auto', vinilo: 'ninguno' }, p: {
    cuerpo: ['pickup', 'jeep', 'camion', 'furgo', 'volquete', 'grua', 'cabeza', 'basura', 'cisterna', 'blindado'], capo: ['abultado', 'toma', 'serie', 'rejilla', 'compresor', 'shaker'], techo: ['baca', 'alto', 'coupe', 'descapotable'],
    accesorio: ['rueda', 'ninguno', 'tienda', 'kayak', 'snorkel', 'antena', 'surf', 'skate'], ventana: ['deflectores', 'ninguna', 'parasol', 'rejillas'], aleron: ['ninguno', 'techo'],
    paraD: ['bullbar', 'cabrestante', 'guarda', 'pala', 'tubo', 'faros'], paraT: ['tubo', 'enganche', 'repuesto', 'gancho', 'serie'], escape: ['chimenea', 'bajo', 'doble', 'lateral'], faldones: ['estribos', 'tubos', 'serie', 'ninguno', 'barro'],
    ruedas: ['tacos', 'beadlock', 'acero', 'cinco', 'mono', 'serie', 'aspas', 'estrella', 'bitono', 'cromo'], neumatico: ['letras', 'serie'], altura: ['serie', 'rally', 'monster'], extra: ['barra', 'balizas', 'focos', 'antiniebla', 'ninguna'],
    vinilo: [...VIN, 'camo', 'barro'] } },
  // coches normales, de ahora y de antes. La clave sigue siendo «clasico» (así se llamaba): récords, copas y coches guardados la usan
  clasico: { label: 'DE CALLE', base: { pintura: 'crema', acento: 'auto', vinilo: 'ninguno', dorsal: 'ninguno', aleron: 'ninguno', cuerpo: 'cinque', capo: 'serie', techo: 'coupe', paraD: 'cromo', paraT: 'cromo', faldones: 'serie', ruedas: 'tapacubos' }, p: {
    cuerpo: ['cinque', 'utilitario', 'berlina', 'familiar', 'suv', 'mono', 'micro', 'hatch', 'furgon', 'taxi', 'escarabajo', 'kombi', 'cuatrolatas', 'muscle', 'aletas', 'woodie', 'serie', 'cuna'],
    capo: ['serie', 'figura', 'shaker', 'v8', 'doble', 'compresor', 'toma', 'pintado', 'rejilla', 'cierres', 'carbono', 'rally'], techo: ['coupe', 'vinilo', 'descapotable', 'targa', 'ventilado', 'baca'],
    accesorio: ['ninguno', 'maletero', 'antena', 'surf', 'skate', 'kayak', 'tienda', 'aleta', 'naca', 'rueda', 'escotilla'], ventana: ['ninguna', 'deflectores', 'parasol', 'lamas', 'red', 'rejillas'], aleron: ['ninguno', 'techo', 'pato', 'gt', 'doble', 'wrc'],
    paraD: ['serie', 'cromo', 'dientes', 'tubo', 'labio', 'splitter', 'canards', 'protector', 'faros'], paraT: ['serie', 'cromo', 'continental', 'tubo', 'ancho', 'enganche', 'gancho', 'difusor', 'faldillas', 'cinta'],
    escape: ['doble', 'gemelo', 'bajo', 'central', 'lateral', 'zoomies', 'ovalado', 'cuadruple', 'turbo', 'rally'], faldones: ['serie', 'cromo', 'tubos', 'bicolor', 'ninguno', 'aero', 'barro', 'aletas'],
    ruedas: ['tapacubos', 'serie', 'acero', 'cinco', 'multi', 'blanca', 'cromo', 'radios', 'malla', 'plato', 'mono', 'grava', 'aspas', 'estrella', 'bitono', 'diana'], neumatico: ['serie', 'letras', 'bajo', 'slick'], altura: ['serie', 'ras', 'rally'], extra: ['ninguna', 'spot', 'antiniebla', 'pod', 'focos', 'barra'],
    vinilo: [...VIN, 'pinstripe', 'llamas50', 'wrc', 'barro'] } },
  rarezas: { label: 'RAREZAS', base: { pintura: 'auto', acento: 'auto', vinilo: 'ninguno' }, p: {   // vehículos enteros (car-oddballs.js): el CUERPO elige cuál; el resto de piezas de forma no se monta
    cuerpo: VEH_KEYS, capo: ['serie'], techo: ['coupe'], accesorio: ['ninguno'], retro: ['ninguno'], ventana: ['ninguna'], aleron: ['ninguno'], paraD: ['serie'], paraT: ['serie'], escape: ['doble'], faldones: ['serie'],
    pintura: ['auto', ...Object.keys(PAINTS)], techoC: ['auto'], vinilo: ['ninguno'], serLado: ['ninguna'], serCapo: ['ninguna'], serTecho: ['ninguna'], serC: ['auto'], dorsal: ['ninguno'],
    faros: ['serie'], pilotos: ['serie'], extra: ['ninguna'], neon: ['ninguno', 'bajos'], cabina: ['serie'], colgante: ['ninguno'],
    ruedas: ['serie', 'acero', 'cromo', 'tacos', 'blanca', 'plato', 'cinco', 'turbina', 'neon', 'radios', 'aspas', 'estrella', 'bitono', 'diana', 'huecas'], altura: ['serie', 'monster', 'ras', 'rally'] } },
};
// chasis de cada clase: deforma las piezas (mismas piezas, otra silueta) con tramos lineales por eje [valor de serie, valor en la clase]
// y: suelo 0 · bajos .35 · cintura .77 · capó .96 · cristal 1.0-1.23 · techo 1.37 | z: trasera -2.2 · cabina -1.35..0.55 · morro 2.2 | x: costado .95
// ws: radio de la rueda · wx: ancho relativo · vk: vía relativa · wm: radio base del MONSTRUO (×1.5) — la colisión y la conducción no cambian
const CHASIS = {
  deportivo: { ws: .88, wx: .8, wm: 1, x: [[0, 0], [.95, 1.0]], y: [[0, 0], [.35, .33], [.77, .72], [1.0, .92], [1.4, 1.24], [2.5, 2.2]], z: [[-2.4, -2.4], [-1.35, -1.45], [.55, .3], [2.4, 2.42]] },   // bajo y ancho, techo algo rebajado y cabina atrasada
  truck: { ws: 1.22, wx: 1, wm: 1.34, x: [[0, 0], [.95, 1.02]], y: [[0, 0], [.27, .52], [.77, 1.08], [1.0, 1.34], [1.4, 1.8], [2.5, 2.9]], z: [[-2.4, -2.4], [-1.35, -1.2], [.55, .78], [2.4, 2.4]] },   // alto, ruedas enormes, cabina adelantada
  clasico: { ws: .86, wx: .8, wm: .97, x: [[0, 0], [.95, 1.02]], y: [[0, 0], [.35, .38], [.77, .84], [1.0, 1.04], [1.4, 1.38], [2.5, 2.45]], z: [[-2.4, -2.45], [-1.35, -1.5], [.55, .05], [2.4, 2.45]] },   // largo, capó largo y techo algo bajo
  rarezas: { ws: 1, wx: 1, x: [[0, 0], [1, 1]], y: [[0, 0], [1, 1]], z: [[0, 0], [1, 1]] },   // sin deformar: cada vehículo se dibuja a su tamaño y lleva sus ruedas (VEH[…].ch)
};
const BODY = { deportivo: SPORT, clasico: STREET, truck: TRUCKS };   // carrocerías con dibujo, luces y proporciones propias
const pl = K => !K ? (v => v) : v => {   // tramos lineales con extrapolación por los extremos
  let i = 0; while (i < K.length - 2 && v > K[i + 1][0]) i++;
  const [a, A] = K[i], [b, B] = K[i + 1]; return A + (v - a) * (B - A) / (b - a);
};
function chassis(cl, cuerpo) {
  let C = CHASIS[cl] || CHASIS.deportivo; if (cl === 'rarezas' && VEH[cuerpo]) C = { ...C, ...VEH[cuerpo].ch }; const own = BODY[cl]?.[cuerpo]; if (own) C = { ...C, ...own.ch };
  const mx = pl(C.x), my = pl(C.y), mz = pl(C.z);
  return { ws: C.ws, wx: C.wx || 1, wm: C.wm || C.ws * 1.2, vk: C.vk || 1, fw: C.fw ?? 1, fvk: C.fvk ?? 1, wz: C.wz, hide: C.hide, mx: v => Math.sign(v) * mx(Math.abs(v)), my, mz };
}
const CLS_KEYS = Object.keys(CLASES);
// estilos de cada clase para el ALEATORIO: combinaciones con sentido (lo que no nombran queda casi siempre de serie)
const STYLES = {
  deportivo: [
    ['JDM 90', { cuerpo: ['curvas', 'caja'], techo: ['coupe', 'burbuja'], aleron: ['arco', 'gt', 'pato'], paraD: ['labio', 'splitter'], ruedas: ['cinco', 'multi', 'centrolock', 'estrella'], neumatico: ['bajo'], altura: ['ras'], vinilo: ['ninguno', 'franjas', 'retro'], faros: ['serie', 'serie', 'escamoteables', 'enfado'], pilotos: ['serie', 'aros'] }],
    ['CALLEJERO', { cuerpo: ['serie', 'ancho'], capo: ['carbono', 'rendijas', 'toma'], aleron: ['gt', 'pato', 'ninguno'], paraD: ['splitter', 'labio'], ruedas: ['cinco', 'multi', 'labio', 'radios', 'aspas'], neumatico: ['bajo', 'estirado'], altura: ['ras'], vinilo: ['lineas', 'franjas', 'ninguno', 'salpicado', 'leopardo'], faros: ['serie', 'serie', 'colmillos', 'rendija'] }],
    ['CIRCUITO', { cuerpo: ['remaches', 'ancho'], capo: ['rendijas', 'cierres', 'carbono'], aleron: ['gt', 'activo', 'doble', 'cisne', 'gigante'], paraD: ['canards', 'aero', 'splitter'], paraT: ['difusor', 'f1'], ruedas: ['centrolock', 'turbina', 'aero', 'bitono'], neumatico: ['slick'], accesorio: ['airbox', 'naca'], vinilo: ['damero', 'numero', 'patrocinio', 'retro'], cabina: ['jaula', 'piloto'] }],
    ['RESISTENCIA', { cuerpo: ['prototipo', 'colalarga'], capo: ['serie', 'rendijas'], techo: ['coupe'], aleron: ['cisne', 'ninguno', 'doble'], paraD: ['serie', 'canards'], ruedas: ['aero', 'turbina', 'bitono', 'centrolock'], neumatico: ['slick'], accesorio: ['ninguno'], vinilo: ['retro', 'damero', 'zigzag', 'patrocinio'], faros: ['serie'], pilotos: ['serie'] }],
    ['HIPERDEPORTIVO', { cuerpo: ['hiper', 'cuna'], capo: ['carbono', 'serie', 'rendijas'], techo: ['coupe', 'targa'], aleron: ['ninguno', 'activo'], paraD: ['splitter', 'aero'], paraT: ['f1', 'difusor'], ruedas: ['huecas', 'aspas', 'centrolock'], neumatico: ['bajo'], vinilo: ['ninguno', 'placa', 'pixel'], faros: ['serie', 'rendija'] }],
    ['GRAN TURISMO', { cuerpo: ['shooting'], capo: ['rendijas', 'serie'], techo: ['coupe'], aleron: ['techo', 'ninguno'], ruedas: ['multi', 'labio', 'radios'], vinilo: ['ninguno', 'franjas'], patron: ['ninguno', 'bajos'], faros: ['serie'], acabado: ['metal', 'perla', 'caramelo'] }],
    ['BOSOZOKU', { cuerpo: ['cuna', 'ancho'], paraD: ['kaido'], escape: ['takeyari'], aleron: ['gigante'], vinilo: ['rayo', 'llamas', 'marea', 'zigzag'], neon: ['completo', 'bajos'], caida: ['fuerte', 'extrema'] }],
    ['NOCTURNO', { aleron: ['neon', 'techo'], faldones: ['neon'], ruedas: ['neon', 'mono', 'huecas'], neon: ['completo', 'faldones', 'pasos', 'contorno'], lunas: ['oscuras'], vinilo: ['ninguno', 'lineas', 'placa'], faros: ['tira', 'angel', 'rendija', 'ciclope'] }],
  ],
  truck: [
    ['DE OBRA', { cuerpo: ['volquete', 'cisterna', 'basura', 'grua'], techo: ['coupe'], pintura: ['amarillo', 'naranja', 'verde', 'blanco', 'azul'], extra: ['balizas'], vinilo: ['ninguno'] }],
    ['RUTA LARGA', { cuerpo: ['cabeza'], techo: ['coupe'], pintura: ['granate', 'marino', 'negro', 'petroleo', 'uva'], ruedas: ['cromo', 'beadlock'], extra: ['ninguna', 'barra'], vinilo: ['ninguno', 'llamas'] }],
    ['MILITAR', { cuerpo: ['blindado'], techo: ['coupe'], pintura: ['arena', 'camuflaje', 'negro'], vinilo: ['camo', 'ninguno'], extra: ['barra', 'focos'] }],
    ['TODOTERRENO', { cuerpo: ['jeep', 'pickup'], techo: ['baca'], accesorio: ['tienda', 'kayak', 'rueda', 'snorkel'], paraD: ['cabrestante', 'guarda'], paraT: ['repuesto', 'enganche'], ruedas: ['beadlock', 'tacos'], extra: ['focos', 'barra'], vinilo: ['barro', 'camo', 'ninguno'] }],
    ['DE TRABAJO', { cuerpo: ['camion', 'furgo', 'pickup'], techo: ['alto', 'coupe'], paraD: ['bullbar', 'pala', 'tubo'], extra: ['balizas'], ruedas: ['acero', 'cinco'], faldones: ['estribos'], vinilo: ['ninguno', 'bicolor', 'franjas'] }],
    ['MONSTRUO', { cuerpo: ['pickup'], altura: ['monster'], ruedas: ['tacos'], paraD: ['guarda', 'bullbar'], escape: ['chimenea'], vinilo: ['llamas', 'rayo', 'camo'] }],
  ],
  clasico: [   // las carrocerías con piezas propias (set) las traen puestas: aquí solo lo que varía
    ['DE CIUDAD', { cuerpo: ['cinque', 'micro', 'utilitario'], pintura: ['crema', 'menta', 'celeste', 'rojo', 'amarillo', 'coral', 'blanco'], vinilo: ['ninguno', 'ninguno', 'franjas'] }],
    ['DE FAMILIA', { cuerpo: ['familiar', 'mono', 'suv', 'berlina'], pintura: ['plata', 'grafito', 'marino', 'granate', 'blanco', 'bosque'], accesorio: ['ninguno', 'ninguno', 'kayak', 'surf'], vinilo: ['ninguno'], acabado: ['brillo', 'metal'] }],
    ['DE FAENA', { cuerpo: ['furgon', 'taxi', 'cuatrolatas'], vinilo: ['ninguno', 'ninguno', 'bicolor'] }],
    ['VERANO DEL 67', { cuerpo: ['kombi', 'escarabajo'], pintura: ['turquesa', 'naranja', 'celeste', 'coral', 'menta', 'verde'], accesorio: ['ninguno', 'surf'], serLado: ['ninguna', 'ninguna', 'estrellas', 'cerezos'], vinilo: ['ninguno'] }],
    ['TUNEADO', { cuerpo: ['hatch', 'utilitario', 'berlina'], aleron: ['techo', 'gt', 'wrc'], ruedas: ['multi', 'cinco', 'malla', 'bitono'], altura: ['ras'], neumatico: ['bajo'], paraD: ['splitter', 'labio'], vinilo: ['franjas', 'ninguno', 'llamas', 'patrocinio'], neon: ['bajos', 'ninguno'] }],
    ['AÑOS 50', { cuerpo: ['aletas', 'woodie'], paraD: ['dientes', 'cromo'], paraT: ['continental', 'cromo'], ruedas: ['blanca', 'cromo', 'tapacubos'], faldones: ['cromo'], escape: ['gemelo'], vinilo: ['pinstripe', 'ninguno'], capo: ['figura'] }],
    ['MUSCLE', { cuerpo: ['muscle'], capo: ['shaker', 'v8', 'doble', 'compresor'], ruedas: ['cinco', 'radios', 'acero'], aleron: ['pato', 'ninguno'], escape: ['lateral', 'zoomies', 'doble'], vinilo: ['franjas', 'bicolor', 'ninguno'] }],
    ['HOT ROD', { cuerpo: ['muscle', 'aletas'], capo: ['v8', 'compresor'], techo: ['descapotable', 'vinilo'], vinilo: ['llamas50'], ruedas: ['cromo', 'malla'], altura: ['ras'], escape: ['lateral', 'zoomies'] }],
  ],
  rarezas: VEH_KEYS.map(v => [VEH[v].label, { cuerpo: [v], pintura: ['auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'rosa', 'morado', 'cian', 'oro'], ...Object.fromEntries(Object.entries(VEH[v].set).map(([k, x]) => [k, [x]])) }]),   // cada vehículo, casi siempre con su pintura
};
export const CLS_TAG = { deportivo: 'BAJO, DURO Y RÁPIDO', truck: 'GRANDE, ALTO Y RUIDOSO', clasico: 'LOS QUE VES POR LA CALLE', rarezas: 'NI PREGUNTES' };
// coches de fábrica: ejemplos de lo que da de sí cada clase (MIS COCHES · DE FÁBRICA)
export const FACTORY = [
  ['ARCO NARANJA', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'naranja', cuerpo: 'curvas', techo: 'burbuja', capo: 'serie', aleron: 'arco', paraD: 'labio', paraT: 'serie', escape: 'ovalado', ruedas: 'cinco', neumatico: 'bajo', altura: 'ras', vinilo: 'ninguno', acabado: 'metal' }],
  ['BAYSIDE', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'azul', cuerpo: 'caja', techo: 'coupe', capo: 'serie', aleron: 'gt', paraD: 'splitter', paraT: 'difusor', escape: 'titanio', ruedas: 'multi', neumatico: 'bajo', altura: 'ras', vinilo: 'ninguno', acabado: 'perla' }],
  ['SOMBRA', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'negro', cuerpo: 'ancho', techo: 'coupe', capo: 'carbono', aleron: 'pato', paraD: 'aero', paraT: 'difusor', escape: 'doble', ruedas: 'aspas', llantaC: 'grafito', pinzaC: 'rojo', neumatico: 'bajo', altura: 'ras', lunas: 'oscuras', vinilo: 'ninguno', acabado: 'mate' }],
  ['TOUGE', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'blanco', patron: 'bajos', patronC: 'negro', cuerpo: 'serie', capo: 'carbono', paraD: 'splitter', ruedas: 'centrolock', neumatico: 'bajo', altura: 'ras', vinilo: 'ninguno', faros: 'escamoteables', serLado: 'kana', banda: 'TOUGE' }],
  ['NEÓN NOCTURNO', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'uva', cuerpo: 'cuna', techo: 'fastback', capo: 'rendijas', aleron: 'neon', paraD: 'aero', paraT: 'f1', escape: 'trapecio', ruedas: 'huecas', faldones: 'neon', neon: 'contorno', neonC: 'fucsia', neonModo: 'motor', lunas: 'oscuras', faros: 'tira', pilotos: 'tira', vinilo: 'ninguno' }],
  ['GT AMARILLO', { clase: 'deportivo', pintura: 'amarillo', cuerpo: 'remaches', capo: 'cierres', accesorio: 'airbox', aleron: 'gigante', paraD: 'canards', paraT: 'difusor', escape: 'titanio', ruedas: 'turbina', neumatico: 'slick', vinilo: 'damero', dorsal: '23', serTecho: 'dorsal' }],
  ['24 HORAS', { clase: 'deportivo', pintura: 'hielo', acento: 'rojo', cuerpo: 'prototipo', aleron: 'cisne', ruedas: 'aero', neumatico: 'slick', vinilo: 'retro', dorsal: '9', patron: 'cola', patronC: 'electrico', escape: 'central' }],
  ['DIEZ TROMPETAS', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'fluor', cuerpo: 'hiper', capo: 'carbono', aleron: 'ninguno', paraD: 'splitter', paraT: 'f1', escape: 'trapecio', ruedas: 'aspas', llantaC: 'negro', pinzaC: 'fluor', neumatico: 'bajo', vinilo: 'ninguno' }],
  ['RECTA INFINITA', { clase: 'deportivo', pintura: 'celeste', acento: 'mandarina', cuerpo: 'colalarga', aleron: 'ninguno', paraT: 'rejilla', ruedas: 'turbina', vinilo: 'franjas', dorsal: '20', patron: 'morro', patronC: 'mandarina' }],
  ['FIN DE SEMANA', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'bosque', acento: 'crema', cuerpo: 'shooting', capo: 'rendijas', aleron: 'techo', escape: 'cuadruple', ruedas: 'multi', llantaC: 'oro', vinilo: 'ninguno', acabado: 'caramelo' }],
  ['PÓSTER 85', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'rojo', cuerpo: 'cuna', aleron: 'gigante', paraD: 'labio', paraT: 'rejilla', escape: 'cuadruple', ruedas: 'mono', llantaC: 'plata', vinilo: 'ninguno' }],
  ['TODO CROMO', { clase: 'deportivo', dorsal: 'ninguno', acabado: 'platino', cuerpo: 'curvas', aleron: 'pato', ruedas: 'cinco', vinilo: 'ninguno', lunas: 'oscuras', huella: 'rayo' }],
  ['TECLADO', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'negro', acabado: 'led', cuerpo: 'cuna', techo: 'fastback', aleron: 'neon', ruedas: 'neon', vinilo: 'ninguno', lunas: 'oscuras', neon: 'bajos', neonC: 'cian', neonModo: 'arcoiris', huella: 'arcoiris' }],
  ['VOLCÁN', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'negro', acabado: 'lava', cuerpo: 'hiper', aleron: 'ninguno', paraT: 'f1', ruedas: 'aspas', llantaC: 'negro', vinilo: 'ninguno', lunas: 'fuego', neon: 'bajos', neonC: 'naranja', huella: 'fuego' }],
  ['ARLEQUÍN', { clase: 'clasico', dorsal: 'ninguno', pintura: 'amarillo', acento: 'rojo', patron: 'arlequin', patronC: 'electrico', cuerpo: 'hatch', capo: 'serie', aleron: 'techo', techo: 'coupe', accesorio: 'ninguno', ventana: 'ninguna', extra: 'ninguna', paraD: 'serie', paraT: 'serie', faldones: 'serie', ruedas: 'bitono', altura: 'serie', vinilo: 'ninguno' }],
  ['MONSTRUO', { clase: 'truck', pintura: 'lima', cuerpo: 'pickup', altura: 'monster', ruedas: 'tacos', paraD: 'guarda', extra: 'barra', escape: 'chimenea', accesorio: 'ninguno', vinilo: 'llamas' }],
  ['EXPEDICIÓN', { clase: 'truck', pintura: 'arena', cuerpo: 'jeep', techo: 'baca', accesorio: 'tienda', paraD: 'cabrestante', paraT: 'repuesto', escape: 'bajo', faldones: 'estribos', ruedas: 'beadlock', extra: 'focos', vinilo: 'barro', ventana: 'deflectores' }],
  ['REPARTO', { clase: 'truck', pintura: 'azul', cuerpo: 'camion', techo: 'alto', extra: 'balizas', paraD: 'bullbar', faldones: 'estribos', ruedas: 'acero', banda: 'EXPRESS' }],
  ['A POR EL PAN', { clase: 'clasico', cuerpo: 'cinque', pintura: 'crema' }],
  ['SEGUNDA MANO', { clase: 'clasico', cuerpo: 'utilitario' }],
  ['COCHE DE EMPRESA', { clase: 'clasico', cuerpo: 'berlina', acabado: 'metal' }],
  ['PUERTO Y PLAYA', { clase: 'clasico', cuerpo: 'familiar', accesorio: 'kayak' }],
  ['A POR LOS NIÑOS', { clase: 'clasico', cuerpo: 'suv' }],
  ['SIETE PLAZAS', { clase: 'clasico', cuerpo: 'mono' }],
  ['CABE AQUÍ', { clase: 'clasico', cuerpo: 'micro' }],
  ['LLEGO EN 5 MIN', { clase: 'clasico', cuerpo: 'furgon' }],
  ['TARIFA 2', { clase: 'clasico', cuerpo: 'taxi' }],
  ['EL DEL ABUELO', { clase: 'clasico', cuerpo: 'cuatrolatas' }],
  ['FLORES', { clase: 'clasico', cuerpo: 'escarabajo' }],
  ['VERANO ETERNO', { clase: 'clasico', cuerpo: 'kombi', accesorio: 'surf' }],
  ['ESCOMBROS', { clase: 'truck', cuerpo: 'volquete' }],
  ['ASISTENCIA', { clase: 'truck', cuerpo: 'grua' }],
  ['RUTA 66', { clase: 'truck', cuerpo: 'cabeza' }],
  ['TURNO DE NOCHE', { clase: 'truck', cuerpo: 'basura' }],
  ['INFLAMABLE', { clase: 'truck', cuerpo: 'cisterna' }],
  ['PATRULLA', { clase: 'truck', cuerpo: 'blindado' }],
  ['CRUCERO 57', { clase: 'clasico', pintura: 'celeste', cuerpo: 'aletas', paraD: 'dientes', paraT: 'continental', ruedas: 'blanca', faldones: 'cromo', escape: 'gemelo', capo: 'figura', vinilo: 'pinstripe', extra: 'spot' }],
  ['HOT ROD', { clase: 'clasico', pintura: 'negro', cuerpo: 'muscle', capo: 'v8', vinilo: 'llamas50', ruedas: 'cromo', escape: 'lateral', techo: 'descapotable', paraD: 'cromo', altura: 'ras' }],
  ['FAMILIAR', { clase: 'clasico', pintura: 'verde', cuerpo: 'woodie', accesorio: 'maletero', ruedas: 'tapacubos', paraD: 'cromo', paraT: 'cromo', techo: 'vinilo' }],
  ['RUTA ESCOLAR', { clase: 'rarezas', cuerpo: 'bus', ruedas: 'acero' }],
  ['MOSTAZA', { clase: 'rarezas', cuerpo: 'perrito', ruedas: 'serie', neon: 'bajos', neonC: 'ambar' }],
  ['ALFOMBRA ROJA', { clase: 'rarezas', cuerpo: 'limusina', ruedas: 'cromo', faroC: 'xenon', acabado: 'metal' }],
  ['RETIRADA', { clase: 'rarezas', cuerpo: 'tanque', altura: 'serie' }],
  ['ÚLTIMO TREN', { clase: 'rarezas', cuerpo: 'tren', ruedas: 'acero' }],
  ['GUARDACOSTAS', { clase: 'rarezas', cuerpo: 'anfibio', ruedas: 'tacos' }],
  ['ESCUADRÓN 5', { clase: 'rarezas', cuerpo: 'nave', faroC: 'xenon', estela: 'neon', neonC: 'cian' }],
  ['PARQUE 3', { clase: 'rarezas', cuerpo: 'bomberos', ruedas: 'acero' }],
  ['AÑO NUEVO', { clase: 'rarezas', cuerpo: 'dragon', ruedas: 'radios' }],
  ['PERISCOPIO', { clase: 'rarezas', cuerpo: 'submarino', ruedas: 'acero' }],
  ['TRES BOLAS', { clase: 'rarezas', cuerpo: 'helados', ruedas: 'blanca' }],
  ['PAGODA EXPRÉS', { clase: 'rarezas', cuerpo: 'tuktuk', ruedas: 'cromo', estela: 'neon', neonC: 'cian' }],
  ['CRETÁCICO', { clase: 'rarezas', cuerpo: 'dino', ruedas: 'tacos', altura: 'rally' }],
  ['REBAJAS', { clase: 'rarezas', cuerpo: 'carrito', ruedas: 'cromo' }],
  ['SOBREMESA', { clase: 'rarezas', cuerpo: 'sofa', ruedas: 'cromo' }],
  ['ESPUMA', { clase: 'rarezas', cuerpo: 'banera', ruedas: 'radios' }],
  ['HORA DEL BAÑO', { clase: 'rarezas', cuerpo: 'pato', ruedas: 'serie' }],
  ['TALLA 45', { clase: 'rarezas', cuerpo: 'zapatilla', ruedas: 'serie' }],
  ['NOCTURNO EN DO', { clase: 'rarezas', cuerpo: 'piano', ruedas: 'cromo' }],
  ['AL ABORDAJE', { clase: 'rarezas', cuerpo: 'pirata', ruedas: 'radios' }],
  ['MEDIANOCHE', { clase: 'rarezas', cuerpo: 'calabaza', ruedas: 'radios', llantaC: 'oro' }],
  ['ROSSO CORSA', { clase: 'rarezas', cuerpo: 'berlinetta', ruedas: 'cinco', llantaC: 'plata' }],
  ['CUARTO DE MILLA', { clase: 'rarezas', cuerpo: 'biturbo', ruedas: 'cinco', llantaC: 'grafito' }],
  ['PUERTO DE MONTAÑA', { clase: 'rarezas', cuerpo: 'gtazul', ruedas: 'cinco', llantaC: 'oro' }],
].map(([name, cfg]) => ({ name, cfg: norm(cfg.clase === 'deportivo' ? cfg : { ...bodySet(cfg.clase, cfg.cuerpo), ...cfg }) }));
const okIn = (cl, k, v) => { const l = (CLASES[cl] || CLASES.deportivo).p[k]; return !l || l.includes(v); };
const misfit = (cl, c) => Object.keys(CLASES[cl].p).filter(k => !okIn(cl, k, c[k])).length;
const nearest = c => CLS_KEYS.reduce((b, cl) => misfit(cl, c) < misfit(b, c) ? cl : b, 'deportivo');   // la clase que obliga a cambiar menos piezas
function inClass(c, cl) { c.clase = cl; for (const k of ORDER) if (c[k] === undefined) c[k] = DEFAULT[k]; for (const [k, l] of Object.entries(CLASES[cl].p)) if (l && !l.includes(c[k])) c[k] = l[0]; return c; }   // y nada vacío: lo que falte, lo de serie   // ajusta lo que no encaje a la pieza de serie de la clase
DEFAULT.clase = 'deportivo';
// piezas que le van a cada carrocería (set); al cambiar de una a otra se ponen solo donde siguen puestas las de la anterior
export function bodySet(cl, cuerpo) { return BODY[cl]?.[cuerpo]?.set || {}; }
function suit(cl, from, to, c) {
  const o = {}, A = bodySet(cl, from), B = bodySet(cl, to), { p, base } = CLASES[cl], first = k => cl === 'deportivo' ? p[k][0] : base[k] ?? (!p[k] || p[k].includes(DEFAULT[k]) ? DEFAULT[k] : p[k][0]);
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) if (c[k] === (A[k] ?? first(k)) || c[k] === first(k)) o[k] = B[k] ?? first(k);
  return o;
}
// la clase RALLY se quitó (22-dic-2026): sus coches guardados y sus códigos pasan a DE CALLE (compacto) o, con carrocería de deportivo, a DEPORTIVO
function noRally(o) {
  if (o.clase !== 'rally') return o;
  const own = !['serie', 'ancho', 'remaches', 'shooting'].includes(o.cuerpo);
  return { ...o, clase: own ? 'clasico' : 'deportivo', cuerpo: own ? 'hatch' : o.cuerpo };
}
const nameOf = (k, v) => (MODULES[k].n && MODULES[k].n[v]) || String(v).toUpperCase();
export const partName = nameOf;   // nombre visible de una pieza (modo creador)

// desbloqueos: letras D-R-I-F-T-F-L-I-P recogidas y zonas con récord (lo que ya guarda el juego)
const LOCKS = {};   // 15-dic (usuario): ninguna pieza bloqueada; el sistema se queda por si vuelve
function progress() {
  let letras = 0, zonas = 0;
  try { letras = (JSON.parse(localStorage.getItem('driftflip.letras')) || []).length; } catch {}
  try { zonas = Object.keys(JSON.parse(localStorage.getItem('driftflip.zonas')) || {}).length; } catch {}
  return { letras, zonas };
}
function lockOf(k, v, pr) { const L = LOCKS[k + ':' + v]; if (!L) return null; pr = pr || progress(); return (L.letras && pr.letras < L.letras) ? L.letras + ' LETRAS' : (L.zonas && pr.zonas < L.zonas) ? L.zonas + (L.zonas > 1 ? ' ZONAS' : ' ZONA') + ' CON RÉCORD' : null; }

// config guardada → config completa y válida (las piezas nuevas toman su valor por defecto)
export function norm(o) {
  const c = { ...DEFAULT }; if (!o || typeof o !== 'object') return c;
  o = noRally(o);
  for (const k of ORDER) { const M = MODULES[k]; if (M.text) { if (typeof o[k] === 'string') c[k] = clean(o[k], M.text); } else if (o[k] in M.v) c[k] = o[k]; }
  if (o.clase in CLASES) for (const [k, v] of Object.entries(CLASES[o.clase].base)) if (!(o[k] in MODULES[k].v)) c[k] = v;   // lo que no trae: lo de serie de su clase (una rareza sin pintura sale con la de su vehículo, no naranja)
  inClass(c, o.clase in CLASES ? o.clase : nearest(c));   // coche de antes de las clases o de OG: pasa a la clase más cercana
  if (MODULES.tDer.tune && (+c.tDer) + (+c.tGir) + (+c.tTur) > TUNE_PTS) c.tDer = c.tGir = c.tTur = '2';
  return c;
}
// efectos que lee game.js
const SMOKE = { negro: [0x2a2a34, 0x3a3a44, 0x4a4a54], rojo: [0xff5a6a, 0xff7a8a, 0xffa0aa], azul: [0x5a8aff, 0x7aa8ff, 0xa0c4ff], rosa: [0xff7ad8, 0xff9ae4, 0xffbaee], verde: [0x5aff8a, 0x7affa4, 0xa4ffc0], amarillo: [0xffe050, 0xffe880, 0xfff0a8], morado: [0xa06aff, 0xb88aff, 0xd0b0ff], naranja: [0xff8a30, 0xffa050, 0xffc080], turquesa: [0x30d8c0, 0x60e8d0, 0xa0f4e4] };
const SPARK = { cromo: [0xe8ecf0, 0xffffff], oro: [0xffe070, 0xffffff], azul: [0x5aa8ff, 0xd8ecff], verde: [0x6aff8a, 0xe0ffe8], rosa: [0xff6ad8, 0xffe0f4], blanco: [0xffffff, 0xd8e0ff], morado: [0xa06aff, 0xecdcff], rojo: [0xff4a3a, 0xffd8c0] };
const FLAME = { azul: [0xffffff, 0x8ad8f0, 0x3a8af0], morado: [0xffffff, 0xd0a0ff, 0x8a4ad8], verde: [0xffffff, 0xa0ffb0, 0x3ad86a], rosa: [0xffffff, 0xffa0e0, 0xf04ab8], rojo: [0xffe0c0, 0xff6040, 0xd81c1c], arcoiris: [0xff5a5a, 0xffe050, 0x5aff8a, 0x5ac8ff, 0xc07aff] };

// antiparpadeo: muchas piezas comparten cara con otra (franjas, rejillas, tornillos...) y las dos caras coplanarias se pelean
// en el búfer de profundidad. Cada caja crece unas milésimas según su tamaño: la más pequeña siempre asoma por encima de la grande.
export function zBias(w, h, d) {
  const L = Math.max(-3, Math.min(20, -Math.log2(Math.max(1e-7, w * h * d))));
  return Math.min(.0015 + .0003 * (L + 3), Math.max(.0015, .35 * Math.min(w, h, d))) + .00002 * L;
}
// part(g, w, h, d, color, x, y, z, hull, mat) viene de game.js (material toon + contorno de tinta)
export function makeCar(part0, opt = {}) {   // opt.cfg: config fija; opt.persist === false: no guarda (miniaturas, rivales)
  const part = (g, w, h, d, ...r) => { const e = 2 * zBias(w, h, d); return zAxis < 0 ? part0(g, w + e, h + e, d + e, ...r) : part0(g, w + (zAxis === 0) * e, h + (zAxis === 1) * e, d + (zAxis === 2) * e, ...r); };
  const car = new THREE.Group();
  const tilt = new THREE.Group(); tilt.position.y = .7; tilt.rotation.order = 'YXZ'; car.add(tilt);
  const inner = new THREE.Group(); inner.position.y = -.7; tilt.add(inner);
  const body = new THREE.Group(); inner.add(body);
  const kit = new THREE.Group(); body.add(kit);   // carrocería entera: sube o baja con la ALTURA
  const mods = new THREE.Group(), neonG = new THREE.Group(), headG = new THREE.Group(), tailG = new THREE.Group(), popG = new THREE.Group(); popG.userData.dyn = true; kit.add(mods, neonG, headG, tailG, popG);
  const tailM = new THREE.MeshBasicMaterial({ color: 0x9a1a28 });
  const headM = new THREE.MeshBasicMaterial({ color: 0xfff2b0 });   // faros: el estilo (hora del día) los apaga o los enciende
  const neonM = new THREE.MeshBasicMaterial({ color: 0x40e0ff, vertexColors: true });   // todo el neón del coche: game.js anima su color
  const discM = new THREE.MeshBasicMaterial({ color: 0x3a3a44 });   // discos de freno: se ponen al rojo al frenar
  const blinkM = { r: new THREE.MeshBasicMaterial({ color: 0xff2a3a }), b: new THREE.MeshBasicMaterial({ color: 0x2a6aff }), a: new THREE.MeshBasicMaterial({ color: 0xffb020 }) };
  const marker = () => { const o = new THREE.Object3D(); kit.add(o); return o; };
  const tipL = marker(), tipR = marker(), exL = marker(), exR = marker();
  const wheels = [];
  for (const [x, z] of [[.88, 1.4], [-.88, 1.4], [.88, -1.4], [-.88, -1.4]]) {
    const piv = new THREE.Group(); piv.position.set(x, .36, z); inner.add(piv);
    const cam = new THREE.Group(); piv.add(cam);
    const sp = new THREE.Group(); cam.add(sp);
    wheels.push({ piv, cam, sp, front: z > 0, side: Math.sign(x), z });
  }
  let cfg;
  if (opt.cfg) cfg = norm(opt.cfg); else { let s = null; try { s = JSON.parse(localStorage.getItem('driftflip.car') || 'null'); } catch {} cfg = norm(s); }

  let baked = [], pts = {}, noSave = false;   // noSave: vista previa del taller (no se guarda)
  const R = { neonHex: 0x40e0ff, headTint: 0xffffff, tune: { drift: 1, spin: 1, turbo: 1 } };
  function build() {
    disposeBaked(baked); baked = [];   // libera las mallas fusionadas del montaje anterior (si no, cada cambio de pieza deja geometría en la GPU)
    mods.clear(); neonG.clear(); headG.clear(); tailG.clear(); popG.clear(); popG.position.y = 0;
    for (const w of wheels) { w.sp.clear(); w.cam.clear(); w.cam.add(w.sp); }
    const veh = cfg.clase === 'rarezas' ? VEH[cfg.cuerpo] : null;   // rareza: un vehículo entero en lugar de las piezas
    const base = cfg.pintura !== 'auto' ? PAINTS[cfg.pintura] : veh ? veh.paint : PAINTS[CLASES[cfg.clase].base.pintura] || PAINTS.naranja, fin = FIN[cfg.acabado] ? cfg.acabado : null, L = LUNAS[cfg.lunas];
    let m = base.m, d = base.d; if (fin === 'carbono') { m = 0x2e2e38; d = 0x24242c; }
    const FF = fin && FIN[fin], bath = FF?.all; if (FF?.m) { m = FF.m; d = FF.d; } if (fin === 'ledpulso') { m = NEONS[cfg.neonC]; d = m - 1; }   // d distinto de m: hay piezas que los distinguen
    if (fin) { m = lighten(m, FIN[fin].l); d = lighten(d, FIN[fin].l); }
    const P = { m, d, a: cfg.acento === 'auto' ? base.a : PAINTS[cfg.acento].m, gl: L.gl, cy: L.cy };
    P.s = cfg.serC === 'auto' ? P.a : PAINTS[cfg.serC].m;   // color de las pegatinas
    const rp = cfg.techoC === 'auto' ? null : PAINTS[cfg.techoC];
    const PR = rp ? { ...P, m: fin ? lighten(rp.m, FIN[fin].l) : rp.m, d: fin ? lighten(rp.d, FIN[fin].l) : rp.d } : P;
    const pat = cfg.patron, l2 = c => fin ? lighten(c, FIN[fin].l) : c, C2 = l2(cfg.patronC === 'auto' ? P.a : PAINTS[cfg.patronC].m), HARL = [P.m, C2, l2(P.a === C2 ? W : P.a), l2(PAINTS[cfg.patronC === 'turquesa' || cfg.pintura === 'turquesa' ? 'mandarina' : 'turquesa'].m)];
    const paint = new Set([P.m, P.d, PR.m, PR.d, ...(pat === 'ninguno' ? [] : HARL)]); let nHarl = 0;
    R.neonHex = NEONS[cfg.neonC]; R.headTint = FAROS[cfg.faroC];
    const tv = k => +cfg[k] - 2; R.tune = { drift: 1 - .14 * tv('tDer'), spin: 1 + .07 * tv('tGir'), turbo: 1 + .15 * tv('tTur') };
    const CH = chassis(cfg.clase, cfg.cuerpo);
    const warp = (w, h, dd, x, y, z) => { const x0 = CH.mx(x - w / 2), x1 = CH.mx(x + w / 2), y0 = CH.my(y - h / 2), y1 = CH.my(y + h / 2), z0 = CH.mz(z - dd / 2), z1 = CH.mz(z + dd / 2); return [x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; };
    const wpt = p => [CH.mx(p[0]), CH.my(p[1]), CH.mz(p[2])];
    // segundo color: la parte de cada caja de chapa que cae en su zona se repinta encima (la caja pequeña gana: zBias)
    const Y2 = CH.my(.585), ZF = CH.mz(.62), ZB = CH.mz(-.75), XA = CH.mx(.72);
    const paintPart = (g, w, h, dd, c, x, y, z, hull, mm) => {
      const o = part(g, w, h, dd, c, x, y, z, hull, mm); if (pat === 'ninguno') return o;
      const over = (col, x0, x1, y0, y1, z0, z1) => { const W2 = x1 - x0, H2 = y1 - y0, D2 = z1 - z0; if (W2 > .01 && H2 > .01 && D2 > .01) part(g, W2 + .001, H2 + .001, D2 + .001, col, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, false, fin ? finMat(fin, col) : undefined); };
      if (pat === 'arlequin') { const i = HARL.indexOf(c); if (i >= 0 && dd > 3) { over(HARL[(i + 1) % 4], x - w / 2, x + w / 2, y - h / 2, y + h / 2, ZF, z + dd / 2); over(HARL[(i + 2) % 4], x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - dd / 2, ZB); } return o; }   // la caja larga, en tres paneles
      if (c !== P.m) return o;
      let [x0, x1, y0, y1, z0, z1] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - dd / 2, z + dd / 2];
      if (pat === 'bajos') y1 = Math.min(y1, Y2); else if (pat === 'cintura') y0 = Math.max(y0, Y2); else if (pat === 'morro') z0 = Math.max(z0, ZF); else if (pat === 'cola') z1 = Math.min(z1, ZB);
      else if (pat === 'mitad') x0 = Math.max(x0, 0); else if (Math.abs(x) < XA) return o;
      over(C2, x0, x1, y0, y1, z0, z1);
      return o;
    };
    const bathC = c => { _c.setHex(c); const l = .3 * _c.r + .59 * _c.g + .11 * _c.b; return l < .08 ? null : l < .3 ? (fin === 'platino' ? 0x98a2b6 : 0xb87a2c) : fin === 'platino' ? P.m : P.d; };   // lo oscuro, ahumado: que se sigan leyendo las piezas
    const bathM = c => { const b = bathC(c); return b == null ? undefined : finMat(fin, b); };
    const mk = g => (w0, h0, d0, c, x0, y0, z0, hull = true, mm) => {
      const [w, h, dd, x, y, z] = warp(w0, h0, d0, x0, y0, z0);
      if (pat === 'arlequin' && !mm && c === P.m && w * dd + h * dd > .12) c = HARL[nHarl++ % 4];   // cada panel, de un color
      if (mm === NEON) return part(neonG, w, h, dd, 0xffffff, x, y, z, false, glowM(0xffffff));
      if (mm && mm.blink) { const o = part(g, w, h, dd, 0, x, y, z, false, blinkM[mm.blink]); o.userData.dyn = true; return o; }
      if (!mm && c === P.gl) { const o = part(g, w, h, dd, c, x, y, z, hull, glassMat(c, Math.min(1, L.op))); o.userData.dyn = true; return o; }   // con textura: no se fusiona
      else if (!mm && fin && paint.has(c)) mm = finMat(fin, c);
      else if (!mm && bath && zAxis < 0) mm = bathM(c);   // baño: también lo que no va pintado, menos las pegatinas
      if (hull && paint.has(c) && w > .4 && dd > .4 && h > .12) {   // bisel: el canto de arriba de las cajas grandes de chapa se mete un poco (no parecen ladrillos)
        const b = Math.min(.05, h * .25); paintPart(g, w - 2 * b, b, dd - 2 * b, c, x, y + h / 2 - b / 2, z, hull, mm);
        return paintPart(g, w, h - b, dd, c, x, y - b / 2, z, hull, mm);
      }
      return paintPart(g, w, h, dd, c, x, y, z, hull, mm);
    };
    const put = mk(mods);
    const lamps = { h: [], t: [] };
    const light = (mat, g = mods) => (...a) => { const [w, h, dd, x, y, z] = warp(...a), o = part(g !== mods ? g : mat === headM ? headG : tailG, w, h, dd, 0, x, y, z, false, mat); if (g !== mods) o.userData.dyn = true;
      if (mat === headM || mat === tailM) lamps[mat === headM ? 'h' : 't'].push([g, w, h, x, y, z]); return o; };
    const head = light(headM), tail = light(tailM);
    const cab = cfg.techo !== 'descapotable';
    const X = { top: { coupe: 1.37, targa: 1.38, ventilado: 1.37, baca: 1.71, burbuja: 1.41, alto: 1.57, vinilo: 1.38, fastback: 1.37 }[cfg.techo] ?? null, cab,
      my: { muscle: 1.02, rally: 1.04, cuna: .96 }[cfg.cuerpo] ?? .98, neon: R.neonHex };
    const own = BODY[cfg.clase]?.[cfg.cuerpo];   // carrocería propia (car-sport.js, car-street.js)
    pts = {};
    const sx = cfg.cuerpo === 'muscle' ? .99 : .965;   // costado de la carrocería (serigrafías, pasos de rueda, neón)
    const stx = X.sx = own?.sx ?? sx;   // donde se pegan las serigrafías
    if (veh) pts = veh.draw(put, P, { head, tail, glow: glowM, blink: BL });   // rareza: el vehículo trae sus luces y sus puntos de estela y turbo
    else {
      const SHAPES = ['cuerpo', 'capo', 'techo', 'accesorio', 'retro', 'ventana', 'aleron', 'paraD', 'paraT', 'escape', 'faldones', 'vinilo'];
      if (own?.draw) own.draw(put, P, { glow: glowM, roof: PR.m, top: X.top, up: y => { X.top = y; } });
      for (const k of SHAPES) { if (own?.draw && k === 'cuerpo') continue; const f = MODULES[k].v[cfg[k]]; if (f) Object.assign(pts, f(mods, k === 'techo' ? PR : P, put, cfg, X) || {}); }

      // ---- firma de la clase: siempre puesta, para reconocerla de un vistazo (la del deportivo y la de los coches de calle van en cada carrocería) ----
      switch (cfg.clase) {
        case 'truck':   // aletines de goma y bajos a la vista (largueros, ejes y diferenciales)
          for (const z of [1.4, -1.4]) for (const s of [1, -1]) {
            const fl = CH.wz ? (w, h, d, c, x, y, dz, hull) => part(mods, w, CH.my(y + h / 2) - CH.my(y - h / 2), d, c, CH.mx(x), CH.my(y), CH.wz[z > 0 ? 0 : 1] + dz, hull) : (w, h, d, c, x, y, dz, hull) => put(w, h, d, c, x, y, z + dz, hull);   // con ejes propios, encima de su rueda
            fl(.16, .1, 1.2, DK, s * 1.0, .82, 0, true); for (const dz of [-.6, .6]) fl(.16, .28, .1, DK, s * 1.0, .66, dz, false);
          }
          for (const s of [1, -1]) put(.12, .12, 3.6, DK, s * .5, .28, 0, false);
          for (const z of [1.4, -1.4]) { put(1.5, .08, .08, MET, 0, .3, z, false); put(.4, .22, .3, MET, 0, .3, z, false); } break;
        case 'clasico': if (own) break;   // solo los antiguos: moldura cromada de cintura y marcos de ventanilla
          for (const s of [1, -1]) { put(.02, .04, 4.3, SILV, s * .965, .7, 0, false); if (cab) put(.02, .03, 1.9, SILV, s * .825, 1.235, -.4, false); }
          put(1.0, .03, .02, SILV, 0, .62, 2.215, false); break;
      }

      // ---- serigrafías ----
      const pal = { a: P.s, k: DK, w: W, r: RED, y: YEL, o: 0xff8a20, c: 0x4ac8e8, p: 0xf08ab8, g: 0x5ab84a, m: P.m };
      if (cfg.serLado !== 'ninguna') {
        const s = cfg.serLado;
        if (s === 'tiburon') stamp(put, SPR.tiburon, pal, [0, .5, 2.215], 'x', 'y', .07);
        else {
          const dz = cfg.dorsal !== 'ninguno' && s !== 'ajedrez';   // con dorsal: la serigrafía, más pequeña, en la mitad delantera
          const rows = SPR[s], px = s === 'ajedrez' ? .08 : dz ? .045 : .06, y = s === 'ajedrez' ? .46 : .56, txt = s === 'kana';
          for (const side of [1, -1]) stamp(put, rows, pal, [side * stx, y, dz ? .3 : -.05], txt && side < 0 ? 'z' : '-z', 'y', px);
        }
      }
      if (cfg.serCapo !== 'ninguna') {
        const s = cfg.serCapo, rows = TOP[s], px = s === 'novato' ? .06 : s === 'calavera' ? .08 : .07;
        const o = s === 'novato' ? [.55, .965, 1.85] : [0, .965, s === 'sol' ? 1.62 : 1.68];
        stamp(put, rows, pal, o, '-x', 'z', px);
      }
      const num = cfg.dorsal !== 'ninguno' ? cfg.dorsal : '7';
      if (cfg.serTecho !== 'ninguna' && X.top != null) {
        const s = cfg.serTecho, rows = s === 'dorsal' ? roundel(num) : TOP[s];
        stamp(put, rows, pal, [0, X.top + .01, -.5], '-x', 'z', s === 'dorsal' ? .08 : .09);
      }
      if (cfg.dorsal !== 'ninguno') for (const side of [1, -1]) stamp(put, roundel(cfg.dorsal), pal, [side * (stx + .005), .56, cfg.serLado !== 'ninguna' && cfg.serLado !== 'ajedrez' && cfg.serLado !== 'tiburon' ? -.56 : -.2], side > 0 ? '-z' : 'z', 'y', .045);
      if (cfg.banda) { const rows = textRows(cfg.banda, 'w', 'k'), px = Math.min(.026, 1.5 / rows[0].length); stamp(put, rows, pal, cab ? [0, 1.14, .56] : [0, 1.13, .47], 'x', 'y', px); }
      if (cfg.placa) { const rows = textRows(cfg.placa, 'k', 'w'); stamp(put, rows, pal, [0, .6, -2.215], '-x', 'y', Math.min(.022, .62 / rows[0].length)); }

      // ---- faros, pilotos y luces extra ----
      if (own?.faros && cfg.faros === 'serie') own.faros(put, head, { glow: glowM });
      else switch (cfg.faros) {
        case 'redondos': for (const s of [1, -1]) for (const x of [.42, .72]) { put(.22, .22, .08, DK, s * x, .7, 2.19, false); head(.16, .16, .1, s * x, .7, 2.2); } break;
        case 'tira': put(1.6, .1, .08, DK, 0, .76, 2.19, false); head(1.5, .05, .1, 0, .76, 2.2); break;
        case 'angel': for (const s of [1, -1]) { const x = s * .58; put(.36, .22, .08, DK, x, .72, 2.19, false); head(.12, .1, .1, x, .72, 2.2); for (const [w, h, dx, dy] of [[.34, .03, 0, .1], [.34, .03, 0, -.1], [.03, .2, .16, 0], [.03, .2, -.16, 0]]) head(w, h, .02, x + dx, .72 + dy, 2.235); } break;
        case 'cuadruple': for (const x of [-.72, -.35, .35, .72]) head(.16, .12, .1, x, .72, 2.2); break;
        case 'enfado': for (const s of [1, -1]) { head(.5, .1, .1, s * .58, .72, 2.2); put(.22, .05, .12, DK, s * .42, .78, 2.21, false); put(.22, .05, .12, DK, s * .66, .8, 2.21, false); put(.14, .05, .12, DK, s * .82, .82, 2.21, false); } break;
        case 'escamoteables': { const pp = mk(popG), ph = light(headM, popG);   // se levantan de noche (game.js mueve popG)
          for (const s of [1, -1]) { pp(.46, .08, .36, P.m, s * .58, 1.0, 1.95); pp(.44, .16, .3, DK, s * .58, .9, 1.95, false); ph(.36, .1, .02, s * .58, .92, 2.11); } break; }
        case 'rendija': for (const s of [1, -1]) { put(.6, .1, .08, DK, s * .6, .74, 2.19, false); head(.54, .035, .1, s * .6, .75, 2.2); } break;
        case 'colmillos': for (const s of [1, -1]) { put(.6, .28, .06, DK, s * .6, .68, 2.18, false); head(.5, .06, .1, s * .6, .77, 2.2); head(.08, .2, .1, s * .82, .66, 2.2); head(.06, .1, .1, s * .5, .71, 2.2); } break;
        case 'pixel': for (const s of [1, -1]) { put(.5, .24, .08, DK, s * .6, .71, 2.18, false); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) head(.08, .08, .1, s * (.42 + i * .12), .66 + j * .1, 2.2); } break;
        case 'cruz': for (const s of [1, -1]) { put(.3, .28, .08, DK, s * .66, .7, 2.18, false); head(.24, .06, .1, s * .66, .7, 2.2); head(.07, .22, .1, s * .66, .7, 2.2); } break;
        case 'ciclope': put(1.0, .26, .08, DK, 0, .7, 2.18, false); head(.24, .2, .1, 0, .7, 2.2); for (const s of [1, -1]) head(.26, .05, .1, s * .34, .7, 2.2); break;
        default: head(.5, .14, .1, .58, .74, 2.2); head(.5, .14, .1, -.58, .74, 2.2);
      }
      if (own?.pilotos && cfg.pilotos === 'serie') own.pilotos(put, tail);
      else switch (cfg.pilotos) {
        case 'redondos': put(1.7, .12, .06, DK, 0, .8, -2.2, false); for (const x of [-.68, -.35, .35, .68]) tail(.18, .16, .08, x, .8, -2.21); break;
        case 'tira': tail(1.8, .05, .08, 0, .74, -2.21); break;
        case 'separados': for (const s of [1, -1]) tail(.5, .16, .08, s * .6, .8, -2.21); break;
        case 'led': put(1.76, .12, .06, DK, 0, .8, -2.2, false); for (let i = 0; i < 7; i++) tail(.18, .08, .08, -.72 + i * .24, .8, -2.21); break;
        case 'barras': for (const s of [1, -1]) for (let i = 0; i < 3; i++) tail(.09, .22, .08, s * (.5 + i * .17), .8, -2.21); break;
        case 'aros': for (const x of [-.68, -.38, .38, .68]) { tail(.24, .2, .07, x, .8, -2.21); put(.12, .1, .03, DK, x, .8, -2.245, false); } break;
        case 'cruz': for (const s of [1, -1]) { put(.34, .26, .06, DK, s * .66, .8, -2.19, false); tail(.28, .06, .08, s * .66, .8, -2.21); tail(.08, .22, .08, s * .66, .8, -2.21); } break;
        case 'flechas': for (const s of [1, -1]) for (let i = 0; i < 2; i++) for (const [dx, dy] of [[0, .07], [.06, 0], [0, -.07]]) tail(.1, .065, .08, s * (.45 + i * .24 + dx), .8 + dy, -2.21); break;
        case 'ala': tail(.5, .05, .08, 0, .78, -2.21); for (const s of [1, -1]) { tail(.4, .05, .08, s * .43, .82, -2.21); tail(.28, .05, .08, s * .74, .86, -2.21); tail(.05, .16, .08, s * .88, .78, -2.21); } break;
        default: tail(1.7, .14, .08, 0, .8, -2.21);   // luz de freno: cambia de color, no se fusiona
      }
      switch (cfg.extra) {
        case 'barra': if (X.top != null) { put(1.3, .1, .14, DK, 0, X.top + .08, .02); head(1.2, .06, .02, 0, X.top + .08, .1); } else { put(1.3, .1, .14, DK, 0, .44, 2.36); head(1.2, .06, .02, 0, .44, 2.44); } break;
        case 'focos': { const y = X.top != null ? X.top + .14 : 1.04, z = X.top != null ? .12 : 2.0; for (const x of [-.54, -.18, .18, .54]) { put(.24, .22, .1, DK, x, y, z); head(.18, .16, .02, x, y, z + .06); } break; }
        case 'antiniebla': for (const s of [1, -1]) { put(.24, .13, .06, DK, s * .6, .42, 2.3, false); put(.18, .1, .02, 0, s * .6, .42, 2.335, false, glowM(0xffd040)); } break;
        case 'cejas': for (const s of [1, -1]) put(.5, .03, .04, 0, s * .58, .84, 2.22, false, NEON); break;
        case 'balizas': { const y = X.top != null ? X.top : 1.0, z = X.top != null ? -.1 : 1.7; for (const s of [1, -1]) { put(.2, .06, .2, DK, s * .55, y + .03, z); put(.16, .14, .16, 0, s * .55, y + .13, z, false, BL.a); } break; }
        case 'pod': put(1.4, .22, .16, DK, 0, 1.06, 1.98); for (const x of [-.5, -.17, .17, .5]) head(.26, .16, .02, x, 1.06, 2.07); break;
        case 'spot': put(.1, .1, .16, SILV, -.98, 1.0, .62); put(.04, .2, .04, SILV, -.98, .86, .6, false); head(.08, .08, .02, -.98, 1.0, .71); break;
      }
    }
    // ---- halos: uno por grupo de luces de cada lado (izquierda, centro, derecha) ----
    R.halo = { h: [], t: [], r: [] };
    for (const k of ['h', 't']) {
      const cl = new Map();
      for (const [g, w, h, x, y, z] of lamps[k]) { const key = (g === popG ? 'p' : 'm') + (Math.abs(x) < .15 ? 0 : Math.sign(x)); let c = cl.get(key); if (!c) cl.set(key, c = { g, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z: 0, n: 0 }); c.x0 = Math.min(c.x0, x - w / 2); c.x1 = Math.max(c.x1, x + w / 2); c.y0 = Math.min(c.y0, y - h / 2); c.y1 = Math.max(c.y1, y + h / 2); c.z += z; c.n++; }
      for (const c of cl.values()) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: k === 'h' ? 0xfff0c8 : 0xff2a3a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
        const x = (c.x0 + c.x1) / 2, y = (c.y0 + c.y1) / 2, z = c.z / c.n + (k === 'h' ? .1 : -.1), sz = Math.max(c.x1 - c.x0, c.y1 - c.y0) + .5;
        sp.position.set(x, y, z); sp.scale.setScalar(sz); sp.userData.s = sz; c.g.add(sp); R.halo[k].push(sp);
        if (k === 't' && Math.abs(x) > .15) {   // luz de marcha atrás: blanca, por dentro del piloto
          const r = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
          r.position.set(x * .55, y - .02, z); r.scale.setScalar(.7); c.g.add(r); R.halo.r.push(r);
        }
      }
    }
    if (!veh) {
      // ---- pasos de rueda: hueco oscuro en el costado alrededor de cada rueda ----
      if (cfg.altura !== 'monster') for (const z of [1.4, -1.4]) for (const s of [1, -1]) for (const [h, d, y] of [[.3, .96, .5], [.08, .8, .69], [.06, .52, .76]]) CH.wz ? part(mods, .02, h * CH.ws, d * CH.ws, 0x0c0c12, s * (CH.mx(sx) + .006), y * CH.ws, CH.wz[z > 0 ? 0 : 1], false) : put(.02, h, d, 0x0c0c12, s * (sx + .006), y, z, false);   // en arco (con ejes propios, a la medida de la rueda)
      // ---- neón ----
      const nz = cfg.neon;
      if (nz === 'faldones' || nz === 'completo') { for (const s of [1, -1]) put(.06, .04, 2.6, 0, s * .9, .27, 0, false, NEON); put(1.6, .04, .06, 0, 0, .27, 1.3, false, NEON); }
      if (nz === 'pasos' || nz === 'completo') for (const z of [1.4, -1.4]) for (const s of [1, -1]) { const x = s * (sx + .016); put(.03, .04, .84, 0, x, .76, z, false, NEON); for (const dz of [-.42, .42]) put(.03, .36, .04, 0, x, .58, z + dz, false, NEON); }
      if ((nz === 'ventanas' || nz === 'completo') && cab) for (const s of [1, -1]) { const x = s * .825; put(.03, .03, 1.9, 0, x, .79, -.4, false, NEON); put(.03, .03, 1.9, 0, x, 1.21, -.4, false, NEON); put(.03, .42, .03, 0, x, 1.0, .53, false, NEON); put(.03, .42, .03, 0, x, 1.0, -1.33, false, NEON); }
      if (nz === 'rejilla' || nz === 'completo') { put(1.0, .034, .02, 0, 0, .62, 2.228, false, NEON); put(1.0, .034, .02, 0, 0, .5, 2.228, false, NEON); for (const s of [1, -1]) put(.03, .15, .02, 0, s * .5, .56, 2.228, false, NEON); }

      if (nz === 'contorno') { for (const s of [1, -1]) put(.03, .03, 4.1, 0, s * (sx + .02), .785, 0, false, NEON); for (const z of [2.235, -2.265]) put(1.9, .03, .02, 0, 0, z > 0 ? .635 : .695, z, false, NEON); }
      if (nz === 'techo' && X.top != null) { for (const s of [1, -1]) put(.03, .03, 1.34, 0, s * .75, X.top - .04, -.5, false, NEON); for (const z of [.17, -1.17]) put(1.5, .03, .03, 0, 0, X.top - .04, z, false, NEON); }
      if (nz === 'aletas') for (const s of [1, -1]) { put(.03, .03, 1.5, 0, s * .915, .975, 1.35, false, NEON); put(.03, .3, .03, 0, s * .93, .82, 2.215, false, NEON); }

      // ---- interior (se ve con lunas claras o descapotable) y detalles ----
      const ci = cfg.cabina;
      if (ci === 'baquets' || ci === 'completo') for (const s of [1, -1]) { put(.54, .16, .54, P.a, s * .4, .85, -.5); put(.54, .54, .16, P.a, s * .4, 1.03, -.79); put(.3, .1, .06, DK, s * .4, 1.2, -.86, false); }
      if (ci === 'jaula' || ci === 'completo') { for (const z of [-1.1, .3]) { for (const s of [1, -1]) put(.05, .4, .05, MET, s * .7, 1.0, z, false); put(1.4, .05, .05, MET, 0, 1.2, z, false); } for (const s of [1, -1]) put(.05, .05, 1.4, MET, s * .7, 1.2, -.4, false); }
      if (ci === 'piloto' || ci === 'completo') { put(.36, .3, .26, DK, -.4, .96, -.5); put(.26, .26, .28, P.a, -.4, 1.2, -.48); put(.2, .08, .02, 0x101018, -.4, 1.2, -.33, false); put(.28, .28, .04, DK, -.4, 1.0, -.08, false); put(.05, .05, .5, DK, -.4, .96, .18, false); }
      switch (cfg.colgante) {
        case 'dados': put(.02, .12, .02, DK, -.2, 1.12, .57, false); for (const [x, y] of [[-.24, 1.03], [-.15, 1.0]]) { put(.08, .08, .08, W, x, y, .58, false); put(.02, .02, .01, DK, x, y, .625, false); } break;
        case 'muneco': put(.08, .1, .08, RED, .35, 1.1, .62, false); put(.14, .14, .14, 0xf0c8a0, .35, 1.22, .62, false); put(.04, .03, .01, DK, .35, 1.24, .695, false); break;
        case 'gato': put(.14, .14, .1, W, .35, 1.06, .62, false); put(.14, .11, .1, W, .35, 1.185, .62, false); for (const s of [1, -1]) put(.04, .05, .04, RED, .35 + s * .05, 1.26, .62, false); put(.04, .12, .04, W, .44, 1.2, .62, false); put(.05, .05, .01, GOLD, .35, 1.08, .675, false); break;
        case 'pato': put(.16, .1, .2, YEL, .35, 1.04, .6, false); put(.12, .12, .12, YEL, .35, 1.15, .65, false); put(.06, .03, .06, 0xff8a20, .35, 1.14, .73, false); break;
        case 'ambientador': put(.02, .1, .02, DK, -.1, 1.13, .57, false); put(.1, .16, .02, 0x3a9a5a, -.1, 1.01, .58, false); put(.04, .04, .021, 0x2a7444, -.1, 1.03, .585, false); break;
      }
      if (fin === 'oxido') for (const [x, y, z, w, h, dd] of [[.96, .5, 1.1, .02, .14, .3], [-.96, .62, -.7, .02, .1, .4], [.96, .66, -1.6, .02, .12, .22], [.3, .97, 1.8, .3, .02, .2], [-.4, .97, 1.2, .24, .02, .3], [-.96, .46, .6, .02, .12, .2]])
        put(w, h, dd, 0x8a4a2a, x, y, z, false);

    }

    // ---- ruedas: neumático + llanta en la parte que gira; pinzas y disco en la que no ----
    const mon = cfg.altura === 'monster', ws = mon ? 1.5 * CH.wm : CH.ws, wx = mon ? 1 : CH.wx, via = { serie: .88, metida: .8, fuera: .98 }[cfg.via] * (mon ? 1 : CH.vk), camber = { serie: 0, leve: .08, fuerte: .18, extrema: .32 }[cfg.caida];
    kit.position.y = { serie: 0, ras: -.09, rally: .14, monster: .46 }[cfg.altura];
    const rimK = { bajo: 1.17, estirado: 1.1 }[cfg.neumatico] || 1, RC = cfg.llantaC === 'auto' ? null : PAINTS[cfg.llantaC].m;
    for (const w of wheels) {
      const fk = w.front ? CH.fw : 1, fv = w.front ? CH.fvk : 1, r = ws * fk;   // rarezas: ruedas delanteras más pequeñas (carrito) o juntas en una sola (tuk-tuk)
      w.piv.position.set(CH.mx(w.side * via * fv), .36 * r, CH.wz ? CH.wz[w.front ? 0 : 1] : CH.mz(w.z)); w.cam.scale.set(r * wx, r, r); w.cam.rotation.z = w.side * camber;
      if (CH.hide) continue;   // tanque (orugas) y nave (levita): sin ruedas a la vista
      const wp = (a, b, cc, col, x, y, z, hull = true, mm) => part(w.sp, a, b, cc, col, x, y, z, hull, mm);
      if (cfg.ruedas !== 'tacos') MODULES.neumatico.v[cfg.neumatico](wp);
      const rimW = cfg.neumatico === 'slick' ? 1.27 : 1;   // el slick es más ancho: la llanta también, o no se ve
      const rp2 = rimK === 1 && rimW === 1 ? wp : (a, b, cc, col, x, y, z, hull, mm) => wp(a * rimW, b * rimK, cc * rimK, col, x, y * rimK, z * rimK, hull, mm);
      if (cfg.ruedas !== 'tacos' && cfg.neumatico !== 'letras') wp(.346, .64, .64, 0x2c2c36, 0, 0, 0, false);   // flanco del neumático
      const rim = bath && cfg.ruedas !== 'tacos' ? (a, b, cc, col, x, y, z, hull, mm) => rp2(a, b, cc, col, x, y, z, hull, mm || (RC != null && col === RC ? undefined : bathM(col))) : rp2;   // baño: las llantas también, salvo color elegido
      MODULES.ruedas.v[cfg.ruedas](w.sp, P, rim, cfg, RC, X);
      if (cfg.ruedas !== 'tacos' && cfg.ruedas !== 'neon') for (let i = 0; i < 5; i++) { const a = i * TAU5; for (const s of [1, -1]) wp(.012, .035, .035, 0x24242c, s * .197, Math.sin(a) * .085 * rimK, Math.cos(a) * .085 * rimK, false); }   // tuercas
      if (cfg.discos !== 'si') part(w.cam, .012, .52, .52, 0x6e727e, w.side * .166, 0, 0, false);   // disco de freno (sin brillo) asomando tras la llanta
      if (cfg.pinzaC !== 'ninguna') part(w.cam, .05, .15, .12, PAINTS[cfg.pinzaC].m, w.side * .2, .13, -.12, false);
      if (cfg.discos === 'si') part(w.cam, .012, .62, .62, 0, w.side * .166, 0, 0, false, discM).userData.dyn = true;
    }

    tipL.position.set(...wpt(pts.tips[0])); tipR.position.set(...wpt(pts.tips[1]));
    exL.position.set(...wpt(pts.ex[0])); exR.position.set(...wpt(pts.ex[1]));
    // ~150 cajas sueltas → unas pocas mallas: carrocería, neón (un material propio que se anima) y cada rueda (gira por separado)
    baked.push(...bake(mods));
    const nb = bake(neonG); for (const o of nb) o.material = neonM; baked.push(...nb);
    for (const [g, m] of [[headG, headM], [tailG, tailM]]) { const b = bake(g); for (const o of b) o.material = m; baked.push(...b); }   // faros y pilotos: una malla cada uno, con su color vivo
    for (const w of wheels) { baked.push(...bake(w.sp)); w.sp.userData.dyn = true; baked.push(...bake(w.cam)); w.sp.userData.dyn = false; }
    if (opt.persist !== false && !noSave) try { localStorage.setItem('driftflip.car', JSON.stringify(cfg)); } catch {}
  }
  const vals = k => k === 'cuerpo' && cfg.clase === 'clasico' ? CLASES.clasico.p.cuerpo : Object.keys(MODULES[k].v).filter(v => okIn(cfg.clase, k, v) && !(opt.persist === false && k === 'acabado' && FIN_FX.has(v)));   // los de calle, en el orden de su lista: primero los de ahora
  function cycle(k, dir) {
    const ks = vals(k), pr = progress(); let i = ks.indexOf(cfg[k]);
    for (let n = 0; n < ks.length; n++) { i = (i + dir + ks.length) % ks.length; if (!lockOf(k, ks[i], pr)) break; }
    setV(k, ks[i]);
  }
  function setV(k, v) {
    const M = MODULES[k];
    if (M.text) v = clean(v, M.text);
    else if (!(v in M.v) || lockOf(k, v) || !okIn(cfg.clase, k, v)) return false;
    if (M.tune) { const sum = ORDER.filter(q => MODULES[q].tune && q !== k).reduce((s, q) => s + +cfg[q], 0); if (sum + +v > TUNE_PTS) return false; }
    if (cfg[k] === v) return false;
    const old = cfg.cuerpo; cfg = { ...cfg, [k]: v };
    if (k === 'cuerpo' && cfg.clase === 'rarezas') cfg = inClass({ ...cfg, pintura: 'auto', acento: 'auto', llantaC: 'auto', ...VEH[v].set }, 'rarezas');   // otro vehículo: con su pintura y sus ruedas
    if (k === 'cuerpo' && BODY[cfg.clase]) cfg = { ...cfg, ...suit(cfg.clase, old, v, cfg) };
    build(); return true;
  }
  // aleatorio con criterio: casi siempre la pieza de serie en lo que afea, una sola serigrafía, sin tocar textos ni reglaje
  const KEEP = { patron: .72, patronC: .5, serC: .6, techoC: .75, acento: .7, llantaC: .7, pinzaC: .5, acabado: .7, lunas: .75, neon: .6, neonModo: .6, altura: .7, caida: .7, via: .7, humo: .6, chispas: .7, llama: .7, estela: .7, huella: .6,
    faroC: .6, extra: .7, accesorio: .7, ventana: .75, retro: .8, cabina: .7, colgante: .7, discos: .6, motor: 1, turbo: 1, petardeo: 1, claxon: 1, vinilo: 1, serLado: 1, serCapo: 1, serTecho: 1, dorsal: 1 };
  function setClase(cl) { if (!(cl in CLASES) || cl === cfg.clase) return false; cfg = inClass({ ...cfg, ...CLASES[cl].base }, cl); build(); return true; }   // al cambiar: su pintura y vinilo de serie
  function random(anyClass) {   // anyClass: también sortea la clase (rivales). Sortea un estilo de la clase y monta con él; devuelve su nombre
    if (anyClass) cfg = inClass({ ...cfg }, CLS_KEYS[Math.random() * CLS_KEYS.length | 0]);
    const pr = progress(), c = { ...cfg }, base = inClass({ ...DEFAULT }, cfg.clase), SL = STYLES[cfg.clase] || [], [stName, st] = SL[Math.random() * SL.length | 0] || ['', {}];
    for (const k of ORDER) {
      const M = MODULES[k]; if (M.text || M.tune || (k === 'huella' && opt.persist === false)) continue;   // ciudad y rivales: sin gastar sorteo, para no mover lo que viene después
      const ks = vals(k).filter(v => !lockOf(k, v, pr));
      const sk = st[k] && st[k].filter(v => ks.includes(v)); if (sk && sk.length) { c[k] = sk[Math.random() * sk.length | 0]; continue; }
      const keep = CLASES[cfg.clase].p[k] ? Math.max(.8, KEEP[k] ?? 0) : KEEP[k] ?? 0;   // piezas de forma que el estilo no nombra: casi siempre las de serie
      c[k] = Math.random() < keep ? base[k] : ks[Math.random() * ks.length | 0];
    }
    if (cfg.clase !== 'deportivo') for (const [k, v] of Object.entries(bodySet(cfg.clase, c.cuerpo))) if (!st[k] || k === 'cuerpo') c[k] = v;   // de calle y truck: cada carrocería, con lo suyo
    if (c.altura === 'monster' && c.clase !== 'truck' && Math.random() < .7 && okIn(c.clase, 'altura', 'rally')) c.altura = 'rally';
    if (Math.random() < .6) { const k = (st.vinilo ? ['serLado', 'serCapo', 'serTecho', 'dorsal'] : ['vinilo', 'serLado', 'serCapo', 'serTecho', 'dorsal'])[Math.random() * (st.vinilo ? 4 : 5) | 0], ks = vals(k).slice(1).filter(v => !lockOf(k, v, pr)); const j = Math.random() * ks.length | 0; if (ks.length) c[k] = ks[j]; }   // en las rarezas solo hay «ninguna»: nada que sortear (antes quedaba vacía y el coche reventaba al pasar a otra clase, p. ej. un rival en una copa); el sorteo se gasta igual, para no mover el azar de lo que viene después
    cfg = c; build(); return stName;
  }
  function peek(k, dir) { const ks = vals(k), pr = progress(); let i = ks.indexOf(cfg[k]); for (let n = 0; n < ks.length; n++) { i = (i + dir + ks.length) % ks.length; if (!lockOf(k, ks[i], pr)) break; } return ks[i]; }
  build();
  return {
    car, tilt, inner, body, kit, wheels, tailM, headM, neonM, discM, tipL, tipR, exL, exR,
    dispose() { disposeBaked(baked); baked = []; tailM.dispose(); headM.dispose(); neonM.dispose(); discM.dispose(); for (const m of Object.values(blinkM)) m.dispose(); },
    get fx() { return CLASS_FX[cfg.clase] || CLASS_FX.deportivo; },
    tick(t, dt, k) { finishTick(t, k);   // luces que parpadean (sirena roja/azul alterna, balizas a destellos)
      const ph = (t * 3) % 1, on = ph < .5; blinkM.r.color.setHex(on ? 0xff2a3a : 0x3a0a10); blinkM.b.color.setHex(on ? 0x0a1030 : 0x2a6aff);
      blinkM.a.color.setHex((t * 2.2) % 1 < .35 ? 0xffc040 : 0x4a3010);
    },
    get cfg() { return cfg; }, get halo() { return R.halo; }, get neonHex() { return R.neonHex; }, get headTint() { return R.headTint; }, get tune() { return R.tune; },
    setPop(k) { popG.position.y = -.16 * (1 - k); },
    cycle, set: setV, setClase, load(o, temp) { cfg = norm(o); noSave = !!temp; build(); noSave = false; }, random, build, peek,
  };
}

// colores de efectos según el coche (humo de ruedas, chispas, llama del turbo)
const _h = new THREE.Color();
export function smokeColor(cfg, base) { const h = cfg.humo; if (h === 'blanco') return base[Math.random() * base.length | 0]; if (h === 'arcoiris') return _h.setHSL(Math.random(), .9, .68).getHex(); if (h === 'acento') return accentOf(cfg); const a = SMOKE[h]; return a[Math.random() * a.length | 0]; }
const CLS_SPARK = { clasico: 'cromo', rarezas: 'confeti' };
export function sparkColor(cfg, i, neon) {
  const k = cfg.chispas === 'auto' ? CLS_SPARK[cfg.clase] || 'oro' : cfg.chispas;
  if (k === 'neon') return i ? neon : 0xffffff; if (k === 'confeti') return _h.setHSL(Math.random(), .95, .6).getHex(); return SPARK[k][i ? 0 : 1];
}
// cómo se mueve cada clase (solo se ve): muelle y amortiguación de cabeceo/balanceo, cuánto se mece la carrocería sobre las ruedas y rebote al rodar
export const CLASS_FX = {
  deportivo: { k: 230, c: 15, roll: .15, bob: 0, cam: { d: .92, h: .85, l: .9 } },
  truck: { k: 70, c: 5, roll: .9, bob: .012, cam: { d: 1.22, h: 1.35, l: 1.45 } },
  clasico: { k: 90, c: 5.5, roll: .65, bob: 0, cam: { d: 1.06, h: .95, l: 1 } },
  rarezas: { k: 75, c: 3.5, roll: .8, bob: .05, cam: { d: 1.22, h: 1.3, l: 1.3 } },   // vehículos largos y altos: la cámara se aleja
};
export function accentOf(cfg) { return PAINTS[cfg.acento]?.m ?? (PAINTS[cfg.pintura] || VEH[cfg.cuerpo]?.paint || PAINTS.naranja).a; }   // color de acento que lleva puesto
export function flamePal(cfg, def) { return FLAME[cfg.llama] || def; }

// ---------- piezas probadas por clase (contador del taller) y código para compartir un coche ----------
const TRY_KEYS = k => !!MODULES[k].v && !MODULES[k].tune && !MODULES[k].color && !['dorsal', 'motor', 'turbo', 'petardeo', 'claxon'].includes(k);
const pool = (cl, k) => (CLASES[cl].p[k] || Object.keys(MODULES[k].v));
const TRY_TOTAL = Object.fromEntries(CLS_KEYS.map(cl => [cl, ORDER.filter(TRY_KEYS).reduce((n, k) => n + pool(cl, k).length, 0)]));
let TRIED = {}; try { TRIED = JSON.parse(localStorage.getItem('driftflip.probadas')) || {}; } catch {}
function markTried(c) {
  const t = TRIED[c.clase] || (TRIED[c.clase] = {}); let nw = false;
  for (const k of ORDER) if (TRY_KEYS(k) && !t[k + ':' + c[k]]) { t[k + ':' + c[k]] = 1; nw = true; }
  if (nw) try { localStorage.setItem('driftflip.probadas', JSON.stringify(TRIED)); } catch {}
}
const triedN = cl => Object.keys(TRIED[cl] || {}).filter(s => { const [k, v] = s.split(':'); return MODULES[k] && TRY_KEYS(k) && pool(cl, k).includes(v); }).length;
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LATE = ['patron', 'patronC', 'serC', 'huella'];   // piezas añadidas después: sus letras van al final, así los códigos de antes siguen valiendo
const CODE_KEYS = ['clase', ...ORDER.filter(k => !LATE.includes(k)), ...LATE].filter(k => k === 'clase' || !MODULES[k].text);
const codeVals = k => k === 'clase' ? ['deportivo', 'truck', 'rally', 'clasico', 'rarezas'] : Object.keys(MODULES[k].v);
export function carCode(c) {   // código corto: una letra por pieza (su posición en la lista) + textos al final: DF-…
  let o = ''; for (const k of CODE_KEYS) { const i = Math.max(0, codeVals(k).indexOf(String(c[k]))); o += i < 63 ? B64[i] : '_' + B64[i - 63]; }   // de 63 en adelante: _ + letra
  const t = ORDER.filter(k => MODULES[k].text && c[k]).map(k => k + '=' + encodeURIComponent(c[k])).join('&');
  return 'DF-' + o.replace(/A+$/, '') + (t ? '.' + t : '');
}
export function codeCar(s) {
  try {
    const [a, t = ''] = String(s).trim().replace(/^DF-/i, '').split('.'), o = {};
    if (!/^[\w-]*$/.test(a)) return null;
    let p = 0; for (const k of CODE_KEYS) { let i = B64.indexOf(a[p++] || 'A'); if (i === 63) i = 63 + B64.indexOf(a[p++] || 'A'); const v = codeVals(k)[i]; if (v != null) o[k] = v; }
    for (const kv of t.split('&')) { const [k, v] = kv.split('='); if (MODULES[k]?.text) o[k] = decodeURIComponent(v || ''); }
    return norm(o);
  } catch { return null; }
}

// ---------- taller: pestañas por categoría, ◀ ▶ por pieza, muestras de color (tecla G lo abre/cierra) ----------
// teclas del taller (ayuda plegable, con el mismo estilo que el menú H)
const HELP = [['G', 'CERRAR'], ['MAYÚS+1-4', 'CLASE'], ['1-8', 'PESTAÑA'], ['↑↓', 'PIEZA'], ['←→', 'CAMBIAR'], ['Z', 'DESHACER'], ['ARRASTRAR', 'VISTA'], ['RUEDA', 'ZOOM'], ['WASD', 'PROBAR'], ['Q E', 'TRUCO'], ['B', 'CLAXON']];
// iconos de las pestañas del taller (trazos 16×16 con la clase .ic)
const TAB_IC = [
  '<path d="M1 11V8l2-1 2-3h5l3 3 2 1v3z"/><circle cx="4.5" cy="11.5" r="1.6"/><circle cx="11.5" cy="11.5" r="1.6"/>',   // carrocería
  '<path d="M1 4h14l-2 3H3z"/><path d="M5 7v6M11 7v6M3 13h10"/>',   // aero: alerón
  '<circle cx="8" cy="8" r="6.5"/><circle cx="8" cy="8" r="2"/><path d="M8 1.5V6M8 10v4.5M1.5 8H6M10 8h4.5"/>',   // ruedas
  '<path d="M2 2h10v4H2z"/><path d="M12 4h2v4H7v2"/><path d="M6 10h2v5H6z"/>',   // pintura: rodillo
  '<path d="M8 1.5l1.9 4.1 4.4.4-3.3 3 1 4.4L8 11.1l-3.9 2.3 1-4.4-3.3-3 4.4-.4z"/>',   // serigrafía: pegatina
  '<path d="M7 3H5.5a4.5 5 0 0 0 0 10H7z"/><path d="M10 4l5-1M10 8h5M10 12l5 1"/>',   // luces: faro
  '<circle cx="8" cy="8" r="6.5"/><circle cx="8" cy="8" r="1.5"/><path d="M1.5 8h5M9.5 8h5M8 9.5v5"/>',   // cabina: volante
  '<path d="M2 6h3V4h6v2h2v2h2v3h-2v2H6l-2-2H2z"/><path d="M6 2h4"/>',   // motor
];
export function makeGarage(C, snap, hooks = {}) {   // snap(cfg) -> dataURL con la miniatura del coche; hooks: { sfx(nombre), change() }
  const sfx = n => hooks.sfx && hooks.sfx(n), changed = () => hooks.change && hooks.change();
  const el = document.createElement('div');
  el.id = 'garage'; el.className = 'hud box'; el.hidden = true;
  document.body.append(el);
  // combinaciones guardadas (en este navegador)
  let presets = []; try { presets = JSON.parse(localStorage.getItem('driftflip.presets') || '[]').map(p => ({ name: p.name, cfg: norm(p.cfg), ...(p.fav ? { fav: 1 } : {}) })); } catch {}
  const savePresets = () => { try { localStorage.setItem('driftflip.presets', JSON.stringify(presets)); } catch {} };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  let tab = 0, row = 0, pv = null, styleMsg = '', styleT = 0, fcl = 'all', ren = -1, cpd = -1, delAsk = -1, delT = 0, helpOn = false; const hist = [];
  try { helpOn = localStorage.getItem('driftflip.ayudaTaller') === '1'; } catch {}   // plegada hasta que la abras
  // filas de la pestaña: fuera las que la clase deja en una sola pieza (en las rarezas, casi todo lo de forma) y los textos de las rarezas
  const rowKeys = () => { const cl = C.cfg.clase; return TABS[tab][1].filter(k => !(MODULES[k].text ? cl === 'rarezas' : (CLASES[cl].p[k]?.length ?? 2) < 2)); };
  const setTab = i => { tab = i; row = 0; sfx('click'); hooks.tab && hooks.tab(i); };   // la cámara enfoca la zona de la pestaña
  const saved = () => presets.some(p => same(p.cfg, C.cfg));
  // vista previa al pasar el ratón por ◀ ▶ o por una muestra de color: se monta sin guardar y vuelve al salir
  const unpv = () => { if (pv) { C.load(JSON.parse(pv), true); pv = null; } };
  el.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return; const b = e.target.closest('button[data-k][data-v]'); if (!b) return;   // solo muestras de color: en ◀ ▶ la vista previa parecía que la pieza cambiaba sola
    const k = b.dataset.k; if (MODULES[k].tune || MODULES[k].text) return;
    const base = pv ? JSON.parse(pv) : C.cfg, v = b.dataset.v;
    if (v == null || v === base[k]) return; if (!pv) pv = JSON.stringify(C.cfg); C.load({ ...JSON.parse(pv), [k]: v }, true);
  });
  el.addEventListener('pointerout', e => { const b = e.target.closest('button[data-k][data-v]'); if (b && !b.contains(e.relatedTarget)) unpv(); });
  const push = () => { hist.push(JSON.stringify(C.cfg)); if (hist.length > 40) hist.shift(); };
  const apply = (k, v) => { const before = JSON.stringify(C.cfg); if (C.set(k, v)) { hist.push(before); if (hist.length > 40) hist.shift(); sfx('part'); changed(); return true; } sfx('click'); return false; };
  const cyc = (k, d) => { const before = JSON.stringify(C.cfg); C.cycle(k, d); if (JSON.stringify(C.cfg) !== before) { hist.push(before); if (hist.length > 40) hist.shift(); sfx('part'); changed(); } };
  const selCls = cl => { const before = JSON.stringify(C.cfg); if (C.setClase(cl)) { hist.push(before); if (hist.length > 40) hist.shift(); sfx('part'); changed(); hooks.clase && hooks.clase(cl); } else sfx('click'); };
  const undo = () => { if (!hist.length) return; C.load(JSON.parse(hist.pop())); sfx('del'); changed(); };
  let bdAt = '', bdRow = 0;   // pestaña+clase y fila del último pintado: si no cambian, el panel conserva su scroll
  const render = () => {
    if (!pv) markTried(C.cfg);
    const keys = rowKeys(), used = ORDER.filter(q => MODULES[q].tune).reduce((s, q) => s + +C.cfg[q], 0); row = Math.max(0, Math.min(row, keys.length - 1));
    const cl = C.cfg.clase;
    if (MOB) {   // móvil: solo las clases arriba y ALEATORIO abajo (sin pestañas, MIS COCHES ni vista previa)
      el.innerHTML = '<div class="cl">' + CLS_KEYS.map(c => `<button data-cl="${c}" class="${c === cl ? 'on' : ''}">${CLASES[c].label}</button>`).join('') + '<button data-x="1" aria-label="CERRAR">✕</button></div>'
        + `<div class="ft"><button data-r="1">${styleMsg || 'ALEATORIO'}</button></div>`;
      return;
    }
    const at = tab + cl, top = at === bdAt ? el.querySelector('.bd')?.scrollTop || 0 : 0;
    el.innerHTML = `<div class="hd"><h2>TALLER</h2>${saved() ? '' : '<button class="ns" data-ns="1">● SIN GUARDAR</button>'}<button data-x="1">✕</button></div>`
      + '<div class="cl">' + CLS_KEYS.map(c => `<button data-cl="${c}" class="${c === cl ? 'on' : ''}">${CLASES[c].label}</button>`).join('') + '</div><hr>'
      + '<div class="tb">' + TABS.map((t, i) => `<button data-tab="${i}" class="${i === tab ? 'on' : ''}"><svg class="ic" viewBox="0 0 16 16" aria-hidden="true">${TAB_IC[i]}</svg><small>${i + 1}</small><b class="tip">${t[0]}</b></button>`).join('') + `</div><h3 class="tn">${TABS[tab][0]}</h3><hr><div class="bd">`
      + keys.map((k, i) => {
        const M = MODULES[k], s = i === row ? ' s' : '';
        if (M.text) return `<div class="rc${s}"><span class="nm">${M.label}</span><input data-t="${k}" maxlength="${M.text}" value="${esc(C.cfg[k])}" placeholder="SIN TEXTO" autocomplete="off"></div>`;
        if (M.tune) return `<div class="tu${s}"><span class="nm">${M.label}</span><button data-k="${k}" data-d="-1">−</button><span class="bar">${'■'.repeat(+C.cfg[k])}${'□'.repeat(4 - +C.cfg[k])}</span><button data-k="${k}" data-d="1">+</button></div>`;
        if (M.color) { const sw = M.sw || PAL; return `<div class="rc${s}"><span class="nm">${M.label}<br><span class="v">${nameOf(k, C.cfg[k])}</span></span><div class="sw">` + Object.keys(M.v).sort((a, b) => (sw[b] == null) - (sw[a] == null)).map(v => sw[v] == null
          ? `<button data-k="${k}" data-v="${v}" class="${C.cfg[k] === v ? 'on' : ''}" title="${nameOf(k, v)}" style="background:#ddd;color:#111">${v === 'auto' ? 'A' : '✕'}</button>`
          : `<button data-k="${k}" data-v="${v}" class="${C.cfg[k] === v ? 'on' : ''}" title="${nameOf(k, v)}" style="background:${hex(sw[v])}"></button>`).join('') + '</div></div>'; }
        const ks = Object.keys(M.v).filter(v => okIn(cl, k, v));
        return `<div class="r${s}"><span class="nm">${M.label}</span><button data-k="${k}" data-d="-1">◀</button><span class="v">${nameOf(k, C.cfg[k])}</span><button data-k="${k}" data-d="1">▶</button><span class="n">${ks.indexOf(C.cfg[k]) + 1}/${ks.length}</span></div>`;
      }).join('') + (keys.length ? '' : '<p>ESTE VEHÍCULO NO LLEVA PIEZAS DE ESTA PESTAÑA</p>')
      + `<div class="pz"><span>PIEZAS PROBADAS DE ${CLASES[cl].label}</span><b>${triedN(cl)}/${TRY_TOTAL[cl]}</b><i style="width:${Math.round(triedN(cl) / TRY_TOTAL[cl] * 100)}%"></i></div>`
      + (keys.includes('tDer') ? `<p>PUESTA A PUNTO: ${TUNE_PTS - used} PUNTOS LIBRES · SUBIR UNO OBLIGA A BAJAR OTRO</p>` : '')
      + (keys.includes('cabina') && C.cfg.lunas !== 'claras' && C.cfg.techo !== 'descapotable' && !['serie'].includes(C.cfg.cabina) ? '<p>EL INTERIOR SE VE CON LUNAS CLARAS O DESCAPOTABLE</p>' : '')
      + '</div>'
      + `<div class="ft"><button data-r="1">${styleMsg || 'ALEATORIO'}</button><button data-u="1"${hist.length ? '' : ' disabled'}>DESHACER (Z)</button></div>`
      + `<div class="hl${helpOn ? '' : ' off'}"><button data-help="1">TECLAS ${helpOn ? '▾' : '▸'}</button>`
      + (helpOn ? '<div>' + HELP.map(([k, t]) => `<span><b>${k}</b> ${t}</span>`).join('') + '</div>' : '') + '</div>';
    const bd = el.querySelector('.bd'); bd.scrollTop = top;
    if (at === bdAt && row !== bdRow) bd.children[row]?.scrollIntoView({ block: 'nearest' });   // con el teclado, la fila elegida siempre a la vista
    bdAt = at; bdRow = row;
  };
  // ---- submenú MIS COCHES: tarjetas con miniatura; clic para ponértelo, otro clic para quitarlo ----
  const sub = document.createElement('div'); sub.id = 'mycars'; sub.className = 'hud box'; sub.hidden = true;
  document.body.append(sub);
  // miniaturas: se cachean, y las que faltan se hacen de una en una (una por fotograma) para que abrir MIS COCHES no dé un tirón
  const thumbs = new Map(), wait = new Map(); let pumping = false;
  const thumb = cfg => { const k = JSON.stringify(cfg); if (thumbs.has(k)) return `src="${thumbs.get(k)}"`; if (!wait.has(k)) wait.set(k, cfg); return `data-tk="${encodeURIComponent(k)}"`; };
  const pump = () => {
    const [k, cfg] = wait.entries().next().value || []; if (!k || sub.hidden) { pumping = false; return; }
    wait.delete(k); if (thumbs.size > 120) thumbs.clear(); thumbs.set(k, snap ? snap(cfg) : '');
    for (const im of sub.querySelectorAll('img[data-tk]')) if (decodeURIComponent(im.dataset.tk) === k) { im.src = thumbs.get(k); im.removeAttribute('data-tk'); }
    if (wait.size) requestAnimationFrame(pump); else pumping = false;
  };
  let sel = null, prevCfg = null, copied = false;   // tarjeta puesta y coche que llevabas antes de elegirla
  const star = c => c.clase === 'rarezas' && VEH[c.cuerpo]?.real ? '<i class="star">★</i>' : '';   // deportivos de verdad (car-oddballs.js)
  const same = (a, b) => a.clase === b.clase && ORDER.every(k => a[k] === b[k]);
  const renderSub = () => {
    if (sel !== null && (!presets[sel] || !same(presets[sel].cfg, C.cfg))) sel = null;
    if (sel === null) { const i = presets.findIndex(p => same(p.cfg, C.cfg)); if (i >= 0) sel = i; }
    const okC = c => fcl === 'all' || c.clase === fcl;
    sub.innerHTML = `<h2>MIS COCHES <small>${saved() ? '' : '<i>● SIN GUARDAR</i> '}(${presets.length})</small></h2>`
      + `<div class="fc"><button data-fc="all" class="${fcl === 'all' ? 'on' : ''}">TODOS</button>` + CLS_KEYS.map(c => `<button data-fc="${c}" class="${fcl === c ? 'on' : ''}">${CLASES[c].label}</button>`).join('') + '</div>'
      + '<div class="sv"><input id="gname" maxlength="18" placeholder="NOMBRE DEL COCHE ACTUAL" autocomplete="off"><button data-save="1">GUARDAR</button></div>'
      + `<div class="sv cd"><input id="gcode" placeholder="PEGA AQUÍ UN CÓDIGO DF-…" autocomplete="off" spellcheck="false"><button data-load="1">CARGAR</button><button data-copy="1">${copied ? '¡COPIADO!' : 'COPIAR EL MÍO'}</button></div>`
      + (presets.some(p => okC(p.cfg)) ? '<div class="g">' + presets.map((p, i) => okC(p.cfg) ? `<div class="c${i === sel ? ' on' : ''}" data-pick="${i}"><img alt="" ${thumb(p.cfg)}><b class="cls">${CLASES[p.cfg.clase].label}</b>${star(p.cfg)}`
          + (i === ren ? `<input class="rn" data-rn="${i}" maxlength="18" value="${esc(p.name)}" autocomplete="off">` : `<span>${esc(p.name)}</span>`)
          + (i === delAsk ? `<div class="ac ask"><button data-delok="${i}">¿BORRAR?</button><button data-delno="1">NO</button></div></div>`
            : `<div class="ac"><button data-ren="${i}">✎</button><button data-cp="${i}">${i === cpd ? '¡COPIADO!' : 'CÓDIGO'}</button><button data-del="${i}">✕</button></div></div>`) : '').join('') + '</div>'
        : presets.length ? '<p>NINGUNO DE ESTA CLASE</p>' : '<p>AÚN NO HAS GUARDADO NINGUNO: MONTA UN COCHE Y PULSA GUARDAR</p>')
      + '<h3>DE FÁBRICA</h3><div class="g">' + FACTORY.map((p, i) => !okC(p.cfg) ? '' : `<div class="c f${same(p.cfg, C.cfg) ? ' on' : ''}" data-fab="${i}"><img alt="" ${thumb(p.cfg)}><b class="cls">${CLASES[p.cfg.clase].label}</b>${star(p.cfg)}<span>${esc(p.name)}</span></div>`).join('') + '</div>'
      + '<p>CLIC EN UN COCHE PARA PONÉRTELO · OTRO CLIC PARA QUITARLO</p>';
    if (wait.size && !pumping) { pumping = true; requestAnimationFrame(pump); }
  };
  sub.addEventListener('click', e => {
    unpv();
    const t = e.target; if (t.dataset.rn) return; const d = (t.closest('button') || t.closest('[data-pick]') || t.closest('[data-fab]') || {}).dataset; if (!d) return;
    const ask = delAsk; delAsk = -1; clearTimeout(delT);   // cualquier otro clic cancela la confirmación de borrar
    if (d.del) { delAsk = +d.del; sfx('click'); renderSub(); delT = setTimeout(() => { delAsk = -1; if (!sub.hidden) renderSub(); }, 4000); return; }
    if (d.delno) { sfx('click'); renderSub(); return; }
    if (ask >= 0 && !d.delok) { renderSub(); if (t.closest('[data-pick]')) return; }
    if (d.fc) { fcl = d.fc; sfx('click'); renderSub(); return; }
    if (d.ren) { ren = +d.ren; sfx('click'); renderSub(); const inp = sub.querySelector('.rn'); inp?.focus(); inp?.select(); return; }
    if (d.cp) { const i = +d.cp; navigator.clipboard?.writeText(carCode(presets[i].cfg)).catch(() => {}); cpd = i; sfx('save'); renderSub(); setTimeout(() => { if (cpd === i) { cpd = -1; if (!sub.hidden) renderSub(); } }, 1400); return; }
    if (d.fab !== undefined) { push(); C.load(FACTORY[+d.fab].cfg); sel = null; prevCfg = null; sfx('part'); changed(); hooks.clase && hooks.clase(C.cfg.clase); renderSub(); render(); return; }
    if (d.save) { save(); return; }
    if (d.copy) { const code = carCode(C.cfg), inp = sub.querySelector('#gcode'); inp.value = code; inp.select(); navigator.clipboard?.writeText(code).catch(() => {}); copied = true; sfx('save'); renderSub(); setTimeout(() => { copied = false; if (!sub.hidden) renderSub(); }, 1600); sub.querySelector('#gcode').value = code; return; }
    if (d.load) { const inp = sub.querySelector('#gcode'), c = codeCar(inp.value); if (!c) { inp.value = ''; inp.placeholder = 'CÓDIGO NO VÁLIDO'; sfx('click'); return; } push(); C.load(c); sel = null; prevCfg = null; sfx('part'); changed(); hooks.clase && hooks.clase(C.cfg.clase); renderSub(); render(); return; }
    if (d.delok) { const i = +d.delok; presets.splice(i, 1); savePresets(); sfx('del'); if (sel === i) sel = null; else if (sel > i) sel--; }
    else if (d.pick !== undefined) {
      const i = +d.pick; push();
      if (sel !== null && !(presets[sel] && same(presets[sel].cfg, C.cfg))) sel = null;   // lo has retocado: ya no cuenta como puesto
      if (sel === i) { C.load(prevCfg || DEFAULT); sel = null; prevCfg = null; }   // deseleccionar: vuelves al coche que llevabas
      else { if (sel === null) prevCfg = { ...C.cfg }; C.load(presets[i].cfg); sel = i; }
      sfx('part'); changed();
    }
    renderSub(); render();
  });
  for (const box of [sub, el]) {
    box.addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') return; e.stopPropagation(); if (e.target.dataset.rn) { if (e.key === 'Enter') e.target.blur(); else if (e.key === 'Escape') { ren = -1; renderSub(); } return; } if (e.key === 'Enter') { if (box === sub) { if (e.target.id === 'gcode') sub.querySelector('[data-load]').click(); else save(); } else e.target.blur(); } if (e.key === 'Escape') e.target.blur(); });
    box.addEventListener('keyup', e => { if (e.target.tagName === 'INPUT') e.stopPropagation(); });
  }
  sub.addEventListener('focusout', e => { const i = e.target.dataset?.rn; if (i === undefined || ren !== +i) return; const n = e.target.value.trim().toUpperCase(); if (n && presets[i]) { presets[i].name = n; savePresets(); sfx('save'); } ren = -1; renderSub(); });   // renombrar: Enter o clic fuera
  el.addEventListener('input', e => { const k = e.target.dataset.t; if (!k) return; const before = JSON.stringify(C.cfg); if (C.set(k, e.target.value)) { hist.push(before); changed(); } });
  el.addEventListener('change', e => { if (e.target.dataset.t) { e.target.value = C.cfg[e.target.dataset.t]; sfx('save'); } });
  const save = () => {
    const inp = sub.querySelector('#gname'), name = (inp.value.trim() || 'COCHE ' + (presets.length + 1)).toUpperCase();
    const i = presets.findIndex(p => p.name === name), item = { name, cfg: { ...C.cfg }, ...(presets[i]?.fav ? { fav: 1 } : {}) };
    if (i >= 0) presets[i] = item; else presets.push(item); savePresets(); sel = i >= 0 ? i : presets.length - 1; prevCfg = null; sfx('save'); renderSub(); render();
  };
  let outT = 0;
  const toggle = on => {   // MIS COCHES siempre abierto a la derecha; los dos paneles entran y salen deslizando por los lados
    clearTimeout(outT); el.classList.remove('out'); sub.classList.remove('out');
    if (on) { el.hidden = false; sub.hidden = MOB; document.body.classList.add('garage'); render(); renderSub(); return; }
    unpv(); ren = -1; document.body.classList.remove('garage');
    if (el.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.hidden = sub.hidden = true; return; }
    el.classList.add('out'); sub.classList.add('out');   // animación de salida; luego se ocultan de verdad
    outT = setTimeout(() => { el.hidden = sub.hidden = true; el.classList.remove('out'); sub.classList.remove('out'); }, 200);
  };
  const onClick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; unpv();
    if (d.x) { toggle(false); return; }
    if (d.tab) setTab(+d.tab);
    else if (d.ns) { sub.querySelector('#gname')?.focus(); sfx('click'); return; }
    else if (d.help) { helpOn = !helpOn; try { localStorage.setItem('driftflip.ayudaTaller', helpOn ? '1' : '0'); } catch {} sfx('click'); }
    else if (d.cl) selCls(d.cl);
    else if (d.r) { push(); const st = C.random(); sfx('rnd'); changed(); if (st) { styleMsg = 'ESTILO ' + st; clearTimeout(styleT); styleT = setTimeout(() => { styleMsg = ''; render(); }, 2200); } }
    else if (d.u) undo();
    else if (d.k) { row = Math.max(0, rowKeys().indexOf(d.k)); if (d.v) apply(d.k, d.v); else if (MODULES[d.k].tune) apply(d.k, String(+C.cfg[d.k] + +d.d)); else cyc(d.k, +d.d); }
    render(); if (!sub.hidden) renderSub(); b.blur();
  };
  el.addEventListener('click', onClick);
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyG') { toggle(el.hidden || el.classList.contains('out')); return; }
    if (el.hidden) return;
    unpv();   // con el ratón encima de una muestra, el teclado cambiaba el coche de vista previa y al salir se perdía el cambio
    const keys = rowKeys(), k = keys[row], M = MODULES[k];
    const dg = e.code.match(/^Digit([1-8])$/);
    if (e.shiftKey && (dg || e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {   // MAYÚS + 1-4 o ←→: clase
      e.preventDefault(); const i = CLS_KEYS.indexOf(C.cfg.clase), n = CLS_KEYS.length;
      const to = dg ? +dg[1] - 1 : (i + (e.code === 'ArrowLeft' ? -1 : 1) + n) % n; if (to < n) selCls(CLS_KEYS[to]);
    }
    else if (dg) setTab(+dg[1] - 1);
    else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { e.preventDefault(); if (keys.length) row = (row + (e.code === 'ArrowUp' ? -1 : 1) + keys.length) % keys.length; sfx(e.code === 'ArrowUp' ? 'prev' : 'next'); }
    else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault(); const dir = e.code === 'ArrowLeft' ? -1 : 1;
      if (!M) return;
      if (M.text) { el.querySelector(`input[data-t="${k}"]`)?.focus(); return; }
      if (M.tune) apply(k, String(+C.cfg[k] + dir)); else cyc(k, dir);
    }
    else if (e.code === 'KeyZ') undo();
    else return;
    render(); if (!sub.hidden) renderSub();
  });
  el.close = () => toggle(false);
  el.cars = {   // para la sección GARAJE del menú (src/menu.js)
    list: () => presets, factory: FACTORY, worn: c => same(c, C.cfg), open: () => toggle(true),
    thumb: c => { const k = JSON.stringify(c); if (!thumbs.has(k)) { if (thumbs.size > 120) thumbs.clear(); thumbs.set(k, snap(c)); } return thumbs.get(k); },
    wear: c => { push(); C.load(c); sel = prevCfg = null; sfx('part'); changed(); },
    fav: i => { const p = presets[i]; if (p.fav) delete p.fav; else p.fav = 1; savePresets(); },
    add: (name, cfg) => { if (presets.some(p => same(p.cfg, cfg))) return; let n = 1, k = name.slice(0, 18); while (presets.some(p => p.name === k)) k = name.slice(0, 15) + ' ' + ++n; presets.push({ name: k, cfg: { ...cfg } }); savePresets(); },   // el que llega por un enlace
    remove: i => { presets.splice(i, 1); savePresets(); sfx('del'); if (sel === i) sel = null; else if (sel > i) sel--; },
    save: () => { let n = presets.length + 1; while (presets.some(p => p.name === 'COCHE ' + n)) n++; presets.push({ name: 'COCHE ' + n, cfg: { ...C.cfg } }); savePresets(); sfx('save'); },
  };
  return el;
}
