// Drift Flip · salto de fe de SÍDNEY (src/race/leap.js, DISENO.md §18.5): un CANGURO gigante te espera de frente con la bolsa abierta. Caes dentro,
// da tres saltos enormes contigo asomando de la bolsa y al llegar te lanza de una patada a la pista; luego vuelve a su sitio a saltos.
import * as THREE from 'three';
import { rootOf, piece, faceRamp, clamp, smooth, lerp, angLerp } from './lib.js';

const FUR = 0xc8864a, FUR2 = 0xa86a3a, BELLY = 0xead2a8, INK = 0x15151f, PINK = 0xe8a0a0;

export function build({ M, group, lp, C, groundH }) {
  const root = rootOf(group), K = C.K, A = K[0], gA = groundH(A[0], A[2]), s = Math.max(1.5, (A[1] - .6 - gA) / 1.35), yawR = faceRamp(lp);
  const roo = new THREE.Group(); roo.scale.setScalar(s); root.add(roo);
  piece(roo, M, B => {
    B.box(.95, 1.8, 1.05, FUR, 0, 2.0, 0, 0, true, .18); B.box(.75, 1.3, .2, BELLY, 0, 1.95, .5, 0, false, .18);
    B.box(.95, .55, .45, FUR2, 0, 1.6, .66, 0, true, .1); B.box(.8, .15, .3, INK, 0, 1.9, .7, 0, false);   // bolsa abierta
    B.box(.62, .62, .95, FUR, 0, 3.15, .4); B.box(.4, .4, .5, FUR2, 0, 3.0, .95); B.box(.16, .12, .1, INK, 0, 3.08, 1.21, 0, false);   // cabeza y hocico
    for (const sd of [-1, 1]) { B.box(.2, .7, .14, FUR, sd * .2, 3.7, .15, 0, true, -.2, sd * .2); B.box(.1, .5, .05, PINK, sd * .2, 3.7, .23, 0, false, -.2, sd * .2); B.box(.12, .14, .06, INK, sd * .2, 3.28, .88, 0, false); }
    B.box(.42, .42, 2.0, FUR2, 0, .75, -1.25, 0, true, -.45);   // cola
  });
  const legs = [-1, 1].map(sd => { const g = piece(roo, M, B => { B.box(.5, 1.1, 1.0, FUR, 0, -.4, 0); B.box(.36, .3, 1.7, FUR2, 0, -1.0, .45); }); g.position.set(sd * .42, 1.1, -.15); return g; });
  const arms = [-1, 1].map(sd => { const g = piece(roo, M, B => { B.box(.2, .75, .22, FUR, 0, -.35, 0); B.box(.24, .2, .26, FUR2, 0, -.75, .05, 0, false); }); g.position.set(sd * .42, 2.6, .5); return g; });
  const F = .78;   // de los pies al centro de la bolsa, hacia delante
  const place = (x, y, z, yaw, air, armUp) => {
    roo.position.set(x - Math.sin(yaw) * F * s, y, z - Math.cos(yaw) * F * s); roo.rotation.set(-air * .12, yaw, 0);
    for (const g of legs) g.rotation.x = air * .9;
    arms.forEach((g, j) => { g.rotation.x = -armUp * 2.2 + Math.sin(j * 3) * .1; });
  };
  const footY = carY => carY - 1.35 * s;
  return {
    pose(o) {
      const c = o.clk, m = o.mode;
      if (m === 'idle') return place(A[0], gA + Math.abs(Math.sin(c * 1.6)) ** 6 * .4, A[2], yawR, 0, .25 + Math.sin(c * 4) * .25);
      if (m === 'carry' && o.car) {
        const p = o.car, g = C.segs[o.seg], air = o.seg < 3 ? Math.sin(Math.PI * clamp(o.u * 1.2 - .1, 0, 1)) : 0;
        if (o.seg < 3) { const turn = 1 - smooth(clamp(o.t / .45, 0, 1)); return place(p.x, footY(p.y), p.z, angLerp(p.yaw, yawR, turn), air, .4); }
        const q = K[3]; return place(q[0], footY(q[1]) + Math.max(0, Math.sin(o.u * Math.PI * 2)) * .6, q[2], g.yaw, 0, smooth(clamp(o.u * 3, 0, 1)));   // la patada
      }
      // vuelta a su sitio en dos saltos
      const k = clamp((m === 'exit' ? o.t : 1.4 + o.t) / 2.6, 0, 1), q = K[3], e = smooth(k), hop = Math.abs(Math.sin(k * Math.PI * 2));
      const x = lerp(q[0], A[0], e), z = lerp(q[2], A[2], e), y = lerp(footY(q[1]), gA, e) + hop * 7, back = Math.atan2(A[0] - q[0], A[2] - q[2]);
      place(x, y, z, angLerp(back, yawR, smooth(clamp((k - .8) / .2, 0, 1))), hop > .2 ? 1 : 0, .3);
    },
  };
}
