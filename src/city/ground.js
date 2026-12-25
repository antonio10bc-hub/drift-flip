// Drift Flip · suelo: losas de hormigón urbanas alineadas con la cuadrícula de 80 m.
import * as THREE from 'three';
import { floorMat, paintOnce, FLOOR_ORDER } from '../render/floor.js';

export function createFloor({ scene, grad }) {
  const TN = 128, td = new Uint8Array(TN * TN * 4);
  for (let y = 0; y < TN; y++) for (let x = 0; x < TN; x++) {
    const gx = x >> 4, gy = y >> 4, tile = (gx * 7 + gy * 13) % 5;
    const seam = (x & 15) === 0 || (y & 15) === 0, sub = (x & 7) === 0 || (y & 7) === 0;
    const h = (((x * 374761393) ^ (y * 668265263)) >>> 0) % 9;
    let v = 148 + tile * 3 + (h < 2 ? -4 : h > 7 ? 4 : 0);
    if (sub) v -= 7;
    if (seam) v -= 15;
    const i = (y * TN + x) * 4; td[i] = v; td[i + 1] = v + 1; td[i + 2] = v + 7; td[i + 3] = 255;
  }
  const gtex = new THREE.DataTexture(td, TN, TN); gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping;
  gtex.magFilter = THREE.NearestFilter; gtex.minFilter = THREE.NearestMipmapNearestFilter; gtex.generateMipmaps = true; gtex.repeat.set(80, 80); gtex.needsUpdate = true;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), paintOnce(floorMat(new THREE.MeshToonMaterial({ map: gtex, gradientMap: grad }))));
  ground.rotation.x = -Math.PI / 2; ground.renderOrder = FLOOR_ORDER + 1; scene.add(ground);   // el último: solo donde ninguna capa (boxes.js) ha pintado

  return { ground };
}
