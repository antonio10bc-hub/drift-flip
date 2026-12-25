// Drift Flip · altura e inclinación del suelo en un punto.

export function createGroundQuery({ GB, GS, qB, qS, qpH }) {
  const railBroken = (r, t) => r.brk && r.brk.some(k => t > k.a && t < k.b);
  function surfLocal(s, x, z) { const dx = x - s.x, dz = z - s.z; return [dx * s.s + dz * s.c, dx * s.c - dz * s.s]; }
  const surfIn = (s, u, v) => u >= 0 && u <= s.end && Math.abs(v) <= s.w / 2;
  const surfH = (s, u) => s.k === 'k' ? s.b + s.H * u / s.L : u <= s.dm ? qpH(s.R, u) : s.Hc;
  // y: altura de quien pregunta. Las losas (cajas con .y0: alas, fuselajes, calzada elevada, tejados) solo son suelo si estás a su altura o encima; por debajo se pasa
  function groundH(x, z, y = Infinity) {
    let h = 0;
    for (const b of GB.near(x, z, qB)) if ((b.floor || b.top || b.h < 3) && Math.abs(x - b.x) <= b.hw && Math.abs(z - b.z) <= b.hd && b.h > h && !(b.y0 && y < b.h - 1.2)) h = b.h;
    for (const s of GS.near(x, z, qS)) { const dx = x - s.x, dz = z - s.z, u = dx * s.s + dz * s.c, v = dx * s.c - dz * s.s; if (surfIn(s, u, v)) { const k = surfH(s, u); if (k > h && !(s.hang && y < k - 1.2)) h = k; } }
    return h;
  }
  function gradH(x, z, y) { const e = .35; return [(groundH(x + e, z, y) - groundH(x - e, z, y)) / (2 * e), (groundH(x, z + e, y) - groundH(x, z - e, y)) / (2 * e)]; }

  return { railBroken, surfLocal, surfIn, surfH, groundH, gradH };
}
