// Drift Flip · estilos de luz (LOOKS): hora, clima, cielo y color de cada uno, y los focos del estudio.
import * as THREE from 'three';

export const INK = 0x0f0f1b;
export const RAIL = 0xf2c230;

export const V3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
export const F = v => ({ value: v });

const LOOK0 = {
  sat: 1.06, vig2: 0, con: .18, lift: 0, bloom: .07, inkA: .85, inkW: 1, sh: [.9, .92, 1.06], hi: [1.03, 1.01, .98], wet: 0, rain: 0, inkFar: 1, win: 0,
  sun: [0xfff6e8, 2.2, -60, 120, 80], rim: [0x9ab8ff, .45], hemi: [0xe6eeff, 0x5a4aa8, 1.25], fog: [0xbfe6f4, 150, 700], grad: [120, 195, 255],
  sky: [[.75, .9, .96], [.35, .72, .94], [.11, .31, .77], [1, .96, .8], [1, .85, .5]], sunDir: [-.45, .38, .8],
  head: [0xfff0d0, 0], lamp: 0,
  night: 0, cloud: .42, storm: 0, haze: .05, fogAmt: 0, cityGlow: [.6, .75, .9], moonDir: [.35, .52, -.78], flash: 0,
  gloss: 0, bow: 0,   // gloss: brillo del suelo sin estar mojado (no toca el agarre) · bow: arcoíris
  fl: [0, 0, 0, 0],   // huella del clima en el suelo (src/render/floor.js): rocío, calor, sol bajo, arena
};
const skyOf = (h, m, t, s) => [h, m, t, s, s];

export const LOOKS = [
  ['CICLO DINÁMICO', { dynamic: true }],
  ['ACTUAL', { night: 0, cloud: .42, storm: 0, haze: .05, fogAmt: 0, cityGlow: [.6, .75, .9] }],
  ['PASTEL DE MAÑANA', { grad: [160, 210, 255], hemi: [0xfff0f6, 0x9a8ad0, 1.6], sun: [0xfff0e0, 1.8, -60, 120, 80], lift: .08, sat: .85, con: 0, sh: [.98, .96, 1.06], hi: [1.04, 1, 1], inkA: .55,
    fog: [0xf4e2ec, 90, 520], sky: skyOf([.96, .88, .92], [.72, .8, .96], [.5, .62, .92], [1, .95, .85]),
    night: .05, cloud: .52, storm: 0, haze: .1, fogAmt: .08, cityGlow: [.98, .78, .86], gloss: .13, fl: [1, 0, 0, 0] }],
  ['MEDIODÍA DURO', { grad: [95, 95, 255], sun: [0xfffaf0, 2.6, 10, 220, 25], sunDir: [-.1, .95, .25], sh: [.74, .84, 1.26], hi: [1.04, 1.02, .97], hemi: [0xdde8ff, 0x2a3a90, .9], rim: [0x9ab8ff, .2],
    inkW: 2, inkA: 1, con: .28, sat: 1.1, sky: skyOf([.8, .92, 1], [.4, .7, 1], [.12, .35, .9], [1, 1, .95]),
    night: 0, cloud: .22, storm: 0, haze: .04, fogAmt: 0, cityGlow: [.7, .85, 1], fl: [0, 1, 0, 0] }],
  ['CALIMA', { sun: [0xfff0dc, 2.15, -20, 200, 30], sunDir: [-.15, .85, .3], hemi: [0xffe8cc, 0xb08050, .95], rim: [0xffd8a0, .3], fog: [0xd8b888, 110, 560], sat: .95, con: .15, lift: .04,
    sh: [1.02, .95, .88], hi: [1.06, 1.02, .94], bloom: .08, grad: [150, 215, 255], sky: skyOf([.9, .8, .62], [.86, .84, .76], [.6, .68, .78], [1, 1, .96]),
    night: 0, cloud: .35, storm: 0, haze: .85, fogAmt: .18, cityGlow: [.95, .78, .5], fl: [0, .5, 0, 1] }],
  ['NIEBLA ESPESA', { fog: [0xb8bcc0, 14, 175], head: [0xfff2c0, 1.6], lamp: .8, sat: .62, con: .08, lift: .06, bloom: .2, inkA: .4, inkFar: .3, rim: [0xffffff, .1], sun: [0xf0f0f0, 1.0, -60, 120, 80], hemi: [0xdde0e4, 0x8a8c90, 1.6],
    sh: [1, 1, 1.02], hi: [1, 1, 1], sky: skyOf([.72, .74, .75], [.72, .74, .75], [.66, .68, .7], [.78, .79, .8]),
    night: .18, cloud: .92, storm: .25, haze: .1, fogAmt: .92, cityGlow: [.72, .74, .76], gloss: .26 }],
  ['GOLDEN HOUR', { sun: [0xffb070, 2.6, -140, 35, 40], rim: [0x8a70ff, .9], hemi: [0xffd8b0, 0x7a4a98, 1.15], fog: [0xf0b890, 120, 600], head: [0xffeccc, .7], lamp: .45, sh: [.88, .84, 1.08], hi: [1.08, 1.0, .9], sat: 1.12, bloom: .12,
    sky: skyOf([.98, .72, .52], [.82, .62, .72], [.32, .3, .62], [1, .78, .45]), sunDir: [-.85, .12, .5],
    night: .18, cloud: .58, storm: 0, haze: .25, fogAmt: .05, cityGlow: [1, .58, .35], fl: [0, 0, 1, 0], moonDir: [.68, .22, -.68] }],
  ['HORA AZUL', { sun: [0x7080e0, 1.1, -140, 30, 40], rim: [0xff7050, .65], hemi: [0x7080d8, 0x2a2468, 1.55], fog: [0x2a3270, 100, 560], sat: 1.12, con: .28, lift: .03, bloom: .35, win: 1, sh: [.82, .88, 1.2], hi: [1.08, 1, .95],
    head: [0xf4f2ff, 2.2], lamp: 1,
    sky: skyOf([.38, .36, .7], [.16, .18, .5], [.04, .05, .22], [.9, .8, .9]), sunDir: [-.85, .04, .5],
    gloss: .26, night: .72, cloud: .48, storm: 0, haze: 0, fogAmt: .05, cityGlow: [.55, .36, .78], moonDir: [.45, .34, -.82] }],
  ['NOCHE NEÓN', { sun: [0x8a80d0, .8, 60, 120, -40], rim: [0xff40c0, .8], hemi: [0x6a6aa8, 0x2c2448, 1.6], fog: [0x1c1a34, 80, 520], head: [0xe8eeff, 2.5], lamp: 1, lift: .02, sat: 1.25, bloom: .45, con: .2, sh: [.86, .85, 1.1], hi: [1.08, 1, .96], vig2: .17, win: 1,
    sky: skyOf([.16, .13, .26], [.06, .05, .15], [.01, .01, .05], [.9, .92, 1]), sunDir: [.3, .5, -.8],
    night: 1.0, cloud: .32, storm: 0, haze: 0, fogAmt: .04, gloss: .42, cityGlow: [.62, .22, .68], moonDir: [.3, .5, -.8] }],
  ['NOCTURNO LLUVIA', { sun: [0x8090c0, .7, 60, 120, -40], rim: [0xffb060, .7], hemi: [0x5a6c90, 0x242838, 1.55], fog: [0x2a3646, 70, 440], head: [0xffe8c0, 2.5], lamp: 1, lift: .02, sat: .95, con: .22, bloom: .4, wet: 1, rain: 1, win: 1,
    sh: [.8, .88, 1.12], hi: [1.1, 1, .88], vig2: .12, sky: skyOf([.22, .28, .36], [.12, .16, .22], [.04, .05, .08], [.5, .55, .6]), sunDir: [.3, .5, -.8],
    night: 1.0, cloud: .95, storm: .95, haze: 0, fogAmt: .3, cityGlow: [.35, .42, .58], moonDir: [.3, .5, -.8] }],
].map(([n, o]) => [n, { ...LOOK0, ...o }]);

// lluvia de tarde: solo sale en el ciclo dinámico (no es un estilo de la lista)
export const DAY_RAIN = { ...LOOK0, sun: [0xd8e4f0, 1.25, -60, 120, 80], rim: [0x9ab8e0, .35], hemi: [0xc8d6e6, 0x5a5a88, 1.45], fog: [0x9fb2c2, 70, 460], head: [0xfff0d0, 1.1], lamp: .5, sat: .98, con: .16, lift: .02, bloom: .22, wet: 1, rain: .85,
  sh: [.86, .92, 1.1], hi: [1.02, 1.02, 1], sky: skyOf([.66, .74, .8], [.48, .57, .66], [.34, .42, .53], [.86, .9, .94]), night: .1, cloud: .9, storm: .5, fogAmt: .22, cityGlow: [.6, .68, .76] };

// focos del estudio del modo foto (setStudio); la luz principal la coloca game.js según la cámara
export const STUDIO_LOOK = { sun: [0xfff8f0, 2.3, -60, 120, 80], rim: [0xe4ecff, .9], hemi: [0xf4f6ff, 0x9698b4, 1.5], grad: [140, 205, 255], fog: [0xffffff, 1e5, 2e5], head: [0xfff0d0, 0],
  sat: 1.08, con: .14, lift: 0, bloom: .07, sh: [.96, .96, 1.03], hi: [1.02, 1.01, 1], inkA: .85, inkW: 1, inkFar: 1, vig2: 0, wet: 0, rain: 0, gloss: 0, storm: 0, fogAmt: 0, haze: 0, flash: 0, bow: 0, fl: [0, 0, 0, 0] };

export const NLOOK = LOOKS.length;
export const DEF_LOOK = 0;
export const OLD_NAMES = { PASTEL: 'PASTEL DE MAÑANA', 'CLÁSICO': 'ACTUAL' };
export const OLD_IDX = ['PASTEL', 'CLÁSICO', 'GOUACHE', 'GOLDEN HOUR', 'SYNTHWAVE', 'NOCHE NEÓN', 'MANGA', 'RISO'];
