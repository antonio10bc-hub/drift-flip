// Coche voxel modular: cada módulo tiene variantes intercambiables en caliente (taller con la tecla G).
// Coordenadas del coche: +z = morro, x = lateral, y = altura (las ruedas tocan el suelo en y = 0).
import * as THREE from 'three';
import { bake, disposeBaked } from './bake.js?v=1';

const DK = 0x1c1e2b, GL = 0x26305a, CY = 0x8ad8f0, MET = 0x5e5a64, CARB = 0x2c2c36, W = 0xf4f4ec;

// Pintura = capa de color que leen todos los módulos (m = principal, d = sombra, a = acento del vinilo)
const PAINTS = {
  naranja: { m: 0xf07a1c, d: 0xc85a14, a: W },
  rojo:    { m: 0xd83a4a, d: 0xa02434, a: W },
  azul:    { m: 0x3a6ad8, d: 0x2a4aa8, a: 0xe8c870 },
  blanco:  { m: 0xe8ecdc, d: 0xb8bcb0, a: 0xd83a4a },
  negro:   { m: 0x34343e, d: 0x24242c, a: 0xe8c870 },
  lima:    { m: 0x9ad83a, d: 0x6aa82a, a: DK },
  rosa:    { m: 0xf08ab8, d: 0xc86a98, a: W },
};

// Cada variante: (g, P, put, c) -> añade piezas al grupo g. put(w,h,d,color,x,y,z,hull,mat). c = config actual.
// Las que definen puntas de alerón o salidas de escape devuelven esos puntos.
const MODULES = {
  cuerpo: { label: 'CUERPO', v: {
    serie: (g, P, put) => { put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.86, .24, 1.1, P.m, 0, .88, -1.6); mirrors(put, .98); },
    ancho: (g, P, put) => {
      put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.86, .24, 1.1, P.m, 0, .88, -1.6); mirrors(put, .98);
      for (const z of [1.4, -1.4]) for (const s of [1, -1]) { put(.16, .34, 1.06, P.m, s * 1.02, .62, z); put(.18, .06, 1.1, DK, s * 1.03, .44, z); }
    },
    shooting: (g, P, put) => {   // shooting brake: trasera alargada y cuadrada
      put(1.9, .42, 4.4, P.m, 0, .56, 0); put(1.86, .5, 1.3, P.m, 0, 1.0, -1.5); put(1.5, .3, .9, GL, 0, 1.12, -1.3); mirrors(put, .98);
    },
  } },
  capo: { label: 'CAPÓ', v: {
    serie: (g, P, put) => { put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8); },
    toma: (g, P, put) => { put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8); put(.7, .2, .6, P.d, 0, 1.04, 1.25); put(.5, .1, .06, DK, 0, 1.06, 1.56, false); },
    carbono: (g, P, put) => { put(1.82, .2, 1.5, CARB, 0, .86, 1.35); put(1.5, .14, .9, CARB, 0, .98, .8); for (const x of [-.45, .45]) for (let i = 0; i < 3; i++) put(.36, .03, .08, DK, x, .97, 1.1 + i * .18, false); },
  } },
  techo: { label: 'TECHO', v: {
    coupe: (g, P, put) => { put(1.62, .46, 1.9, GL, 0, 1.0, -.4); put(1.4, .1, .5, CY, 0, 1.1, .45, false); put(1.48, .14, 1.3, P.m, 0, 1.3, -.5); },
    targa: (g, P, put) => { put(1.62, .46, 1.9, GL, 0, 1.0, -.4); put(1.4, .1, .5, CY, 0, 1.1, .45, false); put(1.48, .14, .6, DK, 0, 1.3, -.15); put(1.48, .16, .5, P.m, 0, 1.3, -.88); },
    descapotable: (g, P, put) => {
      put(1.6, .32, .12, GL, 0, 1.05, .4); put(1.3, .06, .08, CY, 0, 1.12, .47, false);
      for (const s of [1, -1]) { put(.5, .14, .5, DK, s * .4, .84, -.5); put(.5, .5, .14, DK, s * .4, 1.02, -.78); }
      put(1.5, .1, .1, MET, 0, 1.32, -.95); for (const s of [1, -1]) put(.1, .42, .1, MET, s * .7, 1.1, -.95);
    },
  } },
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
  } },
  paraD: { label: 'PARACHOQUES DEL.', v: {
    serie: (g, P, put) => { put(1.98, .14, .32, DK, 0, .34, 2.14); },
    splitter: (g, P, put) => { put(1.98, .14, .32, DK, 0, .38, 2.14); put(2.14, .05, .5, CARB, 0, .26, 2.26); for (const s of [1, -1]) put(.3, .05, .22, CARB, s * .92, .5, 2.18); },
    bullbar: (g, P, put) => { put(1.98, .14, .32, DK, 0, .34, 2.14); put(1.6, .08, .08, MET, 0, .56, 2.42); put(1.6, .08, .08, MET, 0, .34, 2.42); for (const x of [-.5, 0, .5]) put(.08, .3, .08, MET, x, .45, 2.42, false); for (const s of [1, -1]) put(.08, .08, .26, MET, s * .7, .45, 2.3, false); },
  } },
  paraT: { label: 'PARACHOQUES TRAS.', v: {
    serie: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); },
    difusor: (g, P, put) => { put(1.98, .16, .3, DK, 0, .44, -2.16); put(1.6, .06, .4, CARB, 0, .3, -2.2); for (const x of [-.6, -.2, .2, .6]) put(.05, .16, .4, CARB, x, .32, -2.2, false); },
    gancho: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); put(.14, .14, .3, 0xd83a4a, .62, .36, -2.4); put(.14, .06, .1, 0xd83a4a, .62, .26, -2.5, false); },
  } },
  escape: { label: 'ESCAPE', v: {
    doble: (g, P, put) => { put(.2, .2, .12, MET, .45, .42, -2.26); put(.2, .2, .12, MET, -.45, .42, -2.26); return { ex: [[.45, .42, -2.4], [-.45, .42, -2.4]] }; },
    central: (g, P, put) => { put(.4, .26, .14, MET, 0, .38, -2.28); put(.28, .16, .02, DK, 0, .38, -2.36, false); return { ex: [[.1, .38, -2.44], [-.1, .38, -2.44]] }; },
    cuadruple: (g, P, put) => { for (const x of [.62, .38, -.38, -.62]) put(.16, .16, .12, MET, x, .4, -2.26); return { ex: [[.5, .4, -2.4], [-.5, .4, -2.4]] }; },
    lateral: (g, P, put) => { for (const s of [1, -1]) { put(.12, .16, .5, MET, s * 1.02, .36, .3); put(.1, .1, .04, DK, s * 1.02, .36, .04, false); } return { ex: [[1.05, .36, 0], [-1.05, .36, 0]] }; },
  } },
  faldones: { label: 'FALDONES', v: {
    serie: (g, P, put) => { put(1.96, .12, 2.5, DK, 0, .36, 0); },
    aero: (g, P, put) => { put(2.08, .1, 2.5, CARB, 0, .3, 0); for (const s of [1, -1]) put(.04, .04, 2.3, P.a, s * 1.05, .36, 0, false); },
    ninguno: (g, P, put) => { put(1.7, .1, 2.5, DK, 0, .32, 0, false); },
  } },
  ruedas: { label: 'RUEDAS', wheel: true, v: {
    serie: (g, P, put) => { put(.34, .72, .72, 0x24242e, 0, 0, 0); put(.36, .38, .38, 0xb8bcc8, 0, 0, 0, false); put(.37, .1, .5, 0x8a8e9a, 0, 0, 0, false); },
    radios: (g, P, put) => { put(.34, .72, .72, 0x24242e, 0, 0, 0); put(.36, .46, .46, 0xe8c870, 0, 0, 0, false); put(.37, .08, .44, DK, 0, 0, 0, false); put(.37, .44, .08, DK, 0, 0, 0, false); put(.38, .12, .12, 0xe8c870, 0, 0, 0, false); },
    plato: (g, P, put) => { put(.34, .72, .72, 0x24242e, 0, 0, 0); put(.36, .52, .52, W, 0, 0, 0, false); put(.37, .4, .4, DK, 0, 0, 0, false); put(.38, .14, .14, P.m, 0, 0, 0, false); },
    neon: (g, P, put) => { put(.34, .72, .72, 0x24242e, 0, 0, 0); put(.36, .4, .4, 0, 0, 0, 0, false, glowM(CY)); put(.37, .26, .26, DK, 0, 0, 0, false); },
  } },
  pintura: { label: 'PINTURA', paint: true, v: Object.fromEntries(Object.keys(PAINTS).map(k => [k, null])) },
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
      const F = [0xffe070, 0xff8a20, 0xd83a4a];
      for (const s of [1, -1]) for (let i = 0; i < 5; i++) put(.04, .1, .9 - i * .14, F[i % 3], s * .96, .48 + i * .08, 1.6 - i * .2 - (.9 - i * .14) / 2, false);
    },
  } },
};

// ---------- variantes extra (ampliación del taller) ----------
const GOLD = 0xe8c870, RED = 0xd83a4a;
Object.assign(PAINTS, {
  amarillo: { m: 0xf2c230, d: 0xc89a20, a: DK },
  morado:   { m: 0x8a4ad8, d: 0x6a34a8, a: 0xf2c230 },
  cian:     { m: 0x4ac8e8, d: 0x2a98b8, a: DK },
  oro:      { m: 0xd8a83a, d: 0xa87a2a, a: DK },
  plata:    { m: 0xb8bcc8, d: 0x8a8e9a, a: RED },
  camuflaje:{ m: 0x6a7a4a, d: 0x4a5a34, a: 0x9a8a5a },
});
MODULES.pintura.v = Object.fromEntries(Object.keys(PAINTS).map(k => [k, null]));
Object.assign(MODULES.cuerpo.v, {
  muscle: (g, P, put) => { put(1.96, .5, 4.4, P.m, 0, .6, 0); put(1.9, .2, 1.1, P.m, 0, .94, -1.6); put(1.98, .06, 4.3, P.d, 0, .78, 0, false); mirrors(put, 1.02); },
  rally: (g, P, put) => {
    put(1.9, .42, 4.4, P.m, 0, .62, 0); put(1.86, .24, 1.1, P.m, 0, .94, -1.6); mirrors(put, 1.04);
    for (const z of [1.4, -1.4]) for (const s of [1, -1]) put(.12, .2, 1.0, DK, s * 1.0, .76, z);
    for (const s of [1, -1]) put(.36, .3, .04, RED, s * .88, .28, -1.92, false);   // faldillas
  },
  cuna: (g, P, put) => {   // cuña ochentera: morro escalonado muy bajo
    put(1.9, .36, 4.4, P.m, 0, .53, 0); put(1.86, .14, 1.5, P.m, 0, .78, 1.2); put(1.86, .3, 1.4, P.m, 0, .86, -1.5); put(1.92, .05, 4.3, DK, 0, .6, 0, false); mirrors(put, .96);
  },
});
Object.assign(MODULES.capo.v, {
  rejilla: (g, P, put) => { put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8); for (let i = 0; i < 5; i++) put(1.1, .03, .08, DK, 0, .97, .85 + i * .2, false); },
  compresor: (g, P, put) => {
    put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8);
    put(.6, .3, .7, MET, 0, 1.1, 1.0); put(.5, .2, .3, DK, 0, 1.34, 1.05); put(.4, .06, .2, GOLD, 0, 1.46, 1.05, false);
  },
  pintado: (g, P, put) => { put(1.82, .2, 1.5, P.m, 0, .86, 1.35); put(1.5, .14, .9, P.d, 0, .98, .8); put(1.1, .02, 1.3, P.a, 0, .97, 1.35, false); put(.9, .02, .8, P.a, 0, 1.06, .8, false); },
});
Object.assign(MODULES.techo.v, {
  ventilado: (g, P, put) => { put(1.62, .46, 1.9, GL, 0, 1.0, -.4); put(1.4, .1, .5, CY, 0, 1.1, .45, false); put(1.48, .14, 1.3, P.m, 0, 1.3, -.5); put(.5, .14, .5, P.d, 0, 1.42, -.2); put(.36, .08, .04, DK, 0, 1.43, .06, false); },
  baca: (g, P, put) => {   // portaequipajes con caja
    put(1.62, .46, 1.9, GL, 0, 1.0, -.4); put(1.4, .1, .5, CY, 0, 1.1, .45, false); put(1.48, .14, 1.3, P.m, 0, 1.3, -.5);
    for (const s of [1, -1]) put(.06, .06, 1.4, MET, s * .66, 1.42, -.5, false); for (const z of [-1.0, 0]) put(1.4, .06, .06, MET, 0, 1.42, z, false);
    put(1.0, .26, .9, DK, 0, 1.58, -.5);
  },
  burbuja: (g, P, put) => { put(1.62, .46, 1.9, GL, 0, 1.0, -.4); put(1.4, .1, .5, CY, 0, 1.1, .45, false); put(1.48, .1, 1.3, P.m, 0, 1.28, -.5); for (const s of [1, -1]) put(.6, .1, 1.1, P.m, s * .38, 1.36, -.5); },
});
Object.assign(MODULES.aleron.v, {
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
});
Object.assign(MODULES.paraD.v, {
  labio: (g, P, put) => { put(1.98, .14, .32, DK, 0, .38, 2.14); put(2.0, .06, .34, P.a, 0, .28, 2.2); },
  faros: (g, P, put) => { put(1.98, .14, .32, DK, 0, .34, 2.14); put(1.5, .06, .06, MET, 0, .52, 2.36, false); for (const x of [-.54, -.18, .18, .54]) { put(.28, .24, .1, DK, x, .62, 2.38); put(.2, .16, .02, 0, x, .62, 2.44, false, glowM(0xfff6c0)); } },
  tubo: (g, P, put) => { put(1.98, .14, .32, DK, 0, .34, 2.14); put(1.8, .1, .1, MET, 0, .38, 2.36); for (const s of [1, -1]) put(.1, .1, .3, MET, s * .86, .38, 2.24, false); },
});
Object.assign(MODULES.paraT.v, {
  tubo: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); put(1.8, .1, .1, MET, 0, .36, -2.38); for (const s of [1, -1]) put(.1, .1, .3, MET, s * .86, .36, -2.26, false); },
  ancho: (g, P, put) => { put(2.1, .22, .34, P.d, 0, .38, -2.16); for (const s of [1, -1]) put(.3, .1, .04, RED, s * .8, .44, -2.34, false); },
  rejilla: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); put(1.4, .14, .04, CARB, 0, .58, -2.22, false); for (const x of [-.5, -.25, 0, .25, .5]) put(.04, .14, .05, MET, x, .58, -2.23, false); },
});
Object.assign(MODULES.escape.v, {
  zoomies: (g, P, put) => { for (const s of [1, -1]) for (const z of [.8, .55]) { put(.12, .4, .12, MET, s * 1.0, .72, z); put(.1, .04, .1, DK, s * 1.0, .93, z, false); } return { ex: [[1.0, .98, .7], [-1.0, .98, .7]] }; },
  ovalado: (g, P, put) => { put(.56, .3, .16, MET, .5, .38, -2.28); put(.42, .18, .02, DK, .5, .38, -2.37, false); return { ex: [[.55, .38, -2.44], [.45, .38, -2.44]] }; },
  rally: (g, P, put) => { put(.18, .18, .4, MET, -.7, .3, -2.3); put(.2, .2, .06, GOLD, -.7, .3, -2.52, false); return { ex: [[-.66, .3, -2.58], [-.74, .3, -2.58]] }; },
});
Object.assign(MODULES.faldones.v, {
  neon: (g, P, put) => { put(1.7, .1, 2.5, DK, 0, .32, 0, false); for (const s of [1, -1]) put(.06, .04, 2.6, 0, s * .9, .24, 0, false, glowM(CY)); put(1.6, .04, .06, 0, 0, .24, 1.3, false, glowM(CY)); },
  tubos: (g, P, put) => { put(1.96, .12, 2.5, DK, 0, .36, 0); for (const s of [1, -1]) { put(.1, .1, 1.8, MET, s * 1.08, .42, 0); for (const z of [-.7, .7]) put(.12, .06, .06, MET, s * 1.03, .42, z, false); } },
  bicolor: (g, P, put) => { put(1.96, .12, 2.5, P.d, 0, .36, 0); for (const s of [1, -1]) put(.03, .06, 3.9, P.a, s * .97, .46, 0, false); },
});
Object.assign(MODULES.ruedas.v, {
  blanca: (g, P, put) => { put(.34, .72, .72, 0x24242e, 0, 0, 0); put(.35, .58, .58, W, 0, 0, 0, false); put(.36, .5, .5, 0x24242e, 0, 0, 0, false); put(.37, .3, .3, 0xb8bcc8, 0, 0, 0, false); },
  tapacubos: (g, P, put) => { put(.34, .72, .72, 0x24242e, 0, 0, 0); put(.36, .5, .5, P.m, 0, 0, 0, false); put(.37, .16, .16, P.a, 0, 0, 0, false); },
  malla: (g, P, put) => { put(.34, .72, .72, 0x24242e, 0, 0, 0); put(.36, .48, .48, 0xb8bcc8, 0, 0, 0, false); for (const a of [-.12, 0, .12]) { put(.37, .44, .04, 0x6a6e7a, 0, 0, a, false); put(.37, .04, .44, 0x6a6e7a, 0, a, 0, false); } },
  tacos: (g, P, put) => { put(.4, .76, .76, 0x24242e, 0, 0, 0); for (const [y, z] of [[.36, 0], [-.36, 0], [0, .36], [0, -.36], [.26, .26], [-.26, .26], [.26, -.26], [-.26, -.26]]) put(.42, .1, .1, 0x34343e, 0, y, z, false); put(.42, .3, .3, GOLD, 0, 0, 0, false); },
});
Object.assign(MODULES.vinilo.v, {
  cuadros: (g, P, put) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) put(.28, .02, .24, (i + j) % 4 === 1 ? DK : W, -.42 + j * .28, .97, .75 + i * .24, false); },
  rayo: (g, P, put) => { for (const s of [1, -1]) { const x = s * .96; put(.04, .08, 1.1, P.a, x, .7, .9, false); put(.04, .08, .7, P.a, x, .56, .1, false); put(.04, .08, 1.0, P.a, x, .7, -.7, false); put(.04, .2, .08, P.a, x, .63, .35, false); put(.04, .2, .08, P.a, x, .63, -.2, false); } },
  bicolor: (g, P, put) => { for (const s of [1, -1]) put(.03, .2, 4.2, P.d, s * .96, .44, 0, false); put(1.84, .03, .2, P.d, 0, .98, -.5, false); },
  patrocinio: (g, P, put) => { for (const s of [1, -1]) { put(.04, .14, .9, W, s * .96, .66, .9, false); put(.05, .06, .6, RED, s * .97, .66, .9, false); put(.04, .12, .5, 0x3a6ad8, s * .96, .5, -1.1, false); } put(.6, .02, .3, W, 0, 1.38, -.9, false); },
});
const ORDER = ['cuerpo', 'capo', 'techo', 'aleron', 'paraD', 'paraT', 'escape', 'faldones', 'ruedas', 'pintura', 'vinilo'];
const DEFAULT = Object.fromEntries(ORDER.map(k => [k, Object.keys(MODULES[k].v)[0]]));
function mirrors(put, y) { put(.16, .1, .14, DK, .98, y - .06, .3); put(.16, .1, .14, DK, -.98, y - .06, .3); }
const glowCache = new Map(); function glowM(c) { let m = glowCache.get(c); if (!m) glowCache.set(c, m = new THREE.MeshBasicMaterial({ color: c })); return m; }

// part(g, w, h, d, color, x, y, z, hull, mat) viene de game.js (material toon + contorno de tinta)
export function makeCar(part, opt = {}) {   // opt.cfg: config fija; opt.persist === false: no guarda (miniaturas)
  const car = new THREE.Group();
  const tilt = new THREE.Group(); tilt.position.y = .7; tilt.rotation.order = 'YXZ'; car.add(tilt);
  const inner = new THREE.Group(); inner.position.y = -.7; tilt.add(inner);
  const body = new THREE.Group(); inner.add(body);
  const mods = new THREE.Group(); body.add(mods);
  const tailM = new THREE.MeshBasicMaterial({ color: 0x9a1a28 });
  const headM = new THREE.MeshBasicMaterial({ color: 0xfff2b0 });   // faros: el estilo (hora del día) los apaga o los enciende
  const marker = () => { const o = new THREE.Object3D(); body.add(o); return o; };
  const tipL = marker(), tipR = marker(), exL = marker(), exR = marker();
  const wheels = [];
  for (const [x, z] of [[.88, 1.4], [-.88, 1.4], [.88, -1.4], [-.88, -1.4]]) {
    const piv = new THREE.Group(); piv.position.set(x, .36, z); inner.add(piv);
    const sp = new THREE.Group(); piv.add(sp);
    wheels.push({ piv, sp, front: z > 0 });
  }
  let cfg = { ...DEFAULT };
  if (opt.cfg) { for (const k of ORDER) if (opt.cfg[k] in MODULES[k].v) cfg[k] = opt.cfg[k]; } else
  try { const s = JSON.parse(localStorage.getItem('driftflip.car') || '{}'); for (const k in s) if (MODULES[k]?.v && s[k] in MODULES[k].v) cfg[k] = s[k]; } catch {}

  let baked = [];
  function build() {
    disposeBaked(baked); baked = [];   // libera las mallas fusionadas del montaje anterior (si no, cada cambio de pieza deja geometría en la GPU)
    mods.clear(); for (const w of wheels) w.sp.clear();
    const P = PAINTS[cfg.pintura];
    const put = (w, h, d, c, x, y, z, hull = true, m) => part(mods, w, h, d, c, x, y, z, hull, m);
    const pts = {};
    for (const k of ORDER) {
      const M = MODULES[k], f = M.v[cfg[k]];
      if (M.paint || !f) continue;
      if (M.wheel) { for (const w of wheels) f(w.sp, P, (a, b, cc, col, x, y, z, hull = true, m) => part(w.sp, a, b, cc, col, x, y, z, hull, m), cfg); continue; }
      Object.assign(pts, f(mods, P, put, cfg) || {});
    }
    // luces fijas del chasis
    put(.5, .14, .1, 0, .58, .74, 2.2, false, headM).userData.dyn = true; put(.5, .14, .1, 0, -.58, .74, 2.2, false, headM).userData.dyn = true;
    put(1.7, .14, .08, 0, 0, .8, -2.21, false, tailM).userData.dyn = true;   // luz de freno: cambia de color, no se fusiona
    tipL.position.set(...pts.tips[0]); tipR.position.set(...pts.tips[1]);
    exL.position.set(...pts.ex[0]); exR.position.set(...pts.ex[1]);
    // ~150 cajas sueltas → unas pocas mallas: carrocería (mods) y cada rueda (gira por separado)
    baked.push(...bake(mods)); for (const w of wheels) baked.push(...bake(w.sp));
    if (opt.persist !== false) try { localStorage.setItem('driftflip.car', JSON.stringify(cfg)); } catch {}
  }
  function cycle(k, dir) { const ks = Object.keys(MODULES[k].v); cfg[k] = ks[(ks.indexOf(cfg[k]) + dir + ks.length) % ks.length]; build(); }
  build();
  return { car, tilt, inner, body, wheels, tailM, headM, tipL, tipR, exL, exR, dispose() { disposeBaked(baked); baked = []; tailM.dispose(); headM.dispose(); }, get cfg() { return cfg; }, cycle, set(k, v) { cfg[k] = v; build(); }, load(o) { for (const k of ORDER) if (o && o[k] in MODULES[k].v) cfg[k] = o[k]; build(); }, random() { for (const k of ORDER) { const ks = Object.keys(MODULES[k].v); cfg[k] = ks[Math.random() * ks.length | 0]; } build(); }, build };
}

// ---------- taller: panel con ◀ ▶ por módulo (tecla G lo abre/cierra) ----------
export function makeGarage(C, snap, look) {   // snap(cfg) -> dataURL con la miniatura del coche; look: { name, step(dir) } estilo visual del juego
  const el = document.createElement('div');
  el.id = 'garage'; el.className = 'hud box'; el.hidden = true;
  el.style.cssText = 'left:max(16px,env(safe-area-inset-left,0px));top:50%;transform:translateY(-50%);pointer-events:auto;font-size:11px;line-height:1.4;padding:10px 12px;max-height:80vh;overflow:auto';
  const css = document.createElement('style');
  css.textContent = `#garage h2{font:400 16px var(--font);color:var(--pink);margin:0 0 8px}#garage .r{display:grid;grid-template-columns:auto 22px 104px 22px;align-items:center;gap:4px;margin:2px 0}
#garage .k{color:var(--cyan);padding-right:8px}#garage .v{text-align:center;color:var(--yellow)}#garage button{font:400 11px var(--font);background:var(--ink);color:var(--txt);border:2px solid #3a3a52;cursor:pointer;padding:2px 0}
#garage button:hover{border-color:var(--yellow)}#garage .rnd{width:100%;margin-top:8px;padding:5px}#garage p{margin:8px 0 0;font-size:9px;color:#a8acb8}
#garage h3{font:400 12px var(--font);color:var(--cyan);margin:12px 0 6px}#garage .sv{display:flex;gap:4px}#garage input{flex:1;min-width:0;font:400 11px var(--font);background:#1c1c2c;color:var(--txt);border:2px solid #3a3a52;padding:3px 6px}
#garage input:focus{outline:none;border-color:var(--yellow)}#garage .sv button{padding:2px 8px}#garage .pr{display:grid;grid-template-columns:1fr 26px;gap:4px;margin-top:4px}#garage .pr button:first-child{text-align:left;padding:3px 6px;color:var(--yellow)}`;
  document.head.append(css); document.body.append(el);
  // combinaciones guardadas (en este navegador)
  let presets = []; try { presets = JSON.parse(localStorage.getItem('driftflip.presets') || '[]'); } catch {}
  const savePresets = () => { try { localStorage.setItem('driftflip.presets', JSON.stringify(presets)); } catch {} };
  let auto = true; try { auto = localStorage.getItem('driftflip.autorot') !== '0'; } catch {}
  Object.defineProperty(el, 'auto', { get: () => auto });
  const toggleAuto = () => { auto = !auto; try { localStorage.setItem('driftflip.autorot', auto ? '1' : '0'); } catch {} };
  const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const render = () => {
    el.innerHTML = '<h2>TALLER <small style="font-size:9px;color:#a8acb8">v8</small></h2>' + ORDER.map((k, i) => `<div class="r"><span class="k">${i < 10 ? (i + 1) % 10 + ' ' : ''}${MODULES[k].label}</span><button data-k="${k}" data-d="-1">◀</button><span class="v">${C.cfg[k].toUpperCase()}</span><button data-k="${k}" data-d="1">▶</button></div>`).join('')
      + (look ? `<div class="r"><span class="k">ESTILO</span><button data-look="-1">◀</button><span class="v">${look.name}</span><button data-look="1">▶</button></div>` : '')
      + '<button class="rnd" data-r="1">ALEATORIO</button>'
      + `<button class="rnd" data-auto="1">GIRO AUTOMÁTICO: ${auto ? 'SÍ' : 'NO'} (R)</button>`
      + `<button class="rnd mc" data-sub="1">MIS COCHES (${presets.length}) ${sub.hidden ? '▸' : '◂'}</button>`
      + '<p>G CERRAR · 1-0 CAMBIAN PIEZA<br>ARRASTRA PARA GIRAR · RUEDA ZOOM<br>W/S/A/D/ESPACIO/Q/E PARA PROBAR</p>';
  };
  // ---- submenú MIS COCHES: tarjetas con miniatura; clic para ponértelo, otro clic para quitarlo ----
  const sub = document.createElement('div'); sub.id = 'mycars'; sub.className = 'hud box'; sub.hidden = true;
  sub.style.cssText = 'right:max(16px,env(safe-area-inset-right,0px));top:50%;transform:translateY(-50%);pointer-events:auto;font-size:11px;padding:10px 12px;width:min(520px,calc(100vw - 32px));max-height:80vh;overflow:auto';
  document.body.append(sub);
  css.textContent += `#mycars h2{font:400 16px var(--font);color:var(--pink);margin:0 0 8px;display:flex;justify-content:space-between;align-items:center}#mycars button{font:400 11px var(--font);background:var(--ink);color:var(--txt);border:2px solid #3a3a52;cursor:pointer;padding:3px 8px}
#mycars button:hover{border-color:var(--yellow)}#mycars .sv{display:flex;gap:4px;margin-bottom:10px}#mycars input{flex:1;min-width:0;font:400 11px var(--font);background:#1c1c2c;color:var(--txt);border:2px solid #3a3a52;padding:3px 6px}#mycars input:focus{outline:none;border-color:var(--yellow)}
#mycars .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}#mycars .c{position:relative;border:3px solid #3a3a52;background:#1c1c2c;cursor:pointer;padding:0}#mycars .c:hover{border-color:var(--cyan)}#mycars .c.on{border-color:var(--yellow);box-shadow:0 0 0 2px var(--yellow)}
#mycars .c img{display:block;width:100%;aspect-ratio:8/5;image-rendering:pixelated}#mycars .c span{display:block;padding:4px 6px;text-align:left;color:var(--yellow);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mycars .c.on span:after{content:' ✓';color:var(--cyan)}
#mycars .c .x{position:absolute;top:4px;right:4px;padding:0 5px;border-width:2px}#mycars p{margin:8px 0 0;font-size:9px;color:#a8acb8}#mycars .mc{width:auto}`;
  const thumbs = new Map(), thumb = cfg => { const k = JSON.stringify(cfg); if (!thumbs.has(k)) thumbs.set(k, snap ? snap(cfg) : ''); return thumbs.get(k); };
  let sel = null, prevCfg = null;   // tarjeta puesta y coche que llevabas antes de elegirla
  const same = (a, b) => ORDER.every(k => a[k] === b[k]);
  const renderSub = () => {
    if (sel !== null && (!presets[sel] || !same(presets[sel].cfg, C.cfg))) sel = null;
    if (sel === null) { const i = presets.findIndex(p => same(p.cfg, C.cfg)); if (i >= 0) sel = i; }
    sub.innerHTML = '<h2>MIS COCHES <button data-close="1">✕</button></h2>'
      + '<div class="sv"><input id="gname" maxlength="18" placeholder="NOMBRE DEL COCHE ACTUAL" autocomplete="off"><button data-save="1">GUARDAR</button></div>'
      + (presets.length ? '<div class="g">' + presets.map((p, i) => `<div class="c${i === sel ? ' on' : ''}" data-pick="${i}"><img alt="" src="${thumb(p.cfg)}"><span>${esc(p.name)}</span><button class="x" data-del="${i}" title="Borrar">✕</button></div>`).join('') + '</div>'
        : '<p>AÚN NO HAS GUARDADO NINGUNO: MONTA UN COCHE Y PULSA GUARDAR</p>')
      + '<p>CLIC EN UN COCHE PARA PONÉRTELO · OTRO CLIC PARA QUITARLO</p>';
  };
  sub.addEventListener('click', e => {
    const t = e.target, d = (t.closest('button') || t.closest('[data-pick]') || {}).dataset; if (!d) return;
    if (d.close) { sub.hidden = true; render(); return; }
    if (d.save) { save(); return; }
    if (d.del) { const i = +d.del; presets.splice(i, 1); savePresets(); if (sel === i) sel = null; else if (sel > i) sel--; }
    else if (d.pick !== undefined) {
      const i = +d.pick;
      if (sel !== null && !(presets[sel] && same(presets[sel].cfg, C.cfg))) sel = null;   // lo has retocado: ya no cuenta como puesto
      if (sel === i) { C.load(prevCfg || DEFAULT); sel = null; prevCfg = null; }   // deseleccionar: vuelves al coche que llevabas
      else { if (sel === null) prevCfg = { ...C.cfg }; C.load(presets[i].cfg); sel = i; }
    }
    renderSub(); render();
  });
  sub.addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') return; e.stopPropagation(); if (e.key === 'Enter') save(); if (e.key === 'Escape') e.target.blur(); });
  sub.addEventListener('keyup', e => { if (e.target.tagName === 'INPUT') e.stopPropagation(); });
  const save = () => {
    const inp = sub.querySelector('#gname'), name = (inp.value.trim() || 'COCHE ' + (presets.length + 1)).toUpperCase();
    const i = presets.findIndex(p => p.name === name), item = { name, cfg: { ...C.cfg } };
    if (i >= 0) presets[i] = item; else presets.push(item); savePresets(); sel = i >= 0 ? i : presets.length - 1; prevCfg = null; renderSub(); render();
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.look) look.step(+d.look); else if (d.auto) toggleAuto(); else if (d.sub) { sub.hidden = !sub.hidden; if (!sub.hidden) renderSub(); }
    else if (d.r) C.random(); else C.cycle(d.k, +d.d);
    render(); if (!sub.hidden && !d.sub) renderSub(); b.blur();
  });
  addEventListener('keydown', e => {
    if (e.code === 'KeyG') { el.hidden = !el.hidden; if (el.hidden) sub.hidden = true; else render(); return; }
    if (e.code === 'KeyR' && !el.hidden) { toggleAuto(); render(); return; }
    const m = e.code.match(/^Digit(\d)$/); if (!m || el.hidden) return;
    const i = (+m[1] + 9) % 10; C.cycle(ORDER[i], e.shiftKey ? -1 : 1); render(); if (!sub.hidden) renderSub();
  });
  return el;
}
