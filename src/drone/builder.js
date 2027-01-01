// Drift Flip · con qué se construyen los drones (src/drone/models.js): formas planas con contorno de tinta y luces, repartidas en bastidor, cuatro brazos, lo que gira y los chorros.
// Los modelos están dibujados para el coche deportivo; con otro más ancho, largo o alto, lo que lo abraza se estira y los rotores solo se apartan.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU } from '../core/math.js';

const PI = Math.PI, BX = 1.386, BZ = 2.395, BH = 1.3, V = (x, y, z) => new THREE.Vector3(x, y, z);   // medidas del deportivo: de medio ancho (con su holgura), de medio largo y de alto
const T = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
const MATS = new Map(), col = new THREE.Color(), hsl = {};
// los colores de CERO (el premio por su gigante): lo vivo, rojo; lo oscuro, tinta; lo claro se queda claro
const TINT = c => { col.setHex(c).getHSL(hsl, THREE.SRGBColorSpace); return hsl.s > .32 && hsl.l > .2 ? hsl.l > .72 ? 0xff7a86 : 0xff1f3d : hsl.l > .62 ? 0xf4f4ec : hsl.l > .36 ? 0x3d3d50 : 0x23232f; }, GLOW = c => { col.setHex(c).getHSL(hsl, THREE.SRGBColorSpace); return hsl.l > .9 ? c : 0xff3a4a; };
function light(c, o, add) { const k = c + ':' + o + ':' + !!add; let m = MATS.get(k); if (!m) MATS.set(k, m = new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, side: THREE.DoubleSide, depthWrite: o >= 1, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false })); return m; }

export function buildDrone(model, { X, hl, h }, SOLID, HULL, cero = false) {
  const warp = (v, b, B) => Math.abs(v) <= b ? v * B / b : v + Math.sign(v) * (B - b), wx = x => warp(x, BX, X), wz = z => warp(z, BZ, hl);
  const bucket = () => ({ a: [], h: [], g: new Map(), spins: [], jets: [], at: V(0, 0, 0) }), frame = bucket(), arms = [];
  let B = frame, M = new THREE.Matrix4(), rigid = null, lift = 0, gun = [1.78, .28, 1.2];
  const place = g => {   // del dibujo al coche de verdad
    g.applyMatrix4(M); if (B.local) return g; if (rigid) return g.translate(rigid.x, rigid.y, rigid.z);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, wx(p.getX(i)), p.getY(i) + lift, wz(p.getZ(i))); return g;
  };
  const add = (g, c) => {
    g = place(g.index ? g.toNonIndexed() : g); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); g.computeVertexNormals();
    const n = g.attributes.position.count, A = new Float32Array(n * 3); col.setHex(cero ? TINT(c) : c); for (let i = 0; i < n; i++) col.toArray(A, i * 3);
    let k = g.clone(); k.deleteAttribute('normal'); k = mergeVertices(k, 1e-3); k.computeVertexNormals(); const p = k.attributes.position, q = k.attributes.normal;   // el contorno: la misma pieza, un pelo más gorda
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + q.getX(i) * .05, p.getY(i) + q.getY(i) * .05, p.getZ(i) + q.getZ(i) * .05); k.deleteAttribute('normal'); B.h.push(k.toNonIndexed());
    g.setAttribute('color', new THREE.BufferAttribute(A, 3)); B.a.push(g);
  };
  const glow = (g, c, o = 1, ad) => { g = place(g.index ? g.toNonIndexed() : g); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = light(cero ? GLOW(c) : c, o, ad); if (!B.g.has(m)) B.g.set(m, []); B.g.get(m).push(g); };
  const at = (x, y, z, rx, ry, rz, f) => { const old = M; M = M.clone().multiply(T(x, y, z, rx, ry, rz)); f(); M = old; };
  const sub = (list, o, f) => { const b = B, m = M, c = { ...bucket(), ...o, local: true, m: M.clone() }; if (rigid) c.m.setPosition(V().setFromMatrixPosition(M).add(rigid)); else { const p = V().setFromMatrixPosition(M); c.m.setPosition(wx(p.x), p.y + lift, wz(p.z)); } b[list].push(c); B = c; M = new THREE.Matrix4(); f(); B = b; M = m; };
  const box = (w, t, d, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => add(new THREE.BoxGeometry(w, t, d).applyMatrix4(T(x, y, z, rx, ry, rz)), c), two = f => { for (const x of [-1, 1]) f(x); };
  const K = {
    THREE, TAU, PI, add, glow, at, box, two,
    four(f) { for (const z of [1, -1]) for (const x of [-1, 1]) { const b = { ...bucket(), x, z }; arms.push(b); B = b; f(x, z); B = frame; } },
    hub(x, y, z, rx, ry, rz, f) { rigid = V(wx(x) - x, 0, wz(z) - z); B.at.set(wx(x), y, wz(z)); at(x, y, z, rx, ry, rz, f); rigid = null; },   // el eje del rotor: desde aquí todo va rígido
    fixed(f) { const b = B; B = frame; f(); B = b; },   // dentro de un brazo, pero del bastidor
    spin(f, v = 1) { sub('spins', { v }, f); }, jet(f) { sub('jets', {}, f); },   // gira (v: vueltas respecto a lo normal, negativo al revés) · llama o luz que sale al encender
    roof(f) { lift = Math.max(0, h - BH); f(); lift = 0; }, gun(...p) { gun = p; },
    cyl: (r1, r2, t, c, x = 0, y = 0, z = 0, rx = 0, rz = 0, s = 12) => add(new THREE.CylinderGeometry(r1, r2, t, s).applyMatrix4(T(x, y, z, rx, 0, rz)), c),
    tor: (R, w, c, y = 0, s = 24, k = 5) => add(new THREE.TorusGeometry(R, w, k, s).rotateX(PI / 2).translate(0, y, 0), c),
    duct: (R, r, t, c, y = 0, s = 24) => add(new THREE.LatheGeometry([[r, -t / 2], [R, -t / 2], [R * 1.03, 0], [R, t / 2], [r, t / 2], [r, -t / 2]].map(p => new THREE.Vector2(...p)), s).translate(0, y, 0), c),
    beam(p, q, w0, w1, c, t0 = w0, t1 = w1) {   // viga de p a q que se estrecha
      const a = V(...p), b = V(...q), L = a.distanceTo(b), g = new THREE.BoxGeometry(1, 1, L), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const e = P.getZ(i) > 0; P.setX(i, P.getX(i) * (e ? w1 : w0)); P.setY(i, P.getY(i) * (e ? t1 : t0)); }
      const o = new THREE.Object3D(); o.position.copy(a).add(b).multiplyScalar(.5); o.lookAt(b); o.updateMatrix(); add(g.applyMatrix4(o.matrix), c);
    },
    plate(pts, t, c, y = 0, o = 0) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), { depth: t, bevelEnabled: false }).rotateX(-PI / 2).translate(0, y - t / 2, 0); o ? glow(g, c, o) : add(g, c); },   // chapa plana: puntos [x, z]
    ring: (R, r, c, o, y = 0, ad) => glow(new THREE.RingGeometry(r, R, 32).rotateX(-PI / 2).translate(0, y, 0), c, o, ad),
    lite: (w, t, d, c, x, y, z, rx = 0, ry = 0, rz = 0) => glow(new THREE.BoxGeometry(w, t, d).applyMatrix4(T(x, y, z, rx, ry, rz)), c),
    blades(n, R, w, c, tip, y = 0, off = .4, e = .25) {
      for (let i = 0; i < n; i++) at(0, y, 0, 0, off + i * TAU / n, 0, () => at(0, 0, 0, 0, 0, .22, () => {
        K.plate([[-.12, .1], [-w, R * .45], [-w * .7 + e, R * .97], [w * .5 + e, R], [w * .8, R * .5], [.12, .1]], .05, c);
        if (tip) K.plate([[-w * .78 + e * .8, R * .82], [-w * .7 + e, R * .97], [w * .5 + e, R], [w * .62 + e * .7, R * .82]], .08, tip);
      }));
    },
    cage(c, w = .2) { two(q => box(w, .24, 3.6, c, q * 1.36, .45, 0)); for (const z of [-1.3, 0, 1.3]) box(2.9, .14, .28, 0x3a3b48, 0, .22, z); },
    pods(c, d) { two(q => at(q * 1.78, .28, .25, 0, 0, 0, () => { box(.38, .36, 1.4, c); box(.4, .12, .9, d, 0, .06, 0); K.cyl(.11, .11, .3, 0xe8e8f0, 0, 0, .8, PI / 2); })); },   // los lanzamisiles de los que no traen los suyos
  };
  model(K);
  const mesh = (b, off) => {
    const o = new THREE.Group(), put = (L, m, ord) => { const g = L.length > 1 ? mergeGeometries(L) : L[0]; if (off) g.translate(-off.x, -off.y, -off.z); const e = new THREE.Mesh(g, m); if (ord) e.renderOrder = ord; o.add(e); };
    if (b.a.length) { put(b.a, SOLID); put(b.h, HULL); } for (const [m, L] of b.g) put(L, m, m.transparent ? 3 : 0);
    for (const s of [...b.spins, ...b.jets]) { const g = mesh(s), p = new THREE.Group(); p.applyMatrix4(s.m); if (off) p.position.sub(off); p.add(g); s.o = g; o.add(p); }
    return o;
  };
  const F = mesh(frame), A = arms.map(b => Object.assign(mesh(b, b.at), { userData: { x: b.x, z: b.z, at: b.at, spins: b.spins } }));
  return { frame: F, arms: A, jets: [frame, ...arms].flatMap(b => b.jets.map(j => j.o)), spins: frame.spins, guns: [-1, 1].map(q => { const o = new THREE.Object3D(); o.position.set(wx(q * gun[0]), gun[1], wz(gun[2])); return o; }) };
}
