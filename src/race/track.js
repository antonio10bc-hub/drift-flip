// Drift Flip · trazado de un circuito: de las esquinas a la línea central, con alturas, curvatura y ancho.
import { angDiff, smooth } from '../core/math.js';

export const HW = 8;   // media anchura del asfalto

// nodos {x, z, dx, dz, h, s, k} cada ~1 m; k = curvatura con signo (rad/m)
export function finalize(pts, closed = true) {
  const n = pts.length; let s = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const A = closed || i > 0 ? a : p, B = closed || i < n - 1 ? b : p, d = Math.hypot(B.x - A.x, B.z - A.z) || 1;
    p.dx = (B.x - A.x) / d; p.dz = (B.z - A.z) / d; p.h = Math.atan2(p.dx, p.dz);
    if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = s;
  }
  const L = s + Math.hypot(pts[0].x - pts[n - 1].x, pts[0].z - pts[n - 1].z);
  for (let i = 0; i < n; i++) { const a = pts[(i - 4 + n) % n], b = pts[(i + 4) % n]; pts[i].k = angDiff(b.h, a.h) / 8; }
  pts.L = L; return pts;
}
export function resample(pts, ds = 1) {   // reparte los puntos a distancia fija (cerrado), conservando las marcas de cada tramo
  const out = [], n = pts.length; let acc = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b.x - a.x, b.z - a.z);
    while (acc <= L) { const t = L ? acc / L : 0; out.push({ ...a, rail: acc === 0 || b.rail === a.rail ? a.rail : null, x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, t: a.rail ? a.t + (b.rail === a.rail ? (b.t - a.t) * t : 0) : 0 }); acc += ds; }
    acc -= L;
  }
  return out;
}
export const lat = p => [-p.dz, p.dx];   // vector lateral (izquierda)

// ---------- trazado: esquinas [x, z, radio, altura?] en orden de marcha. Una esquina alineada con sus vecinas es un punto de paso (solo da altura) ----------
export function makeTrack(def) {
  const CR = def.corners, n = CR.length, nrm = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
  const T = CR.map(([x, z, R], i) => {
    const p = CR[(i - 1 + n) % n], q = CR[(i + 1) % n], d0 = nrm(x - p[0], z - p[1]), d1 = nrm(q[0] - x, q[1] - z);
    return { R, d0, d1, tin: [x - d0[0] * R, z - d0[1] * R], tout: [x + d1[0] * R, z + d1[1] * R], cx: x - d0[0] * R + d1[0] * R, cz: z - d0[1] * R + d1[1] * R };
  });
  const raw = [];
  for (let i = 0; i < n; i++) {
    const a = T[i], b = T[(i + 1) % n], L = Math.hypot(b.tin[0] - a.tout[0], b.tin[1] - a.tout[1]), m = Math.max(1, Math.round(L));
    for (let k = 0; k < m; k++) raw.push({ x: a.tout[0] + (b.tin[0] - a.tout[0]) * k / m, z: a.tout[1] + (b.tin[1] - a.tout[1]) * k / m });
    const ma = Math.max(2, Math.round(b.R * Math.PI / 2));
    for (let k = 0; k < ma; k++) { const th = k / ma * Math.PI / 2, c = Math.cos(th), s = Math.sin(th); raw.push({ x: b.cx + (-b.d1[0] * c + b.d0[0] * s) * b.R, z: b.cz + (-b.d1[1] * c + b.d0[1] * s) * b.R }); }
  }
  const CL = finalize(resample(raw)), N = CL.length;
  const near = (x, z, hint = -1, win = 60) => {   // índice del nodo más cercano (busca primero cerca del anterior)
    let best = -1, bd = 1e18;
    const scan = (i0, i1) => { for (let j = i0; j <= i1; j++) { const i = ((j % N) + N) % N, p = CL[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } } };
    if (hint >= 0) { scan(hint - win, hint + win); if (bd < 30 * 30) return best; }
    scan(0, N - 1); return best;
  };
  // alturas: cada esquina con altura fija la del punto medio de su curva; entre dos, transición suave a lo largo de la pista
  const anc = [];
  CR.forEach((c, i) => { if (c[3] === undefined) return; const t = T[i], th = Math.PI / 4, x = t.cx + (-t.d1[0] * Math.cos(th) + t.d0[0] * Math.sin(th)) * t.R, z = t.cz + (-t.d1[1] * Math.cos(th) + t.d0[1] * Math.sin(th)) * t.R; anc.push({ i: near(x, z), y: c[3] }); });
  anc.sort((a, b) => a.i - b.i);
  for (let i = 0; i < N; i++) {
    if (!anc.length) { CL[i].y = 0; continue; }
    let a = anc[anc.length - 1], b = anc[0];
    for (let k = 0; k < anc.length; k++) if (anc[k].i <= i) { a = anc[k]; b = anc[(k + 1) % anc.length]; }
    const span = ((b.i - a.i) % N + N) % N || N, t = (((i - a.i) % N + N) % N) / span;
    CL[i].y = a.y + (b.y - a.y) * smooth(t);
  }
  // agua (rectángulos [x0, z0, x1, z1] o círculos {c: [x, z, r]}) y huecos a mano ([x, z, largo]): sin asfalto
  const rawWater = (x, z) => (def.water || []).some(w => w.c ? Math.hypot(x - w.c[0], z - w.c[1]) < w.c[2] : x > w[0] && x < w[2] && z > w[1] && z < w[3]);
  for (const p of CL) p.gap = p.y < 1 && rawWater(p.x, p.z);   // un puente sobre el agua no es hueco
  for (const [x, z, len] of def.gaps || []) { const c = near(x, z); for (let k = -len / 2; k <= len / 2; k++) CL[((c + Math.round(k)) % N + N) % N].gap = true; }
  for (const [x, z, len] of def.fords || []) { const c = near(x, z); for (let k = -len / 2; k <= len / 2; k++) CL[((c + Math.round(k)) % N + N) % N].gap = false; }   // vado: la pista cruza el agua a ras
  // la pista nunca es agua: un vado o un puente bajo cuentan como asfalto (salvo los huecos)
  const HWS = HW + (def.side ?? 3.2); let wh = -1;
  const water = (x, z) => { if (!rawWater(x, z)) return false; const i = near(x, z, wh); wh = i; const p = CL[i]; return p.gap || Math.hypot(p.x - x, p.z - z) > HWS + .5; };
  const startS = def.start ? near(def.start[0], def.start[1]) : 20;
  return { CL, L: CL.L, N, near, water, rawWater, startS, def, HWS,
    at: s => CL[((Math.round(s) % N) + N) % N],
    pt(s, off = 0) { const p = CL[((Math.round(s) % N) + N) % N], [lx, lz] = lat(p); return { x: p.x + lx * off, z: p.z + lz * off, y: p.y, h: p.h, dx: p.dx, dz: p.dz, k: p.k }; },
    sAt: (x, z) => near(x, z) };
}
