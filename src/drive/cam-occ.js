// Drift Flip · Lo que se ve, para la cámara de la repetición.
// Las cajas de colisión no bastan para colocar una cámara lejos: los edificios lejos de la pista, las colinas, los árboles
// o el decorado de los circuitos no tienen colisión, pero tapan el coche igual. Aquí se sacan cajas (AABB) de la geometría
// que se dibuja: una por pieza en las mallas hechas de cajas fusionadas (bake y los lotes de boxes.js:
// 24 vértices cada una) y una por malla en las demás. Lo que se mueve (userData.dyn), lo transparente y los contornos de tinta no cuentan.
import * as THREE from 'three';
import { Grid, boxAABB } from '../core/grid.js';

// tamaño mínimo para tapar: lo bajo, lo fino (farolas, barandillas, cables) y lo plano (suelo, aceras, agua) no tapan.
// Lo pequeño o plano (bancos, toldos, letreros) no tapa el coche desde lejos, pero sí delante del objetivo: va en out.small
// MAX_SPAN: una caja de pieza más grande es un monte o un bloque entero. Una malla que no es de cajas (cinta de carretera,
// canal, velas, puente) daría una AABB maciza que no existe: si pasa de MAX_MESH se trocea en celdas de CELL metros con lo
// que hay de verdad en cada una (hasta VOX_MAX vértices; más es suelo o vegetación fusionada, que no se mira)
const MIN_TOP = 1, MIN_DY = .45, MIN_SPAN = 1.2, MIN_THIN = .25, MAX_SPAN = 300, MAX_MESH = 30, CELL = 2.5, VOX_MAX = 60000;
const _e = new THREE.Matrix4();

// AABB local de cada caja de una geometría (24 vértices por caja si está marcada como box24) o de la geometría entera
function localBoxes(g, cache) {
  let out = cache.get(g); if (out) return out;
  const pa = g.attributes.position; out = [];
  if (!pa) { cache.set(g, out); return out; }
  const P = pa.array, n = pa.count;
  const ids = g.userData.boxIds;   // trozo de un lote (boxes.js): comparte los vértices con los demás, solo cuentan sus cajas
  if (ids || (n >= 48 && n % 24 === 0 && g.index && g.index.count === n * 1.5)) {   // cajas fusionadas: 24 vértices cada una
    for (let i = 0, N = ids ? ids.length : n / 24; i < N; i++) {
      const k = (ids ? ids[i] : i) * 24;
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      for (let v = k; v < k + 24; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      out.push(x0, y0, z0, x1, y1, z1);
    }
  } else { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (isFinite(b.min.x)) out.push(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z); out.mesh = true; }
  cache.set(g, out); return out;
}
// caja local → caja del mundo (centro transformado, semiejes por |M|) y, si tapa, a la lista
function push(L, i, M, out, max, dyn) {
  const e = M.elements, cx = (L[i] + L[i + 3]) / 2, cy = (L[i + 1] + L[i + 4]) / 2, cz = (L[i + 2] + L[i + 5]) / 2, ex = (L[i + 3] - L[i]) / 2, ey = (L[i + 4] - L[i + 1]) / 2, ez = (L[i + 5] - L[i + 2]) / 2;
  const hw = Math.abs(e[0]) * ex + Math.abs(e[4]) * ey + Math.abs(e[8]) * ez, hh = Math.abs(e[1]) * ex + Math.abs(e[5]) * ey + Math.abs(e[9]) * ez, hd = Math.abs(e[2]) * ex + Math.abs(e[6]) * ey + Math.abs(e[10]) * ez;
  const y = e[1] * cx + e[5] * cy + e[9] * cz + e[13], top = y + hh, bot = y - hh;
  const span = Math.max(hw, hd) * 2, thin = Math.min(hw, hd) * 2, dy = hh * 2;
  if (span > max || top < .5) return;
  const small = dyn || top < MIN_TOP || dy < MIN_DY || span < MIN_SPAN || (thin < MIN_THIN && !(span > 2.5 && dy > 2));   // un cartel o una valla publicitaria es fino, pero tapa
  if (small && (span + thin + dy - Math.max(span, dy) - Math.min(thin, dy) < .3)) return;   // la medida de en medio: un poste o un cable no cuentan
  const b = { x: e[0] * cx + e[4] * cy + e[8] * cz + e[12], z: e[2] * cx + e[6] * cy + e[10] * cz + e[14], hw, hd, h: top, floor: false, occ: true };
  if (bot > .3) b.y0 = bot;
  (small ? out.small : out).push(b);
}
// malla grande que no es de cajas → celdas de CELL m (con un grosor mínimo: una superficie también tapa)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
function voxel(o, out) {
  const g = o.geometry, P = g.attributes.position, I = g.index, M = o.matrixWorld, cells = new Map(), n = I ? I.count : P.count;
  for (let t = 0; t < n; t += 3) {
    _a.fromBufferAttribute(P, I ? I.getX(t) : t).applyMatrix4(M); _b.fromBufferAttribute(P, I ? I.getX(t + 1) : t + 1).applyMatrix4(M); _c.fromBufferAttribute(P, I ? I.getX(t + 2) : t + 2).applyMatrix4(M);
    const L = Math.max(_a.distanceTo(_b), _b.distanceTo(_c), _c.distanceTo(_a)), k = Math.min(40, Math.ceil(L / (CELL * .5)) || 1);
    for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) {
      const u = i / k, v = j / k, w = 1 - u - v, x = _a.x * w + _b.x * u + _c.x * v, y = _a.y * w + _b.y * u + _c.y * v, z = _a.z * w + _b.z * u + _c.z * v;
      const key = Math.floor(x / CELL) + ',' + Math.floor(y / CELL) + ',' + Math.floor(z / CELL);
      let c = cells.get(key); if (!c) cells.set(key, c = [x, y, z, x, y, z]);
      if (x < c[0]) c[0] = x; if (y < c[1]) c[1] = y; if (z < c[2]) c[2] = z; if (x > c[3]) c[3] = x; if (y > c[4]) c[4] = y; if (z > c[5]) c[5] = z;
    }
  }
  for (const c of cells.values()) {
    const hw = Math.max((c[3] - c[0]) / 2, .15), hh = Math.max((c[4] - c[1]) / 2, .15), hd = Math.max((c[5] - c[2]) / 2, .15), y = (c[1] + c[4]) / 2;
    if (y + hh < MIN_TOP || Math.max(hw, hd) * 2 < MIN_SPAN * .5) continue;
    const b = { x: (c[0] + c[3]) / 2, z: (c[2] + c[5]) / 2, hw, hd, h: y + hh, floor: false, occ: true };
    if (y - hh > .3) b.y0 = y - hh;
    out.push(b);
  }
}
const occMat = m => m && !(m.transparent && (m.opacity < .7 || m.depthWrite === false)) && m.side !== THREE.BackSide && m.visible !== false;

// Recorre root (ya horneado) y devuelve las cajas de lo que se ve (y en .small, lo pequeño o plano)
export function occScan(root) { const g = occSteps(root); for (;;) { const r = g.next(); if (r.done) return r.value; } }
// lo mismo a trozos (uno por malla), para repartirlo entre fotogramas y no dar un tirón
export function* occSteps(root) {
  const out = []; out.small = []; out.movers = [];
  root.updateMatrixWorld(true);
  const cache = new Map(), M = new THREE.Matrix4();
  // dyn: dentro de algo que se mueve (público, barcos, rivales): no veta planos (no estará donde ahora), pero la cámara no se pega
  const visit = function* (o, dyn) {
    if ((!o.visible && !o.userData.at) || o.userData.noOcc) return;   // at: lote escondido solo por estar lejos ahora
    dyn = !o.userData.still && (dyn || !!o.userData.dyn);   // still: grupo que no se fusiona (dyn) pero está quieto, como el aeropuerto entero
    if (o.isMesh || o.isInstancedMesh) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (occMat(m)) {
        const L = localBoxes(o.geometry, cache); if (dyn) mover(o, L, out.movers);
        const max = L.mesh ? MAX_MESH : MAX_SPAN;
        if (L.mesh && !o.isInstancedMesh && L.length && Math.max(L[3] - L[0], L[5] - L[2]) > MAX_MESH) { if (!dyn && o.geometry.attributes.position.count <= VOX_MAX) voxel(o, out); }
        else if (o.isInstancedMesh) {
          for (let k = 0, N = o.userData.sizes ? o.userData.sizes.length : o.count; k < N; k++) { o.getMatrixAt(k, _e); M.multiplyMatrices(o.matrixWorld, _e); for (let i = 0; i < L.length; i += 6) push(L, i, M, out, max, dyn); }
        } else for (let i = 0; i < L.length; i += 6) push(L, i, o.matrixWorld, out, max, dyn);
      }
    }
    if (o.isMesh) yield;
    for (const c of o.children) yield* visit(c, dyn);
  };
  for (const c of root.children) yield* visit(c, false);   // la raíz puede estar escondida (el circuito, hasta que se entra en él)
  return out;
}
// Lo grande que se mueve (aviones, camiones, trenes: cajas de más de 5 m). Se apunta la pieza y su caja; dónde está, lo dice moversAt en cada fotograma
function mover(o, L, out) {
  const e = o.matrixWorld.elements, sc = Math.hypot(e[0], e[1], e[2]), n = o.isInstancedMesh ? o.count : 1;
  if (n > 64) return;   // público, equipaje, espuma
  for (let i = 0; i < L.length; i += 6) {
    const d = [L[i + 3] - L[i], L[i + 4] - L[i + 1], L[i + 5] - L[i + 2]].map(v => v * sc).sort((a, b) => a - b);
    if (d[2] > 5 && d[2] < 90 && d[1] > 1.2) for (let k = 0; k < n; k++) out.push({ o, k, L, i });
  }
}
// las que están ahora a menos de r m de (x, z), como cajas
export function moversAt(list, x, z, r) {
  const out = []; out.small = []; let last = null, M = null;
  for (const m of list) {
    if (m.o !== last) { last = m.o; m.o.updateWorldMatrix(true, false); }
    if (!m.o.visible) continue;
    M = m.o.matrixWorld; if (m.o.isInstancedMesh) { m.o.getMatrixAt(m.k, _e); M = _mm.multiplyMatrices(M, _e); }
    const e = M.elements; if (Math.abs(e[12] - x) > r || Math.abs(e[14] - z) > r) { if (m.o.isInstancedMesh || Math.abs(e[12]) + Math.abs(e[14]) > 1) continue; }
    push(m.L, m.i, M, out, MAX_SPAN, false);
  }
  return out;
}
const _mm = new THREE.Matrix4();
// Rompibles (árboles, bancos, quioscos: makeBrkApi): sus mallas comparten los vértices de todo el mapa, así que sus cajas salen de
// la lista. Cada una sabe de qué objeto es (brk): roto ya no tapa
export function occBrk(out, bk) {
  const M = new THREE.Matrix4(), L = [0, 0, 0, 0, 0, 0];
  for (const o of bk.list) {
    const a = out.length, b = out.small.length;
    for (const p of bk.parts(o)) { L[0] = -(L[3] = p.w / 2); L[1] = -(L[4] = p.h / 2); L[2] = -(L[5] = p.d / 2); push(L, 0, M.makeRotationY(p.ry).setPosition(p.x, p.y, p.z), out, MAX_SPAN, false); }
    for (let i = a; i < out.length; i++) out[i].brk = o;
    for (let i = b; i < out.small.length; i++) out.small[i].brk = o;
  }
  return out;
}
// rejilla de consulta (rectángulos) para una lista de occScan
export const occGrid = list => { const g = new Grid(list, boxAABB, 16, 0); g.reindex(); g.small = new Grid(list.small || [], boxAABB, 8, 0); g.small.reindex(); g.movers = list.movers || []; return g; };
