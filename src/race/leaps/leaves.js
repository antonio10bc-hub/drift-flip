// Drift Flip · salto de fe de YUCATÁN (src/race/leap.js, DISENO.md §18.5): caes en una HOJA gigante de la selva que se hunde y te catapulta de hoja
// en hoja (cada una se dobla y rebota) entre flores y TUCANES que salen volando al pasar, hasta la pista.
import * as THREE from 'three';
import { rootOf, piece, since, wobble, yawOf } from './lib.js';

const LEAF = [0x2e8a3a, 0x3aa048, 0x247a34, 0x4ab052], VEIN = 0x9ad070, STEM = 0x3a6a2a, FLOW = [0xe8304a, 0xf2a030, 0xe85ab0];
const BLACK = 0x18181e, BEAK = 0xf2a020, BEAK2 = 0xe8402a, WHITE = 0xf4f0d8;

function toucan(B) {   // mirando hacia +z, sobre y = 0
  B.box(.9, 1.1, 1.3, BLACK, 0, .8, 0); B.box(.7, .6, .2, WHITE, 0, 1.0, .62, 0, false); B.box(.75, .7, .8, BLACK, 0, 1.55, .35);
  B.box(.5, .5, 1.6, BEAK, 0, 1.55, 1.45); B.box(.52, .2, .4, BEAK2, 0, 1.55, 2.1, 0, false); B.box(.3, .3, .1, 0x3ab0e8, .3, 1.65, .55, 0, false); B.box(.3, .3, .1, 0x3ab0e8, -.3, 1.65, .55, 0, false);
  B.box(.4, .9, .5, BLACK, 0, .4, -.85, 0, false, .5);
}

export function build({ M, group, lp, C, groundH }) {
  const root = rootOf(group), K = C.K, n = K.length, leaves = [], birds = [];
  for (let i = 0; i < n - 1; i++) {
    const p = K[i], gy = groundH(p[0], p[2]), top = p[1] - .35, yaw = yawOf(p, K[i + 1]) + (i % 2 ? .5 : -.5), col = LEAF[i % 4];
    const g = new THREE.Group(); g.position.set(p[0], 0, p[2]); g.rotation.y = yaw; root.add(g);
    // tallo que sube del suelo y se curva hasta la hoja
    piece(g, M, B => { const h = top - gy; for (let s = 0; s < h - .6; s += 1.2) { const t = s / h; B.box(.55, 1.3, .55, STEM, -Math.sin(t * 2.2) * 1.4 * (1 - t), gy + s + .6, -5 - 2.5 * (1 - t) ** 2); } B.box(3, .3, 3, 0x2a4a22, 0, gy + .15, -7.5, 0, false); });
    // la hoja: lámina ancha que se dobla desde el pecíolo
    const leaf = new THREE.Group(); leaf.position.set(0, top, -5); g.add(leaf);
    piece(leaf, M, B => {
      const L = 11; for (let k = 0; k < 9; k++) { const z = k * L / 9 - .5, w = 7.5 * Math.sin(Math.PI * (k + .5) / 9) ** .7, y = -(((k - 3) / 6) ** 2) * .7; B.box(w, .28, L / 9 + .05, k % 2 ? col : LEAF[(i + 1) % 4], 0, y, z); }
      B.glow(.3, .34, L, VEIN, 0, .04, L / 2 - .5); for (let k = 1; k < 8; k++) for (const sd of [-1, 1]) B.glow(2.4, .3, .14, VEIN, sd * 1.3, .03, k * L / 9, sd * .45);   // nervios que brillan (de noche, con lluvia, se ven)
    });
    leaves.push({ i, leaf });
    // flores en el tallo y, en algunas hojas, un tucán posado en la punta
    piece(g, M, B => { for (let k = 0; k < 3; k++) { const c = FLOW[(i + k) % 3], y = gy + 2 + k * (top - gy - 3) / 3; B.box(.9, .9, .9, c, (k % 2 ? 1 : -1) * .7, y, -6.5); B.glow(.3, .3, .3, 0xffe060, (k % 2 ? 1 : -1) * .7, y + .5, -6.5); } });
    if (i % 2 === 0) { const b = piece(root, M, toucan); birds.push({ i, b, home: [p[0], top, p[2]], yaw, ph: i * 1.3 }); }
  }
  return {
    pose(o) {
      const c = o.clk;
      for (const L of leaves) { const s = L.i === 0 ? (o.mode === 'carry' ? o.t : null) : since(o, L.i), w = wobble(s, 9, 3.5); L.leaf.rotation.x = -w * .35 + Math.sin(c * 1.1 + L.i) * .03; L.leaf.position.y = K[L.i][1] - .35 - w * 1.2; }
      for (const B of birds) {
        const s = B.i === 0 ? (o.mode === 'carry' ? o.t : null) : since(o, B.i), hx = B.home[0] + Math.sin(B.yaw) * 6, hz = B.home[2] + Math.cos(B.yaw) * 6;
        if (s != null && s < 3) {   // sale volando aleteando y vuelve
          const k = Math.sin(Math.min(1, s / 3) * Math.PI), up = k * 9; B.b.position.set(hx + Math.sin(B.yaw + 1.2) * k * 7, B.home[1] + up, hz + Math.cos(B.yaw + 1.2) * k * 7);
          B.b.rotation.set(-.3, B.yaw + 1.2, Math.sin(o.t * 30) * .35); B.b.scale.set(1.6, 1.6 + Math.sin(o.t * 30) * .3, 1.6);
        } else { B.b.position.set(hx, B.home[1] - .1, hz); B.b.rotation.set(0, B.yaw + Math.PI + Math.sin(c * .7 + B.ph) * .6, 0); B.b.scale.setScalar(1.6); B.b.position.y += Math.abs(Math.sin(c * 2 + B.ph)) ** 8 * .3; }
      }
    },
  };
}
