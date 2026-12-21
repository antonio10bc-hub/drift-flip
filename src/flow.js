// Drift Flip · finales limpios (DISENO.md §4.5): al soltarte una barra tiene que haber sitio para seguir.
// Con la ciudad ya montada se mira qué hay delante de cada extremo de cada barra; si lo que hay es un muro, el lateral de una rampa,
// un pilar u otra barra cruzada, los últimos metros se curvan (lo mínimo) hacia el hueco libre. No usa azar y no mueve nada más.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const FREE = 26, MIN_GAIN = 7;     // m libres que se quieren tras la barra; mejora mínima para tocarla
const CAR = 1.25, WALL = 266;      // medio ancho del coche con holgura; a partir de aquí manda la pared del borde

export function flowRails({ boxesNear, surfsNear, rails, railGeo, groundH, onRoad, keep = [] }) {
  const qB = [], qS = []; let qR = rails;   // qR: barras a tiro del extremo que se mira
  // ¿qué para al coche en (x, z) a altura y, yendo hacia (dx, dz)? (mismas reglas que blocked() en game.js)
  const stops = (x, z, y, dx, dz, self) => {
    for (const b of boxesNear(x, z, qB)) if (!b.dyn && b.h - y > .6 && !(b.y0 && y + 1.5 < b.y0) && Math.abs(x - b.x) < b.hw + CAR && Math.abs(z - b.z) < b.hd + CAR) return true;
    for (const s of surfsNear(x, z, qS)) {
      if (s.dyn) continue;
      const ex = x - s.x, ez = z - s.z, u = ex * s.s + ez * s.c, v = ex * s.c - ez * s.s;
      if (u < 0 || u > s.end || Math.abs(v) > s.w / 2 + CAR) continue;
      const h = s.k === 'k' ? s.b + s.H * u / s.L : s.R - Math.sqrt(s.R * s.R - Math.min(u, s.dm) ** 2);
      if (h - y > .6 && dx * s.s + dz * s.c < .85) return true;   // de frente se sube; de lado o por detrás es un muro
    }
    for (const r of qR) {
      if (r === self || r.moving || r.own || x < r.minx || x > r.maxx || z < r.minz || z > r.maxz) continue;
      for (const g of r.segs) {
        const t = clamp((x - g.ax) * g.dx + (z - g.az) * g.dz, 0, g.len), h = g.ah + g.dh * t - y;
        if (h > .25 && h < 1.6 && Math.abs(g.dx * dz - g.dz * dx) > .5 && Math.hypot(x - g.ax - g.dx * t, z - g.az - g.dz * t) < .9) return true;   // cruzada; casi paralela engancha sola
      }
    }
    return false;
  };
  // metros libres saliendo de (x, z, h) hacia (dx, dz): primero el vuelo, luego el suelo
  const free = (x, z, h, dx, dz, self) => {
    let y = h, vy = 3.5; const dt = 1 / 28;
    for (let d = 1; d <= FREE; d++) {
      const X = x + dx * d, Z = z + dz * d;
      if (Math.abs(X) > WALL || Z > WALL) { const n = Z > WALL ? Math.abs(dz) : Math.abs(dx); return n < .8 && y < 4 ? FREE : d; }   // al borde de lado: se sube a su pared de wallride
      if (Z < -281) return d;
      vy -= 34 * dt; y += vy * dt; const g = groundH(X, Z, y + 1); if (y <= g) { y = g; vy = 0; }
      if (stops(X, Z, y, dx, dz, self)) return d;
    }
    return FREE;
  };
  const near = (pts, L) => pts.some(([x, z], i) => { if (!i) return false; const [a, b] = pts[i - 1], q = (x - a) ** 2 + (z - b) ** 2 || 1, t = clamp(((L[0] - a) * (x - a) + (L[1] - b) * (z - b)) / q, 0, 1); return Math.hypot(L[0] - a - (x - a) * t, L[1] - b - (z - b) * t) < 1.4; });
  const cutAt = (pts, d) => {   // quita los últimos d metros
    const P = pts.slice(); let left = d;
    while (P.length > 1) { const a = P.at(-2), b = P.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > left) { const k = left / l; P[P.length - 1] = b.map((v, i) => v + (a[i] - v) * k); return P; } left -= l; P.pop(); }
    return P;
  };
  let n = 0;
  for (const r of rails) {
    if (r.closed || r.moving || r.own || r.sky || r.link || r.kick || r.straight || r.label || r.len < 6) continue;
    for (const end of [1, 0]) {
      const e = r.segs.at(-1), all = [...r.segs.map(g => [g.ax, g.az, g.ah]), [e.ax + e.dx * e.len, e.az + e.dz * e.len, e.ah + e.dh * e.len]], pts = end ? all : all.reverse();
      const [x, z, h] = pts.at(-1), [px, pz] = pts.at(-2), l = Math.hypot(x - px, z - pz), dx = (x - px) / l, dz = (z - pz) / l;
      const far = FREE + 13 + 6 + 13; qR = rails.filter(q => q !== r && !q.moving && !q.own && x > q.minx - far && x < q.maxx + far && z > q.minz - far && z < q.maxz + far);
      const low = h - groundH(x, z, h) < 2.2 ? groundH(x, z, h) : h, f0 = free(x, z, low, dx, dz, r);
      if (f0 >= FREE) continue;
      const letters = keep.filter(L => near(pts, L));
      let best = null;
      for (const cut of [0, 3, 6]) for (const arc of [6, 9, 13]) for (const deg of [20, 32, 45, 60, 75, 90]) for (const side of [1, -1]) {
        if (cut + arc > r.len * .6 || (best && deg * .25 + cut + (arc < 9 ? 2 : 0) >= best.cost)) continue;   // ni libre del todo mejoraría lo que ya hay
        const P = cutAt(pts, cut + arc), a0 = Math.atan2(dx, dz), N = Math.ceil(deg / 12), st = P.at(-1), tan = P.length > 1 ? Math.atan2(st[0] - P.at(-2)[0], st[1] - P.at(-2)[1]) : a0;
        let [cx, cz] = st, ok = true, A = tan;
        for (let i = 1; i <= N; i++) {
          A = tan + side * deg * Math.PI / 180 * (i - .5) / N; cx += Math.sin(A) * arc / N; cz += Math.cos(A) * arc / N;
          const y = st[2] + (h - st[2]) * i / N;
          if (stops(cx, cz, y - .3, Math.sin(A), Math.cos(A), r) || (y < 4 && onRoad(cx, cz)) || Math.abs(cx) > WALL || cz > WALL) { ok = false; break; }
          P.push([cx, cz, y]);
        }
        if (!ok || letters.some(L => !near(P, L))) continue;
        const g = low === h ? h : groundH(cx, cz, h), f = free(cx, cz, g, Math.sin(A), Math.cos(A), r);
        const cost = Math.max(0, FREE - f) * 3 + deg * .25 + cut + (arc < 9 ? 2 : 0);
        if (f >= f0 + MIN_GAIN && (!best || cost < best.cost)) best = { cost, P };
      }
      if (best) { Object.assign(r, railGeo(end ? best.P : best.P.reverse(), false, r.np)); n++; }
    }
  }
  return n;
}
