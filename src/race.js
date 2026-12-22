// Drift Flip: CIRCUITOS. Motor común de los circuitos del mundo (src/circuits.js): trazado cerrado por esquinas redondeadas con
// alturas, huecos sobre el agua o el vacío, asfalto, pianos, meta, elementos de juego a lo largo de la pista y 9 rivales IA.
// Cada circuito es una escena aparte del mapa abierto: game.js intercambia cajas/rampas/barras al entrar y salir.
import * as THREE from 'three';
import { floorMat, skinMat } from './floor.js';
import { seaMat, seaMesh, setShore, shoreTex } from './sea.js';
import { boxGeo, boxMeshes, settle } from './boxes.js';
import { rig } from './rig.js';
import { buildEnv } from './race-env.js';
import { coverMat, drifts } from './cover.js';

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

// banda del suelo que sigue la pista entre dos desplazamientos laterales, a la altura de cada nodo (se corta en los huecos)
function ribbon(CL, o0, o1, dy, step = 1, skipGap = true) {
  const n = Math.ceil(CL.length / step), pos = [], idx = [];
  const cov = []; let prev = -1;
  for (let k = 0; k <= n; k++) {
    const p = CL[(k * step) % CL.length], [lx, lz] = lat(p);
    if (skipGap && p.gap) { prev = -1; continue; }
    const v = pos.length / 3; cov.push(o0, k * step, o1, k * step); pos.push(p.x + lx * o0, p.y + dy, p.z + lz * o0, p.x + lx * o1, p.y + dy, p.z + lz * o1);
    if (prev >= 0) idx.push(prev, prev + 1, v, prev + 1, v + 1, v);   // cara hacia arriba: con DoubleSide, una cara de espaldas da la vuelta a la normal y el asfalto solo recibía la luz del suelo (oscuro)
    prev = v;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const nr = new Float32Array(pos.length); for (let i = 1; i < nr.length; i += 3) nr[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
  g.setAttribute('aCover', new THREE.Float32BufferAttribute(cov, 2));   // para lo que cubre el suelo (src/cover.js)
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
  const R = { def, T: TR, cl: CL, L: CL.L, startS: TR.startS, feats: [], solid: [], anim: [], hits: [], water: TR.water, pads: [], cuts: [], leaps: [], keep: [], envKeep: [], lots: {}, busy: [], opens: [], kicks: [], hoops: [], HWS, lim: HWS - 1.05 };
  let B = [], BH = [], GL = [];
  // decorado sencillo que un decorado detallado (src/deco/<id>.js) sustituye: K.lo(f) dibuja f en un lote aparte (R.lo) que se esconde al
  // llegar el detallado (si no llegara, se sigue viendo); K.lot(tipo, datos) apunta la pieza para redibujarla con detalle en su sitio
  const B0 = B, BH0_ = BH, GL0 = GL, LB = [], LBH = [], LGL = [];
  const box = (w, h, d, c, x, y, z, hull = true, ry = 0) => { B.push([w, h, d, c, x, y, z, ry]); if (hull) BH.push([w + .09, h + .09, d + .09, 0, x, y, z, ry]); };
  const glowBox = (w, h, d, c, x, y, z, ry = 0) => GL.push([w, h, d, c, x, y, z, ry]);
  const solid = (x, z, w, d, h, o = {}) => { const b = { x, z, hw: w / 2, hd: d / 2, h, floor: false, ...o }; R.solid.push(b); return b; };
  const ownedMats = [], ownedTex = [];
  const ownM = m => { ownedMats.push(m); return m; };
  const toon = (c, o) => ownM(new THREE.MeshToonMaterial({ color: c, gradientMap: grad, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -o, polygonOffsetUnits: -o * 4 }));
  const CV = def.cover, cover = (m, o) => CV ? ownM(coverMat(m, CV, { hw: HW, hws: HWS, ...o })) : m;   // nieve, arena, pétalos… (src/cover.js)
  const add = (g, m) => { const o = new THREE.Mesh(g, m); group.add(o); return o; };
  const C = def.col;

  // suelo del circuito y agua
  add(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), floorMat(cover(ownM(new THREE.MeshToonMaterial({ color: C.ground, gradientMap: grad }))), { wild: true, sand: false }));
  const seas = [];   // agua (src/sea.js); la espuma de la orilla se calcula al final, con todo puesto
  for (const w of def.water || []) {
    const g = w.c ? new THREE.CircleGeometry(w.c[2], 32).rotateX(-Math.PI / 2).translate(w.c[0], 0, w.c[1]) : new THREE.PlaneGeometry(Math.min(1400, w[2] - w[0]), Math.min(1400, w[3] - w[1])).rotateX(-Math.PI / 2).translate((Math.max(-700, w[0]) + Math.min(700, w[2])) / 2, 0, (Math.max(-700, w[1]) + Math.min(700, w[3])) / 2);
    const calm = !!w.c || Math.min(w[2] - w[0], w[3] - w[1]) < 60, m = ownM(seaMat({ calm, tint: C.water ?? 0x2f88c0, offset: 2 })); group.add(seaMesh(g, m)); seas.push(m);
  }
  // asfalto, arcén, bordes y pianos
  add(ribbon(CL, -HWS, HWS, .02), floorMat(cover(toon(C.side, 1), { road: true }), { road: true, sand: false }));
  add(ribbon(CL, -HW, HW, .05), floorMat(cover(toon(C.road, 3), { road: true }), { road: true, sand: false }));
  for (const s of [-1, 1]) add(ribbon(CL, s * (HW - .9), s * (HW - .55), .07), cover(toon(C.line ?? 0xe8ecdc, 5), { road: true }));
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
    for (const s of [-1, 1]) { box(.7, 8, .7, 0x2a2a36, p.x + lx * s * (HWS + .6), y + 4, p.z + lz * s * (HWS + .6)); }
    const g = new THREE.Group(); g.position.set(p.x, y + 8.2, p.z); g.rotation.y = p.h; group.add(g);
    part(g, (HWS + .6) * 2 + .7, .8, .8, C.gantry ?? 0xd83a4a, 0, 0, 0);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d');
    const draw = () => { x.fillStyle = '#0f0f1b'; x.fillRect(0, 0, 512, 96); x.strokeStyle = '#e8c870'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 90); x.fillStyle = '#e8c870'; x.font = "40px 'Dela Gothic One', sans-serif"; x.textAlign = 'center'; x.fillText(def.gp, 256, 62); tex.needsUpdate = true; };
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace; ownedTex.push(tex); draw(); document.fonts?.ready.then(draw);
    const signM = ownM(new THREE.MeshBasicMaterial({ map: tex }));
    for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.25), signM); m.position.set(0, 1.7, s * .42); if (s < 0) m.rotation.y = Math.PI; g.add(m); }
    part(g, 12.3, 2.5, .6, 0x0f0f1b, 0, 1.7, 0, false);
    R.spawnAt = (back, off) => { const q = CL[((TR.startS - back) % N + N) % N], [qx, qz] = lat(q); return { x: q.x + qx * off, z: q.z + qz * off, yaw: q.h, y: q.y + 1 }; };
    R.spawn = R.spawnAt(gridBack(RIVALS.length), gridSide(RIVALS.length));   // el jugador sale el último
  }

  // ---- ayudantes para colocar elementos a lo largo de la pista (s en metros desde el nodo 0, off lateral +izquierda) ----
  const feat = (id, f, all = false) => { f.id = id; f.all = all; R.feats.push(f); return f; };
  const lastRail = () => rails[rails.length - 1];
  const P = (s, off = 0) => TR.pt(s, off);
  const kc = C.kick, YEL = 0xf2c230;
  // rampas que se leen (DISENO.md §18.11): labio grueso y cantos en amarillo con brillo, sin niebla (se ven de noche, con niebla y sobre el asfalto claro).
  // Las obligatorias (sobre huecos) llevan además flechas en el suelo delante y dos balizas en la barrera
  const mark = (x, z, yaw, w, L, H, b, must = false) => {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const at = (u, o, y, sw, sh, sd, c = YEL, ry = 0) => glowBox(sw, sh, sd, c, x + fx * u + rx * o, y, z + fz * u + rz * o, yaw + ry);
    if (H > .05) { at(L - .25, 0, b + H + .12, w + .3, .2, .5); R.kicks.push({ x: x + fx * (L - .25), z: z + fz * (L - .25), y: b + H + .12, yaw, w }); }   // el labio late cuando vas hacia él (game.js)
    const n = Math.max(3, Math.round(L / 1.2));
    for (let k = 0; k < n; k++) { const u = (k + .5) * L / n; for (const s of [-1, 1]) at(u, s * (w / 2 + .03), b + H * u / L + .05, .16, .16, L / n + .06); }
    if (must) for (let k = 0; k < 3; k++) for (let c = -1; c <= 1; c++) for (const sd of [-1, 1]) at(-5 - k * 4, c * w / 3 + sd * .75, b + .1, .4, .06, 2.6, k === 1 ? 0xff1f3d : YEL, -sd * .62);
  };
  const beacons = s => { for (const sd of [-1, 1]) { const q = P(s, sd * (HWS + 1)); box(.4, 5, .4, 0x15151f, q.x, q.y + 2.5, q.z); glowBox(1, 1.4, 1, YEL, q.x, q.y + 5.6, q.z); } };
  // ---- atajos con mecánica propia (DISENO.md §18.5): su propia línea, un punto por metro, de la orilla de la pista en s0 a la orilla en s1 ----
  const cutLine = (s0, s1, off0, off1, kk, kk1 = kk) => {
    const A = P(s0, off0), B = P(s1, off1), ch = Math.hypot(B.x - A.x, B.z - A.z), c = ch * kk, c1 = ch * kk1;
    const Q = [[A.x, A.z], [A.x + A.dx * c, A.z + A.dz * c], [B.x - B.dx * c1, B.z - B.dz * c1], [B.x, B.z]];
    const bz = t => { const u = 1 - t; return [0, 1].map(j => u * u * u * Q[0][j] + 3 * u * u * t * Q[1][j] + 3 * u * t * t * Q[2][j] + t * t * t * Q[3][j]); };
    const m = Math.ceil(ch * 3) + 8, dn = [], acc = [0];
    for (let i = 0; i <= m; i++) { dn.push(bz(i / m)); if (i) acc.push(acc[i - 1] + Math.hypot(dn[i][0] - dn[i - 1][0], dn[i][1] - dn[i - 1][1])); }
    const Lt = acc[m], n = Math.max(2, Math.round(Lt)), out = [];
    for (let q = 0, j = 0; q <= n; q++) { const s = q * Lt / n; while (j < m - 1 && acc[j + 1] < s) j++; const f = clamp((s - acc[j]) / ((acc[j + 1] - acc[j]) || 1), 0, 1); out.push({ x: dn[j][0] + (dn[j + 1][0] - dn[j][0]) * f, z: dn[j][1] + (dn[j + 1][1] - dn[j][1]) * f, s }); }
    for (let i = 0; i < out.length; i++) { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; out[i].dx = (b.x - a.x) / d; out[i].dz = (b.z - a.z) / d; out[i].h = Math.atan2(out[i].dx, out[i].dz); }
    for (let i = 0; i < out.length; i++) out[i].k = angDiff(out[Math.min(out.length - 1, i + 4)].h, out[Math.max(0, i - 4)].h) / 8;
    out.L = Lt; return out;
  };
  // banda (asfalto del tablero) y cara lateral de una línea abierta, entre los índices i0 e i1
  const strip = (L, i0, i1, o0, o1, dy) => {
    const pos = [], idx = [];
    for (let i = i0; i <= i1; i++) { const p = L[i], lx = -p.dz, lz = p.dx, v = pos.length / 3; pos.push(p.x + lx * o0, p.y + dy, p.z + lz * o0, p.x + lx * o1, p.y + dy, p.z + lz * o1); if (i > i0) idx.push(v - 2, v - 1, v, v - 1, v + 1, v); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const nr = new Float32Array(pos.length); for (let i = 1; i < nr.length; i += 3) nr[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); return g;
  };
  const face = (L, i0, i1, off, bot) => {   // bot(p): altura de abajo (el suelo o un canto fino)
    const pos = [], idx = [];
    for (let i = i0; i <= i1; i++) { const p = L[i], x = p.x - p.dz * off, z = p.z + p.dx * off, v = pos.length / 3; pos.push(x, p.y, z, x, bot(p), z); if (i > i0) idx.push(v - 2, v, v - 1, v - 1, v, v + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  // suelo del tablero: rampas de 3 m solapadas (como la pista elevada); list recoge las superficies (para las cestas que se mueven)
  const deckSurf = (L, i0, i1, w, list) => {
    for (let i = i0; i < i1; i += 3) {
      const a = L[i], b = L[Math.min(i + 3, i1)], ext = .6 + Math.abs(a.k) * w * 2, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz), sl = (b.y - a.y) / d, Ls = d + ext * 2;
      const sf = { k: 'k', x: a.x - dx / d * ext, z: a.z - dz / d * ext, yaw, w, L: Ls, H: sl * Ls, b: a.y - sl * ext, end: Ls, s: Math.sin(yaw), c: Math.cos(yaw), track: true, cut: true };
      surfs.push(sf); if (list) list.push(sf);
    }
  };
  const K = {
    box, glowBox, solid, add, toon, part, group, glow, P, HW, HWS, CL, T: TR, R, M,
    kick(id, s, off, w, L, H, o = {}) {   // salto alineado con la pista
      if (o.all && w >= HW * 2 - 1) w = HWS * 2 - .6;   // de barrera a barrera: por el arcén se rozaba la rampa y se caía al hueco
      const p = P(s, off), yaw = p.h + (o.yaw || 0); kicker(p.x, p.z, yaw, w, L, H, p.y + (o.b || 0)); if (kc) tint(kc);
      mark(p.x, p.z, yaw, w, L, H, p.y + (o.b || 0), !!o.all); if (o.all) beacons(s + L / 2);
      return id ? feat(id, { x: p.x, z: p.z, yaw, L }, o.all) : null;
    },
    // aro aéreo luminoso sobre el salto grande de las rampas dobles: atravesarlo recarga media barra de turbo y suma combo
    hoopAt(p, L, H) {
      const fx = Math.sin(p.h), fz = Math.cos(p.h), d = L + 7.5;
      const hx = p.x + fx * d, hz = p.z + fz * d, hy = p.y + H + 3.4;
      const g = K.dyn(hx, hy, hz); g.rotation.y = p.h;
      const ring = new THREE.Group(); g.add(ring);
      const Rr = 3.2, Nseg = 8, segL = 2 * Rr * Math.tan(Math.PI / Nseg) + .18;
      for (let k = 0; k < Nseg; k++) {
        const a = (k + .5) / Nseg * TAU;
        const m = part(ring, .45, segL, .45, 0, Math.cos(a) * Rr, Math.sin(a) * Rr, 0, false, glow(k % 2 ? 0x3ad8ff : YEL));
        m.rotation.z = a;
      }
      const h = { x: hx, y: hy, z: hz, r: 4.5, g, ring, cd: 0, hitT: 0 };
      R.hoops.push(h);
      R.anim.push((t, dt) => {
        if (h.cd > 0) h.cd -= dt;
        if (h.hitT > 0) { h.hitT = Math.max(0, h.hitT - dt); const s = 1 + Math.sin((1 - h.hitT / .45) * Math.PI) * .45; g.scale.setScalar(s); }
        else g.scale.setScalar(1 + Math.sin(t * 3 + hx) * .04);
        ring.rotation.z = t * 1.4;
      });
    },
    // rampa doble: una pequeña a un lado y otra grande más adelante en el otro (los rivales toman la grande; la grande lleva aro aéreo)
    kick2(id, s, sd = 1, o = {}) {
      K.kick(null, s, sd * 4.5, 7, 6, o.h1 ?? 1.4);
      const res = K.kick(id, s + 5, -sd * 4.5, 7, 8, o.h2 ?? 2.6);
      K.hoopAt(P(s + 5, -sd * 4.5), 8, o.h2 ?? 2.6);
      return res;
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
    kicker(x, z, yaw, w, L, H, b = 0, lip = true) { kicker(x, z, yaw, w, L, H, b, lip); if (kc) tint(kc); mark(x, z, yaw, w, L, H, b); },
    dist(x, z) { const i = TR.near(x, z); return [Math.hypot(CL[i].x - x, CL[i].z - z), CL[i]]; },
    anim(f) { R.anim.push(f); },
    lo(f) { B = LB; BH = LBH; GL = LGL; try { return f(); } finally { B = B0; BH = BH0_; GL = GL0; } },
    lot(kind, o) { (R.lots[kind] ||= []).push(o); return o; },
    hit(f) { R.hits.push(f); },
    dyn(x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.userData.dyn = true; group.add(g); return g; },
    // relleno del entorno: manzanas de 16 m (u 8 m pegadas a la pista) hasta ±272; cell(x0, x1, z0, z1, d, p) decide qué va en cada una.
    // Nada en los pasillos de los atajos (K.keep): si te caes de una barra de atajo, debajo hay suelo libre
    fill(cell, clr = HWS + 1, step = 16) {
      const kept = (x0, x1, z0, z1) => R.keep.some(([x, z, r]) => Math.max(x0 - x, 0, x - x1) ** 2 + Math.max(z0 - z, 0, z - z1) ** 2 < r * r);
      for (let gx = -272; gx < 272; gx += step) for (let gz = -272; gz < 272; gz += step) {
        const [d, p] = K.distRect(gx, gx + step, gz, gz + step);
        if (d > clr && !kept(gx, gx + step, gz, gz + step)) { cell(gx, gx + step, gz, gz + step, d, p); continue; }
        const h = step / 2; for (const [ox, oz] of [[0, 0], [h, 0], [0, h], [h, h]]) { const a = gx + ox, b = gz + oz, [d2, p2] = K.distRect(a, a + h, b, b + h); if (d2 > clr && !kept(a, a + h, b, b + h)) cell(a, a + h, b, b + h, d2, p2); }
      }
    },
    keep(pts, r = 14) { for (const [x, z] of pts) R.keep.push([x, z, r]); },
    // tramo de pista ocupado a mano (el relleno automático de elementos no pone nada ahí)
    busy(s0, s1) { R.busy.push([s0, s1]); },
    // barrera abierta en un lado (+1 izquierda, -1 derecha) entre s0 y s1: salidas a rutas fuera de la pista o a paredes propias (túnel)
    open(s0, s1, side) { R.opens.push([s0, s1, side]); },
    // acelerador: flechas en el suelo que te ponen al menos a v m/s mirando hacia la pista (antes de cada salto obligatorio)
    pad(s, o = {}) {
      const p = P(s), L = o.L ?? 10, w = o.w ?? HW * 2 - 1, v = o.v ?? 36;
      R.pads.push({ x: p.x, z: p.z, y: p.y, dx: p.dx, dz: p.dz, L, w, v });
      for (let k = 0; k < 3; k++) {
        const q = P(s - L / 2 + 2 + k * 3);
        for (let c = -1; c <= 1; c++) for (const sd of [-1, 1]) { const [lx, lz] = lat(q), o2 = c * w / 3 + sd * .75; glowBox(.36, .06, 2.4, k === 1 ? 0xff1f3d : 0xf2c230, q.x + lx * o2 - q.dx * .65, q.y + .1, q.z + lz * o2 - q.dz * .65, q.h - sd * .62); }
      }
      K.busy(s - L / 2 - 4, s + L / 2 + 4);
    },
    // atajo: salto y barra que vuela por fuera de la pista y vuelve a ella más adelante. Solo se coge con truco (los rivales no lo toman).
    // a y b: [x, z] sobre la pista (salida y llegada); la barra sale 14 m después del salto, en el lado hacia el que gira el atajo
    cut(id, a, b, o = {}) {
      if (o.kind) return K.cutX(id, a, b, o);
      const s0 = TR.sAt(a[0], a[1]), s1 = TR.sAt(b[0], b[1]), A0 = P(s0), B0 = P(s1);
      const side = o.side ?? ((B0.x - A0.x) * -A0.dz + (B0.z - A0.z) * A0.dx >= 0 ? 1 : -1), off0 = side * (o.off ?? 4.5), off1 = (o.off1 ?? 0);
      K.kick(null, s0, off0, 7, 6, 1.6);
      // la barra nace encima de la rampa (rampa → barra: subir alineado te engancha) y sube hasta volar por encima de todo
      const L0 = P(s0 + 2.5, off0), A = P(s0 + 16, off0), B = P(s1, off1), ch = Math.hypot(B.x - A.x, B.z - A.z), c = ch * (o.k ?? .4);
      const P0 = [A.x, A.z], P1 = [A.x + A.dx * c, A.z + A.dz * c], P2 = [B.x - B.dx * c, B.z - B.dz * c], P3 = [B.x, B.z];
      const hA = A.y + 4.4, hB = B.y + 1.3, arch = o.arch ?? Math.min(14, ch * .05), n = Math.max(8, Math.ceil(ch * 1.2 / 3)), pts = [[L0.x, L0.z, L0.y + 1.35]];
      for (let i = 0; i <= n; i++) {
        const t = i / n, u = 1 - t, bz = (k) => u * u * u * P0[k] + 3 * u * u * t * P1[k] + 3 * u * t * t * P2[k] + t * t * t * P3[k];
        pts.push([bz(0), bz(1), hA + (hB - hA) * smooth(t) + arch * Math.sin(Math.PI * t) * (1 - t * .35)]);
      }
      // o.chain: el atajo se parte en varias barras con un hueco corto entre ellas (se salta de una a otra: TRANSFER)
      // o.sup: soportes propios del circuito en lugar de los postes ({ every, f(K, x, z, h, k) }), solo fuera de la pista
      const np = !!o.np || !!o.sup, nc = o.chain || 1, parts = [];
      if (nc > 1) { const m = pts.length - 1, step = Math.floor(m / nc), gp = o.chainGap ?? 1; for (let c = 0; c < nc; c++) { const a = c ? c * step + gp : 0, b = c === nc - 1 ? m : (c + 1) * step; parts.push(pts.slice(a, b + 1).map(([x, z, h]) => [x, z, h - c * .5])); } }
      else parts.push(pts);
      const ct = { id, kind: 'rail', s0, s1, off0, pts, rails: [], len: 0, name: o.chainName };
      for (const pp of parts) {
        K.railPts(null, pp, { np }); const r = lastRail(); r.cut = true; r.grab = 3;
        const L = pp.reduce((a, p, i) => i ? a + Math.hypot(p[0] - pp[i - 1][0], p[1] - pp[i - 1][1]) : 0, 0);
        if (ct.rails.length) { const q = ct.rails.at(-1), e = q.pts.at(-1); ct.len += Math.hypot(pp[0][0] - e[0], pp[0][1] - e[1]); }   // el hueco también cuenta
        r.cutRef = { c: ct, off: ct.len }; ct.rails.push({ r, pts: pp }); ct.len += L;
      }
      // cadena: al acabar una barra se pasa a la siguiente por encima del hueco (como la barra-ascensor a la barra infinita), con su grito y su combo
      for (let k = 1; k < ct.rails.length; k++) Object.assign(ct.rails[k - 1].r, { link: ct.rails[k].r, linkName: o.chainName || '¡TRANSFER!', linkCombo: o.chainCombo || 'TRANSFER', swing: !!o.swing });
      if (o.sup) { let acc = 0, k = 0; for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc < o.sup.every) continue; acc = 0; const [x, z, h] = pts[i]; if (K.dist(x, z)[0] > HWS + 2.5) o.sup.f(K, x, z, h, k++); } }
      for (const sd of [-1, 1]) { const q = P(s0 - 3, off0 + sd * 4.4); box(.5, 5, .5, 0x111111, q.x, q.y + 2.5, q.z); glowBox(.9, .9, .9, 0xf2c230, q.x, q.y + 5.4, q.z); }
      K.keep(pts.slice(2), o.keep ?? 16);
      K.busy(s0 - 24, s0 + 22); K.busy(s1 - 30, s1 + 14);
      R.cuts.push(ct);
      return ct.rails[0].r;
    },
    // cajón: subida, meseta y bajada (todo superficies: por los lados se sube, nunca es un muro)
    funbox(id, s, off, w = 7, H = 1.2, top = 8) {
      // en cuesta, la meseta va a la altura del punto más alto y cada rampa sube lo que le falta (si no, la rampa del otro lado empieza más alta y es un muro)
      const a = P(s, off), b = P(s + 5, off), c = P(s + 10 + top, off), e = P(s + 5 + top, off), yt = Math.max(a.y, b.y, c.y, e.y) + H;
      // la subida es más ancha que la meseta: tapa el canto de las rampas de los lados, que de frente eran un muro
      const lado = sd => { const l = Math.min(2.5, HWS - .3 - (sd * off + w / 2)); return l < 1 ? 0 : l; }, sl = lado(1), sr = lado(-1), a2 = P(s, off + (sl - sr) / 2);
      slope(a2.x, a2.z, a2.h, w + sl + sr, 5, yt - a.y, a.y); if (kc) tint(kc);
      kicker(b.x, b.z, b.h, w, top, 0, yt, false); if (kc) tint(kc);
      slope(c.x, c.z, c.h + Math.PI, w, 5, yt - c.y, c.y); if (kc) tint(kc);
      for (const sd of [-1, 1]) { const q = P(s + 5 + top / 2, off + sd * (w / 2 + .05)); glowBox(.14, .14, top, 0xf2c230, q.x, yt + .02, q.z, q.h); }
      // por los lados también se sube: una rampa corta a cada lado de la meseta (si no, el canto de la meseta es un muro)
      for (const sd of [-1, 1]) { const Ls = sd > 0 ? sl : sr; if (!Ls) continue; const m = P(s + 5 + top / 2, off + sd * (w / 2 + Ls)), yaw = m.h + sd * Math.PI / 2; slope(m.x, m.z, yaw, top, Ls, yt - m.y, m.y); if (kc) tint(kc); }
      return id ? feat(id, { x: a.x, z: a.z, yaw: a.h, L: top + 10 }) : null;
    },
    // atajo con mecánica propia (DISENO.md §18.5): sale por un hueco de la barrera junto a s0 y vuelve en s1 por su propia línea (un punto por metro).
    // o.kind 'deck': tablero de o.w m con perfil (o.prof(t, len) sobre la rampa de altura entre las dos orillas, o la altura entera con o.yAt(t, y0, y1, len)),
    //   huecos o.gaps [[t0, t1]] con rampa al final de cada tramo (o.gapKick {H, L}), aceleradores o.pads [t] (o.padV), almenas que son barras (o.merlon {h, c}),
    //   cestas que suben y bajan (o.bob: amplitud; los tramos entre dos huecos) con su decorado o.bobDeco(K, grupo, p, k)
    // o.kind 'wall': muro de wallride a la derecha de la línea, sobre el agua: se recorre entero pegado a él (wallride largo)
    // o.kind 'trail': camino de tierra a ras de suelo con montículos (o.mounds {t0, t1, every, H, L}) y saltos (o.kicks [{t, H, L}])
    // Todos: decorado o.deco(K, p, k, t) cada o.de m; en R.cuts dejan su línea (path) para el puesto, los rescates y el piloto automático
    cutX(id, a, b, o = {}) {
      const s0 = TR.sAt(a[0], a[1]), s1 = TR.sAt(b[0], b[1]), A0 = P(s0), B0 = P(s1);
      const side = o.side ?? ((B0.x - A0.x) * -A0.dz + (B0.z - A0.z) * A0.dx >= 0 ? 1 : -1), side1 = o.side1 ?? ((A0.x - B0.x) * -B0.dz + (A0.z - B0.z) * B0.dx >= 0 ? 1 : -1);
      const L = cutLine(s0, s1, side * (o.off ?? HW + .5), side1 * (o.off1 ?? HW + .5), o.k ?? .4, o.k1 ?? o.k ?? .4), n = L.length, len = L.L, w = o.w ?? 9, y0 = A0.y, y1 = B0.y;
      for (const p of L) { const t = p.s / len; p.y = o.yAt ? o.yAt(t, y0, y1, len) : y0 + (y1 - y0) * smooth(t) + (o.prof ? o.prof(t, len) : 0); }
      const ti = t => clamp(Math.round(t * (n - 1)), 0, n - 1);
      const ct = { id, kind: o.kind, bob: !!o.bob, s0, s1, off0: side * HW, path: L, len, hw: w / 2, rails: [], pts: L.map(p => [p.x, p.z, p.y]), name: o.name, aim: o.aim || 0, wind: o.wind || 0 };
      // la barrera se abre donde la línea sale de la pista y donde vuelve
      for (let i = 0; i < n; i += 2) { const p = L[i], j = TR.near(p.x, p.z), q = CL[j], off = (p.x - q.x) * -q.dz + (p.z - q.z) * q.dx; if (Math.abs(off) > HW - 2 && Math.abs(off) < HWS + 4) K.open(j - 6, j + 6, Math.sign(off) || side); }
      const RC = o.col || {}, road = toon(RC.road ?? C.road, 3), skirtM = toon(RC.side ?? C.skirt ?? 0x8a8a94, 0), edge = RC.edge ?? YEL;
      const gaps = (o.gaps || []).map(([t0, t1]) => [ti(t0), ti(t1)]), pieces = []; { let i = 0; for (const [g0, g1] of gaps) { pieces.push([i, g0]); i = g1; } pieces.push([i, n - 1]); }
      const padAt = (p, v, soft) => {   // soft: solo te pone a su velocidad, sin golpe de turbo (varios seguidos no se suman)
        R.pads.push({ x: p.x, z: p.z, y: p.y, dx: p.dx, dz: p.dz, L: 8, w: w - 1, v, soft });
        for (let q = 0; q < 3; q++) { const u = -4 + 2 + q * 3; for (let c = -1; c <= 1; c++) for (const sd of [-1, 1]) { const o2 = c * (w - 1) / 3 + sd * .75; glowBox(.36, .06, 2.4, q === 1 ? 0xff1f3d : YEL, p.x + p.dx * (u - .65) - p.dz * o2, p.y + .1, p.z + p.dz * (u - .65) + p.dx * o2, p.h - sd * .62); } }
      };
      // rampa sobre el tablero (sin columna hasta el suelo); en una cesta que se mueve va en su grupo
      const deckKick = (p, kw, Lk, Hk, grp, list) => {
        const sf = { k: 'k', x: p.x, z: p.z, yaw: p.h, w: kw, L: Lk, H: Hk, b: p.y, end: Lk, s: Math.sin(p.h), c: Math.cos(p.h) }; surfs.push(sf); if (list) list.push(sf);
        for (let q = 0; q < 6; q++) { const u = (q + .5) * Lk / 6, h = (q + .6) / 6 * Hk, x = p.x + p.dx * u, z = p.z + p.dz * u; if (grp) part(grp, kw, h, Lk / 6 + .02, kc ?? 0xb4b4be, x, p.y + h / 2, z).rotation.y = p.h; else box(kw, h, Lk / 6 + .02, kc ?? 0xb4b4be, x, p.y + h / 2, z, true, p.h); }
        if (grp) part(grp, kw + .3, .2, .5, 0, p.x + p.dx * (Lk - .25), p.y + Hk + .12, p.z + p.dz * (Lk - .25), false, glow(YEL)).rotation.y = p.h; else mark(p.x, p.z, p.h, kw, Lk, Hk, p.y);
      };
      if (o.kind === 'deck') {
        pieces.forEach(([i0, i1], k) => {
          const bob = o.bob && k > 0 && k < pieces.length - 1, list = [], grp = bob ? K.dyn() : null;
          const mk = (g, m) => { const ms = new THREE.Mesh(g, m); (grp || group).add(ms); return ms; };
          deckSurf(L, i0, i1, w, list);
          mk(strip(L, i0, i1, -w / 2, w / 2, .04), road);
          const th = o.thick ?? .9, bot = o.skirt === 'ground' ? () => 0 : p => p.y - th;
          for (const sd of [-1, 1]) mk(face(L, i0, i1, sd * w / 2, bot), skirtM);
          if (o.skirt !== 'ground') mk(strip(L, i0, i1, -w / 2, w / 2, -th), skirtM);
          for (let i = i0; i <= i1; i += 2) for (const sd of [-1, 1]) { const p = L[i], x = p.x - p.dz * sd * (w / 2 - .15), z = p.z + p.dx * sd * (w / 2 - .15); if (grp) part(grp, .24, .14, 2.1, 0, x, p.y + .08, z, false, glow(edge)).rotation.y = p.h; else glowBox(.24, .14, 2.1, edge, x, p.y + .08, z, p.h); }
          if (!grp && o.skirt !== 'ground' && o.pillar !== false) for (let i = i0 + 6; i <= i1 - 4; i += o.pe ?? 15) { const p = L[i]; if (p.y > 2.5) box(1.3, p.y - th, 1.3, o.pillar ?? C.skirt ?? 0x8a8a94, p.x, (p.y - th) / 2, p.z); }
          if (o.merlon) for (const sd of [-1, 1]) {   // almenas: piedra cada 2,5 m y por encima una barra de grind (también hacen de pretil)
            const off = sd * (w / 2 - .35), pts = []; for (let i = i0 + 1; i <= i1 - 1; i += 2) { const p = L[i]; pts.push([p.x - p.dz * off, p.z + p.dx * off, p.y + o.merlon.h]); }
            if (pts.length > 2) K.railPts(null, pts, { np: true });
            const st = o.merlon.solid ? 2 : 3, ln = o.merlon.solid ? 2.15 : 1.6;   // solid: pared seguida (canal de hielo); si no, almenas sueltas
            for (let i = i0 + 2; i <= i1 - 2; i += st) { const p = L[i]; box(.7, o.merlon.h + .1, ln, o.merlon.c, p.x - p.dz * off, p.y + (o.merlon.h + .1) / 2, p.z + p.dx * off, true, p.h); }
          }
          if (k < pieces.length - 1 && o.gapKick) { const Lk = o.gapKick.L ?? 4; deckKick(L[Math.max(i0, i1 - Math.ceil(Lk) - 1)], w - 1, Lk, o.gapKick.H ?? 1.2, grp, list); }
          if (bob) {
            if (o.bobDeco) o.bobDeco(K, grp, L[(i0 + i1) >> 1], k);
            for (const sf of list) sf.b0 = sf.b;
            const ph = k * 2.1; R.anim.push(t => { const dy = o.bob * Math.sin(t * 1.3 + ph); for (const sf of list) sf.b = sf.b0 + dy; grp.position.y = dy; });
          }
        });
      } else if (o.kind === 'wall') {
        // el muro solo donde no pisa la pista (al salir y al volver la línea va por el arcén)
        const Wc = o.wall || [0xf4f4ee, 0xd83a4a], wh = o.wallH ?? 5, wok = L.map(p => { const x = p.x + p.dz * 1.75, z = p.z - p.dx * 1.75, q = CL[TR.near(x, z)]; return Math.hypot(q.x - x, q.z - z) > HWS + .6; });
        for (let i = 1; i < n - 1; i++) { if (!wok[i]) continue; const p = L[i], x = p.x + p.dz * 1.75, z = p.z - p.dx * 1.75; box(.9, wh, 1.12, Wc[(i >> 2) % Wc.length], x, wh / 2 - .3, z, true, p.h); if (i % 2 === 0) glowBox(.95, .16, 2.1, edge, x, wh - .3, z, p.h); }
        ct.wall = { cl: L, closed: false, off: 0, wsd: -1, long: true, ok: i => wok[i] && wok[Math.min(n - 1, i + 2)], y: i => L[i].y };
      } else {   // 'trail'
        add(strip(L, 0, n - 1, -w / 2, w / 2, .035), toon(RC.road ?? 0xb08850, 2));
        for (let i = 2; i < n - 2; i += 3) for (const sd of [-1, 1]) { const p = L[i]; box(.5, .25, .5, RC.stone ?? 0x8a7a60, p.x - p.dz * sd * (w / 2 + .3), .12, p.z + p.dx * sd * (w / 2 + .3), false); }
        // montículo: subida, meseta de 2 m y bajada (sin meseta, el morro tocaba la bajada por detrás a media subida y era un muro)
        for (const m of [].concat(o.mounds || [])) for (let s = m.t0 * len; s < m.t1 * len; s += m.every) {
          const i = ti(s / len), p = L[i], c = L[Math.min(n - 1, i + Math.round(m.L))], q = L[Math.min(n - 1, i + Math.round(m.L * 2 + 2))];
          slope(p.x, p.z, p.h, w - 1, m.L, m.H, p.y); tint(kc ?? 0xa87a4a); kicker(c.x, c.z, c.h, w - 1, 2.2, 0, p.y + m.H, false); tint(kc ?? 0xa87a4a); slope(q.x, q.z, q.h + Math.PI, w - 1, m.L, m.H, q.y); tint(kc ?? 0xa87a4a);
        }
      }
      for (const kk of o.kicks || []) { const p = L[ti(kk.t)]; K.kicker(p.x, p.z, p.h, kk.w ?? w - 1, kk.L, kk.H, p.y); }
      (o.pads || []).forEach((t, k) => padAt(L[ti(t)], o.padV ?? 38, k > 0));
      if (o.deco) { let k = 0; for (let s = o.de0 ?? 10; s < len - 6; s += o.de ?? 20) { const i = ti(s / len); if (gaps.some(([g0, g1]) => i > g0 - 3 && i < g1 + 3)) continue; if (o.bob && pieces.some(([i0, i1], q) => q > 0 && q < pieces.length - 1 && i >= i0 && i <= i1)) continue; o.deco(K, L[i], k++, i / (n - 1)); } }
      { const p = L[ti(6 / len)]; for (const sd of [-1, 1]) { const x = p.x - p.dz * sd * (w / 2 + 1), z = p.z + p.dx * sd * (w / 2 + 1); box(.5, 5, .5, 0x111111, x, p.y + 2.5, z); glowBox(.9, .9, .9, YEL, x, p.y + 5.4, z); } }   // balizas a la entrada
      K.keep(L.filter((p, i) => i % 4 === 0).map(p => [p.x, p.z]), o.keep ?? Math.max(16, w + 6));
      K.busy(s0 - 24, s0 + 22); K.busy(s1 - 30, s1 + 14);
      R.cuts.push(ct);
      return ct;
    },
    // salto de fe (DISENO.md §18.5): bastión fuera de la barrera con una rampa que te lanza hacia una diana (la perla del dragón…).
    // Se elige: el bastión está abierto a la pista y saltárselo no cuesta nada. A la velocidad justa (o.v m/s, lo dice el cartel) y bien
    // alineado aciertas: el personaje del circuito (o.actor, src/leaps/<actor>.js) te lleva sin control hasta s1. Si no, vuelves a la pista
    // más adelante sin rescate (src/leap.js). Pasillo, aberturas y semillas como el atajo de antes (mismo K.keep y K.busy): no se mueve nada.
    leap(id, a, b, o = {}) {
      const s0 = TR.sAt(a[0], a[1]), s1 = TR.sAt(b[0], b[1]), A0 = P(s0), B0 = P(s1);
      const side = o.side ?? ((B0.x - A0.x) * -A0.dz + (B0.z - A0.z) * A0.dx >= 0 ? 1 : -1), side1 = o.side1 ?? ((A0.x - B0.x) * -B0.dz + (A0.z - B0.z) * B0.dx >= 0 ? 1 : -1);
      const L = cutLine(s0, s1, side * (o.off ?? HW + .5), side1 * (o.off1 ?? HW + .5), o.k ?? .4, o.k1 ?? o.k ?? .4);
      for (const p of L) p.y = A0.y + (B0.y - A0.y) * smooth(p.s / L.L);
      const stone = o.stone ?? C.skirt ?? 0x9a8a70, sA = s0 + (o.at ?? 8), sB = sA + (o.bl ?? 40), bw = o.bw ?? 9, o0 = HWS, o1 = HWS + bw;
      // bastión: losa en cuesta como la pista, con parapeto almenado por fuera y en las dos puntas (por la pista está abierto)
      { const pa = P(sA, side * (o0 + o1) / 2), pb = P(sB, side * (o0 + o1) / 2), d = Math.hypot(pb.x - pa.x, pb.z - pa.z); slope(pa.x, pa.z, Math.atan2(pb.x - pa.x, pb.z - pa.z), bw, d, pb.y - pa.y, pa.y + .06); tint(stone); }   // 6 cm por encima: a ras de suelo se peleaba con él
      const wallAt = (x, z, y, h, k) => { box(1, 1.5, 1.2, stone, x, y + .55, z, true, h); if (k % 2 === 0) box(1, .8, 1, stone, x, y + 1.7, z, true, h); solid(x, z, 1.2, 1.2, y + 1.3); };
      for (let s = sA, k = 0; s <= sB; s += 1.1, k++) { const p = P(s, side * (o1 - .5)); wallAt(p.x, p.z, p.y, p.h, k); }
      for (const s of [sA, sB]) for (let u = o0 + 1.6, k = 0; u < o1; u += 1.1, k++) { const p = P(s, side * u); wallAt(p.x, p.z, p.y, p.h + Math.PI / 2, k); }
      for (let s = sA + 3; s < sB; s += 9) for (const u of [o0 + 1.2, o1 - 1.2]) { const p = P(s, side * u); if (p.y > 2.5) box(1.4, p.y - .3, 1.4, stone, p.x, (p.y - .3) / 2, p.z, true, p.h); }   // pilares si la pista va en alto
      K.open(Math.floor(sA) + 1, Math.ceil(sB) - 1, side);
      // rampa girada hacia fuera (o.ang) a o.rs m del principio del bastión
      const ang = o.ang ?? .32, rw = o.rw ?? 5, rL = o.rL ?? 7, rH = o.rH ?? 3, q = P(sA + (o.rs ?? 14), side * (o0 + (o.ro ?? 3.2))), [qx, qz] = lat(q);
      const dx = q.dx * Math.cos(ang) + side * qx * Math.sin(ang), dz = q.dz * Math.cos(ang) + side * qz * Math.sin(ang), yaw = Math.atan2(dx, dz);
      kicker(q.x, q.z, yaw, rw, rL, rH, q.y, true); tint(o.ramp ?? 0xc0302a); mark(q.x, q.z, yaw, rw, rL, rH, q.y);
      const lip = { x: q.x + dx * rL, z: q.z + dz * rL, y: q.y + rH, dx, dz, yaw }, th = Math.atan2(rH, rL), v = o.v ?? 36, D = o.D ?? 30;
      const vh = v * Math.cos(th), vy = v * Math.sin(th), tD = D / vh, tg = { x: lip.x + dx * D, z: lip.z + dz * D, y: lip.y + vy * tD - G * tD * tD / 2, r: o.r ?? 3.2 * Math.min(1, D / 30) };   // más cerca, diana más pequeña: el margen de velocidad y de ángulo es el mismo
      // luz que dice si la línea es buena (src/leap.js la colorea: verde acierto, rojo muy rápido, azul muy lento, ámbar mal apuntado)
      const lampM = ownM(new THREE.MeshBasicMaterial({ color: 0x303038, fog: false })), dyn = K.dyn();
      for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.3, .18, rL), lampM); m.position.set(q.x + dx * rL / 2 - dz * sd * (rw / 2 + .1), q.y + rH / 2 + .15, q.z + dz * rL / 2 + dx * sd * (rw / 2 + .1)); m.rotation.order = 'YXZ'; m.rotation.set(-th, yaw, 0); dyn.add(m); }
      // cartel a la entrada del bastión: «¿ATAJO?» y la velocidad justa, con la luz encima
      { const p = P(sA + 3, side * (o0 + bw / 2)), y = p.y, g = new THREE.Group(); g.position.set(p.x, y, p.z); g.rotation.y = p.h + Math.PI; group.add(g);   // pórtico sobre la entrada del bastión
        for (const sd of [-1, 1]) part(g, .4, 6.2, .4, 0x2a1a14, sd * (bw / 2 - .7), 3.1, 0);
        part(g, bw - 1, .4, .4, 0x2a1a14, 0, 6.1, 0);
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const x = cv.getContext('2d');
        const draw = () => { x.fillStyle = o.signBg ?? '#7a1a14'; x.fillRect(0, 0, 256, 160); x.strokeStyle = '#f2c230'; x.lineWidth = 8; x.strokeRect(4, 4, 248, 152); x.fillStyle = '#f2c230'; x.textAlign = 'center'; x.font = "44px 'Dela Gothic One', sans-serif"; x.fillText('¿ATAJO?', 128, 66); x.font = "34px 'Dela Gothic One', sans-serif"; x.fillStyle = '#fff'; x.fillText(Math.round(v * 3.6) + ' KM/H', 128, 124); tex.needsUpdate = true; };
        const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; ownedTex.push(tex); draw(); document.fonts?.ready.then(draw);
        const sm = ownM(new THREE.MeshBasicMaterial({ map: tex }));
        for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.9), sm); m.position.set(0, 7.8, s * .2); if (s < 0) m.rotation.y = Math.PI; g.add(m); }
        part(g, 4.9, 3.2, .3, 0x2a1a14, 0, 7.8, 0, false);
        const lm = new THREE.Mesh(new THREE.SphereGeometry(.6, 12, 8), lampM); lm.position.set(p.x, y + 10, p.z); dyn.add(lm); }
      // la diana (perla): la mueve y la enseña src/leap.js
      const pearl = K.dyn(tg.x, tg.y, tg.z);
      pearl.add(new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), ownM(new THREE.MeshBasicMaterial({ color: o.pearl ?? 0xfff2c8, fog: false }))));
      const halo = new THREE.Mesh(new THREE.TorusGeometry(tg.r, .18, 6, 28), ownM(new THREE.MeshBasicMaterial({ color: 0xf2c230, fog: false, transparent: true, opacity: .8 }))); pearl.add(halo);
      const lp = { id, s0, s1, side, path: L, len: L.L, lip, th, v, D, tg, rL, pearl, halo, lampM, actor: o.actor, name: o.name, combo: o.combo, carry: o.carry ?? 3.2, lift: o.lift ?? 16, turns: o.turns ?? 2.5, land: o.land ?? 45, sR: TR.sAt(lip.x, lip.z),
        seq: o.seq, snd: o.snd, fx: o.fx, camD: o.camD, camH: o.camH, look: o.look };   // seq: secuencia por tramos (src/leap.js); snd/fx: sonido y partículas de cada momento; look: colores del personaje
      R.leaps.push(lp);
      if (R.leaps.length === 1) R.anim.push((t, dt, list) => R.leapCtl?.tick(t, dt, list));
      if (o.keepRail) {   // el atajo de antes era una barra: su pasillo (los mismos puntos que K.cut) para que el decorado no se mueva
        const off0 = side * (o.keepRail.off ?? 4.5), A = P(s0 + 16, off0), B = P(s1, o.keepRail.off1 ?? 0), ch = Math.hypot(B.x - A.x, B.z - A.z), c = ch * (o.keepRail.k ?? .4), n = Math.max(8, Math.ceil(ch * 1.2 / 3)), pts = [];
        const P0 = [A.x, A.z], P1 = [A.x + A.dx * c, A.z + A.dz * c], P2 = [B.x - B.dx * c, B.z - B.dz * c], P3 = [B.x, B.z];
        for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, bz = k => u * u * u * P0[k] + 3 * u * u * t * P1[k] + 3 * u * t * t * P2[k] + t * t * t * P3[k]; pts.push([bz(0), bz(1)]); }
        K.keep(pts, o.keep ?? 16);
      } else K.keep(L.filter((p, i) => i % 4 === 0).map(p => [p.x, p.z]), o.keep ?? 16);
      K.busy(s0 - 24, s0 + 22); K.busy(s1 - 30, s1 + 14);
      for (const [a, b] of o.occ || []) K.busy(a, b);   // lo que el atajo de antes ocupaba en la pista (medido): el relleno automático y los rivales no cambian
      if (o.was) {   // lo que el tablero de antes (o.was m de ancho) ocupaba en la pista para el relleno automático: si no, cambian sus elementos y los rivales
        const n = L.length, on = (x, z) => { const i = TR.near(x, z); return Math.hypot(CL[i].x - x, CL[i].z - z) < HWS + 2 ? i : -1; };
        for (let i = 0; i < n - 1; i += 3) {
          const a = L[i], b = L[Math.min(i + 3, n - 1)], ext = .6 + Math.abs(a.k) * o.was * 2, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, Ls = d + ext * 2, x0 = a.x - dx / d * ext, z0 = a.z - dz / d * ext, ss = [];
          for (const u of [0, Ls]) { const j = on(x0 + dx / d * u, z0 + dz / d * u); if (j >= 0) ss.push(j); }
          if (!ss.length) continue;
          let lo = 0, hi = 0; for (const q of ss) { const e = ((q - ss[0] + N * 1.5) % N) - N / 2; lo = Math.min(lo, e); hi = Math.max(hi, e); }
          K.busy(ss[0] + lo - 22, ss[0] + hi + 26);
        }
      }
      return lp;
    },
    distRect(x0, x1, z0, z1) { let m = 1e9, bp = null; for (let i = 0; i < N; i += 3) { const p = CL[i], dx = Math.max(x0 - p.x, 0, p.x - x1), dz = Math.max(z0 - p.z, 0, p.z - z1), d = dx * dx + dz * dz; if (d < m) { m = d; bp = p; } } return [Math.sqrt(m), bp]; },
    far(n, r0, r1, f) { for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.03, .03); f(Math.cos(a) * rnd(r0, r1), Math.sin(a) * rnd(r0, r1), a); } },
    rnd, pick: a => a[Math.random() * a.length | 0],
  };
  const nS = surfs.length, nR = rails.length;
  def.build(K);
  const md = s => ((Math.round(s) % N) + N) % N;

  // ---- relleno automático (DISENO.md §18): en las rectas libres, un elemento cada ~35 m. Libre = ni curva, ni meta, ni huecos, ni nada puesto a mano.
  // Cada circuito reparte a su gusto (def.auto.pat: peso de cada tipo) y lo viste con su decorado junto a la barrera (def.auto.deco).
  // Tiene su propia semilla (c:<id>:auto): cambiar el relleno no mueve el decorado del circuito ----
  const autos = [], rnd0 = Math.random;
  if (def.auto !== false) {
    if (H.seed) H.seed('c:' + def.id + ':auto');
    const occ = new Uint8Array(N), mark = (a, b) => { for (let s = Math.floor(a); s <= b; s++) occ[md(s)] = 1; };
    const onTrack = (x, z, m = HWS + 2) => { const i = TR.near(x, z); return Math.hypot(CL[i].x - x, CL[i].z - z) < m ? i : -1; };
    const span = (ss, pre, post) => { if (!ss.length) return; const r = ss[0]; let lo = 0, hi = 0; for (const s of ss) { const d = ((s - r + N * 1.5) % N) - N / 2; lo = Math.min(lo, d); hi = Math.max(hi, d); } mark(r + lo - pre, r + hi + post); };
    for (let k = nS; k < surfs.length; k++) { const f = surfs[k], ss = []; for (const u of [0, f.L ?? f.end ?? 0]) { const i = onTrack(f.x + f.s * u, f.z + f.c * u); if (i >= 0) ss.push(i); } span(ss, 22, 26); }
    for (let k = nR; k < rails.length; k++) { const r = rails[k], ss = []; if (!r.segs.length || r.cut) continue; for (const g of r.segs) { const i = onTrack(g.ax, g.az); if (i >= 0) ss.push(i); } const e = r.segs.at(-1), i = onTrack(e.ax + e.dx * e.len, e.az + e.dz * e.len); if (i >= 0) ss.push(i); span(ss, 18, 18); }
    for (const b of R.solid) { const i = onTrack(b.x, b.z, HWS - .5); if (i >= 0) mark(i - 20, i + 20); }
    for (const f of R.feats) if (f.pts) span(f.pts.map(([x, z]) => TR.near(x, z)), 20, 20);
    for (const [a, b] of R.busy) mark(a, b);
    mark(TR.startS - 50, TR.startS + 45);
    for (let i = 0; i < N; i++) { if (CL[i].gap) mark(i - 30, i + 30); if (Math.abs(CL[i].k) > .008) mark(i - 6, i + 6); }
    R.occ = occ; let n = 0, last = -1;
    const W = def.auto?.pat || { kr: 2, rr: 1, fb: 1, bk: 1, wr: 1, dk: 1, hl: 1 }, PAT = [];
    for (const t in W) for (let k = 0; k < W[t]; k++) PAT.push(t);
    const NEED = { kr: 36, rr: 34, fb: 24, bk: 52, wr: 32, dk: 30, hl: 42 };
    const kick = (p, w, L, H) => { kicker(p.x, p.z, p.h, w, L, H, p.y); if (kc) tint(kc); mark(p.x, p.z, p.h, w, L, H, p.y); };
    const place = (s, room) => {   // pone un elemento que quepa en `room` metros desde s; devuelve lo que ocupa
      const opts = PAT.filter(t => NEED[t] <= room && t !== last);
      if (!opts.length) return 0;
      let t = opts[Math.random() * opts.length | 0]; const o = [-4.5, 0, 4.5][Math.random() * 3 | 0], id = 'auto' + n++;
      if (t === 'fb' && Math.abs(P(s + 20).y - P(s).y) > 1) t = 'wr';   // en cuesta fuerte, un cajón tendría rampas de muro: barra ondulada
      last = t;
      autos.push([s + 4, n % 2 ? 1 : -1]);
      if (t === 'kr') { const Lr = Math.round(rnd(14, Math.min(26, room - 20))), p = P(s, o); kick(p, 7, 6, 1.6); const r = K.rail(null, s + 13, s + 13 + Lr, o, 1.35, { wave: Math.random() < .4 ? .35 : 0, waves: 1 }); feat(id, { x: p.x, z: p.z, yaw: p.h, L: 6, rails: [r] }); return 19 + Lr; }
      if (t === 'rr') { const Lr = Math.round(rnd(22, Math.min(32, room - 4))), sd = Math.random() < .5 ? 1 : -1; const a = K.rail(null, s, s + Lr * .6, sd * 4.5, 1.1), b = K.rail(null, s + Lr * .45, s + Lr, -sd * 4.5, 1.1, { wave: .4, waves: 1 }); feat(id, { rails: [a, b] }); return Lr + 2; }
      if (t === 'fb') { const top = Math.round(rnd(6, Math.min(10, room - 14))); K.funbox(id, s, o, 7, 1.2, top); return top + 14; }
      if (t === 'bk') { K.pad(s + 6, { L: 10, v: 34 }); const p = P(s + 16); kick(p, 9, 7, 2.4); feat(id, { x: p.x, z: p.z, yaw: p.h, L: 7 }); return 50; }
      if (t === 'dk') {   // rampa doble: pequeña a un lado, grande en el otro con aro aéreo (elegir)
        const sd = Math.random() < .5 ? 1 : -1, a = P(s, sd * 4.5), b = P(s + 5, -sd * 4.5); kick(a, 7, 6, 1.4); kick(b, 7, 8, 2.6);
        K.hoopAt(b, 8, 2.6);
        feat(id, { x: b.x, z: b.z, yaw: b.h, L: 8 }); return 28;
      }
      if (t === 'hl') {   // barra baja en un carril y, en el otro, rampa a una barra alta
        const Lr = Math.round(rnd(16, Math.min(24, room - 20))), sd = Math.random() < .5 ? 1 : -1, p = P(s, -sd * 4.5); kick(p, 7, 6, 1.6);
        const hi = K.rail(null, s + 13, s + 13 + Lr, -sd * 4.5, 2.2), lo = K.rail(null, s + 2, s + 11 + Lr, sd * 4.5, 1, { wave: .3, waves: 1 });
        feat(id, { x: p.x, z: p.z, yaw: p.h, L: 6, rails: [hi] }); void lo; return 19 + Lr;
      }
      const Lr = Math.round(rnd(22, Math.min(30, room - 2))); const r = K.rail(null, s, s + Lr, o * .5, 1.15, { wave: .6, waves: 2 }); feat(id, { rails: [r] }); return Lr + 2;
    };
    const s00 = md(TR.startS + 46);
    for (let k = 0; k < N;) {
      const s = s00 + k; if (occ[md(s)]) { k++; continue; }
      let room = 0; while (room < 120 && k + room < N && !occ[md(s + room)]) room++;
      const used = room >= 24 ? place(s, room) : 0;
      k += used ? used + Math.round(rnd(8, 14)) : room + 1;
    }
    Math.random = rnd0;
  }

  // ---- barrera (DISENO.md §18): nadie se sale. Parapeto con barra encima en las rectas, pared de wallride por fuera de las curvas,
  // valla holográfica sobre el vacío y el agua; abierta solo donde una ruta sale de la pista ----
  const E = [new Int8Array(N).fill(1), new Int8Array(N).fill(1)], si = sd => sd > 0 ? 0 : 1;   // [izquierda, derecha]: 0 abierta, 1 parapeto, 2 pared
  for (let i = 0; i < N; i++) if (Math.abs(CL[i].k) > .011) for (let d = -5; d <= 5; d++) E[si(Math.sign(CL[i].k))][md(i + d)] = 2;
  for (const e of E) for (let i = 0; i < N;) { if (e[i] !== 2) { i++; continue; } let j = i; while (j < N && e[j] === 2) j++; if (j - i < 14) e.fill(1, i, j); i = j; }
  for (const f of R.feats) if (f.pts) for (let k = 1; k < f.pts.length; k++) {
    const [ax, az] = f.pts[k - 1], [bx, bz] = f.pts[k], L = Math.hypot(bx - ax, bz - az);
    for (let u = 0; u <= L; u += 2) { const x = ax + (bx - ax) * u / L, z = az + (bz - az) * u / L, i = TR.near(x, z), p = CL[i], [lx, lz] = lat(p), off = (x - p.x) * lx + (z - p.z) * lz; if (Math.abs(off) > HWS - 1.5 && Math.abs(off) < HWS + 6) for (let d = -7; d <= 7; d++) E[si(Math.sign(off))][md(i + d)] = 0; }
  }
  for (const [s0, s1, sd] of R.opens) for (let s = s0; s <= s1; s++) E[si(sd)][md(s)] = 0;
  const holo = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const p = CL[i], [lx, lz] = lat(p); holo[i] = p.y > 2.5 || p.gap || TR.rawWater(p.x + lx * (HWS + 5), p.z + lz * (HWS + 5)) || TR.rawWater(p.x - lx * (HWS + 5), p.z - lz * (HWS + 5)) ? 1 : 0; }
  const bc = def.barrier || {}, BH0 = bc.h ?? 1, bcol = bc.col ?? C.side, wcol = bc.wall ?? [0xd83a4a, 0xf4f4e8];
  for (const sd of [1, -1]) {
    const e = E[si(sd)];
    for (let i = 0; i < N; i += 2) {
      const p = CL[i]; if (p.gap || !e[i]) continue;
      const [lx, lz] = lat(p), L = 2.3 + Math.abs(p.k) * 2 * HWS;
      if (e[i] === 2) { const o = sd * (HWS + .4); box(.8, 5, L, (i >> 2) % 2 ? wcol[0] : wcol[1], p.x + lx * o, p.y + 2.2, p.z + lz * o, true, p.h); glowBox(.9, .16, L, 0xf2c230, p.x + lx * o, p.y + 4.75, p.z + lz * o, p.h); }
      else { const o = sd * (HWS + .3); box(.6, BH0 + .4, L, bcol, p.x + lx * o, p.y + (BH0 - .4) / 2, p.z + lz * o, true, p.h); if (bc.merlon && i % 6 === 0) { const o2 = sd * (HWS + .5); box(.3, .9, 1.4, bcol, p.x + lx * o2, p.y + BH0 + .45, p.z + lz * o2, true, p.h); } }
    }
    // barra encima del parapeto, por tramos (no en las curvas cerradas por dentro, ni en huecos ni aberturas)
    // la barra se corta 34 m antes de un hueco: si llegas despacio subido a ella, caes a tiempo de coger el acelerador y la rampa, y no al hueco
    const gapNear = i => { for (let d = 0; d <= 34; d++) if (CL[md(i + d)].gap) return true; return false; };
    const ok = i => e[i] === 1 && !gapNear(i) && !(Math.sign(CL[i].k) !== sd && Math.abs(CL[i].k) > 1 / (HWS + 16));
    let i0 = 0; while (i0 < N && ok(i0)) i0++;   // empieza en un corte para no partir un tramo en el nodo 0
    for (let k = 1; k <= N;) {
      const i = md(i0 + k); if (!ok(i)) { k++; continue; }
      let j = 0; while (j < N && ok(md(i + j))) j++;
      if (j >= 14) K.rail(null, i0 + k, i0 + k + j - 1, sd * (HWS + .15), BH0 + .12, { np: true });
      k += j + 1;
    }
    // valla holográfica (solo se ve al acercarse): sobre el vacío, los huecos y el agua
    if (H.holo) {
      const pos = [], idx = []; let prev = -1;
      for (let k = 0; k <= N; k += 2) {
        const p = CL[k % N], i = k % N; if (!holo[i] || !e[i]) { prev = -1; continue; }
        const [lx, lz] = lat(p), x = p.x + lx * sd * (HWS + .35), z = p.z + lz * sd * (HWS + .35), v = pos.length / 3; pos.push(x, p.y + BH0, z, x, p.y + 5, z);   // 5 m: para el coche sin tapar el cielo
        if (prev >= 0) idx.push(prev, v, prev + 1, prev + 1, v, v + 1); prev = v;
      }
      if (idx.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, H.holo); m.renderOrder = 10; m.frustumCulled = false; m.userData.dyn = true; group.add(m); }
    }
  }
  Object.assign(R, { edge: E, holo, si, BH: BH0 });
  // decorado del relleno: una pieza del sitio junto a la barrera, por fuera (nunca en una abertura ni sobre el vacío)
  if (def.auto?.deco) autos.forEach(([s, sd], k) => { const i = md(s); if (E[si(sd)][i] === 1 && !holo[i] && !CL[i].gap) def.auto.deco(K, P(s, sd * (HWS + 3.4)), sd, k); });

  // farolas de noche (def.lamps: { col, every, h, post, lantern }): poste por fuera de la barrera, brazo sobre la pista y charco de luz en el asfalto
  if (def.lamps) {
    const L = def.lamps, ev = L.every ?? 34, hh = L.h ?? 6.5, pc = L.post ?? 0x3a3a46, pools = [];
    for (let i = (TR.startS + 10) % ev, j = 0; i < N; i += ev, j++) {
      const p = CL[i], sd = j % 2 ? 1 : -1; if (p.gap || !E[si(sd)][i]) continue;
      const [lx, lz] = lat(p), px = p.x + lx * sd * (HWS + .7), pz = p.z + lz * sd * (HWS + .7), y = p.y;
      box(.35, hh, .35, pc, px, y + hh / 2, pz);
      const ax = p.x + lx * sd * (HWS - 2.2), az = p.z + lz * sd * (HWS - 2.2);
      box(.25, .25, 3.2, pc, (px + ax) / 2, y + hh, (pz + az) / 2, true, p.h + Math.PI / 2);
      if (L.lantern) { box(.08, .9, .08, pc, ax, y + hh - .45, az, false); glowBox(1, 1.3, 1, L.col, ax, y + hh - 1.4, az, p.h); glowBox(1.15, .2, 1.15, 0x3a1a10, ax, y + hh - .7, az, p.h); }
      else glowBox(1.3, .3, .7, L.col, ax, y + hh - .2, az, p.h + Math.PI / 2);
      pools.push([ax, y + .09, az]);
    }
    if (pools.length) {   // charcos: discos aditivos sin escribir profundidad, por encima del asfalto
      const g = new THREE.CircleGeometry(5.5, 20).rotateX(-Math.PI / 2), m = ownM(new THREE.MeshBasicMaterial({ color: L.col, transparent: true, opacity: L.pool ?? .2, blending: THREE.AdditiveBlending, depthWrite: false }));
      const im = new THREE.InstancedMesh(g, m, pools.length), o = new THREE.Object3D();
      pools.forEach(([x, y, z], k) => { o.position.set(x, y, z); o.updateMatrix(); im.setMatrixAt(k, o.matrix); }); im.renderOrder = 5; group.add(im);
    }
  }

  buildEnv(def, { box, K, R, group, part, ownM, grad });   // ambiente del sitio (src/race-env.js): suelo, nubes, pájaros, partículas, barcos y público

  drifts(def, { box, CL, HWS, edge: E });
  if (seas.length) {
    const road = new Set(); for (const p of CL) if (!p.gap && p.y < 1.5) for (let a = -HWS; a <= HWS; a += 2) for (let b = -HWS; b <= HWS; b += 2) if (a * a + b * b < HWS * HWS) road.add(Math.floor((p.x + a) / 2) * 4096 + Math.floor((p.z + b) / 2));
    const s = shoreTex([-320, -320, 320, 360], (x, z) => !TR.rawWater(x, z) || road.has(Math.floor(x / 2) * 4096 + Math.floor(z / 2)), R.solid.filter(b => (b.y0 || 0) < 1.5 && !b.dyn)); ownedTex.push(s.tex); for (const m of seas) setShore(m, s);
  }
  const toonM = R.toonM = ownM(skinMat(CV ? cover(M.toon) : M.toon.clone()));   // el decorado detallado (loadDeco) usa el mismo
  const glowM = ownM(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  const lot = (L, m, o) => { const ms = L.length ? boxMeshes(boxGeo(L, !o), L, m, o) : []; for (const x of ms) group.add(x); return ms; };
  settle(B, GL); settle(LB, LGL);
  lot(B, toonM); lot(BH, M.hull, { hull: true }); lot(GL, glowM);
  R.lo = [...lot(LB, toonM), ...lot(LBH, M.hull, { hull: true }), ...lot(LGL, glowM)];
  R.dispose = () => { for (const m of ownedMats) m.dispose(); for (const t of ownedTex) t.dispose(); ownedMats.length = ownedTex.length = 0; };
  return R;
}

// ---------- rivales: siguen una línea de carrera propia (carril + elementos que toman) ----------
// cada rival tiene su carácter: CHISPA toma todos los saltos y siempre hace truco, NEÓN grinda todas las barras,
// BRASA te busca para empujarte y MENTA lleva la línea limpia (solo lo obligatorio y poco más)
// nombres de los rivales en cada copa de clase (mismo carácter que en la libre: salta, grinda, agresivo y limpio)
const CUP_NAMES = {
  truck: ['BULLDOZER', 'DIÉSEL', 'TRONCO', 'BARRO', 'MARTILLO', 'EL OSO', 'GASOIL', 'ARMARIO', 'YUNQUE'],
  clasico: ['GOMINA', 'CROMO', 'LA ABUELA', 'DOMINGO', 'GUATEQUE', 'PATILLAS', 'TUPÉ', 'BETÚN', 'EL VERMÚ'],
  rarezas: ['TURBOBÚS', 'SALCHICHA', 'ORUGA', 'MANGUERA', 'CHURRERO', 'PEPINILLO', 'TOSTADORA', 'BIGOTES', 'PATATA'],
};
const RIVALS = [
  { name: 'CHISPA', col: '#ff8a30', lane: -1.5, vmax: 42.5, take: 'kick' },
  { name: 'NEÓN', col: '#8ad8f0', lane: 1.5, vmax: 43.5, take: 'rail' },
  { name: 'BRASA', col: '#d83a4a', lane: 4, vmax: 42, aggr: true },
  { name: 'MENTA', col: '#5ad06a', lane: 0, vmax: 44, clean: true },
  // el pelotón: cada uno por su carril y con ritmos escalonados, para que la fila se estire y haya siempre alguien a quien pasar
  { name: 'RAYO', col: '#f2c230', lane: 3, vmax: 43, take: 'rail' },
  { name: 'CICLÓN', col: '#b06ae8', lane: -4, vmax: 42.5, take: 'kick' },
  { name: 'COBRA', col: '#4a7af0', lane: 5, vmax: 41.5 },
  { name: 'TITÁN', col: '#f4f4e8', lane: -3, vmax: 41, clean: true },
  { name: 'PÍXEL', col: '#f078c0', lane: 2.2, vmax: 40.5 },
];
export const N_RIVALS = RIVALS.length;
// parrilla en zigzag, dos columnas: puesto i (0 = primero) a gridBack metros por detrás de la meta y gridSide de lado. Los 10 caben en los 50 m
// sin elementos que hay antes de la meta (mark, en buildRace); el jugador ocupa el último puesto
const gridBack = i => Math.round(7 + i * 4.5), gridSide = i => i % 2 ? -3 : 3;
// medallas (DISENO.md §18.12): el oro de cada circuito (def.gold) se mide con el piloto automático (?autotest): hay que ganarle un 7 %,
// o sea, usar turbo, trucos o el atajo. Plata y bronce, un 8 % y un 20 % más que el oro. Sin def.gold, se estima por el trazado
export function medalTimes(TR, laps = 3) {
  const gd = TR.def.gold; if (gd) return [gd, Math.round(gd * 10.8) / 10, Math.round(gd * 12) / 10];
  const CL = TR.CL, n = CL.length, v = new Float32Array(n), ds = TR.L / n;
  for (let i = 0; i < n; i++) v[i] = Math.min(41, Math.sqrt(42 / Math.max(1e-4, Math.abs(CL[i].k))));
  for (let pass = 0; pass < 2; pass++) { for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % n] ** 2 + 2 * 26 * ds)); for (let i = 0; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[(i - 1 + n) % n] ** 2 + 2 * 18 * ds)); }
  let t = 0; for (let i = 0; i < n; i++) t += ds / v[i];
  const g = Math.round((t * laps + 3) * 10) / 10;
  return [g, Math.round(g * 10.8) / 10, Math.round(g * 11.8) / 10];
}

function buildRoute(R, def, k, railAt) {
  const TR = R.T, CL = TR.CL;
  const base = CL.map(p => { const [lx, lz] = lat(p); return { x: p.x + lx * def.lane, z: p.z + lz * def.lane, cs: p.s }; });
  const segs = [];
  const sOf = (x, z) => CL[TR.near(x, z)].s;
  const railPts = r => { const out = []; for (let t = 0; t <= r.len; t += 1) { const q = railAt(r, t); out.push({ x: q.x, z: q.z, rail: r, t, f: true }); } const q = railAt(r, r.len); out.push({ x: q.x, z: q.z, rail: r, t: r.len, f: true }); return out; };
  const kickPts = (kk, uMax = kk.L + 26) => { const fx = Math.sin(kk.yaw), fz = Math.cos(kk.yaw), out = []; for (let u = -14; u <= uMax; u += 2) out.push({ x: kk.x + fx * u, z: kk.z + fz * u, f: true, fast: true }); return out; };
  const cand = [];
  R.feats.forEach((f, j) => {   // uno sí y otro no (alternando entre rivales), salvo su carácter; los obligatorios (saltos sobre huecos), todos
    let take = f.all || (j + k) % 2 === 0;
    if (!f.all && def.take === 'rail' && f.rails && !f.pts) take = true;
    if (!f.all && def.take === 'kick' && (f.x !== undefined || f.kick)) take = true;
    if (!f.all && def.clean) take = j % 3 === 0;
    if (!take) return;
    let pts = [];
    if (f.pts) pts = f.pts.map(([x, z, fast]) => ({ x, z, f: true, fast: !!fast }));
    else {
      if (f.kick) pts.push(...kickPts(f.kick, f.kick.L + 4));
      if (f.x !== undefined) pts.push(...kickPts(f));
      if (f.rails) f.rails.forEach(r => pts.push(...railPts(r)));
    }
    cand.push({ a: sOf(pts[0].x, pts[0].z) - 35, b: sOf(pts.at(-1).x, pts.at(-1).z) + 30, pts, all: f.all });
  });
  // dos elementos que se pisan: se queda el obligatorio o el primero (si no, la línea volvería hacia atrás)
  cand.sort((p, q) => p.a - q.a);
  for (const g of cand) { const prev = segs.at(-1); if (prev && g.a <= prev.b) { if (g.all && !prev.all) segs[segs.length - 1] = g; continue; } segs.push(g); }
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
  const n = rs.length, v = new Float32Array(n), rk = R.def.rivalK ?? 1, vm = def.vmax * rk;   // rivalK: más ritmo en los circuitos donde el coche gana mucho (bajadas, rectas largas)   // perfil de velocidad: curvas (aceleración lateral máx.), frenada hacia atrás
  for (let i = 0; i < n; i++) { const p = rs[i]; v[i] = Math.min(vm, Math.sqrt(46 * rk * rk / Math.max(1e-4, Math.abs(p.k)))); if (p.rail) v[i] = clamp(v[i], 33, 38); if (p.fast) v[i] = Math.max(v[i], 34); }
  for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * 26)); }
  rs.v = v; return rs;
}

export function makeRivals(R, H) {
  const { group, makeCar, part, groundH, railAt, spawn, dust, sfx } = H;
  const list = [], used = new Set(), TR = R.T;
  RIVALS.forEach((def, i) => {
    const C = makeCar(part, { persist: false });
    for (let k = 0; k < 30; k++) { C.random(true); if (!used.has(C.cfg.pintura)) break; } used.add(C.cfg.pintura);
    C.car.userData.dyn = true; group.add(C.car);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.7), new THREE.MeshBasicMaterial({ color: 0x0f0f1b, transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 })); sh.rotation.x = -Math.PI / 2; sh.userData.dyn = true; group.add(sh);
    const route = buildRoute(R, def, i, railAt);
    list.push({ rig: rig([C.car]), def, name: def.name, C, sh, route, colN: parseInt(def.col.slice(1), 16), boost: 0, s: 0, s0: 0, p0: 0, v: 0, y: 0, vy: 0, gvy: 0, air: false, rail: false, off: 0, offV: 0, yaw: 0, drift: 0, trick: null, cd: 0, x: 0, z: 0, vx: 0, vz: 0 });
  });
  const at = (r, s) => { const rt = r.route, n = rt.length, f = ((s % rt.L) + rt.L) % rt.L, i = Math.min(n - 1, Math.floor(f / rt.L * n)), a = rt[i], b = rt[(i + 1) % n], t = clamp(f / rt.L * n - i, 0, 1); return { a, b, t, i }; };
  function place(r) { const { a, b, t } = at(r, r.s); r.x = a.x + (b.x - a.x) * t; r.z = a.z + (b.z - a.z) * t; r.y = groundH(r.x, r.z, R.cl[TR.near(r.x, r.z)].y + 2); r.yaw = a.h; r.air = r.rail = false; r.vy = r.gvy = 0; r.trick = null; r.off = r.offV = 0; r.drift = 0; }
  // parrilla: cada rival en su puesto; al arrancar pasa poco a poco de su columna (g0) a su carril
  function grid() {
    list.forEach((r, i) => {
      const back = gridBack(i), q = R.cl[((TR.startS - back) % TR.N + TR.N) % TR.N], rt = r.route;
      let bi = 0, bd = 1e18; for (let j = 0; j < rt.length; j++) { const d = (rt[j].x - q.x) ** 2 + (rt[j].z - q.z) ** 2; if (d < bd) { bd = d; bi = j; } }
      r.s = r.s0 = rt[bi].s; r.p0 = -back; r.v = 0; r.boost = 0; r.leap = null; r.lpTry = null; place(r);
      const [lx, lz] = lat(q); r.g0 = r.off = clamp(gridSide(i) - (r.x - q.x) * lx - (r.z - q.z) * lz, -4.5, 4.5); r.x += lx * r.off; r.z += lz * r.off; show(r);
    });
    R.leapCtl?.reset();
  }
  // progreso en metros de pista desde la salida (para la clasificación)
  const prog = r => r.p0 + (r.s - r.s0) * R.L / r.route.L;
  const TRICKS = [{ roll: 1 }, { roll: -1 }, { pitch: -1 }, { pitch: 1 }, { yaw: 1 }, { yaw: -1 }, { roll: 1, yaw: 1 }];
  function show(r) { const C = r.C; C.car.position.set(r.x, r.y, r.z); C.car.rotation.y = r.yaw; C.tilt.rotation.set(0, 0, 0); r.sh.position.set(r.x, r.y + .06, r.z); r.sh.rotation.z = r.yaw; }

  // me: { x, z, p (progreso del jugador), on (carrera en marcha) }
  function update(dt, me) {
    for (const r of list) {
      if (R.leapCtl && R.leapCtl.rival(r, dt, me)) continue;   // salto de fe (src/leap.js): mientras dura, lo mueve él
      const fx = !me || Math.hypot(me.x - r.x, me.z - r.z) < 110;   // lejos no suelta partículas: con 9 rivales llenarían el cupo
      const rt = r.route; r.cd = Math.max(0, r.cd - dt); r.boost = Math.max(0, (r.boost || 0) - dt);
      let { a, b, t, i } = at(r, r.s);
      // goma elástica suave: el que va detrás del jugador aprieta (hasta +13 %), el que va delante afloja (hasta −7 %); así la escalera siempre está viva
      const gap = me && me.on ? prog(r) - me.p : 0, rb = 1 + clamp(-gap / 260, -.07, .13);
      const vt = rt.v[i] * rb + (r.boost > 0 ? 8 : 0);
      r.v += clamp(vt - r.v, -30 * dt, (r.boost > 0 ? 22 : r.rail && r.v > 33 ? 4 : 13) * dt);
      r.s += r.v * dt; ({ a, b, t, i } = at(r, r.s));
      const nx = a.x + (b.x - a.x) * t, nz = a.z + (b.z - a.z) * t, lx = -a.dz, lz = a.dx;
      const run = r.s - r.s0; let offT = run < 60 ? r.g0 * (1 - smooth(clamp(run / 60, 0, 1))) : 0;   // BRASA: si vas a su lado, se te echa encima
      r.aggCd = Math.max(0, (r.aggCd || 0) - dt);   // a ratos: 1,5 s echándose encima y luego 5 s de respiro (si no, te encajona contra una rampa)
      if (r.def.aggr && me && me.on && !a.f && !r.rail && !r.air) {
        const dx = me.x - r.x, dz = me.z - r.z, al = dx * a.dx + dz * a.dz, la = dx * lx + dz * lz, near = Math.abs(al) < 7 && Math.abs(la) < 8;
        // antes de echarse encima avisa: bocinazo, chispas rojas hacia ti y «¡BRASA!» (game.js lee r.warnNew)
        if (near && !(r.agg > 0) && !(r.warn > 0) && r.aggCd <= 0) { r.warn = .55; r.warnNew = true; r.warnSd = Math.sign(la) || 1; if (sfx) sfx('honk', r.x, r.y + 1, r.z); }
        if (r.agg > 0 && near) offT = clamp(r.off + la, -4.5, 4.5);
      }
      if (r.warn > 0) { r.warn -= dt; if (r.warn <= 0) r.agg = 1.5; }
      if (r.agg > 0) { r.agg -= dt; if (r.agg <= 0) r.aggCd = 5; }
      if (r.warn > 0 || r.agg > 0) for (let k = 0; k < 2; k++) { const sd = r.warnSd || 1; spawn(Math.random() < .5 ? 0xff3a20 : 0xffb030, new THREE.Vector3(r.x + lx * sd * 1.1 + rnd(-1, 1) * a.dx, r.y + .5, r.z + lz * sd * 1.1 + rnd(-1, 1) * a.dz), new THREE.Vector3(lx * sd * rnd(3, 8) + a.dx * r.v * .6, rnd(1, 4), lz * sd * rnd(3, 8) + a.dz * r.v * .6), .3, rnd(.12, .22), { basic: true }); }
      r.offV += (-7 * (r.off - offT) - 4 * r.offV) * dt; r.off += r.offV * dt;   // golpes: muelle de vuelta a su línea (en barras y elementos casi nada)
      if (a.f || r.rail) { r.off *= Math.exp(-5 * dt); r.offV *= Math.exp(-5 * dt); } else r.off = clamp(r.off, -4.5, 4.5);
      const px = r.x, pz = r.z; r.x = nx + lx * r.off; r.z = nz + lz * r.off;
      r.vx = (r.x - px) / dt; r.vz = (r.z - pz) / dt; if (Math.hypot(r.vx, r.vz) > 90) { r.vx = a.dx * r.v; r.vz = a.dz * r.v; }
      const gh = groundH(r.x, r.z, r.y + 2);   // vertical: barra, suelo o aire (las losas por encima no cuentan)
      if (a.rail) {
        const q = railAt(a.rail, a.t + (b.rail === a.rail ? (b.t - a.t) * t : 0)), yb = q.h - .25;
        if (!r.rail && ((r.y > yb - 1.1 && r.y < yb + .8 && r.vy <= 1) || (!r.air && Math.abs(yb - gh) < .6))) { r.rail = true; r.air = false; r.trick = null; sfx('grindOn', r); }
        if (r.rail) { r.vy = (yb - r.y) / dt; r.y = yb; if (fx && Math.random() < .8) spawn(Math.random() < .5 ? 0xffe070 : 0xffffff, new THREE.Vector3(r.x, r.y + .35, r.z), new THREE.Vector3(-a.dx * 8 + rnd(-3, 3), rnd(1, 5), -a.dz * 8 + rnd(-3, 3)), .3, .13, { g: 22, basic: true }); }
      } else if (r.rail) { r.rail = false; r.air = true; r.vy = 3.5 + Math.max(0, r.vy); startTrick(r, gh); }
      if (!r.rail) {
        if (!r.air) {
          if (gh < r.y - .35) { r.air = true; r.vy = clamp(r.gvy, 0, 24); startTrick(r, gh); }
          else { r.gvy = (gh - r.y) / dt; r.y = gh; }
        }
        if (r.air) {
          r.vy -= G * dt; r.y += r.vy * dt;
          if (r.y <= gh) {
            const hard = r.vy < -14, done = r.trick && r.trick.t > r.trick.dur * .8; r.y = gh; r.air = false; r.gvy = 0; r.trick = null; if (hard) { dust(r.x, r.y, r.z); sfx('land', r); }
            if (done) r.boost = 1.4;   // truco aterrizado: turbo, como el jugador
          }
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
      if (fx && r.boost > 0) { const c = Math.cos(r.yaw), s = Math.sin(r.yaw); for (const k of [1, -1]) spawn(Math.random() < .4 ? 0xffffff : r.colN, new THREE.Vector3(r.x + k * .45 * c - 2.3 * s, r.y + .45, r.z - k * .45 * s - 2.3 * c), new THREE.Vector3(-s * 10 + rnd(-1, 1), rnd(0, 1.5), -c * 10 + rnd(-1, 1)), .18, rnd(.25, .45), { basic: true }); }   // llama de turbo de su color
      if (fx && Math.abs(r.drift) > .22 && Math.random() < .7) for (const k of [1, -1]) { const c = Math.cos(r.yaw), s = Math.sin(r.yaw); spawn([0xffffff, 0xf4f6fa, 0xe8ecf2][Math.random() * 3 | 0], new THREE.Vector3(r.x + k * .9 * c - 1.5 * s, r.y + .3, r.z - k * .9 * s - 1.5 * c), new THREE.Vector3(rnd(-1, 1), rnd(.5, 1.5), rnd(-1, 1)), rnd(.5, .8), rnd(.35, .6), { drag: 1.5, grow: true }); }
      const sh = groundH(r.x, r.z, r.y + 1), hk = clamp(1 - (r.y - sh) / 12, .3, 1); r.sh.position.set(r.x, sh + .06, r.z); r.sh.rotation.z = r.yaw; r.sh.scale.setScalar(.7 + hk * .3); r.sh.material.opacity = .3 * hk;
    }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {   // entre rivales: se apartan al tocarse
      const p = list[i], q = list[j], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
      if (d > 3.4 || Math.abs(p.y - q.y) > 1.6 || d < 1e-3 || p.leap || q.leap) continue;
      const nx = dx / d, nz = dz / d;
      for (const [o, k] of [[p, -1], [q, 1]]) { const A = at(o, o.s).a; o.offV += (nx * -A.dz + nz * A.dx) * k * 5; }
      const back = ((q.s - p.s) % p.route.L + p.route.L) % p.route.L < p.route.L / 2 ? p : q; back.v *= .97;
    }
  }
  function startTrick(r, gh) {   // vuelo largo: hace un truco
    const vy = Math.max(0, r.vy), h = Math.max(0, r.y - gh), air = (vy + Math.sqrt(vy * vy + 2 * G * h)) / G;
    if (air > (r.def.take === 'kick' ? .38 : .55)) r.trick = { ...TRICKS[Math.random() * TRICKS.length | 0], t: 0, dur: air * .85 };
  }
  // choque con el jugador (S: estado del coche). Devuelve la fuerza del golpe si es "rápido" (para cámara lenta y efectos)
  function collide(S, busy) {
    let hit = null;
    for (const r of list) {
      const dx = S.x - r.x, dz = S.z - r.z, d = Math.hypot(dx, dz);
      if (d > 3.5 || Math.abs(S.y - r.y) > 1.7 || busy || r.leap) continue;
      const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0, vn = (S.vx - r.vx) * nx + (S.vz - r.vz) * nz;
      S.x += nx * (3.5 - d) * .8; S.z += nz * (3.5 - d) * .8;   // nunca se atraviesan
      if (vn >= -1.5) continue;
      const fast = Math.max(Math.hypot(S.vx, S.vz), r.v) > 21 && -vn > 3.5;
      if (!fast) { S.vx -= nx * vn * .9; S.vz -= nz * vn * .9; S.tapT = .5; continue; }   // despacio: solo se tocan (tapT: el roce no inicia un derrape, que en la salida te dejaría sin acelerar)
      if (r.cd > 0) continue;
      const J = clamp(-vn, 4, 18), A = at(r, r.s).a, lx = -A.dz, lz = A.dx;
      S.vx += nx * J * .75; S.vz += nz * J * .75;
      if (!r.rail) r.offV += -(nx * lx + nz * lz) * J * .9;
      r.v = clamp(r.v - (nx * A.dx + nz * A.dz) * J * .5, 12, 50); r.cd = .8;
      if (!hit || J > hit.J) hit = { J, r, x: (S.x + r.x) / 2, y: (S.y + r.y) / 2 + .7, z: (S.z + r.z) / 2, nx, nz };
    }
    return hit;
  }
  const unrig = r => { for (const m of r.rig) { m.removeFromParent(); m.geometry.dispose(); m.skeleton.dispose(); } r.rig = []; };
  function dispose() { for (const r of list) { unrig(r); r.C.car.removeFromParent(); r.C.dispose?.(); r.sh.removeFromParent(); r.sh.geometry.dispose(); r.sh.material.dispose(); } }
  function restyle(cls) {   // copa de una clase: todos los rivales de esa clase y con nombre de la clase (cls null: clases al azar)
    used.clear(); list.forEach((r, i) => { r.name = (CUP_NAMES[cls] || [])[i] || r.def.name; });
    for (const r of list) unrig(r);
    for (const r of list) for (let k = 0; k < 30; k++) { if (cls) { r.C.setClase(cls); r.C.random(); } else r.C.random(true); if (!used.has(r.C.cfg.pintura)) { used.add(r.C.cfg.pintura); break; } }
    for (const r of list) r.rig = rig([r.C.car]);
  }
  return { list, update, collide, grid, prog, dispose, restyle };
}
