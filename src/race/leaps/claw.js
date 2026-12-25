// Drift Flip · salto de fe de TOKIO (src/race/leap.js, DISENO.md §18.5): una MÁQUINA DE GANCHO gigante. La garra espera abierta sobre la diana,
// te atrapa, sube, te lleva colgando por su riel de neón entre las torres y te suelta sobre la pista. Luego vuelve a su sitio.
import * as THREE from 'three';
import { rootOf, piece, clamp, smooth, lerp } from './lib.js';

const STEEL = 0xb8bcc8, DARK = 0x2a2a3a, PINK = 0xff4fd8, CYAN = 0x40e0ff, YEL = 0xf2e040;

export function build({ M, group, lp, C }) {
  const root = rootOf(group), K = C.K, A = K[0], E = K[2] || K.at(-2), H = Math.max(A[1] + 11, E[1]) + 8.5;   // riel por encima de todo el recorrido
  const yaw = Math.atan2(E[0] - A[0], E[2] - A[2]), len = Math.hypot(E[0] - A[0], E[2] - A[2]) + 16, mx = (A[0] + E[0]) / 2, mz = (A[2] + E[2]) / 2;
  // ---- riel: viga de celosía con luces de neón y cables que suben a la noche ----
  const rail = piece(root, M, B => {
    for (const sd of [-1, 1]) { B.box(.4, .4, len, STEEL, sd * 1.1, 0, 0); B.glow(.12, .12, len, sd > 0 ? PINK : CYAN, sd * 1.35, -.25, 0); }
    B.box(2.6, .25, len, DARK, 0, .45, 0);
    for (let z = -len / 2; z <= len / 2; z += 3) { B.box(2.4, .18, .18, STEEL, 0, -.1, z, 0, false); B.box(.12, .12, 3.6, STEEL, 0, .1, z + 1.5, 0, false, 0, .6); }
    for (const z of [-len / 2 + 2, len / 2 - 2]) for (const sd of [-1, 1]) B.box(.1, 60, .1, 0x5a5a6a, sd * 1.1, 30.2, z, 0, false);
    for (let k = 0; k < 7; k++) { const z = -len / 2 + 4 + k * (len - 8) / 6; B.glow(1.4, 1.0, .2, [PINK, CYAN, YEL][k % 3], 0, 1.4, z); B.box(1.6, 1.2, .15, DARK, 0, 1.4, z - .1, 0, false); }   // letreros
  });
  rail.position.set(mx, H, mz); rail.rotation.y = yaw;
  // ---- carro del riel, cable y garra (cabeza con tres dedos que se abren) ----
  const trolley = piece(root, M, B => { B.box(3.2, 1.2, 3.2, PINK, 0, -.8, 0); B.box(3.4, .3, 3.4, DARK, 0, -.1, 0); B.glow(3.3, .2, .3, YEL, 0, -1.2, 1.65); B.glow(3.3, .2, .3, YEL, 0, -1.2, -1.65); });
  const cable = piece(root, M, B => B.box(.16, 1, .16, 0x9a9aa8, 0, -.5, 0, 0, false));
  const claw = new THREE.Group(); root.add(claw);
  piece(claw, M, B => { B.box(2.4, 1.6, 2.4, STEEL, 0, .8, 0); B.box(2.6, .4, 2.6, PINK, 0, 1.5, 0); B.glow(.5, .5, .1, CYAN, 0, .9, 1.25); B.box(1.2, .6, 1.2, DARK, 0, 1.9, 0); });
  const fingers = [];
  for (let k = 0; k < 3; k++) {
    const pv = new THREE.Group(), a = k / 3 * Math.PI * 2; pv.rotation.y = a; claw.add(pv);
    const f = new THREE.Group(); f.position.set(0, .1, 1.1); pv.add(f); fingers.push(f);
    piece(f, M, B => { B.box(.55, 3.2, .55, STEEL, 0, -1.6, 0); B.box(.55, .55, 1.8, STEEL, 0, -3.1, -.7); B.box(.6, .6, .6, PINK, 0, -3.1, -1.5); });
  }
  const top = (x, z) => { const u = (x - mx) * Math.sin(yaw) + (z - mz) * Math.cos(yaw); return [mx + Math.sin(yaw) * u, mz + Math.cos(yaw) * u]; };   // sobre el riel, lo más cerca de (x, z)
  const at = (x, y, z, open, sw) => {
    claw.position.set(x, y, z); claw.rotation.set(0, yaw + Math.sin(sw) * .05, Math.sin(sw) * .08);
    for (const f of fingers) f.rotation.x = -.15 - open * .75;
    const [tx, tz] = top(x, z); trolley.position.set(tx, H, tz); trolley.rotation.y = yaw;
    const L = Math.max(.5, H - 1.4 - (y + 2.2)); cable.position.set(x, H - 1.4, z); cable.scale.set(1, L, 1);
  };
  const idle = (c, open) => at(A[0], A[1] + 3.4 + Math.sin(c * 1.3) * .3, A[2], open, c * 1.1);
  return {
    pose(o) {
      const c = o.clk, m = o.mode;
      if (m === 'idle') return idle(c, .85 + Math.sin(c * 2.1) * .1);
      if (m === 'carry' && o.car) {
        const p = o.car;
        if (o.seg < 2) return at(p.x, p.y + 1.9, p.z, o.seg === 0 && o.u < .15 ? .85 - o.u / .15 * .85 : 0, o.t * 4.2);   // te sujeta (la garra se cierra al cogerte)
        const g = C.segs[1], q = K[2]; return at(q[0], q[1] + 1.9, q[2], smooth(clamp(o.u * 4, 0, 1)), g.T * 4.2 + o.u * 3);   // se abre y te suelta
      }
      // vuelve a su sitio por el riel
      const k = smooth(clamp((m === 'exit' ? o.t : 1.4 + o.t) / 2.6, 0, 1)), q = K[2];
      at(lerp(q[0], A[0], k), lerp(q[1] + 1.9, A[1] + 3.4, k) + Math.sin(k * Math.PI) * 4, lerp(q[2], A[2], k), .9, c * 1.1);
    },
  };
}
