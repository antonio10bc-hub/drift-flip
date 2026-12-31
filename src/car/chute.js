// Drift Flip · paracaídas: cuelga del coche y se abre a media caída en los saltos muy altos.
import * as THREE from 'three';
import { clamp } from '../core/math.js';

export function createChute({ BOX, mat, part, car }) {
  // paracaídas: cuelga del coche (solo gira con el rumbo, no con los trucos); se abre a media caída en los saltos muy altos
  const CHUTE_MIN = 24, CHUTE_VY = -5.5;   // caída mínima (m) desde el punto más alto para que se abra; velocidad de bajada con él abierto
  const CHUTE = new THREE.Group(), canopy = new THREE.Group(); CHUTE.add(canopy); car.add(CHUTE); CHUTE.visible = false;
  {
    const R = 4.6, TOP = 7.6, cols = [0xd83a4a, 0xf4f4ec, 0xf2c230, 0xf4f4ec, 0xf2c230, 0xf4f4ec, 0xd83a4a], ends = [], IN = .55;   // IN: m que siguen las cuerdas por dentro del coche: el techo de los bajos queda por debajo de las esquinas
    for (let i = -3; i <= 3; i++) {
      const a = i * .28, p = new THREE.Group(); p.position.set(Math.sin(a) * R, TOP + (Math.cos(a) - 1) * R, 0); p.rotation.z = -a; canopy.add(p);
      part(p, 1.34, .18, 3.9, cols[i + 3], 0, 0, 0); part(p, 1.36, .06, .2, 0x34343e, 0, -.1, 0, false);   // tela + costura central
      if (Math.abs(i) === 3 || Math.abs(i) === 1) for (const z of [-1.8, 1.8]) ends.push([new THREE.Vector3(Math.sign(i) * (Math.abs(i) === 3 ? .64 : 0), -.1, z).applyEuler(p.rotation).add(p.position), Math.sign(i), Math.sign(z)]);
    }
    const Z = new THREE.Vector3(0, 0, 1);
    for (const [e, sx, sz] of ends) {   // cuerdas hasta las cuatro esquinas del techo, y un poco más
      const s = new THREE.Vector3(sx * .7, 1.25, sz * 1.0), d = e.clone().sub(s); s.addScaledVector(d, -IN / d.length()); d.subVectors(e, s); const m = new THREE.Mesh(BOX, mat(0x34343e));
      m.scale.set(.07, .07, d.length()); m.position.copy(s).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(Z, d.normalize()); CHUTE.add(m);
    }
  }
  function chuteVis(k, t = 0) {   // k: 0 plegado … 1 abierto (el muelle lo pasa un poco al abrirse)
    CHUTE.visible = k > .02; if (!CHUTE.visible) return;
    const kk = Math.max(.02, k); CHUTE.scale.set(kk, Math.min(1.1, kk), kk);
    canopy.scale.set(1, clamp(1.6 - kk * .6, .9, 1.6), 1);   // al abrirse la tela llega alargada y se infla
    CHUTE.rotation.set(Math.sin(t * 1.7) * .05, 0, Math.sin(t * 2.3) * .07);   // balanceo suave
  }

  return { CHUTE_MIN, CHUTE_VY, chuteVis };
}
