// Drift Flip · CIRCUITOS DEL MUNDO: los 9 circuitos del globo (el primero del menú es la CIUDAD, que va aparte).
// Cada circuito: trazado por esquinas [x, z, radio, altura] (src/race/race.js lo redondea y le pone asfalto, pianos y meta), un estilo de luz,
// su mecánica estrella (única: no se repite en otro circuito), su gran momento y su decorado. Carrera de 3 vueltas contra 9 rivales.
// Reglas (DISENO.md §16 y §18): todo cabe en ±250 m; se premia el truco y no se castiga el error. race.js pone la barrera (parapeto con barra,
// pared de wallride en las curvas, valla holográfica sobre el vacío y el agua) y rellena las rectas libres con un elemento cada ~35 m.
// Aquí va lo propio de cada circuito: su mecánica estrella, su gran momento, su atajo (K.cut, antes del decorado) y su decorado.

import { makeTrack } from './track.js';
import { TAU } from '../core/math.js';


// ---------- piezas de decorado comunes (K: ayudantes de buildRace) ----------
function tree(K, x, z, h, trunk, leaf, near) {   // árbol de copa redonda
  K.box(.8, h * .5, .8, trunk, x, h * .25, z); K.box(h * .5, h * .4, h * .5, leaf, x, h * .62, z); K.box(h * .32, h * .25, h * .32, leaf, x, h * .9, z);
  if (near) K.solid(x, z, .9, .9, h);
}
function palm(K, x, z, h, near) {
  for (let k = 0; k < 5; k++) K.box(.6, h / 5 + .05, .6, 0x9a7a50, x + Math.sin(k * .5) * .4, h / 10 + k * h / 5, z);
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; K.box(4.4, .3, 1, 0x4a9a4a, x + Math.cos(a) * 1.8, h + .1, z + Math.sin(a) * 1.8, true, -a); }
  if (near) K.solid(x, z, .8, .8, h);
}
function pine(K, x, z, h, snow, near) {
  K.box(.7, h * .3, .7, 0x5a4030, x, h * .15, z);
  for (let k = 0; k < 3; k++) { const w = h * (.55 - k * .14); K.box(w, h * .28, w, 0x2a5a3a, x, h * (.38 + k * .22), z); if (snow) K.box(w * .8, .3, w * .8, 0xf4f8fc, x, h * (.52 + k * .22), z, false); }
  if (near) K.solid(x, z, .8, .8, h);
}
function tower(K, x, z, w, h, c, win, glowWin) {   // edificio con franjas de ventanas (y lo de la ciudad: zócalo con escaparates, pilastras y azotea con detalle)
  K.box(w, h, w, c, x, h / 2, z);
  for (let y = 4; y < h - 2; y += 4) {
    if (glowWin) { if (Math.random() < .7) K.glowBox(w + .08, 1, w * .7, glowWin[Math.random() * glowWin.length | 0], x, y, z); if (Math.random() < .7) K.glowBox(w * .7, 1, w + .08, glowWin[Math.random() * glowWin.length | 0], x, y, z); }
    else { K.box(w + .06, 1.1, w * .8, win, x, y, z, false); K.box(w * .8, 1.1, w + .06, win, x, y, z, false); }
  }
  dress(K, x, z, w, w, h, c, !!glowWin);
}
// detalle de los edificios (sin tocar el azar del circuito: sale de la posición): zócalo más oscuro con escaparates, pilastras en las esquinas,
// cornisa y en la azotea un depósito de agua, máquinas de aire o una antena con luz roja
const hp = (x, z, k = 0) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const shade = (c, f) => (Math.min(255, (c >> 16 & 255) * f) << 16) | (Math.min(255, (c >> 8 & 255) * f) << 8) | Math.min(255, (c & 255) * f);
function dress(K, x, z, w, d, h, c, night) {
  if (h < 6) return;
  K.box(w + .3, 3.4, d + .3, shade(c, .72), x, 1.7, z);
  const shop = night ? [0xffd890, 0xff9ad8, 0x8ad8f0][hp(x, z, 1) * 3 | 0] : 0x3a5a6a;
  (night ? K.glowBox : (bw, bh, bd, bc, bx, by, bz) => K.box(bw, bh, bd, bc, bx, by, bz, false))(w + .36, 1.5, d * .7, shop, x, 1.6, z);
  (night ? K.glowBox : (bw, bh, bd, bc, bx, by, bz) => K.box(bw, bh, bd, bc, bx, by, bz, false))(w * .7, 1.5, d + .36, shop, x, 1.6, z);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(.6, h - 3.4, .6, shade(c, 1.12), x + sx * w / 2, 3.4 + (h - 3.4) / 2, z + sz * d / 2, false);
  K.box(w + .5, .7, d + .5, shade(c, .85), x, h + .1, z);
  const r = hp(x, z, 2);
  if (r < .35) { K.box(2.4, 2.6, 2.4, 0x8a6a4a, x + w * .2, h + 2.6, z - d * .2); for (const [sx, sz] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) K.box(.2, 1.3, .2, 0x4a4a52, x + w * .2 + sx * .9, h + .9, z - d * .2 + sz * .9, false); }
  else if (r < .7) for (let k = 0; k < 3; k++) K.box(1.6, 1, 1.2, 0xb8bcc4, x - w * .25 + k * 1.9, h + .9, z + d * .2, false);
  else if (h > 22) { K.box(.3, 7, .3, 0xc8ccd4, x, h + 3.9, z, false); K.glowBox(.6, .6, .6, 0xff3030, x, h + 7.6, z); }
}
function far(K, n, r0, r1, f, skip) { for (let i = 0; i < n; i++) { const a = i / n * TAU + K.rnd(-.03, .03); if (skip && skip(a)) continue; f(Math.cos(a) * K.rnd(r0, r1), Math.sin(a) * K.rnd(r0, r1), a); } }
// monte escalonado como los de las vistas de la ciudad: siete gradas que se estrechan y se desplazan un poco, más oscuro abajo y más claro arriba
// (y nieve en las tres de arriba si la tiene)
function mountain(K, x, z, w, h, c, snow) {
  for (let k = 0; k < 7; k++) { const s = w * (1 - k * .125), j = w * .05; K.box(s, h / 7, s * (.74 + .1 * hp(x, z, k)), k > 3 && snow ? snow : shade(c, .8 + k * .06), x + (hp(z, x, k) - .5) * j, h / 14 + k * h / 7, z + (hp(x, z, k + 9) - .5) * j, false); }
}
const S = (K, x, z) => K.T.sAt(x, z);
// lado de la pista más cercana a un punto (para poner los soportes de un atajo junto a la barra y no debajo)
// perfiles de los atajos: sm suaviza; ramp sube de 0 a 1 en la primera fracción a de la línea y baja en la última
const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, ramp = (t, a) => sm(Math.min(1, t / a, (1 - t) / a));

export const CIRCUITS = [
  // ================= 1 · COSTA AZUL =================
  { id: 'costa', deco: () => import('./deco/costa.js'), gold: 107, rivalK: 1.2, name: 'COSTA AZUL', kana: 'コートダジュール', lat: 42.6, lon: 6, look: 'MEDIODÍA DURO', gp: 'GP COSTA AZUL', tune: { fog: [0xc8e8f8, 170, 760], hemi: [0xeef6ff, 0xc8b490, 1.3], sun: [0xfff4e2, 2.5, -90, 150, 110], sunDir: [-.45, .7, .55], grad: [140, 200, 255], sh: [.9, .92, 1.08] },   // sol de media mañana (a ~45°) y rebote cálido del suelo: las fachadas del pueblo no quedan en sombra
    desc: 'CALLEJERO JUNTO AL PUERTO: TÚNEL CON WALLRIDE, HORQUILLA LENTA Y SALTOS DE YATE EN YATE.',
    col: { ground: 0xd8ccb0, road: 0x7a7a88, side: 0xe8dcc0, kerb: [0xd83a4a, 0xf4f4e8], water: 0x2a90c8 },
    auto: { pat: { kr: 2, rr: 1, fb: 1, bk: 1, wr: 1, dk: 1 }, deco: (K, p, sd, k) => { K.box(.2, 3, .2, 0xf4f4f4, p.x, 1.5, p.z, false); K.box(3, .3, 3, [0xd83a4a, 0xf2c230, 0x3a8ae8][k % 3], p.x, 3, p.z, false); K.box(1.6, .5, .8, 0xf4ecd8, p.x + 1.4, .25, p.z, false); } },   // sombrillas de playa
    corners: [[-210, 150, 28], [180, 150, 28], [180, 0, 18], [110, 0, 18], [110, -170, 12], [80, -170, 12], [80, -60, 18], [-60, -60, 22], [-60, -200, 26], [-210, -200, 26]],
    start: [-210, 0], water: [[-700, 168, 700, 700], [-40, -178, 58, -82]],
    build(K) {
      const { box, solid } = K;
      // atajo: MURO DEL PUERTO. Antes de la curva al sur sales por la izquierda al muelle y haces wallride todo el muro, sobre la dársena, hasta la recta del sur
      K.leap('atajo', [50, -60], [-60, -180], { k: .45, k1: .25, actor: 'flamingo', name: 'FLAMENCO', combo: 'FLAMENCO', stone: 0xe8e2d4, ramp: 0xe8508a, signBg: '#155a96', pearl: 0xffe0f0,
        seq: { T: 1.9, pts: [{ f: .4, dy: 1.5, h: 4, spin: [1, 0] }, { f: .78, dy: 3, h: 4, spin: [0, 1] }], end: { h: 7, spin: [2, 0], go: 'cork' } },
        snd: { hit: 'squeak', hop: 'squeak', cork: 'cork', rel: 'whoosh' }, fx: { hit: [0xff8ac0, 0xffffff, 0xffd0e4], hop: [0xffffff, 0x8ad8ff], cork: [0xfff4c8, 0xf2d27a, 0xffffff] } });   // salto de fe: flamenco hinchable, toldos de los yates y el corcho del champán
      // túnel: sus muros son la barrera (abierta para poder hacer wallride en ellos)
      for (const sd of [-1, 1]) K.open(S(K, 180, 119), S(K, 180, 36), sd);   // la barrera se mete 7 m en el túnel: sin eso, pegado a ella chocabas de frente con la boca
      // paseo marítimo: barandilla blanca (muro bajo) con huecos al pantalán y a la salida de los yates; palmeras
      for (const [x0, x1] of [[-240, -112], [-68, 240]]) { box(x1 - x0, .8, .6, 0xf4f4ee, (x0 + x1) / 2, .4, 167.7); solid((x0 + x1) / 2, 167.7, x1 - x0, .6, .8); }
      // las palmeras, farolas y sillas del paseo las pone src/race/deco/costa.js
      // pantalán y yates en fila: rampa de embarque, cuatro cubiertas con hueco y salto de vuelta a la calle
      solid(-95, 173, 30, 10, .6, { floor: true }); box(30, .6, 10, 0xb08a5a, -95, .3, 173);
      for (let x = -108; x < -80; x += 4) box(.5, 2, .5, 0x8a6a4a, x, -.4, 178.4, false);
      K.kicker(-80, 174, Math.PI / 2, 6, 14, 2, .6, false);
      [-55, -27, 1, 29].forEach((x, i) => {
        solid(x, 174, 22, 8, 2.6, { floor: true });
        box(22, 2.2, 8, 0xf8f8f4, x, 1.1, 174); box(22.1, .5, 8.1, [0x1f3f8a, 0xd83a4a, 0x1f3f8a, 0x2aa88a][i], x, 1.6, 174, false); box(21.4, .1, 7.4, 0xc8945a, x, 2.62, 174, false);
        box(.2, 9, .2, 0xd8d8d0, x - 4, 7, 177.6, false);
      });
      K.kicker(40, 174, Math.PI / 2 + .38, 6, 6, 1.2, 2.6);
      // pontón bajo los yates: si te quedas corto entre dos yates caes en madera, no al agua; barandilla alrededor
      solid(-29, 175, 162, 16, .6, { floor: true }); box(162, .6, 16, 0xa07a4a, -29, .3, 175);
      for (let x = -108; x < 52; x += 4) box(3.6, .12, 15.6, 0xb08a5a, x + 2, .62, 175, false);
      for (const [x, z, w, d] of [[-29, 183.4, 162, .5], [52.2, 175, .5, 17.3], [-110.2, 175.5, .5, 15]]) { solid(x, z, w, d, 1.6); box(w, 1, d, 0xf4f4ee, x, 1.1, z); }
      K.route('yates', [[-150, 150], [-122, 160], [-104, 174, 1], [-80, 174, 1], [-62, 174, 1], [-30, 174, 1], [0, 174, 1], [30, 174, 1], [44, 172, 1], [64, 160, 1], [92, 151]]);
      K.rail('muelle', S(K, -176, 150), S(K, -150, 150), -4.5, 1);
      // túnel: muros de wallride a los dos lados, techo y luces; saltitos laterales a la entrada para subir a la pared
      // techo a 13 m: a 7, al subir por la pared el coche se metía en él
      for (const sx of [-1, 1]) { solid(180 + sx * 14.2, 80, 4, 92, 13); box(4, 13, 92, 0xd8c8a8, 180 + sx * 14.2, 6.5, 80); }
      box(32.6, 1.2, 92, 0xc8b898, 180, 13.6, 80, true); box(32.8, 3, 2, 0xe8d8b8, 180, 13.6, 126, true); box(32.8, 3, 2, 0xe8d8b8, 180, 13.6, 34, true);
      for (let z = 40; z <= 120; z += 10) K.glowBox(1, .2, 4, 0xffe8b0, 180, 12.95, z);
      for (const sx of [-1, 1]) K.kicker(180 + sx * 5, 98, Math.PI - sx * .35, 4, 5, 1.4);   // ya dentro: al soltarte de la barra de la barrera hay sitio para encararlas
      K.kick('kickB', S(K, 110, -70), 0, 9, 7, 2.2);
      K.rail('railC', S(K, 80, -150), S(K, 80, -92), 4.5, 1.1, { wave: .6, waves: 2 });
      K.rail('railE', S(K, -60, -88), S(K, -60, -165), -4.5, 1, { wave: .7, waves: 1 });
      K.kick2('kickF', S(K, -110, -200) - 3, 1);
      K.rail('railG', S(K, -210, 64), S(K, -210, 112), 4.5, 1);
      // el pueblo (calles, casas, hoteles, villas, plazas, casino, iglesia, noria) lo dibuja src/race/deco/costa.js. Aquí solo se gasta el mismo
      // azar que gastaba el relleno antiguo (por celda: una tirada, y dos más si era casa o una si era palmera) para que no cambien las montañas
      // ni los rivales
      K.fill((x0, x1, z0, z1, d) => { if (z1 > 162) return; if (Math.random() < .12 && d < 60) { Math.random(); return; } Math.random(); Math.random(); });
      far(K, 50, 380, 500, (x, z) => mountain(K, x, z, K.rnd(60, 120), K.rnd(60, 150), 0x8aa078), a => Math.sin(a) > -.1);
      for (let i = 0; i < 28; i++) Math.random();   // los barcos fondeados y el faro también van en src/race/deco/costa.js (mismo azar que antes)
    } },

  // ================= 2 · TOKIO BAHÍA =================
  { id: 'tokio', deco: () => import('./deco/tokio.js'), gold: 92, rivalK: 1.08, name: 'TOKIO BAHÍA', kana: '東京ベイ', lat: 35.5, lon: 139.8, look: 'NOCHE NEÓN', gp: 'TOKYO BAY GP', tune: { wet: .8, fog: [0x3a2462, 90, 600], hemi: [0xa098dc, 0x5a4a78, 2.2], sun: [0x9a90ff, 1.1, 60, 120, -40], cityGlow: [.85, .26, .7], sky: [[.34, .16, .42], [.13, .08, .28], [.02, .02, .09], [.9, .92, 1], [.9, .92, 1]] }, lamps: { col: 0xff6ad8, every: 30, post: 0x4a4a5a }, side: 1.5, pillars: true,
    desc: 'AUTOPISTA ELEVADA SOBRE LA BAHÍA, MOJADA Y LLENA DE NEÓN: BARANDILLAS QUE SON BARRAS Y BAJADA POR UN PARKING.',
    col: { ground: 0x3a3a4a, road: 0x5a5a6c, side: 0x6a6a7a, kerb: [0xff4fd8, 0xf4f4f8], skirt: 0x7a7a88, water: 0x1a2a4a, kick: 0x6a6a7a },
    auto: { pat: { rr: 3, wr: 2, hl: 2, kr: 1, fb: 1 }, deco: (K, p, sd, k) => { K.box(.3, 4, .3, 0x4a4a5a, p.x, p.y + 2, p.z, false); K.glowBox(.3, 1.6, 2.6, [0xff4fd8, 0x40e0ff, 0xf2e040, 0x5aff8a, 0xff7a3a][k % 5], p.x, p.y + 4.4, p.z, p.h); } },   // letreros de neón
    corners: [[-220, 210, 30, 12], [210, 210, 30, 12], [210, 40, 24, 12], [90, -40, 20, 12], [90, -200, 24, 0], [-60, -200, 24, 0], [-60, -80, 20, 12], [-220, -80, 30, 12]],
    start: [-220, 40], water: [[-700, 235, 700, 700]],
    build(K) {
      const { box, glowBox, solid } = K;
      const NEON = [0xff4fd8, 0x40e0ff, 0xf2e040, 0x5aff8a, 0xff7a3a];
      // atajo: AUTOPISTA DE NEÓN. Sale de la bajada del parking por encima del mercado: tablero recto con tres aceleradores seguidos y pórticos de neón
      K.leap('atajo', [90, -86], [-60, -123], { D: 20, camH: 17, camD: 12, actor: 'claw', name: 'GARRA', combo: 'GARRA', occ: [[717, 780], [1025, 1087]], stone: 0x3a3a4a, ramp: 0xff4fd8, signBg: '#2a1050', pearl: 0x40e0ff,
        seq: { T: 2.8, pts: [{ up: 9, v: 10, ease: true, ev: 'lift' }, { f: .9, dy: 11, v: 45, ease: true, sw: .35 }], end: { h: .4, go: 'drop' } },
        snd: { hit: 'claw', drop: 'clawDrop', rel: 'whoosh' }, fx: { hit: [0xff4fd8, 0x40e0ff, 0xf2e040], drop: [0xff4fd8, 0x40e0ff, 0xf2e040, 0xffffff] } });   // salto de fe: máquina de gancho gigante entre las torres
      // los guardarraíles de la bahía son la barrera de la autopista: barras de 360 m a los dos lados (race.js)
      K.kick('kickA', S(K, 210, 140), 0, 9, 7, 2.2);
      // parking: plantas a los lados de la bajada (losas) con pilares, letreros P y una barra que baja con la pista
      for (const sx of [-1, 1]) {
        for (const y of [3.5, 7, 10.5]) {
          // la planta de arriba, al oeste, abierta sobre el bastión del salto de fe: si no, hacía de techo sobre la rampa
          for (const [z0, z1] of sx < 0 && y > 10 ? [[-184, -140], [-88, -72]] : [[-184, -72]]) { const zc = (z0 + z1) / 2, dz = z1 - z0; solid(90 + sx * 18, zc, 14, dz, y, { floor: true, y0: y - .6 }); box(14, .6, dz, 0x8a8a96, 90 + sx * 18, y - .3, zc); }
          glowBox(14, .15, .3, NEON[(y / 3.5 + sx + 2) % 5], 90 + sx * 18, y + .1, -71.8);
        }
        for (let z = -180; z <= -76; z += 13) box(.8, 10.5, .8, 0x6a6a78, 90 + sx * 24.5, 5.25, z, false);
      }
      for (const sx of [-1, 1]) { glowBox(.4, 6, 4, 0x40e0ff, 90 + sx * 25.5, 14, -100); glowBox(.5, 2.6, 2.6, 0xf4f4f8, 90 + sx * 25.8, 14, -100); }
      K.rail('railP', S(K, 90, -82), S(K, 90, -150), 4.5, 1.1);
      // calle del mercado (abajo): farolillos, puestos y un salto
      K.lo(() => { for (let x = 60; x > -40; x -= 8) for (const sz of [-1, 1]) { const c = K.pick([0xd83a4a, 0x3a8ae8, 0xf2c230]); glowBox(1, 1.2, 1, x % 16 ? 0xff5a3a : 0xf2e040, x, 5.5, -200 + sz * 6); box(3, 2.4, 2.6, c, x + 3, 1.2, -200 + sz * 13); solid(x + 3, -200 + sz * 13, 3, 2.6, 2.4); K.lot('puesto', { x: x + 3, z: -200 + sz * 13, sz, c, lx: x, lz: -200 + sz * 6, lc: x % 16 ? 0xff5a3a : 0xf2e040 }); } });
      K.kick('kickM', S(K, 30, -200), 0, 8, 6, 1.6);
      K.rail('railH', S(K, -84, -80), S(K, -140, -80), -4.5, 1.2, { wave: .5, waves: 2 });
      // rascacielos con ventanas encendidas y letreros de neón
      // (dibujo sencillo en K.lo: el decorado detallado, src/race/deco/tokio.js, lo redibuja con el mismo azar y en el mismo sitio)
      K.lo(() => K.fill((x0, x1, z0, z1, d) => {
        if (z1 > 232 || (x0 < 116 && x1 > 64 && z0 < -70 && z1 > -186)) return;
        const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = Math.min(x1 - x0, z1 - z0) - 1.5, h = Math.round(d < 30 ? K.rnd(14, 40) : K.rnd(24, 100)), c = K.pick([0x3a3e58, 0x4a4a6a, 0x2e3248, 0x545474]);
        tower(K, x, z, w, h, c, 0, [0xffe8a0, 0x8ad8f0, 0xffe8a0, 0xff9ad8]);
        const t = K.lot('torre', { x, z, w, h, c, d });
        if (Math.random() < .45) { const c = K.pick(NEON), s = Math.random() < .5 ? -1 : 1; glowBox(.4, Math.min(h - 4, 10), 2.4, c, x + s * (w / 2 + .3), h * .5, z); t.sign = { c, s }; }
        if (h > 50) glowBox(.8, .8, .8, 0xff3030, x, h + .6, z);
        if (d < 30) solid(x, z, w, w, h);
      }));
      K.lo(() => far(K, 70, 330, 470, (x, z) => { const h = K.rnd(40, 150), w = K.rnd(20, 40); box(w, h, w, 0x2a2c40, x, h / 2, z, false); const lit = Math.random() < .5; if (lit) glowBox(w + .1, 1, w * .6, 0xffe8a0, x, h * .7, z); K.lot('lejos', { x, z, w, h, lit }); }, a => Math.sin(a) > .45));
      for (let k = 0; k < 9; k++) { const s = 18 - k * 1.8; box(s, 14, s, k % 2 ? 0xf4f4f4 : 0xe8402e, -60, 7 + k * 14, -380, false); } glowBox(2, 8, 2, 0xffe060, -60, 132, -380);
      for (const x of [-140, 140]) { box(8, 70, 8, 0xd8d8e0, x, 35, 420, false); glowBox(1, 1, 1, 0xff3030, x, 71, 420); }
      box(600, 3, 14, 0x9a9aa8, 0, 26, 420, false); for (let x = -300; x <= 300; x += 10) glowBox(.6, .6, .6, 0xf4f4ff, x, 28, 427);
    } },

  // ================= 3 · SABANA =================
  { id: 'sabana', deco: () => import('./deco/sabana.js'), gold: 99, name: 'SABANA', kana: 'サバンナ', lat: -2.3, lon: 34.8, look: 'CALIMA', gp: 'GP SABANA', tune: { fog: [0xe8c8a0, 150, 680], sun: [0xfff2dc, 2.4, -90, 130, 60], sunDir: [-.5, .62, .4], hemi: [0xe4ecff, 0xb07c58, 1.15], sat: 1, haze: .45, sh: [.92, .88, 1.02], sky: [[.96, .82, .62], [.74, .8, .82], [.36, .58, .8], [1, .98, .9], [1, .98, .9]] }, dash: false,
    desc: 'PISTA DE TIERRA BAJO LA CALIMA: MANADAS DE ÑUS QUE CRUZAN Y UN RÍO QUE SE SALTA PISANDO HIPOPÓTAMOS.',
    col: { ground: 0xd8b860, road: 0xc08a58, side: 0xd0a468, kerb: [0xe8d8b0, 0x9a5a30], line: 0xe8d0a0, water: 0x4a8aa0, kick: 0xa87a4a },
    auto: { pat: { kr: 2, bk: 2, dk: 2, fb: 1, rr: 1 }, deco: (K, p, sd, k) => { if (k % 2) { K.box(1.6, 2.4, 1.6, 0xb08050, p.x, 1.2, p.z, false); K.box(.8, 1.2, .8, 0xb08050, p.x, 3, p.z, false); } else { K.box(3, 1.6, 2.4, 0x9a8a78, p.x, .8, p.z, false); K.box(1.8, 1, 1.6, 0xa89a88, p.x + 1.2, 2, p.z, false); } } },   // termiteros y rocas
    corners: [[-210, 160, 34], [40, 215, 30], [200, 120, 30], [195, -60, 26], [60, -120, 24], [80, -210, 22], [-120, -205, 30], [-205, -40, 26]],
    start: [-207, 60], water: [[60, 17, 700, 43], { c: [40, 30, 22] }, { c: [-44, -139, 6] }], fords: [[197, 30, 34]],
    build(K) {
      const { box, solid } = K;
      // atajo: PISTA DE TERMITEROS. Camino de tierra por dentro del circuito, de la diagonal a la subida del oeste: montículos seguidos para ir de salto en salto y una charca que se salta con acelerador
      K.leap('atajo', [100, -102], [-164, -120], { k: .2, k1: .3, off: 11, at: -32, actor: 'elephant', name: 'ELEFANTE', combo: 'ESTAMPIDA', stone: 0xb08a5a, ramp: 0xc8601a, signBg: '#7a4414', pearl: 0xfff0c0,
        D: 18, seq: { T: 6, pts: [{ up: 2.5, v: 5, ease: true, ev: 'toss' }, { f: .28, ga: 11, h: 6, spin: [1, 0], ev: 'neck' }, { f: .305, ga: 5.6, v: 12, ease: true }, { f: .35, ga: 2.1, h: 1.2, ev: 'herd' }, { f: .88, ga: 2.1, v: 30, wob: .45, nb: 14 }], end: { h: 4, spin: [0, 1] } },
        snd: { hit: 'trumpet', toss: 'trumpet', herd: 'stampede', rel: 'whoosh' }, fx: { hit: [0xc8a070, 0xe0c890, 0xa08050], herd: [0xc8a070, 0xb89060, 0xe0c890] } });   // salto de fe: el elefante, la jirafa y la estampida de ñus
      // el río: la pista lo cruza por un vado; cuatro hipopótamos asoman en él y te lanzan por los aires; un tronco-barra al lado
      const s50 = S(K, 198, 52); K.slopeAt(s50, 0, 7, 8, 1.2);
      const hip = [];
      for (let k = 0; k < 4; k++) {
        const p = K.P(S(K, 197, 38.5 - k * 6), [-3, 3, -3, 3][k]), g = K.dyn(p.x, 0, p.z), b = { x: p.x, z: p.z, hw: 1.7, hd: 2.3, h: 1.1, floor: true, dyn: true };
        K.R.solid.push(b);
        K.part(g, 3.2, 1.4, 4.4, 0x7a6a8a, 0, 0, 0); K.part(g, 2.4, 1.1, 1.8, 0x8a7a9a, 0, .2, 2.8); K.part(g, .5, .4, .4, 0x6a5a7a, .7, .9, 2.6, false); K.part(g, .5, .4, .4, 0x6a5a7a, -.7, .9, 2.6, false);
        hip.push({ g, b, ph: k * 1.3 });
      }
      K.anim(t => { for (const h of hip) { const y = 1 + Math.sin(t * 1.4 + h.ph) * .15; h.b.h = y; h.g.position.y = y - .7; } });
      K.hit(S => { for (const h of hip) if (Math.abs(S.x - h.b.x) < 2.4 && Math.abs(S.z - h.b.z) < 3 && S.y < h.b.h + 1) return { name: '¡HIPOPÓTAMO!', combo: 'HIPOPÓTAMO', pts: 250, launch: 10, x: h.b.x, z: h.b.z }; return null; });
      K.route('hipos', [[198, 66, 1], [198, 50, 1], [197, 38, 1], [197, 26, 1], [196, 14, 1], [196, 2]], true);
      K.rail('tronco', S(K, 198, 52), S(K, 196, 8), 5, 1.3);
      { const a = K.P(S(K, 198, 52), 5), b = K.P(S(K, 196, 8), 5), L = Math.hypot(b.x - a.x, b.z - a.z); box(1.4, 1.2, L, 0x7a5a3a, (a.x + b.x) / 2, .5, (a.z + b.z) / 2, true, Math.atan2(b.x - a.x, b.z - a.z)); }
      // ñus: la manada cruza la pista cada 15 s; chocar con uno te lanza por los aires (saltan por encima de los rivales)
      const herd = [];
      for (let k = 0; k < 10; k++) {
        const g = K.dyn(); K.part(g, 1.2, 1.1, 2.2, 0x4a4038, 0, 1.3, 0); K.part(g, .8, .8, 1, 0x3a302a, 0, 1.6, 1.4); K.part(g, 1.4, .2, .2, 0xd8d0c0, 0, 2.1, 1.5, false);
        for (const [lx, lz] of [[-.4, -.8], [.4, -.8], [-.4, .8], [.4, .8]]) K.part(g, .25, .8, .25, 0x3a302a, lx, .4, lz, false);
        herd.push({ g, ox: K.rnd(-14, 14), oz: K.rnd(-6, 6) - k * 2.4, y: 0, vy: 0, spin: 0, x: 0, z: 0 });
      }
      const HX = -20, HZ = -207, cyc = 15;
      K.anim((t, dt, riv) => {
        const c = Math.floor(t / cyc), u = (t % cyc) / 10, dir = c % 2 ? -1 : 1;
        for (const a of herd) {
          a.x = HX + a.ox; a.z = HZ + dir * (-70 + Math.min(1.15, u) * 140) + a.oz;
          if (riv) for (const r of riv) if (Math.abs(r.x - a.x) < 3.5 && Math.abs(r.z - a.z) < 3.5 && a.y <= 0) a.vy = 9;
          a.vy -= 30 * dt; a.y = Math.max(0, a.y + a.vy * dt); if (a.y <= 0) { a.vy = 0; a.spin *= .9; } a.spin += a.y > 0 ? dt * 6 : 0;
          a.g.position.set(a.x, a.y, a.z); a.g.rotation.set(a.y > 0 ? Math.sin(a.spin) * .4 : 0, dir > 0 ? 0 : Math.PI, 0);
        }
      });
      K.hit(S => { for (const a of herd) if (Math.abs(S.x - a.x) < 1.9 && Math.abs(S.z - a.z) < 2.2 && Math.abs(S.y - a.y) < 1.6) { a.vy = 11; return { name: '¡SALTO DE ÑU!', combo: 'ÑU', pts: 200, launch: 12, x: a.x, z: a.z }; } return null; });
      K.kick('kickA', S(K, -120, 180), 0, 10, 8, 2.8);
      K.rail('railB', S(K, 75, 196), S(K, 150, 152), -4.5, 1.1, { wave: .6, waves: 2 });
      K.rail('railD', S(K, -150, -160), S(K, -190, -84), 4.5, 1.1, { wave: .5, waves: 2 });
      // acacias, baobabs, termiteros y rocas; jirafas paseando y el gran monte nevado al fondo
      // (dibujo sencillo en K.lo: el decorado detallado, src/race/deco/sabana.js, lo redibuja en el mismo sitio)
      K.lo(() => K.fill((x0, x1, z0, z1, d) => {
        const x = (x0 + x1) / 2 + K.rnd(-3, 3), z = (z0 + z1) / 2 + K.rnd(-3, 3);
        if (K.T.water(x, z) || Math.hypot(x - 40, z - 30) < 28) return;
        const r = Math.random();
        if (r < .3) { const h = K.rnd(5, 8); box(.7, h, .7, 0x6a4a30, x, h / 2, z); box(h * 1.1, .7, h * .9, 0x5a7a2a, x, h, z); box(h * .7, .5, h * .6, 0x6a8a3a, x, h + .5, z); if (d < 40) solid(x, z, .8, .8, h); K.lot('acacia', { x, z, h, d }); }
        else if (r < .36) { box(3.2, 8, 3.2, 0x9a8070, x, 4, z); for (let k = 0; k < 5; k++) box(.6, 2, .6, 0x8a7060, x + Math.cos(k) * 2, 9, z + Math.sin(k) * 2, false); if (d < 40) solid(x, z, 3.2, 3.2, 8); K.lot('baobab', { x, z, d }); }
        else if (r < .44) { box(1.6, 2.4, 1.6, 0xb08050, x, 1.2, z); box(.8, 1.2, .8, 0xb08050, x, 3, z); if (d < 40) solid(x, z, 1.6, 1.6, 3.6); K.lot('termitero', { x, z, d }); }
        else if (r < .48 && d > 40) { for (let k = 0; k < 4; k++) { const w = K.rnd(4, 9), h = K.rnd(2, 6), dd = K.rnd(4, 9), rx = x + K.rnd(-4, 4), rz = z + K.rnd(-4, 4); box(w, h, dd, 0x9a8a78, rx, 1.5, rz); K.lot('roca', { x: rx, z: rz, w, h, d: dd }); } }
        else K.lot('libre', { x0, x1, z0, z1, d });
      }));
      const gir = [];
      for (let k = 0; k < 5; k++) { const g = K.dyn(); K.part(g, 1.4, 1.4, 2.6, 0xe8b860, 0, 3.2, 0); K.part(g, .6, 3.4, .6, 0xe8b860, 0, 5.2, 1.2); K.part(g, .7, .7, 1.2, 0xd8a850, 0, 7, 1.6); for (const [lx, lz] of [[-.5, -1], [.5, -1], [-.5, 1], [.5, 1]]) K.part(g, .3, 2.6, .3, 0xd8a850, lx, 1.3, lz, false); gir.push({ g, r: 240 + k * 8, ph: k * .9 }); }
      K.anim(t => { for (const q of gir) { const a = t * .01 + q.ph; q.g.position.set(Math.cos(a) * q.r, 0, Math.sin(a) * q.r); q.g.rotation.y = -a; } });
      mountain(K, 60, -460, 260, 140, 0x7a6a5a, 0xf4f4f8);
      far(K, 30, 380, 480, (x, z) => mountain(K, x, z, K.rnd(40, 90), K.rnd(15, 40), 0xa89070));
    } },

  // ================= 4 · RÍO =================
  { id: 'rio', deco: () => import('./deco/rio.js'), gold: 101, rivalK: 1.15, name: 'RÍO', kana: 'リオ', lat: -22.9, lon: -43.2, look: 'HORA AZUL', gp: 'GP RÍO', tune: { fog: [0x5a4a8a, 120, 640], hemi: [0x94a0e8, 0x5a4a78, 1.7], sun: [0xff9a70, 1.5, -140, 40, 40], sunDir: [-.85, .08, .5], sky: [[1, .56, .42], [.5, .34, .66], [.08, .12, .38], [1, .8, .7], [1, .8, .7]], night: .6, cityGlow: [1, .5, .4] }, lamps: { col: 0xffb868, every: 32 },
    desc: 'DEL MORRO A LA PLAYA CON LAS FAROLAS ENCENDIDAS: TEJADOS DE LA FAVELA COMO CAJONES Y LOS ARCOS CON SU TRANVÍA AMARILLO.',
    col: { ground: 0x6a9a4a, road: 0x7c7c8e, side: 0xe8e0d0, kerb: [0x2aa84a, 0xf2c230], skirt: 0x7a6a50, water: 0x2a7aa8 },
    auto: { pat: { fb: 3, hl: 1, kr: 1, rr: 1, dk: 1 }, deco: (K, p, sd, k) => { const c = [0xe86a5a, 0xf2c230, 0x5ab8e8, 0x8ad86a, 0xf4a0c0][k % 5]; K.box(3.4, 3, 3, c, p.x, p.y + 1.5, p.z, false); K.box(3.6, .3, 3.2, 0xa05a3a, p.x, p.y + 3.1, p.z, false); } },   // casitas de colores
    corners: [[-200, -210, 36, 24], [190, -210, 28, 24], [190, 60, 26, 4], [60, 180, 26, 0], [-190, 190, 28, 0], [-210, 20, 26, 10], [-80, -80, 24, 18]],
    start: [-110, -210], water: [[-700, 212, 700, 700]],
    build(K) {
      const { box, solid } = K;
      const FAV = [0xe86a5a, 0xf2c230, 0x5ab8e8, 0x8ad86a, 0xf4a0c0, 0xf4f4ec, 0xe8a050, 0xb88ad8];
      // atajo: TEJADOS. Por la favela de tejado en tejado (cada tejado es algo más bajo que el anterior, como una escalera: sin huecos ni saltitos, que a toda velocidad te sacaban por dentro de la curva; el último, a la altura de la pista donde se juntan, para no meterse bajo su borde)
      K.leap('atajo', [-111, -114], [-48, -210], { k: .3, k1: .12, off1: 4, keep: 19, actor: 'float', name: 'CARNAVAL', combo: 'CARNAVAL', occ: [[87, 152], [1372, 1431]], stone: 0xe8b090, ramp: 0xf2c230, signBg: '#1a8a4a', pearl: 0xfff2a0,
        seq: { T: 2.9, pts: [{ f: .25, dy: 3, h: 5, spin: [0, 1], ev: 'drum' }, { f: .5, dy: 3, h: 5, spin: [1, 0], ev: 'drum' }, { f: .75, dy: 3, h: 5, spin: [0, -1], ev: 'drum' }], end: { h: 6, spin: [1, 0] } },
        snd: { hit: 'samba', drum: 'samba', rel: 'whoosh' }, fx: { hit: [0xf2c230, 0xe85a8a, 0x3ad0ff, 0x5ad06a], drum: [0xf2c230, 0xe85a8a, 0x3ad0ff, 0x5ad06a, 0xffffff] } });   // salto de fe: carroza de carnaval y tambores de samba
      // favela: fila de tejados que bajan junto a la cuesta (se sube con un salto desde el carril izquierdo y se baja con otro)
      const yAt = z => K.P(S(K, 190, z)).y;
      K.kick(null, S(K, 190, -150), 5, 5, 5, 1.6, { yaw: -.42 });
      for (let z = -126; z < -10; z += 12) { const h = yAt(z) + 1.8; solid(169, z, 12, 10, h, { floor: true }); box(12, h, 10, K.pick(FAV), 169, h / 2, z); box(12.2, .3, 10.2, 0xa05a3a, 169, h + .05, z, false); }
      K.kicker(169, -13, .42, 6, 5, 1.2, yAt(-18) + 1.8);
      K.route('favela', [[188, -164, 1], [185, -150, 1], [172, -128, 1], [169, -100, 1], [169, -60, 1], [169, -20, 1], [176, -2, 1], [188, 14]]);
      // los arcos: acueducto de 8 m junto a la playa con barra y un tranvía amarillo que va y viene por encima
      solid(-45, 158, 130, 8, 8, { floor: true }); box(130, 8, 8, 0xf4f0e4, -45, 4, 158);
      for (let x = -106; x <= 16; x += 8) box(5, 5, 8.2, 0x6a5a4a, x, 2.5, 158, false);
      K.kicker(44, 158, -Math.PI / 2, 8, 24, 8, 0, false); K.kicker(-134, 158, Math.PI / 2, 8, 24, 8, 0, false);
      K.railPts(null, [[16, 161, 9], [-106, 161, 9]]);
      const tram = K.dyn(), tb = { x: 0, z: 155.4, hw: 4.5, hd: 1.3, h: 11.1, floor: true, dyn: true, y0: 8.2 }; K.R.solid.push(tb);
      K.part(tram, 9, 3, 2.6, 0xf2c230, 0, 9.6, 155.4); K.part(tram, 9.1, .8, 2.7, 0x3a8a4a, 0, 8.4, 155.4, false); K.part(tram, 7, 1, 2.65, 0x8ad8f0, 0, 10, 155.4, false);
      K.anim(t => { const x = -45 + Math.sin(t * .09) * 52; tram.position.x = x; tb.x = x; });
      K.route('arcos', [[84, 182], [66, 164, 1], [44, 158, 1], [10, 158, 1], [-60, 158, 1], [-110, 158, 1], [-136, 164, 1], [-152, 182]]);
      K.kick2('kickR', S(K, 40, -210) - 3, -1);
      K.rail('railR', S(K, 90, -210), S(K, 150, -210), -4.5, 1.1, { wave: .5, waves: 2 });
      K.rail('railS', S(K, -185, -2), S(K, -120, -48), 4.5, 1.1);
      // paseo de la playa: ondas negras sobre la acera, palmeras y sombrillas
      for (let x = -170; x < 50; x += 1.6) box(1.2, .04, .5, 0x2a2a2a, x, .09, 203 + Math.sin(x * .25) * 1.6, false);
      K.lo(() => { for (let x = -180; x < 60; x += 18) { palm(K, x, 207.5, 7, true); box(.2, 2.4, .2, 0xf4f4f4, x + 8, 1.2, 209, false); const c = K.pick([0xd83a4a, 0xf2c230, 0x3a8ae8]); box(3, .3, 3, c, x + 8, 2.5, 209, false); K.lot('palmera', { x, z: 207.5, c }); } });
      // morro: el monte bajo la cresta con casas de colores; la ciudad blanca detrás de la playa; el Pan de Azúcar en el mar
      K.fill((x0, x1, z0, z1, d, p) => {
        const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, dd = z1 - z0;
        if (z1 > 208 || (z0 > 140 && z1 < 176 && x0 > -140 && x1 < 70) || (x0 < 176 && x1 > 160 && z0 < -8 && z1 > -130)) return;
        const base = Math.max(0, p.y - 5);
        if (base > 0) { box(w, base, dd, 0x5a8a4a, x, base / 2, z, false); }
        // (casas y torres en K.lo: el decorado detallado, src/race/deco/rio.js, las redibuja en el mismo sitio)
        if (z0 > 100 && base < 1) { const h = Math.round(K.rnd(14, 40)); K.lo(() => tower(K, x, z, w - 1.5, h, 0xf0ece0, 0x6a8aa8)); K.lot('torre', { x, z, w: w - 1.5, dd: dd - 1.5, h, d }); if (d < 40) solid(x, z, w - 1.5, dd - 1.5, h); return; }
        for (let k = 0; k < 2; k++) { const hw = K.rnd(4, 6.5), hh = K.rnd(3, 6), hx = x + K.rnd(-3, 3), hz = z + K.rnd(-3, 3), c = K.pick(FAV); K.lo(() => { box(hw, hh, hw, c, hx, base + hh / 2, hz); if (hp(hx, hz) < .45) box(1.2, 1, 1.2, 0x2a6ac8, hx + hw * .2, base + hh + .5, hz - hw * .2); if (hp(hz, hx) < .5) box(hw * .5, .8, .12, 0x3a3a46, hx, base + hh * .55, hz + hw / 2 + .06, false); }); K.lot('casa', { x: hx, z: hz, w: hw, h: hh, y: base, c, d }); if (d < 30 && base < 1) solid(hx, hz, hw, hw, hh); }   // depósito de agua y ventana
      });
      for (const [x, z, s] of [[110, 330, 1], [180, 360, .7]]) { for (let k = 0; k < 6; k++) { const w = (60 - k * 9) * s; box(w, 18 * s, w * .9, 0x6a7a5a, x, 9 * s + k * 18 * s, z, false); } }
      far(K, 40, 380, 500, (x, z) => mountain(K, x, z, K.rnd(60, 110), K.rnd(60, 130), 0x4a7a4a), a => Math.sin(a) > .3);
    } },

  // ================= 5 · CAPADOCIA =================
  { id: 'capadocia', deco: () => import('./deco/capadocia.js'), gold: 118, rivalK: 0.9, name: 'CAPADOCIA', kana: 'カッパドキア', lat: 38.6, lon: 34.8, look: 'PASTEL DE MAÑANA', gp: 'GP CAPADOCIA', dash: false,
    desc: 'AMANECER ENTRE CHIMENEAS DE ROCA: SALTOS DE PILAR EN PILAR Y CESTAS DE GLOBO QUE FLOTAN SOBRE LA PISTA.',
    col: { ground: 0xe8c8a0, road: 0xb09c90, side: 0xe0c098, kerb: [0xd86a4a, 0xf4ecd8], skirt: 0xc8a880, kick: 0xc8a07a },
    auto: { pat: { kr: 2, dk: 2, bk: 1, fb: 1, hl: 1 }, deco: (K, p) => { for (let i = 0; i < 3; i++) K.box(3 - i * .7, 1.6, 3 - i * .7, i % 2 ? 0xe0bc94 : 0xd8b48a, p.x, p.y + .8 + i * 1.6, p.z, false); K.box(2.2, .9, 2.2, 0x8a6a50, p.x, p.y + 5.2, p.z, false); } },   // chimeneas de hadas pequeñas
    corners: [[-210, 180, 30, 0], [100, 210, 30, 4], [210, 90, 28, 8], [150, -40, 24, 6], [210, -200, 26, 2], [-40, -200, 30, 0], [-80, -40, 22, 4], [-210, -20, 26, 2]],
    start: [-210, 80],
    build(K) {
      const { box, solid } = K;
      // atajo: GLOBOS. Saltos de cesta en cesta: cuelgan de sus globos y suben y bajan, hay que caer en la que está
      K.leap('atajo', [167, -84], [55, -200], { k: .1, keep: 18, land: 16, actor: 'balloon', name: 'GLOBO', combo: 'GLOBOS', occ: [[596, 653], [851, 911]], stone: 0xd8b48a, ramp: 0xd83a4a, signBg: '#3a6ab0', pearl: 0xfff0d0,
        seq: { T: 2.9, pts: [{ up: 7, v: 6, ease: true, go: 'burner' }, { f: .45, dy: 11, h: 2.5, ev: 'puff' }, { f: .75, dy: 8, h: 2.5, spin: [1, 0], ev: 'puff' }], end: { h: 2.5, spin: [0, 1] } },
        snd: { hit: 'puff', burner: 'burner', puff: 'puff', rel: 'whoosh' }, fx: { burner: [0xffd040, 0xff8a20, 0xfff2a0], puff: [0xffffff, 0xf2c230] } });   // salto de fe: de globo en globo
      const chim = (x, z, h, top, cap) => { for (let k = 0; k < 4; k++) { const s = top + 3 - k; box(s, h / 4 + .02, s, k % 2 ? 0xe0bc94 : 0xd8b48a, x, h / 8 + k * h / 4, z); } if (cap) { box(top * .9, 2, top * .9, 0x8a6a50, x, h + 1, z); box(top * .5, 1.4, top * .5, 0x7a5a40, x, h + 2.6, z); } for (let k = 0; k < 2; k++) box(.9, 1.2, .2, 0x3a2a20, x + K.rnd(-1, 1), K.rnd(1.5, h - 1.5), z + top / 2 + 1.6, false); };
      // las chimeneas: rampa de subida y once pilares de 6 m en fila junto a la recta; al final, salto de vuelta a la pista
      K.kicker(184, -224, -Math.PI / 2, 7, 22, 6, 0, false);
      for (let x = 150; x >= 40; x -= 11) { chim(x, -224, 6, 7, false); solid(x, -224, 7, 7, 6, { floor: true }); }
      K.kicker(36.5, -224, -Math.PI / 2 + .42, 6, 5, 1.2, 6);
      K.route('chimeneas', [[200, -202], [186, -222, 1], [162, -224, 1], [120, -224, 1], [80, -224, 1], [40, -224, 1], [26, -216, 1], [8, -204]]);
      // los globos: trampolín grande y dos cestas flotantes (losas que suben y bajan) sobre la pista
      const sk = S(K, -52, -165), k0 = K.P(sk);
      K.kick(null, sk, 0, 8, 12, 5);
      const bal = [];
      [36, 52].forEach((ahead, i) => {
        const p = K.P(sk + 12 + ahead), g = K.dyn(p.x, 0, p.z), top = p.y + 5.4, b = { x: p.x, z: p.z, hw: 3, hd: 3, h: top, floor: true, dyn: true, y0: top - .8 }; K.R.solid.push(b);
        K.part(g, 6, .8, 6, 0x8a5a3a, 0, -.4, 0); for (const [cx, cz] of [[-2.7, -2.7], [2.7, -2.7], [-2.7, 2.7], [2.7, 2.7]]) K.part(g, .15, 8, .15, 0x5a4a3a, cx, 4, cz, false);
        const C2 = [[0xd83a4a, 0xf2c230], [0x3a8ae8, 0xf4f4f4]][i]; for (let k = 0; k < 6; k++) { const w = [8, 12, 13.5, 13, 11, 7][k]; K.part(g, w, 2.2, w, C2[k % 2], 0, 9 + k * 2.2, 0); }
        bal.push({ g, b, top, ph: i * 2 });
      });
      K.anim(t => { for (const q of bal) { const dy = Math.sin(t * .7 + q.ph) * .5; q.b.h = q.top + dy; q.b.y0 = q.b.h - .8; q.g.position.y = q.top + dy; } });
      { const pts = []; for (let u = -14; u <= 12 + 70; u += 4) { const p = K.P(sk + u); pts.push([p.x, p.z, 1]); } K.route('globos', pts); }
      void k0;
      K.kick('kickA', S(K, -100, 190), 0, 9, 7, 2.2);
      K.rail('railB', S(K, 128, 186), S(K, 180, 128), 4.5, 1.1, { wave: .6, waves: 2 });
      K.kick2('kickC', S(K, 186, 34) - 3, -1);
      K.rail('railD', S(K, -102, -37), S(K, -172, -26), -4.5, 1);
      // chimeneas de hadas con sombrero, viñas, mesetas al fondo y globos por el cielo
      // (dibujo sencillo en K.lo: el decorado detallado, src/race/deco/capadocia.js, lo redibuja en el mismo sitio)
      K.lo(() => K.fill((x0, x1, z0, z1, d) => {
        const x = (x0 + x1) / 2 + K.rnd(-3, 3), z = (z0 + z1) / 2 + K.rnd(-3, 3);
        if (z0 > -244 && z1 < -206 && x0 > 20 && x1 < 200) return;
        const r = Math.random();
        if (r < .3) { const h = K.rnd(7, 16), top = K.rnd(2.5, 4); chim(x, z, h, top, true); if (d < 40) solid(x, z, 6, 6, h); K.lot('chimenea', { x, z, h, top, d }); }
        else if (r < .4) { for (let k = -2; k <= 2; k++) box(x1 - x0 - 3, .8, .6, 0x6a8a3a, x, .4, z + k * 2.4, false); K.lot('vina', { x, z, w: x1 - x0 - 3, d }); }
        else K.lot('libre', { x0, x1, z0, z1, d });
      }));
      far(K, 34, 360, 480, (x, z) => { const w = K.rnd(50, 110), h = K.rnd(20, 50); box(w, h, w * .7, 0xd8b090, x, h / 2, z, false); box(w * .9, 3, w * .6, 0xc09878, x, h + 1.5, z, false); });
      const sky = [];
      for (let k = 0; k < 16; k++) { const g = K.dyn(K.rnd(-300, 300), K.rnd(40, 110), K.rnd(-300, 300)), c = K.pick([0xd83a4a, 0xf2c230, 0x3a8ae8, 0x5ad06a, 0xff8a30, 0xb84ad8]); for (let i = 0; i < 4; i++) { const w = [5, 7, 7, 4][i]; K.part(g, w, 2, w, i % 2 ? c : 0xf4f4f4, 0, i * 2, 0, false); } K.part(g, 2, 1.2, 2, 0x8a5a3a, 0, -3, 0, false); sky.push({ g, v: K.rnd(.6, 1.6), ph: K.rnd(0, 9) }); }
      K.anim((t, dt) => { for (const q of sky) { q.g.position.x += q.v * dt; q.g.position.y += Math.sin(t * .2 + q.ph) * .01; if (q.g.position.x > 320) q.g.position.x = -320; } });
    } },

  // ================= 6 · YUCATÁN =================
  { id: 'yucatan', deco: () => import('./deco/yucatan.js'), gold: 89, name: 'YUCATÁN', kana: 'ユカタン', lat: 20.7, lon: -88.6, look: 'NOCTURNO LLUVIA', gp: 'GP YUCATÁN', tune: { fog: [0x2c564e, 70, 460], hemi: [0x86c0a8, 0x2c5242, 2.1], sun: [0x9ac8d8, 1.1, 60, 120, -40], rim: [0xffa050, .8], sky: [[.16, .3, .28], [.08, .16, .16], [.02, .05, .05], [.5, .6, .55], [.5, .6, .55]] }, lamps: { col: 0xff9a40, every: 30, h: 4.5, post: 0x5a3a24, lantern: true, pool: .26 }, dash: false,
    desc: 'SELVA DE NOCHE BAJO LA TORMENTA, CON ANTORCHAS: LIANAS QUE SE GRINDAN, UNA PIRÁMIDE QUE SE SUBE POR LA ESCALINATA Y EL SALTO DEL CENOTE.',
    col: { ground: 0x4a8a3a, road: 0xa8a294, side: 0x7a8a6a, kerb: [0xd8d0b8, 0x6a7a5a], line: 0xc8c0a8, skirt: 0x9a9080, water: 0x2a8ab0, kick: 0x9a9488 },
    auto: { pat: { wr: 2, hl: 2, rr: 1, kr: 1, fb: 1 }, deco: (K, p) => { K.box(1.4, 3.6, .8, 0x9a9080, p.x, p.y + 1.8, p.z, false, p.h); K.box(.3, 2.4, .3, 0x5a3a24, p.x + 1.4, p.y + 1.2, p.z, false); K.glowBox(.6, .8, .6, 0xff9a40, p.x + 1.4, p.y + 2.7, p.z); } },   // estelas mayas con antorcha
    corners: [[-210, 190, 30, 0], [150, 200, 30, 0], [200, 60, 24, 0], [60, -40, 24, 0], [60, -200, 22, 0], [15, -200, 4, 0], [-50, -200, 4, 10], [-80, -200, 4, 10], [-145, -200, 4, 0], [-210, -200, 26, 0]],
    start: [-210, 0], water: [{ c: [-40, 195, 9] }],
    build(K) {
      const { box, solid } = K;
      // atajo: LIANAS. Tres lianas por encima de la selva que te dejan en lo alto de la pirámide; de una a otra se salta en arco (¡LIANA!)
      K.leap('atajo', [97, -14], [-83, -200], { keepRail: {}, at: 20, ang: .62, actor: 'leaves', name: 'SELVA', combo: 'SELVA', occ: [[568, 622]], stone: 0x7a7a5a, ramp: 0x3a8a3a, signBg: '#1a4a2a', pearl: 0xfff0a0,
        seq: { T: 2.2, pts: [{ f: .28, dy: 2.5, h: 5, spin: [1, 0], ev: 'leaf' }, { f: .55, dy: 4, h: 5, spin: [0, 1], ev: 'leaf' }, { f: .8, dy: 3.5, h: 5, spin: [1, 0], ev: 'leaf' }], end: { h: 5 } },
        snd: { hit: 'leaf', leaf: 'leaf', rel: 'toucan' }, fx: { hit: [0x3a9a3a, 0x7ad04a, 0xffd040], leaf: [0x3a9a3a, 0x7ad04a, 0x2a6a2a] } });   // salto de fe: hojas gigantes y tucanes
      // cenote: salto obligatorio por encima del pozo de agua, con acelerador delante (no hay forma de quedarse corto)
      K.pad(S(K, -63, 194) - 14, { v: 34 });
      K.kick('cenote', S(K, -63, 194), 0, K.HW * 2 - 1, 7, 2.4, { all: true });
      for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; box(3, 1.4, 3, 0x8a8478, -40 + Math.cos(a) * 10.5, -.3, 195 + Math.sin(a) * 10.5, false); }
      // lianas: salto y cable sin postes que cuelga sobre la pista entre los árboles
      const sl = S(K, 172, 42), kp = K.P(sl);
      K.kick(null, sl, 0, 8, 6, 2);
      const lp = []; for (let u = 14; u <= 62; u += 4) { const p = K.P(sl + u), t = (u - 14) / 48; lp.push([p.x, p.z, p.y + 4.4 - t * 3 - Math.sin(t * Math.PI) * .6]); }
      K.railPts('liana', lp, { np: true, kick: { x: kp.x, z: kp.z, yaw: kp.h, L: 6 } });
      for (const q of [lp[0], lp[lp.length - 1]]) for (const s of [-1, 1]) { const p = K.P(S(K, q[0], q[1]), s * 12); tree(K, p.x, p.z, 16, 0x5a4030, 0x2a6a2a, true); }
      for (let i = 0; i < lp.length; i += 2) box(.5, 1.6, .5, 0x3a8a3a, lp[i][0], lp[i][2] + .9, lp[i][1], false);
      // la pirámide: escalones a los lados de la pista (que sube por la escalinata) y el templo arriba
      for (let k = 1; k <= 5; k++) {
        const hx = 82 - k * 13, hz = 34 - k * 4, h = k * 2.2, cx = -65;
        for (const sz of [-1, 1]) { const z0 = -200 + sz * (K.HWS + .3), z1 = -200 + sz * hz, zc = (z0 + z1) / 2, dz = Math.abs(z1 - z0); if (dz < 1) continue; box(hx * 2, h, dz, k % 2 ? 0xb8b0a0 : 0xa8a090, cx, h / 2, zc); solid(cx, zc, hx * 2, dz, h, { floor: true }); }
      }
      box(14, 7, 10, 0xa8a090, -65, 14.5, -225); solid(-65, -225, 14, 10, 18); box(6, 3.4, .4, 0x2a2a20, -65, 13, -219.8, false); box(15, 1.2, 11, 0x8a3a2a, -65, 18.6, -225, false);
      K.kick2('kickB', S(K, 60, -90) - 3, 1);
      K.rail('railC', S(K, -210, 64), S(K, -210, 120), 4.5, 1);
      K.rail('railD', S(K, 172, 172), S(K, 194, 100), -4.5, 1.1, { wave: .6, waves: 2 });
      // selva espesa con ruinas y estelas
      // (dibujo sencillo en K.lo: el decorado detallado, src/race/deco/yucatan.js, lo redibuja en el mismo sitio)
      K.lo(() => K.fill((x0, x1, z0, z1, d) => {
        const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
        if (x0 > -150 && x1 < 20 && z0 > -240 && z1 < -160) return;
        if (Math.hypot(x + 40, z - 195) < 14) return;
        const n = d < 30 ? 1 : 2;
        for (let k = 0; k < n; k++) { const tx = x + K.rnd(-4, 4), tz = z + K.rnd(-4, 4), h = K.rnd(9, 18); tree(K, tx, tz, h, 0x5a4030, K.pick([0x2a6a2a, 0x3a7a2a, 0x2a5a3a]), d < 40); K.lot('arbol', { x: tx, z: tz, h, d }); }
        if (Math.random() < .08) { box(1.4, 4, .8, 0x9a9080, x, 2, z); if (d < 40) solid(x, z, 1.4, .8, 4); K.lot('estela', { x, z, d }); }
        K.lot('celda', { x0, x1, z0, z1, d, n });
      }));
      far(K, 40, 360, 480, (x, z) => mountain(K, x, z, K.rnd(60, 120), K.rnd(30, 60), 0x3a6a3a));
    } },

  // ================= 7 · SÍDNEY =================
  { id: 'sidney', deco: () => import('./deco/sidney.js'), gold: 77, rivalK: 1.26, name: 'SÍDNEY', kana: 'シドニー', lat: -33.9, lon: 151.2, look: 'ACTUAL', gp: 'GP SÍDNEY', tune: { fog: [0xc8ecfa, 170, 760], sat: 1.12 }, pillars: true,
    desc: 'LA BAHÍA AL MEDIODÍA: GRIND POR LOS DOS ARCOS DEL PUENTE Y CONCHAS BLANCAS QUE SON CUARTOS DE TUBO.',
    col: { ground: 0x9ab07a, road: 0x76788a, side: 0xc8c8c0, kerb: [0xd83a4a, 0xf4f4e8], skirt: 0x8a8a90, water: 0x2a7ab8 },
    auto: { pat: { rr: 2, hl: 1, kr: 1, fb: 1, wr: 1, dk: 1 }, deco: (K, p, sd) => { K.box(.2, 4, .2, 0xd8d8e0, p.x, p.y + 2, p.z, false); K.box(.15, 3.2, 2.6, 0xf8f8f4, p.x, p.y + 2.4, p.z, false, p.h + sd * .3); } },   // velas blancas
    corners: [[-210, 180, 30, 0], [190, 180, 30, 0], [200, -10, 26, 0], [130, -110, 24, 7.5], [100, -110, 4, 10], [-140, -110, 4, 10], [-190, -110, 26, 4], [-210, 40, 26, 0]],
    start: [-210, 110], water: [[-125, -700, 85, -60]],
    build(K) {
      const { box, solid } = K;
      // atajo: PUENTE DEL PUERTO. Por encima del gran arco: se sube con acelerador y el lomo de arriba te lanza por los aires
      K.leap('atajo', [-203, -10], [-58, 180], { D: 22, actor: 'kangaroo', name: 'CANGURO', combo: 'CANGURO', occ: [[66, 149], [1052, 1144]], stone: 0xc8b8a0, ramp: 0xe8702a, signBg: '#1a5aa0', pearl: 0xfff0c0,
        seq: { T: 3.4, pts: [{ f: .27, gd: 0, h: 8, ev: 'hop' }, { f: .52, gd: 0, h: 8, ev: 'hop' }, { f: .77, gd: 0, h: 8, ev: 'hop' }], end: { h: 7, spin: [1, 0], go: 'toss' } },
        snd: { hit: 'hop', hop: 'hop', toss: 'boing', rel: 'whoosh' }, fx: { hop: [0xc8a070, 0xa08060, 0xe0d0b0] } });   // salto de fe: en la bolsa de un canguro gigante
      K.open(S(K, -52, 180), S(K, 12, 180), 1);   // las conchas, al borde norte de la recta, sin barrera delante
      // el puente: dos arcos de acero que se grindan (cada uno sube 16 m sobre el tablero) y torres de granito en los extremos
      for (const [id, sz] of [['arcoL', 1], ['arcoR', -1]]) {
        const pts = []; for (let x = 84; x >= -124; x -= 4) { const t = (84 - x) / 208; pts.push([x, -110 - sz * 5.5, 11 + 16 * Math.sin(t * Math.PI)]); }
        K.railPts(id, pts);
        for (let i = 0; i < pts.length; i += 2) { const [x, z, h] = pts[i]; box(1.6, 1.6, 4.4, 0x8a8a98, x, h + 2.2, -110 - sz * 11.6, true, Math.PI / 2); box(.3, h - 10, .3, 0x5a5a68, x, (h + 10) / 2, -110 - sz * 10.8, false); }
      }
      for (const x of [94, -134]) for (const sz of [-1, 1]) { box(9, 32, 9, 0xb8a888, x, 16, -110 + sz * 16); solid(x, -110 + sz * 16, 9, 9, 32); }
      // conchas blancas: tres cuartos de tubo al borde norte de la recta y el auditorio detrás
      for (const x of [-40, -18, 4]) K.qp(x, 191.4, 0, 16, 9, 0xf4f4ee);
      for (let k = 0; k < 5; k++) { const x = -50 + k * 15; box(10, 14 - k * 1.5, 3, 0xf8f8f4, x, 7, 215 + k * 2, true, .3); }
      box(90, 3, 30, 0xc8a080, -18, 1.5, 222);
      K.kick('kickA', S(K, 110, 180), 0, 10, 8, 2.8);
      K.rail('railB', S(K, 195, 140), S(K, 198, 62), 4.5, 1.1, { wave: .6, waves: 2 });
      // ferris en la bahía, la ciudad al norte y parques al oeste
      const fer = [];
      for (let k = 0; k < 3; k++) { const g = K.dyn(); K.part(g, 4, 2, 11, 0x2a8a4a, 0, 1, 0); K.part(g, 3.6, 1.6, 7, 0xf2d040, 0, 2.8, 0); fer.push({ g, ph: k * 2.1 }); }
      K.anim(t => { for (const q of fer) { const a = t * .05 + q.ph; q.g.position.set(-20 + Math.cos(a) * 70, 0, -190 + Math.sin(a) * 40); q.g.rotation.y = -a; } });
      K.fill((x0, x1, z0, z1, d) => {
        const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0;
        if (K.T.water(x, z) || K.T.water(x0, z0) || K.T.water(x1, z1) || (z1 > 186 && x0 > -60 && x1 < 40)) return;
        // (árboles y torres en K.lo: el decorado detallado, src/race/deco/sidney.js, los redibuja en el mismo sitio)
        if (x < -120 || Math.random() < .2) { if (Math.random() < .5) { const tx = x + K.rnd(-3, 3), tz = z + K.rnd(-3, 3), h = K.rnd(6, 10); K.lo(() => tree(K, tx, tz, h, 0x6a4a30, 0x4a8a3a, d < 40)); K.lot('arbol', { x: tx, z: tz, h, d }); } K.lot('parque', { x0, x1, z0, z1, d }); return; }
        const h = Math.round(d < 40 ? K.rnd(12, 30) : K.rnd(20, 70)), c = K.pick([0x8ab0c8, 0xb8c8d0, 0x6a98b8, 0xd8d8d0]); K.lo(() => tower(K, x, z, w - 1.5, h, c, 0x2a4a6a)); K.lot('torre', { x, z, w: w - 1.5, h, c, d }); if (d < 40) solid(x, z, w - 1.5, w - 1.5, h);
      });
      K.lo(() => far(K, 60, 360, 480, (x, z) => { const h = K.rnd(30, 90), w = K.rnd(18, 34); box(w, h, w, 0x9aaab8, x, h / 2, z, false); K.lot('lejos', { x, z, w, h }); }, a => Math.sin(a) < -.4));
    } },

  // ================= 8 · EVEREST (id 'alpes': semilla y récords) =================
  { id: 'alpes', deco: () => import('./deco/alpes.js'), gold: 127, rivalK: 1.15, name: 'EVEREST', kana: 'エベレスト', lat: 28, lon: 86.9, look: 'GOLDEN HOUR', gp: 'GP EVEREST', tune: { sun: [0xffa898, 2.5, -140, 40, 40], fog: [0xdcb8d0, 140, 680], hemi: [0xc8d8ff, 0x5a68b8, 1.35], sky: [[1, .72, .6], [.7, .62, .86], [.2, .3, .68], [1, .8, .6], [1, .8, .6]] }, lamps: { col: 0xffd890, every: 40 }, grip: .62, dash: false,
    desc: 'PUERTO NEVADO DEL HIMALAYA AL ATARDECER, CON LA NIEVE ROSA: POCO AGARRE, CABLES DEL TELEFÉRICO SOBRE LA CARRETERA Y UN TRAMPOLÍN DE SALTOS DE ESQUÍ EN LA BAJADA.',
    col: { ground: 0xeef2f8, road: 0x8a90a0, side: 0xe0e6ee, kerb: [0xd83a4a, 0xf4f4f8], skirt: 0x7a7e8a, line: 0xd8dce4, kick: 0xb8c0cc },
    auto: { pat: { kr: 2, bk: 2, dk: 1, wr: 1, fb: 1 }, deco: (K, p) => { K.box(1.8, 1.6, 1.8, 0xf4f8fc, p.x, p.y + .8, p.z, false); K.box(1.2, 1.1, 1.2, 0xf4f8fc, p.x, p.y + 2.1, p.z, false); K.box(.3, .2, .5, 0xff8a30, p.x, p.y + 2.2, p.z + .7, false); K.box(1, .5, 1, 0x2a2a3a, p.x, p.y + 2.9, p.z, false); } },   // muñecos de nieve
    corners: [[-215, 220, 26, 0], [200, 220, 24, 4], [200, 120, 24, 10], [-120, 120, 24, 16], [-120, 20, 24, 22], [200, 20, 24, 28], [200, -200, 28, 34], [-215, -200, 28, 30]],
    start: [-60, 220],
    build(K) {
      const { box, solid } = K;
      // atajo: BOBSLEIGH. Canal de hielo con paredes: se sube con acelerador y se baja en ese a toda velocidad hasta la recta del sur
      K.leap('atajo', [200, -28], [30, -200], { actor: 'yeti', name: 'YETI', combo: 'YETI', occ: [[1202, 1582]], stone: 0xc8d4e4, ramp: 0x3a8ae8, signBg: '#2a4a8a', pearl: 0xe8f8ff,
        seq: { T: 2.3, pts: [{ up: 2, v: 3, ease: true, go: 'roll' }], end: { h: 20, spin: [4, 0], go: 'throw' } },
        snd: { hit: 'yeti', throw: 'whoosh', end: 'snow' }, fx: { hit: [0xffffff, 0xe8f4ff], end: [0xffffff, 0xe8f4ff, 0xd0e4f8] } });   // salto de fe: el yeti te mete en una bola de nieve y te lanza
      // cables del teleférico: salto y cable sin postes sobre la carretera, con torres y cabinas que suben
      const cable = (id, x, z, dir) => {
        const sk = S(K, x, z), kp = K.P(sk); K.kick(null, sk, 0, 8, 6, 2);
        const pts = []; for (let u = 14; u <= 70; u += 4) { const p = K.P(sk + u), t = (u - 14) / 56; pts.push([p.x, p.z, p.y + 4.6 - t * 3.2]); }
        K.railPts(id, pts, { np: true, kick: { x: kp.x, z: kp.z, yaw: kp.h, L: 6 } });
        for (const q of [pts[0], pts.at(-1)]) { const p = K.P(S(K, q[0], q[1]), 14); box(1.6, q[2] + 3, 1.6, 0x5a5e6a, p.x, (q[2] + 3) / 2, p.z); solid(p.x, p.z, 1.6, 1.6, q[2] + 3); box(3, .6, 1.2, 0x5a5e6a, p.x - (p.x - q[0]) * .4, q[2] + 2.8, p.z - (p.z - q[1]) * .4, false); }
        void dir;
      };
      cable('cable', -60, 20, 1); cable('cable2', 120, 120, -1);
      const cab = [];
      for (let k = 0; k < 4; k++) { const g = K.dyn(); K.part(g, 2.4, 2.2, 2.4, 0xd83a4a, 0, 0, 0); K.part(g, 2.5, .8, 2.5, 0x8ad8f0, 0, .3, 0, false); cab.push({ g, ph: k / 4 }); }
      K.anim(t => { for (const q of cab) { const u = (t * .02 + q.ph) % 1; q.g.position.set(240, 20 + u * 120, 260 - u * 600); } });
      // trampolín de saltos de esquí en la bajada: rampa enorme con su torre de madera al lado
      const sj = S(K, -215, -80), jp = K.P(sj);
      K.kick('trampolin', sj, 0, 10, 12, 4, { all: true });
      for (let k = 0; k < 6; k++) box(6, 3, 8, 0x8a6a4a, jp.x - 18, jp.y + 2 + k * 3, jp.z - 14 - k * 5);
      box(4, jp.y + 22, 4, 0x6a5a4a, jp.x - 18, (jp.y + 22) / 2, jp.z - 44); solid(jp.x - 18, jp.z - 30, 8, 40, jp.y + 20);
      K.rail('railA', S(K, 10, 220), S(K, 90, 220), -4.5, 1);
      K.kick2('kickS', S(K, 60, -200) - 3, 1);
      K.rail('railH', S(K, 200, -40), S(K, 200, -150), 4.5, 1.1, { wave: .5, waves: 2 });
      // el monte: roca y nieve bajo la carretera, pinos nevados, chalés con luz y picos al fondo
      K.fill((x0, x1, z0, z1, d, p) => {
        const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, dd = z1 - z0, base = Math.max(0, p.y - 4);
        if (base > 0) { box(w, base, dd, 0xdce4ee, x, base / 2, z, false); box(w * .9, base * .6, dd * .9, 0x8a8e9a, x, base * .3, z, false); }
        const r = Math.random();
        // (pinos y casas en K.lo: el decorado detallado, src/race/deco/alpes.js, los redibuja en el mismo sitio)
        if (r < .5) { const px = x + K.rnd(-3, 3), pz = z + K.rnd(-3, 3), h = K.rnd(7, 13); K.lo(() => pine(K, px, pz, h, true, d < 40 && base < 1)); K.lot('pino', { x: px, z: pz, h, y: base, d }); }
        else if (r < .58 && d > 24) { K.lo(() => { box(8, 5, 7, 0x8a5a3a, x, base + 2.5, z); box(9, 1.6, 8, 0xf4f8fc, x, base + 5.6, z, false); K.glowBox(1.6, 1.4, .2, 0xffd890, x - 2, base + 2.6, z + 3.6); K.glowBox(1.6, 1.4, .2, 0xffd890, x + 2, base + 2.6, z + 3.6); }); K.lot('casa', { x, z, y: base, d }); if (d < 40 && base < 1) solid(x, z, 8, 7, 5); }
        else K.lot('libre', { x, z, w, dd, y: base, d });
      });
      far(K, 40, 350, 470, (x, z) => mountain(K, x, z, K.rnd(80, 150), K.rnd(90, 200), 0x6a7080, 0xf4f8fc));
    } },

  // ================= 9 · GRAN MURALLA =================
  { id: 'muralla', deco: () => import('./deco/muralla.js'), gold: 98, name: 'GRAN MURALLA', kana: '万里の長城', lat: 40.4, lon: 116, look: 'NIEBLA ESPESA', gp: 'GP GRAN MURALLA', tune: { fog: [0xe2cdb0, 30, 320], sun: [0xffe0b0, 1.7, -120, 70, 60], sunDir: [-.7, .34, .4], sat: .95, con: .14, fogAmt: .6, cloud: .6, storm: 0, hemi: [0xf0e6e0, 0x8a7a80, 1.4], sky: [[.94, .82, .66], [.8, .8, .78], [.52, .66, .74], [.9, .84, .76], [.9, .84, .76]] }, lamps: { col: 0xff4a32, every: 30, h: 5, post: 0x5a2a20, lantern: true, pool: .24 }, side: .8, dash: false,
    desc: 'POR ENCIMA DE LA MURALLA ENTRE LA NIEBLA Y LOS FAROLILLOS: ALMENAS CON BARRA, TORRES CON TEJADO PARA ATAJAR Y TRAMOS ROTOS SOBRE EL VACÍO.',
    col: { ground: 0x7aa860, road: 0x9a8a78, side: 0x8a7a68, kerb: [0xb8a890, 0x8a7a68], line: 0xb0a088, skirt: 0xa89880, kick: 0xa89880 },
    auto: { pat: { fb: 2, rr: 2, hl: 1, kr: 1 }, deco: (K, p) => { K.box(.5, 3, .5, 0x8a2a20, p.x, p.y + 1.5, p.z, false); K.glowBox(.9, 1.2, .9, 0xff4a32, p.x, p.y + 3.4, p.z); } },   // farolillos (solo donde la muralla toca el suelo)
    corners: [[-210, 170, 30, 8], [-40, 215, 30, 14], [150, 170, 28, 20], [205, 30, 26, 26], [110, -80, 24, 20], [180, -210, 26, 14], [-60, -210, 28, 10], [-120, -60, 24, 16], [-210, -70, 26, 10]],
    start: [-210, 10], gaps: [[180, 100, 14], [-92, -130, 12]], barrier: { col: 0xa89880, h: 1.25, merlon: true },
    build(K) {
      const { box, solid, CL } = K, N = CL.length, HWS = K.HWS;
      const gapS = [[180, 100, 14], [-92, -130, 12]].map(([x, z, l]) => [S(K, x, z), l]);
      const towers = [[60, -210, 'x'], [-210, 110, 'z']].map(([x, z, ax]) => ({ x, z, ax, s: S(K, x, z) }));
      // atajo: SALTO DE FE al dragón (DISENO.md §18.5). Bastión a la derecha al salir de la curva; a 130 km/h y bien alineado caes en la perla
      // y el dragón te lleva con tirabuzones y fuego hasta la recta de abajo. Mismo pasillo que el puente colgante de antes (no se mueve nada)
      K.leap('atajo', [118, -105], [-7, -210], { off: 11, k: .15, k1: .35, keep: 16, was: 7, actor: 'dragon', name: 'DRAGÓN', combo: 'DRAGÓN', stone: 0xa89880, ramp: 0xb02a20, signBg: '#7a1a14' });
      // tramos rotos: salto obligatorio antes de cada hueco, con acelerador delante (no hay forma de quedarse corto)
      gapS.forEach(([s, l], i) => { K.pad(s - l / 2 - 25, { v: 38 }); K.kick('roto' + i, s - l / 2 - 9, 0, K.HW * 2 - 1, 7, 2.6, { all: true }); });   // de lado a lado: nadie la esquiva sin querer
      // torres: muros a los lados (paso por debajo) y tejado-losa encima con salto en el carril izquierdo para atajar por arriba
      towers.forEach((t, i) => {
        const y = K.P(t.s).y, ax = t.ax === 'x';
        for (const sd of [-1, 1]) { const ox = ax ? 0 : sd * (HWS + 2.5), oz = ax ? sd * (HWS + 2.5) : 0; solid(t.x + ox, t.z + oz, ax ? 14 : 5, ax ? 5 : 14, y + 10); box(ax ? 14 : 5, y + 10, ax ? 5 : 14, 0xa89880, t.x + ox, (y + 10) / 2, t.z + oz); }
        const top = y + 6; solid(t.x, t.z, ax ? 14 : HWS * 2 + 10, ax ? HWS * 2 + 10 : 14, top, { floor: true, y0: top - 1.2 }); box(ax ? 14 : HWS * 2 + 10, 1.2, ax ? HWS * 2 + 10 : 14, 0x9a8a70, t.x, top - .6, t.z);
        box(ax ? 14.4 : HWS * 2 + 10.4, .8, ax ? HWS * 2 + 10.4 : 14.4, 0x6a3a2a, t.x, top + 3, t.z, false);
        K.kick('torre' + i, t.s - 26, 3, 5, 11, 4.5);   // a 3 m del centro: entre la rampa y las almenas quedan más de 3 m de paso
      });
      // almenas: la barrera de la muralla (race.js, def.barrier) es un parapeto de piedra con merlones y barra encima
      // colinas verdes bajo la muralla, árboles y montes en la niebla
      K.fill((x0, x1, z0, z1, d, p) => {
        const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, dd = z1 - z0, base = Math.max(0, p.y - 6 - d * .05);
        if (base > 0) box(w, base, dd, 0x6a9a50, x, base / 2, z, false);
        // (árboles en K.lo: el decorado detallado, src/race/deco/muralla.js, los redibuja en el mismo sitio)
        if (Math.random() < .35) { const tx = x + K.rnd(-3, 3), tz = z + K.rnd(-3, 3), h = K.rnd(5, 9); K.lo(() => tree(K, tx, tz, h, 0x5a4030, 0x3a7a3a, false)); K.lot('arbol', { x: tx, z: tz, h, y: base, d }); }
        else K.lot('libre', { x, z, w, dd, y: base, d });
      });
      far(K, 46, 330, 460, (x, z) => mountain(K, x, z, K.rnd(70, 140), K.rnd(60, 140), 0x7a9a7a));
    } },
];
// ambiente de cada circuito (src/race/race-env.js, DISENO.md §17.7): suelo, nubes, pájaros, partículas, barcos y público
const ENV = {
  costa: { clouds: { col: 0xffffff, col2: 0xf0f4f8 },
    birds: { col: [0xf4f4f0, 0xc8ccd4], flocks: 4, ground: 4, h: [22, 50] }, crowd: { roof: 0x1f3f8a },
    boats: [{ axis: 'x', at: [262, 420], from: -620, to: 620, n: 7, kind: ['vela', 'vela', 'lancha', 'vela', 'carguero'], v: 4, col: [0xf4f4f0, 0x1f3f8a, 0xd83a4a] }] },
  tokio: { ground: { patch: [0x34343f, 0x42424f, 0x2e3244, 0x3c3848], n: 200 }, motes: { kind: 'vapor', col: [0xff4fd8, 0x40e0ff, 0xf2e040], glow: true, n: 120, size: [.06, .12], box: 60, hh: 20 },
    boats: [{ axis: 'x', at: [270, 430], from: -600, to: 600, n: 5, kind: ['carguero', 'lancha', 'lancha'], v: 3, col: [0x2a2a3a, 0x3a3e58, 0xf4f4f0] }] },
  sabana: { ground: { patch: [0xc8a85a, 0xe2c272, 0xb89a50, 0xaaa052, 0xd0b068], bits: [0xc0a050, 0x9a9a48, 0xb8b060, 0x8a7a4a], size: [.4, 1.2], nb: 800 }, clouds: { col: 0xfff4e0, n: 8, y: [90, 140] },
    birds: { col: [0x3a2e28, 0x2a2420], flocks: 3, h: [40, 80], size: 1.8 }, motes: { kind: 'polvo', col: [0xe8c890, 0xd8b070, 0xf0dca8], n: 140, size: [.06, .14], op: .55, wind: [1, .3] }, crowd: { roof: 0xe8902e } },
  rio: { ground: { patch: [0x5e8e44, 0x76a652, 0x6a9248, 0x82ae5a], bits: [0xf2c230, 0xe85a8a, 0xffffff, 0x4a8a3a], size: [.2, .5], nb: 500 }, clouds: { col: 0xf8d8e8, col2: 0xe8c8e0, n: 10 },
    birds: { col: [0x2a2a30, 0x1e1e24], flocks: 3, h: [35, 70], size: 1.5 }, crowd: { roof: 0x2a9a4a, cols: [0x2a9a4a, 0xf2c230, 0x3a7ad8] },
    boats: [{ axis: 'x', at: [238, 290], from: -620, to: 620, n: 4, kind: ['vela', 'lancha', 'vela'], v: 3 }, { axis: 'x', at: [410, 470], from: -620, to: 620, n: 3, kind: ['carguero', 'vela'], v: 2.5, col: [0x2a3a5a, 0xf4f4f0] }] },
  capadocia: { ground: { patch: [0xe0bc94, 0xf0d4b0, 0xd8b48a, 0xeccca6], bits: [0xc8a07a, 0xb08860, 0x8a9a5a], size: [.3, .9], nb: 500 }, clouds: { col: 0xffffff, col2: 0xf8f0f0, n: 12 },
    birds: { col: [0xb8bcc8, 0x8a90a0], flocks: 4, ground: 5, h: [20, 50] }, motes: { kind: 'polvo', col: [0xf4e0c8, 0xe8d0b0], n: 80, op: .4 }, crowd: { roof: 0xd83a4a } },
  yucatan: { ground: { patch: [0x3e7e32, 0x56963e, 0x427a3a, 0x2f6a2c], bits: [0x2a6a2a, 0x5a9a3a, 0x8a7a5a, 0xd83a4a], size: [.4, 1.1], nb: 700 }, clouds: { col: 0x4a5a5a, col2: 0x3a4848, n: 12, y: [55, 90] },
    birds: { col: [0xd83a3a, 0x3a7ad8], flocks: 3, h: [20, 40], size: 1.2 }, motes: { kind: 'luciernagas', col: [0xd8ff6a, 0xfff08a], glow: true, n: 90, size: [.08, .14], ground: true, hh: 5, box: 60 }, crowd: { roof: 0x3ad08a } },
  sidney: { ground: { patch: [0x8ea870, 0xa6bc84, 0x92aa74], bits: [0x6a9a4a, 0xf4f4f0, 0xe8c040], size: [.2, .5], nb: 400 }, clouds: { col: 0xffffff },
    birds: { col: [0xf4f4f0, 0xc8ccd4], flocks: 3, ground: 4 }, crowd: { roof: 0x2a7ab8 },
    boats: [{ axis: 'z', at: [-110, 60], from: -640, to: -270, n: 6, kind: ['vela', 'vela', 'lancha', 'vela'], v: 3, col: [0xf4f4f0, 0x1f3f8a] }] },
  alpes: { ground: { patch: [0xe4eaf2, 0xf8fafe, 0xdce2ee, 0xc8d0dc], bits: [0x8a8e9a, 0x6a7080, 0xf4f8fc], size: [.4, 1.4], nb: 500 }, clouds: { col: 0xffe8ec, col2: 0xf8d8e0, n: 12, y: [60, 110] },
    birds: { col: [0x1e1e24, 0x2a2a30], flocks: 2, h: [40, 80] }, motes: { kind: 'nieve', col: [0xffffff, 0xf4f0f8], n: 650, size: [.08, .2], op: .9, wind: [2.2, .9] }, crowd: { roof: 0x3a7ad8 } },
  muralla: { ground: { patch: [0x6a9a50, 0x84b46a, 0x729e56, 0x5e8e48], bits: [0x5a8a3a, 0xe890b0, 0xf4f4f0], size: [.2, .5], nb: 400 },
    birds: { col: [0x1e1e24, 0x2a2a30], flocks: 3, ground: 3, h: [25, 50] }, motes: { kind: 'petalos', col: [0xf8b8cc, 0xf4c8d8, 0xffffff], n: 110, size: [.18, .28], op: .9, wind: [.8, .3] }, crowd: { roof: 0xc8342a, cols: [0xc8342a, 0xf2c230] } },
};
// lo que cubre el suelo de cada circuito (src/race/cover.js, DISENO.md §17.9): solo dibujo. Tokio y Yucatán ya van mojados
const COVER = {
  alpes: { kind: 'manto', col: [0xf8faff, 0xdfe6f6, 0x94a2c8], road: .69, side: 1, off: 1, ruts: 1, glint: .5, drift: { h: [.22, .6], p: .95 }, spray: [0xffffff, 0xf0f4ff, 0xdce6f6] },
  sabana: { kind: 'manto', col: [0xe4c078, 0xd6ac62, 0xb48a4c], road: .4, side: .8, off: .5, ruts: .7, drift: { h: [.12, .3], p: .5 }, spray: [0xe8c890, 0xd8b070] },
  capadocia: { kind: 'manto', col: [0xf0d4b0, 0xe4c09a, 0xc49a74], road: .3, side: .72, off: .4, ruts: .5, drift: { h: [.1, .26], p: .4 }, spray: [0xf0dcc0, 0xe0c09c] },
  costa: { kind: 'manto', col: [0xdccb9e, 0xd0bc8a, 0xb09668], road: .18, side: .6, off: .3, ruts: .3, drift: { h: [.08, .2], p: .3 } },
  rio: { kind: 'sueltos', col: [0xf2c230, 0xe85a9a, 0x40c8d8], road: .5, side: .9, off: .25 },
  sidney: { kind: 'sueltos', col: [0x9a6ae0, 0xb48af0, 0x7a50c8], road: .45, side: .95, off: .6 },
  muralla: { kind: 'sueltos', col: [0xf8b8cc, 0xfcd8e4, 0xe890b0], road: .36, side: .95, off: .8 },
};
for (const c of CIRCUITS) { c.env = ENV[c.id]; c.cover = COVER[c.id]; }
export const CIRCUIT_BY_ID = Object.fromEntries(CIRCUITS.map(c => [c.id, c]));
export const TRACK = Object.fromEntries(CIRCUITS.map(c => [c.id, makeTrack(c)]));
