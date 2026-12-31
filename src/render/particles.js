// Drift Flip · Partículas instanciadas (hasta 1500 cajas en 2 draw calls) y marcas de neumático con subida parcial a GPU.
import * as THREE from 'three';
import { V } from '../core/vec.js';
import { rnd, TAU } from '../core/math.js';

const PMAX = 1500;   // el modo creador puede subir el humo y las chispas (×3,5)
const SKN = 3000;
export const SMOKE_COLS = [0xffffff, 0xf4f6fa, 0xe8ecf2];

export function createParticles({ scene, BOX, grad, isReplay, getSimT, onFx }) {
  const parts = [], ppool = [];
  const pmesh = [new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), new THREE.MeshBasicMaterial({ color: 0xffffff })].map(m => {
    const o = new THREE.InstancedMesh(BOX, m, PMAX);
    o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    o.setColorAt(0, new THREE.Color());
    o.instanceColor.setUsage(THREE.DynamicDrawUsage);
    o.count = 0; o.frustumCulled = false; scene.add(o);
    return o;
  });

  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const _pe = new THREE.Euler(), _pc = new THREE.Color(), _pm = new THREE.Matrix4(), _ps = new THREE.Vector3();

  function spawn(color, pos, v, life, size, o = {}) {
    if (parts.length >= (o.amb ? PMAX - 200 : PMAX)) return;
    const p = ppool.pop() || { pos: new THREE.Vector3(), q: new THREE.Quaternion() };
    p.pos.copy(pos);
    p.q.setFromEuler(o.yaw !== undefined ? _pe.set(0, o.yaw, 0) : _pe.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)));
    p.color = color; p.k = o.basic ? 1 : 0; p.v = v; p.life = life; p.t = life; p.s = size;
    p.g = o.g ?? 0; p.drag = o.drag ?? 0; p.grow = o.grow; p.stretch = o.stretch; p.sway = o.sway || 0;
    parts.push(p);
    if (!isReplay() && !o.stretch && !o.amb) onFx([getSimT(), 'p', color, pos.clone(), v.clone(), life, size, o]);
  }
  function clearParts() {
    for (const p of parts) ppool.push(p);
    parts.length = 0;
    pmesh[0].count = pmesh[1].count = 0;
  }
  function updParts(dt) {
    const n = [0, 0];
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t -= dt;
      if (p.t <= 0) { ppool.push(p); parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
      p.v.y -= p.g * dt;
      if (p.drag) p.v.multiplyScalar(Math.exp(-p.drag * dt));
      p.pos.addScaledVector(p.v, dt);
      if (p.sway) { p.pos.x += Math.sin(p.t * 4.2 + p.sway) * 1.3 * dt; p.pos.z += Math.cos(p.t * 3.1 + p.sway) * .9 * dt; }
      if (p.pos.y < .05 && p.g > 0) { p.pos.y = .05; p.v.y *= -.4; p.v.x *= .7; p.v.z *= .7; }
      const a = 1 - p.t / p.life;
      if (p.stretch) _ps.set(p.s, p.s, p.stretch * (1 - a));
      else { const k = p.grow ? (.5 + a * 1.3) * (a > .6 ? (1 - a) / .4 : 1) : (1 - a); _ps.setScalar(p.s * k); }
      const m = pmesh[p.k], j = n[p.k]++;
      m.setMatrixAt(j, _pm.compose(p.pos, p.q, _ps));
      m.setColorAt(j, _pc.setHex(p.color));
    }
    for (let k = 0; k < 2; k++) {
      const m = pmesh[k]; m.count = n[k];
      if (n[k]) for (const a of [m.instanceMatrix, m.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, n[k] * a.itemSize); a.needsUpdate = true; }   // solo las vivas, no las 1500
    }
  }
  function dustRing(x, y, z, n, sp, size = .75) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU;
      spawn(SMOKE_COLS[i % 3], V(x + Math.cos(a) * 1.6, y + .25, z + Math.sin(a) * 1.6), V(Math.cos(a) * sp, rnd(.5, 2.5), Math.sin(a) * sp), .6, size, { drag: 4, grow: true });
    }
  }

  // marcas de neumático con subida parcial a la GPU
  const skid = new THREE.InstancedMesh(BOX, new THREE.MeshBasicMaterial({ color: 0x24242e, transparent: true, opacity: .55, depthWrite: false }), SKN);
  skid.frustumCulled = false; scene.add(skid);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
  _m.makeScale(0, 0, 0);
  for (let i = 0; i < SKN; i++) skid.setMatrixAt(i, _m);
  skid.count = 0;   // solo se dibuja hasta la última marca puesta: enteras eran 36.000 triángulos por fotograma aunque no hubiera ninguna
  let skI = 0, skLo = Infinity, skHi = -1;
  const skLast = [null, null];

  const skSet = (i, m) => { skid.setMatrixAt(i, m); if (i >= skid.count && m !== ZERO) skid.count = i + 1; if (i < skLo) skLo = i; if (i > skHi) skHi = i; };
  function skFlush() {
    if (skHi < 0) return;
    const a = skid.instanceMatrix;
    a.clearUpdateRanges();
    if (skHi - skLo < SKN - 1) a.addUpdateRange(skLo * 16, (skHi - skLo + 1) * 16);
    a.needsUpdate = true; skLo = Infinity; skHi = -1;
  }
  function skidSeg(k, p) {
    const l = skLast[k]; skLast[k] = p.clone(); if (!l) return;
    const dx = p.x - l.x, dz = p.z - l.z, len = Math.hypot(dx, dz);
    if (len < .01 || len > 3 || Math.abs(p.y - l.y) > .3) return;
    _p.set((p.x + l.x) / 2, Math.max(p.y, l.y) + .04, (p.z + l.z) / 2);
    _q.setFromEuler(_e.set(0, Math.atan2(dx, dz), 0));
    _s.set(.3, .02, len + .05);
    skSet(skI, _m.compose(_p, _q, _s));
    onFx([getSimT(), 's', skI, _m.clone()]);
    skI = (skI + 1) % SKN;
  }
  function clearSkids() {
    for (let i = 0; i < SKN; i++) skSet(i, ZERO);
    skid.count = skI = 0; skLast[0] = skLast[1] = null;
  }

  return { spawn, clearParts, updParts, dustRing, skid, skSet, skFlush, skidSeg, clearSkids, skLast, ZERO };
}
