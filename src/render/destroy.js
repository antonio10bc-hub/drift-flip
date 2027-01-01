// Drift Flip · Destrucción.
// 1) Trozos rígidos (createDebris): lo que se rompe se parte en pocos trozos grandes y regulares (un árbol por la mitad, un cartel
//    en placas, una caja en tablas) que salen hacia donde ibas, giran, rebotan, se asientan y se hunden en el suelo.
// 2) Modo DESTRUCCIÓN MASIVA (createMega): todo lo que es caja del mapa se rompe al chocar. Lo pequeño estalla entero; lo grande
//    (edificios, muros) se agujerea por donde pasas. A los 10 s, si no estás encima ni dentro, se regenera.
import * as THREE from 'three';
import { createRng } from '../city/map-kit.js';
import { clamp } from '../core/math.js';
import { matOf, matsOf } from '../audio/materials.js';

const DMAX = 360;
const BASE = new THREE.BoxGeometry(1, 1, 1).attributes.position.array;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _up = new THREE.Vector3(0, 1, 0), _ax = new THREE.Vector3(), _sc = new THREE.Vector3();

// cajas de un grupo (part() de render.js) en coordenadas de mundo: hay que leerlas antes de fusionar el grupo (bake)
export function partsOfGroup(g, HULL) {
  g.updateWorldMatrix(true, true); const out = [];
  g.traverse(o => {
    if (!o.isMesh || o.material === HULL || !o.material.color) return;
    o.matrixWorld.decompose(_v, _q, _s);
    out.push({ w: _s.x, h: _s.y, d: _s.z, c: o.material.color.getHex(), x: _v.x, y: _v.y, z: _v.z, q: [_q.x, _q.y, _q.z, _q.w] });
  });
  return out;
}
// entrada de un lote (Batch: [w, h, d, c, x, y, z, ry]) → trozo
export const partOfEntry = e => ({ w: e[0], h: e[1], d: e[2], c: e[3], x: e[4], y: e[5], z: e[6], ry: e[7] || 0 });

export function createDebris({ scene, BOX, grad, HULL, groundH, onFx, isReplay, getSimT, onBote }) {
  const mk = m => { const o = new THREE.InstancedMesh(BOX, m, DMAX); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.count = 0; o.frustumCulled = false; scene.add(o); return o; };
  const body = mk(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }));
  body.setColorAt(0, _c.set(0xffffff)); body.instanceColor.setUsage(THREE.DynamicDrawUsage);
  const hull = mk(HULL);
  const list = [], pool = [];
  let seedN = 1, botes = 0;   // botes: cuántos trozos han sonado hace nada (solo se oyen los primeros y los gordos)

  // parts: trozos de partida · imp: { x, z, vx, vz } (choque) · o: { size (m por trozo), planks (tablas), H (altura del objeto), k (fuerza), max, life, seed }
  function frac(parts, imp, o = {}) {
    const seed = o.seed ?? (seedN = (seedN * 1103515245 + 12345) & 0x7fffffff), R = createRng(seed), r = R.rnd;
    if (!isReplay() && o.rec !== false) onFx([getSimT(), 'd', parts, { ...imp }, { ...o, seed }]);
    const size = o.size || 1.6, H = o.H || 3, kk = o.k ?? 1, sp = Math.hypot(imp.vx, imp.vz), dx = sp > .1 ? imp.vx / sp : 0, dz = sp > .1 ? imp.vz / sp : 0;
    const gy = imp.gy ?? 0, budget = Math.max(1, Math.floor((o.max || 24) / Math.max(1, parts.length)));
    _ax.set(dz, 0, -dx);   // eje de vuelco: lo de arriba cae hacia delante
    for (const p of parts) {
      const dims = [p.w, p.h, p.d], n = [1, 1, 1];
      if (o.planks && Math.min(...dims) > .45) { const a = p.w >= p.d ? 2 : 0; n[a] = o.planks; }   // cajas y palés: en tablas
      else {
        const ord = [0, 1, 2].sort((a, b) => dims[b] - dims[a]);   // se corta por lo largo; si también es ancho, en dos
        n[ord[0]] = clamp(Math.round(dims[ord[0]] / size), 1, 4);
        if (dims[ord[1]] > size * 2.2) n[ord[1]] = 2;
        if (dims[ord[2]] > size * 2.6) n[ord[2]] = 2;
      }
      while (n[0] * n[1] * n[2] > budget) { const a = n.indexOf(Math.max(...n)); n[a]--; }
      // cortes casi regulares
      const cuts = n.map((k, a) => { const c = [0]; for (let i = 1; i < k; i++) c.push(i / k + r(-.1, .1) / k); c.push(1); return c.map(t => (t - .5) * dims[a]); });
      const pq = p.q ? _q2.set(p.q[0], p.q[1], p.q[2], p.q[3]) : _q2.setFromAxisAngle(_up, p.ry || 0);
      for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) {
        const x0 = cuts[0][i], x1 = cuts[0][i + 1], y0 = cuts[1][j], y1 = cuts[1][j + 1], z0 = cuts[2][k], z1 = cuts[2][k + 1];
        const c = list.length >= DMAX ? list.shift() : (pool.pop() || { p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), s: new THREE.Vector3() });
        c.s.set(Math.max(.06, (x1 - x0) * .97), Math.max(.06, (y1 - y0) * .97), Math.max(.06, (z1 - z0) * .97));
        c.p.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).applyQuaternion(pq).add(_v.set(p.x, p.y, p.z));
        c.q.copy(pq); c.c = p.c; c.mat = o.mat || (p.mat ??= matOf(p));
        const hf = clamp((c.p.y - gy) / Math.max(1, H), 0, 1), rx = c.p.x - imp.x, rz = c.p.z - imp.z, rl = Math.hypot(rx, rz) || 1, push = Math.min(1, sp / 14 + .25);
        const f = sp * (.18 + .62 * hf) * r(.75, 1.1) * kk;
        c.v.set(dx * f + rx / rl * r(.8, 3) * push, r(1.2, 4.2) * (.35 + .65 * hf) * push * Math.min(1.5, kk), dz * f + rz / rl * r(.8, 3) * push);
        c.w.copy(_ax).multiplyScalar((sp * .14 + 1) * (.3 + hf) * r(.6, 1.2)).add(_v2.set(r(-2, 2), r(-2, 2), r(-2, 2)));
        c.life = c.t = (o.life || 5) * r(.85, 1.15); c.rest = false; c.asm = null;
        list.push(c);
      }
    }
  }
  // regeneración rebobinada: los trozos salen del suelo de alrededor y vuelan a su sitio (dur s); al acabar desaparecen y se repone el objeto
  function assemble(parts, dur = .6, gy = 0) {
    for (const p of parts) {
      const c = list.length >= DMAX ? list.shift() : (pool.pop() || { p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), s: new THREE.Vector3() });
      const A = c.asmD || (c.asmD = { p0: new THREE.Vector3(), p1: new THREE.Vector3(), q0: new THREE.Quaternion(), q1: new THREE.Quaternion() });
      A.p1.set(p.x, p.y, p.z); if (p.q) A.q1.set(p.q[0], p.q[1], p.q[2], p.q[3]); else A.q1.setFromAxisAngle(_up, p.ry || 0);
      const a = Math.random() * Math.PI * 2, rr = 3 + Math.random() * 5;
      A.p0.set(p.x + Math.cos(a) * rr, gy + Math.min(p.h, 1.5) / 2, p.z + Math.sin(a) * rr);
      A.q0.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3));
      c.s.set(p.w, p.h, p.d); c.c = p.c; c.mat = null; c.life = c.t = dur * (.85 + Math.random() * .3); c.asm = A; c.rest = false;
      c.p.copy(A.p0); c.q.copy(A.q0); list.push(c);
    }
  }
  // escombros grandes contra el coche: los empuja y devuelve cuánto "pesa" lo pisado (para el saltito)
  function push(S) {
    let b = 0;
    for (const c of list) {
      if (c.asm || c.t < .7) continue; const m = Math.max(c.s.x, c.s.y, c.s.z); if (m < 1.1) continue;
      const dx = c.p.x - S.x, dz = c.p.z - S.z, rr = m * .5 + 1.1; if (dx * dx + dz * dz > rr * rr || S.y > c.p.y + m * .5) continue;
      const l = Math.hypot(dx, dz) || 1; c.v.set(S.vx * .6 + dx / l * 3, 3 + Math.random() * 2, S.vz * .6 + dz / l * 3); c.w.set(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3); c.rest = false; b = Math.max(b, m);
    }
    return b;
  }
  // escombros sobre una zona que se regenera: se hunden ya
  function sinkIn(A) { for (const c of list) if (!c.asm && c.t > .7 && c.p.x > A[0] - 3 && c.p.x < A[3] + 3 && c.p.z > A[2] - 3 && c.p.z < A[5] + 3) { c.t = .7; c.rest = true; } }
  function clear() { for (const c of list) pool.push(c); list.length = 0; body.count = hull.count = 0; }
  function update(dt) {
    let n = 0; botes = Math.max(0, botes - dt * 9);
    for (let i = list.length - 1; i >= 0; i--) {
      const c = list[i]; c.t -= dt;
      if (c.t <= 0) { pool.push(c); list.splice(i, 1); continue; }
      if (c.asm) {   // rebobinado: curva hacia su sitio con un arco
        const A = c.asm, k = 1 - c.t / c.life, e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
        c.p.lerpVectors(A.p0, A.p1, e); c.p.y += Math.sin(Math.PI * e) * 2.2; c.q.slerpQuaternions(A.q0, A.q1, e);
      } else if (dt > 0) {
        const sink = c.t < .7;
        if (!c.rest || sink) {
          c.v.y -= 26 * dt; c.p.addScaledVector(c.v, dt);
          const wl = c.w.length(); if (wl > 1e-3) { _q.setFromAxisAngle(_v.copy(c.w).multiplyScalar(1 / wl), wl * dt); c.q.premultiply(_q); }
        }
        if (sink) c.p.y -= dt * 1.2;
        else {
          _m.makeRotationFromQuaternion(c.q); const e = _m.elements;
          const hy = .5 * (Math.abs(e[1]) * c.s.x + Math.abs(e[5]) * c.s.y + Math.abs(e[9]) * c.s.z), gh = groundH(c.p.x, c.p.z, c.p.y);
          if (c.p.y - hy < gh) {
            c.p.y = gh + hy;
            if (c.v.y < -2.5) { if (c.mat && c.v.y < -4 && botes < 5 && dt > 0 && !isReplay()) { botes++; onBote?.(c.mat, c.p.x, c.p.y, c.p.z, Math.max(c.s.x, c.s.y, c.s.z), -c.v.y); } c.v.y *= -.28; c.v.x *= .7; c.v.z *= .7; c.w.multiplyScalar(.65); }
            else {   // en el suelo: se frena y se asienta sobre su cara más plana
              c.v.y = 0; const k = Math.exp(-4 * dt); c.v.x *= k; c.v.z *= k; c.w.multiplyScalar(k);
              let a = 0, best = -1; for (let ax = 0; ax < 3; ax++) { const y = Math.abs(e[ax * 4 + 1]); if (y > best) { best = y; a = ax; } }
              _v.set(e[a * 4], e[a * 4 + 1], e[a * 4 + 2]); _q.setFromUnitVectors(_v, _v2.set(0, Math.sign(e[a * 4 + 1]) || 1, 0));
              c.q.slerp(_q.multiply(c.q), Math.min(1, dt * 6));
              if (c.v.lengthSq() < .05 && c.w.lengthSq() < .05 && best > .999) c.rest = true;
            }
          }
        }
      }
      body.setMatrixAt(n, _m.compose(c.p, c.q, c.s)); body.setColorAt(n, _c.setHex(c.c));
      hull.setMatrixAt(n, _m.compose(c.p, c.q, _sc.set(c.s.x + .09, c.s.y + .09, c.s.z + .09))); n++;
    }
    body.count = hull.count = n;
    if (n) { body.instanceMatrix.needsUpdate = hull.instanceMatrix.needsUpdate = true; body.instanceColor.needsUpdate = true; }
  }
  return { frac, assemble, push, sinkIn, update, clear, get n() { return list.length; } };
}

// ---------- modo DESTRUCCIÓN MASIVA ----------
// boxes / GB: cajas de colisión y su rejilla · getStat(z): lote estático del mapa en ese punto (Batch con .geo: la ciudad y el norte tienen el suyo) · D: trozos
const hit3 = (a, b) => a[0] < b[3] && a[3] > b[0] && a[1] < b[4] && a[4] > b[1] && a[2] < b[5] && a[5] > b[2];
const vol = a => Math.max(0, a[3] - a[0]) * Math.max(0, a[4] - a[1]) * Math.max(0, a[5] - a[2]);
const inter = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2]), Math.min(a[3], b[3]), Math.min(a[4], b[4]), Math.min(a[5], b[5])];
// caja A menos caja R: hasta 6 cajas que no se solapan
function sub(A, R) {
  const out = [], [ax0, ay0, az0, ax1, ay1, az1] = A, x0 = Math.max(ax0, R[0]), x1 = Math.min(ax1, R[3]), z0 = Math.max(az0, R[2]), z1 = Math.min(az1, R[5]), y0 = Math.max(ay0, R[1]), y1 = Math.min(ay1, R[4]);
  const add = (a, b, c, d, e, f) => { if (d - a > .05 && e - b > .05 && f - c > .05) out.push([a, b, c, d, e, f]); };
  add(ax0, ay0, az0, x0, ay1, az1); add(x1, ay0, az0, ax1, ay1, az1);
  add(x0, ay0, az0, x1, ay1, z0); add(x0, ay0, z1, x1, ay1, az1);
  add(x0, ay0, z0, x1, y0, z1); add(x0, y1, z0, x1, ay1, z1);
  return out;
}
// suelo: planchas bajas (< 3 m) y anchas (> 5 m en ambos lados); en destrucción masiva no se rompen nunca
const isFloor = a => a[4] - a[1] < 3 && Math.min(a[3] - a[0], a[5] - a[2]) > 5;
const boxA = b => [b.x - b.hw, b.y0 || 0, b.z - b.hd, b.x + b.hw, b.h, b.z + b.hd];

// tamaño de una caja: lo pequeño (`small`) estalla entero, lo grande se agujerea
export const boxSize = b => { const h = b.h - (b.y0 || 0), V = b.hw * b.hd * 4 * h; return { V, small: V <= 120 && Math.max(b.hw, b.hd) <= 4 && h <= 14 }; };

export function createMega({ scene, BOX, grad, HULL, boxes, GB, D, getStat, onBrk }) {
  // parches: lo que queda de cada caja agujereada, dientes del borde y marcas negras, en mallas instanciadas
  const PMAX = 1800, GMAX = 160;
  const mk = (m, n = PMAX) => { const o = new THREE.InstancedMesh(BOX, m, n); o.count = 0; o.frustumCulled = false; scene.add(o); return o; };
  const pb = mk(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad })), pg = mk(new THREE.MeshBasicMaterial({ color: 0xffffff })), ph = mk(HULL);
  const pm = mk(new THREE.MeshBasicMaterial({ color: 0x15151c, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 600);
  const GM = new THREE.MeshBasicMaterial({ color: 0x8ad8f0, transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending });
  const gh = mk(GM, GMAX); gh.renderOrder = 9;   // aviso: contorno holográfico de lo que va a volver
  for (const o of [pb, pg]) o.setColorAt(0, _c.set(0xffffff));
  let patches = [], dirty = false;
  const scars = [];
  const meta = new WeakMap();   // por lote: cajas (AABB), girada sí/no, escondida sí/no
  function info(B) {
    let I = meta.get(B); if (I) return I;
    const mkL = L => { const n = L.length, bb = new Float32Array(n * 6), ax = new Uint8Array(n); for (let k = 0; k < n; k++) { const [w, h, d, , x, y, z, ry = 0] = L[k], cs = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)), hx = (cs * w + sn * d) / 2, hz = (sn * w + cs * d) / 2; bb.set([x - hx, y - h / 2, z - hz, x + hx, y + h / 2, z + hz], k * 6); ax[k] = Math.abs(Math.sin(2 * ry)) < .02 ? 1 : 0; } return { bb, ax, hid: new Uint8Array(n) }; };
    I = { b: mkL(B.b), g: mkL(B.g) }; meta.set(B, I); return I;
  }
  // escribe (o borra) los vértices de una caja del lote y marca solo ese tramo para la GPU
  function writeBox(geo, k, e, on) {
    if (!geo) return; const P = geo.attributes.position, a = P.array, o = k * 72;
    if (!on) a.fill(0, o, o + 72);
    else { const [w, h, d, , x, y, z, ry = 0] = e, cs = Math.cos(ry), sn = Math.sin(ry); for (let v = 0; v < 24; v++) { const px = BASE[v * 3] * w, py = BASE[v * 3 + 1] * h, pz = BASE[v * 3 + 2] * d, q = o + v * 3; a[q] = x + px * cs + pz * sn; a[q + 1] = y + py; a[q + 2] = z - px * sn + pz * cs; } }
    P.addUpdateRange(o, 72); P.needsUpdate = true;
  }
  function setEntry(B, L, k, on) {
    const e = B[L][k]; writeBox(B.geo[L], k, e, on);
    if (e[8] >= 0) writeBox(B.geo.h, e[8], B.h[e[8]], on);
    info(B)[L].hid[k] = on ? 0 : 1;
  }
  function rebuild() {
    dirty = false; let nb = 0, ng = 0, nh = 0, nm = 0;
    for (const p of patches) {
      if (p.mark) { if (nm < 600) pm.setMatrixAt(nm++, _m.compose(p.p, p.q, p.s)); continue; }
      const [x0, y0, z0, x1, y1, z1] = p.a; _v.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); _s.set(x1 - x0, y1 - y0, z1 - z0); _m.compose(_v, _q.identity(), _s);
      const M = p.glow ? pg : pb, j = p.glow ? ng++ : nb++; if (j >= PMAX) continue;
      M.setMatrixAt(j, _m); M.setColorAt(j, _c.setHex(p.c));
      if (p.hull && nh < PMAX) { _s.addScalar(.09); ph.setMatrixAt(nh++, _m.compose(_v, _q, _s)); }
    }
    pb.count = Math.min(nb, PMAX); pg.count = Math.min(ng, PMAX); ph.count = nh; pm.count = nm;
    for (const o of [pb, pg, ph, pm]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
  const addBox = b => { boxes.push(b); if (GB.cells) GB.dyn.push(b); };
  const delBox = b => { let i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); i = GB.dyn.indexOf(b); if (i >= 0) GB.dyn.splice(i, 1); };
  const qb = [];
  const rr = (a, b) => a + Math.random() * (b - a);
  const chunkOf = (iv, c, vid) => ({ vid, w: iv[3] - iv[0], h: iv[4] - iv[1], d: iv[5] - iv[2], c, x: (iv[0] + iv[3]) / 2, y: (iv[1] + iv[4]) / 2, z: (iv[2] + iv[5]) / 2, ry: 0 });

  // quita del mapa todo lo que cae dentro de R (colisión, cajas visibles y parches). Devuelve la cicatriz, los trozos y las cajas originales tocadas
  function carve(R, t) {
    const B = getStat((R[2] + R[5]) / 2); if (!B || !B.geo) return null;
    let sc = null; const touched = new Set(), origs = new Set();
    const cand = GB.range(R[0], R[2], R[3], R[5], qb).slice();
    for (const bx of cand) {
      if (!(bx.st || bx.scar) || bx.off || bx.h <= .05) continue;
      const ab = boxA(bx); if (!hit3(ab, R) || isFloor(ab)) continue;
      if (bx.scar) touched.add(bx.scar);
      bx._cut = true;
    }
    for (const s of touched) { if (!sc) sc = s; else merge(sc, s); }
    const fresh = !sc || t - sc.t > 1.2;
    if (!sc) { sc = { t, off: [], add: [], hid: [], parts: [], A: R.slice(), asm: 0 }; scars.push(sc); }
    sc.t = t; sc.asm = 0;
    for (let i = 0; i < 3; i++) { sc.A[i] = Math.min(sc.A[i], R[i]); sc.A[i + 3] = Math.max(sc.A[i + 3], R[i + 3]); }
    for (const bx of cand) {
      if (!bx._cut) continue; bx._cut = false;
      const a = boxA(bx), o = bx.orig || bx; origs.add(o);
      for (let i = 0; i < 3; i++) { sc.A[i] = Math.min(sc.A[i], a[i]); sc.A[i + 3] = Math.max(sc.A[i + 3], a[i + 3]); }
      if (bx.scar) { delBox(bx); const s = bx.scar, i = s.add.indexOf(bx); if (i >= 0) s.add.splice(i, 1); }
      else { bx.off = true; sc.off.push(bx); }
      for (const p of sub(a, R)) {
        const nb = { ...bx, x: (p[0] + p[3]) / 2, z: (p[2] + p[5]) / 2, hw: (p[3] - p[0]) / 2, hd: (p[5] - p[2]) / 2, h: p[4], y0: p[1] > .05 ? p[1] : 0, off: false, dyn: true, st: 0, scar: sc, orig: o, _cut: false, _gs: 0 };
        addBox(nb); sc.add.push(nb);
      }
    }
    const I = info(B), chunks = []; let col = null, colV = 0;
    for (const L of ['b', 'g']) {
      const { bb, ax, hid } = I[L], E = B[L];
      for (let k = 0; k < E.length; k++) {
        if (hid[k]) continue; const o = k * 6;
        if (!(bb[o] < R[3] && bb[o + 3] > R[0] && bb[o + 1] < R[4] && bb[o + 4] > R[1] && bb[o + 2] < R[5] && bb[o + 5] > R[2])) continue;
        const a = [bb[o], bb[o + 1], bb[o + 2], bb[o + 3], bb[o + 4], bb[o + 5]], e = E[k];
        if (isFloor(a)) continue;
        setEntry(B, L, k, false); sc.hid.push([L, k, B]);
        const iv = inter(a, R), va = vol(a);
        if (va > colV) { colV = va; col = e[3]; }
        const vid = L === 'g' || !!e.pane; if (!ax[k] || vol(iv) > va * .6) chunks.push({ ...partOfEntry(e), vid });
        else { for (const p of sub(a, R)) patches.push({ a: p, c: e[3], hull: e[8] >= 0, glow: L === 'g', vid, sc }); chunks.push(chunkOf(iv, e[3], vid)); }
        dirty = true;
      }
    }
    const keep = [];
    for (const p of patches) {
      if (p.mark || !hit3(p.a, R)) { keep.push(p); continue; }
      if (p.sc !== sc) merge(sc, p.sc);
      chunks.push(chunkOf(inter(p.a, R), p.c, p.vid));
      for (const q of sub(p.a, R)) keep.push({ ...p, a: q, sc });
      dirty = true;
    }
    patches = keep;
    if (!chunks.length && !origs.size) return null;
    for (const c of chunks) if (sc.parts.length < 60) sc.parts.push(c);
    onBrk && onBrk(R);
    return { sc, chunks, fresh, origs, col };
  }

  // dientes en el borde del agujero (en la cara f del eje i0; hacia dentro: sgn) y grietas negras alrededor; quemado en el suelo al entrar
  function edge(sc, R, A, i0, f, sgn, col, cracks) {
    const i1 = i0 === 0 ? 2 : 0, sides = [];
    if (R[i1] > A[i1] + .1) sides.push([i1, R[i1], 1]);
    if (R[i1 + 3] < A[i1 + 3] - .1) sides.push([i1, R[i1 + 3], -1]);
    if (R[4] < A[4] - .1) sides.push([1, R[4], -1]);
    for (const [ax, at, inw] of sides) for (let k = 0; k < 5; k++) {
      const sz = rr(.35, .9), dep = rr(.3, 1.4), along = ax === 1 ? rr(R[i1] + .3, R[i1 + 3] - .3) : rr(R[1] + .3, R[4] - .3), c = at + inw * rr(.05, .45);
      const b = [0, 0, 0, 0, 0, 0], cen = [0, 0, 0], ext = [0, 0, 0];
      cen[ax === 1 ? 1 : i1] = c; ext[ax === 1 ? 1 : i1] = sz / 2;
      cen[ax === 1 ? i1 : 1] = along; ext[ax === 1 ? i1 : 1] = sz / 2;
      cen[i0] = f + sgn * dep / 2; ext[i0] = dep / 2;
      for (let i = 0; i < 3; i++) { b[i] = cen[i] - ext[i]; b[i + 3] = cen[i] + ext[i]; }
      patches.push({ a: b, c: col, hull: true, glow: false, sc });
    }
    if (!cracks) return;
    const u = i1 === 0 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), n = i0 === 0 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), M4 = new THREE.Matrix4();
    for (const [ax, at, inw] of sides) for (let k = 0; k < 3; k++) {   // grietas que salen del borde hacia fuera
      const L = rr(1, 3.2), ang = Math.atan2(ax === 1 ? 1 : 0, ax === 1 ? 0 : -inw) + rr(-1, 1), dir = u.clone().multiplyScalar(Math.cos(ang)).addScaledVector(_up, Math.sin(ang));
      const st = ax === 1 ? [rr(R[i1], R[i1 + 3]), at] : [at, rr(R[1], R[4])];
      const p = new THREE.Vector3(); p.setComponent(i1, st[0] + dir.getComponent(i1) * L / 2); p.y = st[1] + dir.y * L / 2; p.setComponent(i0, f - sgn * .04);
      if (p.y < A[1] + .05 || p.y > A[4]) continue;
      const Z = new THREE.Vector3().crossVectors(dir, n).normalize(); M4.makeBasis(dir, n, Z);
      patches.push({ mark: true, p, q: new THREE.Quaternion().setFromRotationMatrix(M4), s: new THREE.Vector3(L, .06, rr(.08, .16)), sc });
    }
    if (R[1] < A[1] + .4) for (let k = 0; k < 4; k++) {   // quemado en el suelo delante de la entrada
      const p = new THREE.Vector3(); p.setComponent(i1, rr(R[i1] - 1.5, R[i1 + 3] + 1.5)); p.y = A[1] + .03; p.setComponent(i0, f - sgn * rr(.6, 3.2));
      patches.push({ mark: true, p, q: new THREE.Quaternion().setFromAxisAngle(_up, rr(0, 3.14)), s: new THREE.Vector3(rr(1, 2.6), .02, rr(.6, 1.6)), sc });
    }
  }

  // choque contra la caja b (estática del mapa o resto de un agujero). c: { x, y, z, vx, vz, t, hard }
  function hit(b, c) {
    const A = boxA(b), { V, small } = boxSize(b), sp = Math.hypot(c.vx, c.vz);
    if (isFloor(A)) return null;
    let R, i0 = 0, sg = 1;
    if (small) R = [A[0] - .15, A[1] - .15, A[2] - .15, A[3] + .15, A[4] + .15, A[5] + .15];
    else {   // agujero: más ancho, alto y hondo cuanto más rápido entras (si queda poco, hasta el final)
      const alX = Math.abs(c.vx) > Math.abs(c.vz), i1 = alX ? 2 : 0, cl = alX ? c.z : c.x;
      i0 = alX ? 0 : 2; sg = Math.sign(alX ? c.vx : c.vz) || 1;
      const hw = clamp(2.3 + sp * .05, 2.4, 4.2), dep = clamp(2.5 + sp * .2, 3, 9.5), hh = clamp(3.4 + sp * .05, 3.6, 5.6);
      R = [0, 0, 0, 0, 0, 0];
      let f0 = sg > 0 ? A[i0] - .2 : A[i0 + 3] + .2, f1 = f0 + sg * dep;
      if (sg > 0 ? A[i0 + 3] - f1 < 2.5 : f1 - A[i0] < 2.5) f1 = sg > 0 ? A[i0 + 3] + .2 : A[i0] - .2;
      R[i0] = Math.min(f0, f1); R[i0 + 3] = Math.max(f0, f1);
      if (A[i1 + 3] - A[i1] < hw * 2 + 3) { R[i1] = A[i1] - .2; R[i1 + 3] = A[i1 + 3] + .2; }
      else { const m = clamp(cl, A[i1] + hw, A[i1 + 3] - hw); R[i1] = m - hw; R[i1 + 3] = m + hw; }
      let y0 = Math.max(A[1], c.y - .4), y1 = c.y + hh; if (y0 - A[1] < .8) y0 = A[1] - .2; if (A[4] - y1 < 2) y1 = A[4] + .2;
      R[1] = y0; R[4] = y1;
    }
    const r = carve(R, c.t); if (!r) return null;
    const { sc, chunks, fresh, origs } = r;
    if (chunks.length) D.frac(chunks.length > 40 ? chunks.slice(0, 40) : chunks, { x: c.x, z: c.z, vx: c.vx, vz: c.vz, gy: R[1] }, { size: small ? 1.6 : 1.5, H: Math.max(2, Math.min(8, R[4] - R[1])), max: 40, life: 5.5, k: small ? 1 : .5 });
    let collapse = false;
    if (!small) {
      const col = r.col ?? 0x9a9aa4, enter = sg > 0 ? R[i0] : R[i0 + 3], exitF = sg > 0 ? R[i0 + 3] : R[i0];
      if (fresh) edge(sc, R, A, i0, enter + sg * .2, sg, col, true);
      if (sg > 0 ? exitF >= A[i0 + 3] : exitF <= A[i0]) edge(sc, R, A, i0, exitF - sg * .2, -sg, col, true);   // sale por el otro lado: también dientes y grietas en la salida
      // derrumbe: al segundo agujero en el mismo edificio alto, lo de encima se viene abajo
      for (const o of origs) {
        if (fresh) o.holes = (o.holes || 0) + 1; else if (c.hard) o.holes = (o.holes || 1) + .34;   // misiles (src/drone/missiles.js): insistir en el mismo agujero también lo tira
        if (o.holes >= 2 && o.h - (o.y0 || 0) > 9 && R[4] < o.h - 2) {
          const R2 = [o.x - o.hw - .3, R[4] - .02, o.z - o.hd - .3, o.x + o.hw + .3, o.h + 40, o.z + o.hd + .3];
          const r2 = carve(R2, c.t);
          if (r2 && r2.chunks.length) { D.frac(r2.chunks.slice(0, 45), { x: o.x, z: o.z, vx: c.vx * .25, vz: c.vz * .25, gy: R[4] }, { size: 3.6, H: 30, max: 45, life: 7, k: .25 }); collapse = { x: o.x, z: o.z, y: R[4], h: o.h, w: Math.max(o.hw, o.hd) }; }
          o.holes = 0; break;
        }
      }
    }
    dirty = true; rebuild();
    const value = collapse ? 2400000 : small ? Math.round((15000 + V * 900) / 1000) * 1000 : fresh ? 180000 : 35000;
    return { slow: !fresh ? .015 : small ? clamp(.03 + V / 260, .03, .14) : clamp(.12 + sp * .003, .12, .20), small, R, fresh, collapse, value, ...matsOf(chunks) };
  }
  function merge(a, b) {
    if (a === b) return; const i = scars.indexOf(b); if (i >= 0) scars.splice(i, 1);
    a.off.push(...b.off); a.hid.push(...b.hid); for (const x of b.add) { x.scar = a; a.add.push(x); }
    for (const p of b.parts) if (a.parts.length < 60) a.parts.push(p);
    for (const p of patches) if (p.sc === b) p.sc = a;
    for (let k = 0; k < 3; k++) { a.A[k] = Math.min(a.A[k], b.A[k]); a.A[k + 3] = Math.max(a.A[k + 3], b.A[k + 3]); }
  }
  function heal(sc) {
    for (const b of sc.add) delBox(b);
    for (const b of sc.off) { b.off = false; b.holes = 0; }
    for (const [L, k, B] of sc.hid) setEntry(B, L, k, true);
    patches = patches.filter(p => p.sc !== sc); rebuild();
    const i = scars.indexOf(sc); if (i >= 0) scars.splice(i, 1);
  }
  // cada frame: a los 8 s sale el aviso holográfico; a los 10 s, si el coche no está encima ni dentro, se rebobina (0,6 s) y vuelve
  function update(t, S, extra = []) {
    const back = []; let ng = 0;
    for (const p of extra) { if (ng >= GMAX) break; _v.set(p.x, p.y, p.z); if (p.q) _q.set(p.q[0], p.q[1], p.q[2], p.q[3]); else _q.setFromAxisAngle(_up, p.ry || 0); gh.setMatrixAt(ng++, _m.compose(_v, _q, _s.set(p.w + .12, p.h + .12, p.d + .12))); }
    for (let i = scars.length - 1; i >= 0; i--) {
      const s = scars[i], a = s.A, age = t - s.t;
      if (s.asm) { if (t - s.asm >= .6) { back.push(a.slice()); heal(s); } continue; }
      if (age < 8) continue;
      for (const p of s.parts) { if (ng >= GMAX) break; _v.set(p.x, p.y, p.z); if (p.q) _q.set(p.q[0], p.q[1], p.q[2], p.q[3]); else _q.setFromAxisAngle(_up, p.ry || 0); gh.setMatrixAt(ng++, _m.compose(_v, _q, _s.set(p.w + .12, p.h + .12, p.d + .12))); }
      if (age < 10) continue;
      if (S.x > a[0] - 2.5 && S.x < a[3] + 2.5 && S.z > a[2] - 2.5 && S.z < a[5] + 2.5 && S.y < a[4] + 3) continue;
      s.asm = t; D.sinkIn(a); D.assemble(s.parts.slice(0, 50), .6, a[1]);
    }
    gh.count = ng; if (ng) { gh.instanceMatrix.needsUpdate = true; GM.opacity = .38 + .2 * Math.sin(performance.now() / 70); }
    return back;
  }
  function restoreAll() { while (scars.length) heal(scars[scars.length - 1]); patches = []; rebuild(); gh.count = 0; }
  return { hit, update, restoreAll, get n() { return scars.length; } };
}
