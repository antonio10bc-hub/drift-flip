// ---------- Drift Flip · acústica del sitio ----------
// Mira las cajas de colisión que rodean al coche y dice cuánto encierra el sitio: techo encima (túnel, bajo un puente, nave)
// y paredes a los lados (calle estrecha). audio.js lo usa para la reverberación, la lluvia tapada y el soplo de lo que pasa rozando.
const R = 16, buf = [];
export function createAcoustics(GB) {
  const sp = { cov: 0, wall: 0, pass: 0 }, last = [99, 99]; let n = 0;
  // S: coche (posición, yaw y velocidad). Se recalcula uno de cada 4 fotogramas; `pass` vale 1 (izquierda) o -1 (derecha) solo el fotograma en que algo pasa rozando
  return function space(S) {
    sp.pass = 0; if (n++ % 4) return sp;
    const y = S.y + 1.2, v = Math.hypot(S.vx, S.vz), yaw = v > 4 ? Math.atan2(S.vx, S.vz) : S.yaw, lx = Math.cos(yaw), lz = -Math.sin(yaw);   // lado izquierdo
    let cov = 0; const d = [99, 99], hi = [0, 0]; buf.length = 0;
    for (const b of GB.range(S.x - R, S.z - R, S.x + R, S.z + R, buf)) {
      const dx = b.x - S.x, dz = b.z - S.z;
      if (b.y0 && b.y0 > y) { if (b.y0 < y + 16 && Math.abs(dx) < b.hw && Math.abs(dz) < b.hd) cov = 1; continue; }
      if (b.h < y + .6 || (Math.abs(dx) < b.hw && Math.abs(dz) < b.hd)) continue;
      for (let k = 0; k < 2; k++) {   // rayo a cada lado contra la caja
        const ux = k ? -lx : lx, uz = k ? -lz : lz; let t0 = 0, t1 = R;
        for (const [c, h, u] of [[dx, b.hw, ux], [dz, b.hd, uz]]) {
          if (Math.abs(u) < 1e-4) { if (Math.abs(c) > h) t1 = -1; } else { const p = (c - h) / u, q = (c + h) / u; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
        }
        if (t0 <= t1 && t0 < d[k]) { d[k] = t0; hi[k] = b.h - y; }
      }
    }
    const tall = k => d[k] < R ? (1 - d[k] / R) * Math.min(1, hi[k] / 5) : 0;
    sp.cov = cov; sp.wall = Math.min(1, tall(0) + tall(1));
    for (let k = 0; k < 2; k++) { if (v > 17 && d[k] < 4.2 && last[k] > 9) sp.pass = k ? -1 : 1; last[k] = d[k]; }
    return sp;
  };
}
