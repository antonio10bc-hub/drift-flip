// Drift Flip · los misiles del dron: salen de los dos lanzadores hacia donde marca la mira, abren agujeros en los edificios como si entraras a toda velocidad y barren lo que hay cerca (DISENO.md §30).
import * as THREE from 'three';
import { V } from '../core/vec.js';
import { clamp, rnd, TAU } from '../core/math.js';
import { S, LIVE } from '../game/state.js';

const SPEED = 105, RANGE = 260, MAX = 10, BLAST = 8, FIRE = [0xffffff, 0xffe070, 0xff9a2a, 0xff4a20], SMOKE = [0xe8e6e0, 0xb8b4ac, 0x6a6872];

export function createMissiles({ scene, camera, grad, HULL, GB, groundH, spawn, dustRing, AU, wreck, megaShock, megaOn }) {
  const red = new THREE.MeshToonMaterial({ color: 0xff1f3d, gradientMap: grad }), pale = new THREE.MeshToonMaterial({ color: 0xf4f4ec, gradientMap: grad });
  const mk = (g, m, z = 0) => { const o = new THREE.Mesh(g, m); o.position.z = z; return o; };
  const tube = new THREE.BoxGeometry(.26, .26, 1.1), nose = new THREE.ConeGeometry(.2, .42, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2), fin = new THREE.BoxGeometry(.8, .07, .26), ink = new THREE.BoxGeometry(.38, .38, 1.24);
  const pool = Array.from({ length: MAX }, () => { const g = new THREE.Group(), f = mk(fin, red, -.42), f2 = mk(fin, red, -.42); f2.rotation.z = Math.PI / 2; g.add(mk(tube, pale), mk(nose, red, .74), f, f2, mk(ink, HULL)); g.visible = false; scene.add(g); return { g, on: false, v: V(), d: 0 }; });
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, depthWrite: false, fog: false })); flash.visible = false; scene.add(flash); let flT = 0;
  // la mira: un aro con cruz que se pinta sobre el punto en el que va a dar
  const aim = new THREE.Group(); aim.visible = false; scene.add(aim);
  for (const [c, o, k] of [[0x111118, 1, .05], [0xffffff, 2, 0]]) {
    const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, fog: false }), add = (g, x = 0, y = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, 0); e.renderOrder = 20 + o; aim.add(e); };
    add(new THREE.RingGeometry(.78 - k, 1 + k, 28)); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add(new THREE.PlaneGeometry(x ? .5 + k * 2 : .18 + k * 2, x ? .18 + k * 2 : .5 + k * 2), x * 1.05, y * 1.05); add(new THREE.CircleGeometry(.14 + k, 10));
  }
  const near = [], dir = V(), at = V(), q = V(); let locked = false;
  const inBox = (x, y, z) => { for (const b of GB.near(x, z, near)) if (y < b.h && y > (b.y0 || 0) - .1 && Math.abs(x - b.x) <= b.hw && Math.abs(z - b.z) <= b.hd) return b; return null; };
  const under = (x, y, z) => y <= Math.max(0, groundH(x, z, y + .5));
  // hacia dónde se dispara: de frente y algo hacia abajo; cuanto más alto vuelas, más abajo apunta, para que siempre haya algo en la mira
  function look(from, yaw) {
    const alt = S.y - groundH(S.x, S.z, S.y), p = -.1 - clamp((alt - 6) / 130, 0, 1) * .42 + clamp(S.vy * .006, -.1, .1);
    dir.set(Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)); locked = false; at.copy(from).addScaledVector(dir, RANGE);
    for (let d = 5; d < RANGE; d += d < 60 ? 2 : 3.5) { q.copy(from).addScaledVector(dir, d); const b = inBox(q.x, q.y, q.z); if (b || under(q.x, q.y, q.z)) { locked = !!b; at.copy(q); break; } }
  }
  function boom(p, b) {
    const far = Math.hypot(p.x - S.x, p.y - S.y, p.z - S.z), gy = groundH(p.x, p.z, p.y + 1), low = p.y - gy < 4;
    if (b && megaOn() && (b.st || b.scar)) wreck(b, { x: p.x, y: Math.max(b.y0 || 0, Math.min(p.y - 1.8, b.h - 3)), z: p.z, vx: dir2.x * 62, vz: dir2.z * 62, t: LIVE.simT, hard: true }, true);
    if (low && megaOn()) megaShock(p.x, p.z, BLAST);
    AU.sfx('explo', p.x, p.y, p.z); S.trauma = Math.min(1, S.trauma + clamp(.55 - far / 160, .06, .5));
    for (let i = 0; i < 34; i++) { const a = rnd(0, TAU), e = rnd(-.5, 1), s = rnd(6, 20), c = Math.sqrt(1 - Math.min(1, e * e)); spawn(FIRE[i % 4], p, V(Math.cos(a) * c * s, e * s + 3, Math.sin(a) * c * s), rnd(.35, .85), rnd(.9, 2.3), { basic: true, drag: 3 }); }
    for (let i = 0; i < 14; i++) spawn(SMOKE[i % 3], V(p.x + rnd(-2, 2), p.y + rnd(-1, 2), p.z + rnd(-2, 2)), V(rnd(-3, 3), rnd(2, 6), rnd(-3, 3)), rnd(1.4, 2.8), rnd(1.6, 3.2), { drag: 1.6, grow: true });
    if (low) dustRing(p.x, gy, p.z, 16, 9, .9); flash.position.copy(p); flT = .22;
  }
  const dir2 = V();
  return {
    get aim() { return at; }, get n() { return pool.filter(m => m.on).length; },
    fire(from) {   // from: la boca del lanzador · false: no queda ninguno libre
      const m = pool.find(o => !o.on); if (!m) return false; m.on = true; m.d = 0; m.g.visible = true; m.g.position.copy(from);
      m.v.copy(at).sub(from).normalize().multiplyScalar(SPEED).add(q.set(S.vx * .4, 0, S.vz * .4)); m.g.lookAt(q.copy(from).add(m.v)); AU.sfx('misil', from.x, from.y, from.z);
      for (let i = 0; i < 7; i++) spawn(i % 2 ? 0xffe070 : 0xffffff, from, V(S.vx - m.v.x * .1 + rnd(-3, 3), S.vy + rnd(-2, 2), S.vz - m.v.z * .1 + rnd(-3, 3)), .22, rnd(.25, .5), { basic: true });
      return true;
    },
    look, show(on) { aim.visible = on; },
    draw() { if (!aim.visible) return; aim.position.copy(at); aim.quaternion.copy(camera.quaternion); aim.scale.setScalar(clamp(camera.position.distanceTo(at) * .03, .5, 7)); aim.children.forEach(o => { if (o.renderOrder === 22) o.material.color.setHex(locked ? 0xff1f3d : 0xffffff); }); },
    step(dt) {
      if (flT > 0) { flT -= dt; flash.visible = flT > 0; flash.scale.setScalar(3.5 + (1 - flT / .22) * 5); flash.material.opacity = clamp(flT / .22, 0, 1) * .8; }
      for (const m of pool) {
        if (!m.on) continue; const p = m.g.position, l = m.v.length() * dt, n = Math.ceil(l / 1.2); m.d += l; m.g.rotateZ(dt * 9); let hit = m.d > RANGE * 1.3, b = null;
        for (let i = 0; i < n && !hit; i++) { p.addScaledVector(m.v, dt / n); b = inBox(p.x, p.y, p.z); hit = !!b || under(p.x, p.y, p.z); }
        if (hit) { m.on = false; m.g.visible = false; dir2.copy(m.v).normalize(); if (Math.hypot(dir2.x, dir2.z) < .2) dir2.x = .2; boom(p, b); continue; }
        spawn(0xffb040, p, V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), .12, .34, { basic: true }); spawn(SMOKE[0], p, V(rnd(-.5, .5), rnd(0, .8), rnd(-.5, .5)), rnd(.5, .9), .3, { drag: 1, grow: true });
      }
    },
    clear() { for (const m of pool) { m.on = false; m.g.visible = false; } flash.visible = false; flT = 0; aim.visible = false; },
  };
}
