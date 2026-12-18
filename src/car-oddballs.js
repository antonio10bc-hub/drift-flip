// RAREZAS: vehículos enteros que hacen de coche (autobús escolar, perrito caliente, limusina, tanque, tren, anfibio, nave y bomberos).
// Solo se ven: la caja de colisión, la física y la conducción son las de cualquier coche, aunque el vehículo sea más largo o más ancho.
// Cada uno es una variante del CUERPO de la clase RAREZAS; car.js no monta el resto de piezas de forma cuando la clase es esta.
// draw(put, P, X): put(w, h, d, color, x, y, z, hull, mat) en metros del coche (+z morro, +x lado izquierdo, y = 0 suelo).
// P: pintura (m principal, d sombra, a acento, gl luna). X: { head, tail } (faros y pilotos que se encienden), glow(color), blink.r/.b (destellos).
// Devuelve { tips, ex }: puntas de las estelas de los trucos y salidas de la llama del turbo.
// ch: ruedas de cada uno (ws radio, vk vía, wz posición de los ejes delantero y trasero; hide: sin ruedas a la vista).
// paint: su pintura de serie (PINTURA «DE SERIE»); set: piezas que se ponen al elegirlo.

const DK = 0x1c1e2b, MET = 0x5e5a64, SILV = 0xb8bcc8, GREY = 0x8a8e9a, W = 0xf4f4ec, RED = 0xd83a4a, YEL = 0xf2c230, ARCH = 0x0c0c12, TRK = 0x2a2a30;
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
};
export const VEH_KEYS = Object.keys(VEH);
