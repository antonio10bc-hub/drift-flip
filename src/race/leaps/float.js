// Drift Flip · salto de fe de RÍO (src/race/leap.js, DISENO.md §18.5): caes en una CARROZA DE CARNAVAL subida a lo alto de una torre de casas de
// la favela, con una bailarina gigante y su penacho de plumas; de ahí botas de SURDO en surdo (tambores enormes en lo alto de otras torres)
// entre confeti, y el último golpe te devuelve a la pista.
import * as THREE from 'three';
import { rootOf, piece, since, wobble, faceRamp, yawOf } from './lib.js';

const FAV = [0xe8604a, 0xf2c230, 0x3ab0e8, 0x5ad06a, 0xe85a8a, 0xf4a040, 0x9a6ae8, 0xf4f0e8];
const GOLD = 0xf2c230, PINK = 0xff4fa0, TEAL = 0x1ab0a0, SKIN = 0xb8784a, SILVER = 0xd0d4dc, RED = 0xd8302a, INK = 0x15151f;
const PLUME = [0xff4fa0, 0xf2c230, 0x3ad0ff, 0x5ad06a, 0xff8a20, 0xffffff];

// torre de casas de la favela, de y0 a y1: plantas de colores algo desplazadas, ventanas que se encienden de noche y depósito azul
function tower(B, y0, y1, w, seed) {
  let y = y0, k = 0;
  while (y < y1 - .5) {
    const h = Math.min(3, y1 - y), c = FAV[(seed + k * 3) % FAV.length], ox = ((seed * 7 + k * 5) % 5 - 2) * .25, oz = ((seed * 3 + k * 7) % 5 - 2) * .25;
    B.box(w + ox, h, w - oz, c, ox, y + h / 2, oz);
    if (h > 2) for (const sd of [-1, 1]) for (const q of [-1, 1]) { B.lamp(.9, 1.0, .1, 0xffd890, ox + q * w / 4, y + h * .55, oz + sd * (w - oz) / 2 + sd * .04); B.box(.1, 1.1, 1.0, 0x5a4a3a, ox + sd * (w + ox) / 2 + sd * .04, y + h * .55, oz + q * w / 4, 0, false); }
    B.box(w + ox + .2, .2, w - oz + .2, 0x8a8a8a, ox, y + h, oz, 0, false); y += h; k++;
  }
}

export function build({ M, group, lp, C, groundH }) {
  const root = rootOf(group), K = C.K, A = K[0], yawR = faceRamp(lp), n = K.length;
  // ---- la carroza sobre su torre ----
  const gA = groundH(A[0], A[2]), deck = A[1] - .35, base = new THREE.Group(); base.position.set(A[0], 0, A[2]); base.rotation.y = yawR; root.add(base);
  piece(base, M, B => {
    tower(B, gA, deck - 1.6, 9, 1);
    B.box(10, 1.3, 13, TEAL, 0, deck - .65, 0); B.box(10.3, .3, 13.3, GOLD, 0, deck - .1, 0, 0, false); B.box(10.4, .4, 13.4, GOLD, 0, deck - 1.25, 0, 0, false);
    for (let k = 0; k < 10; k++) B.glow(.5, .5, .5, PLUME[k % PLUME.length], -4.6 + k * 1.02, deck - .65, 6.7);
    for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) B.glow(.4, .4, .4, PLUME[(k + 2) % PLUME.length], sd * 5.1, deck - .65, -5.5 + k * 2.2);
    B.box(4, .6, 3, GOLD, 0, deck + .3, -5); B.box(3, 2.4, .6, PINK, 0, deck + 1.3, -6.2);   // escenario de la bailarina
  });
  // bailarina gigante con penacho (detrás, mirando al coche) y alas de plumas
  const dancer = new THREE.Group(); dancer.position.set(0, deck + .6, -5); base.add(dancer);
  piece(dancer, M, B => {
    for (const sd of [-1, 1]) { B.box(.7, 3.2, .7, SKIN, sd * .5, 1.6, 0); B.box(.8, .5, 1.1, GOLD, sd * .5, .25, .2, 0, false); }
    B.box(1.9, 1.0, 1.1, GOLD, 0, 3.6, 0); B.box(1.7, 2.0, 1.0, SKIN, 0, 5.0, 0); B.box(1.9, .7, 1.1, PINK, 0, 5.4, 0, 0, false);
    B.box(1.1, 1.2, 1.1, SKIN, 0, 6.7, 0); B.box(1.2, .5, 1.2, INK, 0, 7.2, -.1, 0, false); B.box(.5, .15, .1, RED, 0, 6.4, .56, 0, false);
    for (const sd of [-1, 1]) B.box(.2, .2, .1, INK, sd * .27, 6.85, .56, 0, false);
    for (let k = 0; k < 13; k++) { const a = -1.3 + k * 2.6 / 12; B.box(.5, 5, .2, PLUME[k % PLUME.length], Math.sin(a) * 2.2, 8.6 + Math.cos(a) * 2.0, -.3, 0, true, 0, -a); }   // penacho
    B.glow(1.4, .5, .3, GOLD, 0, 7.6, .2);
  });
  const arms = [-1, 1].map(sd => { const g = piece(dancer, M, B => { B.box(.5, 2.6, .5, SKIN, 0, -1.2, 0); for (let k = 0; k < 5; k++) B.box(.2, 2.2, .7, PLUME[(k + 1) % PLUME.length], sd * .3, -.8 - k * .1, -.5 - k * .35, 0, false, -.4); }); g.position.set(sd * 1.15, 5.8, 0); g.userData.sd = sd; return g; });
  // ---- surdos sobre torres ----
  const drums = [];
  for (let i = 1; i < n - 1; i++) {
    const p = K[i], gy = groundH(p[0], p[2]), top = p[1] - .35, g = new THREE.Group(); g.position.set(p[0], 0, p[2]); g.rotation.y = yawOf(p, K[i + 1]); root.add(g);
    piece(g, M, B => { tower(B, gy, top - 2.7, 7, i * 2 + 3); for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) for (let k = 0; k < 3; k++) B.box(.2, 2.6, .5, PLUME[(i + k) % PLUME.length], x, top - 2.4, z, k * 1.05, false, .3); });
    const drum = piece(g, M, B => {
      B.box(5, 2.6, 5, SILVER, 0, 1.3, 0); B.box(5.2, .3, 5.2, RED, 0, .15, 0, 0, false); B.box(5.2, .3, 5.2, RED, 0, 2.45, 0, 0, false);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; B.box(.14, 2.3, .14, GOLD, Math.sin(a) * 2.6, 1.3, Math.cos(a) * 2.6, 0, false, 0, k % 2 ? .5 : -.5); }
      B.box(4.6, .2, 4.6, 0xf8f4ea, 0, 2.62, 0);
    });
    drum.position.y = top - 2.7; drums.push({ i, drum });
  }
  return {
    pose(o) {
      const c = o.clk, beat = Math.abs(Math.sin(c * Math.PI * 2));
      dancer.rotation.y = Math.sin(c * 2.2) * .25; dancer.position.y = A[1] - .35 + .6 + beat * .12;
      for (const a of arms) a.rotation.z = a.userData.sd * (.6 + Math.sin(c * 4.4 + a.userData.sd) * .4);
      const s0 = o.mode === 'carry' ? o.t : null; base.scale.y = 1 + (s0 != null && s0 < 1 ? wobble(s0, 12, 5) * .015 : 0);
      for (const D of drums) { const w = wobble(since(o, D.i), 14, 5); D.drum.scale.set(1 - w * .08, 1 + w * .25 + beat * .02, 1 - w * .08); }
    },
  };
}
