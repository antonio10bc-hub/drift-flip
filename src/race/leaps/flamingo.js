// Drift Flip · salto de fe de COSTA AZUL (src/race/leap.js, DISENO.md §18.5): caes sobre un FLAMENCO HINCHABLE gigante que flota en el puerto,
// que te bota a los toldos de rayas de los yates (o a las sombrillas del muelle si no hay agua debajo) y acabas encima de una botella de
// champán gigante: el corcho salta y te lanza a la pista.
import * as THREE from 'three';
import { rootOf, piece, since, wobble, faceRamp, clamp, smooth } from './lib.js';

const PINK = 0xff7ab4, PINK2 = 0xff9ac8, PINK3 = 0xe85a98, WHITE = 0xf8f8f4, INK = 0x1a1a22, NAVY = 0x1a3a7a, GREEN = 0x1e5a2e, GOLD = 0xf2c84a, CORK = 0xc89a5a;
const STRIPES = [[0xd83a4a, WHITE], [0x2a6ad8, WHITE], [0xf2c230, WHITE], [0x1aa08a, WHITE]];

export function build({ M, group, lp, C, groundH, water }) {
  const root = rootOf(group), K = C.K, n = K.length, yawR = faceRamp(lp);
  // ---- el flamenco: cuerpo, alas, cuello en S, cabeza con pico; el lomo (donde caes) a la altura de la diana ----
  const backY = K[0][1] - .35, fl = piece(root, M, B => {
    B.box(4.2, 1.7, 6.2, PINK, 0, -.85, 0); B.box(3.4, .5, 5.2, PINK2, 0, .05, -.2, 0, false);   // cuerpo y lomo
    B.box(3.6, 1.2, 1.4, PINK, 0, -.6, -3.6); B.box(2.2, .9, 1.4, PINK3, 0, -.2, -4.6, 0, true, -.5);   // cola
    for (const sd of [-1, 1]) { B.box(.9, 1.1, 4.4, PINK2, sd * 2.4, -.35, -.4, 0, true, 0, sd * .25); B.box(.4, .3, 3.4, WHITE, sd * 2.75, .1, -.6, 0, false); }   // alas y su brillo de plástico
    const N = [[0, .8, 2.4], [0, 2.2, 2.9], [0, 3.6, 2.6], [0, 4.8, 2.0], [0, 5.8, 2.1], [0, 6.6, 2.7]];
    N.forEach(([x, y, z], i) => B.box(1.25 - i * .06, 1.5, 1.25 - i * .06, PINK, x, y, z));   // cuello
    B.box(1.6, 1.4, 2.0, PINK, 0, 7.3, 3.2); B.box(.5, .5, .5, WHITE, .62, 7.6, 3.6, 0, false); B.box(.5, .5, .5, WHITE, -.62, 7.6, 3.6, 0, false);
    B.box(.22, .3, .22, INK, .82, 7.65, 3.7, 0, false); B.box(.22, .3, .22, INK, -.82, 7.65, 3.7, 0, false);
    B.box(.9, .7, 1.6, WHITE, 0, 7.0, 4.7, 0, true, .35); B.box(.7, .6, .9, INK, 0, 6.6, 5.4, 0, true, .7);   // pico blanco con la punta negra
    B.box(.5, .25, .4, WHITE, 0, -1.2, 3.2, 0, false);   // válvula
  });
  const ring = piece(root, M, B => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; B.box(2.4, .5, 1.4, k % 2 ? WHITE : 0x8ad8ff, Math.sin(a) * 4.6, -1.5, Math.cos(a) * 4.6, a); } });   // espuma alrededor
  // ---- lo que bota por el camino: yates con toldo (en el agua) o sombrillas (en tierra), y la botella al final ----
  const props = [];
  for (let i = 1; i < n - 1; i++) {
    const p = K[i], last = i === n - 2, wet = water(p[0], p[2]), gy = wet ? 0 : groundH(p[0], p[2]), top = p[1] - .35, h = Math.max(1.5, top - gy), [ca, cb] = STRIPES[i % 4];
    const yaw = Math.atan2(K[i + 1][0] - p[0], K[i + 1][2] - p[2]), g = new THREE.Group(); g.position.set(p[0], gy, p[2]); g.rotation.y = yaw; root.add(g);
    if (last) {   // botella de champán gigante (flota si está en el agua) con el corcho debajo del coche
      piece(g, M, B => {
        const bh = h - 2.6; B.box(3.2, bh * .72, 3.2, GREEN, 0, bh * .36, 0); B.box(2.6, bh * .12, 2.6, GREEN, 0, bh * .78, 0); B.box(1.5, bh * .2, 1.5, GREEN, 0, bh * .93, 0);
        B.box(3.3, bh * .3, 3.3, 0xf4eedc, 0, bh * .4, 0, 0, false); B.box(3.35, .4, 3.35, GOLD, 0, bh * .56, 0, 0, false);   // etiqueta
        B.box(1.65, 1.6, 1.65, GOLD, 0, bh + .5, 0);   // papel dorado del cuello
        if (wet) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; B.box(1.8, .3, 1, WHITE, Math.sin(a) * 2.6, .1, Math.cos(a) * 2.6, a, false); }
      });
      const cork = piece(root, M, B => { B.box(1.3, 1.4, 1.3, CORK, 0, .7, 0); B.box(1.5, .3, 1.5, 0xa87a3a, 0, 1.45, 0); B.box(.2, .5, 1.6, 0xb0b0b8, 0, 1.0, 0, 0, false); });
      props.push({ i, g, cork, base: [p[0], gy + h - 1.6, p[2]], last: true });
      continue;
    }
    let awn;
    if (wet) {   // yate: casco blanco, raya azul, cabina y el toldo de rayas en cuatro postes
      piece(g, M, B => {
        B.box(4.6, 1.6, 11, WHITE, 0, .5, 0); B.box(3.4, 1.2, 2.4, WHITE, 0, .4, 6.0, 0, true, .5); B.box(4.7, .35, 11.1, NAVY, 0, .6, 0, 0, false);
        B.box(3.4, 1.6, 4, WHITE, 0, 2.1, -2.2); B.box(3.5, .6, 3.6, 0x3a5a7a, 0, 2.4, -2.0, 0, false);   // cabina con cristales
        for (const [x, z] of [[-1.9, 1.4], [1.9, 1.4], [-1.9, 4.6], [1.9, 4.6]]) B.box(.18, h - 1.6, .18, 0xc8c8d0, x, 1.3 + (h - 1.6) / 2, z, 0, false);
      });
      awn = piece(g, M, B => { for (let k = 0; k < 6; k++) B.box(.75, .3, 4.6, k % 2 ? ca : cb, -1.9 + k * .76, 0, 0); B.box(4.6, .5, .3, ca, 0, -.35, 2.3, 0, false); B.box(4.6, .5, .3, ca, 0, -.35, -2.3, 0, false); });
      awn.position.set(0, h - .15, 3);
    } else {   // sombrilla de playa enorme sobre el muelle
      piece(g, M, B => { B.box(.35, h, .35, 0xe8e0d0, 0, h / 2, 0); B.box(2.6, .3, 2.6, 0x8a8a8a, 0, .15, 0); });
      awn = piece(g, M, B => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; B.box(1.8, .35, 3.4, k % 2 ? ca : cb, Math.sin(a) * 1.6, -.2, Math.cos(a) * 1.6, a, true, -.3); } });
      awn.position.set(0, h - .1, 0);
    }
    props.push({ i, g, awn, h });
  }
  return {
    pose(o) {
      const c = o.clk, m = o.mode;
      // el flamenco se mece; al caerle encima se aplasta y rebota
      const s0 = m === 'carry' ? o.t : null, sq = s0 != null && s0 < 1.2 ? wobble(s0, 11, 4) * .3 : 0;
      fl.position.set(K[0][0], backY + Math.sin(c * 1.3) * .18 + sq * 1.2, K[0][2]); fl.rotation.set(Math.sin(c * .9) * .04, yawR + Math.sin(c * .4) * .12, Math.sin(c * 1.1) * .05);
      fl.scale.set(1 - sq * .5, 1 + sq, 1 - sq * .5);
      ring.position.set(K[0][0], 0, K[0][2]); ring.rotation.y = c * .3; ring.visible = water(K[0][0], K[0][2]);
      for (const P of props) {
        const s = since(o, P.i);
        if (P.awn) { const w = wobble(s, 12, 4.5); P.awn.scale.set(1, 1 + w * .9, 1); P.awn.position.y = P.h - .15 + w * .6; continue; }
        // el corcho: en la botella hasta que salta (con el último tramo), luego vuela con el coche girando y cae
        const g = C.segs[P.i], fly = m === 'carry' && o.t >= g.t0;
        if (fly && o.car) { const k = clamp((o.t - g.t0) / g.T, 0, 1); P.cork.position.set(o.car.x, o.car.y - .9 - k * 2, o.car.z); P.cork.rotation.set(o.t * 9, 0, o.t * 5); P.cork.visible = k < .85; }
        else if (m === 'exit' || (m === 'back' && o.t < .9)) P.cork.visible = false;
        else { P.cork.visible = true; P.cork.position.set(P.base[0], P.base[1] + .1 + (s != null ? wobble(s, 14, 5) * .3 : 0), P.base[2]); P.cork.rotation.set(0, 0, 0); P.cork.scale.setScalar(m === 'back' ? smooth(clamp((o.t - .9) / .3, 0, 1)) : 1); }
      }
    },
  };
}
