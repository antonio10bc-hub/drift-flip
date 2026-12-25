// Drift Flip · conos de la calle.
import * as THREE from 'three';
import { LIVE } from '../game/state.js';

export function createCones({ part, groundH, CITY }) {
  const cones = [];
  function cone(x, z) {
    const g = new THREE.Group(); part(g, .7, .12, .7, 0xe86a20, 0, .06, 0); part(g, .44, .3, .44, 0xf07a1c, 0, .27, 0); part(g, .34, .14, .34, 0xf4f4e8, 0, .49, 0); part(g, .24, .22, .24, 0xf07a1c, 0, .67, 0);
    g.position.set(x, groundH(x, z, 1), z); g.userData.dyn = true; LIVE.world.add(g); cones.push({ g, home: g.position.clone(), v: new THREE.Vector3(), w: new THREE.Vector3(), fly: false });
  }
  for (const [x, z] of CITY.cones) cone(x, z);

  return { cones, cone };
}
