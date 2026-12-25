// Fusión de piezas estáticas: junta las cajas sueltas (part() de game.js, módulos del coche...) en pocas mallas con color
// por vértice, una por material equivalente (y por zona del mapa, para que el recorte por cámara siga funcionando).
// Así miles de mallas pasan a decenas de llamadas de dibujo y Three.js deja de recorrer/ordenar miles de objetos por frame.
import * as THREE from 'three';
import { clusters } from './boxes.js';

const MATS = new Map();   // material fusionado por "clase" (tipo, niebla, cara, transparencia, gradiente): compartido entre todas las fusiones
// kind: 'rig' para las mallas con huesos (rig.js): un material que se alterna entre mallas con y sin huesos se recompila en cada cambio
export function mergedMat(m, kind = '') {
  if (m.userData.merged) return m.userData.merged;   // acabados especiales del coche (finishes.js): traen ya su material de fusión
  const toon = m.isMeshToonMaterial;
  const k = [kind, toon ? 't' : 'b', m.fog, m.side, m.transparent, m.opacity, m.depthWrite, toon && m.gradientMap ? m.gradientMap.uuid : '', m.blending].join('|');
  let o = MATS.get(k);
  if (!o) {
    const p = { color: 0xffffff, vertexColors: true, fog: m.fog, side: m.side, transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite, blending: m.blending };
    MATS.set(k, o = toon ? new THREE.MeshToonMaterial({ ...p, gradientMap: m.gradientMap }) : new THREE.MeshBasicMaterial(p));
  }
  return o;
}
// solo materiales lisos (sin textura, sin desplazamiento de polígono): el color pasa al vértice sin cambiar el aspecto
export const plain = m => (m.isMeshToonMaterial || m.isMeshBasicMaterial) && !m.map && !m.polygonOffset && !m.alphaMap;
const bakeable = m => plain(m) && !m.vertexColors;

const _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _c = new THREE.Color();
function mergeList(list, toLocal) {   // list: mallas con matrixWorld al día → BufferGeometry en el espacio de toLocal
  let nv = 0, ni = 0;
  for (const o of list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), col = new Uint8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const M = new THREE.Matrix4();
  let v0 = 0, i0 = 0;
  for (const o of list) {
    const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, n = P.count;
    M.multiplyMatrices(toLocal, o.matrixWorld); _n.getNormalMatrix(M); _c.copy(o.material.color);
    for (let i = 0; i < n; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(M); pos[(v0 + i) * 3] = _v.x; pos[(v0 + i) * 3 + 1] = _v.y; pos[(v0 + i) * 3 + 2] = _v.z;
      _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); const q = (v0 + i) * 4; nor[q] = Math.round(_v.x * 127); nor[q + 1] = Math.round(_v.y * 127); nor[q + 2] = Math.round(_v.z * 127);
      col[q] = Math.round(_c.r * 255); col[q + 1] = Math.round(_c.g * 255); col[q + 2] = Math.round(_c.b * 255); col[q + 3] = 255;
    }
    if (g.index) { const I = g.index.array; for (let k = 0; k < I.length; k++) idx[i0 + k] = I[k] + v0; i0 += I.length; }
    else { for (let k = 0; k < n; k++) idx[i0 + k] = v0 + k; i0 += n; }
    v0 += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); out.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere(); return out;
}

// reparte mallas en zonas de al menos "chunk" metros y unos miles de triángulos (0 = todas juntas)
const trisOf = o => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
const zoned = (list, chunk) => !chunk ? [list] : clusters(list.map((_, i) => i), i => { const o = list[i]; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); _v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); return [_v.x, _v.z]; }, i => trisOf(list[i]), { cell: chunk, min: 4000 }).map(L => L.map(i => list[i]));

// Fusiona las mallas estáticas bajo root (en su espacio local). Se salta subárboles con userData.dyn (cosas que se mueven,
// se esconden o cambian de color) y mallas no fusionables (texturas, instancias, ya fusionadas...).
// opt.geo: solo fusiona mallas con esa geometría (p. ej. la caja compartida) · opt.chunk: tamaño de zona en metros (0 = una sola)
// Devuelve las mallas nuevas (ya añadidas a root) para poder liberarlas después.
export function bake(root, { geo = null, chunk = 0 } = {}) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map(), taken = [];
  const visit = o => {
    if (o.userData.dyn || !o.visible) return;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && (!geo || o.geometry === geo) && bakeable(o.material) && o.geometry.attributes.normal) {
      const m = mergedMat(o.material);
      let L = groups.get(m); if (!L) groups.set(m, L = { m, list: [] }); L.list.push(o); taken.push(o);
    }
    for (const c of o.children) visit(c);
  };
  for (const c of root.children) visit(c);
  const made = [];
  for (const { m, list } of groups.values()) for (const part of zoned(list, chunk)) { const mesh = new THREE.Mesh(mergeList(part, inv), m); mesh.userData.baked = true; made.push(mesh); }
  const left = new Set(); for (const o of taken) { left.add(o.parent); o.removeFromParent(); }
  // grupos que se han quedado vacíos: fuera (Three.js también recorre los grupos cada frame)
  const prune = o => { if (o.userData.dyn) return; for (const c of [...o.children]) prune(c); if (o !== root && o.type === 'Group' && o.children.length === 0) o.removeFromParent(); };
  prune(root);
  // si la raíz se mueve (dyn), lo de arriba no entra: aquí caen al menos los grupos que ha vaciado la propia fusión
  for (let o of left) while (o !== root && o?.type === 'Group' && !o.children.length && !o.userData.dyn && o.parent) { const p = o.parent; o.removeFromParent(); o = p; }
  for (const mesh of made) root.add(mesh);
  return made;
}
// Junta entre sí las mallas ya fusionadas que cuelgan directamente de root: cada parte del mapa se fusiona por su cuenta y, sumadas, dejaban
// decenas de mallas de cuatro cajas con el mismo material. Se llama una vez, con el mapa entero ya puesto.
export function rebake(root, chunk = 160) {
  const by = new Map(), still = o => o.userData.baked && !o.userData.dyn && !o.children.length && o.visible && o.matrix.equals(new THREE.Matrix4()) && o.geometry.index && o.geometry.attributes.color?.itemSize === 4;
  for (const o of root.children) { if (o.isMesh) o.updateMatrix(); if (!still(o)) continue; const k = o.material.uuid + o.renderOrder; let L = by.get(k); if (!L) by.set(k, L = []); L.push(o); }
  for (const L of by.values()) for (const part of zoned(L, chunk)) {
    if (part.length < 2) continue;
    const G = part.map(o => o.geometry), g = new THREE.BufferGeometry(), sum = f => G.reduce((n, q) => n + f(q), 0), nv = sum(q => q.attributes.position.count);
    for (const [k, T, w, nrm] of [['position', Float32Array, 3, false], ['normal', Int8Array, 4, true], ['color', Uint8Array, 4, true]]) { const a = new T(nv * w); let n = 0; for (const q of G) { a.set(q.attributes[k].array, n); n += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, w, nrm)); }
    const idx = nv > 65535 ? new Uint32Array(sum(q => q.index.count)) : new Uint16Array(sum(q => q.index.count)); let v = 0, i = 0;
    for (const q of G) { for (const x of q.index.array) idx[i++] = x + v; v += q.attributes.position.count; }
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, part[0].material); m.renderOrder = part[0].renderOrder; Object.assign(m.userData, part[0].userData); root.add(m);
    for (const o of part) { o.removeFromParent(); o.geometry.dispose(); }
  }
}
export const disposeBaked = list => { for (const m of list) { m.removeFromParent(); m.geometry.dispose(); } };
