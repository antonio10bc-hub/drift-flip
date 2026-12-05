// Drift Flip: CIRCUITOS. Circuito urbano cerrado (tipo F1 callejero) con grinds, saltos, azoteas y 4 rivales IA
// que dan vueltas sin fin. Escena aparte del mapa abierto: game.js intercambia cajas/rampas/barras al entrar y salir.
import * as THREE from 'three';

const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const angDiff = (a, b) => ((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI;
const G = 34;
export const HW = 8;   // media anchura de la pista

// ---------- trazado: esquinas [x, z, radio del vértice redondeado]; se recorre en este orden ----------
const CORNERS = [[-200, -200, 30], [180, -200, 30], [180, -60, 18], [100, -60, 18], [100, 40, 18], [200, 40, 18], [200, 200, 30], [-60, 200, 22], [-60, 60, 22], [-200, 60, 22]];
const START_S = 20;   // línea de salida/meta (x = -150 en la recta principal)

// nodos {x, z, dx, dz, s, k} cada ~1 m; k = curvatura con signo (rad/m)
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
function centerline() {
  const n = CORNERS.length, nrm = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
  const T = CORNERS.map(([x, z, R], i) => {
    const p = CORNERS[(i - 1 + n) % n], q = CORNERS[(i + 1) % n], d0 = nrm(x - p[0], z - p[1]), d1 = nrm(q[0] - x, q[1] - z);
    return { R, d0, d1, tin: [x - d0[0] * R, z - d0[1] * R], tout: [x + d1[0] * R, z + d1[1] * R], cx: x - d0[0] * R + d1[0] * R, cz: z - d0[1] * R + d1[1] * R };
  });
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = T[i], b = T[(i + 1) % n], L = Math.hypot(b.tin[0] - a.tout[0], b.tin[1] - a.tout[1]), m = Math.max(1, Math.round(L));
    for (let k = 0; k < m; k++) pts.push({ x: a.tout[0] + (b.tin[0] - a.tout[0]) * k / m, z: a.tout[1] + (b.tin[1] - a.tout[1]) * k / m });
    const ma = Math.max(2, Math.round(b.R * Math.PI / 2));
    for (let k = 0; k < ma; k++) { const th = k / ma * Math.PI / 2, c = Math.cos(th), s = Math.sin(th); pts.push({ x: b.cx + (-b.d1[0] * c + b.d0[0] * s) * b.R, z: b.cz + (-b.d1[1] * c + b.d0[1] * s) * b.R }); }
  }
  return finalize(resample(pts));
}
export const CL = centerline();
const lat = p => [-p.dz, p.dx];   // vector lateral (izquierda)
export function nearestS(x, z, hint = -1) {   // índice del nodo de la línea central más cercano (busca cerca de la pista anterior)
  const n = CL.length; let best = -1, bd = 1e18;
  const scan = (i0, i1) => { for (let j = i0; j <= i1; j++) { const i = ((j % n) + n) % n, p = CL[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } } };
  if (hint >= 0) { scan(hint - 60, hint + 60); if (bd < 30 * 30) return best; }
  scan(0, n - 1); return best;
}

// ---------- fusión de cajas (mismo truco que city.js: pocas llamadas de dibujo) ----------
const BASE = new THREE.BoxGeometry(1, 1, 1), BP = BASE.attributes.position.array, BN = BASE.attributes.normal.array, BI = BASE.index.array;
function batchGeo(list, color = true) {
  const n = list.length, pos = new Float32Array(n * 72), nor = new Float32Array(n * 72), col = color ? new Float32Array(n * 72) : null, idx = new Uint32Array(n * 36), C = new THREE.Color();
  list.forEach(([w, h, d, c, x, y, z], k) => {
    if (color) C.setHex(c);
    for (let v = 0; v < 24; v++) {
      const o = k * 72 + v * 3; pos[o] = x + BP[v * 3] * w; pos[o + 1] = y + BP[v * 3 + 1] * h; pos[o + 2] = z + BP[v * 3 + 2] * d;
      nor[o] = BN[v * 3]; nor[o + 1] = BN[v * 3 + 1]; nor[o + 2] = BN[v * 3 + 2];
      if (color) { col[o] = C.r; col[o + 1] = C.g; col[o + 2] = C.b; }
    }
    for (let i = 0; i < 36; i++) idx[k * 36 + i] = BI[i] + k * 24;
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (color) g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g;
}
function ribbon(o0, o1, y, step = 1) {   // banda del suelo que sigue la pista entre dos desplazamientos laterales
  const n = Math.ceil(CL.length / step), pos = new Float32Array((n + 1) * 6), idx = [];
  for (let k = 0; k <= n; k++) {
    const p = CL[(k * step) % CL.length], [lx, lz] = lat(p);
    pos.set([p.x + lx * o0, y, p.z + lz * o0, p.x + lx * o1, y, p.z + lz * o1], k * 6);
    if (k < n) { const a = k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const nr = g.attributes.normal.array; for (let i = 0; i < nr.length; i += 3) { nr[i] = 0; nr[i + 1] = 1; nr[i + 2] = 0; }
  return g;
}

// ---------- construcción: H trae los ayudantes de game.js (escriben en el grupo y listas activas) ----------
export function buildRace(H) {
  const { group, part, platform, kicker, slope, railPath, rails, M, grad, glow } = H;
  const R = { group, cl: CL, L: CL.L, startS: START_S, feat: {} };
  const P0 = CL[START_S];
  R.spawn = { x: P0.x - 14, z: P0.z + 3.5, yaw: P0.h };
  const B = [], BH = [], GL = [];
  const box = (w, h, d, c, x, y, z, hull = true) => { B.push([w, h, d, c, x, y, z]); if (hull) BH.push([w + .09, h + .09, d + .09, 0, x, y, z]); };

  // asfalto, bordillos y líneas
  const toon = (c, o) => new THREE.MeshToonMaterial({ color: c, gradientMap: grad, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -o, polygonOffsetUnits: -o * 4 });
  const add = (g, m) => { const o = new THREE.Mesh(g, m); group.add(o); return o; };
  add(ribbon(-HW - 3.2, HW + 3.2, .02), toon(0xb4b4bc, 1));   // acera
  add(ribbon(-HW, HW, .05), toon(0x4a4a56, 3));                 // asfalto
  for (const s of [-1, 1]) add(ribbon(s * (HW - .9), s * (HW - .55), .07), toon(0xe8ecdc, 5));
  for (let i = 0; i < CL.length; i += 2) {   // pianos rojiblancos en las curvas, línea discontinua en las rectas
    const p = CL[i], [lx, lz] = lat(p);
    if (Math.abs(p.k) > .012) for (const s of [-1, 1]) box(1.2, .14, 1.2, (i >> 1) % 2 ? 0xd83a4a : 0xf4f4e8, p.x + lx * s * (HW + .4), .07, p.z + lz * s * (HW + .4), false);
    else if (i % 8 === 0) box(.3, .06, .3, 0xe8dca0, p.x, .07, p.z, false);
  }
  {   // línea de meta a cuadros + pórtico con cartel
    const p = CL[START_S], [lx, lz] = lat(p);
    for (let k = -8; k < 8; k++) for (let r = 0; r < 2; r++) { const o = k + .5, f = r - .5; box(1, .06, 1, (k + r) % 2 ? 0x0f0f1b : 0xf4f4e8, p.x + lx * o + p.dx * f, .07, p.z + lz * o + p.dz * f, false); }
    for (const s of [-1, 1]) { box(.7, 8, .7, 0x2a2a36, p.x + lx * s * (HW + 1.5), 4, p.z + lz * s * (HW + 1.5)); }
    const g = new THREE.Group(); g.position.set(p.x, 8.2, p.z); g.rotation.y = p.h; group.add(g);
    part(g, (HW + 1.5) * 2 + .7, .8, .8, 0xd83a4a, 0, 0, 0);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d');
    const draw = () => { x.fillStyle = '#0f0f1b'; x.fillRect(0, 0, 512, 96); x.strokeStyle = '#e8c870'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 90); x.fillStyle = '#e8c870'; x.font = "44px 'Dela Gothic One', sans-serif"; x.textAlign = 'center'; x.fillText('DRIFT FLIP GP', 256, 64); tex.needsUpdate = true; };
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace; draw(); document.fonts?.ready.then(draw);
    for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.25), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(0, 1.7, s * .42); if (s < 0) m.rotation.y = Math.PI; g.add(m); }
    part(g, 12.3, 2.5, .6, 0x0f0f1b, 0, 1.7, 0, false);
  }

  // ---- elementos de juego ----
  const F = R.feat, lastRail = () => rails[rails.length - 1];
  // 1 · recta principal: barra larga en el carril derecho y salto en el centro
  railPath([[-100, -204.5, 1], [-20, -204.5, 1]]); F.railA = { rails: [lastRail()] };
  kicker(20, -200, Math.PI / 2, 9, 7, 2.2); F.kickA = { x: 20, z: -200, yaw: Math.PI / 2, L: 7 };
  // 2 · escalera de barras: de una a otra por el aire
  railPath([[184, -160, 1], [184, -152, 1.7], [184, -138, 3]]); const c1 = lastRail();
  railPath([[184, -125, 2.8], [184, -108, 3.1]]); const c2 = lastRail();
  railPath([[184, -95, 2.7], [184, -84, 1.2]]); const c3 = lastRail();
  F.railC = { rails: [c1, c2, c3] };
  // 3 · azoteas: rampa, tres edificios con saltos entre ellos y bajada a la plaza de la curva
  slope(223, 52, 0, 14, 24, 7);
  platform(223, 90, 18, 28, 7); kicker(223, 98, 0, 14, 6, 1.4, 7);
  platform(223, 129, 18, 26, 7); kicker(223, 136, 0, 14, 6, 1.4, 7);
  platform(223, 164, 18, 20, 7);
  slope(223, 198, Math.PI, 14, 24, 7);
  for (const [z, d] of [[90, 28], [129, 26], [164, 20]]) for (let y = 2; y < 6.5; y += 2) for (const s of [-1, 1]) box(.2, .9, d - 4, 0x8ad8f0, 223 + s * 9.05, y, z, false);   // ventanas
  F.roof = { pts: [[190, 40, 1], [206, 41, 1], [216, 44, 1], [223, 50, 1], [223, 150, 1], [223, 198], [222, 206], [214, 211], [200, 211], [185, 207]] };
  // 4 · recta de vuelta: barra ondulada y salto grande
  railPath([[140, 204.5, 1], [120, 204.5, 2.2], [100, 204.5, 1.2], [80, 204.5, 2.4], [60, 204.5, 1.4], [40, 204.5, 1]]); F.railG = { rails: [lastRail()] };
  kicker(15, 197, -Math.PI / 2, 10, 8, 2.4); F.kickG = { x: 15, z: 197, yaw: -Math.PI / 2, L: 8 };
  // 5 · tres lomas seguidas
  for (const z of [160, 135, 110]) kicker(-60, z, Math.PI, 7, 4, 1.2);
  // 6 · salto a una barra alta
  kicker(-100, 57, -Math.PI / 2, 7, 6, 2); railPath([[-112, 57, 3.4], [-150, 57, 3.2], [-168, 57, 1]]);
  F.railI = { kick: { x: -100, z: 57, yaw: -Math.PI / 2, L: 6 }, rails: [lastRail()] };
  // 7 · última recta: barra con joroba y salto antes de la curva
  railPath([[-204.5, 20, 1], [-204.5, -30, 1.7], [-204.5, -80, 1.7], [-204.5, -110, 1]]); F.railJ = { rails: [lastRail()] };
  kicker(-200, -122, Math.PI, 9, 7, 2.2); F.kickJ = { x: -200, z: -122, yaw: Math.PI, L: 7 };

  // ---- ciudad alrededor: manzanas de 16 m (o 8 m pegadas a la pista) hasta ±270 ----
  const EXCL = [[208, 246, 16, 240], [180, 246, 176, 240]];
  const CLR = HW + 3.2;
  const distRect = (x0, x1, z0, z1) => { let m = 1e9; for (let i = 0; i < CL.length; i += 2) { const p = CL[i], dx = Math.max(x0 - p.x, 0, p.x - x1), dz = Math.max(z0 - p.z, 0, p.z - z1), d = dx * dx + dz * dz; if (d < m) m = d; } return Math.sqrt(m); };
  const excl = (x0, x1, z0, z1) => EXCL.some(([a, b, c, d]) => x0 < b && x1 > a && z0 < d && z1 > c);
  const PAL = [0x9a9aa4, 0xa8a49a, 0x8e98a8, 0xb4aca0, 0x8a8e96, 0xc4b8a4, 0x7e8a9a, 0xa4b0b8];
  const solid = [];
  const building = (x0, x1, z0, z1, near) => {
    const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, h = Math.round(near ? rnd(12, 34) : rnd(16, 48)), c = PAL[Math.random() * PAL.length | 0];
    box(w, h, d, c, x, h / 2, z);
    box(w - 1.2, .5, d - 1.2, 0x6a6a76, x, h + .25, z, false);   // azotea
    for (let y = 4; y < h - 2; y += 4) { box(w + .06, 1.1, d * .8, 0x3a4a6a, x, y, z, false); box(w * .8, 1.1, d + .06, 0x3a4a6a, x, y, z, false); }   // franjas de ventanas
    if (near) solid.push({ x, z, hw: w / 2, hd: d / 2, h, floor: false });
  };
  for (let gx = -272; gx < 272; gx += 16) for (let gz = -272; gz < 272; gz += 16) {
    const d = distRect(gx, gx + 16, gz, gz + 16);
    if (d > CLR && !excl(gx, gx + 16, gz, gz + 16)) { building(gx, gx + 16, gz, gz + 16, d < 40); continue; }
    for (const [ox, oz] of [[0, 0], [8, 0], [0, 8], [8, 8]]) { const a = gx + ox, b = gz + oz; if (distRect(a, a + 8, b, b + 8) > CLR && !excl(a, a + 8, b, b + 8)) building(a, a + 8, b, b + 8, true); }
  }
  for (let i = 0; i < 70; i++) {   // silueta lejana
    const a = i / 70 * TAU + rnd(-.03, .03), r = rnd(360, 480), w = rnd(20, 44), h = rnd(50, 140), v = rnd(.66, .8);
    box(w, h, w, new THREE.Color(v, v + .02, v + .07).getHex(), Math.cos(a) * r, h / 2, Math.sin(a) * r);
  }
  add(batchGeo(B), M.toon); add(batchGeo(BH, false), M.hull);
  R.solid = solid;   // muros de colisión (game.js los mete en la lista de cajas)
  return R;
}

// ---------- rivales: siguen una línea de carrera propia (carril + elementos que toman) ----------
const RIVALS = [
  { name: 'CHISPA', col: '#ff8a30', lane: -1.5, vmax: 39.5, take: ['railA', 'railC', 'roof', 'railI'] },
  { name: 'NEÓN', col: '#8ad8f0', lane: 1.5, vmax: 40.5, take: ['kickA', 'roof', 'railG', 'railJ'] },
  { name: 'BRASA', col: '#d83a4a', lane: 4, vmax: 38.5, take: ['railA', 'railC', 'kickG', 'railJ'] },
  { name: 'MENTA', col: '#5ad06a', lane: 0, vmax: 41, take: ['kickA', 'railG', 'railI', 'kickJ'] },
];
export const RIVAL_INFO = RIVALS;

function buildRoute(R, def, railAt) {
  const base = CL.map(p => { const [lx, lz] = lat(p); return { x: p.x + lx * def.lane, z: p.z + lz * def.lane, cs: p.s }; });
  // tramos de elementos: [s inicio, s fin, puntos]
  const segs = [];
  const sOf = (x, z) => CL[nearestS(x, z)].s;
  const railPts = r => { const out = []; for (let t = 0; t <= r.len; t += 1) { const q = railAt(r, t); out.push({ x: q.x, z: q.z, rail: r, t, f: true }); } const q = railAt(r, r.len); out.push({ x: q.x, z: q.z, rail: r, t: r.len, f: true }); return out; };
  const kickPts = (k, uMax = k.L + 26) => { const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw), out = []; for (let u = -14; u <= uMax; u += 2) out.push({ x: k.x + fx * u, z: k.z + fz * u, f: true, fast: true }); return out; };
  for (const id of def.take) {
    const f = R.feat[id]; let pts = [];
    if (f.pts) pts = f.pts.map(([x, z, fast]) => ({ x, z, f: true, fast: !!fast }));
    else {
      if (f.kick) pts.push(...kickPts(f.kick, f.kick.L + 4));
      if (f.x !== undefined) pts.push(...kickPts(f));
      if (f.rails) f.rails.forEach(r => pts.push(...railPts(r)));
    }
    segs.push({ a: sOf(pts[0].x, pts[0].z) - 35, b: sOf(pts.at(-1).x, pts.at(-1).z) + 30, pts });
  }
  const route = []; const inSeg = s => segs.find(g => s >= g.a && s <= g.b);
  for (let i = 0; i < base.length; i++) {
    const g = inSeg(base[i].cs);
    if (!g) { route.push(base[i]); continue; }
    if (!g.done) { g.done = true; route.push(...g.pts.map(p => ({ ...p }))); }
  }
  // suavizado de los empalmes (los elementos quedan fijos)
  for (let it = 0; it < 30; it++) {
    const cp = route.map(p => ({ x: p.x, z: p.z }));
    for (let i = 0; i < route.length; i++) if (!route[i].f) { const a = cp[(i - 1 + route.length) % route.length], b = cp[(i + 1) % route.length]; route[i].x = (a.x + b.x + cp[i].x * 2) / 4; route[i].z = (a.z + b.z + cp[i].z * 2) / 4; }
  }
  const rs = finalize(resample(route, 1));
  // perfil de velocidad: curvas (aceleración lateral máx.), frenada hacia atrás
  const n = rs.length, v = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = rs[i]; v[i] = Math.min(def.vmax, Math.sqrt(42 / Math.max(1e-4, Math.abs(p.k)))); if (p.rail) v[i] = clamp(v[i], 33, 38); if (p.fast) v[i] = Math.max(v[i], 34); }
  for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * 26)); }
  rs.v = v; return rs;
}

export function makeRivals(R, H) {
  const { group, makeCar, part, groundH, railAt, spawn, dust, sfx } = H;
  const list = [], used = new Set();
  RIVALS.forEach((def, i) => {
    const C = makeCar(part, { persist: false });
    for (let k = 0; k < 30; k++) { C.random(); if (!used.has(C.cfg.pintura)) break; } used.add(C.cfg.pintura);
    C.car.userData.dyn = true; group.add(C.car);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.7), new THREE.MeshBasicMaterial({ color: 0x0f0f1b, transparent: true, opacity: .3, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.userData.dyn = true; group.add(sh);
    const route = buildRoute(R, def, railAt);
    list.push({ def, C, sh, route, s: route.L * (i + .5) / RIVALS.length, v: 20, y: 0, vy: 0, gvy: 0, air: false, rail: false, off: 0, offV: 0, yaw: 0, drift: 0, trick: null, cd: 0, x: 0, z: 0, vx: 0, vz: 0 });
  });
  const at = (r, s) => { const rt = r.route, n = rt.length, f = ((s % rt.L) + rt.L) % rt.L, i = Math.min(n - 1, Math.floor(f / rt.L * n)), a = rt[i], b = rt[(i + 1) % n], t = clamp(f / rt.L * n - i, 0, 1); return { a, b, t, i }; };
  function place(r) { const { a, b, t } = at(r, r.s); r.x = a.x + (b.x - a.x) * t; r.z = a.z + (b.z - a.z) * t; r.y = groundH(r.x, r.z); r.yaw = a.h; }
  list.forEach(place);
  const TRICKS = [{ roll: 1 }, { roll: -1 }, { pitch: -1 }, { pitch: 1 }, { yaw: 1 }, { yaw: -1 }, { roll: 1, yaw: 1 }];

  function update(dt) {
    for (const r of list) {
      const rt = r.route; r.cd = Math.max(0, r.cd - dt);
      let { a, b, t, i } = at(r, r.s);
      const vt = rt.v[i];
      r.v += clamp(vt - r.v, -30 * dt, (r.rail && r.v > 33 ? 4 : 13) * dt);
      r.s += r.v * dt; ({ a, b, t, i } = at(r, r.s));
      const nx = a.x + (b.x - a.x) * t, nz = a.z + (b.z - a.z) * t, lx = -a.dz, lz = a.dx;
      // desplazamiento lateral por golpes: muelle de vuelta a su línea (en barras y azoteas casi nada)
      r.offV += (-7 * r.off - 4 * r.offV) * dt; r.off += r.offV * dt;
      if (a.f || r.rail) { r.off *= Math.exp(-5 * dt); r.offV *= Math.exp(-5 * dt); } else r.off = clamp(r.off, -4.5, 4.5);
      const px = r.x, pz = r.z; r.x = nx + lx * r.off; r.z = nz + lz * r.off;
      r.vx = (r.x - px) / dt; r.vz = (r.z - pz) / dt; if (Math.hypot(r.vx, r.vz) > 90) { r.vx = a.dx * r.v; r.vz = a.dz * r.v; }
      // vertical: barra, suelo o aire
      const gh = groundH(r.x, r.z);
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
      }
      // giro: hacia donde va, con ángulo de derrape en las curvas
      const dTarget = !r.air && !r.rail && r.v > 16 ? clamp(a.k * r.v * r.v / 42 * .45, -.6, .6) : 0;
      r.drift += (dTarget - r.drift) * Math.min(1, dt * 4);
      r.yaw += angDiff(a.h + r.drift, r.yaw) * Math.min(1, dt * 10);
      const C = r.C; C.car.position.set(r.x, r.y, r.z); C.car.rotation.y = r.yaw;
      let tr = 0, tp = 0, ty = 0;
      if (r.trick) { const T = r.trick; T.t += dt; const p = clamp(T.t / T.dur, 0, 1), e = (1 - (1 - p) ** 2.2) * TAU; tr = (T.roll || 0) * e; tp = (T.pitch || 0) * e; ty = (T.yaw || 0) * e; }
      C.tilt.rotation.set(tp, ty, tr + (r.rail ? .06 : 0));
      for (const w of C.wheels) { w.sp.rotation.x += r.v * dt / .36; if (w.front) w.piv.rotation.y = clamp(-r.drift * 1.4 + a.k * 8, -.5, .5); }
      if (Math.abs(r.drift) > .22 && Math.random() < .7) for (const k of [1, -1]) { const c = Math.cos(r.yaw), s = Math.sin(r.yaw); spawn([0xffffff, 0xf4f6fa, 0xe8ecf2][Math.random() * 3 | 0], new THREE.Vector3(r.x + k * .9 * c - 1.5 * s, r.y + .3, r.z - k * .9 * s - 1.5 * c), new THREE.Vector3(rnd(-1, 1), rnd(.5, 1.5), rnd(-1, 1)), rnd(.5, .8), rnd(.35, .6), { drag: 1.5, grow: true }); }
      const sh = groundH(r.x, r.z), hk = clamp(1 - (r.y - sh) / 12, .3, 1); r.sh.position.set(r.x, sh + .06, r.z); r.sh.rotation.z = r.yaw; r.sh.scale.setScalar(.7 + hk * .3); r.sh.material.opacity = .3 * hk;
    }
    // entre rivales: se apartan al tocarse
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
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
      S.vx += nx * J * .75; S.vz += nz * J * .75;   // empuje lateral moderado
      if (!r.rail) r.offV += -(nx * lx + nz * lz) * J * .9;
      r.v = clamp(r.v - (nx * A.dx + nz * A.dz) * J * .5, 12, 50); r.cd = .8;
      if (!hit || J > hit.J) hit = { J, r, x: (S.x + r.x) / 2, y: (S.y + r.y) / 2 + .7, z: (S.z + r.z) / 2, nx, nz };
    }
    return hit;
  }
  function setVisible(on) { for (const r of list) { r.C.car.visible = on; r.sh.visible = on; } }
  return { list, update, collide, setVisible };
}
