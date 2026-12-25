// Carrocerías de la clase DEPORTIVO: cada una con su silueta y un rasgo que se reconoce de lejos.
// Solo se ven: la colisión, la física y la conducción son las de cualquier coche.
// Se dibujan en las medidas de serie de car.js (+z morro, +x lado izquierdo, y = 0 suelo; costado .95, cintura .77, capó .96, techo 1.37) y luego
// ch deforma el coche entero, piezas incluidas, igual que CHASIS: tramos [valor de serie, valor final] por eje, más las ruedas
// (ws radio, wx ancho, vk vía, fw radio de las de delante respecto a las de detrás). Lo que no se nombra es lo de la clase.
// El costado entre ruedas queda liso en x = .95: ahí van vinilos, pegatinas y dorsal.
// faros(put, head) y pilotos(put, tail): su cara y su trasera, con FAROS o PILOTOS «DE SERIE» (con otra opción manda la elegida).
// set: piezas que le van; al cambiar de carrocería se ponen solo donde llevabas las de la anterior (lo que hayas elegido tú no se toca).
// draw(put, P, X): P pintura (m principal, d sombra, a acento, gl luna) · X { glow(color) }.
const DK = 0x1c1e2b, HOLE = 0x101018, CARB = 0x2c2c36, MET = 0x5e5a64, SILV = 0xb8bcc8, GOLD = 0xe8c870, RED = 0xd83a4a;
const SS = [1, -1], AXLES = [1.4, -1.4];

const tub = (put, P) => put(1.9, .42, 4.4, P.m, 0, .56, 0);
const deck = (put, P, h = .24) => put(1.86, h, 1.1, P.m, 0, .76 + h / 2, -1.6);
// aletín abierto: puente por encima de la rueda y dos patas, para que la llanta quede a la vista. o: hasta dónde sale; h: alto del puente
function flare(put, c, o, z, h = .14, l = 1.24) {
  const w = o - .88, x = .88 + w / 2;
  for (const s of SS) {
    put(w, h, l, c, s * x, .8 + h / 2, z);
    for (const k of SS) { put(w - .012, .2, .13, c, s * (x - .006), .73, z + k * (l / 2 - .078), false); put(w - .024, .32, .08, c, s * (x - .012), .54, z + k * (l / 2 - .054), false); }
  }
}
// branquias: rejillas verticales en el costado, detrás de la rueda delantera
const gills = (put, x, y, z, n = 3, h = .16) => { for (const s of SS) for (let i = 0; i < n; i++) put(.03, h, .05, HOLE, s * x, y, z - i * .11, false); };
// boca con intercooler
const mouth = (put, w, y = .5) => { put(w, .17, .04, HOLE, 0, y, 2.21, false); put(w - .16, .11, .03, SILV, 0, y, 2.225, false); for (let i = 0; i < 3; i++) put(w - .16, .015, .03, MET, 0, y - .035 + i * .035, 2.234, false); };

export const SPORT = {
  serie: {   // coupé callejero: caderas musculosas y boca con intercooler
    ch: { ws: .93, vk: 1.05 },
    set: { aleron: 'gt', paraT: 'serie' },
    faros(put, head) { for (const s of SS) { put(.56, .18, .05, DK, s * .6, .72, 2.19, false); head(.34, .11, .1, s * .68, .73, 2.2); head(.12, .11, .1, s * .4, .73, 2.2); } },
    pilotos(put, tail) { for (const s of SS) { put(.7, .18, .05, DK, s * .56, .79, -2.19, false); tail(.36, .12, .08, s * .7, .79, -2.21); tail(.18, .12, .08, s * .36, .79, -2.21); } },
    draw(put, P) {
      tub(put, P); deck(put, P);
      flare(put, P.m, 1.03, 1.4, .1); flare(put, P.m, 1.08, -1.4, .18, 1.34);
      for (const s of SS) { put(.16, .1, .8, P.m, s * .93, 1.02, -1.55); put(.04, .16, .36, HOLE, s * .955, .62, -.62, false); }
      mouth(put, 1.2); gills(put, .957, .64, .74, 2);
      put(1.3, .04, .3, CARB, 0, .3, -2.24, false);
    } },
  ancho: {   // widebody: aletas enormes con rejillas y ruedas que se salen
    ch: { ws: 1, wx: 1.02, vk: 1.17, fw: .95, y: [[0, 0], [.35, .3], [.77, .72], [1.0, .9], [1.4, 1.18], [2.5, 2.1]] },
    set: { aleron: 'pato', paraT: 'difusor', capo: 'rendijas' },
    faros(put, head) { for (const s of SS) { put(.6, .13, .05, DK, s * .62, .74, 2.19, false); head(.54, .05, .1, s * .62, .77, 2.2); head(.06, .24, .1, s * .9, .67, 2.2); } },
    pilotos(put, tail) { put(1.8, .16, .05, DK, 0, .8, -2.19, false); tail(1.76, .045, .08, 0, .85, -2.21); for (const s of SS) tail(.4, .05, .08, s * .68, .75, -2.21); },
    draw(put, P) {
      tub(put, P); deck(put, P);
      flare(put, P.m, 1.2, 1.4, .16, 1.3); flare(put, P.m, 1.27, -1.4, .24, 1.42);
      for (const s of SS) {
        for (let i = 0; i < 4; i++) put(.2, .03, .07, HOLE, s * 1.06, .965, 1.68 - i * .16, false);   // rejillas que respiran sobre la rueda
        put(.24, .2, .06, HOLE, s * 1.1, .66, -.665, false); put(.3, .05, 1.5, CARB, s * 1.02, .33, 0);   // toma de la cadera y estribo
        put(.24, .22, .05, HOLE, s * 1.06, .7, -2.13, false); for (const y of [.65, .75]) put(.25, .02, .06, MET, s * 1.06, y, -2.135, false);
      }
      mouth(put, 1.5, .48);
    } },
  cuna: { sx: 1.04,   // sx: las aletas de la puerta sobresalen, así que las pegatinas van sobre ellas
    // cuña de motor central: morro por los suelos, cabina adelantada, aletas a lo largo de la puerta y lamas en el motor
    ch: { ws: .92, vk: 1.04, fw: .94, y: [[0, 0], [.35, .28], [.77, .56], [1.0, .76], [1.4, 1.04], [2.5, 1.95]], z: [[-2.4, -2.4], [-1.35, -.95], [.55, .98], [2.4, 2.55]] },
    set: { aleron: 'gigante', paraT: 'rejilla' },
    faros(put, head) { for (const s of SS) { put(.5, .1, .05, DK, s * .62, .66, 2.19, false); head(.42, .05, .1, s * .62, .67, 2.2); put(.44, .02, .3, DK, s * .6, .975, 1.86, false); } },
    pilotos(put, tail) { put(1.8, .2, .05, DK, 0, .8, -2.19, false); for (const s of SS) tail(.62, .16, .08, s * .56, .8, -2.21); for (const y of [.77, .83]) put(1.8, .018, .03, DK, 0, y, -2.255, false); },   // pilotos tras una persiana
    draw(put, P) {
      tub(put, P); put(1.86, .22, 1.2, P.m, 0, .87, -1.62);
      put(1.86, .06, .9, P.d, 0, .79, 1.75, false);
      flare(put, P.m, 1.0, 1.4, .06, 1.1); flare(put, P.m, 1.1, -1.4, .2, 1.3);
      for (const s of SS) {
        put(.04, .4, 1.36, HOLE, s * .955, .58, -.14, false); for (let i = 0; i < 4; i++) put(.1, .042, 1.4, P.m, s * .985, .44 + i * .1, -.14, false);   // las aletas de la puerta
        put(.16, .2, .8, P.m, s * .78, 1.08, -1.5);   // arbotantes a los lados del motor
      }
      put(1.3, .03, .84, HOLE, 0, .99, -1.62, false); for (let i = 0; i < 5; i++) put(1.34, .05, .09, P.m, 0, 1.02, -1.28 - i * .17, false);   // lamas
      for (let i = 0; i < 3; i++) put(1.7, .025, .04, DK, 0, .58 + i * .05, -2.215, false);
    } },
  remaches: {   // contrarreloj: ensanche atornillado, alas en el morro, tirantes y difusor gigante
    ch: { ws: .97, wx: 1, vk: 1.13, y: [[0, 0], [.35, .3], [.77, .74], [1.0, .94], [1.4, 1.24], [2.5, 2.2]] },
    set: { aleron: 'gigante', paraT: 'difusor', capo: 'cierres' },
    faros(put, head) { put(.5, .18, .05, DK, .58, .73, 2.19, false); head(.42, .12, .1, .58, .73, 2.2); put(.46, .16, .06, HOLE, -.58, .73, 2.2, false); put(.5, .03, .06, RED, -.58, .82, 2.205, false); put(.12, .08, .3, RED, .84, .42, 2.3, false); },   // un faro menos: toma de aire para el turbo
    pilotos(put, tail) { for (const s of SS) for (const x of [.42, .7]) { put(.24, .2, .05, DK, s * x, .8, -2.19, false); tail(.16, .13, .08, s * x, .8, -2.21); } },
    draw(put, P) {
      tub(put, P); deck(put, P);
      flare(put, P.d, 1.17, 1.4, .16, 1.3); flare(put, P.d, 1.2, -1.4, .2, 1.36);
      for (const s of SS) {
        for (const z of AXLES) for (const dz of [-.48, -.24, 0, .24, .48]) put(.03, .05, .05, SILV, s * (z > 0 ? 1.175 : 1.205), .87, z + dz, false);
        put(.34, .04, .3, CARB, s * 1.06, .62, 2.12); put(.28, .04, .24, CARB, s * 1.05, .76, 2.1);   // alas del morro
        put(.03, .3, .03, SILV, s * .55, .4, 2.36, false);   // tirantes del labio
        put(.04, .34, .62, CARB, s * 1.0, .32, -2.3); put(.3, .05, 1.5, CARB, s * 1.03, .31, 0);
      }
      put(2.3, .05, .56, CARB, 0, .25, 2.26); put(2.0, .05, .6, CARB, 0, .3, -2.32); for (const x of [-.6, -.3, 0, .3, .6]) put(.04, .2, .56, CARB, x, .3, -2.36, false);
      gills(put, .957, .64, .7, 3, .2); mouth(put, 1.1);
    } },
  shooting: {   // gran turismo: capó interminable, cabina atrás y portón de cristal
    ch: { ws: .97, vk: 1.04, z: [[-2.4, -2.5], [-1.35, -1.72], [.55, -.18], [2.4, 2.7]], y: [[0, 0], [.35, .32], [.77, .7], [1.0, .9], [1.4, 1.26], [2.5, 2.2]] },
    set: { aleron: 'techo', capo: 'rendijas' },
    faros(put, head) { for (const s of SS) { put(.24, .26, .05, DK, s * .8, .7, 2.19, false); head(.17, .19, .1, s * .8, .7, 2.2); } },
    pilotos(put, tail) { for (const s of SS) for (let i = 0; i < 3; i++) tail(.1, .24, .08, s * (.48 + i * .17), .82, -2.21); },
    draw(put, P) {
      tub(put, P); put(1.86, .3, 1.1, P.m, 0, .91, -1.6); put(1.5, .26, .84, P.gl, 0, 1.17, -1.72); put(1.46, .08, .8, P.m, 0, 1.33, -1.52);
      flare(put, P.m, 1.0, 1.4, .08, 1.1); flare(put, P.m, 1.06, -1.4, .2, 1.3);
      for (const s of SS) { put(.05, .04, 2.6, SILV, s * .72, 1.39, -.95, false); put(.03, .035, 1.9, SILV, s * .957, .72, -.05, false); put(.1, .08, 1.5, P.m, s * .62, .99, 1.36); }   // raíles, moldura y nervios del capó
      gills(put, .957, .62, .82, 4, .18);
      put(1.1, .24, .04, HOLE, 0, .54, 2.21, false); for (let i = 0; i < 7; i++) put(.03, .22, .04, SILV, -.45 + i * .15, .54, 2.222, false);   // parrilla vertical
    } },
  curvas: {   // GT redondo de los 90: morro de tiburón, aletas en escalones y cola de burbuja
    ch: { ws: .95, vk: 1.05, y: [[0, 0], [.35, .32], [.77, .7], [1.0, .9], [1.4, 1.27], [2.5, 2.25]] },
    set: { aleron: 'arco', techo: 'burbuja' },
    faros(put, head) { for (const s of SS) { put(.52, .24, .05, DK, s * .62, .74, 2.35, false); head(.2, .17, .06, s * .75, .74, 2.36); head(.15, .13, .06, s * .49, .74, 2.36); } },
    pilotos(put, tail) { put(1.6, .24, .05, DK, 0, .82, -2.3, false); for (const s of SS) for (const x of [.36, .64]) tail(.2, .17, .06, s * x, .82, -2.32); },
    draw(put, P) {
      tub(put, P); put(1.86, .22, 1.1, P.m, 0, .87, -1.6); put(1.6, .12, .8, P.m, 0, 1.03, -1.62); put(1.2, .08, .5, P.m, 0, 1.12, -1.5);
      flare(put, P.m, 1.02, 1.4, .1, 1.2); flare(put, P.m, 1.08, -1.4, .16, 1.36);
      for (const s of SS) { put(.24, .1, .8, P.m, s * .84, .99, 1.42); put(.24, .12, .9, P.m, s * .86, 1.03, -1.42); put(.3, .14, .04, HOLE, s * .68, .46, 2.36, false); }
      put(1.8, .3, .16, P.m, 0, .55, 2.26); put(.9, .16, .04, HOLE, 0, .46, 2.36, false); put(.8, .1, .03, SILV, 0, .46, 2.375, false);   // morro y boca ovalada
      put(1.7, .24, .12, P.m, 0, .55, -2.24);
    } },
  caja: {   // coupé a escuadra: todo recto, aletas cuadradas, dos nervios en el capó y maletero alto
    ch: { ws: .98, vk: 1.07, y: [[0, 0], [.35, .34], [.77, .8], [1.0, 1.0], [1.4, 1.4], [2.5, 2.4]] },
    set: { aleron: 'gt', capo: 'serie', paraT: 'difusor' },
    faros(put, head) { put(1.8, .2, .05, DK, 0, .72, 2.19, false); for (const x of [-.74, -.46, .46, .74]) head(.2, .12, .1, x, .72, 2.2); },
    pilotos(put, tail) { put(1.8, .26, .05, DK, 0, .84, -2.19, false); for (const s of SS) { tail(.22, .2, .08, s * .74, .84, -2.21); tail(.17, .16, .08, s * .47, .84, -2.21); } },
    draw(put, P) {
      put(1.94, .46, 4.4, P.m, 0, .58, 0); put(1.9, .32, 1.1, P.m, 0, .93, -1.6); put(1.9, .08, .3, P.m, 0, 1.13, -2.05);
      flare(put, P.m, 1.09, 1.4, .18, 1.3); flare(put, P.m, 1.13, -1.4, .22, 1.34);
      for (const s of SS) { put(.2, .1, 1.1, P.m, s * .58, 1.0, 1.42); put(.14, .05, .05, HOLE, s * .58, 1.0, 1.98, false); }
      for (const s of SS) { put(.03, .1, .2, HOLE, s * 1.1, .87, .9, false); put(.3, .16, .05, HOLE, s * .72, .46, 2.21, false); }
      put(.8, .16, .05, HOLE, 0, .46, 2.21, false); put(.72, .1, .03, SILV, 0, .46, 2.235, false); put(1.94, .05, .22, CARB, 0, .32, 2.26);
    } },
  prototipo: {   // resistencia: cabina de burbuja estrecha entre aletas altas, aleta de tiburón y ruedas traseras medio tapadas
    ch: { ws: .96, wx: 1.05, vk: 1.1, x: [[0, 0], [.7, .5], [.81, .62], [.9, .96], [.95, 1.02]], y: [[0, 0], [.35, .22], [.77, .46], [1.0, .62], [1.4, 1.04], [2.5, 1.95]], z: [[-2.4, -2.75], [-1.35, -.95], [.55, .82], [2.4, 2.6]] },
    set: { aleron: 'cisne', capo: 'serie' },
    faros(put, head) { for (const s of SS) { put(.24, .2, .04, HOLE, s * .93, 1.03, 2.18, false); for (let i = 0; i < 3; i++) head(.2, .035, .06, s * .93, .97 + i * .06, 2.19); } },
    pilotos(put, tail) { for (const s of SS) { put(.24, .36, .04, DK, s * .93, .98, -2.31, false); tail(.07, .3, .06, s * .99, .98, -2.32); tail(.07, .3, .06, s * .87, .98, -2.32); } },
    draw(put, P) {
      tub(put, P); put(1.84, .2, 1.1, P.m, 0, .86, -1.6);
      for (const s of SS) {
        put(.3, .3, 1.5, P.m, s * .93, 1.0, 1.42); put(.3, .1, .4, P.m, s * .93, .92, 2.24);   // aletas de delante, más altas que el capó
        put(.3, .38, 1.7, P.m, s * .93, 1.02, -1.45); put(.02, .3, .8, P.d, s * 1.085, .92, -1.42, false);   // y de detrás
        for (let i = 0; i < 4; i++) put(.2, .03, .07, HOLE, s * .93, 1.155, 1.62 - i * .16, false);
        put(.05, .55, .5, CARB, s * 1.0, 1.35, -2.2); put(.05, .06, 1.4, P.a, s * 1.0, .42, 0, false);
      }
      put(.07, .5, 1.5, P.m, 0, 1.3, -1.6); put(.075, .08, 1.5, P.a, 0, 1.52, -1.6, false);   // aleta de tiburón
      put(.34, .14, .26, CARB, 0, 1.42, .06); put(.26, .08, .03, HOLE, 0, 1.43, .2, false);
      put(2.1, .05, .5, CARB, 0, .28, 2.36); put(1.9, .06, .5, CARB, 0, .32, -2.3); for (const x of [-.8, -.4, 0, .4, .8]) put(.04, .18, .46, CARB, x, .34, -2.32, false);
    } },
  hiper: {   // el V10 al aire: trompetas y colectores al rojo detrás de la cabina, arbotantes y tomas enormes
    ch: { ws: .98, wx: 1, vk: 1.08, fw: .95, y: [[0, 0], [.35, .27], [.77, .6], [1.0, .8], [1.4, 1.1], [2.5, 2.05]], z: [[-2.4, -2.4], [-1.35, -.75], [.55, .92], [2.4, 2.5]] },
    set: { aleron: 'ninguno', capo: 'carbono', paraT: 'f1' },
    faros(put, head) { for (const s of SS) { put(.56, .16, .05, DK, s * .62, .74, 2.19, false); head(.5, .04, .1, s * .62, .79, 2.2); head(.05, .14, .1, s * .5, .72, 2.2); head(.24, .04, .1, s * .74, .69, 2.2); } },
    pilotos(put, tail) { for (const s of SS) { tail(.6, .045, .08, s * .58, .84, -2.21); tail(.05, .15, .08, s * .44, .76, -2.21); tail(.26, .045, .08, s * .74, .74, -2.21); } },
    draw(put, P, X) {
      tub(put, P); put(1.86, .12, 1.0, P.m, 0, .82, -1.68);
      flare(put, P.m, 1.05, 1.4, .12, 1.16); flare(put, P.m, 1.14, -1.4, .26, 1.4);
      put(1.16, .06, .86, HOLE, 0, .9, -1.72, false);
      put(.5, .2, .74, MET, 0, 1.0, -1.72); for (const s of SS) {
        put(.2, .14, .74, s > 0 ? RED : RED, s * .32, 1.06, -1.72);   // tapas de balancines
        for (let i = 0; i < 5; i++) { const z = -1.44 - i * .14; put(.09, .2, .08, SILV, s * .12, 1.2, z, false); put(.06, .02, .05, HOLE, s * .12, 1.305, z, false); put(.1, .06, .06, 0, s * .47, .98, z, false, X.glow(0xff7a28)); }   // trompetas y colectores
        put(.14, .34, .9, P.m, s * .74, 1.08, -1.62); put(.13, .16, .4, P.m, s * .74, 1.2, -1.36);   // arbotantes
        put(.1, .34, .5, HOLE, s * .94, .62, -.55, false); put(.14, .42, .08, CARB, s * .98, .62, -.28); put(.14, .06, .56, CARB, s * .98, .82, -.55);   // toma lateral
        put(.4, .2, .05, HOLE, s * .66, .5, 2.21, false); put(.4, .03, .07, P.a, s * .66, .5, 2.22, false);
      }
      put(1.5, .16, .04, HOLE, 0, .62, -2.215, false); put(1.9, .05, .3, CARB, 0, .3, 2.3);
    } },
  colalarga: {   // cola larga de los 70: trasera que no se acaba, ruedas carenadas y dos derivas
    ch: { ws: .94, vk: 1.02, x: [[0, 0], [.95, 1.0]], y: [[0, 0], [.35, .28], [.77, .62], [1.0, .82], [1.4, 1.14], [2.5, 2.05]], z: [[-2.4, -3.15], [-1.35, -.95], [.55, .72], [2.4, 2.45]] },
    set: { aleron: 'ninguno', paraT: 'rejilla' },
    faros(put, head, X) { for (const s of SS) { put(.42, .24, .05, DK, s * .66, .74, 2.19, false); head(.18, .16, .1, s * .76, .75, 2.2); put(.14, .14, .06, 0, s * .55, .73, 2.2, false, X.glow(0xffd040)); } },
    pilotos(put, tail) { for (const s of SS) for (let i = 0; i < 3; i++) tail(.13, .13, .08, s * (.32 + i * .22), .8, -2.21); },
    draw(put, P) {
      tub(put, P); put(1.86, .2, 1.1, P.m, 0, .86, -1.6); put(1.5, .14, .7, P.m, 0, 1.02, -1.38); put(1.2, .1, .4, P.m, 0, 1.13, -1.22);
      flare(put, P.m, 1.0, 1.4, .12, 1.2);
      for (const s of SS) {
        put(.22, .12, 1.0, P.m, s * .84, 1.0, 1.42); put(.16, .2, 1.1, P.m, s * .9, .88, -1.45); put(.06, .3, .9, P.m, s * 1.05, .74, -1.42); put(.065, .04, .9, P.a, s * 1.05, .62, -1.42, false);   // aletas y carenado de la rueda trasera
        put(.07, .42, .5, P.m, s * .86, 1.12, -1.98); put(.075, .1, .5, P.a, s * .86, 1.3, -1.98, false);   // derivas
        put(.04, .14, .34, HOLE, s * .955, .64, -.72, false);
      }
      for (let i = 0; i < 4; i++) put(1.1, .03, .05, HOLE, 0, .97, -1.84 - i * .1, false);
      put(1.7, .06, .24, P.a, 0, 1.0, -2.1, false); put(.8, .14, .04, HOLE, 0, .5, 2.21, false);
    } },
};
