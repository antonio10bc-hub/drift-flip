// Carrocerías de DE CALLE (coches normales, de concesionario) y de TRUCK. Mismo sistema que car-sport.js: se dibujan en las medidas
// de serie de car.js (+z morro, +x lado izquierdo, y = 0 suelo; costado .95, cintura .77, capó .96, techo 1.37) y luego ch deforma el
// coche entero. Lo que no se nombra en ch es lo de la clase; wz: posición de los ejes cuando la deformación no los deja en su sitio.
// Solo se ven: la colisión, la física y la conducción son las de cualquier coche.
// set: piezas y pinturas que le van (se ponen al elegirla, donde siguieran las de la anterior). Sin faros/pilotos, los de la opción elegida.
// draw(put, P, X): P pintura (m principal, d sombra, a acento, gl luna) · X { glow(color), roof (color del techo), top (altura del techo o null), up(y): el techo queda ahora a y }.
const DK = 0x1c1e2b, HOLE = 0x101018, MET = 0x5e5a64, SILV = 0xb8bcc8, GREY = 0x8a8e9a, W = 0xf4f4ec, RED = 0xd83a4a, YEL = 0xf2c230, AMB = 0xffa020, PLA = 0x34343e;
const SS = [1, -1];

const tub = (put, P) => put(1.9, .42, 4.4, P.m, 0, .56, 0);
const deck = (put, P, h = .2) => put(1.86, h, 1.1, P.m, 0, .76 + h / 2, -1.6);
// cintura: chapa por debajo de las ventanillas, de z0 a z1
const belt = (put, P, z0, z1, h = .17) => put(1.84, h, z1 - z0, P.m, 0, .76 + h / 2, (z0 + z1) / 2);
// cabina más larga: cristal y techo siguen desde donde acaban los de serie hasta z
function back(put, P, X, z) { const d = -1.35 - z; put(1.62, .46, d, P.gl, 0, 1.0, z + d / 2); put(1.48, .14, -1.15 - z, X.roof, 0, 1.3, (z - 1.15) / 2); if (X.top === 1.37) { put(1.46, .06, .06 - z, X.roof, 0, 1.39, (z + .06) / 2); X.up(1.42); } }   // chapa de una pieza sobre la junta de los dos techos
const posts = (put, c, zs, w = .08) => { for (const s of SS) for (const z of zs) put(.03, .46, w, c, s * .815, 1.0, z, false); };   // montantes
const slope = (put, P) => put(1.54, .14, .2, P.gl, 0, 1.11, .63);   // el parabrisas cae un poco
// puertas: juntas en zs y un tirador detrás de cada una (menos la primera)
function doors(put, P, zs, c = P.d) { for (const s of SS) zs.forEach((z, i) => { put(.02, .38, .025, c, s * .956, .58, z, false); if (i) put(.03, .03, .16, c === P.d ? DK : c, s * .96, .7, z + .16, false); }); }
const grille = (put, w, y, h = .12, n = 3, c = SILV) => { put(w, h, .04, HOLE, 0, y, 2.205, false); for (let i = 0; i < n; i++) put(w - .06, .014, .03, c, 0, y - h / 2 + (i + .5) * h / n, 2.222, false); };
const skirt = put => { put(1.92, .1, 4.42, PLA, 0, .4, 0, false); };   // plástico negro en los bajos
const rails = (put, z0, z1, c = SILV) => { for (const s of SS) put(.05, .05, z1 - z0, c, s * .68, 1.45, (z0 + z1) / 2, false); };   // barras de techo
const wiper = (put, z, y = .98) => put(.5, .03, .03, DK, .1, y, z - .02, false);
const box2 = (put, head, X, x = .62, y = .7) => { for (const s of SS) { put(.5, .22, .05, DK, s * x, y, 2.19, false); head(.3, .15, .1, s * (x - .06), y, 2.2); put(.1, .15, .07, 0, s * (x + .18), y, 2.2, false, X.glow(AMB)); } };   // faro cuadrado con intermitente

function berlina(put, P, X) {
  tub(put, P); belt(put, P, -1.45, .6); deck(put, P, .21); slope(put, P);
  put(1.5, .2, .24, P.gl, 0, 1.06, -1.46); put(1.44, .08, .2, X.roof, 0, 1.27, -1.22, false);
  posts(put, P.m, [.5, -.32, -1.3], .09); doors(put, P, [.52, -.3, -1.08]);
  grille(put, .9, .58); put(1.7, .025, .04, P.d, 0, .95, -2.14, false);
}

export const STREET = {
  cinque: {   // el pequeño redondo de tres volúmenes y ojos saltones
    ch: { ws: .82, wx: .72, x: [[0, 0], [.95, .8]], y: [[0, 0], [.35, .28], [.77, .7], [1.0, .93], [1.4, 1.44], [2.5, 2.5]], z: [[-2.4, -1.78], [-1.35, -1.05], [.55, .72], [2.4, 1.68]], wz: [1.08, -1.04] },
    set: { paraD: 'cromo', paraT: 'cromo', ruedas: 'tapacubos' },
    faros(put, head) { for (const s of SS) { put(.4, .32, .06, SILV, s * .66, .76, 2.19, false); head(.3, .24, .1, s * .66, .76, 2.2); put(.16, .1, .05, SILV, s * .62, .5, 2.2, false); head(.12, .07, .08, s * .62, .5, 2.2); } },
    pilotos(put, tail) { for (const s of SS) { put(.24, .28, .05, SILV, s * .74, .72, -2.19, false); tail(.18, .22, .08, s * .74, .72, -2.2); } },
    draw(put, P, X) {
      tub(put, P); belt(put, P, -1.7, .6, .14); slope(put, P);
      put(1.72, .12, .9, P.m, 0, 1.0, 1.2); put(1.6, .3, .16, P.m, 0, .62, 2.24);   // capó en lomo y morro redondo
      put(1.5, .3, .36, P.gl, 0, 1.0, -1.52); put(1.44, .1, .34, X.roof, 0, 1.24, -1.3); put(1.78, .2, .5, P.m, 0, .88, -1.94);   // la trasera cae en escalones
      posts(put, P.m, [.5, -.55, -1.3], .1); doors(put, P, [.52, -.62]);
      for (const s of SS) { put(.42, .03, .03, SILV, s * .3, .66, 2.33, false); for (const z of [1.4, -1.4]) put(.1, .12, 1.1, P.m, s * .94, .82, z); put(.02, .03, 3.7, SILV, s * .96, .7, 0, false); }   // bigotes cromados y aletas
      put(.14, .12, .04, RED, 0, .67, 2.33, false); for (let i = 0; i < 4; i++) put(.8, .02, .03, HOLE, 0, .82 + i * .035, -2.19, false); wiper(put, .75, 1.07);
    } },
  utilitario: {   // el cinco puertas de cualquier garaje
    ch: { ws: .9, x: [[0, 0], [.95, .92]], y: [[0, 0], [.35, .34], [.77, .82], [1.0, 1.06], [1.4, 1.52], [2.5, 2.6]], z: [[-2.4, -2.02], [-1.35, -1.25], [.55, .7], [2.4, 2.08]], wz: [1.32, -1.3] },
    set: { ruedas: 'multi', llantaC: 'plata', pintura: 'celeste', paraD: 'serie', paraT: 'serie' },
    faros(put, head) { for (const s of SS) { put(.5, .2, .05, DK, s * .66, .76, 2.19, false); head(.42, .13, .1, s * .67, .77, 2.2); put(.2, .1, .04, HOLE, s * .7, .46, 2.21, false); head(.1, .06, .06, s * .7, .46, 2.21); } },
    pilotos(put, tail) { for (const s of SS) { put(.3, .42, .05, DK, s * .78, .92, -2.2, false); tail(.24, .36, .08, s * .78, .92, -2.21); } },
    draw(put, P, X) {
      tub(put, P); belt(put, P, -2.0, .6, .2); back(put, P, X, -1.95); slope(put, P); skirt(put);
      put(1.86, .3, .3, P.m, 0, .9, -2.04); put(1.3, .24, .05, P.gl, 0, 1.12, -1.965, false); put(1.4, .08, .3, X.roof, 0, 1.34, -1.98);   // portón y visera
      for (const s of SS) put(.1, .46, .34, P.m, s * .77, 1.0, -1.8); posts(put, DK, [.5, -.36, -1.24]); doors(put, P, [.52, -.34, -1.14]);
      put(1.0, .06, .04, HOLE, 0, .76, 2.21, false); put(.14, .1, .05, SILV, 0, .77, 2.22, false); grille(put, 1.1, .5, .16, 3, PLA);
      wiper(put, .75, 1.07); put(.5, .025, .03, DK, .1, 1.02, -2.0, false); put(.03, .16, .03, DK, .3, 1.43, -1.6, false);
    } },
  berlina: {   // cuatro puertas y maletero: el de tu padre
    ch: { ws: .92, y: [[0, 0], [.35, .34], [.77, .78], [1.0, 1.0], [1.4, 1.44], [2.5, 2.5]], z: [[-2.4, -2.55], [-1.35, -1.3], [.55, .62], [2.4, 2.45]] },
    set: { ruedas: 'cinco', pintura: 'plata', paraD: 'serie', paraT: 'serie' },
    faros(put, head, X) { box2(put, head, X); },
    pilotos(put, tail) { for (const s of SS) { put(.56, .2, .05, DK, s * .62, .82, -2.19, false); tail(.34, .15, .08, s * .7, .82, -2.21); tail(.12, .15, .08, s * .42, .82, -2.21); } },
    draw(put, P, X) { berlina(put, P, X); for (const s of SS) put(.02, .04, 3.9, PLA, s * .957, .52, 0, false); wiper(put, .75, 1.07); } },
  taxi: {   // la misma berlina, con luz en el techo y banda de damero
    ch: { ws: .92, y: [[0, 0], [.35, .34], [.77, .78], [1.0, 1.02], [1.4, 1.5], [2.5, 2.6]], z: [[-2.4, -2.55], [-1.35, -1.3], [.55, .62], [2.4, 2.45]] },
    set: { ruedas: 'acero', pintura: 'amarillo', paraD: 'cromo', paraT: 'cromo' },
    faros(put, head) { for (const s of SS) { put(.6, .22, .05, SILV, s * .6, .7, 2.19, false); for (const x of [.46, .74]) head(.2, .16, .1, s * x, .7, 2.2); } },
    pilotos(put, tail) { for (const s of SS) { put(.34, .22, .05, SILV, s * .72, .82, -2.19, false); tail(.28, .16, .08, s * .72, .82, -2.21); } },
    draw(put, P, X) {
      berlina(put, P, X); wiper(put, .75, 1.07);
      for (const s of SS) for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) put(.022, .06, .12, (i + j) % 2 ? DK : W, s * .958, .6 + j * .06, .96 - i * .12, false);
      if (X.top != null) { put(.7, .06, .26, DK, 0, X.top + .03, -.3); put(.6, .16, .2, 0, 0, X.top + .14, -.3, false, X.glow(0xffe890)); for (const s of SS) for (const x of [-.2, 0, .2]) put(.1, .07, .02, DK, x, X.top + .14, -.3 + s * .105, false); }
    } },
  familiar: {   // el largo: maletero para el perro y barras en el techo
    ch: { ws: .94, y: [[0, 0], [.35, .34], [.77, .78], [1.0, 1.0], [1.4, 1.44], [2.5, 2.5]], z: [[-2.4, -2.7], [-1.35, -1.35], [.55, .62], [2.4, 2.42]] },
    set: { ruedas: 'multi', llantaC: 'plata', pintura: 'marino', paraD: 'serie', paraT: 'serie' },
    faros(put, head) { for (const s of SS) { put(.52, .18, .05, DK, s * .64, .72, 2.19, false); head(.2, .12, .1, s * .76, .72, 2.2); head(.16, .12, .1, s * .5, .72, 2.2); } },
    pilotos(put, tail) { for (const s of SS) { put(.24, .5, .05, DK, s * .81, .98, -2.2, false); tail(.18, .44, .08, s * .81, .98, -2.21); } },
    draw(put, P, X) {
      tub(put, P); belt(put, P, -2.1, .6); back(put, P, X, -2.1); slope(put, P); rails(put, -1.95, .05);
      put(1.86, .22, .2, P.m, 0, .87, -2.1); for (const s of SS) put(.1, .46, .16, P.m, s * .77, 1.0, -2.06); put(1.5, .07, .3, X.roof, 0, 1.36, -2.04);
      posts(put, P.m, [.5, -.34, -1.25], .09); doors(put, P, [.52, -.32, -1.1]); grille(put, .9, .62, .16, 4);
      for (const s of SS) put(.02, .03, 4.0, SILV, s * .96, .5, 0, false); wiper(put, .75, 1.07);
      put(1.0, .06, .5, 0x9a6a3a, 0, .95, -1.6, false);
    } },
  suv: {   // el alto de moda, con plásticos negros y ruedas gordas
    ch: { ws: 1.1, wx: .95, y: [[0, 0], [.35, .46], [.77, 1.0], [1.0, 1.25], [1.4, 1.74], [2.5, 2.8]], z: [[-2.4, -2.35], [-1.35, -1.3], [.55, .66], [2.4, 2.3]], x: [[0, 0], [.95, 1.02]] },
    set: { ruedas: 'aspas', pintura: 'grafito', paraD: 'serie', paraT: 'serie' },
    faros(put, head) { for (const s of SS) { put(.56, .1, .05, DK, s * .64, .84, 2.19, false); head(.52, .04, .1, s * .64, .85, 2.2); put(.26, .2, .05, HOLE, s * .74, .6, 2.2, false); head(.18, .12, .08, s * .74, .6, 2.2); } },
    pilotos(put, tail) { put(1.7, .07, .05, DK, 0, .9, -2.2, false); tail(1.66, .03, .08, 0, .9, -2.21); for (const s of SS) tail(.3, .12, .08, s * .74, .86, -2.21); },
    draw(put, P, X) {
      tub(put, P); belt(put, P, -2.08, .6, .22); back(put, P, X, -1.95); slope(put, P); skirt(put); rails(put, -1.8, .05, DK);
      put(1.86, .26, .22, P.m, 0, .88, -2.08); for (const s of SS) put(.1, .46, .36, P.m, s * .77, 1.0, -1.8); put(1.52, .07, .34, DK, 0, 1.36, -2.0);
      for (const s of SS) for (const z of [1.4, -1.4]) { put(.1, .1, 1.24, PLA, s * .96, .84, z); for (const k of SS) put(.09, .34, .14, PLA, s * .955, .62, z + k * .55, false); }   // aletines de plástico
      posts(put, DK, [.5, -.36, -1.24]); doors(put, P, [.52, -.34, -.88]);
      grille(put, .8, .72, .26, 4); put(.9, .1, .1, SILV, 0, .4, 2.24, false); put(.9, .1, .1, SILV, 0, .42, -2.24, false); wiper(put, .75, 1.07);
    } },
  mono: {   // monovolumen: del morro al techo en una sola línea
    ch: { ws: .92, y: [[0, 0], [.35, .34], [.77, .84], [1.0, 1.1], [1.4, 1.72], [2.5, 2.8]], z: [[-2.4, -2.5], [-1.35, -1.2], [.55, 1.0], [2.1, 2.12], [2.4, 2.4]], wz: [1.5, -1.5] },
    set: { ruedas: 'cinco', pintura: 'granate', paraD: 'serie', paraT: 'serie' },
    faros(put, head) { for (const s of SS) { put(.42, .3, .05, DK, s * .7, .8, 2.13, false); head(.32, .12, .1, s * .72, .87, 2.14); head(.2, .1, .1, s * .76, .73, 2.14); } },
    pilotos(put, tail) { for (const s of SS) { put(.2, .7, .05, DK, s * .83, 1.0, -2.2, false); tail(.15, .62, .08, s * .83, 1.0, -2.21); } },
    draw(put, P, X) {
      tub(put, P); belt(put, P, -2.1, .6, .2); back(put, P, X, -2.12); skirt(put); rails(put, -1.9, .0);
      put(1.72, .14, 1.0, P.m, 0, 1.0, 1.0); put(1.56, .2, .4, P.gl, 0, 1.12, .75); put(1.52, .14, .22, P.gl, 0, 1.25, .62); put(1.48, .12, .5, X.roof, 0, 1.31, .3);   // capó y parabrisas en rampa
      put(1.86, .2, .2, P.m, 0, .87, -2.1); for (const s of SS) put(.1, .46, .14, P.m, s * .77, 1.0, -2.08); put(1.5, .06, .24, X.roof, 0, 1.36, -2.1);
      posts(put, DK, [.42, -.26, -1.2]); doors(put, P, [.44, -.3, -1.14]); for (const s of SS) put(.03, .04, 1.05, DK, s * .925, .86, -1.6, false);   // guía de la puerta corredera
      grille(put, .8, .6, .14, 3); wiper(put, .97, 1.08);
    } },
  micro: {   // biplaza de ciudad: se aparca de frente
    ch: { ws: .86, x: [[0, 0], [.95, .86]], y: [[0, 0], [.35, .34], [.77, .86], [1.0, 1.1], [1.4, 1.62], [2.5, 2.7]], z: [[-2.4, -1.42], [-1.35, -1.12], [.55, .7], [2.4, 1.42]], wz: [.9, -.88] },
    set: { ruedas: 'aspas', pintura: 'blanco', paraD: 'serie', paraT: 'serie', acento: 'rojo' },
    faros(put, head) { for (const s of SS) { put(.4, .26, .05, DK, s * .68, .82, 2.19, false); head(.3, .18, .1, s * .69, .82, 2.2); } },
    pilotos(put, tail) { for (const s of SS) for (const y of [.74, .94]) { put(.22, .16, .05, DK, s * .78, y, -2.2, false); tail(.16, .11, .08, s * .78, y, -2.21); } },
    draw(put, P, X) {
      tub(put, P); belt(put, P, -2.0, .6, .18); back(put, P, X, -1.7); slope(put, P);
      put(1.78, .1, 1.2, P.m, 0, 1.0, 1.2); put(1.84, .26, .5, P.m, 0, .88, -1.95);
      for (const s of SS) {   // célula de seguridad en el color de acento: un arco que baja detrás de la puerta
        put(.05, .42, .62, P.a, s * .94, .57, -.78); put(.07, .6, .5, P.a, s * .8, 1.04, -1.2); put(.05, .1, 1.9, P.a, s * .94, .4, 0, false); put(.07, .08, 1.7, P.a, s * .76, 1.27, -.45);
      }
      doors(put, P, [.6, -.42]); grille(put, .8, .56, .14, 3, PLA); put(.16, .12, .05, SILV, 0, .8, 2.21, false); wiper(put, .75, 1.07);
    } },
  furgon: {   // la furgoneta blanca de reparto, con su escalera
    ch: { ws: 1, wx: .85, y: [[0, 0], [.35, .4], [.77, 1.0], [1.0, 1.3], [1.4, 1.98], [2.5, 3.2]], z: [[-2.4, -2.95], [-1.35, -1.5], [.55, 1.05], [2.1, 2.2], [2.4, 2.5]], wz: [1.62, -1.78] },
    set: { ruedas: 'acero', pintura: 'blanco', paraD: 'serie', paraT: 'serie' },
    faros(put, head, X) { for (const s of SS) { put(.36, .36, .05, DK, s * .74, .76, 2.13, false); head(.28, .2, .1, s * .74, .8, 2.14); put(.28, .08, .07, 0, s * .74, .63, 2.14, false, X.glow(AMB)); } },
    pilotos(put, tail) { for (const s of SS) { put(.14, .5, .05, DK, s * .87, .8, -2.21, false); tail(.1, .3, .08, s * .87, .87, -2.22); } },
    draw(put, P, X) {
      tub(put, P); skirt(put); put(1.86, .64, 1.96, P.m, 0, 1.08, -1.21); put(1.76, .06, 1.9, X.roof, 0, 1.42, -1.22);   // caja de carga
      put(1.74, .1, .9, P.m, 0, .99, 1.1); put(1.54, .16, .26, P.gl, 0, 1.12, .66); put(1.5, .12, .5, X.roof, 0, 1.31, .22);
      belt(put, P, -.25, .6, .16); posts(put, P.m, [.5], .1); doors(put, P, [.5, -.28]);
      for (const s of SS) { put(.02, .56, .025, P.d, s * .935, 1.06, -1.3, false); put(.03, .035, 1.6, DK, s * .938, .9, -1.4, false); put(.03, .04, .16, DK, s * .938, .98, -.5, false); }   // corredera
      put(.03, .72, .02, P.d, 0, .98, -2.2, false); for (const s of SS) put(.6, .26, .02, P.gl, s * .4, 1.16, -2.2, false); put(.04, .16, .04, DK, .1, .92, -2.215, false);
      grille(put, 1.0, .62, .2, 3, PLA); wiper(put, .85, 1.08);
      for (const s of SS) put(.05, .05, 2.0, SILV, .3 + s * .2, 1.5, -1.15, false); for (let i = 0; i < 7; i++) put(.4, .035, .05, SILV, .3, 1.5, -2.0 + i * .28, false);   // escalera
    } },
  escarabajo: {   // redondo de los 60: capó en cúpula, aletas aparte y ojos en las aletas
    ch: { ws: .96, wx: .72, x: [[0, 0], [.95, .9]], y: [[0, 0], [.35, .34], [.77, .76], [1.0, 1.0], [1.4, 1.46], [2.5, 2.5]], z: [[-2.4, -2.15], [-1.35, -1.12], [.55, .42], [2.4, 2.1]], wz: [1.28, -1.24] },
    set: { ruedas: 'blanca', pintura: 'celeste', paraD: 'cromo', paraT: 'cromo' },
    faros(put, head) { for (const s of SS) { put(.3, .32, .08, SILV, s * .74, .78, 2.17, false); head(.22, .24, .1, s * .74, .78, 2.19); } },
    pilotos(put, tail) { for (const s of SS) { put(.18, .28, .06, SILV, s * .76, .8, -2.18, false); tail(.13, .22, .08, s * .76, .8, -2.2); } },
    draw(put, P, X) {
      put(1.5, .42, 4.3, P.m, 0, .56, 0); put(1.86, .4, 2.0, P.m, 0, .57, -.05); belt(put, P, -1.4, .6, .18); slope(put, P);
      put(1.1, .12, 1.36, P.m, 0, 1.01, 1.3); put(.8, .08, 1.0, P.m, 0, 1.09, 1.15); put(1.1, .34, .14, P.m, 0, .68, 2.2);   // cúpula del capó
      put(1.46, .36, .4, P.m, 0, 1.03, -1.5); put(1.3, .24, .3, P.m, 0, .98, -1.8); put(1.1, .3, .26, P.m, 0, .82, -2.05);   // lomo trasero
      put(1.38, .1, .3, X.roof, 0, 1.25, -1.28); put(1.2, .08, 1.0, X.roof, 0, 1.39, -.5); put(.8, .16, .02, P.gl, 0, 1.12, -1.705, false);
      for (let i = 0; i < 5; i++) put(.02, .1, .12, HOLE, -.24 + i * .12, 1.06, -1.9, false);
      for (const s of SS) {
        for (const z of [1.4, -1.4]) { put(.3, .16, 1.24, P.m, s * .84, .84, z); put(.26, .08, .8, P.m, s * .8, .95, z); for (const k of SS) put(.28, .42, .16, P.m, s * .83, .6, z + k * .58); }   // aletas
        put(.24, .06, 1.6, PLA, s * .92, .36, 0); put(.02, .03, 1.8, SILV, s * .938, .72, -.05, false); put(.3, .2, .3, P.m, s * .8, .72, 2.06);
      }
      put(.03, .03, 1.3, SILV, 0, 1.14, 1.2, false); posts(put, P.m, [.5, -.5, -1.3], .1); doors(put, P, [.52, -.56]);
    } },
  kombi: {   // furgo de surf y flores: dos colores, morro plano y ventanas por todas partes
    ch: { ws: .94, wx: .78, x: [[0, 0], [.95, .94]], y: [[0, 0], [.35, .36], [.77, 1.0], [1.0, 1.28], [1.4, 1.9], [2.5, 3.1]], z: [[-2.4, -2.32], [-1.35, -1.35], [.55, 1.9], [2.1, 2.12], [2.4, 2.42]], wz: [1.35, -1.3] },
    set: { ruedas: 'blanca', pintura: 'turquesa', techoC: 'crema', paraD: 'cromo', paraT: 'cromo' },
    faros(put, head) { for (const s of SS) { put(.38, .26, .06, SILV, s * .64, .62, 2.17, false); head(.29, .19, .1, s * .64, .62, 2.19); } },
    pilotos(put, tail) { for (const s of SS) { put(.18, .22, .06, SILV, s * .78, .62, -2.19, false); tail(.13, .17, .08, s * .78, .62, -2.21); } },
    draw(put, P, X) {
      const C = X.roof; tub(put, P); belt(put, { m: C }, -2.12, .6, .16); back(put, P, X, -2.1);
      put(1.8, .24, .5, C, 0, .88, 1.85); put(1.2, .16, .52, P.m, 0, .84, 1.86); put(.8, .1, .54, P.m, 0, .74, 1.87);   // la uve del morro
      put(1.56, .1, .5, C, 0, 1.31, .3); put(1.64, .06, 2.6, C, 0, 1.39, -.7);
      put(.07, .44, .1, C, 0, 1.0, .56); for (const s of SS) put(.1, .46, .12, C, s * .77, 1.0, .52);   // parabrisas partido
      put(.34, .2, .03, W, 0, .72, 2.17, false); for (const s of SS) { put(.05, .13, .035, P.d, s * .09, .73, 2.175, false); }   // escudo redondo
      posts(put, C, [.0, -.45, -.95, -1.45, -2.04], .1); doors(put, P, [.4, .02, -.44, -.92]);
      for (const s of SS) { put(.03, .03, 4.3, SILV, s * .955, .775, 0, false); for (let i = 0; i < 3; i++) put(.02, .02, .3, HOLE, s * .925, .83 + i * .035, -1.8, false); }
      put(1.5, .24, .16, C, 0, .88, -2.12); put(1.1, .03, .03, SILV, 0, .72, -2.21, false);
    } },
  cuatrolatas: {   // el todoterreno de los pobres: cuatro chapas rectas, un portón y a correr
    ch: { ws: .92, wx: .66, x: [[0, 0], [.95, .84]], y: [[0, 0], [.35, .4], [.77, .84], [1.0, 1.06], [1.4, 1.56], [2.5, 2.6]], z: [[-2.4, -2.02], [-1.35, -1.25], [.55, .5], [2.4, 2.0]], wz: [1.3, -1.32] },
    set: { ruedas: 'acero', pintura: 'arena', paraD: 'serie', paraT: 'serie', llantaC: 'crema' },
    faros(put, head) { put(1.7, .3, .05, SILV, 0, .72, 2.18, false); put(1.0, .2, .03, HOLE, 0, .72, 2.21, false); for (let i = 0; i < 4; i++) put(1.0, .02, .03, SILV, 0, .65 + i * .047, 2.22, false); for (const s of SS) head(.24, .22, .1, s * .67, .72, 2.2); },
    pilotos(put, tail) { for (const s of SS) { put(.12, .3, .05, SILV, s * .84, .74, -2.2, false); tail(.09, .24, .08, s * .84, .74, -2.21); } },
    draw(put, P, X) {
      tub(put, P); belt(put, P, -2.1, .58, .15); back(put, P, X, -2.0); put(1.44, .1, 1.3, P.m, 0, 1.0, 1.35); for (const s of SS) put(.03, .02, 1.4, P.d, s * .4, 1.055, 1.36, false);
      put(1.84, .14, .16, P.m, 0, .84, -2.1); for (const s of SS) put(.09, .46, .12, P.m, s * .77, 1.0, -1.97); put(1.4, .05, .1, P.m, 0, 1.2, -2.01, false);
      posts(put, P.m, [.5, -.36, -1.2, -1.42], .1); doors(put, P, [.5, -.34, -1.16]);
      for (const s of SS) { for (const y of [.44, .52, .6]) put(.02, .02, 1.6, P.d, s * .956, y, -.35, false); put(.1, .1, 1.1, P.m, s * .93, .83, 1.4); put(.1, .1, 1.1, P.m, s * .93, .83, -1.4); }
      put(.03, .14, .03, SILV, 0, .95, 2.16, false); put(1.2, .03, .03, P.d, 0, .8, -2.2, false); wiper(put, .6, 1.08);
    } },
  hatch: {   // compacto con ganas: la silueta corta y subida de los rallies de antes (los guardados pasan a este)
    ch: { ws: .94, x: [[0, 0], [.95, .97]], y: [[0, 0], [.35, .4], [.77, .84], [1.0, 1.08], [1.4, 1.54], [2.5, 2.66]], z: [[-2.4, -2.05], [-1.35, -1.3], [.55, .42], [2.4, 2.1]] },
    set: { ruedas: 'cinco', pintura: 'rojo', aleron: 'techo', paraD: 'labio', paraT: 'serie' } },
};

// chasis de camión largo: cabina adelantada y dos metros de caja detrás
const LONG = { z: [[-2.4, -3.0], [-1.35, -1.65], [.55, .9], [2.4, 2.5]] };
const HEAVY = { techo: 'coupe', accesorio: 'ninguno', faldones: 'estribos', dorsal: 'ninguno' };
const chassisBed = put => { put(1.2, .16, 2.4, DK, 0, .72, -1.2, false); };
const cabWall = (put, P, X) => { put(1.7, .52, .14, P.m, 0, 1.02, -.36); put(1.56, .16, .5, X.roof, 0, 1.33, -.1); };
export const TRUCKS = {
  volquete: {   // de obra: caja de acero que se come la cabina
    ch: { ws: 1.3, ...LONG }, set: { ...HEAVY, pintura: 'amarillo', ruedas: 'tacos', extra: 'balizas' },
    draw(put, P, X) {
      tub(put, P); chassisBed(put); cabWall(put, P, X);
      put(1.96, .1, 1.86, P.d, 0, .86, -1.3); for (const s of SS) { put(.1, .78, 1.86, P.m, s * .97, 1.22, -1.3); put(.14, .09, 1.9, P.d, s * .98, 1.62, -1.3); for (let i = 0; i < 5; i++) put(.07, .7, .09, P.d, s * 1.04, 1.2, -.5 - i * .4, false); }
      put(1.94, .86, .1, P.m, 0, 1.27, -.42); put(1.9, .1, .86, P.m, 0, 1.68, .04); put(1.84, .66, .08, P.m, 0, 1.16, -2.2);   // visera sobre la cabina y portón
      put(1.76, .3, 1.7, 0x7a5a3a, 0, 1.36, -1.3); put(1.2, .16, 1.1, 0x8a6a46, 0, 1.58, -1.35); for (const [x, z] of [[-.4, -.9], [.3, -1.2], [-.1, -1.7], [.5, -1.8]]) put(.2, .14, .2, GREY, x, 1.62, z);   // tierra y piedras
      for (let i = 0; i < 8; i++) put(.16, .09, .02, i % 2 ? DK : YEL, -.56 + i * .16, .94, -2.25, false);
    } },
  grua: {   // de asistencia: brazo, gancho y luces
    ch: { ws: 1.22, ...LONG }, set: { ...HEAVY, pintura: 'blanco', acento: 'naranja', extra: 'balizas', paraT: 'enganche', ruedas: 'acero' },
    draw(put, P, X) {
      tub(put, P); chassisBed(put); belt(put, P, -1.4, .6); posts(put, P.m, [.5, -.4, -1.3], .1);
      put(1.94, .14, .86, P.m, 0, .84, -1.78); for (const s of SS) { put(.2, .22, .86, P.m, s * .86, .98, -1.78); put(.03, .1, 3.6, P.a, s * .958, .6, -.2, false); put(.02, .1, .8, P.a, s * .965, .98, -1.78, false); }
      put(.5, .5, .3, MET, 0, 1.1, -1.55); for (const s of SS) { put(.1, .1, .3, YEL, s * .16, 1.42, -1.62); put(.1, .1, .34, YEL, s * .13, 1.54, -1.9); put(.1, .1, .4, YEL, s * .1, 1.66, -2.22); }   // brazo en escalones
      put(.34, .08, .1, DK, 0, 1.7, -2.4); put(.02, .62, .02, SILV, 0, 1.36, -2.42, false); put(.12, .12, .08, RED, 0, 1.04, -2.42); put(.04, .1, .14, SILV, 0, .95, -2.44, false);   // cable y gancho
      put(.4, .2, .2, DK, 0, .98, -1.92); put(1.3, .06, .1, DK, 0, 1.44, -1.36);
    } },
  cabeza: {   // cabeza tractora americana: morro largo, dormitorio y dos chimeneas
    ch: { ws: 1.3, y: [[0, 0], [.27, .5], [.77, 1.12], [1.0, 1.48], [1.4, 2.06], [2.5, 3.2]], z: [[-2.4, -3.1], [-1.35, -1.55], [.55, .55], [2.4, 2.75]] },
    set: { ...HEAVY, pintura: 'granate', acento: 'oro', ruedas: 'cromo', escape: 'bajo' },
    faros(put, head) { for (const s of SS) { put(.3, .24, .14, SILV, s * .78, .72, 2.16); for (const x of [.71, .85]) head(.11, .16, .06, s * x, .72, 2.25); } },
    draw(put, P, X) {
      put(1.9, .42, 3.5, P.m, 0, .56, .45); put(1.1, .2, 1.1, DK, 0, .66, -1.75, false); belt(put, P, -.4, .6);
      put(1.84, .84, .96, P.m, 0, 1.18, -.88); put(1.7, .1, .9, P.m, 0, 1.65, -.86); put(1.5, .22, .5, P.m, 0, 1.46, -.3); put(1.3, .1, .36, P.m, 0, 1.4, 0);   // dormitorio y deflector
      put(1.36, .12, 1.4, P.m, 0, 1.02, 1.35); put(1.1, .52, .1, SILV, 0, .74, 2.22); for (let i = 0; i < 9; i++) put(.03, .46, .04, DK, -.44 + i * .11, .74, 2.275, false);   // parrilla cromada
      for (const s of SS) {
        put(.13, 1.5, .13, SILV, s * .98, 1.3, -.32); put(.15, .5, .15, MET, s * .98, 1.0, -.32, false); put(.1, .06, .1, HOLE, s * .98, 2.06, -.32, false);
        put(.3, .2, 1.0, SILV, s * .92, .46, -.1); put(.03, .06, 2.6, P.a, s * .96, .66, .5, false); put(.02, .08, .9, P.a, s * .925, 1.0, -.88, false); put(.02, .22, .4, P.gl, s * .925, 1.3, -.9, false);
        put(.34, .06, 1.2, DK, s * .82, .82, -1.75);
      }
      for (const x of [-.5, -.25, 0, .25, .5]) put(.1, .06, .05, 0, x, 1.45, .2, false, X.glow(AMB));
      put(.9, .1, .7, MET, 0, .84, -1.7); put(.16, .03, .3, HOLE, 0, .9, -1.88, false); put(.03, .3, .03, RED, .3, 1.0, -1.38, false); put(.03, .3, .03, 0x3a6ad8, -.3, 1.0, -1.38, false);   // quinta rueda y mangueras
    } },
  basura: {   // el de las tres de la mañana, con contenedor colgado
    ch: { ws: 1.22, y: [[0, 0], [.27, .52], [.77, 1.1], [1.0, 1.42], [1.4, 2.08], [2.5, 3.3]], z: [[-2.4, -2.95], [-1.35, -1.5], [.55, 1.95], [2.1, 2.2], [2.4, 2.5]], wz: [1.4, -1.72] },   // cabina plana, encima del motor
    set: { ...HEAVY, pintura: 'verde', extra: 'balizas', ruedas: 'acero' },
    draw(put, P, X) {
      tub(put, P); chassisBed(put); cabWall(put, P, X);
      put(1.94, .98, 1.4, P.m, 0, 1.3, -1.08); put(1.7, .08, 1.3, P.d, 0, 1.82, -1.08); for (const s of SS) { for (let i = 0; i < 5; i++) put(.05, .92, .07, P.d, s * .985, 1.3, -.5 - i * .3, false); put(.02, .16, 1.3, W, s * 1.015, 1.12, -1.08, false); }
      put(1.98, .72, .5, P.d, 0, 1.36, -1.98); put(1.98, .3, .34, P.d, 0, .86, -1.95); put(1.7, .4, .06, HOLE, 0, 1.12, -2.2, false);   // tolva
      put(1.0, .56, .4, 0x3a5a48, 0, 1.02, -2.46); put(1.08, .08, .46, 0x2a4436, 0, 1.33, -2.46); for (const s of SS) { put(.08, .1, .44, MET, s * .62, 1.2, -2.36); put(.1, .14, .14, DK, s * .4, .7, -2.5); }   // contenedor
      put(.5, .3, .2, 0x26262e, .5, 1.32, -2.24); put(.4, .24, .2, 0x3a3a46, -.3, 1.44, -2.42);   // bolsas
      for (let i = 0; i < 10; i++) put(.18, .08, .02, i % 2 ? RED : W, -.81 + i * .18, 1.66, -2.235, false);
    } },
  cisterna: {   // cuba brillante con escalerilla
    ch: { ws: 1.26, ...LONG }, set: { ...HEAVY, pintura: 'azul', ruedas: 'cromo' },
    draw(put, P, X) {
      tub(put, P); chassisBed(put); cabWall(put, P, X);
      put(1.94, .5, 1.78, SILV, 0, 1.24, -1.3); put(1.74, .78, 1.78, SILV, 0, 1.24, -1.3); put(1.3, .98, 1.78, SILV, 0, 1.24, -1.3);   // cuba en escalones
      for (const z of [-.5, -1.3, -2.1]) { put(1.98, .54, .08, GREY, 0, 1.24, z); put(1.34, 1.02, .08, GREY, 0, 1.24, z); }
      for (const s of SS) put(.03, .16, 1.76, P.m, s * .975, 1.24, -1.3, false); put(.3, .5, .03, P.m, 0, 1.24, -2.2, false);
      for (const z of [-.85, -1.7]) { put(.44, .1, .4, MET, 0, 1.78, z); put(.3, .05, .28, DK, 0, 1.85, z, false); } put(.3, .04, 1.7, MET, .4, 1.75, -1.3, false);
      for (const s of SS) put(.04, .9, .04, DK, .55 + s * .14, 1.2, -2.24, false); for (let i = 0; i < 5; i++) put(.3, .04, .05, DK, .55, .85 + i * .18, -2.25, false);
      put(.26, .26, .02, 0xff8a20, -.6, 1.2, -2.235, false); put(.14, .14, .03, DK, -.6, 1.2, -2.24, false);
    } },
  blindado: {   // todoterreno militar: ancho, plano y con todo a escuadra
    ch: { ws: 1.32, x: [[0, 0], [.95, 1.2]], y: [[0, 0], [.27, .56], [.77, 1.04], [1.0, 1.26], [1.4, 1.66], [2.5, 2.7]], z: [[-2.4, -2.4], [-1.35, -1.3], [.55, .62], [2.4, 2.35]] },
    set: { pintura: 'arena', techo: 'coupe', accesorio: 'ninguno', ruedas: 'beadlock', paraD: 'cabrestante', extra: 'barra', dorsal: 'ninguno' },
    faros(put, head) { put(1.8, .24, .05, DK, 0, .72, 2.18, false); for (let i = 0; i < 7; i++) put(.06, .2, .04, HOLE, -.33 + i * .11, .72, 2.21, false); for (const s of SS) head(.2, .17, .1, s * .68, .72, 2.2); },
    draw(put, P, X) {
      tub(put, P); belt(put, P, -2.0, .6, .16); back(put, P, X, -1.6); put(1.66, .3, .5, P.m, 0, 1.06, -1.82); put(1.5, .12, .3, P.m, 0, 1.26, -1.74);
      put(1.86, .06, 1.5, P.m, 0, .99, 1.38); for (const s of SS) { put(.4, .03, .6, DK, s * .4, 1.03, 1.4, false); for (let i = 0; i < 4; i++) put(.4, .02, .05, P.d, s * .4, 1.05, 1.18 + i * .15, false); }
      posts(put, P.m, [.48, .0, -.45, -.92, -1.4], .16); doors(put, P, [.5, -.45, -1.2]); put(.05, .46, .08, P.m, 0, 1.0, .56);
      for (const s of SS) { for (const z of [-1.5, -1.9]) put(.12, .26, .3, 0x5a6a3a, s * .98, .98, z); put(.02, .03, 3.4, P.d, s * .957, .5, 0, false); for (const z of [.3, -.6]) put(.03, .16, .16, P.d, s * .957, .6, z, false); }
      put(1.3, .06, .9, P.d, 0, 1.39, -.5);
    } },
};
