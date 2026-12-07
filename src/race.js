// Drift Flip: CIRCUITOS. Motor común de los circuitos del mundo (src/circuits.js): trazado cerrado por esquinas redondeadas con
// alturas, huecos sobre el agua o el vacío, asfalto, pianos, meta, elementos de juego a lo largo de la pista y 4 rivales IA.
// Cada circuito es una escena aparte del mapa abierto: game.js intercambia cajas/rampas/barras al entrar y salir.
import * as THREE from 'three';

const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const angDiff = (a, b) => ((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI;
const smooth = t => t * t * (3 - 2 * t);
const G = 34;
export const HW = 8;   // media anchura del asfalto

// nodos {x, z, dx, dz, h, s, k} cada ~1 m; k = curvatura con signo (rad/m)
function finalize(pts, closed = true) {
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
function resample(pts, ds = 1) {   // reparte los puntos a distancia fija (cerrado), conservando las marcas de cada tramo
  const out = [], n = pts.length; let acc = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b.x - a.x, b.z - a.z);
    while (acc <= L) { const t = L ? acc / L : 0; out.push({ ...a, rail: acc === 0 || b.rail === a.rail ? a.rail : null, x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, t: a.rail ? a.t + (b.rail === a.rail ? (b.t - a.t) * t : 0) : 0 }); acc += ds; }
    acc -= L;
  }
  return out;
}
const lat = p => [-p.dz, p.dx];   // vector lateral (izquierda)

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
  const water = (x, z) => (def.water || []).some(w => w.c ? Math.hypot(x - w.c[0], z - w.c[1]) < w.c[2] : x > w[0] && x < w[2] && z > w[1] && z < w[3]);
  for (const p of CL) p.gap = p.y < 1 && water(p.x, p.z);   // un puente sobre el agua no es hueco
  for (const [x, z, len] of def.gaps || []) { const c = near(x, z); for (let k = -len / 2; k <= len / 2; k++) CL[((c + Math.round(k)) % N + N) % N].gap = true; }
  const startS = def.start ? near(def.start[0], def.start[1]) : 20;
  return { CL, L: CL.L, N, near, water, startS, def,
    at: s => CL[((Math.round(s) % N) + N) % N],
    pt(s, off = 0) { const p = CL[((Math.round(s) % N) + N) % N], [lx, lz] = lat(p); return { x: p.x + lx * off, z: p.z + lz * off, y: p.y, h: p.h, dx: p.dx, dz: p.dz, k: p.k }; },
    sAt: (x, z) => near(x, z) };
}

// ---------- fusión de cajas (mismo truco que city.js: pocas llamadas de dibujo) ----------
const BASE = new THREE.BoxGeometry(1, 1, 1), BP = BASE.attributes.position.array, BN = BASE.attributes.normal.array, BI = BASE.index.array;
export function batchGeo(list, color = true) {
  const n = list.length, pos = new Float32Array(n * 72), nor = new Float32Array(n * 72), col = color ? new Float32Array(n * 72) : null, idx = new Uint32Array(n * 36), C = new THREE.Color();
  list.forEach(([w, h, d, c, x, y, z, ry], k) => {
    if (color) C.setHex(c);
    const cs = ry ? Math.cos(ry) : 1, sn = ry ? Math.sin(ry) : 0;
    for (let v = 0; v < 24; v++) {
      const o = k * 72 + v * 3, lx = BP[v * 3] * w, lz = BP[v * 3 + 2] * d, nx = BN[v * 3], nz = BN[v * 3 + 2];
      pos[o] = x + lx * cs + lz * sn; pos[o + 1] = y + BP[v * 3 + 1] * h; pos[o + 2] = z - lx * sn + lz * cs;
      nor[o] = nx * cs + nz * sn; nor[o + 1] = BN[v * 3 + 1]; nor[o + 2] = -nx * sn + nz * cs;
      if (color) { col[o] = C.r; col[o + 1] = C.g; col[o + 2] = C.b; }
    }
    for (let i = 0; i < 36; i++) idx[k * 36 + i] = BI[i] + k * 24;
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (color) g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g;
}
// banda del suelo que sigue la pista entre dos desplazamientos laterales, a la altura de cada nodo (se corta en los huecos)
function ribbon(CL, o0, o1, dy, step = 1, skipGap = true) {
  const n = Math.ceil(CL.length / step), pos = [], idx = [];
  let prev = -1;
  for (let k = 0; k <= n; k++) {
    const p = CL[(k * step) % CL.length], [lx, lz] = lat(p);
    if (skipGap && p.gap) { prev = -1; continue; }
    const v = pos.length / 3; pos.push(p.x + lx * o0, p.y + dy, p.z + lz * o0, p.x + lx * o1, p.y + dy, p.z + lz * o1);
    if (prev >= 0) idx.push(prev, v, prev + 1, prev + 1, v, v + 1);
    prev = v;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const nr = new Float32Array(pos.length); for (let i = 1; i < nr.length; i += 3) nr[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
  return g;
}
// pared vertical bajo el borde de la pista elevada (de la altura del asfalto hasta y0)
function skirt(CL, off, depth = null, step = 2) {
  const pos = [], idx = []; let prev = -1;
  for (let k = 0; k <= CL.length; k += step) {
    const p = CL[k % CL.length], [lx, lz] = lat(p);
    if (p.gap || p.y < .35) { prev = -1; continue; }
    const v = pos.length / 3, x = p.x + lx * off, z = p.z + lz * off; pos.push(x, p.y, z, x, depth === null ? 0 : p.y - depth, z);
    if (prev >= 0) idx.push(prev, v, prev + 1, prev + 1, v, v + 1);
    prev = v;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- construcción: H trae los ayudantes de game.js (escriben en el grupo y listas activas) ----------
export function buildRace(def, TR, H) {
  const { group, part, kicker, slope, platform, qp, railPath, rails, surfs, M, grad, glow, tint } = H;
  const CL = TR.CL, N = CL.length, SIDE = def.side ?? 3.2, HWS = HW + SIDE;
  const R = { def, T: TR, cl: CL, L: CL.L, startS: TR.startS, feats: [], solid: [], anim: [], hits: [], water: TR.water };
  const B = [], BH = [], GL = [];
  const box = (w, h, d, c, x, y, z, hull = true, ry = 0) => { B.push([w, h, d, c, x, y, z, ry]); if (hull) BH.push([w + .09, h + .09, d + .09, 0, x, y, z, ry]); };
  const glowBox = (w, h, d, c, x, y, z, ry = 0) => GL.push([w, h, d, c, x, y, z, ry]);
  const solid = (x, z, w, d, h, o = {}) => { const b = { x, z, hw: w / 2, hd: d / 2, h, floor: false, ...o }; R.solid.push(b); return b; };
  const toon = (c, o) => new THREE.MeshToonMaterial({ color: c, gradientMap: grad, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -o, polygonOffsetUnits: -o * 4 });
  const add = (g, m) => { const o = new THREE.Mesh(g, m); group.add(o); return o; };
  const C = def.col;

  // suelo del circuito y agua
  add(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: C.ground, gradientMap: grad }));
  for (const w of def.water || []) {
    const g = w.c ? new THREE.CircleGeometry(w.c[2], 32).rotateX(-Math.PI / 2).translate(w.c[0], 0, w.c[1]) : new THREE.PlaneGeometry(Math.min(1400, w[2] - w[0]), Math.min(1400, w[3] - w[1])).rotateX(-Math.PI / 2).translate((Math.max(-700, w[0]) + Math.min(700, w[2])) / 2, 0, (Math.max(-700, w[1]) + Math.min(700, w[3])) / 2);
    add(g, toon(C.water ?? 0x2f88c0, 2));
  }
  // asfalto, arcén, bordes y pianos
  add(ribbon(CL, -HWS, HWS, .02), toon(C.side, 1));
  add(ribbon(CL, -HW, HW, .05), toon(C.road, 3));
  for (const s of [-1, 1]) add(ribbon(CL, s * (HW - .9), s * (HW - .55), .07), toon(C.line ?? 0xe8ecdc, 5));
  if (def.skirt !== false) {   // pista elevada: pared o pilares hasta el suelo
    const sm = toon(C.skirt ?? 0x8a8a94, 0);
    if (def.pillars) {
      for (const s of [-1, 1]) add(skirt(CL, s * HWS, 1.4), sm);
      const deck = new THREE.Mesh(ribbon(CL, -HWS, HWS, -1.4), toon(C.skirt ?? 0x8a8a94, 0)); group.add(deck);
      for (let i = 0; i < N; i += 14) { const p = CL[i]; if (p.y < 2 || p.gap) continue; for (const s of [-.55, .55]) { const [lx, lz] = lat(p); box(1.6, p.y - 1.4, 1.6, C.skirt ?? 0x8a8a94, p.x + lx * s * HWS, (p.y - 1.4) / 2, p.z + lz * s * HWS); } }
    } else for (const s of [-1, 1]) add(skirt(CL, s * HWS), sm);
  }
  for (let i = 0; i < N; i += 2) {   // pianos en las curvas, línea discontinua en las rectas
    const p = CL[i], [lx, lz] = lat(p); if (p.gap) continue;
    if (Math.abs(p.k) > .012) for (const s of [-1, 1]) box(1.2, .14, 1.2, (i >> 1) % 2 ? C.kerb[0] : C.kerb[1], p.x + lx * s * (HW + .4), p.y + .07, p.z + lz * s * (HW + .4), false);
    else if (i % 8 === 0 && def.dash !== false) box(.3, .06, .3, C.dash ?? 0xe8dca0, p.x, p.y + .07, p.z, false, p.h);
  }
  // pista elevada: tramos de rampa de 4 m (girados, solapados por fuera en las curvas) que hacen de suelo
  for (let i = 0; i < N; i += 4) {
    const a = CL[i], b = CL[(i + 4) % N];
    if (a.gap || b.gap || (a.y < .03 && b.y < .03)) continue;
    const ext = .8 + Math.abs(a.k) * HWS * 4, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz), sl = (b.y - a.y) / d, L = d + ext * 2;
    surfs.push({ k: 'k', x: a.x - dx / d * ext, z: a.z - dz / d * ext, yaw, w: HWS * 2, L, H: sl * L, b: a.y - sl * ext, end: L, s: Math.sin(yaw), c: Math.cos(yaw), track: true });
  }
  {   // línea de meta a cuadros + pórtico con cartel
    const p = CL[TR.startS], [lx, lz] = lat(p), y = p.y;
    for (let k = -8; k < 8; k++) for (let r = 0; r < 2; r++) { const o = k + .5, f = r - .5; box(1, .06, 1, (k + r) % 2 ? 0x0f0f1b : 0xf4f4e8, p.x + lx * o + p.dx * f, y + .07, p.z + lz * o + p.dz * f, false, p.h); }
    for (const s of [-1, 1]) { box(.7, 8, .7, 0x2a2a36, p.x + lx * s * (HW + 1.5), y + 4, p.z + lz * s * (HW + 1.5)); }
    const g = new THREE.Group(); g.position.set(p.x, y + 8.2, p.z); g.rotation.y = p.h; group.add(g);
    part(g, (HW + 1.5) * 2 + .7, .8, .8, C.gantry ?? 0xd83a4a, 0, 0, 0);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d');
    const draw = () => { x.fillStyle = '#0f0f1b'; x.fillRect(0, 0, 512, 96); x.strokeStyle = '#e8c870'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 90); x.fillStyle = '#e8c870'; x.font = "40px 'Dela Gothic One', sans-serif"; x.textAlign = 'center'; x.fillText(def.gp, 256, 62); tex.needsUpdate = true; };
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace; draw(); document.fonts?.ready.then(draw);
    for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.25), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(0, 1.7, s * .42); if (s < 0) m.rotation.y = Math.PI; g.add(m); }
    part(g, 12.3, 2.5, .6, 0x0f0f1b, 0, 1.7, 0, false);
    R.spawnAt = (back, off) => { const q = CL[((TR.startS - back) % N + N) % N], [qx, qz] = lat(q); return { x: q.x + qx * off, z: q.z + qz * off, yaw: q.h, y: q.y + 1 }; };
    R.spawn = R.spawnAt(34, -3);
  }

  // ---- ayudantes para colocar elementos a lo largo de la pista (s en metros desde el nodo 0, off lateral +izquierda) ----
  const feat = (id, f, all = false) => { f.id = id; f.all = all; R.feats.push(f); return f; };
  const lastRail = () => rails[rails.length - 1];
  const P = (s, off = 0) => TR.pt(s, off);
  const kc = C.kick;
  const K = {
    box, glowBox, solid, add, toon, part, group, glow, P, HW, HWS, CL, T: TR, R, M,
    kick(id, s, off, w, L, H, o = {}) {   // salto alineado con la pista
      const p = P(s, off), yaw = p.h + (o.yaw || 0); kicker(p.x, p.z, yaw, w, L, H, p.y + (o.b || 0)); if (kc) tint(kc);
      return id ? feat(id, { x: p.x, z: p.z, yaw, L }, o.all) : null;
    },
    slopeAt(s, off, w, L, H, o = {}) { const p = P(s, off), yaw = p.h + (o.yaw || 0); slope(p.x, p.z, yaw, w, L, H, p.y + (o.b || 0)); if (kc) tint(kc); return { x: p.x, z: p.z, yaw, L }; },
    rail(id, s0, s1, off, h, o = {}) {   // barra que sigue la pista (wave: ondulación; h1: altura final)
      const pts = [], h1 = o.h1 ?? h;
      for (let s = s0; ; s += 4) { const t = Math.min(1, (s - s0) / (s1 - s0)), p = P(Math.min(s, s1), off); pts.push([p.x, p.z, p.y + h + (h1 - h) * t + (o.wave ? Math.sin(t * Math.PI * (o.waves || 3)) * o.wave : 0)]); if (s >= s1) break; }
      railPath(pts, false, !!o.np); const r = lastRail();
      return id ? feat(id, { rails: [r] }, o.all) : r;
    },
    railPts(id, pts, o = {}) { railPath(pts, false, !!o.np); const r = lastRail(); return id ? feat(id, { rails: [r], kick: o.kick }, o.all) : r; },
    route(id, pts, all = false) { return feat(id, { pts }, all); },   // recorrido a mano para los rivales: [x, z, rápido]
    plat(x, z, w, d, h) { platform(x, z, w, d, h); },
    qp(x, z, yaw, w, Rr, c) { qp(x, z, yaw, w, Rr); if (c) tint(c); },
    kicker(x, z, yaw, w, L, H, b = 0, lip = true) { kicker(x, z, yaw, w, L, H, b, lip); if (kc) tint(kc); },
    dist(x, z) { const i = TR.near(x, z); return [Math.hypot(CL[i].x - x, CL[i].z - z), CL[i]]; },
    anim(f) { R.anim.push(f); },
    hit(f) { R.hits.push(f); },
    dyn(x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.userData.dyn = true; group.add(g); return g; },
    // relleno del entorno: manzanas de 16 m (u 8 m pegadas a la pista) hasta ±272; cell(x0, x1, z0, z1, d, p) decide qué va en cada una
    fill(cell, clr = HWS + 1, step = 16) {
      for (let gx = -272; gx < 272; gx += step) for (let gz = -272; gz < 272; gz += step) {
        const [d, p] = K.distRect(gx, gx + step, gz, gz + step);
        if (d > clr) { cell(gx, gx + step, gz, gz + step, d, p); continue; }
        const h = step / 2; for (const [ox, oz] of [[0, 0], [h, 0], [0, h], [h, h]]) { const a = gx + ox, b = gz + oz, [d2, p2] = K.distRect(a, a + h, b, b + h); if (d2 > clr) cell(a, a + h, b, b + h, d2, p2); }
      }
    },
    distRect(x0, x1, z0, z1) { let m = 1e9, bp = null; for (let i = 0; i < N; i += 3) { const p = CL[i], dx = Math.max(x0 - p.x, 0, p.x - x1), dz = Math.max(z0 - p.z, 0, p.z - z1), d = dx * dx + dz * dz; if (d < m) { m = d; bp = p; } } return [Math.sqrt(m), bp]; },
    far(n, r0, r1, f) { for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.03, .03); f(Math.cos(a) * rnd(r0, r1), Math.sin(a) * rnd(r0, r1), a); } },
    rnd, pick: a => a[Math.random() * a.length | 0],
  };
  def.build(K);

  add(batchGeo(B), M.toon); add(batchGeo(BH, false), M.hull);
  if (GL.length) add(batchGeo(GL), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  return R;
}

// ---------- rivales: siguen una línea de carrera propia (carril + elementos que toman) ----------
const RIVALS = [
  { name: 'CHISPA', col: '#ff8a30', lane: -1.5, vmax: 39.5 },
  { name: 'NEÓN', col: '#8ad8f0', lane: 1.5, vmax: 40.5 },
  { name: 'BRASA', col: '#d83a4a', lane: 4, vmax: 38.5 },
  { name: 'MENTA', col: '#5ad06a', lane: 0, vmax: 41 },
];
export const RIVAL_INFO = RIVALS;

function buildRoute(R, def, k, railAt) {
  const TR = R.T, CL = TR.CL;
  const base = CL.map(p => { const [lx, lz] = lat(p); return { x: p.x + lx * def.lane, z: p.z + lz * def.lane, cs: p.s }; });
  const segs = [];
  const sOf = (x, z) => CL[TR.near(x, z)].s;
  const railPts = r => { const out = []; for (let t = 0; t <= r.len; t += 1) { const q = railAt(r, t); out.push({ x: q.x, z: q.z, rail: r, t, f: true }); } const q = railAt(r, r.len); out.push({ x: q.x, z: q.z, rail: r, t: r.len, f: true }); return out; };
  const kickPts = (kk, uMax = kk.L + 26) => { const fx = Math.sin(kk.yaw), fz = Math.cos(kk.yaw), out = []; for (let u = -14; u <= uMax; u += 2) out.push({ x: kk.x + fx * u, z: kk.z + fz * u, f: true, fast: true }); return out; };
  R.feats.forEach((f, j) => {   // cada rival toma uno sí y otro no (alternando entre rivales); los obligatorios (saltos sobre huecos), todos
    if (!f.all && (j + k) % 2) return;
    let pts = [];
    if (f.pts) pts = f.pts.map(([x, z, fast]) => ({ x, z, f: true, fast: !!fast }));
    else {
      if (f.kick) pts.push(...kickPts(f.kick, f.kick.L + 4));
      if (f.x !== undefined) pts.push(...kickPts(f));
      if (f.rails) f.rails.forEach(r => pts.push(...railPts(r)));
    }
    segs.push({ a: sOf(pts[0].x, pts[0].z) - 35, b: sOf(pts.at(-1).x, pts.at(-1).z) + 30, pts });
  });
  const route = []; const inSeg = s => segs.find(g => s >= g.a && s <= g.b);
  for (let i = 0; i < base.length; i++) {
    const g = inSeg(base[i].cs);
    if (!g) { route.push(base[i]); continue; }
    if (!g.done) { g.done = true; route.push(...g.pts.map(p => ({ ...p }))); }
  }
  for (let it = 0; it < 30; it++) {   // suavizado de los empalmes (los elementos quedan fijos)
    const cp = route.map(p => ({ x: p.x, z: p.z }));
    for (let i = 0; i < route.length; i++) if (!route[i].f) { const a = cp[(i - 1 + route.length) % route.length], b = cp[(i + 1) % route.length]; route[i].x = (a.x + b.x + cp[i].x * 2) / 4; route[i].z = (a.z + b.z + cp[i].z * 2) / 4; }
  }
  const rs = finalize(resample(route, 1));
  const n = rs.length, v = new Float32Array(n), vm = def.vmax * (R.def.rivalK ?? 1);   // perfil de velocidad: curvas (aceleración lateral máx.), frenada hacia atrás
  for (let i = 0; i < n; i++) { const p = rs[i]; v[i] = Math.min(vm, Math.sqrt(42 / Math.max(1e-4, Math.abs(p.k)))); if (p.rail) v[i] = clamp(v[i], 33, 38); if (p.fast) v[i] = Math.max(v[i], 34); }
  for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * 26)); }
  rs.v = v; return rs;
}

export function makeRivals(R, H) {
  const { group, makeCar, part, groundH, railAt, spawn, dust, sfx } = H;
  const list = [], used = new Set(), TR = R.T;
  RIVALS.forEach((def, i) => {
    const C = makeCar(part, { persist: false });
    for (let k = 0; k < 30; k++) { C.random(); if (!used.has(C.cfg.pintura)) break; } used.add(C.cfg.pintura);
    C.car.userData.dyn = true; group.add(C.car);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.7), new THREE.MeshBasicMaterial({ color: 0x0f0f1b, transparent: true, opacity: .3, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.userData.dyn = true; group.add(sh);
    const route = buildRoute(R, def, i, railAt);
    list.push({ def, C, sh, route, s: 0, s0: 0, p0: 0, v: 0, y: 0, vy: 0, gvy: 0, air: false, rail: false, off: 0, offV: 0, yaw: 0, drift: 0, trick: null, cd: 0, x: 0, z: 0, vx: 0, vz: 0 });
  });
  const at = (r, s) => { const rt = r.route, n = rt.length, f = ((s % rt.L) + rt.L) % rt.L, i = Math.min(n - 1, Math.floor(f / rt.L * n)), a = rt[i], b = rt[(i + 1) % n], t = clamp(f / rt.L * n - i, 0, 1); return { a, b, t, i }; };
  function place(r) { const { a, b, t } = at(r, r.s); r.x = a.x + (b.x - a.x) * t; r.z = a.z + (b.z - a.z) * t; r.y = groundH(r.x, r.z, R.cl[TR.near(r.x, r.z)].y + 2); r.yaw = a.h; r.air = r.rail = false; r.vy = r.gvy = 0; r.trick = null; r.off = r.offV = 0; r.drift = 0; }
  // parrilla: cada rival a `back` metros por detrás de la meta, en su carril
  function grid() {
    list.forEach((r, i) => {
      const back = Math.round(7 + i * 6.5), q = R.cl[((TR.startS - back) % TR.N + TR.N) % TR.N], rt = r.route;
      let bi = 0, bd = 1e18; for (let j = 0; j < rt.length; j++) { const d = (rt[j].x - q.x) ** 2 + (rt[j].z - q.z) ** 2; if (d < bd) { bd = d; bi = j; } }
      r.s = r.s0 = rt[bi].s; r.p0 = -back; r.v = 0; place(r); show(r);
    });
  }
  // progreso en metros de pista desde la salida (para la clasificación)
  const prog = r => r.p0 + (r.s - r.s0) * R.L / r.route.L;
  const TRICKS = [{ roll: 1 }, { roll: -1 }, { pitch: -1 }, { pitch: 1 }, { yaw: 1 }, { yaw: -1 }, { roll: 1, yaw: 1 }];
  function show(r) { const C = r.C; C.car.position.set(r.x, r.y, r.z); C.car.rotation.y = r.yaw; C.tilt.rotation.set(0, 0, 0); r.sh.position.set(r.x, r.y + .06, r.z); r.sh.rotation.z = r.yaw; }

  function update(dt) {
    for (const r of list) {
      const rt = r.route; r.cd = Math.max(0, r.cd - dt);
      let { a, b, t, i } = at(r, r.s);
      const vt = rt.v[i];
      r.v += clamp(vt - r.v, -30 * dt, (r.rail && r.v > 33 ? 4 : 13) * dt);
      r.s += r.v * dt; ({ a, b, t, i } = at(r, r.s));
      const nx = a.x + (b.x - a.x) * t, nz = a.z + (b.z - a.z) * t, lx = -a.dz, lz = a.dx;
      r.offV += (-7 * r.off - 4 * r.offV) * dt; r.off += r.offV * dt;   // golpes: muelle de vuelta a su línea (en barras y elementos casi nada)
      if (a.f || r.rail) { r.off *= Math.exp(-5 * dt); r.offV *= Math.exp(-5 * dt); } else r.off = clamp(r.off, -4.5, 4.5);
      const px = r.x, pz = r.z; r.x = nx + lx * r.off; r.z = nz + lz * r.off;
      r.vx = (r.x - px) / dt; r.vz = (r.z - pz) / dt; if (Math.hypot(r.vx, r.vz) > 90) { r.vx = a.dx * r.v; r.vz = a.dz * r.v; }
      const gh = groundH(r.x, r.z, r.y + 2);   // vertical: barra, suelo o aire (las losas por encima no cuentan)
      if (a.rail) {
        const q = railAt(a.rail, a.t + (b.rail === a.rail ? (b.t - a.t) * t : 0)), yb = q.h - .25;
        if (!r.rail && ((r.y > yb - 1.1 && r.y < yb + .8 && r.vy <= 1) || (!r.air && Math.abs(yb - gh) < .6))) { r.rail = true; r.air = false; r.trick = null; sfx('grindOn', r); }
        if (r.rail) { r.vy = (yb - r.y) / dt; r.y = yb; if (Math.random() < .8) spawn(Math.random() < .5 ? 0xffe070 : 0xffffff, new THREE.Vector3(r.x, r.y + .35, r.z), new THREE.Vector3(-a.dx * 8 + rnd(-3, 3), rnd(1, 5), -a.dz * 8 + rnd(-3, 3)), .3, .13, { g: 22, basic: true }); }
      } else if (r.rail) { r.rail = false; r.air = true; r.vy = 3.5 + Math.max(0, r.vy); startTrick(r, gh); }
      if (!r.rail) {
        if (!r.air) {
          if (gh < r.y - .35) { r.air = true; r.vy = clamp(r.gvy, 0, 24); startTrick(r, gh); }
          else { r.gvy = (gh - r.y) / dt; r.y = gh; }
        }
        if (r.air) {
          r.vy -= G * dt; r.y += r.vy * dt;
          if (r.y <= gh) { const hard = r.vy < -14; r.y = gh; r.air = false; r.gvy = 0; r.trick = null; if (hard) { dust(r.x, r.y, r.z); sfx('land', r); } }
          else if (gh - r.y > 2.5) r.y = gh;
        }
        // se ha caído de la pista (hueco o borde): vuelve a ella
        const cy = R.cl[TR.near(r.x, r.z)].y; if (!r.air && cy - r.y > 3) { r.y = groundH(r.x, r.z, cy + 2); r.gvy = 0; }
      }
      const dTarget = !r.air && !r.rail && r.v > 16 ? clamp(a.k * r.v * r.v / 42 * .45, -.6, .6) : 0;   // giro: hacia donde va, con ángulo de derrape en las curvas
      r.drift += (dTarget - r.drift) * Math.min(1, dt * 4);
      r.yaw += angDiff(a.h + r.drift, r.yaw) * Math.min(1, dt * 10);
      const C = r.C; C.car.position.set(r.x, r.y, r.z); C.car.rotation.y = r.yaw;
      let tr = 0, tp = 0, ty = 0;
      if (r.trick) { const T = r.trick; T.t += dt; const p = clamp(T.t / T.dur, 0, 1), e = (1 - (1 - p) ** 2.2) * TAU; tr = (T.roll || 0) * e; tp = (T.pitch || 0) * e; ty = (T.yaw || 0) * e; }
      C.tilt.rotation.set(tp, ty, tr + (r.rail ? .06 : 0));
      for (const w of C.wheels) { w.sp.rotation.x += r.v * dt / .36; if (w.front) w.piv.rotation.y = clamp(-r.drift * 1.4 + a.k * 8, -.5, .5); }
      if (Math.abs(r.drift) > .22 && Math.random() < .7) for (const k of [1, -1]) { const c = Math.cos(r.yaw), s = Math.sin(r.yaw); spawn([0xffffff, 0xf4f6fa, 0xe8ecf2][Math.random() * 3 | 0], new THREE.Vector3(r.x + k * .9 * c - 1.5 * s, r.y + .3, r.z - k * .9 * s - 1.5 * c), new THREE.Vector3(rnd(-1, 1), rnd(.5, 1.5), rnd(-1, 1)), rnd(.5, .8), rnd(.35, .6), { drag: 1.5, grow: true }); }
      const sh = groundH(r.x, r.z, r.y + 1), hk = clamp(1 - (r.y - sh) / 12, .3, 1); r.sh.position.set(r.x, sh + .06, r.z); r.sh.rotation.z = r.yaw; r.sh.scale.setScalar(.7 + hk * .3); r.sh.material.opacity = .3 * hk;
    }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {   // entre rivales: se apartan al tocarse
      const p = list[i], q = list[j], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
      if (d > 3.4 || Math.abs(p.y - q.y) > 1.6 || d < 1e-3) continue;
      const nx = dx / d, nz = dz / d;
      for (const [o, k] of [[p, -1], [q, 1]]) { const A = at(o, o.s).a; o.offV += (nx * -A.dz + nz * A.dx) * k * 5; }
      const back = ((q.s - p.s) % p.route.L + p.route.L) % p.route.L < p.route.L / 2 ? p : q; back.v *= .97;
    }
  }
  function startTrick(r, gh) {   // vuelo largo: hace un truco
    const vy = Math.max(0, r.vy), h = Math.max(0, r.y - gh), air = (vy + Math.sqrt(vy * vy + 2 * G * h)) / G;
    if (air > .55) r.trick = { ...TRICKS[Math.random() * TRICKS.length | 0], t: 0, dur: air * .85 };
  }
  // choque con el jugador (S: estado del coche). Devuelve la fuerza del golpe si es "rápido" (para cámara lenta y efectos)
  function collide(S, busy) {
    let hit = null;
    for (const r of list) {
      const dx = S.x - r.x, dz = S.z - r.z, d = Math.hypot(dx, dz);
      if (d > 3.5 || Math.abs(S.y - r.y) > 1.7 || busy) continue;
      const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0, vn = (S.vx - r.vx) * nx + (S.vz - r.vz) * nz;
      S.x += nx * (3.5 - d) * .8; S.z += nz * (3.5 - d) * .8;   // nunca se atraviesan
      if (vn >= -1.5) continue;
      const fast = Math.max(Math.hypot(S.vx, S.vz), r.v) > 21 && -vn > 3.5;
      if (!fast) { S.vx -= nx * vn * .9; S.vz -= nz * vn * .9; continue; }   // despacio: solo se tocan
      if (r.cd > 0) continue;
      const J = clamp(-vn, 4, 18), A = at(r, r.s).a, lx = -A.dz, lz = A.dx;
      S.vx += nx * J * .75; S.vz += nz * J * .75;
      if (!r.rail) r.offV += -(nx * lx + nz * lz) * J * .9;
      r.v = clamp(r.v - (nx * A.dx + nz * A.dz) * J * .5, 12, 50); r.cd = .8;
      if (!hit || J > hit.J) hit = { J, r, x: (S.x + r.x) / 2, y: (S.y + r.y) / 2 + .7, z: (S.z + r.z) / 2, nx, nz };
    }
    return hit;
  }
  function dispose() { for (const r of list) { r.C.car.removeFromParent(); r.C.dispose?.(); r.sh.removeFromParent(); r.sh.geometry.dispose(); r.sh.material.dispose(); } }
  return { list, update, collide, grid, prog, dispose };
}
