// Drift Flip · vida sobre el globo del menú (DISENO.md §16.10): monumentos del mundo en miniatura, barcos y ballenas en mar abierto y humo en los volcanes.
// El terreno (ríos, ciudades, árboles…) lo pone src/menu/earth-detail.js en los propios vóxeles. Nada de esto se toca: es paisaje.
import * as THREE from 'three';
import { VOLCANOES } from './earth-detail.js';
import { TAU } from '../core/math.js';

const D2R = Math.PI / 180, IV = 0xf0ead8, ST = 0xb8a890, GOLD = 0xf2c230;
// [lat, lon, escala, piezas(p)]: p(ancho, alto, fondo, color, x, y del centro, z)
const step = (p, n, w, h, c) => { for (let k = 0; k < n; k++) p(w * (1 - k / n), h, w * (1 - k / n), c, 0, h * (k + .5), 0); };
const SIGHTS = [
  [29, 29.4, 1, p => { step(p, 6, 2.4, .32, 0xe8c070); for (let k = 0; k < 4; k++) p(1.3 * (1 - k / 4), .3, 1.3 * (1 - k / 4), 0xd8b060, 1.9, .3 * (k + .5), .8); }],   // pirámides
  [49.4, .6, 1, p => { for (const [x, z] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) p(.3, 1, .3, 0x9a6a48, x, .5, z); p(1.3, .2, 1.3, 0x7a5238, 0, 1.05, 0); p(.7, 1, .7, 0x9a6a48, 0, 1.6, 0); p(.35, 1.4, .35, 0x9a6a48, 0, 2.7, 0); p(.12, .7, .12, GOLD, 0, 3.7, 0); }],   // Eiffel
  [53.2, -2, 1, p => { p(.6, 2.6, .6, 0xc8a868, 0, 1.3, 0); p(.72, .6, .72, IV, 0, 2.7, 0); p(.5, .6, .5, 0x3a4a44, 0, 3.3, 0); p(.2, .5, .2, GOLD, 0, 3.8, 0); p(1.8, .8, .6, 0xc8a868, 1.1, .4, 0); }],   // Big Ben
  [39, -71, 1, p => { p(1.2, .9, 1.2, ST, 0, .45, 0); p(.6, 1.6, .5, 0x58b09a, 0, 1.7, 0); p(.4, .4, .4, 0x58b09a, 0, 2.7, 0); p(.2, 1, .2, 0x58b09a, .4, 2.9, 0); p(.3, .3, .3, 0xffb040, .4, 3.5, 0); }],   // Libertad
  [57.4, 40, 1, p => { [[0, 0, 2.2, 0xd83a4a], [-.8, .4, 1.4, 0x3aa86a], [.8, .4, 1.5, 0x3a7ad8], [0, -.8, 1.3, GOLD]].forEach(([x, z, h, c]) => { p(.6, h, .6, 0xc8604a, x, h / 2, z); p(.8, .5, .8, c, x, h + .2, z); p(.4, .4, .4, c, x, h + .6, z); p(.1, .4, .1, GOLD, x, h + 1, z); }); }],   // San Basilio
  [24.6, 76.4, 1, p => { p(2.4, .3, 2.4, IV, 0, .15, 0); p(1.4, 1, 1.4, 0xffffff, 0, .8, 0); p(.9, .5, .9, IV, 0, 1.5, 0); p(.5, .4, .5, 0xffffff, 0, 1.95, 0); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p(.2, 1.6, .2, 0xffffff, x, 1, z); }],   // Taj Mahal
  [-27, -109.4, 1, p => { p(2.6, .4, 1.4, 0x6ab85a, 0, .1, 0); for (const x of [-.8, 0, .8]) { p(.5, 1.1, .45, 0x7a7a80, x, .8, 0); p(.55, .3, .55, 0x5e5e66, x, 1.45, .04); } }],   // moáis
  [37.6, -125.4, 1, p => { for (const x of [-1.3, 1.3]) p(.3, 2.6, .5, 0xe0483a, x, 1.3, 0); p(4.4, .2, .5, 0xe0483a, 0, .8, 0); for (const [x, y] of [[-.7, 1.6], [0, 1.2], [.7, 1.6]]) p(.7, .1, .1, 0xe0483a, x, y, 0); }],   // Golden Gate
  [53.6, 4.6, .9, p => { p(.9, 1.6, .9, IV, 0, .8, 0); p(.7, .5, .7, 0x8a4a34, 0, 1.8, 0); p(2.2, .2, .1, 0x5a4030, 0, 1.6, .55); p(.2, 2.2, .1, 0x5a4030, 0, 1.6, .55); }],   // molino
  [-25.3, 131, 1, p => { p(2.8, .7, 1.4, 0xc85a34, 0, .35, 0); p(2.2, .35, 1, 0xd86a3c, .1, .85, 0); }],   // Uluru
  [-13.4, -72, .9, p => { step(p, 4, 2.4, .35, 0x8a9a6a); p(.6, .5, .5, ST, 0, 1.6, 0); }],   // Machu Picchu
  [72, -40, 1, p => { for (let k = 0; k < 3; k++) p(1.7 - k * .5, .4, 1.7 - k * .5, k % 2 ? 0xdcecf8 : 0xffffff, 0, .4 * (k + .5), 0); p(.5, .5, .6, 0x4a6a8a, 0, .25, .8); }],   // iglú
  [-71, 20, 1, p => { for (const [x, z] of [[0, 0], [.9, .5], [-.8, .6], [.3, -1]]) { p(.4, .8, .4, 0x1a1c28, x, .4, z); p(.26, .5, .1, 0xffffff, x, .4, z + .2); p(.14, .1, .2, 0xff9a30, x, .7, z + .26); } }],   // pingüinos
];
// barcos y ballenas: dan vueltas en mar abierto. [lat, lon, radio en grados, segundos por vuelta (negativo: al revés), qué]
const SAIL = [[49, -30, 5, 90, 'cargo'], [37, -152, 8, 130, 'cargo'], [-26, 76, 8, -120, 'cargo'], [13, 62, 4, 80, 'vela'], [-32, -14, 7, 110, 'ballena'], [18, 146, 5, 84, 'vela'], [-33, -108, 8, -115, 'ballena'], [24, -58, 4, 76, 'vela'], [-46, 163, 2.6, 70, 'ballena'], [2, -28, 5, 95, 'vela'], [12, -125, 7, -120, 'ballena'], [4, 79, 2, 60, 'vela']];

export function makeGlobeLife({ globe, bx, dyn, bake, BOX, GR, dirOf, puff }) {
  const Y = new THREE.Vector3(0, 1, 0), up = new THREE.Vector3(), X = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
  const G = dyn(globe), all = dyn(G);   // los monumentos, quietos, en una sola malla
  const stand = (g, v, r, a = 0) => { g.position.copy(v).multiplyScalar(r); Z.copy(Y).addScaledVector(v, -Y.dot(v)).negate().normalize(); X.crossVectors(v, Z); g.quaternion.setFromRotationMatrix(M.makeBasis(X, v, Z)); if (a) g.rotateY(a); };   // de pie, mirando al sur (hacia la cámara)
  for (const [la, lo, s, f] of SIGHTS) { const g = new THREE.Group(); all.add(g); stand(g, dirOf(la * D2R, lo * D2R), GR + .2, .35); g.scale.setScalar(s); f((w, h, d, c, x, y, z) => bx(g, w, h, d, c, x, y, z)); }
  bake(all, {});
  const MODEL = {
    cargo(g) { bx(g, .9, .5, 3, 0xb83a34, 0, .2, 0); bx(g, .7, .8, .5, 0xf4f4ee, 0, .8, -1.1); [0xf2c230, 0x3a7ad8, 0x3aa86a].forEach((c, k) => bx(g, .7, .5, .6, c, 0, .65, -.4 + k * .65)); },
    vela(g) { bx(g, .6, .35, 1.6, 0x8a5a34, 0, .15, 0); bx(g, .08, 1.7, .08, 0x5a4030, 0, 1.1, 0); bx(g, .08, 1.2, .9, 0xffffff, 0, 1.2, -.45); bx(g, .1, .25, .9, 0xd83a4a, 0, .8, -.45, 0, false); },
    ballena(g) { bx(g, 1, .7, 2, 0x3a5a7a, 0, .1, 0); bx(g, .7, .3, .8, 0x3a5a7a, 0, .1, -1.3); bx(g, 1.4, .15, .5, 0x2f4a66, 0, .3, -1.8); },
  };
  const boats = SAIL.map(([la, lo, r, T, kind], k) => {
    const g = dyn(G), c = dirOf(la * D2R, lo * D2R), e = new THREE.Vector3().crossVectors(Y, c).normalize(), n = new THREE.Vector3().crossVectors(c, e); MODEL[kind](g); bake(g, { geo: BOX });
    const wake = dyn(G); if (kind !== 'ballena') { bx(wake, .5, .08, 1.2, 0xe8f4fa, 0, 0, -2.2, 0, false); bx(wake, .9, .08, .7, 0xbfe0f0, 0, 0, -3.3, 0, false); } bake(wake, { geo: BOX });
    return { g, wake, c, e, n, r: r * D2R, w: TAU / T, kind, k, next: 0 };
  });
  const smoke = VOLCANOES.map((V, k) => ({ v: dirOf(V.lat * D2R, V.lon * D2R), h: GR + 1 + 4 * V.s, next: k * .3 })), tan = new THREE.Vector3(), q = new THREE.Vector3();
  const shown = v => { q.copy(v).applyQuaternion(globe.quaternion); return q.y * .5 + q.z * .87 > .76; };   // solo echa humo lo que se ve: ni detrás del horizonte ni al otro lado
  return t => {
    for (const b of boats) {
      const a = t * b.w + b.k * 2, s = Math.sin(b.r), dir = Math.sign(b.w); up.copy(b.c).multiplyScalar(Math.cos(b.r)).addScaledVector(b.e, Math.cos(a) * s).addScaledVector(b.n, Math.sin(a) * s).normalize();
      tan.copy(b.e).multiplyScalar(-Math.sin(a) * dir).addScaledVector(b.n, Math.cos(a) * dir).normalize(); X.crossVectors(up, tan); M.makeBasis(X, up, tan);
      const dive = b.kind === 'ballena' ? Math.sin(t * .7 + b.k) : 0;
      b.g.position.copy(up).multiplyScalar(GR + .25 + (b.kind === 'ballena' ? dive * .7 - .3 : Math.sin(t * 1.6 + b.k) * .06)); b.g.quaternion.setFromRotationMatrix(M); if (dive) b.g.rotateX(-Math.cos(t * .7 + b.k) * .35);
      b.wake.position.copy(up).multiplyScalar(GR + .3); b.wake.quaternion.setFromRotationMatrix(M);
      if (dive > .95 && t > b.next && shown(up)) { b.next = t + .25; q.copy(up).multiplyScalar(GR + 1.8).applyQuaternion(globe.quaternion); puff(q.x, q.y, q.z, 0xe8f6ff, .5, .45); }   // el chorro
    }
    for (const s of smoke) if (t > s.next) { s.next = t + .9; if (shown(s.v)) { q.copy(s.v).multiplyScalar(s.h).applyQuaternion(globe.quaternion); puff(q.x, q.y, q.z, 0x8a8088, 1, .22); } }
  };
}
