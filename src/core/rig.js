// Drift Flip · Conjuntos móviles en pocas mallas. bake() no puede fusionar lo que se mueve; esto sí: junta todas las piezas de uno o varios
// objetos (coches aparcados, tráfico, el bicho, las gaviotas…) en una malla por material y deja sus grupos como «huesos», que siguen
// moviéndose igual que antes desde el código del juego. 25 coches de 28 mallas pasan de 700 llamadas de dibujo a unas pocas.
// Reglas: se mueve el grupo, no la malla suelta · esconder un grupo raíz o un hueso (visible = false) lo sigue escondiendo · las mallas
// escondidas al montar, con userData.noRig, instanciadas o los sprites se quedan como estaban.
import * as THREE from 'three';
import { plain, mergedMat } from './bake.js';
import { boneBox } from '../render/still.js';

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), _v = new THREE.Vector3(), _n = new THREE.Matrix3(), _c = new THREE.Color(), _s = new THREE.Sphere(), _M = new THREE.Matrix4();
class RigSkeleton extends THREE.Skeleton {
  constructor(joints, roots) { super(joints, joints.map(() => new THREE.Matrix4())); this.roots = roots; }   // roots[i]: objeto raíz del hueso i
  update() {
    const { bones, roots, boneMatrices: B } = this; let moved = false;
    for (let i = 0, k = 0; i < bones.length; i++) { const e = (roots[i].visible && bones[i].visible ? bones[i].matrixWorld : ZERO).elements; for (let j = 0; j < 16; j++, k++) { const v = Math.fround(e[j]); if (B[k] !== v) { B[k] = v; moved = true; } } }
    if (moved && this.boneTexture) this.boneTexture.needsUpdate = true;   // parado, ni se sube a la tarjeta
  }
}
// roots: objetos móviles · parent: dónde se cuelgan las mallas (por defecto, el propio objeto si solo hay uno: así se recorta con él)
// rigid: solo se mueve la raíz (un coche aparcado); sus grupos de dentro desaparecen y queda un hueso por objeto
// margin: metros que pueden alejarse las piezas de donde están ahora sin dejar de verse (Infinity: siempre se dibuja)
export function rig(roots, { parent = roots.length === 1 ? roots[0] : null, margin = 1, rigid = false } = {}) {
  const _L = new THREE.Matrix4(), joints = [], jRoot = [], jOf = new Map(), groups = new Map(), gone = [];
  for (const root of roots) {
    root.updateWorldMatrix(true, true);
    const visit = o => {
      if (o !== root && !o.visible || o.userData.noRig) return;
      const m = o.material; if (o.isSprite && m.opacity === 0) { o.visible = false; return; }   // halos apagados: solo los enciende el coche del jugador, que no va aquí
      if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(m) && o.geometry.attributes.normal && o !== root) {
        const flat = !o.userData.dyn && plain(m), mat = flat ? mergedMat(m, 'rig') : m, key = mat.uuid + o.renderOrder;
        const J = rigid ? root : o.parent; let j = jOf.get(J); if (j === undefined) { jOf.set(J, j = joints.length); joints.push(J); jRoot.push(root); }
        let L = groups.get(key); if (!L) groups.set(key, L = { mat, order: o.renderOrder, list: [] }); L.list.push({ o, j, flat }); gone.push(o);
      }
      for (const c of o.children) visit(c);
    };
    visit(root);
  }
  if (!gone.length) return [];
  const skel = new RigSkeleton(joints, jRoot), out = [], inv = new THREE.Matrix4().copy(parent.matrixWorld).invert();
  for (const { mat, order, list } of groups.values()) {
    let nv = 0, ni = 0; for (const { o } of list) { const g = o.geometry; nv += g.attributes.position.count; ni += (g.index || g.attributes.position).count; }
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), ski = new Uint16Array(nv * 4), skw = new Uint8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const col = mat.vertexColors ? new Uint8Array(nv * 4) : null, uv = mat.map ? new Float32Array(nv * 2) : null, box = new THREE.Box3();
    let v0 = 0, i0 = 0;
    for (const { o, j, flat } of list) {
      const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, U = g.attributes.uv, n = P.count;
      o.updateMatrix(); if (rigid) _L.copy(joints[j].matrixWorld).invert().multiply(o.matrixWorld); else _L.copy(o.matrix); _n.getNormalMatrix(_L); _M.multiplyMatrices(inv, o.matrixWorld); _c.copy(flat ? o.material.color : _c.setHex(0xffffff));
      for (let i = 0; i < n; i++) {
        const v = v0 + i; _v.fromBufferAttribute(P, i); box.expandByPoint(_s.center.copy(_v).applyMatrix4(_M)); _v.applyMatrix4(_L); pos[v * 3] = _v.x; pos[v * 3 + 1] = _v.y; pos[v * 3 + 2] = _v.z;
        _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); nor[v * 4] = Math.round(_v.x * 127); nor[v * 4 + 1] = Math.round(_v.y * 127); nor[v * 4 + 2] = Math.round(_v.z * 127);
        if (col) { const own = C && o.material.vertexColors; col[v * 4] = Math.round(_c.r * (own ? C.getX(i) : 1) * 255); col[v * 4 + 1] = Math.round(_c.g * (own ? C.getY(i) : 1) * 255); col[v * 4 + 2] = Math.round(_c.b * (own ? C.getZ(i) : 1) * 255); col[v * 4 + 3] = 255; }
        if (uv && U) { uv[v * 2] = U.getX(i); uv[v * 2 + 1] = U.getY(i); }
        ski[v * 4] = j; skw[v * 4] = 255;
      }
      if (g.index) { const I = g.index.array; for (let k = 0; k < I.length; k++) idx[i0 + k] = I[k] + v0; i0 += I.length; } else { for (let k = 0; k < n; k++) idx[i0 + k] = v0 + k; i0 += n; }
      v0 += n;
    }
    const G = new THREE.BufferGeometry(), A = (k, a, s, norm) => G.setAttribute(k, new THREE.BufferAttribute(a, s, norm));
    A('position', pos, 3); A('normal', nor, 4, true); if (col) A('color', col, 4, true); if (uv) A('uv', uv, 2); A('skinIndex', ski, 4); A('skinWeight', skw, 4, true); G.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.SkinnedMesh(G, mat); m.bind(skel, new THREE.Matrix4()); m.renderOrder = order; m.userData.dyn = m.userData.rig = true;
    m.boundingBox = box; m.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); m.boundingSphere.radius += margin === Infinity ? 0 : margin; m.frustumCulled = margin !== Infinity;
    out.push(m);
  }
  for (const o of gone) o.removeFromParent();
  if (rigid) { const prune = o => { for (const c of [...o.children]) prune(c); if (o.type === 'Group' && !roots.includes(o) && !o.children.some(c => c.visible)) o.removeFromParent(); }; roots.forEach(prune); }
  for (const m of out) parent.add(m);
  for (const r of roots) r._bones = true;
  boneBox(roots.filter(r => r !== parent));   // lo que se queda en puro hueso sale del recorrido del dibujo
  return out;
}
