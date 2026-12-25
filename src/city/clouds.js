// Drift Flip · nubes vóxel flotando sobre la ciudad.
import * as THREE from 'three';
import { bake } from '../core/bake.js';
import { seeded } from '../core/math.js';
import { LIVE } from '../game/state.js';

export function createClouds({ BOX, part }) {
  // nubes vóxel estilizadas flotando sobre la ciudad (ocultas en el minimapa aéreo)
  const CLOUDS = (() => {
    const g = new THREE.Group(); g.userData.dyn = true; g.userData.noMini = true; LIVE.world.add(g);
    const rng = seeded(88421), topM = new THREE.MeshBasicMaterial({ color: 0xf6f8fc, fog: true }), botM = new THREE.MeshBasicMaterial({ color: 0xd0dced, fog: true });
    const sharedM = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, fog: true });
    const list = [];
    for (let i = 0; i < 20; i++) {
      const cg = new THREE.Group(); cg.userData.dyn = true; cg.userData.noMini = true;
      const w = 26 + rng() * 32, d = 14 + rng() * 18, h = 5 + rng() * 4;
      part(cg, w, h * .55, d, 0, 0, 0, 0, false, botM);
      part(cg, w * .72, h * .8, d * .78, 0, -w * .1, h * .55, 0, false, topM);
      part(cg, w * .48, h * .95, d * .64, 0, w * .18, h * .75, d * .08, false, topM);
      part(cg, w * .38, h * .65, d * .55, 0, -w * .28, h * .38, -d * .1, false, topM);
      bake(cg, { geo: BOX });
      cg.traverse(o => { if (o.isMesh) { o.material = sharedM; o.userData.noMini = true; } });
      cg.position.set((rng() - .5) * 900, 145 + rng() * 65, (rng() - .5) * 900);
      g.add(cg); list.push({ cg, v: 2.2 + rng() * 2.8 });
    }
    return { g, list, topM, botM, mat: sharedM };
  })();

  return { CLOUDS };
}
