// Drift Flip · piezas del coche: cada módulo con sus variantes, su nombre y cómo se dibuja.
import { VEH, VEH_KEYS } from './car-oddballs.js';
import { DK, MET, CARB, W, TIRE, GOLD, RED, SILV, YEL, NEON, PAINTS, PAINT0, NEONS, LUNAS, FAROS, FIN, glowM } from './paint.js';
import { HOLO_N } from './holo-list.js';
import { stamp, WRAP, wrapRows } from './decals.js';

const pix = f => { f(1, .5); f(.75, .75); f(.5, 1); };   // rueda de repuesto a escalones, como las de verdad (wheelGeo en car.js)
// ---------- módulos ----------
// Cada variante: (g, P, put, c, X) -> añade piezas. put(w,h,d,color,x,y,z,hull,mat). c = config, X = ayudas (luces, techo...).
// Las que definen puntas de alerón o salidas de escape devuelven esos puntos.
export const MODULES = {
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
    rueda: (g, P, put, c, X) => { if (X.top == null) return; pix((a, b) => { put(.7 * a, .18, .7 * b, TIRE, 0, X.top + .09, -.6); put(.36 * a, .19, .36 * b, SILV, 0, X.top + .1, -.6, false); }); },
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
  paraD: { label: 'P. DELANTERO', v: {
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
  paraT: { label: 'P. TRASERO', v: {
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
    repuesto: (g, P, put) => { put(1.98, .16, .3, DK, 0, .4, -2.16); pix((a, b) => { put(.62 * a, .62 * b, .2, TIRE, .58, .8, -2.36); put(.32 * a, .32 * b, .21, SILV, .58, .8, -2.36, false); }); },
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
  pinzaC: { label: 'PINZAS', color: true, v: ['ninguna', ...Object.keys(PAINTS)] },
  discos: { label: 'DISCOS AL ROJO', v: ['no', 'si'], n: { si: 'SÍ (AL FRENAR)' } },
  altura: { label: 'ALTURA', v: ['serie', 'ras', 'rally', 'monster'], n: { ras: 'A RAS', monster: 'MONSTRUO' } },
  caida: { label: 'CAÍDA', v: ['serie', 'leve', 'fuerte', 'extrema'] },
  via: { label: 'ANCHO DE VÍA', v: ['serie', 'metida', 'fuera'], n: { metida: 'METIDAS', fuera: 'HACIA FUERA' } },
  huella: { label: 'HUELLAS', v: ['goma', 'fuego', 'acido', 'rayo', 'hielo', 'lava', 'neon', 'arcoiris'], n: { goma: 'DE GOMA', fuego: 'DE FUEGO', acido: 'DE ÁCIDO', rayo: 'ELÉCTRICAS', hielo: 'DE HIELO', lava: 'DE LAVA', neon: 'COLOR NEÓN', arcoiris: 'ARCOÍRIS' } },   // src/render/trails.js
  pintura: { label: 'PINTURA', color: true, v: [...PAINT0, 'auto', ...Object.keys(PAINTS).slice(25)], n: { auto: 'DE SERIE' } },   // DE SERIE: la de la clase (en las rarezas, la de cada vehículo)
  acabado: { label: 'ACABADO', v: Object.keys(FIN), n: { metal: 'METALIZADO', perla: 'PERLADO', oxido: 'ÓXIDO', platino: 'BAÑO DE CROMO', oroliq: 'BAÑO DE ORO', led: 'TECLADO LED', ledpulso: 'LED ECUALIZADOR', iridis: 'IRIDISCENTE', camaleon: 'CAMALEÓN', holo: 'HOLOGRÁFICO', lava: 'LAVA VIVA' } },
  patron: { label: '2.º COLOR', v: ['ninguno', 'bajos', 'cintura', 'morro', 'cola', 'aletas', 'mitad', 'arlequin'], n: { bajos: 'BAJOS', cintura: 'DE CINTURA ARRIBA', morro: 'MORRO', cola: 'COLA', aletas: 'ALETAS', mitad: 'MITAD Y MITAD', arlequin: 'ARLEQUÍN' } },
  patronC: { label: 'TONO DEL 2.º', color: true, v: ['auto', ...Object.keys(PAINTS)] },
  serC: { label: 'PEGATINAS', color: true, v: ['auto', ...Object.keys(PAINTS)] },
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
  serCapo: { label: 'EN EL CAPÓ', v: ['ninguna', 'sol', 'llamas', 'calavera', 'ojos', 'novato', 'estrella'], n: { sol: 'SOL NACIENTE', ojos: 'OJOS DE ENFADO', novato: 'HOJA DE NOVATO' } },
  serTecho: { label: 'EN EL TECHO', v: ['ninguna', 'dorsal', 'estrella', 'ajedrez'], n: { dorsal: 'DORSAL' } },
  dorsal: { label: 'DORSAL', v: ['ninguno', ...Array.from({ length: 99 }, (_, i) => String(i + 1))] },
  banda: { label: 'PARABRISAS', text: 12 },
  placa: { label: 'MATRÍCULA', text: 7 },
  faros: { label: 'FAROS', v: ['serie', 'redondos', 'tira', 'angel', 'cuadruple', 'enfado', 'escamoteables'], n: { tira: 'TIRA LED', angel: 'ANILLOS DE LUZ', cuadruple: 'CUÁDRUPLES', enfado: 'MIRADA DE ENFADO', escamoteables: 'ESCAMOTEABLES' } },
  faroC: { label: 'COLOR FAROS', v: Object.keys(FAROS), n: { xenon: 'XENÓN' } },
  pilotos: { label: 'PILOTOS', v: ['serie', 'redondos', 'tira', 'separados', 'led'], n: { tira: 'TIRA FINA', led: 'SEGMENTOS LED' } },
  extra: { label: 'LUCES EXTRA', v: ['ninguna', 'barra', 'focos', 'antiniebla', 'cejas'], n: { barra: 'BARRA LED EN TECHO', focos: 'FOCOS DE RALLY', cejas: 'CEJAS DE NEÓN' } },
  neon: { label: 'NEÓN', v: ['ninguno', 'bajos', 'faldones', 'pasos', 'ventanas', 'rejilla', 'completo'], n: { bajos: 'SOLO BAJOS', pasos: 'PASOS DE RUEDA' } },
  neonC: { label: 'COLOR NEÓN', color: true, sw: NEONS, v: Object.keys(NEONS) },
  neonModo: { label: 'MODO NEÓN', v: ['fijo', 'respira', 'motor', 'combo', 'trucos', 'arcoiris'], n: { motor: 'LATE CON EL MOTOR', combo: 'SEGÚN EL COMBO', trucos: 'DESTELLO EN TRUCOS', arcoiris: 'ARCOÍRIS' } },
  estela: { label: 'ESTELAS', v: ['no', 'pilotos', 'neon'], n: { pilotos: 'ROJAS (PILOTOS)', neon: 'COLOR NEÓN' } },
  cabina: { label: 'INTERIOR', v: ['serie', 'baquets', 'jaula', 'piloto', 'completo'], n: { baquets: 'BAQUETS', jaula: 'JAULA', piloto: 'PILOTO CON CASCO', completo: 'TODO' } },
  colgante: { label: 'DETALLE', v: ['ninguno', 'dados', 'muneco', 'ambientador'], n: { dados: 'DADOS COLGANTES', muneco: 'MUÑECO CABEZÓN', ambientador: 'AMBIENTADOR' } },
  humo: { label: 'HUMO', v: ['blanco', 'negro', 'rojo', 'azul', 'rosa', 'verde', 'amarillo', 'morado', 'arcoiris'], n: { arcoiris: 'ARCOÍRIS' } },
  chispas: { label: 'CHISPAS', v: ['auto', 'oro', 'cromo', 'confeti', 'azul', 'verde', 'rosa', 'blanco', 'neon'], n: { neon: 'COLOR NEÓN', auto: 'DE LA CLASE', confeti: 'CONFETI' } },
  llama: { label: 'LLAMA', v: ['auto', 'azul', 'morado', 'verde', 'rosa'], n: { auto: 'DE SERIE' } },
  motor: { label: 'VOZ DEL MOTOR', v: ['auto', 'doble', 'central', 'cuadruple', 'lateral', 'zoomies', 'ovalado', 'rally', 'v10', 'diesel', 'clasico', 'petardo'], n: { auto: 'DE LA CLASE', v10: 'V10 AGUDO', diesel: 'TURBODIÉSEL', clasico: 'V8 CLÁSICO', petardo: 'BICILÍNDRICO', doble: '6 EN LÍNEA TURBO', central: '4 CILINDROS', cuadruple: 'V8 CRUZADO', lateral: 'V8 PLANO', zoomies: 'V8 DE DRAG', ovalado: 'BÓXER', rally: '5 CIL. ANTILAG' } },
  turbo: { label: 'SILBIDO TURBO', v: ['auto', 'si', 'no'], n: { auto: 'DE SERIE', si: 'SÍ' } },
  petardeo: { label: 'PETARDEO', v: ['auto', 'suave', 'fuerte', 'no'], n: { auto: 'DE SERIE' } },
  claxon: { label: 'CLAXON (B)', v: ['auto', 'doble', 'triple', 'bocinita', 'melodia', 'barco', 'cucaracha', 'pato'], n: { auto: 'DE LA CLASE', barco: 'BOCINA DE BARCO', cucaracha: 'LA CUCARACHA', pato: 'CUAC', doble: 'DOS TONOS', triple: 'TRES TONOS', melodia: 'MELODÍA' } },
  tDer: { label: 'DERRAPE', tune: true, v: ['0', '1', '2', '3', '4'] },
  tGir: { label: 'GIRO AÉREO', tune: true, v: ['0', '1', '2', '3', '4'] },
  tTur: { label: 'CARGA TURBO', tune: true, v: ['0', '1', '2', '3', '4'] },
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
  continental: (g, P, put) => { put(2.04, .18, .3, SILV, 0, .4, -2.18); pix((a, b) => { put(.7 * a, .7 * b, .24, P.m, 0, .86, -2.42); put(.46 * a, .46 * b, .25, SILV, 0, .86, -2.42, false); }); put(.6, .06, .3, SILV, 0, .5, -2.38); },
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
MODULES.holo = { label: 'PROYECCIÓN HOLOGRÁFICA', v: Object.keys(HOLO_N), n: HOLO_N };   // se dibuja en src/car/holo.js
// las listas simples pasan a { valor: null }
for (const M of Object.values(MODULES)) if (Array.isArray(M.v)) M.v = Object.fromEntries(M.v.map(k => [k, null]));
for (const M of Object.values(MODULES)) if (M.color && !M.sw) M.n = { fluor: 'FLÚOR', sandia: 'SANDÍA', petroleo: 'PETRÓLEO', electrico: 'ELÉCTRICO', ...M.n };   // nombres con tilde
export const TUNE_PTS = 6;
function spokes(put, n, col, rs, sz, x = .37) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.PI / 2; for (const r of rs) put(x, sz, sz, col, 0, Math.sin(a) * r, Math.cos(a) * r, false); } }
