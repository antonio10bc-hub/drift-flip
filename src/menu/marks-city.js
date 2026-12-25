// Drift Flip · maqueta de la CIUDAD en el menú del globo (la llama src/menu/marks.js): la cuadrícula de verdad en miniatura, el doble de grande
// que la de un circuito. Cada celda de 80 m mide 1,9 y las alturas van exageradas (,035 por metro); girada 180° (no en espejo) para que el
// mar del puerto quede delante. Parque con su half pipe y el gran bicho; Chongqing con sus rascacielos singulares, el barrio Hongyadong
// y los drones encima; urbanización Jardín; polígono con la grúa imán; puerto con grúas, faro, canal, ballena y el megacarguero;
// y por encima la barra infinita, el monorraíl con su tren y el dirigible.
import * as THREE from 'three';
import { TAU } from '../core/math.js';

const mixC = (a, b, t) => { const r = (a >> 16 & 255) + ((b >> 16 & 255) - (a >> 16 & 255)) * t, g = (a >> 8 & 255) + ((b >> 8 & 255) - (a >> 8 & 255)) * t, c = (a & 255) + ((b & 255) - (a & 255)) * t; return (r << 16) | (g << 8) | c; };
// torres genéricas: la paleta de su barrio, como en la ciudad (BARRIO en src/city/city-chongqing.js)
const GEN = { oeste: [0xdc9a78, 0xecd6ae, 0xe0a8a0, 0xd6d0c4], mar: [0xe6eeee, 0x86b4d6, 0xd6e8e2, 0xc8d5e0], norte: [0xbcb2de, 0x8e9cd2, 0xdcb6d2, 0xc2c9d2], este: [0xb0d4b8, 0xdcdcba, 0xe8dcc2, 0xc0d2d6] };
const genOf = (cx, cz) => GEN[cz * 80 < -100 ? 'mar' : cz * 80 > 100 ? 'norte' : cx < 0 ? 'oeste' : 'este'];
const NEON = [0xff3ab8, 0x3ad8ff, 0xf2c230, 0xff5a3a, 0x8a5aff, 0x5aff8a];
const BOXC = [0xd83a3a, 0x3a7ad8, 0xf2c230, 0x3ab85a, 0xe8823a, 0xe8e8e8, 0x2a9a9a];
const HY = new Set(['-2,3', '-3,3', '-3,2', '-2,2']);   // barrio Hongyadong (la pagoda en [-2,2])

// m: grupo de la maqueta · devuelve su tamaño para el holograma (radio y alturas, en unidades de maqueta)
export function cityModel(m, { bx, dyn, bake, BOX, glow, anim, acc }) {
  let seed = 23; const R = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; }, rr = (a, b) => a + R() * (b - a), pk = a => a[R() * a.length | 0];
  const tb = (g, w, h, d, c, x, y, z, ry = 0) => bx(g, w, h, d, c, x, y, z, ry);   // con tinta
  const fl = (g, w, h, d, c, x, y, z, ry = 0) => bx(g, w, h, d, c, x, y, z, ry, false);   // sin tinta
  const gl = (g, w, h, d, c, x, y, z, ry = 0) => bx(g, w, h, d, c, x, y, z, ry, false, glow(c));
  const grp = (x, y, z, ry = 0, rz = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.set(0, ry, rz, 'YXZ'); m.add(o); return o; };
  const CS = 1.9, G = .06, LOT = CS * .64, WZ = CS * 3;   // celda · suelo de las manzanas · manzana (sin los 14 m de calle) · orilla del puerto (z = -280 m)
  const at = (xm, zm) => [-xm / 80 * CS, -(zm / 80 + .5) * CS];
  const zoneOf = (cx, cz) => cz <= -4 ? 'mar' : cz === -3 ? 'puerto' : Math.abs(cx) <= 1 && Math.abs(cz) <= 1 ? 'parque' : cx >= 2 && cz >= 2 ? 'poligono'
    : cx >= 2 && cz >= -1 && cz <= 0 ? 'jardin' : HY.has(cx + ',' + cz) ? 'hongyadong' : 'centro';
  const LOTC = { parque: 0x62b052, centro: 0x9a9ca4, jardin: 0x6cc05a, poligono: 0xb0a07c, hongyadong: 0x4a3c3c };

  // ---------- la isla: columnas como las de los circuitos, en cuadrado redondeado para que quepa la cuadrícula ----------
  const C = CS / 4, k0 = 3.1, nz = (x, z) => Math.sin(x * 1.7 + k0) * Math.cos(z * 1.3 - k0 * .7) + .5 * Math.sin(x * 3.1 - z * 2.3 + k0 * 1.9);
  const XC = CS * 3.5, ZN = -CS * 4;   // borde de la ciudad: ±6,65 de lado y -7,6 al norte
  for (let i = -20; i <= 19; i++) for (let j = -20; j <= 19; j++) {
    const x = (i + .5) * C, z = (j + .5) * C, a = Math.atan2(z, x), d = Math.pow(x ** 4 + z ** 4, .25);
    const Rn = 9.1 + .22 * Math.sin(a * 3 + k0) + .16 * Math.sin(a * 5 - k0 * 2) + .1 * Math.sin(a * 9 + k0);
    if (d > Rn) continue;
    const e = d / Rn, n = nz(x, z), wet = z > WZ, city = !wet && Math.abs(x) < XC && z > ZN;
    let tY = 0, tc;
    if (wet) { tY = -.1; tc = z < WZ + C * 1.2 && !city && Math.abs(x) > XC ? 0xf0e4bc : e > .95 ? mixC(0x3a98c8, 0xffffff, .3) : 0x3a98c8; }
    else if (city) tc = 0x4e525c;   // calles
    else {   // borde natural: playa al sur, colinas escalonadas al norte (los montes de Chongqing) y árboles a los lados
      tc = z > WZ - C * 1.5 ? 0xe8d8a0 : n > .6 ? 0x84c068 : n < -.6 ? 0x5e9e4a : 0x76b85c;
      if (z < ZN && e < .97) {
        const hh = Math.max(1, Math.round((.5 + .5 * Math.sin(x * 1.1 + k0) + .3 * n) * (1 - e) * 22));
        for (let k = 0; k < hh; k++) fl(m, C, .2, C, k === hh - 1 ? (hh > 4 ? 0x9a9488 : 0x5e9e4a) : 0x4f8a42, x, .1 + k * .2, z);
      } else if (z < WZ - C * 1.5 && e < .94 && Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758.5 % 1) < .35) {
        fl(m, .06, .16, .06, 0x6a4a30, x, .08, z); tb(m, .26, .24, .26, pk([0x3f8f3a, 0x4f9a4a, 0x2f7f3f]), x, .26, z);
      }
    }
    fl(m, C, .36, C, tc, x, tY - .18, z);
    const sd = .7 + (1 - e) * .35 + n * .1;   // subsuelo
    fl(m, C, sd, C, e > .9 && n > 0 ? 0x5e4c3a : 0x6e5a44, x, tY - .36 - sd / 2, z);
    const rd = .4 + (1 - e * e) * 3.4 + (n + 1) * .35, cw = C * (e > .85 ? .8 : 1);   // roca: más honda en el centro
    fl(m, cw, rd, cw, n > .3 ? 0x46444e : 0x3c3a44, x, tY - .36 - sd - rd / 2, z);
    if (e > .55 && e < .8 && (n * 7.3 % 1 + 1) % 1 < .1) fl(m, .14, .5, .14, 0x3c3a44, x, tY - .36 - sd - rd - .2, z);   // goteos de roca
    if (!wet && e > .9 && Math.abs(Math.sin(a * 6 + k0)) > .99) gl(m, .18, .18, .18, acc, x, tY - .5, z);   // luces en el canto
  }

  // ---------- piezas ----------
  const tree = (x, z, c = pk([0x3f8f3a, 0x4f9a4a, 0x2f7f3f]), s = 1) => { fl(m, .05 * s, .16 * s, .05 * s, 0x6a4a30, x, G + .08 * s, z); tb(m, .22 * s, .2 * s, .22 * s, c, x, G + .26 * s, z); };
  const face = (x, z, w, d, f, o = .015) => [[x, z + d / 2 + o, w, 0], [x, z - d / 2 - o, w, 0], [x + w / 2 + o, z, d, 1], [x - w / 2 - o, z, d, 1]][f];
  const panel = (x, z, w, d, y, h, c, f = R() * 4 | 0) => { const [px, pz, ww, side] = face(x, z, w, d, f); gl(m, side ? .03 : ww * .8, h, side ? ww * .8 : .03, c, px, y, pz); };   // pantalla LED en una cara
  function tower(x, z, w, d, h, c, { win = 0x34465e, led = 0, y0 = G } = {}) {
    tb(m, w, h, d, c, x, y0 + h / 2, z);
    for (let y = .24; y < h - .12; y += .24) fl(m, w + .025, .06, d + .025, win, x, y0 + y, z);
    fl(m, w * .55, .1, d * .5, mixC(c, 0, .3), x, y0 + h + .05, z);   // maquinaria en la azotea
    if (led) panel(x, z, w, d, y0 + h * rr(.45, .7), h * rr(.25, .4), led);
  }
  function cnTower(x, z, w, d, h, led = 0) {   // torre negra de Hongyadong: soportales rojo y oro, bandas rojas, ventanas cálidas y corona de pagoda
    tb(m, w, h, d, 0x2c2a2e, x, G + h / 2, z);
    fl(m, w + .06, .16, d + .06, 0xb8302a, x, G + .08, z); fl(m, w + .07, .025, d + .07, 0xd8a838, x, G + .17, z);
    for (let y = .3; y < h - .2; y += .42) { fl(m, w + .025, .05, d + .025, 0xe8a860, x, G + y, z); fl(m, w + .025, .05, d + .025, 0xc8342a, x, G + y + .15, z); }
    fl(m, w + .12, .05, d + .12, 0xc8342a, x, G + h + .02, z); tb(m, w * .6, .14, d * .6, 0x2c2a2e, x, G + h + .11, z); fl(m, w * .75, .04, d * .75, 0xd8a838, x, G + h + .2, z);
    if (led) panel(x, z, w, d, G + h * .6, h * .32, led); else gl(m, .05, h * .35, .05, pk([0xff3030, 0xff3ab8, 0xf2c230]), x + w / 2 + .03, G + h * .55, z);   // rótulo de neón
  }
  const oct = (x, y, z, r, h, c, mk = tb) => { mk(m, r * 2, h, r * 2, c, x, y, z); mk(m, r * 2, h, r * 2, c, x, y, z, Math.PI / 4); };   // «cilindro» de ocho caras

  const P = {   // piezas únicas por celda [x,z de la ciudad]
    // parque: el half pipe en el centro y una pieza clásica en cada celda
    '0,0'(X, Z) { fl(m, 1.1, .05, .8, 0xd8d4cc, X, G + .02, Z); for (const s of [-1, 1]) { tb(m, .16, .46, .8, 0xe0dcd4, X + s * .52, G + .23, Z); tb(m, .12, .26, .8, 0xd0ccc4, X + s * .38, G + .13, Z); fl(m, .04, .04, .84, 0x8a8a90, X + s * .6, G + .48, Z); } },
    '1,1'(X, Z) { for (let k = 0; k < 22; k++) { const a = k / 22 * TAU; fl(grp(X + Math.cos(a) * .42, G + .46 + Math.sin(a) * .42, Z, 0, a), .07, .14, .3, 0xff8a30, 0, 0, 0); } tb(m, .5, .08, .4, 0xd8d0c0, X, G + .04, Z + .45); },   // el aro
    '1,0'(X, Z) { for (let k = 0; k < 3; k++) tb(m, 1 - k * .3, .14, 1 - k * .3, k % 2 ? 0xc8bfae : 0xd8cfc0, X, G + .07 + k * .14, Z); gl(m, .5, .04, .04, 0xf2c230, X, G + .48, Z); },   // pirámide
    '0,1'(X, Z) { for (let k = 0; k < 6; k++) fl(m, .5, .14 * (k + 1), .16, 0xe8e2d4, X, G + .07 * (k + 1), Z - .45 + k * .16); tb(m, .5, .9, .2, 0xc8c0b0, X, G + .45, Z + .5); fl(m, .54, .04, .24, 0xff8a30, X, G + .92, Z + .5); },   // mega rampa
    '-1,0'(X, Z) { for (const s of [-1, 1]) tb(m, .14, .7, .14, 0x3a4a6a, X + s * .45, G + .35, Z); gl(m, 1.04, .12, .14, 0x3ad8ff, X, G + .74, Z); },   // arco
    '-1,1'(X, Z) { for (let k = 0; k < 4; k++) fl(m, .9, .1 * (k + 1), .2, 0xd8d0c0, X, G + .05 * (k + 1), Z - .3 + k * .2); for (const s of [-1, 1]) gl(m, .04, .04, .8, 0xf2c230, X + s * .3, G + .34, Z); },   // escalera con barras
    '-1,-1'(X, Z) { for (const s of [-1, 0, 1]) { gl(m, .04, .04, 1, 0xf2c230, X + s * .3, G + .2, Z); for (const t of [-1, 1]) fl(m, .03, .18, .03, 0x5a5e66, X + s * .3, G + .09, Z + t * .4); } },   // barras
    '0,-1'(X, Z) { for (const s of [-1, 1]) { const g = grp(X, G + .1, Z + s * .4, 0); tb(g, .7, .2, .4, 0xd8d0c0, 0, 0, 0); } fl(m, .7, .02, .3, 0x3a3a3a, X, G, Z); },   // hueco
    '1,-1'(X, Z) { for (let k = 0; k < 3; k++) tb(m, .9 - k * .25, .14 * (k + 1), .9 - k * .25, 0xd8d0c0, X - k * .1, G + .07 * (k + 1), Z - k * .1); },   // terrazas
    // Chongqing: rascacielos singulares (ninguno más alto que la Apex)
    '0,2'(X, Z) {   // Apex: helipuerto a 108 m, corona a ~130 m y el ascensor imán
      tb(m, 1, .3, 1, 0x5a6a80, X, G + .15, Z); tb(m, .7, 3.5, .7, 0x4a6a9a, X, G + .3 + 1.75, Z);
      for (let y = .6; y < 3.7; y += .3) fl(m, .72, .05, .72, 0x9ad0f0, X, G + y, Z);
      fl(m, .9, .05, .9, 0x3a3a46, X, G + 3.82, Z); gl(m, .3, .055, .06, 0xf2c230, X, G + 3.84, Z); gl(m, .06, .055, .3, 0xf2c230, X, G + 3.84, Z);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) fl(m, .05, .7, .05, 0xd8a838, X + sx * .38, G + 4.2, Z + sz * .38);
      gl(m, .84, .05, .84, 0xf2c230, X, G + 4.55, Z); gl(m, .07, 3.5, .07, 0xf2c230, X + .37, G + 2.05, Z + .2);
    },
    '-3,0'(X, Z) {   // Torre X, 98 m: riostras blancas en X
      const w = .78, h = 3.43, sh = h / 3, dl = Math.hypot(w, sh), an = Math.atan2(w, sh);
      tower(X, Z, w, w, h, 0x6e7e94);
      for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const [px, pz, , side] = face(X, Z, w, w, f, .03); fl(grp(px, G + sh * (k + .5), pz, side ? Math.PI / 2 : 0, s * an), .05, dl, .05, 0xf4f4f0, 0, 0, 0); }
    },
    '-3,-2'(X, Z) {   // torre inclinada, 84 m, tejado de cristal en gradas
      for (let k = 0; k < 6; k++) { const w = .8 - k * .05, x = X - .2 + k * .07; tb(m, w, .45, .7, k > 3 ? 0x9ad0ec : 0x8c9aac, x, G + k * .45 + .225, Z); fl(m, w + .02, .05, .72, 0x34465e, x, G + k * .45 + .28, Z); }
      for (let j = 0; j < 3; j++) fl(m, .5 - j * .14, .08, .6, 0xb8e4f8, X + .15 + j * .05, G + 2.74 + j * .08, Z);
      tb(m, .4, .2, .6, 0xc8c0b0, X - .45, G + .1, Z);   // terraza baja con su rampa de cristal
    },
    '1,3'(X, Z) {   // torre escalonada, 90 m, dos antenas rojas
      let y = G; for (const [w, h] of [[.86, 1.2], [.66, 1], [.48, .95]]) { tower(X, Z, w, w, h, 0xb4bcc8, { y0: y }); y += h; }
      for (const s of [-1, 1]) { fl(m, .04, .5, .04, 0xd83a3a, X + s * .12, y + .25, Z); gl(m, .07, .07, .07, 0xff3030, X + s * .12, y + .52, Z); }
    },
    '0,-2'(X, Z) {   // art déco, 92 m, hueco rojo escalonado
      let y = G; for (const [w, h] of [[.86, 1.6], [.7, 1], [.5, .35], [.34, .27]]) { tb(m, w, h, w, 0xd8c8a8, X, y + h / 2, Z); for (const s of [-1, 1]) fl(m, .14, h, .03, 0xc8342a, X, y + h / 2, Z + s * w / 2); y += h; }
      for (let yy = G + .3; yy < y - .3; yy += .26) fl(m, .72, .05, .72, 0x4a4a5a, X, yy, Z);
      gl(m, .05, .35, .05, 0xf2c230, X, y + .17, Z);
    },
    '2,1'(X, Z) {   // torres gemelas, 80 y 64 m, pasarela alta y helipuerto
      tower(X - .3, Z, .48, .5, 2.8, 0x7a90b0); tower(X + .3, Z, .48, .5, 2.24, 0x7a90b0);
      tb(m, .14, .12, .26, 0xc0c8d0, X, G + 1.9, Z); fl(m, .14, .08, .3, 0xc0c8d0, X, G + .55, Z);
      fl(m, .4, .03, .4, 0x3a6a4a, X + .3, G + 2.35, Z); gl(m, .2, .035, .04, 0xf2c230, X + .3, G + 2.37, Z);
    },
    '1,-2'(X, Z) {   // torre giratoria
      tb(m, .8, .5, .8, 0x8a94a8, X, G + .25, Z);
      const g = dyn(m, X, G + .5, Z); tb(g, .62, 2.2, .62, 0xd8d0c0, 0, 1.1, 0); for (let y = .2; y < 2.1; y += .24) fl(g, .64, .06, .64, 0x34465e, 0, y, 0);
      gl(g, .05, 2.1, .05, 0xff3ab8, .32, 1.1, .32); gl(g, .05, 2.1, .05, 0x3ad8ff, -.32, 1.1, -.32); tb(g, .4, .2, .4, 0xff3ab8, 0, 2.3, 0);
      bake(g, { geo: BOX }); anim.push(t => { g.rotation.y = t * .5; });
    },
    '-2,-1'(X, Z) {   // barrio pinball: setas de neón, flippers y casitas de colores
      for (const [dx, dz, c] of [[-.3, -.25, 0xff3ab8], [.25, -.3, 0x3ad8ff], [0, .05, 0xf2c230], [-.25, .35, 0x5aff8a], [.32, .3, 0x8a5aff]]) { oct(X + dx, G + .08, Z + dz, .1, .16, c, gl); fl(m, .12, .03, .12, 0xffffff, X + dx, G + .17, Z + dz); }
      for (const s of [-1, 1]) tb(m, .34, .06, .08, 0xf2c230, X + s * .2, G + .03, Z + .58, s * .4);
      for (const [dx, dz] of [[-.55, -.55], [.55, -.55], [-.55, .55]]) tower(X + dx, Z + dz, .26, .26, rr(.5, .8), pk([0xff8ac8, 0x8ad8ff, 0xffe08a, 0xb08aff]));
    },
    '-2,2'(X, Z) {   // la pagoda negra y roja, 90 m: la protagonista del barrio
      const n = 6, th = 3.15 / n;
      for (let k = 0; k < n; k++) { const w = .82 - k * .06, y = G + k * th; tb(m, w, th - .06, w, 0x2a2628, X, y + (th - .06) / 2, Z); fl(m, w + .2, .05, w + .2, 0xc8342a, X, y + th - .05, Z); fl(m, w + .22, .02, w + .22, 0xd8a838, X, y + th - .02, Z); fl(m, w + .02, .05, w + .02, 0xe8a860, X, y + th * .45, Z); }
      tb(m, .44, .2, .44, 0xc8342a, X, G + 3.25, Z); fl(m, .24, .12, .24, 0xd8a838, X, G + 3.41, Z); gl(m, .05, .4, .05, 0xf2c230, X, G + 3.67, Z);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) gl(m, .08, .11, .08, 0xff3030, X + sx * .55, G + .3, Z + sz * .55);   // farolillos
    },
  };
  const HYCELL = (X, Z) => {   // el resto del barrio: hileras de torres negras pegadas (54-66 m), pasarelas entre ellas y pantallas LED
    for (const sz of [-1, 1]) for (const sx of [-1, 0, 1]) cnTower(X + sx * .4, Z + sz * .3, .36, .5, rr(1.9, 2.3), R() < .3 ? pk(NEON) : 0);
    for (const sx of [-1, 0, 1]) fl(m, .2, .06, .14, 0xc8342a, X + sx * .4, G + rr(.7, 1.6), Z);
  };
  const JARDIN = {   // urbanización Jardín: torres con jardineras (apiladas y retorcidas con cerezos), dos genéricas y una piscina
    apilada(x, z, h) { const n = Math.round(h / .42); for (let k = 0; k < n; k++) { const ox = k % 2 ? .05 : -.05, oz = (k % 3 - 1) * .04, y = G + k * .42; tb(m, .46, .36, .46, 0xe8e2d4, x + ox, y + .18, z + oz); fl(m, .52, .06, .52, 0x4a9a3a, x + ox, y + .39, z + oz); if (k % 2) fl(m, .1, .08, .1, 0xf4a8c8, x + ox + .2, y + .46, z + oz + .2); } },
    retorcida(x, z, h) { const n = Math.round(h / .3); for (let k = 0; k < n; k++) { const y = G + k * .3; tb(m, .4, .24, .4, 0xf0ece4, x, y + .12, z, k * .14); fl(m, .46, .05, .46, k % 3 ? 0x5aa84a : 0xf4a8c8, x, y + .27, z, k * .14); } },
  };
  const JCELL = { '3,-1': ['apilada', 3, 'retorcida', 2.6, 1], '2,-1': ['retorcida', 3, 'apilada', 2.5], '2,0': [null, 2.5, 'apilada', 2.4], '3,0': [null, 2.6, 'retorcida', 2.4] };
  const POLI = {
    '2,3'(X, Z) {   // fábrica de jarrones: nave con dientes de sierra
      tb(m, 1.1, .45, .9, 0xb8a080, X, G + .225, Z);
      for (let k = 0; k < 4; k++) fl(grp(X - .41 + k * .27, G + .52, Z, 0, .5), .26, .04, .9, 0x8a96a8, 0, 0, 0);
      for (let k = 0; k < 5; k++) tb(m, .08, .12, .08, pk([0x3a7ad8, 0xd83a3a, 0xf2c230, 0xe8e8e8]), X - .4 + k * .2, G + .06, Z + .56);
      oct(X + .4, G + .6, Z - .35, .07, 1.2, 0xa87060);
    },
    '2,2'(X, Z) {   // refinería: tanques y antorcha
      for (const [dx, dz, r, h] of [[-.3, -.3, .22, .5], [.3, -.3, .22, .5], [-.3, .3, .18, .7]]) { oct(X + dx, G + h / 2, Z + dz, r, h, 0xd8dce0); fl(m, r * 2.05, .06, r * 2.05, 0xd83a3a, X + dx, G + h * .7, Z + dz); }
      fl(m, .06, 1.3, .06, 0x6a6a74, X + .35, G + .65, Z + .35); gl(m, .1, .16, .1, 0xff8a30, X + .35, G + 1.36, Z + .35);
    },
    '3,2'(X, Z) {   // fundición: nave oscura con dos chimeneas y puentes de tuberías hacia la refinería
      tb(m, 1, .6, .8, 0x4a5260, X, G + .3, Z);
      for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) fl(m, .16, .3, .16, k % 2 ? 0xf4f4f0 : 0xd83a3a, X + s * .3, G + .75 + k * .3, Z - .2); gl(m, .12, .06, .12, 0xff8a30, X + s * .3, G + 2.6, Z - .2); }
      for (const dz of [-.15, 0, .15]) fl(m, CS - LOT * .3, .05, .05, 0x8a8a90, X + CS / 2, G + .5, Z + dz);
    },
    '3,3'(X, Z) {   // grúa imán: torre amarilla y pluma que gira con el imán colgando; chatarra debajo
      tb(m, .2, 2.2, .2, 0xf2c230, X, G + 1.1, Z);
      const j = dyn(m, X, G + 2.2, Z); tb(j, 1.7, .12, .12, 0xf2c230, .5, 0, 0); tb(j, .3, .2, .2, 0x4a4e5c, -.4, 0, 0); fl(j, .02, .7, .02, 0x3a3a3a, 1.25, -.4, 0);
      tb(j, .26, .08, .26, 0x3a3a46, 1.25, -.78, 0); bake(j, { geo: BOX }); anim.push(t => { j.rotation.y = Math.sin(t * .35) * 1.3; });
      for (let k = 0; k < 6; k++) tb(m, .22, .1, .14, pk(BOXC), X + rr(-.5, .5), G + .05 + (k % 2) * .1, Z + rr(-.5, .5), rr(0, 3));
    },
  };

  // ---------- manzanas ----------
  for (let cx = -3; cx <= 3; cx++) for (let cz = -3; cz <= 3; cz++) {
    const zn = zoneOf(cx, cz), [X, Z] = at(cx * 80, cz * 80), key = cx + ',' + cz;
    if (zn === 'puerto') continue;
    fl(m, LOT, .06, LOT, LOTC[zn], X, .03, Z);
    if (P[key]) P[key](X, Z);
    else if (zn === 'hongyadong') HYCELL(X, Z);
    else if (zn === 'poligono') POLI[key](X, Z);
    else if (zn === 'jardin') {
      const [a, ha, b, hb, pool] = JCELL[key];
      if (a) JARDIN[a](X - .3, Z - .3, ha); else tower(X - .3, Z - .3, .46, .46, ha, pk(genOf(cx, cz)));
      JARDIN[b](X + .3, Z + .3, hb);
      tree(X + .35, Z - .35, 0xf4a8c8); tree(X - .35, Z + .35, 0xf4a8c8);
      if (pool) fl(m, .3, .02, .2, 0x5ac8e8, X + .45, G + .01, Z - .1);
    } else if (zn === 'parque') { for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (R() < .7) tree(X + sx * .54, Z + sz * .54); }
    else for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {   // Chongqing genérico: cuatro torres por manzana (alguna con pantalla LED)
      if (R() < .1) { tree(X + sx * .3, Z + sz * .3); continue; }
      tower(X + sx * .3, Z + sz * .3, rr(.4, .52), rr(.4, .52), rr(1.3, 2.7), pk(genOf(cx, cz)), { led: R() < .35 ? pk(NEON) : 0 });
    }
  }
  // pasarelas rojas de Hongyadong sobre la calle z = 200 (a 18 y 38 m)
  { const [x, z] = at(-240, 200); for (const y of [.63, 1.33]) { fl(m, .34, .05, CS - LOT + .1, 0xc8342a, x, G + y, z); for (const s of [-1, 1]) gl(m, .03, .03, CS - LOT + .1, 0xf2c230, x + s * .16, G + y + .05, z); } }

  // ---------- puerto: explanada, canal con su puente levadizo, contenedores, tres grúas STS y el faro ----------
  { const z = at(0, -240)[1];
    fl(m, XC * 2, .06, CS, 0xa8aeb4, 0, .03, z); fl(m, XC * 2, .01, .04, 0xdcb848, 0, .065, z + .45); fl(m, XC * 2, .12, .08, 0xd8d8d0, 0, .02, WZ - .04);
    const [cx, cz0] = at(-40, -214), cz1 = at(0, -283)[1]; fl(m, .38, .02, cz1 - cz0, 0x3a98c8, cx, .065, (cz0 + cz1) / 2); tb(m, .5, .05, .2, 0xc8342a, cx, .12, z);
    for (let k = 0; k < 14; k++) { const x = -6 + k * .92; if (Math.abs(x - cx) < .4) continue; const n = 1 + (R() * 3 | 0); for (let h = 0; h < n; h++) tb(m, .4, .13, .16, pk(BOXC), x, G + .065 + h * .13, z - .35 + (k % 2) * .22); }
    for (const [x, c] of [[-3.2, 0x3a7ad8], [-.6, 0xf4f4f0], [2.6, 0xd83a3a]]) {
      for (const [sx, sz] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) fl(m, .06, 1.45, .06, c, x + sx * .25, G + .72, WZ - .6 + sz * .45);
      tb(m, .6, .12, .55, c, x, G + 1.45, WZ - .38); tb(m, .1, .08, 2.1, c, x, G + 1.6, WZ + .3); fl(m, .14, .14, .14, 0xf4f4f0, x, G + 1.38, WZ - .1);
    }
    const fx = -6.1, fz = WZ - .2; for (let k = 0; k < 6; k++) tb(m, .26 - k * .015, .2, .26 - k * .015, k % 2 ? 0xd83a4a : 0xf4f4ee, fx, G + .1 + k * .2, fz);
    tb(m, .28, .16, .28, 0x3a3a46, fx, G + 1.28, fz); gl(m, .18, .12, .18, 0xfff0a0, fx, G + 1.28, fz);
    const beam = dyn(m, fx, G + 1.28, fz); gl(beam, .9, .04, .04, 0xfff0a0, .5, 0, 0); bake(beam, { geo: BOX }); anim.push(t => { beam.rotation.y = t * 1.2; });
    for (const s of [-1, 1]) { const x = s * 6.15; tb(m, .7, .4, .9, 0xc8c0b0, x, G + .2, z); fl(m, .74, .04, .94, 0x8a96a8, x, G + .42, z); }   // almacenes de los extremos
  }
  // ---------- el megacarguero continuo de las cinco celdas del mar: popa con helipuerto, puente, bodegas con grúas, tuberías y proa ----------
  { const z = at(0, -325)[1];
    tb(m, 9.2, .45, 1, 0x2a3a5a, 0, .12, z); fl(m, 9.22, .08, 1.02, 0xb83a3a, 0, -.06, z); fl(m, 9.1, .03, .94, 0x8a6a5a, 0, .35, z);
    tb(m, .5, .42, .7, 0x2a3a5a, 4.82, .14, z); tb(m, .35, .4, .4, 0x2a3a5a, 5.2, .15, z);
    tb(m, .8, .7, .8, 0xf0f0ec, -3.85, .7, z); fl(m, .3, .1, 1.08, 0xf0f0ec, -3.6, 1.0, z); fl(m, .82, .05, .82, 0x34465e, -3.85, .85, z); tb(m, .22, .4, .26, 0xd83a3a, -3.4, .85, z);
    fl(m, .6, .03, .7, 0x3a6a4a, -4.4, .38, z); gl(m, .26, .035, .05, 0xf2c230, -4.4, .4, z);
    for (let x = -2.9; x < 1.6; x += .48) { const n = 1 + (R() * 3 | 0); for (let h = 0; h < n; h++) for (const s of [-1, 1]) tb(m, .42, .13, .36, pk(BOXC), x, .43 + h * .13, z + s * .2); }
    for (const x of [-1.7, .3]) { for (const s of [-1, 1]) fl(m, .06, .7, .06, 0xf2c230, x, .7, z + s * .5); tb(m, .1, .1, 1.1, 0xf2c230, x, 1.05, z); }
    for (const dz of [-.25, 0, .25]) fl(m, 1.8, .06, .06, 0x8a8a90, 2.7, .42, z + dz);
    tb(m, .6, .4, .94, 0xf0f0ec, 4.25, .55, z);
  }

  // ---------- lo que se mueve: caminos (cuadrados redondeados en metros, como ringPath de src/city/city.js) ----------
  const loop = (h, r, n = 5) => { const Q = []; for (const [cx, cz, a0] of [[h - r, h - r, 0], [-(h - r), h - r, Math.PI / 2], [-(h - r), -(h - r), Math.PI], [h - r, -(h - r), Math.PI * 1.5]]) for (let k = 0; k <= n; k++) { const a = a0 + k / n * Math.PI / 2; Q.push(at(cx + Math.cos(a) * r, cz + Math.sin(a) * r)); } return Q; };
  const path = Q => { const L = [0]; for (let i = 1; i <= Q.length; i++) { const [x, z] = Q[i - 1], [x2, z2] = Q[i % Q.length]; L.push(L[i - 1] + Math.hypot(x2 - x, z2 - z)); } return { Q, L, len: L[Q.length] }; };
  const along = (p, s, o, y) => {
    s = (s % p.len + p.len) % p.len; let i = 0; while (p.L[i + 1] < s) i++;
    const [x, z] = p.Q[i], [x2, z2] = p.Q[(i + 1) % p.Q.length], e = (s - p.L[i]) / (p.L[i + 1] - p.L[i] || 1);
    o.position.set(x + (x2 - x) * e, y, z + (z2 - z) * e); o.rotation.y = Math.atan2(x2 - x, z2 - z);
  };
  const segs = (Q, f) => { for (let i = 0; i < Q.length; i++) { const [x, z] = Q[i], [x2, z2] = Q[(i + 1) % Q.length]; f((x + x2) / 2, (z + z2) / 2, Math.hypot(x2 - x, z2 - z), Math.atan2(x2 - x, z2 - z), i / Q.length); } };

  // barra infinita: anillo amarillo en el cielo sobre la calle exterior (±200 m, a 34 m con su ondulación)
  segs(loop(200, 24, 6), (x, z, l, ry, u) => gl(m, .08, .08, l + .06, 0xf2c230, x, G + 1.45 + .12 * Math.sin(u * TAU * 6), z, ry));
  // monorraíl: viga sobre las calles de ±127 m con pilares, y el tren amarillo y cian
  const MONO = loop(127, 12, 3), mono = path(MONO);
  segs(MONO, (x, z, l, ry) => fl(m, .08, .05, l + .04, 0x3a3a46, x, G + .34, z, ry));
  for (let s = .3; s < mono.len; s += .9) { const o = new THREE.Object3D(); along(mono, s, o, 0); fl(m, .05, .32, .05, 0x5a5e66, o.position.x, G + .16, o.position.z); }
  const train = []; for (let k = 0; k < 3; k++) { const c = dyn(m); tb(c, .1, .1, .3, 0xf2c230, 0, 0, 0); gl(c, .11, .03, .31, 0x38e8ff, 0, .02, 0); bake(c, { geo: BOX }); train.push(c); }
  // el coche (con su estela) por la calle exterior y dos coches del tráfico por la de ±120 m, en sentido contrario
  const outer = path(loop(200, 30)), inner = path(loop(120, 14));
  const car = dyn(m); tb(car, .16, .1, .28, acc, 0, .05, 0); fl(car, .12, .07, .14, 0x2a3a5a, 0, .13, -.02); bake(car, { geo: BOX });
  const trail = []; for (let k = 0; k < 4; k++) { const tr = dyn(m); gl(tr, .12 - k * .02, .05, .12 - k * .02, acc, 0, .03, 0); bake(tr, { geo: BOX }); trail.push(tr); }
  const traffic = [0xf4f4f0, 0xd83a3a].map(c => { const o = dyn(m); tb(o, .14, .09, .24, c, 0, .045, 0); bake(o, { geo: BOX }); return o; });
  // el gran bicho: estegosaurio que da vueltas por las calles del parque, alrededor del half pipe
  const bug = path(loop(40, 10)), boss = dyn(m), bb = dyn(boss);
  tb(bb, .2, .18, .46, 0x5a9a4a, 0, .2, 0); tb(bb, .12, .1, .14, 0x5a9a4a, 0, .17, .3); fl(bb, .06, .06, .26, 0x4a8a3a, 0, .2, -.34);
  for (let k = 0; k < 4; k++) fl(bb, .03, .1 + (k % 2) * .03, .08, 0xe8823a, 0, .33, -.15 + k * .1);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) fl(bb, .05, .12, .05, 0x4a8a3a, sx * .08, .06, sz * .15);
  bake(bb, { geo: BOX });
  // la ballena del canal entre el muelle y el carguero, que va y viene y sopla
  const wz = at(0, -296)[1], whale = dyn(m, 0, 0, wz), wb = dyn(whale);
  tb(wb, .24, .16, .7, 0x3a5a8a, 0, 0, 0); tb(wb, .2, .14, .2, 0x3a5a8a, 0, .02, .4); fl(wb, .2, .03, .6, 0xe8eef4, 0, -.08, .05); fl(wb, .34, .03, .1, 0x3a5a8a, 0, .06, -.4);
  bake(wb, { geo: BOX }); const spout = dyn(whale); gl(spout, .06, .25, .06, 0xe8f4ff, 0, .25, .3); bake(spout, { geo: BOX });
  // el dirigible
  const blimp = dyn(m), bl = dyn(blimp); tb(bl, .3, .28, .9, 0xf4f4e8, 0, 0, 0); fl(bl, .24, .34, .7, 0xf4f4e8, 0, 0, 0); fl(bl, .02, .2, .14, 0xd83a3a, 0, .12, -.45); fl(bl, .2, .02, .14, 0xd83a3a, 0, 0, -.45); fl(bl, .1, .07, .2, 0x3a3a46, 0, -.18, 0); gl(bl, .31, .06, .4, 0xff3ab8, 0, 0, .1); bake(bl, { geo: BOX });
  // drones sobre la esquina del barrio: un dragón de luces que ondula (en el juego, solo de noche)
  const [dx0, dz0] = at(-240, 240), drn = dyn(m, dx0, 5, dz0); drn.scale.setScalar(1.5);   // una figura enorme, como en el juego
  const dot = (x, y, c, z = 0) => gl(drn, .1, .1, .1, c, x, y, z);
  for (let k = 0; k < 26; k++) {   // cuerpo: onda gruesa que se afila hacia la cola, rojo con el lomo y el vientre de oro
    const x = -1.3 + k * .1, y = .32 * Math.sin(k / 25 * TAU * 1.1), th = Math.max(2, Math.round(5 - k / 25 * 3.4));
    for (let r = 0; r < th; r++) dot(x, y + (r - (th - 1) / 2) * .1, r === 0 || r === th - 1 ? 0xf2c230 : 0xff4030);
    if (k % 3 === 1 && k < 23) dot(x, y + (th + 1) / 2 * .1, 0xf2c230);   // cresta
    if (k === 5 || k === 15) for (const d of [1, 2]) dot(x + d * .04, y - (th + 1) / 2 * .1 - (d - 1) * .1, 0xff8a30);   // patas
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) dot(1.3 + i * .1, -.15 + j * .1, j === 2 && i === 2 ? 0xffffff : j === 0 && i > 1 ? 0xf2c230 : 0xff4030);   // cabeza con su ojo
  for (const [x, y] of [[1.35, .3], [1.3, .4], [1.25, .5], [1.6, -.2], [1.7, -.25], [1.8, -.3], [1.7, .1], [1.8, .1]]) dot(x, y, 0xf2c230);   // cuernos, barba y hocico
  for (let k = 0; k < 30; k++) gl(drn, .05, .05, .05, 0xfff4e0, rr(-1.6, 2), rr(-.8, .9), rr(-.1, .1));   // drones sueltos
  bake(drn, { geo: BOX });

  anim.push(t => {
    for (let k = 0; k < 3; k++) along(mono, t * .9 - k * .34, train[k], G + .43);
    const s = t * 1.1; along(outer, s, car, G);
    for (let k = 0; k < trail.length; k++) along(outer, s - (k + 1) * .17, trail[k], G);
    traffic.forEach((o, k) => { along(inner, -t * .6 + k * inner.len / 2, o, G); o.rotation.y += Math.PI; });
    along(bug, t * .22, boss, G); bb.position.y = Math.abs(Math.sin(t * 5)) * .03; bb.rotation.z = Math.sin(t * 5) * .05;
    const wp = t * .12 % 2, wd = wp < 1 ? 1 : -1, wx = (wp < 1 ? wp : 2 - wp) * 8 - 4, ws = Math.sin(t * 1.3);
    whale.position.set(wx * .95, -.1 + ws * .06, wz); whale.rotation.y = wd > 0 ? Math.PI / 2 : -Math.PI / 2; spout.visible = ws > .55; spout.scale.y = .6 + ws * .5;
    blimp.position.set(Math.cos(t * .15) * 3.6, 3.4 + Math.sin(t * .5) * .12, -.95 + Math.sin(t * .15) * 3.6); blimp.rotation.y = -t * .15;
    drn.position.y = 5 + Math.sin(t * .8) * .1; drn.rotation.y = -t * .25 + DRN_YAW;
  });
  return { R: 9.1, BOT: -6.2, TOP: 6.8 };
}
const DRN_YAW = 0;   // los drones miran siempre a la cámara: anula el giro lento del holograma (src/menu/holo.js)
