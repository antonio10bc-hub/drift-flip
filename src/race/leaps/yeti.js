// Drift Flip · salto de fe del EVEREST (src/race/leap.js, DISENO.md §18.5): un YETI gigante subido a un pináculo de hielo te espera con las manos
// abiertas. Te atrapa, te mete en una BOLA DE NIEVE, la aprieta, toma impulso y la lanza en un arco enorme hasta la pista, donde revienta.
import * as THREE from 'three';
import { rootOf, piece, ballGeo, faceRamp, clamp, smooth } from './lib.js';

const FUR = 0xeef4ff, FUR2 = 0xc8d4ea, FACE = 0x4a62a8, INK = 0x15151f, ROCK = [0x6a7080, 0x7a8090, 0x5a6070], SNOW = 0xf4f8fc, ICE = 0xa8d8f0;

export function build({ M, group, lp, C, groundH }) {
  const root = rootOf(group), K = C.K, A = K[0], yaw = faceRamp(lp), s = 3.2, HOLD = [0, 3.0, 1.25];
  const fx = Math.sin(yaw), fz = Math.cos(yaw), feetY = A[1] - .6 + .2 - HOLD[1] * s, bx = A[0] - fx * HOLD[2] * s, bz = A[2] - fz * HOLD[2] * s, gy = groundH(bx, bz);
  // ---- pináculo de roca con nieve y carámbanos, del suelo a los pies del yeti ----
  piece(root, M, B => {
    const H = feetY - gy; let y = gy, k = 0;
    while (y < feetY - .1) {
      const t = (y - gy) / Math.max(1, H), w = 9.5 - t * 4.5, h = Math.min(3.2, feetY - y), ox = Math.sin(k * 2.3) * .9, oz = Math.cos(k * 1.7) * .9;
      B.box(w, h, w * .9, ROCK[k % 3], bx + ox, y + h / 2, bz + oz, k * .4);
      if (k % 2) { B.box(w * .7, .35, w * .5, SNOW, bx + ox + .6, y + h - .1, bz + oz, k * .4, false); for (let q = 0; q < 3; q++) B.box(.25, 1.2, .25, ICE, bx + ox + (q - 1) * 1.6, y + h - .8, bz + oz + w * .44, 0, false); }
      y += h; k++;
    }
    B.box(6.4, .6, 6.4, SNOW, bx, feetY - .2, bz); B.box(7.4, 1.2, 7.4, ROCK[0], bx, feetY - .9, bz);
  });
  // ---- el yeti (mirando a la rampa) ----
  const yeti = new THREE.Group(); yeti.position.set(bx, feetY, bz); yeti.rotation.y = yaw; yeti.scale.setScalar(s); root.add(yeti);
  piece(yeti, M, B => {
    for (const sd of [-1, 1]) { B.box(.75, 1.2, .85, FUR, sd * .48, .6, 0); B.box(.85, .3, 1.2, FACE, sd * .48, .12, .15, 0, false); }
    B.box(2.0, 2.1, 1.45, FUR, 0, 2.2, 0); B.box(1.2, 1.3, .1, FUR2, 0, 2.1, .73, 0, false);
    for (let k = 0; k < 10; k++) B.box(.5, .5, .5, k % 2 ? FUR : FUR2, (k % 2 ? 1 : -1) * 1.0, 1.4 + (k >> 1) * .38, (k % 3 - 1) * .4, .5, false);   // pelo
  });
  const head = piece(yeti, M, B => {
    B.box(1.3, 1.2, 1.2, FUR, 0, .55, 0); B.box(1.0, .8, .12, FACE, 0, .45, .6, 0, false);
    for (const sd of [-1, 1]) { B.box(.26, .22, .06, 0xffffff, sd * .25, .65, .67, 0, false); B.box(.12, .12, .05, INK, sd * .25, .64, .71, 0, false); B.box(.32, .12, .08, FUR2, sd * .25, .82, .66, 0, false, 0, sd * -.3); B.box(.12, .22, .06, 0xffffff, sd * .2, .2, .68, 0, false); }
    B.box(.6, .28, .06, 0x3a1a2a, 0, .28, .66, 0, false); B.box(1.4, .5, 1.3, FUR2, 0, 1.15, -.05, 0, false);
  });
  head.position.set(0, 3.25, .05);
  const arms = [-1, 1].map(sd => { const g = piece(yeti, M, B => { B.box(.6, 1.9, .65, FUR, 0, -.85, 0); B.box(.75, .55, .85, FACE, 0, -1.9, .1); }); g.position.set(sd * 1.25, 3.0, .1); g.userData.sd = sd; return g; });
  // ---- la bola de nieve ----
  const ball = new THREE.Group(); root.add(ball);
  ball.add(new THREE.Mesh(ballGeo(2.6, SNOW, 1), M.toon)); { const h = new THREE.Mesh(ballGeo(2.69, 0x000000, 1), M.hull); ball.add(h); }
  for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(ballGeo(.7 + (k % 3) * .2, k % 2 ? SNOW : 0xe4eef8, 0), M.toon); b.position.set(Math.sin(k * 2.4) * 2.2, Math.cos(k * 1.9) * 2.1, Math.sin(k * 3.7) * 1.9); ball.add(b); }
  const armsTo = (ax, az) => arms.forEach(g => { g.rotation.x = ax; g.rotation.z = g.userData.sd * az; });
  return {
    pose(o) {
      const c = o.clk, m = o.mode;
      yeti.position.y = feetY; head.rotation.set(0, 0, 0);
      if (m === 'carry' && o.car) {
        const p = o.car;
        if (o.seg === 0) {   // la aprieta entre las manos
          armsTo(-1.35 + Math.sin(o.t * 22) * .08, .25); ball.visible = true; ball.scale.setScalar(.35 + .65 * smooth(o.u)); ball.position.set(p.x, p.y + .7, p.z); ball.rotation.set(o.t * 3, o.t * 5, 0);
          head.rotation.x = .25; return;
        }
        const w = clamp(o.u * 4, 0, 1); armsTo(-1.35 - 1.6 * smooth(w) + (w < .3 ? .9 * (1 - w / .3) : 0), .1); head.rotation.x = -.2;   // impulso y lanzamiento
        ball.visible = true; ball.scale.setScalar(1); ball.position.set(p.x, p.y + .7, p.z); ball.rotation.set(p.rx, p.yaw, 0); return;
      }
      ball.visible = false;
      if (m === 'exit' || m === 'back') {   // se golpea el pecho
        const k = (m === 'exit' ? o.t : 1.4 + o.t); armsTo(-1.4 + Math.abs(Math.sin(k * 9)) * .7, -.5); head.rotation.x = -.35; yeti.position.y = feetY + Math.abs(Math.sin(k * 4.5)) * .4; return;
      }
      armsTo(-1.25 + Math.sin(c * 1.8) * .12, .35 + Math.sin(c * 1.3) * .1); head.rotation.y = Math.sin(c * .7) * .3;   // espera con las manos abiertas
    },
  };
}
