// RAREZAS: vehículos enteros que hacen de coche (autobús escolar, perrito caliente, limusina, tanque, tren, anfibio, nave, bomberos,
// carroza dragón, submarino, furgoneta de helados, tuk-tuk pagoda, buggy dinosaurio, carrito del súper, sofá, bañera, pato de goma,
// zapatilla, piano de cola, barco pirata y carroza calabaza)
// y tres deportivos de verdad con más detalle (real: llevan estrella en su icono).
// Solo se ven: la caja de colisión, la física y la conducción son las de cualquier coche, aunque el vehículo sea más largo o más ancho.
// Cada uno es una variante del CUERPO de la clase RAREZAS; car.js no monta el resto de piezas de forma cuando la clase es esta.
// draw(put, P, X): put(w, h, d, color, x, y, z, hull, mat) en metros del coche (+z morro, +x lado izquierdo, y = 0 suelo).
// P: pintura (m principal, d sombra, a acento, gl luna). X: { head, tail } (faros y pilotos que se encienden), glow(color), blink.r/.b (destellos).
// Devuelve { tips, ex }: puntas de las estelas de los trucos y salidas de la llama del turbo.
// ch: ruedas de cada uno (ws radio, vk vía, wz posición de los ejes delantero y trasero; fw y fvk: radio y vía de las de delante
// respecto a las de detrás, fvk 0 junta las dos en una sola; hide: sin ruedas a la vista).
// paint: su pintura de serie (PINTURA «DE SERIE»); set: piezas que se ponen al elegirlo.

const GOLD = 0xe8b840, DK = 0x1c1e2b, MET = 0x5e5a64, SILV = 0xb8bcc8, GREY = 0x8a8e9a, W = 0xf4f4ec, RED = 0xd83a4a, YEL = 0xf2c230, ARCH = 0x0c0c12, TRK = 0x2a2a30;
const SS = [1, -1];

// paso de rueda: hueco oscuro en el costado alrededor de la rueda (k: radio de la rueda / radio de serie)
function arch(put, x, z, k) { for (const s of SS) for (const [h, d, y] of [[.3, .96, .5], [.08, .8, .69], [.06, .52, .76]]) put(.02, h * k, d * k, ARCH, s * x, y * k, z, false); }
// rayas de peligro en diagonal (amarillo y negro) sobre una placa horizontal
function hazard(put, x, y, z, n = 5, px = .08) { put(n * px, .02, n * px, YEL, x, y, z, false); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 4 < 2) put(px, .025, px, DK, x + (i - (n - 1) / 2) * px, y + .003, z + (j - (n - 1) / 2) * px, false); }

export const VEH = {
  bus: { label: 'AUTOBÚS ESCOLAR', paint: { m: 0xf2b42a, d: 0xc8901c, a: DK }, ch: { ws: 1.12, vk: 1.1, wz: [2.1, -1.8] }, set: { ruedas: 'acero' },
    draw(put, P, X) {
      put(1.9, .22, 5.6, DK, 0, .44, -.3, false);   // bastidor
      put(2.16, 1.8, 4.55, P.m, 0, 1.45, -.825); put(2.0, .12, 4.35, P.m, 0, 2.41, -.825);   // caja de pasajeros y techo
      for (const z of [.2, -1.9]) { put(.6, .1, .6, P.d, 0, 2.52, z); put(.5, .03, .5, P.m, 0, 2.58, z, false); }   // escotillas
      put(1.6, .7, 1.4, P.m, 0, .9, 2.15); put(1.42, .1, 1.3, P.m, 0, 1.3, 2.12);   // capó
      for (const s of SS) { put(.32, .5, 1.2, P.m, s * .93, .8, 2.1); put(.04, .07, 4.45, DK, s * 1.09, 1.52, -.83, false); put(.04, .07, 4.45, DK, s * 1.09, 1.2, -.83, false); put(.04, .07, 4.45, DK, s * 1.09, .88, -.83, false); }
      put(1.82, .6, .04, P.gl, 0, 1.78, 1.47, false); put(.06, .6, .05, DK, 0, 1.78, 1.475, false);   // parabrisas partido
      for (const s of SS) for (let i = 0; i < 7; i++) { const z = .55 - i * .52; if (s < 0 && i === 0) continue; put(.04, .5, .4, P.gl, s * 1.085, 1.86, z, false); }
      put(.03, 1.3, .54, P.d, -1.09, 1.3, 1.05, false); for (const dz of [-.12, .12]) put(.035, .9, .2, P.gl, -1.093, 1.45, 1.05 + dz, false);   // puerta (lado derecho)
      put(.04, .32, .32, RED, -1.13, 1.45, .55, false); put(.045, .08, .2, W, -1.133, 1.45, .55, false);   // cartel de STOP plegado
      put(1.0, .5, .04, SILV, 0, .85, 2.86); for (let i = 0; i < 4; i++) put(.9, .03, .045, DK, 0, .68 + i * .12, 2.865, false); for (const x of [-.3, 0, .3]) put(.03, .46, .045, DK, x, .85, 2.865, false);
      for (const s of SS) { put(.26, .24, .04, DK, s * .62, .85, 2.85, false); X.head(.18, .16, .06, s * .62, .85, 2.86); }
      put(2.0, .2, .2, MET, 0, .45, 2.96); put(.4, .12, .02, W, 0, .45, 3.065, false);
      for (const s of SS) {   // luces de aviso arriba: rojas por fuera, ámbar por dentro (delante y detrás)
        for (const z of [1.48, -3.13]) { put(.46, .2, .04, DK, s * .78, 2.18, z, false); put(.14, .13, .03, 0, s * .88, 2.18, z + Math.sign(z) * .02, false, X.glow(0xff3a2a)); put(.14, .13, .03, 0, s * .68, 2.18, z + Math.sign(z) * .02, false, X.glow(0xffb020)); }
        put(.04, .5, .04, DK, s * 1.06, 1.35, 1.6, false); put(.1, .3, .14, DK, s * 1.12, 1.62, 1.65);   // retrovisores
        X.tail(.16, .22, .06, s * .85, .95, -3.12);
      }
      for (const x of [-.18, 0, .18]) put(.08, .06, .03, 0, x, 2.32, 1.49, false, X.glow(0xff8a20));
      put(.9, 1.4, .03, P.d, 0, 1.35, -3.115, false); put(.7, .45, .035, P.gl, 0, 1.8, -3.12, false); put(.04, .04, .16, SILV, .3, 1.3, -3.15, false);   // puerta de emergencia
      put(2.1, .2, .2, DK, 0, .45, -3.13); put(.12, .12, .3, MET, .6, .38, -3.15);
      arch(put, 1.1, -1.8, 1.12); arch(put, 1.095, 2.1, 1.12);
      return { tips: [[1.08, 2.4, -3.0], [-1.08, 2.4, -3.0]], ex: [[.6, .38, -3.32], [.6, .38, -3.32]] };
    } },

  perrito: { label: 'PERRITO CALIENTE', paint: { m: 0xd89a4a, d: 0xb07434, a: YEL }, ch: { ws: 1, vk: 1.02, wz: [1.45, -1.45] }, set: { ruedas: 'serie' },
    draw(put, P, X) {
      const SAU = 0xb8442a, SAU2 = 0x8a3020, SAUH = 0xd05a3a;
      put(1.7, .14, 3.6, DK, 0, .34, 0, false);
      put(2.0, .5, 4.6, P.m, 0, .62, 0); for (const z of [2.38, -2.38]) put(1.8, .4, .2, P.m, 0, .62, z);   // panecillo: base
      for (const s of SS) {   // los dos lados del pan, más altos, abrazando la salchicha
        put(.5, .36, 4.4, P.m, s * .76, 1.0, 0); put(.36, .12, 4.2, P.m, s * .76, 1.23, 0); for (const z of [2.25, -2.25]) put(.4, .28, .2, P.m, s * .76, .98, z);
        put(.03, .05, 4.4, P.d, s * 1.005, .42, 0, false); put(.03, .04, 4.0, P.d, s * 1.005, .86, 0, false);
        for (const [dx, z] of [[-.08, 1.7], [.06, 1.1], [-.04, .4], [.08, -.3], [-.07, -1.0], [.05, -1.7]]) put(.05, .02, .08, 0xf0d8a0, s * (.76 + dx), 1.295, z, false);   // sésamo
      }
      put(.9, .5, 5.2, SAU, 0, 1.05, 0); for (const z of [2.7, -2.7]) put(.7, .36, .2, SAU, 0, 1.05, z); for (const z of [2.84, -2.84]) put(.4, .2, .1, SAU2, 0, 1.05, z);   // salchicha
      put(.5, .04, 4.8, SAUH, 0, 1.31, 0, false); for (const z of [-1.8, -.9, 0, .9, 1.8]) put(.92, .03, .08, SAU2, 0, 1.3, z + .45, false);
      for (let i = 0; i < 10; i++) { const z0 = -2.2 + i * .44, x = (i % 2 ? 1 : -1) * .22; put(.1, .05, .44, P.a, x, 1.335, z0 + .22, false); if (i < 9) put(.54, .05, .1, P.a, 0, 1.335, z0 + .44, false); }   // mostaza en zigzag
      put(1.62, .06, .08, SILV, 0, 1.74, .95); for (const s of SS) put(.06, .44, .08, SILV, s * .78, 1.52, .95); put(1.5, .38, .04, P.gl, 0, 1.53, .95, false);   // parabrisas
      put(2.1, .14, .16, SILV, 0, .42, 2.56); put(2.1, .14, .16, SILV, 0, .42, -2.56);
      for (const s of SS) {
        put(.1, .24, .1, SILV, s * .5, .48, 2.6); put(.1, .24, .1, SILV, s * .5, .48, -2.6);
        put(.28, .26, .04, SILV, s * .72, .76, 2.485, false); X.head(.22, .2, .06, s * .72, .76, 2.49); X.tail(.2, .12, .06, s * .72, .72, -2.49);
        put(.12, .12, .2, SILV, s * .5, .32, -2.56); put(.1, .1, .1, SILV, s * 1.05, 1.0, .8);   // escapes y retrovisores
      }
      arch(put, 1.005, 1.45, 1); arch(put, 1.005, -1.45, 1);
      return { tips: [[1.0, 1.2, -2.2], [-1.0, 1.2, -2.2]], ex: [[.5, .32, -2.68], [-.5, .32, -2.68]] };
    } },

  limusina: { label: 'LIMUSINA', paint: { m: 0x2e2e36, d: 0x1e1e24, a: SILV }, ch: { ws: .95, vk: 1.02, wz: [2.2, -2.2] }, set: { ruedas: 'cromo', faroC: 'xenon' },
    draw(put, P, X) {
      put(1.7, .14, 5.6, DK, 0, .34, 0, false);
      put(2.0, .5, 6.3, P.m, 0, .62, 0);   // casco largo
      put(1.9, .16, 1.6, P.m, 0, .95, 2.35); put(.5, .04, 1.5, P.d, 0, 1.04, 2.35, false); put(1.9, .16, 1.1, P.m, 0, .95, -2.65);   // capó y maletero
      put(1.76, .42, 3.55, P.m, 0, 1.08, -.275); put(1.66, .1, 3.3, P.m, 0, 1.33, -.3); put(.6, .03, .5, 0x101018, 0, 1.39, -.7, false);   // habitáculo, techo y techo solar
      put(1.6, .34, .3, P.gl, 0, 1.08, 1.58); put(1.6, .28, .3, P.gl, 0, 1.06, -2.1);   // lunas delantera y trasera
      for (const s of SS) {
        for (const z of [1.05, -.25, -1.55]) put(.03, .3, z > 1 ? .7 : 1.05, P.gl, s * .885, 1.1, z, false);
        put(.03, .04, 6.0, SILV, s * 1.005, .74, 0, false); put(.03, .06, 4.0, SILV, s * 1.005, .42, 0, false);
        for (const z of [1.45, .25, -.95, -2.05]) put(.025, .48, .025, 0x16161c, s * 1.005, .63, z, false);
        for (const z of [.7, -.5, -1.7]) put(.03, .03, .12, SILV, s * 1.01, .8, z, false);
        put(.14, .1, .12, DK, s * .98, 1.05, 1.3);
        X.head(.34, .16, .06, s * .64, .72, 3.16); put(.16, .06, .03, 0, s * .64, .55, 3.165, false, X.glow(0xffb020)); X.tail(.12, .3, .06, s * .92, .78, -3.16);
        put(.14, .1, .2, SILV, s * .6, .34, -3.3);
      }
      put(.7, .36, .05, SILV, 0, .72, 3.16); for (const x of [-.24, -.12, 0, .12, .24]) put(.03, .3, .055, DK, x, .72, 3.17, false);   // rejilla cromada
      put(.06, .1, .14, SILV, 0, 1.08, 3.0);   // figura del capó
      put(2.04, .18, .24, SILV, 0, .42, 3.24); put(2.04, .18, .24, SILV, 0, .42, -3.24); put(.4, .12, .02, W, 0, .62, -3.205, false);
      put(.03, .5, .03, SILV, -.6, 1.28, -2.6, false);
      arch(put, 1.005, 2.2, .95); arch(put, 1.005, -2.2, .95);
      return { tips: [[.9, 1.3, -2.0], [-.9, 1.3, -2.0]], ex: [[.6, .34, -3.42], [-.6, .34, -3.42]] };
    } },

  tanque: { label: 'TANQUE', paint: { m: 0x7aa83a, d: 0x5a8a2a, a: YEL }, ch: { ws: .9, vk: 1, wz: [1.4, -1.4], hide: true }, set: {},
    draw(put, P, X) {
      for (const s of SS) {   // orugas con ruedas de rodadura y faldón blindado
        put(.48, .62, 4.6, TRK, s * .92, .36, 0); for (const z of [2.36, -2.36]) put(.48, .4, .2, TRK, s * .92, .36, z);
        for (let i = 0; i < 12; i++) put(.5, .04, .16, 0x3a3a42, s * .92, .055, -2.2 + i * .4, false);
        for (let i = 0; i < 5; i++) { const z = -1.6 + i * .8; put(.04, .42, .42, GREY, s * 1.165, .3, z, false); put(.045, .14, .14, MET, s * 1.17, .3, z, false); }
        put(.06, .3, 4.4, P.m, s * 1.18, .64, 0); for (const z of [-1.45, 0, 1.45]) { put(.04, .22, 1.1, GREY, s * 1.215, .64, z, false); for (const dz of [-.45, .45]) put(.02, .04, .04, DK, s * 1.237, .72, z + dz, false); }
      }
      put(2.4, .12, 4.5, P.m, 0, .8, 0);   // guardabarros sobre las orugas
      put(1.7, .34, 3.8, P.m, 0, 1.03, -.2); put(1.7, .2, .4, P.m, 0, .95, 1.85); put(1.7, .12, .3, P.m, 0, .88, 2.15);   // casco y glacis
      for (const s of SS) { put(.2, .16, .04, DK, s * .75, .95, 2.24, false); X.head(.16, .12, .06, s * .75, .95, 2.26); put(.06, .14, .1, GREY, s * .45, .76, 2.3, false); X.tail(.14, .1, .05, s * .75, .95, -2.28); }
      for (const x of [-.42, .42]) { put(.5, .03, .7, DK, x, 1.205, -1.6, false); for (let i = 0; i < 4; i++) put(.5, .02, .05, 0x3a3a42, x, 1.22, -1.86 + i * .17, false); }   // rejillas del motor
      for (const s of SS) hazard(put, s * .92, .87, -1.95);
      put(1.7, .3, .06, P.d, 0, .95, -2.12); for (const s of SS) put(.2, .12, .14, DK, s * .6, 1.15, -2.2);   // tubos de escape
      put(1.5, .46, 1.7, P.m, 0, 1.43, -.25); put(1.2, .1, 1.4, P.m, 0, 1.71, -.25); for (const s of SS) { put(.1, .34, 1.3, P.d, s * .78, 1.4, -.25); put(.04, .22, .7, GREY, s * .84, 1.43, -.2, false); }   // torreta
      put(.6, .36, .3, GREY, 0, 1.42, .74); put(.18, .18, 2.0, P.m, 0, 1.42, 1.85); put(.28, .24, .26, P.d, 0, 1.42, 2.9); put(.1, .1, .02, DK, 0, 1.42, 3.03, false);   // mantelete y cañón
      put(.46, .16, .46, P.d, 0, 1.79, -.6); put(.3, .05, .3, P.m, 0, 1.88, -.6); put(.18, .1, .12, DK, .45, 1.71, .1); put(.03, 1.0, .03, DK, -.5, 2.2, -.9, false);
      return { tips: [[1.15, .8, -2.2], [-1.15, .8, -2.2]], ex: [[.6, 1.15, -2.32], [-.6, 1.15, -2.32]] };
    } },

  tren: { label: 'TREN', paint: { m: 0xeceee6, d: 0xc4c8c0, a: 0x3a6ad8 }, ch: { ws: .78, vk: .95, wz: [1.9, -1.9] }, set: { ruedas: 'acero' },
    draw(put, P, X) {
      put(1.8, .3, 5.2, 0x34343e, 0, .55, 0, false); put(1.4, .26, .9, 0x44474f, 0, .52, 0, false);   // bastidor y equipos de abajo
      for (const z of [1.9, -1.9]) { put(1.6, .14, .3, TRK, 0, .5, z, false); for (const s of SS) put(.06, .16, 1.2, TRK, s * 1.0, .3, z); }   // bojes
      put(2.0, 1.55, 5.0, P.m, 0, 1.42, -.5);   // caja
      put(2.0, 1.55, .3, P.m, 0, 1.42, 2.15); put(1.96, 1.3, .25, P.m, 0, 1.33, 2.42); put(1.9, .9, .25, P.m, 0, 1.13, 2.67); put(1.8, .4, .2, P.m, 0, .9, 2.89); put(1.9, .1, .3, P.m, 0, 2.24, 2.1);   // morro escalonado
      put(1.6, .34, .04, P.gl, 0, 1.78, 2.55, false); put(.5, .13, .03, 0, 0, 2.08, 2.31, false, X.glow(0xfff0b0));   // parabrisas y letrero
      put(.5, .2, .04, DK, 0, 1.2, 2.8, false); for (let i = 0; i < 3; i++) put(.44, .02, .045, 0x44474f, 0, 1.14 + i * .06, 2.805, false);
      for (const s of SS) X.head(.2, .12, .05, s * .55, 1.2, 2.8);
      put(1.82, .1, .21, RED, 0, .78, 2.9, false); put(1.8, .3, .2, DK, 0, .62, 2.95); put(.3, .2, .4, DK, 0, .55, 3.15);   // faldón y enganche
      for (const s of SS) {
        put(.03, .08, 5.3, P.a, s * 1.005, 1.98, -.35, false); put(.03, .1, 5.3, RED, s * 1.005, .95, -.35, false); put(.03, .05, 5.3, P.a, s * 1.005, 1.08, -.35, false);   // franjas
        for (const z of [.8, -1.8]) { put(.03, 1.25, .7, P.d, s * 1.005, 1.3, z, false); for (const dz of [-.17, .17]) put(.035, .42, .24, P.gl, s * 1.01, 1.66, z + dz, false); }   // puertas
        for (const z of [1.65, -.2, -.75, -2.6]) put(.035, .38, z > 1 ? .3 : .42, P.gl, s * 1.01, 1.66, z, false);
        X.tail(.16, .12, .05, s * .6, 1.1, -3.02);
      }
      put(1.2, .4, .03, P.gl, 0, 1.7, -3.015, false); put(.3, .2, .3, DK, 0, .55, -3.1);
      put(.8, .16, .7, 0xd8dcd4, 0, 2.28, -.2); put(.7, .14, .6, SILV, 0, 2.27, -1.3); for (let i = 0; i < 4; i++) put(.6, .02, .05, GREY, 0, 2.37, -.42 + i * .14, false);   // equipos del techo
      put(.6, .08, .3, DK, 0, 2.24, .9); put(.04, .32, .04, GREY, 0, 2.42, .72, false); put(.04, .32, .04, GREY, 0, 2.68, .9, false); put(1.0, .04, .08, GREY, 0, 2.86, .9); for (const s of SS) put(.06, .06, .1, GREY, s * .5, 2.83, .9, false);   // pantógrafo
      return { tips: [[1.0, 2.2, -2.9], [-1.0, 2.2, -2.9]], ex: [[0, 2.9, .9], [0, 2.9, .9]] };   // el turbo saca chispas del pantógrafo
    } },

  anfibio: { label: 'ANFIBIO', paint: { m: 0xf0f0ea, d: 0x24346a, a: RED }, ch: { ws: 1.25, vk: 1.12, wz: [1.35, -1.35] }, set: { ruedas: 'tacos' },
    draw(put, P, X) {
      const OR = 0xff7a20;
      put(1.9, .45, 4.2, P.d, 0, .72, -.1); put(1.5, .35, .4, P.d, 0, .8, 2.15); put(1.0, .25, .35, P.d, 0, .88, 2.5);   // obra viva (azul marino)
      put(2.0, .42, 4.3, P.m, 0, 1.15, -.1); put(1.6, .42, .45, P.m, 0, 1.2, 2.25); put(1.1, .36, .4, P.m, 0, 1.25, 2.65); put(.6, .3, .3, P.m, 0, 1.3, 3.0);   // casco blanco y proa en punta
      for (const s of SS) {
        put(.03, .08, 4.3, P.a, s * 1.005, .98, -.1, false); put(.03, .04, 4.3, SILV, s * 1.005, 1.22, -.1, false);
        const x = s * 1.02, y = 1.12, z = -.4;   // salvavidas
        put(.05, .08, .36, OR, x, y + .18, z, false); put(.05, .08, .36, OR, x, y - .18, z, false); put(.05, .28, .08, W, x, y, z + .18, false); put(.05, .28, .08, W, x, y, z - .18, false);
        put(.42, .2, .4, P.a, s * .4, 1.47, -.15); put(.42, .4, .12, P.a, s * .4, 1.62, -.4);   // asientos
        put(.05, .3, .4, P.gl, s * .72, 1.56, .45, false);
        put(.08, .75, .08, W, s * .75, 1.72, -.85);   // arco
        X.tail(.12, .1, .05, s * .7, 1.15, -2.27); X.head(.14, .1, .05, s * .32, 1.22, 2.86);
      }
      put(1.5, .04, 1.9, P.d, 0, 1.37, -.5, false); put(1.3, .2, .4, P.a, 0, 1.47, -1.3); put(1.3, .36, .12, P.a, 0, 1.6, -1.55);   // bañera y banco
      put(1.4, .16, .2, P.d, 0, 1.45, .45); put(.3, .3, .04, DK, -.4, 1.62, .3, false);   // salpicadero y volante
      put(1.5, .05, .06, W, 0, 1.75, .62); put(1.4, .34, .05, P.gl, 0, 1.56, .6, false);   // parabrisas
      put(1.58, .08, .08, W, 0, 2.1, -.85); put(.04, .6, .04, W, .3, 2.42, -.85, false); put(.16, .08, .16, W, -.3, 2.17, -.85);
      put(.08, .06, .08, 0, .25, 1.48, 2.5, false, X.glow(0x40ff60)); put(.08, .06, .08, 0, -.25, 1.48, 2.5, false, X.glow(0xff3030));   // luces de navegación
      put(.4, .5, .36, 0x34344a, 0, 1.45, -2.45); put(.42, .08, .38, 0x44465a, 0, 1.72, -2.45); put(.12, .6, .12, 0x34344a, 0, .92, -2.5); put(.3, .06, .06, DK, 0, .64, -2.6, false);   // motor fueraborda
      for (const s of SS) put(.02, .06, .22, W, s * .21, 1.5, -2.45, false);
      arch(put, 1.005, 1.35, 1.25); arch(put, 1.005, -1.35, 1.25);
      return { tips: [[.8, 2.1, -.85], [-.8, 2.1, -.85]], ex: [[0, .64, -2.7], [0, .64, -2.7]] };
    } },

  nave: { label: 'NAVE ESPACIAL', paint: { m: 0xe8eaee, d: 0xb8bcc8, a: RED }, ch: { ws: 1, vk: 1, wz: [1.4, -1.4], hide: true }, set: { faroC: 'xenon' },
    draw(put, P, X) {
      const CAN = 0x5aaee8, JET = X.glow(0x50e8ff);
      put(.9, .5, 4.4, P.m, 0, .95, 0); put(.7, .4, .5, P.m, 0, .95, 2.45); put(.45, .3, .4, P.m, 0, .95, 2.88); put(.2, .2, .3, P.m, 0, .95, 3.2);   // fuselaje y morro
      put(.6, .2, 3.0, P.d, 0, 1.3, -.6);
      put(.56, .3, 1.3, CAN, 0, 1.32, 1.2); put(.44, .2, .4, CAN, 0, 1.26, 1.98); put(.3, .02, .7, 0xb8e8ff, .1, 1.475, 1.2, false); put(.58, .04, .06, GREY, 0, 1.48, .9, false);   // cabina
      for (let i = 0; i < 6; i++) {   // ala en delta: escalones que se abren hacia atrás, con franja roja y amarilla
        const z = 1.2 - i * .5, sp = .45 + i * .23; put(2 * sp, .1, .5, P.m, 0, .85, z);
        for (const s of SS) if (sp > .7) { put(.2, .02, .5, P.a, s * (sp - .3), .905, z, false); put(.1, .02, .5, YEL, s * (sp - .45), .905, z, false); }
      }
      for (const s of SS) {
        put(.12, .12, 1.8, GREY, s * 1.62, .9, -.6); put(.06, .06, .5, DK, s * 1.62, .9, .55, false); put(.1, .3, .1, GREY, s * 1.62, .72, -.9);   // cañones en las puntas
        put(.4, .36, .9, GREY, s * .38, .95, -2.2); put(.3, .26, .06, 0, s * .38, .95, -2.66, false, JET);   // motores
        put(.04, .2, .8, DK, s * .46, .98, .2, false);
        X.head(.1, .06, .04, s * .12, .92, 3.08); X.tail(.2, .06, .04, s * 1.2, .85, -1.56);
      }
      put(.1, .5, .8, P.d, 0, 1.55, -1.6); put(.1, .3, .5, P.d, 0, 1.95, -1.85); put(.11, .08, .6, P.a, 0, 2.14, -1.85); put(.11, .06, .3, P.a, 0, 1.82, -1.28, false);   // deriva
      for (const [x, z] of [[.7, 1], [-.7, 1], [.7, -1], [-.7, -1]]) put(.3, .04, .3, 0, x, .66, z, false, JET);   // propulsores de levitación
      return { tips: [[1.62, .9, -1.5], [-1.62, .9, -1.5]], ex: [[.38, .95, -2.75], [-.38, .95, -2.75]] };
    } },

  bomberos: { label: 'BOMBEROS', paint: { m: 0xd83a3a, d: 0xa02434, a: W }, ch: { ws: 1.12, vk: 1.08, wz: [1.95, -1.75] }, set: { ruedas: 'acero' },
    draw(put, P, X) {
      put(1.8, .25, 5.6, DK, 0, .5, 0, false);
      put(2.1, 1.5, 1.7, P.m, 0, 1.3, 2.05); put(1.9, .12, 1.5, P.m, 0, 2.1, 2.0);   // cabina
      put(1.8, .55, .04, P.gl, 0, 1.68, 2.91, false); put(.06, .55, .05, DK, 0, 1.68, 2.915, false);
      put(.8, .5, .04, GREY, 0, .95, 2.91); for (let i = 0; i < 5; i++) put(.72, .03, .045, DK, 0, .77 + i * .09, 2.915, false);
      put(2.1, .28, .22, YEL, 0, .5, 3.0); for (let i = 0; i < 6; i++) { const x = -.75 + i * .3; put(.08, .12, .02, DK, x, .56, 3.115, false); put(.08, .12, .02, DK, x + .06, .44, 3.115, false); }   // parachoques con galones
      put(1.6, .12, .3, DK, 0, 2.22, 2.2); put(.3, .14, .26, 0, 0, 2.3, 2.2, false, X.glow(0xf0f4ff));   // barra de luces
      for (const s of SS) {
        put(.34, .14, .26, 0, s * .6, 2.3, 2.2, false, s > 0 ? X.blink.r : X.blink.b); put(.2, .14, .26, 0, s * .28, 2.3, 2.2, false, s > 0 ? X.blink.b : X.blink.r);
        X.head(.18, .12, .05, s * .7, .85, 2.92); put(.12, .06, .03, 0, s * .7, 1.02, 2.925, false, s > 0 ? X.blink.r : X.blink.b);
        put(.04, .45, .55, P.gl, s * 1.055, 1.68, 2.35, false); put(.04, .45, .4, P.gl, s * 1.055, 1.68, 1.55, false);
        put(.06, .4, .1, DK, s * 1.15, 1.7, 2.6);
        put(.03, .12, 5.9, W, s * 1.055, .86, -.05, false); put(.03, .05, 5.9, YEL, s * 1.055, .75, -.05, false);   // franjas
        for (const z of [.55, -.75, -2.05]) { put(.03, .85, 1.1, SILV, s * 1.055, 1.42, z, false); for (let i = 0; i < 7; i++) put(.035, .02, 1.1, GREY, s * 1.06, 1.06 + i * .12, z, false); }   // persianas
        put(.04, .6, .04, SILV, s * 1.08, 1.35, 1.18, false);
        X.tail(.14, .2, .05, s * .85, .95, -3.03);
      }
      put(2.1, 1.35, 4.15, P.m, 0, 1.275, -.925);   // caja de equipos
      put(.7, .25, .7, GREY, 0, 2.07, -2.5); put(.9, .2, .1, MET, 0, 2.05, 1.0);   // base giratoria y apoyo de la escalera
      for (const s of SS) put(.08, .1, 4.4, SILV, s * .42, 2.24, -.8); for (let i = 0; i < 15; i++) put(.84, .05, .06, SILV, 0, 2.24, -2.9 + i * .3, false);   // escalera
      put(1.6, .08, .3, MET, 0, .55, -3.12); put(.12, .12, .3, MET, -.7, .4, -3.1);
      arch(put, 1.06, 1.95, 1.12); arch(put, 1.06, -1.75, 1.12);
      return { tips: [[.5, 2.24, -2.9], [-.5, 2.24, -2.9]], ex: [[-.7, .4, -3.28], [-.7, .4, -3.28]] };
    } },

  dragon: { label: 'CARROZA DRAGÓN', paint: { m: 0xc83a2a, d: 0x9a2a20, a: GOLD }, ch: { ws: 1, vk: 1.05, wz: [1.7, -1.7] }, set: { ruedas: 'radios' },
    draw(put, P, X) {
      const TEAL = 0x2a9a8a, WOOD = 0x6a3a24, LAMP = X.glow(0xff5a2a);
      put(1.8, .14, 4.8, DK, 0, .36, -.3, false);
      put(2.0, .45, 4.4, P.m, 0, .72, -.4);   // carroza
      for (const s of SS) {
        put(.03, .06, 4.4, P.a, s * 1.005, .95, -.4, false); put(.03, .12, 4.4, 0xf0d070, s * 1.005, .6, -.4, false);   // ribetes y vientre
        for (let i = 0; i < 8; i++) put(.035, .1, .26, P.d, s * 1.006, .78, -2.3 + i * .5 + (i % 2) * .1, false);   // escamas
        put(.1, .3, .3, TEAL, s * .72, 1.25, 2.05);   // aletas de la cara
      }
      for (const z of [.7, -.5]) { put(1.6, .2, .5, WOOD, 0, 1.05, z); put(1.6, .4, .1, WOOD, 0, 1.3, z - .25); }   // bancos
      for (const s of SS) for (const z of [1.1, -1.1]) put(.1, 1.15, .1, P.m, s * .85, 1.52, z);   // pabellón: postes
      put(2.1, .12, 2.6, P.a, 0, 2.15, 0); put(1.8, .18, 2.2, P.m, 0, 2.3, 0); put(1.2, .16, 1.6, P.m, 0, 2.47, 0); put(.5, .14, .9, P.a, 0, 2.62, 0); put(.12, .25, .12, P.a, 0, 2.8, 0);   // tejado
      for (const s of SS) for (const z of [1.3, -1.3]) { put(.14, .14, .14, P.a, s * 1.07, 2.25, z); put(.02, .12, .02, DK, s * .95, 2.03, z * .85, false); put(.18, .24, .18, 0, s * .95, 1.85, z * .85, false, LAMP); put(.12, .04, .12, P.a, s * .95, 1.99, z * .85, false); }   // esquinas y farolillos
      for (let i = 0; i < 9; i++) for (const z of [1.3, -1.3]) put(.06, .1, .04, P.a, -.96 + i * .24, 2.05, z, false);   // flecos
      put(1.7, .5, 1.3, P.m, 0, 1.2, -1.95); put(1.2, .4, .6, P.m, 0, 1.6, -2.7); put(.8, .4, .5, P.m, 0, 2.0, -3.0); put(.5, .4, .4, P.m, 0, 2.35, -3.15);   // lomo y cola que sube
      put(.1, .5, .5, P.a, 0, 2.75, -3.2); put(.1, .3, .3, 0xff8a20, 0, 3.0, -3.3);   // llama de la cola
      for (const [y, z] of [[1.57, -1.5], [1.57, -1.95], [1.57, -2.4], [1.92, -2.75], [2.3, -3.05]]) put(.08, .24, .2, TEAL, 0, y, z);   // púas
      put(1.4, .7, 1.1, P.m, 0, 1.25, 2.35); put(1.0, .35, .7, P.m, 0, 1.35, 3.2);   // cabeza y hocico
      put(.9, .16, .8, P.d, 0, .88, 3.05); put(.86, .18, .6, 0x2a0a10, 0, 1.06, 3.1, false); put(.3, .04, .4, 0xe85a7a, 0, .975, 3.0, false);   // mandíbula, boca y lengua
      for (const x of [-.35, -.12, .12, .35]) { put(.08, .1, .08, W, x, 1.12, 3.4, false); put(.08, .08, .08, W, x * .9, .99, 3.36, false); }   // dientes
      put(.4, .2, .1, P.a, 0, .72, 3.1, false);   // barba
      for (const s of SS) {
        X.head(.14, .1, .06, s * .25, 1.4, 3.56);   // narices
        put(.34, .14, .4, P.m, s * .45, 1.68, 2.55); put(.22, .12, .04, 0, s * .45, 1.6, 2.91, false, X.glow(0x50f0ff)); put(.04, .12, .22, 0, s * .705, 1.55, 2.6, false, X.glow(0x50f0ff));   // cejas y ojos
        put(.1, .1, .5, P.a, s * .35, 1.8, 2.0); put(.1, .1, .3, P.a, s * .35, 1.95, 1.7); put(.08, .2, .08, P.a, s * .35, 2.05, 1.6);   // cuernos
        put(.5, .04, .04, TEAL, s * .75, 1.3, 3.3, false); put(.04, .04, .4, TEAL, s * .98, 1.3, 3.5, false);   // bigotes
        X.tail(.14, .14, .05, s * .6, .8, -2.62); put(.12, .12, .2, P.a, s * .5, .4, -2.66);
      }
      put(1.5, .3, .2, P.a, 0, 1.45, 1.75); put(.08, .2, .2, TEAL, 0, 1.7, 2.2);   // melena
      put(2.0, .12, .12, P.a, 0, .5, -2.62);
      arch(put, 1.005, 1.7, 1); arch(put, 1.005, -1.7, 1);
      return { tips: [[.5, 1.45, -2.6], [-.5, 1.45, -2.6]], ex: [[.5, .4, -2.78], [-.5, .4, -2.78]] };
    } },

  submarino: { label: 'SUBMARINO', paint: { m: 0xf2b42a, d: 0xc8901c, a: 0x7a7e8a }, ch: { ws: 1.15, vk: 1.05, wz: [1.35, -1.35] }, set: { ruedas: 'acero' },
    draw(put, P, X) {
      const DOME = 0x9ad0ec;
      put(1.6, .2, 3.8, DK, 0, .5, -.2, false);
      put(2.0, 1.3, 4.0, P.m, 0, 1.35, -.2); put(1.7, .15, 3.6, P.m, 0, 2.07, -.2); put(1.6, .12, 3.6, P.m, 0, .64, -.2);   // casco
      for (const z of [.9, -1.3]) put(2.04, 1.34, .12, P.a, 0, 1.35, z);   // bandas
      put(2.04, 1.34, .1, P.a, 0, 1.35, 1.8); put(1.8, 1.1, .3, DOME, 0, 1.35, 1.95); put(1.6, .9, .25, DOME, 0, 1.35, 2.22); put(1.2, .6, .2, DOME, 0, 1.35, 2.44);   // cúpula de cristal
      put(.3, .2, .02, W, .4, 1.6, 2.355, false); put(.14, .1, .02, W, .3, 1.5, 2.545, false);   // brillo
      put(1.6, .2, .3, P.a, 0, .62, 1.95);
      for (const s of SS) {
        X.head(.18, .14, .06, s * .6, .62, 2.12);
        put(.03, .1, 4.0, P.a, s * 1.005, .95, -.2, false);
        for (const z of [.45, -.2, -.85]) { put(.04, .4, .4, P.a, s * 1.01, 1.45, z, false); put(.05, .28, .28, DOME, s * 1.015, 1.45, z, false); }   // ojos de buey
        X.tail(.12, .12, .05, s * .55, .95, -2.61);
      }
      put(.8, .6, 1.2, P.m, 0, 2.45, -.4); put(.7, .08, 1.1, P.a, 0, 2.79, -.4); put(.5, .16, .04, DOME, 0, 2.55, .2, false); put(.36, .06, .36, P.a, 0, 2.82, -.65);   // torreta y escotilla
      put(.1, .7, .1, P.a, .15, 3.1, -.1); put(.1, .1, .3, P.a, .15, 3.45, .05); put(.08, .08, .02, DOME, .15, 3.45, .21, false);   // periscopio
      put(.03, .6, .03, DK, -.2, 3.1, -.7, false); put(.06, .06, .06, 0, -.2, 3.42, -.7, false, X.glow(0xff3030));   // antena
      put(1.6, 1.0, .4, P.m, 0, 1.35, -2.4); put(1.1, .7, .4, P.m, 0, 1.35, -2.8); put(.6, .4, .3, P.m, 0, 1.35, -3.1);   // popa
      put(.08, 1.6, .5, P.a, 0, 1.35, -2.9); put(2.0, .08, .5, P.a, 0, 1.35, -2.9);   // timones
      put(.16, .16, .15, GOLD, 0, 1.35, -3.32); put(.1, .7, .04, GOLD, 0, 1.35, -3.4, false); put(.7, .1, .04, GOLD, 0, 1.35, -3.4, false);   // hélice
      arch(put, 1.005, 1.35, 1.15); arch(put, 1.005, -1.35, 1.15);
      return { tips: [[1.0, 1.35, -2.9], [-1.0, 1.35, -2.9]], ex: [[0, 1.35, -3.45], [0, 1.35, -3.45]] };
    } },

  helados: { label: 'HELADOS', paint: { m: 0xf0ead0, d: 0xc8c0a8, a: 0x8ac8e8 }, ch: { ws: 1, vk: 1.05, wz: [1.7, -1.6] }, set: { ruedas: 'blanca' },
    draw(put, P, X) {
      const PINK = 0xf0a0b8, MINT = 0x9ae0c0, VAN = 0xf8e08a, CONE = 0xd8a050, CONED = 0xb07a34;
      put(1.8, .2, 5.2, DK, 0, .42, -.1, false);
      put(2.1, 1.6, 3.2, P.m, 0, 1.45, -1.1);   // caja
      put(2.0, 1.2, 1.3, P.m, 0, 1.25, 1.15); put(1.9, .1, 1.2, P.m, 0, 1.9, 1.1); put(1.8, .55, 1.0, P.m, 0, .95, 2.3);   // cabina y capó
      put(1.7, .5, .04, P.gl, 0, 1.5, 1.81, false); put(1.0, .3, .04, SILV, 0, .9, 2.81); for (let i = 0; i < 3; i++) put(.9, .03, .045, DK, 0, .82 + i * .08, 2.815, false);
      put(2.0, .16, .18, SILV, 0, .55, 2.85); put(2.0, .16, .16, SILV, 0, .55, -2.75); put(.12, .12, .2, MET, .6, .42, -2.78);
      for (const s of SS) {
        put(.04, .4, .7, P.gl, s * 1.005, 1.5, 1.2, false); put(.1, .2, .12, DK, s * 1.1, 1.45, 1.7);
        put(.03, .16, 3.2, P.a, s * 1.055, .95, -1.1, false); put(.03, .1, 3.2, PINK, s * 1.055, 1.12, -1.1, false); put(.03, .16, 1.3, P.a, s * 1.005, .95, 1.15, false);   // franjas
        put(.03, .14, 3.2, PINK, s * 1.056, 2.12, -1.1, false);
        X.head(.2, .16, .06, s * .65, .95, 2.81); X.tail(.14, .24, .05, s * .85, 1.0, -2.72);
      }
      put(.03, .4, .2, CONE, 1.056, 1.35, -1.0, false); put(.03, .3, .36, PINK, 1.057, 1.7, -1.0, false); put(.03, .24, .3, MINT, 1.057, 1.95, -1.0, false);   // dibujo del helado (lado izquierdo)
      put(.03, .7, 1.8, 0x3a2a2a, -1.055, 1.55, -1.0, false); put(.25, .06, 1.9, P.d, -1.15, 1.18, -1.0);   // ventanilla y mostrador (lado derecho)
      for (let i = 0; i < 6; i++) put(.08, .12, .08, [PINK, MINT, VAN][i % 3], -1.12, 1.27, -1.75 + i * .3, false);
      for (let i = 0; i < 8; i++) { const z = -1.84 + i * .24, c = i % 2 ? W : RED; put(.45, .05, .24, c, -1.28, 2.05, z); put(.04, .1, .24, c, -1.5, 1.98, z, false); }   // toldo
      for (const [w, y, z] of [[1.0, 2.75, -.3], [.85, 2.72, -.9], [.68, 2.66, -1.5], [.5, 2.58, -2.1], [.3, 2.5, -2.6]]) {   // cucurucho tumbado en el techo
        put(w, w, z < -2.5 ? .5 : .6, CONE, 0, y, z); put(w + .02, .04, .5, CONED, 0, y, z, false); put(.04, w + .02, .5, CONED, 0, y, z, false);
      }
      for (const s of SS) put(.1, .5, .1, SILV, s * .3, 2.2, 1.0);
      put(1.3, 1.1, .6, PINK, 0, 2.85, .25); put(1.1, .95, .5, MINT, 0, 2.9, .8); put(.8, .75, .4, VAN, 0, 2.95, 1.22);   // bolas: fresa, menta y vainilla
      put(.2, .25, .12, PINK, .35, 2.25, .55); put(.16, .2, .1, MINT, -.3, 2.4, 1.05);   // goterones
      const SPR = [RED, 0x3a8ad8, YEL, 0x7a4ac8, 0x40c060];
      for (let i = 0; i < 12; i++) { const [y, z, w] = i < 5 ? [3.41, .25, 1.1] : i < 9 ? [3.38, .8, .9] : [3.33, 1.22, .6]; put(.06, .03, .1, SPR[i % 5], ((i * 37) % 10 / 10 - .45) * w, y, z + ((i * 13) % 5 - 2) * .06, false); }   // virutas
      arch(put, 1.005, 1.7, 1); arch(put, 1.055, -1.6, 1);
      return { tips: [[1.05, 2.2, -2.6], [-1.05, 2.2, -2.6]], ex: [[.6, .42, -2.9], [.6, .42, -2.9]] };
    } },

  tuktuk: { label: 'TUK-TUK PAGODA', paint: { m: 0xa82a2a, d: 0x7a1c1c, a: GOLD }, ch: { ws: .95, vk: 1.05, fvk: 0, wz: [1.8, -1.2] }, set: { ruedas: 'cromo' },
    draw(put, P, X) {
      const ROOF = 0x24242c, WOOD = 0x6a3a24, LAMP = X.glow(0xff5a2a), JET = X.glow(0x50e8ff);
      put(.4, .12, .7, P.m, 0, .78, 1.8); for (const s of SS) put(.06, .5, .06, SILV, s * .22, .55, 1.8, false);   // guardabarros y horquilla de la rueda de delante
      put(1.2, .3, 1.0, P.m, 0, .75, .9); put(1.4, .9, .4, P.m, 0, 1.3, 1.3); put(1.3, .5, .04, P.gl, 0, 2.0, 1.3, false);   // morro y parabrisas
      put(.34, .34, .06, SILV, 0, 1.3, 1.52); X.head(.26, .26, .06, 0, 1.3, 1.54);   // faro central
      put(.8, .06, .06, SILV, 0, 1.8, 1.0); put(.06, .3, .06, SILV, 0, 1.65, 1.1, false); put(.5, .2, .4, WOOD, 0, 1.2, .5);   // manillar y asiento
      put(1.9, .7, 2.3, P.m, 0, 1.0, -.75); put(1.5, .2, .6, WOOD, 0, 1.45, -1.2); put(1.5, .5, .12, WOOD, 0, 1.65, -1.5);   // caja de pasajeros y banco
      for (const s of SS) {
        put(.03, .06, 2.3, P.a, s * .955, 1.3, -.75, false); put(.03, .3, .3, P.a, s * .955, 1.0, -.75, false);
        for (const z of [1.2, -1.8]) put(.1, 1.2, .1, P.m, s * .85, 1.9, z);   // postes
        put(.34, .34, 1.2, SILV, s * 1.15, 1.05, -1.0); put(.36, .36, .08, DK, s * 1.15, 1.05, -.38); put(.24, .24, .06, 0, s * 1.15, 1.05, -1.63, false, JET); put(.2, .1, .3, GREY, s * 1.0, 1.05, -1.0);   // reactores
        X.tail(.12, .12, .05, s * .7, 1.0, -1.91);
        for (const z of [1.53, -2.13]) put(.14, .18, .14, P.a, s * 1.18, 2.62, z);   // esquinas levantadas
        for (const z of [.98, -1.58]) put(.12, .14, .12, P.a, s * .88, 2.98, z);
        for (const z of [1.35, -1.95]) { put(.02, .2, .02, DK, s * 1.02, 2.38, z, false); put(.16, .22, .16, 0, s * 1.02, 2.17, z, false, LAMP); put(.1, .04, .1, P.a, s * 1.02, 2.3, z, false); }   // farolillos
      }
      put(2.3, .12, 3.6, ROOF, 0, 2.55, -.3); put(2.34, .05, 3.64, P.a, 0, 2.48, -.3, false); put(1.9, .18, 3.1, ROOF, 0, 2.7, -.3);   // pagoda: primer piso
      put(1.7, .1, 2.5, ROOF, 0, 2.9, -.3); put(1.74, .04, 2.54, P.a, 0, 2.84, -.3, false); put(1.3, .18, 2.0, ROOF, 0, 3.04, -.3);   // segundo
      put(.9, .1, 1.4, ROOF, 0, 3.2, -.3); put(.5, .16, .8, ROOF, 0, 3.32, -.3); put(.14, .14, .14, P.a, 0, 3.47, -.3); put(.08, .3, .08, P.a, 0, 3.68, -.3); put(.12, .08, .12, P.a, 0, 3.85, -.3);   // remate
      arch(put, .955, -1.2, .95);
      return { tips: [[1.18, 2.62, -2.13], [-1.18, 2.62, -2.13]], ex: [[1.15, 1.05, -1.7], [-1.15, 1.05, -1.7]] };
    } },

  dino: { label: 'DINOBUGGY', paint: { m: 0x4a8a3a, d: 0x346a2a, a: 0xff7a20 }, ch: { ws: 1.25, vk: 1.12, wz: [1.6, -1.5] }, set: { ruedas: 'tacos' },
    draw(put, P, X) {
      const BONE = 0xf0e8d0;
      put(1.4, .2, 4.4, GREY, 0, .6, -.1, false);
      put(1.6, .55, 3.2, P.m, 0, 1.05, -.3); put(1.4, .4, .5, P.m, 0, .95, 1.55);   // casco blindado
      put(.7, .4, .6, P.m, 0, 1.15, 1.9); put(.9, .5, .8, P.m, 0, 1.2, 2.5); put(.7, .35, .4, P.m, 0, 1.12, 3.05); put(.7, .12, .5, P.d, 0, .88, 2.85);   // cuello, cabeza, hocico y mandíbula
      for (const x of [-.25, -.08, .08, .25]) put(.06, .08, .06, W, x, .98, 3.08, false);   // dientes
      for (const s of SS) {
        for (const z of [.8, -.3, -1.4]) { put(.1, .4, 1.0, P.d, s * .82, 1.05, z); for (const dz of [-.35, .35]) put(.02, .05, .05, GREY, s * .875, 1.15, z + dz, false); }   // placas del costado
        put(.03, .12, 3.2, 0x8ac860, s * .805, .83, -.3, false);
        put(.04, .12, .16, 0, s * .455, 1.32, 2.7, false, X.glow(0xffd020)); put(.2, .08, .2, P.d, s * .35, 1.5, 2.65);   // ojos
        X.head(.12, .08, .05, s * .2, 1.2, 3.26);
        for (const z of [.2, -.9]) put(.08, .9, .08, GREY, s * .65, 1.77, z); put(.08, .08, 1.2, GREY, s * .65, 2.2, -.35);   // jaula
        put(.45, .3, .45, DK, s * .3, 1.45, -.4); put(.45, .5, .1, DK, s * .3, 1.7, -.65);   // asientos
        put(.12, .12, .6, GREY, s * .5, .7, -2.0); X.tail(.12, .1, .05, s * .6, 1.05, -1.91);   // tubos y pilotos
        for (const [z, h] of [[-1.1, .45], [-1.5, .55], [-1.9, .4]]) put(.08, h, .35, P.a, s * .25, 1.325 + h / 2, z + (s > 0 ? 0 : .2));   // placas del lomo
        for (const z of [.7, 1.1]) put(.08, .3, .3, P.a, s * .2, 1.48, z);
        put(.4, .06, .06, BONE, s * .4, 1.4, -3.15); put(.35, .06, .06, BONE, s * .35, 1.45, -3.4);   // púas de la cola
      }
      for (const z of [.2, -.9]) put(1.38, .08, .08, GREY, 0, 2.2, z);
      put(.3, .3, .04, DK, .3, 1.6, .15, false);
      put(.8, .4, .6, P.m, 0, 1.15, -2.2); put(.6, .32, .6, P.m, 0, 1.25, -2.75); put(.4, .24, .5, P.m, 0, 1.35, -3.25);   // cola
      for (const z of [-2.3, -2.8]) put(.06, .25, .25, P.a, 0, 1.5, z);
      return { tips: [[.25, 1.85, -1.5], [-.25, 1.85, -1.5]], ex: [[.5, .7, -2.32], [-.5, .7, -2.32]] };
    } },

  carrito: { label: 'CARRITO DEL SÚPER', paint: { m: 0xc8ccd4, d: 0x9a9ea8, a: RED }, ch: { ws: 1.3, vk: 1.15, fw: .4, fvk: .7, wz: [2.0, -1.3] }, set: { ruedas: 'cromo' },
    draw(put, P, X) {
      const z0 = -.4, z1 = 2.3, zc = (z0 + z1) / 2, L = z1 - z0;
      for (const y of [.55, .8, 1.05, 1.3]) for (const s of SS) put(.04, .04, L, P.m, s * .8, y, zc, false);   // cesta de alambre: costados
      for (const s of SS) for (let i = 0; i <= 12; i++) put(.03, 1.04, .03, P.m, s * .8, 1.07, z0 + i * L / 12, false);
      for (const z of [z0, z1]) { for (const y of [.55, .8, 1.05, 1.3]) put(1.64, .04, .04, P.m, 0, y, z, false); for (let i = 0; i <= 8; i++) put(.03, 1.04, .03, P.m, -.8 + i * .2, 1.07, z, false); }   // delante y detrás
      for (let i = 0; i <= 8; i++) put(.03, .03, L, P.m, -.8 + i * .2, .55, zc, false); for (let i = 0; i <= 8; i++) put(1.6, .03, .03, P.m, 0, .55, z0 + i * L / 8, false);   // fondo
      for (const s of SS) { put(.08, .08, L + .1, P.m, s * .8, 1.6, zc); for (const z of [z1 + .02, z0 - .02]) put(.12, .12, .12, P.a, s * .8, 1.62, z); }   // borde y tapones rojos
      for (const z of [z1 + .02, z0 - .02]) put(1.68, .08, .08, P.m, 0, 1.6, z);
      for (const s of SS) { put(.06, .06, .4, P.m, s * .75, 1.7, -.6); put(.08, .08, 2.6, P.d, s * .6, .45, .9); put(.06, .3, .06, P.d, s * .708, .32, 2.0, false); put(.16, .16, .06, DK, s * .5, .75, 2.34, false); X.head(.12, .12, .05, s * .5, .75, 2.36); }
      put(1.6, .12, .12, P.a, 0, 1.8, -.8); put(.3, .12, .02, W, 0, 1.8, -.865, false);   // asa
      put(.6, .25, .6, P.a, 0, .7, .6); put(.6, .7, .15, P.a, 0, 1.05, .25); put(.4, .2, .12, P.a, 0, 1.5, .25);   // asiento de carreras
      put(.05, .05, .5, GREY, 0, 1.0, 1.5, false); put(.35, .35, .04, DK, 0, 1.15, 1.3, false);   // volante
      put(1.2, .1, 1.8, P.d, 0, .7, -1.2, false); put(1.8, .1, .1, DK, 0, .47, -1.3, false);   // bancada y eje
      put(.8, .5, 1.0, 0x3a3a42, 0, 1.0, -1.2); for (const s of SS) put(.2, .15, .9, P.a, s * .3, 1.3, -1.2);   // V8 y tapas de balancines
      put(.6, .35, .6, SILV, 0, 1.45, -1.2); put(.5, .3, .35, DK, 0, 1.75, -1.1); put(.4, .04, .25, SILV, 0, 1.92, -1.1, false); put(.5, .3, .06, DK, 0, 1.45, -.85);   // compresor y toma
      for (const s of SS) { for (let i = 0; i < 4; i++) put(.35, .07, .07, SILV, s * .55, 1.0, -.85 - i * .22, false); put(.14, .14, .5, SILV, s * .72, .92, -1.85); }   // colectores
      for (const s of SS) { put(.06, .8, .06, DK, s * .4, 1.6, -2.1); put(.04, .4, .7, P.a, s * 1.1, 2.0, -2.2); X.tail(.2, .06, .04, s * .7, 1.98, -2.51); }
      put(2.2, .08, .6, P.a, 0, 2.05, -2.2);   // alerón
      return { tips: [[1.1, 2.05, -2.2], [-1.1, 2.05, -2.2]], ex: [[.72, .92, -2.12], [-.72, .92, -2.12]] };
    } },

  sofa: { label: 'SOFÁ', paint: { m: 0xa84a3a, d: 0x8a3a2c, a: 0xc89a5a }, ch: { ws: .95, vk: 1, wz: [1.5, -1.5] }, set: { ruedas: 'cromo' },
    draw(put, P, X) {
      const WOOD = 0x8a5a30, CUSH = 0xb85a48;
      put(2.0, .2, 4.6, 0x4a4a52, 0, .5, 0); put(2.1, .16, .2, SILV, 0, .5, 2.4); put(2.1, .16, .2, SILV, 0, .5, -2.4);   // plataforma y parachoques
      put(1.4, .4, .3, P.m, 0, .8, 2.2);
      for (const s of SS) {
        put(.32, .3, 1.0, P.m, s * .9, .85, 1.5);   // aletas delanteras
        put(.26, .24, .04, SILV, s * .5, .82, 2.355, false); X.head(.2, .18, .06, s * .5, .82, 2.36);
        X.tail(.14, .1, .05, s * .75, .6, -2.31); put(.1, .1, .3, SILV, s * .5, .38, -2.3);
        put(.25, .55, 1.6, P.m, s * .95, 1.0, -.8); put(.3, .12, 1.6, P.d, s * .95, 1.3, -.8);   // brazos
        put(.86, .16, 1.2, CUSH, s * .45, 1.02, -.7); put(.86, .6, .12, CUSH, s * .45, 1.3, -1.33);   // cojines
        for (const x of [.25, .65]) for (const y of [1.15, 1.45]) put(.05, .05, .03, P.d, s * x, y, -1.265, false);   // botones
        for (let i = 0; i < 5; i++) put(.03, .08, .03, SILV, s * (.08 + i * .06), 1.45 + i * .08, 1.4, false);   // antena de cuernos
      }
      put(1.9, .35, 1.3, P.m, 0, .78, -.75); put(1.9, .9, .35, P.m, 0, 1.25, -1.55);   // sofá: asiento y respaldo
      put(.4, .36, .12, 0xe0b040, .55, 1.25, -1.2);   // cojín
      put(1.0, .8, .7, WOOD, 0, 1.0, 1.4); put(.7, .5, .04, 0, -.08, 1.05, 1.04, false, X.glow(0x60e0ff)); for (const y of [1.2, 1.0]) put(.08, .08, .04, DK, .38, y, 1.03, false);   // tele de madera mirando al sofá
      for (const y of [.8, .95, 1.1]) put(.6, .04, .03, DK, 0, y, 1.76, false);
      put(.05, .6, .05, GREY, .45, .9, .6); put(.4, .4, .04, DK, .45, 1.25, .55, false);   // volante
      put(.3, .06, .3, P.a, -.85, .63, -1.95); put(.05, 1.7, .05, P.a, -.85, 1.45, -1.95); put(.5, .36, .5, 0, -.85, 2.4, -1.95, false, X.glow(0xffd890)); put(.3, .04, .3, P.a, -.85, 2.6, -1.95, false);   // lámpara de pie
      put(.3, .4, .3, WOOD, .85, .8, -2.0); put(.08, .1, .08, W, .85, 1.05, -2.0, false);   // mesita y taza
      return { tips: [[.95, 1.3, -1.6], [-.95, 1.3, -1.6]], ex: [[.5, .38, -2.47], [-.5, .38, -2.47]] };
    } },

  banera: { label: 'BAÑERA', paint: { m: 0xf4f4ee, d: 0xd0d0c8, a: GOLD }, ch: { ws: .95, vk: 1.08, wz: [1.5, -1.5] }, set: { ruedas: 'radios' },
    draw(put, P, X) {
      const FOAM = [0xd8f0fa, 0xb8e4f4, 0xffffff];
      for (const s of SS) put(.1, .1, 4.0, GREY, s * .5, .45, 0);
      for (const z of [1.5, -1.5]) put(1.1, .08, .08, GREY, 0, .45, z);
      put(.2, .2, 1.2, SILV, 0, .35, -.6);   // silenciador
      put(1.4, .2, 3.2, P.m, 0, .8, 0); put(1.6, .6, 3.6, P.m, 0, 1.2, 0); for (const z of [1.9, -1.9]) put(1.4, .5, .2, P.m, 0, 1.25, z);   // bañera
      put(1.7, .1, 3.8, P.m, 0, 1.55, 0); for (const z of [2.0, -2.0]) put(1.5, .1, .2, P.m, 0, 1.55, z);   // borde
      for (const s of SS) {
        put(.03, .04, 3.8, P.a, s * .86, 1.52, 0, false);
        for (const z of [.9, -.9]) { put(.2, .25, .2, P.a, s * .6, .62, z); put(.26, .06, .26, P.a, s * .6, .52, z); }   // patas de garra
        put(.1, .1, .6, SILV, s * .3, .35, -2.1);   // escapes
        X.head(.14, .14, .05, s * .45, 1.2, 2.01); X.tail(.14, .1, .05, s * .45, 1.2, -2.01);
        put(.08, .1, .08, P.a, s * .15, 1.65, -1.85);   // grifos
      }
      for (const s of SS) put(1.72, .04, .03, P.a, 0, 1.52, s * 2.11, false);
      for (const [x, z, w, i] of [[.4, .8, .5, 0], [-.3, .5, .6, 1], [.1, -.3, .55, 2], [-.45, -.6, .45, 0], [.45, -.9, .5, 1], [0, 1.3, .4, 2], [-.2, -1.4, .5, 0], [.3, .1, .4, 1], [-.4, 1.1, .35, 2]]) put(w, w * .6, w, FOAM[i], x, 1.6 + w * .3, z);   // espuma
      put(.4, .3, .45, YEL, 0, 1.75, 1.85); put(.26, .26, .26, YEL, 0, 2.0, 2.0); put(.14, .06, .12, 0xff8a20, 0, 1.97, 2.18); put(.12, .12, .1, YEL, 0, 1.88, 1.6);   // patito
      for (const s of SS) put(.03, .05, .05, DK, s * .13, 2.05, 2.05, false);
      put(.05, .5, .05, GREY, .45, 1.75, 1.3); put(.36, .36, .04, DK, .45, 1.95, 1.2, false);   // volante
      put(.06, 1.3, .06, P.a, 0, 2.1, -1.9); put(.06, .06, .4, P.a, 0, 2.75, -1.72); put(.3, .06, .3, P.a, 0, 2.72, -1.5);   // ducha
      for (const [x, y, z] of [[.6, 2.3, .2], [-.5, 2.5, -.4], [.2, 2.8, -1.0], [-.15, 2.2, .9]]) put(.14, .14, .14, 0xe8f8ff, x, y, z, false);   // pompas
      return { tips: [[.85, 1.6, -1.8], [-.85, 1.6, -1.8]], ex: [[.3, .35, -2.42], [-.3, .35, -2.42]] };
    } },
  // ★ deportivos de verdad: coches con mucho más detalle que las piezas genéricas (real: estrella en su icono del taller); sin logotipos ni nombres de marca
  berlinetta: { label: 'BERLINETTA', real: true, paint: { m: 0xd8262a, d: 0xa81c22, a: DK }, ch: { ws: .95, vk: 1.04, wz: [1.35, -1.3] }, set: { ruedas: 'cinco', llantaC: 'plata' },
    draw(put, P, X) {
      const MESH = 0x24242a, LEX = 0x5a6a7a;
      put(1.8, .12, 4.3, DK, 0, .24, 0, false);
      put(1.96, .42, 4.3, P.m, 0, .46, -.05); put(1.9, .3, .2, P.m, 0, .45, 2.2);   // carrocería y morro en cuña
      put(1.84, .06, 1.1, P.m, 0, .7, 1.6); put(1.86, .1, .85, P.m, 0, .72, .75);   // capó
      put(1.9, .04, .14, DK, 0, .27, 2.24); put(1.3, .12, .04, DK, 0, .4, 2.305, false); put(1.1, .05, .04, DK, 0, .53, 2.305, false);   // labio y tomas de delante
      for (const s of SS) {
        put(.34, .12, 1.0, P.m, s * .82, .73, 1.35);   // aletas
        put(.34, .14, .04, DK, s * .68, .56, 2.305, false); X.head(.26, .08, .05, s * .68, .56, 2.31); put(.12, .05, .03, 0, s * .68, .46, 2.31, false, X.glow(0xffa020));   // faros fijos e intermitentes
        put(.3, .02, .32, 0xb81e24, s * .62, .735, 1.95, false);   // tapas de los faros escamoteables
        put(.16, .02, .24, DK, s * .3, .735, 1.55, false); put(.08, .02, .12, DK, s * .3, .735, 1.72, false);   // NACA del capó
        put(.06, .33, .24, P.m, s * .73, .88, -.13); put(.06, .22, .24, P.m, s * .73, .82, .11);   // montantes
        put(.03, .28, .7, P.gl, s * .745, .95, -.65, false); put(.03, .16, .18, P.gl, s * .745, 1.0, -1.12, false);   // ventanillas
        put(.04, .08, .04, P.m, s * .8, .86, .22); put(.14, .1, .16, P.m, s * .88, .92, .22);   // retrovisores
        put(.36, .32, 1.9, P.m, s * .8, .83, -1.2);   // flancos que abrazan la cabina
        put(.03, .03, 4.0, DK, s * .985, .42, -.05, false); put(.03, .3, .03, DK, s * .985, .52, .3, false); put(.03, .02, .5, DK, s * .985, .6, -.05, false);   // filo, puerta y raya
        put(.03, .08, .4, DK, s * .985, .62, -.45, false); put(.03, .16, .32, DK, s * .985, .55, -.92, false); put(.015, .04, .16, DK, s * .98, .7, -.92, false);   // tomas laterales
        for (let i = 0; i < 4; i++) put(.03, .18, .04, DK, s * .985, .74, -1.88 - i * .08, false);   // rendijas traseras
        put(.12, .35, .4, P.m, s * .9, 1.12, -2.05);   // patas del alerón
        X.tail(.14, .14, .05, s * .48, .66, -2.22); X.tail(.14, .14, .05, s * .74, .66, -2.22);   // pilotos redondos
        put(.03, .02, .06, W, s * .985, .5, -1.6, false);
      }
      put(1.48, .44, 1.0, P.m, 0, .89, -.75); put(1.3, .06, .8, P.m, 0, 1.13, -.75);   // cabina y techo
      put(1.44, .33, .24, P.gl, 0, .88, -.13); put(1.44, .22, .24, P.gl, 0, .82, .11); put(1.42, .11, .24, P.gl, 0, .77, .35);   // parabrisas
      put(.55, .02, .03, DK, .18, .94, -.02, false);   // limpia
      put(1.24, .3, 1.0, P.m, 0, .8, -1.7); put(1.1, .04, .85, LEX, 0, .95, -1.7, false); for (let i = 0; i < 6; i++) put(1.1, .03, .05, DK, 0, .975, -2.05 + i * .14, false);   // tapa del motor con lamas
      put(1.96, .08, .45, P.m, 0, 1.32, -2.05); put(1.96, .06, .06, P.m, 0, 1.38, -2.25);   // alerón
      put(1.8, .3, .04, MESH, 0, .62, -2.205, false); put(1.6, .1, .06, DK, 0, .32, -2.2);   // rejilla trasera y difusor
      for (const x of [-.12, 0, .12]) put(.1, .1, .12, SILV, x, .42, -2.22);   // tres escapes
      arch(put, .985, 1.35, .95); arch(put, .985, -1.3, .95);
      return { tips: [[.98, 1.32, -2.05], [-.98, 1.32, -2.05]], ex: [[.12, .42, -2.32], [-.12, .42, -2.32]] };
    } },

  biturbo: { label: 'BITURBO', real: true, paint: { m: 0xf07a1e, d: 0xc85c12, a: DK }, ch: { ws: .95, vk: 1.02, wz: [1.4, -1.35] }, set: { ruedas: 'cinco', llantaC: 'grafito' },
    draw(put, P, X) {
      put(1.8, .12, 4.3, DK, 0, .24, 0, false);
      put(1.96, .4, 4.3, P.m, 0, .47, 0); put(1.86, .3, .15, P.m, 0, .47, 2.22); put(1.6, .22, .1, P.m, 0, .46, 2.33);   // carrocería y morro redondeado
      put(.8, .16, .04, DK, 0, .38, 2.385, false); put(.7, .12, .02, SILV, 0, .38, 2.39, false); for (let i = 0; i < 4; i++) put(.7, .015, .025, GREY, 0, .335 + i * .03, 2.395, false);   // intercooler
      put(1.9, .04, .12, DK, 0, .26, 2.28);
      put(1.84, .1, 1.5, P.m, 0, .72, 1.35); put(1.7, .06, .3, P.m, 0, .69, 2.1);   // capó
      for (const s of SS) {
        put(.24, .1, .04, DK, s * .62, .36, 2.3, false); put(.08, .06, .03, 0, s * .62, .45, 2.3, false, X.glow(0xffa020));   // tomas de los lados e intermitentes
        put(.36, .16, .04, DK, s * .62, .66, 2.17, false); X.head(.3, .12, .06, s * .62, .66, 2.18);   // faros
        put(.3, .1, 1.0, P.m, s * .84, .72, 1.4); put(.3, .12, 1.2, P.m, s * .84, .73, -1.4);   // aletas
        put(.2, .02, .2, DK, s * .25, .775, 1.2, false); put(.12, .02, .12, DK, s * .25, .775, 1.38, false); put(.14, .02, .1, DK, s * .55, .775, 1.0, false);   // rejillas del capó
        put(.06, .38, .25, P.m, s * .75, .98, 0); put(.06, .26, .25, P.m, s * .74, .88, .25);   // montantes
        put(.03, .3, .95, P.gl, s * .785, 1.0, -.7, false); put(.035, .05, 1.0, DK, s * .787, .84, -.7, false);   // ventanilla larga
        put(.04, .08, .04, P.m, s * .82, .84, .3); put(.14, .1, .16, P.m, s * .9, .9, .3);
        put(.03, .3, .03, P.d, s * .985, .55, .55, false); put(.03, .03, .12, P.d, s * .985, .62, -.3, false); put(.03, .05, .1, 0, s * .985, .55, 1.95, false, X.glow(0xffa020));   // puerta, tirador y piloto lateral
        put(.03, .05, 2.6, P.d, s * .985, .32, 0, false);
        put(.06, .36, .25, P.m, s * .7, .97, -1.42); put(.06, .24, .25, P.m, s * .69, .9, -1.67);
        put(.1, .32, .2, P.m, s * .82, .92, -2.0); put(.1, .2, .34, P.m, s * .86, 1.12, -2.05);   // patas del alerón de arco
        X.tail(.22, .14, .05, s * .7, .6, -2.17); X.tail(.16, .12, .05, s * .4, .6, -2.17);   // pilotos redondos
      }
      put(1.56, .5, 1.2, P.m, 0, .95, -.7); put(1.4, .08, 1.1, P.m, 0, 1.24, -.75);   // cabina burbuja
      put(1.5, .38, .25, P.gl, 0, .98, 0); put(1.48, .26, .25, P.gl, 0, .88, .25); put(1.46, .14, .25, P.gl, 0, .8, .48);   // parabrisas
      put(.6, .02, .03, DK, .2, 1.0, .12, false);
      put(1.42, .36, .25, P.gl, 0, .97, -1.42); put(1.4, .24, .25, P.gl, 0, .9, -1.67); put(1.36, .12, .25, P.gl, 0, .82, -1.92);   // luna trasera
      put(1.88, .12, .3, P.m, 0, .73, -2.05); put(1.8, .06, .34, P.m, 0, 1.25, -2.05);   // maletero y alerón
      put(1.8, .22, .04, 0x3a1414, 0, .6, -2.16, false); put(1.92, .16, .12, P.m, 0, .38, -2.18);   // franja de pilotos y paragolpes
      put(.16, .16, .12, SILV, -.55, .32, -2.24); put(1.4, .06, .06, DK, 0, .28, -2.2);   // escape gordo
      arch(put, .985, 1.4, .95); arch(put, .985, -1.35, .95);
      return { tips: [[.9, 1.25, -2.05], [-.9, 1.25, -2.05]], ex: [[-.55, .32, -2.32], [-.55, .32, -2.32]] };
    } },

  gtazul: { label: 'COUPÉ GT', real: true, paint: { m: 0x2a5ac8, d: 0x1c3e98, a: GOLD }, ch: { ws: .96, vk: 1.02, wz: [1.42, -1.38] }, set: { ruedas: 'cinco', llantaC: 'oro' },
    draw(put, P, X) {
      put(1.8, .12, 4.4, DK, 0, .24, 0, false);
      put(1.94, .44, 4.4, P.m, 0, .5, 0); put(1.9, .3, .12, P.m, 0, .44, 2.26);   // carrocería cuadrada y paragolpes
      put(1.94, .04, .2, DK, 0, .27, 2.28); put(.9, .14, .02, SILV, 0, .4, 2.325, false); for (let i = 0; i < 4; i++) put(.9, .015, .025, GREY, 0, .35 + i * .033, 2.33, false);   // labio e intercooler
      put(.7, .12, .04, DK, 0, .64, 2.205, false); put(.12, .04, .02, RED, 0, .64, 2.23, false);   // rejilla
      put(1.86, .1, 1.55, P.m, 0, .77, 1.4); for (let i = 0; i < 4; i++) put(.07, .03, .5, DK, -.12 + i * .12, .825, 1.3, false);   // capó con rendijas
      for (const s of SS) {
        put(.46, .14, .04, DK, s * .64, .64, 2.205, false); X.head(.42, .1, .06, s * .64, .64, 2.21);   // faros alargados
        put(.16, .08, .03, 0, s * .66, .42, 2.325, false, X.glow(0xfff0d0)); put(.18, .08, .03, DK, s * .66, .32, 2.325, false);   // antinieblas y tomas
        put(.26, .08, 1.0, P.m, s * .86, .76, 1.42); put(.26, .08, 1.0, P.m, s * .86, .76, -1.38);   // aletas ensanchadas
        put(.06, .36, .2, P.m, s * .77, 1.05, .35); put(.06, .2, .2, P.m, s * .76, .92, .55);   // montantes
        put(.03, .3, .65, P.gl, s * .805, 1.05, -.15, false); put(.03, .26, .45, P.gl, s * .805, 1.05, -.9, false);   // ventanillas
        put(.04, .08, .04, P.m, s * .84, .88, .4); put(.14, .1, .16, P.m, s * .92, .94, .4);
        put(.03, .38, .03, P.d, s * .975, .56, .55, false); put(.03, .38, .03, P.d, s * .975, .56, -.62, false); put(.03, .03, .12, P.d, s * .975, .66, -.4, false);   // puerta y tirador
        put(.03, .06, 2.4, DK, s * .975, .32, 0, false); put(.03, .04, .08, 0, s * .975, .58, 2.0, false, X.glow(0xffa020)); put(.03, .04, .08, 0, s * .975, .58, -2.0, false, X.glow(0xff3a2a));
        put(.06, .3, .22, P.m, s * .73, 1.08, -1.46); put(.06, .16, .2, P.m, s * .72, .95, -1.66);
        put(.1, .3, .14, P.m, s * .7, 1.0, -2.05); put(.04, .12, .32, P.m, s * .95, 1.16, -2.08);   // patas y derivas del alerón
        X.tail(.18, .18, .05, s * .7, .68, -2.21); X.tail(.16, .16, .05, s * .45, .68, -2.21);   // cuatro pilotos redondos
      }
      put(1.6, .52, 1.6, P.m, 0, 1.02, -.55); put(1.5, .06, 1.3, P.m, 0, 1.3, -.6);   // cabina y techo
      put(1.5, .36, .2, P.gl, 0, 1.05, .35); put(1.48, .2, .2, P.gl, 0, .92, .55); put(.6, .02, .03, DK, .2, 1.0, .5, false);   // parabrisas y limpia
      put(1.44, .3, .22, P.gl, 0, 1.08, -1.46); put(1.42, .16, .2, P.gl, 0, .95, -1.66);   // luna trasera
      put(1.88, .14, .5, P.m, 0, .79, -1.98);   // maletero
      put(1.9, .06, .32, P.m, 0, 1.16, -2.08); put(1.9, .03, .08, DK, 0, 1.2, -2.2, false);   // alerón
      put(1.92, .2, .12, P.m, 0, .4, -2.22); put(1.5, .06, .1, DK, 0, .28, -2.24); put(.16, .16, .12, 0x9a8a7a, -.6, .32, -2.28);   // paragolpes, difusor y escape de titanio
      arch(put, .975, 1.42, .96); arch(put, .975, -1.38, .96);
      return { tips: [[.95, 1.16, -2.08], [-.95, 1.16, -2.08]], ex: [[-.6, .32, -2.36], [-.6, .32, -2.36]] };
    } },

  // las nuevas, siempre al final: el código DF-… guarda la posición de cada una
  pato: { label: 'PATO DE GOMA', paint: { m: 0xf8cc2e, d: 0xd8a41e, a: 0xff7a20 }, ch: { ws: 1, vk: 1, wz: [1.3, -1.25] }, set: { ruedas: 'serie' },
    draw(put, P, X) {
      put(1.6, .14, 3.4, DK, 0, .32, 0, false);
      put(1.7, .3, 3.9, P.m, 0, .52, -.05); put(2.0, .56, 3.7, P.m, 0, .86, -.1); put(1.8, .24, 3.3, P.m, 0, 1.24, -.2);   // barriga
      put(1.5, .2, 1.3, P.m, 0, 1.4, -1.15); put(1.1, .24, .7, P.m, 0, 1.56, -1.75); put(.8, .22, .5, P.m, 0, 1.74, -2.0); put(.5, .14, .3, P.m, 0, 1.9, -2.16);   // cola respingona
      for (const s of SS) { put(.16, .44, 1.7, P.m, s * 1.04, 1.0, -.45); put(.14, .3, .4, P.m, s * 1.04, 1.1, -1.42); put(.17, .05, 1.2, P.d, s * 1.05, .84, -.4, false); put(.17, .05, .9, P.d, s * 1.05, .96, -.5, false); }   // alas
      put(1.2, .3, 1.1, P.m, 0, 1.46, .95); put(1.44, .84, 1.36, P.m, 0, 1.98, 1.02); put(1.2, .2, 1.1, P.m, 0, 2.48, 1.02); put(1.2, .7, .2, P.m, 0, 1.96, 1.76);   // cabeza
      put(.9, .16, .5, P.a, 0, 1.86, 2.04); put(.74, .1, .3, P.a, 0, 1.94, 2.0); put(.8, .1, .4, 0xd85a14, 0, 1.73, 1.98);   // pico
      put(.12, .16, .3, P.m, 0, 2.62, .9); put(.12, .1, .2, P.m, 0, 2.72, .74);
      for (const s of SS) { put(.05, .32, .3, 0x16161c, s * .735, 2.12, 1.32, false); put(.055, .1, .1, W, s * .738, 2.2, 1.38, false); put(.24, .28, .04, 0x16161c, s * .42, 2.16, 1.865, false); X.head(.17, .2, .06, s * .42, 2.16, 1.87); X.tail(.22, .16, .06, s * .6, .92, -1.96); put(.14, .14, .24, SILV, s * .45, .42, -2.0); }
      arch(put, 1.005, 1.3, 1); arch(put, 1.005, -1.25, 1);
      return { tips: [[1.1, 1.2, -1.6], [-1.1, 1.2, -1.6]], ex: [[.45, .42, -2.16], [-.45, .42, -2.16]] };
    } },

  zapatilla: { label: 'ZAPATILLA', paint: { m: 0xd8343e, d: 0xa82430, a: W }, ch: { ws: .95, vk: 1.02, wz: [1.55, -1.5] }, set: { ruedas: 'serie' },
    draw(put, P, X) {
      put(1.96, .3, 4.7, W, 0, .5, 0); put(1.7, .28, .2, W, 0, .5, 2.44); put(1.7, .28, .16, W, 0, .5, -2.42); put(1.98, .05, 4.5, P.m, 0, .56, 0, false); put(1.8, .1, 4.4, 0x3a3a46, 0, .33, 0, false);   // suela
      put(1.8, .34, 1.2, W, 0, .8, 1.72); put(1.6, .14, .9, W, 0, 1.02, 1.6);   // puntera de goma
      put(1.84, .5, 3.4, P.m, 0, .9, -.5); put(1.7, .24, 2.6, P.m, 0, 1.24, -.86); put(1.64, .3, 1.9, P.m, 0, 1.48, -1.2); put(1.58, .3, 1.5, P.m, 0, 1.76, -1.36);   // empeine y caña
      put(1.2, .04, 1.1, 0x16161c, 0, 1.9, -1.3, false); for (const s of SS) put(.18, .12, 1.4, P.d, s * .7, 1.93, -1.34); put(1.5, .14, .2, P.d, 0, 1.95, -2.02);
      put(.76, .16, .9, P.d, 0, 1.4, .3); put(.76, .3, .4, P.d, 0, 1.68, -.25); put(.76, .36, .14, P.d, 0, 1.98, -.5);   // lengüeta
      for (const [y, z] of [[1.2, .92], [1.42, .56], [1.52, .24], [1.68, -.05], [1.88, -.3]]) { put(1.0, .07, .12, W, 0, y + .04, z, false); for (const s of SS) put(.1, .08, .1, DK, s * .56, y + .02, z, false); }   // cordones
      for (const s of SS) { put(.32, .12, .14, W, s * .26, 2.04, -.3); put(.1, .3, .1, W, s * .34, 1.88, -.2, false); }
      for (const s of SS) {   // raya del costado y talón
        for (let i = 0; i < 6; i++) put(.03, .16, .34, P.a, s * .926, .78 + i * .055, .5 - i * .28, false); put(.03, .3, .3, P.a, s * .926, .98, -1.2, false);
        put(.34, .2, .05, DK, s * .55, .76, 2.32, false); X.head(.28, .14, .06, s * .55, .76, 2.33); X.tail(.2, .3, .06, s * .6, 1.0, -2.22); put(.13, .13, .24, SILV, s * .5, .3, -2.4);
      }
      put(.6, .8, .06, W, 0, 1.3, -2.14, false); put(.3, .2, .1, P.d, 0, 2.04, -2.12);
      arch(put, .985, 1.55, .95); arch(put, .985, -1.5, .95);
      return { tips: [[.9, 1.8, -2.0], [-.9, 1.8, -2.0]], ex: [[.5, .3, -2.56], [-.5, .3, -2.56]] };
    } },

  piano: { label: 'PIANO DE COLA', paint: { m: 0x26262e, d: 0x16161c, a: GOLD }, ch: { ws: .9, vk: 1.05, wz: [1.5, -1.5] }, set: { ruedas: 'cromo' },
    draw(put, P, X) {
      put(1.7, .12, 3.8, DK, 0, .36, 0, false);
      put(2.2, .5, 2.6, P.m, 0, .78, .7); put(1.9, .5, 1.0, P.m, -.15, .78, -1.0); put(1.4, .5, .7, P.m, -.4, .78, -1.8);   // la caja se estrecha en curva
      put(2.24, .04, 2.6, P.a, 0, .58, .7, false); put(1.94, .04, 1.0, P.a, -.15, .58, -1.0, false); put(1.44, .04, .7, P.a, -.4, .58, -1.8, false);
      put(1.9, .03, 2.1, 0xc88a3a, 0, 1.045, .3, false); put(1.6, .03, 1.0, 0xc88a3a, -.15, 1.045, -1.0, false); for (let i = 0; i < 9; i++) put(.02, .02, 2.6 - i * .16, GOLD, .7 - i * .17, 1.07, .0 + i * .02, false);   // arpa y cuerdas
      put(2.2, .1, .6, P.m, 0, .84, 2.26); put(1.96, .07, .46, W, 0, .92, 2.28, false); for (let i = 0; i < 14; i++) { put(.015, .075, .46, GREY, -.91 + i * .14, .922, 2.28, false); if (![2, 6, 9, 13].includes(i)) put(.08, .06, .26, 0x16161c, -.91 + i * .14, .975, 2.17, false); }   // teclado
      for (const s of SS) put(.12, .26, .62, P.m, s * 1.05, .92, 2.25); put(2.2, .34, .1, P.m, 0, 1.12, 1.96); put(.9, .4, .05, P.d, 0, 1.46, 1.86); put(.36, .3, .02, W, -.2, 1.46, 1.895, false); put(.36, .3, .02, W, .2, 1.46, 1.895, false);   // atril con partitura
      for (let i = 0; i < 6; i++) put(.34, .07, 2.2 - i * .1, P.m, -1.0 + i * .22, 1.2 + i * .19, .2 - i * .06);   // tapa abierta, en escalones
      put(.05, 1.0, .05, P.a, .75, 1.55, .5);
      for (const s of SS) { put(.1, .2, .1, GOLD, s * .85, 1.38, 1.9); put(.08, .16, .08, W, s * .85, 1.54, 1.9, false); X.head(.1, .12, .1, s * .85, 1.68, 1.9); X.head(.22, .14, .06, s * .8, .68, 2.03); put(.26, .3, .3, P.m, s * .85, .5, 2.1); }
      for (const x of [-.9, .1]) X.tail(.24, .14, .06, x, .84, -2.17); put(.5, .06, .3, GOLD, -.4, .42, -2.1); for (const x of [-.6, -.2]) put(.12, .12, .2, GOLD, x, .4, -2.24);
      put(.9, .16, .5, 0x8a2434, 0, .98, 2.86); put(.7, .5, .08, DK, 0, .68, 2.86, false); put(.12, .1, .7, DK, 0, .44, 2.5, false);   // banqueta
      arch(put, 1.105, 1.5, .9); arch(put, 1.0, -1.5, .9);
      return { tips: [[1.1, 1.0, -.6], [-1.1, 1.0, -2.0]], ex: [[-.2, .4, -2.38], [-.6, .4, -2.38]] };
    } },

  pirata: { label: 'BARCO PIRATA', paint: { m: 0x8a5a32, d: 0x5e3c20, a: 0xc83a3a }, ch: { ws: 1.1, vk: 1.12, wz: [1.5, -1.5] }, set: { ruedas: 'radios' },
    draw(put, P, X) {
      put(1.5, .3, 4.2, P.d, 0, .46, 0); put(1.9, .4, 4.6, P.m, 0, .78, 0); put(2.1, .3, 4.3, P.m, 0, 1.1, -.2); put(1.5, .5, .4, P.m, 0, .98, 2.4); put(.9, .5, .36, P.m, 0, 1.1, 2.7); put(.4, .4, .3, P.d, 0, 1.24, 2.96);   // casco y proa
      put(.14, .14, .9, P.d, 0, 1.5, 3.2); put(.1, .1, .5, P.d, 0, 1.66, 3.75, false); put(.3, .34, .2, GOLD, 0, 1.2, 3.14); put(1.8, .04, 3.4, 0xc89a5a, 0, 1.27, .3, false);   // bauprés, mascarón y cubierta
      for (const s of SS) {
        for (const y of [.66, .82, .98]) put(.03, .03, 4.4, P.d, s * (y > .96 ? 1.055 : .955), y, -.1, false); put(.1, .2, 3.2, P.m, s * 1.0, 1.36, .4); put(.12, .06, 3.3, GOLD, s * 1.0, 1.48, .4, false);
        for (const z of [.9, .1, -.7]) { put(.04, .24, .28, P.a, s * 1.06, 1.12, z, false); put(.3, .14, .14, 0x26262e, s * 1.14, 1.12, z); put(.02, .08, .08, 0x101018, s * 1.295, 1.12, z, false); }   // cañones
      }
      put(2.1, .7, 1.2, P.m, 0, 1.6, -1.8); put(2.2, .1, 1.3, P.d, 0, 1.98, -1.8); put(1.5, .4, .1, P.d, 0, 1.52, -1.17, false); put(.4, .5, .04, DK, 0, 1.52, -1.1, false);   // castillo de popa
      for (const x of [-.6, 0, .6]) { put(.4, .34, .04, GOLD, x, 1.62, -2.42, false); put(.3, .24, .05, 0, x, 1.62, -2.425, false, X.glow(0xffd070)); }
      for (const s of SS) { put(.1, .24, 1.3, P.m, s * 1.02, 2.14, -1.8); X.tail(.16, .22, .08, s * .92, 2.2, -2.44); put(.2, .24, .16, GOLD, s * .7, 1.44, 2.3); X.head(.16, .18, .06, s * .7, 1.44, 2.4); put(.14, .14, .24, 0x26262e, s * .45, .5, -2.3); }
      put(1.9, .22, .1, P.m, 0, 2.14, -2.4); put(.08, .5, .5, P.d, 0, 2.26, -1.5, false);
      put(.16, 2.5, .16, P.d, 0, 2.5, .3); put(1.9, .08, .1, P.d, 0, 3.4, .36); put(2.1, .08, .1, P.d, 0, 2.2, .36);   // palo y vergas
      put(1.8, 1.1, .06, 0x26262e, 0, 2.8, .46); put(1.7, .9, .06, 0x26262e, 0, 2.8, .52);
      put(.6, .4, .03, W, 0, 2.94, .56, false); put(.4, .18, .03, W, 0, 2.68, .56, false); for (const s of SS) { put(.14, .14, .035, 0x26262e, s * .14, 2.92, .562, false); put(.5, .08, .025, W, s * .4, 2.52, .56, false); put(.12, .12, .025, W, s * .66, 2.58, .56, false); } put(.03, .12, .035, 0x26262e, 0, 2.66, .562, false);   // calavera
      put(.5, .24, .5, P.m, 0, 3.72, .3); put(.03, .5, .03, P.d, 0, 4.05, .3, false); put(.03, .24, .5, P.a, 0, 4.18, .05, false);
      arch(put, .96, 1.5, 1.1); arch(put, .96, -1.5, 1.1);
      return { tips: [[1.05, 2.2, -2.3], [-1.05, 2.2, -2.3]], ex: [[.45, .5, -2.46], [-.45, .5, -2.46]] };
    } },

  calabaza: { label: 'CARROZA CALABAZA', paint: { m: 0xf0801e, d: 0xc85e10, a: GOLD }, ch: { ws: 1.35, vk: 1.18, fw: .8, wz: [1.75, -1.35] }, set: { ruedas: 'radios', llantaC: 'oro' },
    draw(put, P, X) {
      const LEAF = 0x4a9a3a, STEM = 0x3a7a30;
      put(.9, .14, 4.2, P.a, 0, .56, .1); for (const z of [1.75, -1.35]) put(2.0, .1, .12, P.a, 0, .5, z); for (const z of [2.2, 2.4]) put(.7 - (z - 2.2), .16, .24, P.a, 0, .66 + (z - 2.2) * .6, z);   // bastidor dorado
      put(1.5, 1.7, 1.9, P.m, 0, 1.55, -.25); put(1.9, 1.3, 1.5, P.m, 0, 1.52, -.25); put(1.3, 1.3, 2.4, P.m, 0, 1.52, -.25); put(1.1, 1.86, 1.4, P.m, 0, 1.55, -.25);   // gajos
      for (const s of SS) { for (const z of [-.7, .2]) put(.05, 1.2, .07, P.d, s * .955, 1.52, z, false); for (const z of [.96, -1.46]) put(.07, 1.2, .05, P.d, s * .36, 1.52, z, false); }
      for (const s of SS) { put(.05, .86, .66, P.a, s * .965, 1.5, -.25, false); put(.055, .46, .5, 0, s * .97, 1.64, -.25, false, X.glow(0xffe0a0)); put(.06, .46, .05, P.a, s * .975, 1.64, -.25, false); put(.06, .24, .5, P.d, s * .975, 1.24, -.25, false); put(.07, .06, .06, W, s * .98, 1.36, -.02, false); }   // puertas con luz dentro
      put(.56, .44, .05, P.a, 0, 1.68, .97, false); put(.44, .32, .055, P.gl, 0, 1.68, .975, false);
      put(.7, .14, .7, STEM, 0, 2.52, -.25); put(.3, .36, .3, STEM, 0, 2.72, -.25); put(.26, .2, .4, STEM, 0, 2.94, -.36); for (const [x, z] of [[.5, .2], [-.5, .2], [.5, -.7], [-.5, -.7]]) { put(.44, .08, .4, LEAF, x, 2.44, z); put(.2, .1, .2, LEAF, x * 1.6, 2.3, z * 1.1 - .02); }
      for (const s of SS) { for (let i = 0; i < 4; i++) put(.08, .08, .3, LEAF, s * (.6 + i * .06), .74 + i * .1, 1.2 + (i % 2) * .16, false); put(.14, .14, .5, P.a, s * .8, .76, 1.75); put(.2, .06, 1.3, P.a, s * 1.02, .98 + .1, -1.35); put(.16, .06, .9, P.a, s * 1.02, .94, 1.75); }   // zarcillos y guardabarros
      put(1.2, .14, .6, 0x8a2434, 0, 1.02, 1.55); put(1.2, .4, .14, 0x8a2434, 0, 1.26, 1.22); put(1.26, .12, .64, P.a, 0, .92, 1.55);   // pescante
      for (const s of SS) { put(.05, .5, .05, P.a, s * .72, 1.24, 1.86); put(.2, .06, .2, P.a, s * .72, 1.74, 1.86); X.head(.15, .2, .15, s * .72, 1.6, 1.86); put(.2, .06, .2, P.a, s * .72, 1.48, 1.86, false); X.tail(.16, .22, .08, s * .5, 1.0, -1.52); put(.12, .12, .3, P.a, s * .3, .6, -2.05); }
      return { tips: [[.95, 2.0, -1.0], [-.95, 2.0, -1.0]], ex: [[.3, .6, -2.24], [-.3, .6, -2.24]] };
    } },
};
export const VEH_KEYS = Object.keys(VEH);
