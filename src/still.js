// Drift Flip · Lo quieto no cuesta (DISENO.md §19). Cuatro ahorros en lo que Three.js repite en cada fotograma, sin cambiar ni un píxel:
// · updateStill: recorre la escena como updateMatrixWorld, pero solo rehace la matriz de lo que ha cambiado de sitio, giro, tamaño o padre,
//   y se salta lo escondido (menos los huesos, _bones: escondidos, siguen moviendo su malla).
// · boneBox: los grupos que solo hacen de hueso (rig.js) cuelgan de una caja escondida: siguen moviendo su malla y el dibujo no los recorre.
// · splitMats: un material que comparten una malla suelta, copias (InstancedMesh) y huesos cambia de sombreador en cada una, y Three.js lo
//   vuelve a buscar cada vez. Cada tipo recibe su gemelo, que lee el color y todo lo demás del original.
// · cullCopies: las copias que se mueven (carretillas, aviones, taxis…) se dibujaban siempre, aunque estuvieran detrás o a un kilómetro.
import * as THREE from 'three';

const plainUpdate = THREE.Object3D.prototype.updateMatrixWorld, skinUpdate = THREE.SkinnedMesh.prototype.updateMatrixWorld;
export function updateStill(o, force = false, all = false) {
  const skin = o.updateMatrixWorld === skinUpdate; if (!skin && o.updateMatrixWorld !== plainUpdate) { o.updateMatrixWorld(force); return; }   // cámaras y demás con su propia forma
  if (o.matrixAutoUpdate) {
    const p = o.position, q = o.quaternion, s = o.scale, c = o._still;
    if (!c || o._stillIn !== o.parent || c[0] !== p.x || c[1] !== p.y || c[2] !== p.z || c[3] !== q._x || c[4] !== q._y || c[5] !== q._z || c[6] !== q._w || c[7] !== s.x || c[8] !== s.y || c[9] !== s.z) {
      const n = c || (o._still = new Float64Array(10)); n[0] = p.x; n[1] = p.y; n[2] = p.z; n[3] = q._x; n[4] = q._y; n[5] = q._z; n[6] = q._w; n[7] = s.x; n[8] = s.y; n[9] = s.z; o._stillIn = o.parent;
      o.updateMatrix();
    }
  }
  if (o.matrixWorldNeedsUpdate || force) {
    if (o.parent === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    o.matrixWorldNeedsUpdate = false; force = true;
    if (skin && o.bindMode === 'attached') o.bindMatrixInverse.copy(o.matrixWorld).invert();
  }
  all ||= o._bones === true;
  const L = o.children;
  for (let i = 0; i < L.length; i++) {
    const k = L[i]; if (!k.matrixWorldAutoUpdate && !force) continue;
    if (!k.visible && !all && !k._bones) { if (force) k.matrixWorldNeedsUpdate = true; continue; }   // escondido: se pone al día, con todo lo suyo, cuando vuelva a verse
    if (!force && !k.matrixAutoUpdate && !k.matrixWorldNeedsUpdate && !k.children.length) continue;
    updateStill(k, force, all);
  }
}

const draws = o => o.isMesh || o.isSprite || o.isLine || o.isPoints || o.isLight || o.children.some(draws);
export function boneBox(roots) {
  for (const r of roots) {
    const P = r.parent; if (!P || draws(r)) continue;
    let B = P.userData.bones; if (!B) { B = P.userData.bones = new THREE.Group(); B.visible = false; B._bones = true; B.userData.dyn = B.userData.bones = true; P.add(B); }
    B.add(r);
  }
}

// el gemelo hereda del original (Object.create): cambiarle el color, la opacidad o la visibilidad al original cambia también a sus gemelos
const kindOf = o => (o.isInstancedMesh ? o.instanceColor ? 'ic' : 'i' : o.isSkinnedMesh ? 's' : '') + (o.material.vertexColors && o.geometry.attributes.color?.itemSize === 4 ? 'a' : '');
const TWINS = new WeakMap(), FIRST = new WeakMap();
function twin(m, k) {
  if (!FIRST.has(m)) FIRST.set(m, k); if (FIRST.get(m) === k) return m;
  let T = TWINS.get(m); if (!T) TWINS.set(m, T = new Map()); let t = T.get(k);
  if (!t) { const n = new THREE.Material(); t = Object.create(m, { id: { value: n.id }, uuid: { value: n.uuid }, _listeners: { value: undefined, writable: true }, twinOf: { value: m } }); T.set(k, t); }
  return t;
}
export function splitMats(root) {
  root.traverse(o => { if (o.isMesh && !Array.isArray(o.material) && !o.material.isShaderMaterial) o.material = twin(o.material.twinOf || o.material, kindOf(o)); });
}

// Copias móviles de root que nadie recorta: devuelve la función que, antes de dibujar, mide dónde están (solo si se han movido) para que Three.js
// las recorte por cámara, y apaga las que ocuparían 2 o 3 píxeles. Vale para mapas colocados en el origen, como los nuestros. El contorno de tinta, desde 130 m. Se apaga con la capa, no con visible, que es de cada cosa.
export function cullCopies(root) {
  const L = [], b = new THREE.Box3(), v = new THREE.Vector3();
  for (const o of root.children) {
    if (!o.isInstancedMesh || o.frustumCulled) continue; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const s = o.geometry.boundingSphere; o.frustumCulled = true; o.boundingSphere = new THREE.Sphere(); L.push({ o, r: s.radius + s.center.length(), ver: -1, n: -1, big: 0 });
  }
  return p => {
    for (const e of L) {
      const { o } = e, M = o.instanceMatrix;
      if (e.ver !== M.version || e.n !== o.count) {
        e.ver = M.version; e.n = o.count; e.big = 0; b.makeEmpty(); const a = M.array;
        for (let i = 0, k = 0; i < o.count; i++, k += 16) {
          const s = Math.sqrt(Math.max(a[k] ** 2 + a[k + 1] ** 2 + a[k + 2] ** 2, a[k + 4] ** 2 + a[k + 5] ** 2 + a[k + 6] ** 2, a[k + 8] ** 2 + a[k + 9] ** 2 + a[k + 10] ** 2));
          if (s < 1e-4 || a[k + 13] < -60) continue;   // guardada: a tamaño cero o bajo tierra
          if (s > e.big) e.big = s; b.expandByPoint(v.set(a[k + 12], a[k + 13], a[k + 14]));
        }
        if (e.big) { b.getBoundingSphere(o.boundingSphere); o.boundingSphere.radius += e.r * e.big; }
      }
      o.layers.mask = e.big && p.distanceTo(o.boundingSphere.center) - o.boundingSphere.radius < (o.material.side === THREE.BackSide ? 130 : Math.max(420, e.r * e.big * 190)) ? 1 : 0;
    }
  };
}
