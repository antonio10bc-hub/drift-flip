// Drift Flip · Cajas fusionadas: el único sitio donde se convierte una lista de cajas en geometría. Lo usan los tres lotes del juego
// (Batch de map-kit.js para ciudad y aeropuerto, batchGeo de race.js para los circuitos y Bat de deco/kit.js para el decorado).
// · boxGeo: 24 vértices por caja, normales y colores en bytes (20 bytes por vértice en vez de 36).
// · settle: separa unos centímetros las caras coplanarias de distinto color, que parpadeaban al alejarse. Solo cambia el dibujo.
// · boxMeshes: reparte el lote en trozos por zona que comparten los mismos vértices. Cada trozo se recorta por cámara y, de lejos, no
//   dibuja las cajas que ocuparían menos de un píxel: así el coste depende de lo que se ve y no del tamaño del mapa.
// Una caja es [w, h, d, color, x, y, z, ry, …]; en los lotes con inclinación (tilt), [8] y [9] son rx y rz.
import * as THREE from 'three';
import { floorMat, paintOnce, FLOOR_ORDER } from '../render/floor.js';

const BASE = new THREE.BoxGeometry(1, 1, 1), BP = BASE.attributes.position.array, BN = BASE.attributes.normal.array, BI = BASE.index.array;
const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3();
const TOP = 12, BOTTOM = 18;   // primer índice de la cara de arriba y de la de abajo en BoxGeometry (6 por cara)

// lines: líneas del render (lo pone render.js) · px: tamaño mínimo en píxeles para dibujar una caja (sube en calidad baja)
export const LOD = { lines: 720, px: .7 };

export function boxGeo(list, color = true, tilt = false) {
  const panes = color && list.some(e => e.pane), n = list.length, pos = new Float32Array(n * 72), nor = new Int8Array(n * 96), col = color ? new Uint8Array(n * 96) : null, idx = new Uint32Array(n * 36);
  for (let k = 0; k < n; k++) {
    const e = list[k], w = e[0], h = e[1], d = e[2], c = e[3], x = e[4], y = e[5], z = e[6], ry = e[7] || 0, tl = tilt && (e[8] || e[9]);
    const cs = ry ? Math.cos(ry) : 1, sn = ry ? Math.sin(ry) : 0;
    if (tl) { _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(e[8] || 0, ry, e[9] || 0, 'YXZ')), _s.set(w, h, d)); _n.getNormalMatrix(_m); }
    for (let v = 0; v < 24; v++) {
      const p = k * 72 + v * 3, q = k * 96 + v * 4, bx = BP[v * 3], by = BP[v * 3 + 1], bz = BP[v * 3 + 2], nx = BN[v * 3], ny = BN[v * 3 + 1], nz = BN[v * 3 + 2];
      if (tl) {
        _v.set(bx, by, bz).applyMatrix4(_m); pos[p] = _v.x; pos[p + 1] = _v.y; pos[p + 2] = _v.z;
        _v.set(nx, ny, nz).applyMatrix3(_n).normalize(); nor[q] = Math.round(_v.x * 127); nor[q + 1] = Math.round(_v.y * 127); nor[q + 2] = Math.round(_v.z * 127);
      } else {
        const lx = bx * w, lz = bz * d;
        pos[p] = x + lx * cs + lz * sn; pos[p + 1] = y + by * h; pos[p + 2] = z - lx * sn + lz * cs;
        nor[q] = Math.round((nx * cs + nz * sn) * 127); nor[q + 1] = ny * 127; nor[q + 2] = Math.round((nz * cs - nx * sn) * 127);
      }
      if (col) { col[q] = c >> 16 & 255; col[q + 1] = c >> 8 & 255; col[q + 2] = c & 255; col[q + 3] = 255; }
    }
    if (e.pane) for (let v = 0; v < 24; v++) {   // cristal (src/render/glass.js): paños y alto en el alfa del color, y posición a lo ancho de la cara en el 4.º byte de la normal
      const q = k * 96 + v * 4, side = BN[v * 3] !== 0, up = BP[v * 3 + 1] > 0, L = side ? d : w;
      nor[q + 3] = Math.round((side ? BP[v * 3 + 2] : BP[v * 3]) * 200 * Math.min(1.27, L / Math.max(.1, L - e.pane[2])));
      col[q + 3] = up ? 128 + Math.min(126, Math.round(h * 12)) : Math.max(1, Math.min(126, e.pane[side ? 1 : 0]));
    }
    for (let i = 0; i < 36; i++) idx[k * 36 + i] = BI[i] + k * 24;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
  if (panes) g.setAttribute('aPane', g.attributes.normal);   // los mismos bytes, con el 4.º a la vista
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g;
}

// capa de suelo: placa fina a ras de suelo (césped, aceras, rayas). Van apiladas a milímetros unas de otras
const isLayer = e => e[1] <= .1 && e[5] + e[1] / 2 <= .07 && e[5] - e[1] / 2 >= -.1;
const tilted = e => e.length > 9 && !!(e[8] || e[9]);
const mid3 = (a, b, c) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));

// ---------- caras coplanarias ----------
// La profundidad tiene ~2 mm de precisión a 100 m y ~2 cm a 300 m: dos caras de distinto color más juntas que eso parpadean. De la caja más
// grande a la más pequeña, cada una mira las que ya están puestas: la cara que asoma se queda delante, la hundida detrás y, si estaban
// en el mismo plano, gana la pequeña (el detalle va sobre lo grande). Las capas de suelo no entran: se ordenan al dibujarlas (floorMesh).
const GAP = .028, CS = 8;
export function settle(...lists) {
  const all = []; for (const L of lists) for (const e of L) if (!isLayer(e) && !tilted(e)) all.push(e);
  const n = all.length, bb = new Float64Array(n * 6), kind = new Uint8Array(n), vol = new Float64Array(n), ord = new Uint32Array(n);   // kind: 0 girada · 1 recta · 2 recta con w y d cambiados
  for (let i = 0; i < n; i++) {
    const [w, h, d, , x, y, z, ry = 0] = all[i], cs = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)), hx = (cs * w + sn * d) / 2, hz = (sn * w + cs * d) / 2;
    bb.set([x - hx, y - h / 2, z - hz, x + hx, y + h / 2, z + hz], i * 6); kind[i] = sn < 1e-3 ? 1 : cs < 1e-3 ? 2 : 0; vol[i] = w * h * d; ord[i] = i;
  }
  ord.sort((a, b) => vol[b] - vol[a] || a - b);
  const cells = new Map(), near = [], seen = new Uint32Array(n); let moved = 0, stamp = 0;
  for (const i of ord) {
    const o = i * 6, c = all[i][3]; near.length = 0; stamp++;
    const x0 = Math.floor(bb[o] / CS), y0 = Math.floor(bb[o + 1] / CS), z0 = Math.floor(bb[o + 2] / CS), x1 = Math.floor(bb[o + 3] / CS), y1 = Math.floor(bb[o + 4] / CS), z1 = Math.floor(bb[o + 5] / CS);
    for (let X = x0; X <= x1; X++) for (let Y = y0; Y <= y1; Y++) for (let Z = z0; Z <= z1; Z++) {
      const key = ((X + 512) * 1024 + (Z + 512)) * 256 + Y + 16, L = cells.get(key);
      if (!L) { cells.set(key, [i]); continue; }
      for (const j of L) if (seen[j] !== stamp) { seen[j] = stamp; if (all[j][3] !== c) near.push(j * 6); }
      L.push(i);
    }
    let hit = false;
    for (let f = 0; f < 6; f++) {   // 0-2: caras hacia menos · 3-5: hacia más
      const ax = f % 3, sg = f < 3 ? -1 : 1; if (f === 1 || (ax !== 1 && !kind[i])) continue;   // por debajo no se mira nunca
      const u = (ax + 1) % 3, w = (ax + 2) % 3; let v = bb[o + f];
      for (let pass = 0; pass < 3; pass++) {
        let ch = false;
        for (const p of near) {
          if (ax !== 1 && !kind[p / 6]) continue;
          const dl = (v - bb[p + f]) * sg; if (Math.abs(dl) >= GAP - 1e-6) continue;
          if (Math.min(bb[o + 3 + u], bb[p + 3 + u]) - Math.max(bb[o + u], bb[p + u]) < .03 || Math.min(bb[o + 3 + w], bb[p + 3 + w]) - Math.max(bb[o + w], bb[p + w]) < .03) continue;
          v = bb[p + f] + sg * (dl > -.0015 ? GAP : -GAP); ch = true;
        }
        if (!ch) break;
      }
      if (v !== bb[o + f] && (f < 3 ? bb[o + f + 3] - v : v - bb[o + f - 3]) > .01) { bb[o + f] = v; hit = true; }
    }
    if (hit) {
      const e = all[i], sx = bb[o + 3] - bb[o], sy = bb[o + 4] - bb[o + 1], sz = bb[o + 5] - bb[o + 2]; moved++;
      if (kind[i]) { e[0] = kind[i] === 1 ? sx : sz; e[2] = kind[i] === 1 ? sz : sx; e[4] = (bb[o] + bb[o + 3]) / 2; e[6] = (bb[o + 2] + bb[o + 5]) / 2; }
      e[1] = sy; e[5] = (bb[o + 1] + bb[o + 4]) / 2;
    }
  }
  return moved;
}

// ---------- mallas por zona ----------
// Cada trozo es una llamada de dibujo, que cuesta más que unos miles de triángulos de sobra. Por eso no se reparte en una cuadrícula fija (donde hay
// poco salen decenas de trozos de cuatro cajas), sino partiendo por la mitad mientras cada mitad se quede con al menos "min" triángulos.
const MIN_TRIS = 9000;
// ids: índices · xz(k): dónde está cada uno · tris(k): lo que pesa · devuelve listas de índices
export function clusters(ids, xz, tris, { cell = 120, min = MIN_TRIS } = {}) {
  const out = [], X = new Map(ids.map(k => [k, xz(k)]));
  const cut = L => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, t = 0;
    for (const k of L) { const [x, z] = X.get(k); if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; t += tris(k); }
    const ax = x1 - x0 > z1 - z0 ? 0 : 1, span = Math.max(x1 - x0, z1 - z0);
    if (L.length < 2 || t < min * 2 || span <= cell) { out.push(L); return; }
    const S = [...L].sort((a, b) => X.get(a)[ax] - X.get(b)[ax] || a - b); let q = 0, i = 0; while (q < t / 2 && i < S.length - 1) q += tris(S[i++]);
    cut(S.slice(0, i)); cut(S.slice(i));
  };
  if (ids.length) cut(ids); return out;
}
const _c = new THREE.Vector3();
// tamaño (en metros) que ocupa LOD.px píxeles en el punto más cercano de la esfera s de la malla o; 0 si la cámara está dentro o es plana
function minSize(o, s, camera) {
  if (!camera.isPerspectiveCamera) return 0;
  const M = o.matrixWorld, d = _c.copy(s.center).applyMatrix4(M).distanceTo(_v.setFromMatrixPosition(camera.matrixWorld)) - s.radius * M.getMaxScaleOnAxis();
  return d > 0 ? LOD.px * d / (Math.abs(camera.projectionMatrix.elements[5]) * LOD.lines / 2) : 0;
}
const firstBelow = (L, min) => { let a = 0, b = L.length; while (a < b) { const m = (a + b) >> 1; if (L[m] >= min) a = m + 1; else b = m; } return a; };   // L va de mayor a menor
// cuántas cajas se dibujan: van de mayor a menor, así que basta con recortar el final
function lodRange(r, scene, camera) {
  const g = this.geometry, u = g.userData; let min = minSize(this, this.boundingSphere || g.boundingSphere, camera);
  if (!min) { g.setDrawRange(0, Infinity); return; }
  min /= this.userData.k || 1;
  if (u.hull && min > .14) { g.setDrawRange(0, -1); return; }   // el contorno (4,5 cm) ya no llega ni a un cuarto de píxel
  g.setDrawRange(0, u.ends[firstBelow(u.sizes, u.hull ? min + .09 : min)] || -1);   // -1: nada que dibujar, ni la llamada (con 0 se hacía igual)
}
// geo: boxGeo(list) · hull: es un lote de contornos · cell: lado de la zona en metros
export function boxMeshes(geo, list, mat, { hull = false, cell = 120, layers = false, lod = true } = {}) {
  const floor = [], out = [];
  const big = [], rest = [];
  list.forEach((e, k) => { (layers && isLayer(e) ? floor : Math.max(e[0], e[2]) > cell ? big : rest).push(k); });
  const cells = clusters(rest, k => [list[k][4], list[k][6]], () => 12, { cell }); if (big.length) cells.push(big);
  const share = (ids, idx) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.userData.boxIds = ids; return g; };
  if (floor.length) out.push(floorMesh(share, floor, list, mat));
  for (const ids of cells) {
    const size = k => mid3(list[k][0], list[k][1], list[k][2]); ids.sort((a, b) => size(b) - size(a) || a - b);
    const idx = new Uint32Array(ids.length * 36), ends = new Uint32Array(ids.length + 1), box = new THREE.Box3(); let q = 0;
    ids.forEach((k, i) => {
      const e = list[k], r = Math.hypot(e[0], e[2]) / 2, tl = tilted(e), rh = tl ? Math.hypot(r, e[1] / 2) : e[1] / 2, rr = tl ? rh : r;
      box.expandByPoint(_c.set(e[4] - rr, e[5] - rh, e[6] - rr)); box.expandByPoint(_c.set(e[4] + rr, e[5] + rh, e[6] + rr));
      const under = !tl && Math.abs(e[5] - e[1] / 2) < .06;   // apoyada en el suelo: la cara de abajo no se ve nunca
      for (let j = 0; j < 36; j++) if (!under || j < BOTTOM || j >= BOTTOM + 6) idx[q++] = BI[j] + k * 24;
      ends[i + 1] = q;
    });
    const g = share(ids, idx.slice(0, q)); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, mat);
    if (lod) { g.userData.sizes = Float32Array.from(ids, size); g.userData.ends = ends; g.userData.hull = hull; m.onBeforeRender = lodRange; }
    out.push(m);
  }
  return out;
}
// Capas de suelo: solo la cara de arriba, de la más alta a la más baja y después de los edificios. No se comparan entre sí por profundidad
// (parpadeaban: hay menos de 6 mm entre una y otra), sino que cada píxel es de la primera que llega (paintOnce, floor.js). El desplazamiento las
// deja un pelo por detrás de lo que se apoya en ellas (rayas, marcas de rueda, sombras).
const layerMats = new Map(); let floors = 0;
export function layerMat(mat) {
  let m = layerMats.get(mat);
  if (!m) { layerMats.set(mat, m = paintOnce(floorMat(mat.clone()))); m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 4; }
  return m;
}
function floorMesh(share, ids, list, mat) {
  const top = k => list[k][5] + list[k][1] / 2; ids.sort((a, b) => top(b) - top(a) || b - a);
  const idx = new Uint32Array(ids.length * 6), box = new THREE.Box3();
  ids.forEach((k, i) => { const e = list[k], r = Math.hypot(e[0], e[2]) / 2; box.expandByPoint(_c.set(e[4] - r, 0, e[6] - r)); box.expandByPoint(_c.set(e[4] + r, top(k), e[6] + r)); for (let j = 0; j < 6; j++) idx[i * 6 + j] = BI[TOP + j] + k * 24; });
  const g = share(ids, idx); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  const m = new THREE.Mesh(g, layerMat(mat)); m.renderOrder = FLOOR_ORDER - ++floors * 1e-4; m.userData.layer = true;   // donde se pisan dos mapas manda el último en montarse
  return m;
}

// ---------- piezas repetidas (InstancedMesh) por zona ----------
// at(k, M, C) pone la matriz de la copia k en M y su color en C (tint: hay color por copia). Cada zona se recorta por cámara. Con lod 'copias'
// (cajas sueltas de tamaños muy distintos: el horizonte) de lejos no se dibujan las copias de menos de un píxel; con 'cajas' (una pieza de
// varias cajas hecha con sizedGeo) lo que se quita son las cajas pequeñas de la pieza.
const _M = new THREE.Matrix4(), _C = new THREE.Color();
export function instancedZones(n, at, geo, mat, { cell = 260, tint = true, lod = 'copias' } = {}) {
  const size = new Float32Array(n), xz = [], out = [];
  for (let k = 0; k < n; k++) {
    at(k, _M, _C); const e = _M.elements; xz.push([e[12], e[14]]);
    size[k] = mid3(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
  }
  for (const L of clusters(xz.map((_, k) => k), k => xz[k], () => geo.index.count / 3, { cell })) {
    L.sort((a, b) => size[b] - size[a] || a - b);
    const im = new THREE.InstancedMesh(geo, mat, L.length);
    L.forEach((k, i) => { at(k, _M, _C); im.setMatrixAt(i, _M); if (tint) im.setColorAt(i, _C); });
    im.computeBoundingSphere(); im.computeBoundingBox();
    if (lod === 'copias') { im.userData.sizes = Float32Array.from(L, k => size[k]); im.onBeforeRender = lodCount; }
    else { im.userData.k = size[L[0]]; im.onBeforeRender = lodRange; }
    out.push(im);
  }
  return out;
}
function lodCount(r, scene, camera) {
  const L = this.userData.sizes, min = minSize(this, this.boundingSphere, camera); this.count = min > 0 ? Math.max(1, firstBelow(L, min)) : L.length;
}
// geometría de una pieza con sus cajas de mayor a menor, para dibujar solo las que se notan
export function sizedGeo(list, color = true, hull = false) {
  const L = [...list].sort((a, b) => mid3(b[0], b[1], b[2]) - mid3(a[0], a[1], a[2])), g = boxGeo(L, color, true);
  g.userData.sizes = Float32Array.from(L, e => mid3(e[0], e[1], e[2])); g.userData.ends = Uint32Array.from({ length: L.length + 1 }, (_, i) => i * 36); g.userData.hull = hull; return g;
}
