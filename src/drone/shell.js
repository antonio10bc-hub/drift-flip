// Drift Flip · la carcasa de dron puesta en el coche: monta el modelo elegido (drone-list.js, models.js), lo anima y esconde las ruedas cuando son ellas las que vuelan (DISENO.md §30).
// Cuelga del coche y se ajusta a su tamaño. Su postura depende solo de pose(k, t): k = 0 suelta … 1 montada, t = reloj de la simulación. Así la repetición y las fotos la dibujan igual.
import * as THREE from 'three';
import { clamp, TAU } from '../core/math.js';
import { buildDrone } from './builder.js';
import { MODELS } from './models.js';
import { dronNow, skinNow } from './drone-list.js';

const AT = [.3, .42, .54, .66], CLAC = .2, Y = -.7;   // cuándo sale cada brazo y cuánto tarda en encajar (en k) · el suelo, visto desde el coche
const WAT = [.06, .14, .22, .3], WCLAC = .44;   // las ruedas salen antes y tardan más: se tumban y crecen por el camino
const back = u => { u = clamp(u, 0, 1); const c = 1.5, v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; }, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

export function createShell({ tilt, body, wheels, grad, HULL }) {
  const SOLID = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad, side: THREE.DoubleSide });
  const all = new THREE.Group(); all.position.y = Y; all.visible = false; all.userData.noMini = true; tilt.add(all);
  let M = null, key = '', fly = false, from = [], last = [0, 0];
  const own = D => wheels.find(w => w.front === D.z > 0 && w.side === D.x);
  function size() {   // lo que ocupa la carrocería, en sus ejes y sin la postura del momento
    const box = new THREE.Box3(), b = new THREE.Box3(), m = new THREE.Matrix4(); body.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(body.matrixWorld).invert();
    body.traverseVisible(o => { if (!o.isMesh || o.material.blending === THREE.AdditiveBlending || o.material.transparent && o.material.opacity < .2) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); });
    return { X: clamp(Math.max(-box.min.x, box.max.x), .8, 1.5) + .2, hl: clamp(Math.max(-box.min.z, box.max.z), 1.6, 3.2), h: clamp(box.max.y - Y, 1, 2.4) };
  }
  const bare = () => { for (const w of wheels) w.piv.visible = true; };
  function make() {
    bare(); const s = size(), id = dronNow(), n = id + !!skinNow() + s.X.toFixed(2) + s.hl.toFixed(2) + s.h.toFixed(2); if (n === key) return; key = n; fly = id === 'ruedas';
    for (const g of [...all.children]) { all.remove(g); g.traverse(o => o.geometry?.dispose()); }
    M = buildDrone(MODELS[id], s, SOLID, HULL, skinNow()); all.add(M.frame, ...M.arms, ...M.guns);
    from = M.arms.map(g => { const w = fly && own(g.userData); if (!w) return null; const p = new THREE.Vector3(); for (let o = w.piv; o && o !== tilt; o = o.parent) p.applyMatrix4(o.matrix); p.y -= Y; return { w, p }; });
  }
  return {
    get group() { return all; }, make, bare, SOLID,
    get clacs() { return fly ? WAT.map(a => a + WCLAC) : AT.map(a => a + CLAC); },   // k en que encaja cada brazo
    arm: i => M.arms[i].getWorldPosition(new THREE.Vector3()), pod: i => M.guns[i].getWorldPosition(new THREE.Vector3()),
    hide(v) { this.pose(...last, v); },   // el coche solo, con sus ruedas
    pose(k, t, hide) {
      last = [k, t];
      all.visible = k > .002 && !hide; if (!all.visible) { bare(); return; } if (!M) make();
      const f = back(k / .3); M.frame.position.y = -(1 - ease(k / .3)) * .5; M.frame.scale.set(.2 + .8 * f, 1, Math.max(.05, f));
      const on = clamp((k - .78) / .22, 0, 1), turn = (s, dir) => { s.o.rotation.y = dir * t * 31 * s.v * on % TAU; };
      M.arms.forEach((g, i) => {
        const D = g.userData, F = from[i];
        if (F) {   // tu rueda: sale hacia fuera girando, sube mientras crece y se tumba en su sitio
          const u = (k - WAT[i]) / WCLAC, o = ease(u / .35), e = ease((u - .25) / .75), b = back((u - .25) / .75); F.w.piv.visible = !(g.visible = u > 0);
          g.position.copy(F.p).addScaledVector(D.at.clone().sub(F.p), e); g.position.x += D.x * .7 * o * (1 - e); g.position.y += Math.sin(Math.PI * e) * 1.2;
          g.rotation.set(0, 0, -D.x * (1 - e) * Math.PI / 2); g.scale.setScalar(.28 + .72 * b); for (const s of D.spins) s.o.rotation.y = D.x * D.z * ((1 - ease(u)) * 14 + t * 31 * s.v * on) % TAU; return;
        }
        const u = (k - AT[i]) / CLAC, s = 1 - ease(u); g.visible = u > 0;
        g.position.set(D.at.x + D.x * 9 * s, D.at.y + 5 * s * (1 + s), D.at.z + D.z * 7 * s); g.rotation.set(D.z * s * 2.6, D.x * D.z * s * 4.5, -D.x * s * 1.8); g.scale.setScalar(.35 + .65 * Math.min(1, u * 3));
        for (const s of D.spins) turn(s, D.x * D.z);
      });
      for (const s of M.spins) turn(s, 1);
      const j = on * (.94 + .06 * Math.sin(t * 47)); for (const o of M.jets) { o.visible = on > 0; o.scale.setScalar(Math.max(.01, j)); }
    },
  };
}
