// Drift Flip · salto de fe de CAPADOCIA (src/race/leap.js, DISENO.md §18.5): caes dentro de la cesta de un GLOBO gigante; el quemador ruge y
// subes, y desde arriba vas botando sobre la lona de otros globos hasta la pista. El globo vuelve a bajar a su sitio.
import * as THREE from 'three';
import { rootOf, piece, since, wobble, clamp, smooth, lerp } from './lib.js';

const SETS = [[0xd83a4a, 0xf2c230, 0xf4f4f4], [0x3a8ae8, 0xf4f4f4, 0xf2c230], [0x5ad06a, 0xf2c230, 0xd83a4a], [0x9a6ae8, 0xf4a040, 0xf4f4f4], [0xe85a8a, 0x3ab0e8, 0xf4f4f4]];
const WICKER = 0xa8784a, WICKER2 = 0x8a5a30, ROPE = 0x5a4a3a;
const PROF = [.42, .72, .9, 1, 1, .95, .84, .66, .42];

// lona de un globo: bandas apiladas de y0 hacia arriba (alto h, ancho w), con gajos de color en las cuatro caras
function envelope(B, y0, h, w, cols) {
  const dh = h / PROF.length;
  PROF.forEach((f, k) => {
    const y = y0 + dh * (PROF.length - 1 - k) + dh / 2, ww = w * f; B.box(ww, dh + .02, ww, cols[k % 2], 0, y, 0);
    for (const a of [0, Math.PI / 2]) B.box(ww * .28, dh + .04, ww + .08, cols[2], 0, y, 0, a, false);
  });
  B.box(w * .3, .4, w * .3, cols[0], 0, y0 + h + .1, 0);
}
function basket(B, s, floor) {
  B.box(s, .3, s, WICKER2, 0, floor - .15, 0);
  for (const sd of [-1, 1]) { B.box(s, 1.3, .25, WICKER, 0, floor + .5, sd * s / 2); B.box(.25, 1.3, s, WICKER, sd * s / 2, floor + .5, 0); B.box(s + .3, .2, .35, WICKER2, 0, floor + 1.2, sd * s / 2, 0, false); B.box(.35, .2, s + .3, WICKER2, sd * s / 2, floor + 1.2, 0, 0, false); }
}

export function build({ M, group, lp, C }) {
  const root = rootOf(group), K = C.K, A = K[0], n = K.length;
  // ---- el globo grande: la cesta (5,5 m) en la diana ----
  const big = new THREE.Group(); root.add(big);
  piece(big, M, B => {
    basket(B, 5.6, 0);
    for (const [x, z] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) B.box(.12, 4.6, .12, ROPE, x * .8, 3.4, z * .8, 0, false);
    B.box(2.2, .6, 2.2, 0x3a3a40, 0, 5.4, 0); envelope(B, 6.2, 14, 13, SETS[0]);
  });
  const flame = piece(big, M, B => { B.glow(1.1, 2.2, 1.1, 0xffd040, 0, 1.1, 0); B.glow(.6, 3.2, .6, 0xfff2a0, 0, 1.6, 0); });
  flame.position.y = 4.4;
  // ---- los globos donde se bota: la lona arriba (donde caes) en cada punto ----
  const balls = [];
  for (let i = 2; i < n - 1; i++) {
    const p = K[i], top = p[1] - .35, h = 9.5, w = 9, g = new THREE.Group(); g.position.set(p[0], top, p[2]); root.add(g);
    const env = piece(g, M, B => envelope(B, -h, h, w, SETS[i % SETS.length]));
    piece(g, M, B => { for (const [x, z] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) B.box(.1, 3.6, .1, ROPE, x * .8, -h - 1.8, z * .8, 0, false); basket(B, 3.2, -h - 4.6); B.glow(.6, .9, .6, 0xffb040, 0, -h - 1.4, 0); });
    balls.push({ i, g, env, top, ph: i * 1.7 });
  }
  const rise = () => K[1][1] - A[1];
  return {
    pose(o) {
      const c = o.clk, m = o.mode;
      let dy = Math.sin(c * .9) * .35, burn = Math.max(0, Math.sin(c * 1.6)) ** 12;
      if (m === 'carry') { if (o.seg === 0 && o.car) { dy = o.car.y - (A[1] - .6); burn = 1; } else dy = rise(); }
      else if (m === 'exit' || m === 'back') dy = lerp(rise(), Math.sin(c * .9) * .35, smooth(clamp((m === 'exit' ? o.t : 1.4 + o.t) / 2.6, 0, 1)));
      const s0 = m === 'carry' ? o.t : null, sq = s0 != null && s0 < 1 ? wobble(s0, 10, 4) * .08 : 0;
      big.position.set(A[0], A[1] - .55 + dy + sq, A[2]); big.rotation.y = c * .05;
      flame.visible = burn > .05; flame.scale.set(.6 + burn * .5, .3 + burn * (1 + Math.sin(c * 31) * .15), .6 + burn * .5);
      for (const b of balls) { const w = wobble(since(o, b.i), 10, 4); b.g.position.y = b.top + Math.sin(c * .8 + b.ph) * .25 + w * .5; b.env.scale.set(1 - w * .06, 1 + w * .12, 1 - w * .06); b.g.rotation.y = c * .04 + b.ph; }
    },
  };
}
