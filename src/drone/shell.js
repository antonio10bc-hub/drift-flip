// Drift Flip · la carcasa de dron: un bastidor que abraza el coche, cuatro brazos con su rotor y dos lanzamisiles (DISENO.md §30).
// Cuelga del coche y se ajusta a su tamaño. Su postura depende solo de pose(k, t): k = 0 suelta … 1 montada, t = reloj de la simulación. Así la repetición y las fotos la dibujan igual.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, TAU } from '../core/math.js';

const INK = 0x111118, PALE = 0xf4f4ec, GREY = 0x8a8c9a, DARK = 0x2c2c38, RED = 0xff1f3d;
export const ROT = 1.75;   // radio de las palas
const AT = [.3, .42, .54, .66], CLAC = .2;   // cuándo sale cada brazo y cuánto tarda en encajar (en k)
const back = u => { u = clamp(u, 0, 1); const c = 1.5, v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; }, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

export function createShell({ tilt, body, grad, HULL }) {
  const SOLID = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad });
  const GLOW = new THREE.MeshBasicMaterial({ color: RED }), BLUR = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const all = new THREE.Group(); all.position.y = -.7; all.visible = false; all.userData.noMini = true; tilt.add(all);
  const col = new THREE.Color();
  function paint(g, c) { const n = g.attributes.position.count, a = new Float32Array(n * 3); col.setHex(c); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; }
  // piezas: [ancho, alto, largo, color, x, y, z, giro y, giro x] o { ring, c, y }. Devuelve la malla con su contorno de tinta
  function build(L) {
    const a = [], h = [];
    const put = (mk, c, f) => { const g = mk(0), k = mk(.055); f(g); f(k); a.push(paint(g, c)); k.deleteAttribute('uv'); k.deleteAttribute('normal'); h.push(k.index ? k.toNonIndexed() : k); };
    for (const p of L) {
      if (p.ring) put(e => new THREE.TorusGeometry(p.ring, p.w + e, 4, 20), p.c, g => g.rotateX(Math.PI / 2).translate(0, p.y, 0));
      else if (p.r) put(e => new THREE.CylinderGeometry(p.r + e, (p.r2 || p.r) + e, p.h + e * 2, 10), p.c, g => g.translate(p.x || 0, p.y, p.z || 0));
      else { const [w, t, d, c, x, y, z, ry = 0, rx = 0] = p; put(e => new THREE.BoxGeometry(w + e * 2, t + e * 2, d + e * 2), c, g => g.rotateX(rx).rotateY(ry).translate(x, y, z)); }
    }
    for (const g of a) g.deleteAttribute('uv');
    const o = new THREE.Group(); o.add(new THREE.Mesh(mergeGeometries(a), SOLID), new THREE.Mesh(mergeGeometries(h), HULL)); return o;
  }
  let M = null, key = '', frame, pods = [], arms = [];
  function size() {   // lo que ocupa la carrocería, en sus ejes y sin la postura del momento
    const box = new THREE.Box3(), b = new THREE.Box3(), m = new THREE.Matrix4(); body.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(body.matrixWorld).invert();
    body.traverseVisible(o => { if (!o.isMesh || o.material.blending === THREE.AdditiveBlending || o.material.transparent && o.material.opacity < .2) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); });
    return { hw: clamp(Math.max(-box.min.x, box.max.x), .8, 1.5), hl: clamp(Math.max(-box.min.z, box.max.z), 1.6, 3.2) };
  }
  function make() {
    const s = size(), id = s.hw.toFixed(2) + s.hl.toFixed(2); if (id === key) return; key = id;
    for (const g of [...all.children]) { all.remove(g); g.traverse(o => o.geometry?.dispose()); }
    const X = s.hw + .2, { hl } = s, L = hl * .72; M = { X, L, px: X + 1.85, pz: L + 1.15, py: 1.12 };
    // bastidor: dos largueros a los lados, tres travesaños por debajo y las abrazaderas que agarran el coche
    const F = []; for (const q of [-1, 1]) {
      F.push([.2, .26, L * 2 + .5, PALE, q * X, .5, 0], [.24, .1, L * 1.1, RED, q * X, .5, 0]);
      for (const z of [-L * .8, L * .8]) F.push([.34, .42, .34, DARK, q * X, .52, z], [.3, .12, .24, GREY, q * (X - .2), .74, z]);
    }
    for (const z of [-L * .8, 0, L * .8]) F.push([X * 2, .12, .3, DARK, 0, .24, z]);
    frame = build(F); all.add(frame);
    pods = [-1, 1].map(q => { const B = [[.62, .56, 1.5, DARK, 0, 0, 0], [.66, .14, 1.1, RED, 0, .1, -.1]]; for (const x of [-.15, .15]) for (const y of [-.13, .13]) B.push([.22, .22, .24, PALE, x, y, .74], [.12, .12, .1, RED, x, y, .88]); const g = build(B); g.userData.q = q; all.add(g); return g; });
    arms = []; for (const z of [1, -1]) for (const x of [-1, 1]) {
      const dx = M.px - X, dz = M.pz - L * .8, len = Math.hypot(dx, dz), a = Math.atan2(x * dx, z * dz), g = new THREE.Group();   // origen: el eje del rotor
      const A = build([[.3, .24, len, PALE, -x * dx / 2, -.3, -z * dz / 2, a], [.34, .1, len * .5, RED, -x * dx / 2, -.2, -z * dz / 2, a], { r: .3, r2: .36, h: .5, c: DARK, y: -.24 }, { ring: ROT + .16, w: .09, c: z > 0 ? PALE : RED, y: 0 },
        ...[0, 1, 2].map(i => { const b = a + Math.PI + (i - 1) * TAU / 3, r = ROT + .1; return [.1, .1, r, GREY, Math.sin(b) * r / 2, -.06, Math.cos(b) * r / 2, b]; })]);
      const R = build([[.34, .07, ROT * 2 - .1, DARK, 0, .1, 0], [.36, .075, .34, RED, 0, .1, ROT - .25], [.36, .075, .34, RED, 0, .1, -ROT + .25], { r: .17, h: .3, c: PALE, y: .14 }]);
      const disc = new THREE.Mesh(new THREE.RingGeometry(.25, ROT, 24).rotateX(-Math.PI / 2), BLUR); disc.position.y = .12; disc.renderOrder = 3;
      const led = new THREE.Mesh(new THREE.BoxGeometry(.16, .12, .16), GLOW); led.position.set(0, -.52, 0);
      g.add(A, R, disc, led); g.userData = { x, z, R, dir: x * z, far: new THREE.Vector3(x * 9, 5, z * 7) }; all.add(g); arms.push(g);
    }
  }
  return {
    get size() { return M; }, get group() { return all; },
    make,
    clacs: AT.map(a => a + CLAC),   // k en que encaja cada brazo
    arm: i => arms[i].getWorldPosition(new THREE.Vector3()), pod: i => pods[i].localToWorld(new THREE.Vector3(0, 0, .95)),
    pose(k, t, hide) {
      all.visible = k > .002 && !hide; if (!all.visible) return; if (!M) make();
      const f = back(k / .3); frame.position.y = -(1 - ease(k / .3)) * .5; frame.scale.set(.2 + .8 * f, 1, Math.max(.05, f));
      pods.forEach(g => { const u = back((k - .62) / .22), q = g.userData.q; g.visible = k > .62; g.position.set(q * (M.X + .42), .1 - (1 - u) * 1.2, .15); g.scale.setScalar(Math.max(.05, u)); });
      const on = clamp((k - .78) / .22, 0, 1);
      arms.forEach((g, i) => {
        const u = (k - AT[i]) / CLAC, D = g.userData, e = ease(u), s = 1 - e; g.visible = u > 0;
        g.position.set(D.x * M.px + D.far.x * s, M.py + D.far.y * s * (1 + s), D.z * M.pz + D.far.z * s); g.rotation.set(D.z * s * 2.6, D.dir * s * 4.5, -D.x * s * 1.8); g.scale.setScalar(.35 + .65 * Math.min(1, u * 3));
        D.R.rotation.y = D.dir * (t * 31 * on + i * .8) % TAU;
      });
      BLUR.opacity = .2 * on; GLOW.color.setHex(on && (t * 1.6) % 1 < .5 ? 0xffe070 : RED);
    },
  };
}
