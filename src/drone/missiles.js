// Drift Flip · los misiles del dron: salen de los dos lanzadores hacia donde marca la mira, abren agujeros en los edificios como si entraras a toda velocidad y barren lo que hay cerca (DISENO.md §30).
import * as THREE from 'three';
import { V } from '../core/vec.js';
import { clamp, rnd, TAU } from '../core/math.js';
import { S, LIVE } from '../game/state.js';

const SPEED = 105, RANGE = 260, MAX = 10, BLAST = 8, BIG = { speed: 78, blast: 24, hold: 3.8, fly: 5.6, at: [0, -1.3, .5] }, FIRE = [0xffffff, 0xffe070, 0xff9a2a, 0xff4a20], SMOKE = [0xe8e6e0, 0xb8b4ac, 0x6a6872];

// BIG: el enorme, que se carga manteniendo la R · m/s · m que alcanza · tamaño bajo el dron y volando · dónde cuelga
export function createMissiles({ foes, tilt, scene, camera, grad, HULL, GB, groundH, spawn, dustRing, AU, wreck, megaShock, megaOn }) {
  const red = new THREE.MeshToonMaterial({ color: 0xff1f3d, gradientMap: grad }), pale = new THREE.MeshToonMaterial({ color: 0xf4f4ec, gradientMap: grad });
  const mk = (g, m, z = 0) => { const o = new THREE.Mesh(g, m); o.position.z = z; return o; };
  const tube = new THREE.BoxGeometry(.26, .26, 1.1), nose = new THREE.ConeGeometry(.2, .42, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2), fin = new THREE.BoxGeometry(.8, .07, .26), ink = new THREE.BoxGeometry(.38, .38, 1.24);
  const pool = Array.from({ length: MAX + 1 }, (_, i) => { const g = new THREE.Group(), f = mk(fin, red, -.42), f2 = mk(fin, red, -.42); f2.rotation.z = Math.PI / 2; g.add(mk(tube, pale), mk(nose, red, .74), f, f2, mk(ink, HULL)); g.visible = false; scene.add(g); return { g, on: false, v: V(), d: 0, big: i === MAX }; });
  const held = new THREE.Group(), BM = pool[MAX]; held.add(...BM.g.children.map(o => o.clone())); held.position.set(...BIG.at); held.visible = false; held.userData.noMini = true; tilt.add(held);
  const hits = []; let hitT = 0, load = 0, full = false;   // reventones del enorme que faltan por dar: uno cada pocos pasos, para que se vea cómo se abre y no dé tirones
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, depthWrite: false, fog: false })); flash.visible = false; scene.add(flash); let flT = 0, flK = 1;
  // la mira: un aro con cruz que se pinta sobre el punto en el que va a dar
  const aim = new THREE.Group(); aim.visible = false; scene.add(aim);
  for (const [c, o, k] of [[0x111118, 1, .05], [0xffffff, 2, 0]]) {
    const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, fog: false }), add = (g, x = 0, y = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, 0); e.renderOrder = 20 + o; aim.add(e); };
    add(new THREE.RingGeometry(.78 - k, 1 + k, 28)); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add(new THREE.PlaneGeometry(x ? .5 + k * 2 : .18 + k * 2, x ? .18 + k * 2 : .5 + k * 2), x * 1.05, y * 1.05); add(new THREE.CircleGeometry(.14 + k, 10));
  }
  const arc = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.85, 40, 1, Math.PI / 2, -TAU), new THREE.MeshBasicMaterial({ color: 0x35d8ff, transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide })); arc.renderOrder = 23; arc.visible = false; aim.add(arc);   // lo cargado que va el enorme
  const near = [], dir = V(), at = V(), q = V(); let locked = false, foe = null;
  const inBox = (x, y, z) => { for (const b of GB.near(x, z, near)) if (y < b.h && y > (b.y0 || 0) - .1 && Math.abs(x - b.x) <= b.hw && Math.abs(z - b.z) <= b.hd) return b; return null; };
  const under = (x, y, z) => y <= Math.max(0, groundH(x, z, y + .5));
  // hacia dónde se dispara: de frente y algo hacia abajo; cuanto más alto vuelas, más abajo apunta, para que siempre haya algo en la mira
  function look(from, yaw) {
    const alt = S.y - groundH(S.x, S.z, S.y), p = -.1 - clamp((alt - 6) / 130, 0, 1) * .42 + clamp(S.vy * .006, -.1, .1);
    dir.set(Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)); locked = false; at.copy(from).addScaledVector(dir, RANGE);
    foe = foes.target(from, yaw); if (foe) { at.copy(foe.p); at.y += foe.cy; locked = true; return; }   // un dron de CERO delante: la mira se le pega
    for (let d = 5; d < RANGE; d += d < 60 ? 2 : 3.5) { q.copy(from).addScaledVector(dir, d); const b = inBox(q.x, q.y, q.z); if (b || under(q.x, q.y, q.z)) { locked = !!b; at.copy(q); break; } }
  }
  function boom(p, b) {
    const far = Math.hypot(p.x - S.x, p.y - S.y, p.z - S.z), gy = groundH(p.x, p.z, p.y + 1), low = p.y - gy < 4;
    if (b && megaOn() && (b.st || b.scar)) wreck(b, { x: p.x, y: Math.max(b.y0 || 0, Math.min(p.y - 1.8, b.h - 3)), z: p.z, vx: dir2.x * 62, vz: dir2.z * 62, t: LIVE.simT, hard: true }, true);
    if (low && megaOn()) megaShock(p.x, p.z, BLAST);
    AU.sfx('explo', p.x, p.y, p.z); S.trauma = Math.min(1, S.trauma + clamp(.55 - far / 160, .06, .5));
    for (let i = 0; i < 34; i++) { const a = rnd(0, TAU), e = rnd(-.5, 1), s = rnd(6, 20), c = Math.sqrt(1 - Math.min(1, e * e)); spawn(FIRE[i % 4], p, V(Math.cos(a) * c * s, e * s + 3, Math.sin(a) * c * s), rnd(.35, .85), rnd(.9, 2.3), { basic: true, drag: 3 }); }
    for (let i = 0; i < 14; i++) spawn(SMOKE[i % 3], V(p.x + rnd(-2, 2), p.y + rnd(-1, 2), p.z + rnd(-2, 2)), V(rnd(-3, 3), rnd(2, 6), rnd(-3, 3)), rnd(1.4, 2.8), rnd(1.6, 3.2), { drag: 1.6, grow: true });
    if (low) dustRing(p.x, gy, p.z, 16, 9, .9); flash.position.copy(p); flT = .22; flK = 1;
  }
  const dir2 = V();
  // el enorme: un agujero donde da, otros alrededor y uno en cada edificio que tenga cerca; un edificio con varios se viene abajo
  function bigBoom(p, b) {
    const gy = groundH(p.x, p.z, p.y + 1), sx = -dir2.z, sz = dir2.x, n = Math.hypot(sx, sz) || 1, R = BIG.blast * .7; AU.sfx('exploG', p.x, p.y, p.z); hits.length = 0; hitT = 0;
    if (b) for (const [l, u, d] of [[0, 0, 0], [7, 2, 1], [-7, -2, 1], [0, 8, 1], [0, -8, 1], [0, 1, 9]]) hits.push(V(p.x + sx / n * l + dir2.x * d, p.y + u, p.z + sz / n * l + dir2.z * d));
    for (const x of new Set([-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => [...GB.near(p.x + i * R, p.z + j * R, near)])))) {
      if (x === b || hits.length > 13 || !(x.st || x.scar)) continue; const c = V(clamp(p.x, x.x - x.hw + .3, x.x + x.hw - .3), clamp(p.y, (x.y0 || 0) + .5, Math.max((x.y0 || 0) + .5, x.h - .5)), clamp(p.z, x.z - x.hd + .3, x.z + x.hd - .3)); if (c.distanceTo(p) < R) hits.push(c);
    }
    if (megaOn() && p.y - gy < BIG.blast * .6) megaShock(p.x, p.z, BIG.blast);
    const far = Math.hypot(p.x - S.x, p.y - S.y, p.z - S.z); S.trauma = Math.min(1, S.trauma + clamp(1 - far / 300, .25, .8)); S.compV += clamp(3 - far / 50, 0, 2);
    for (let i = 0; i < 70; i++) { const a = rnd(0, TAU), e = rnd(-.4, 1), s = rnd(14, 46), c = Math.sqrt(1 - Math.min(1, e * e)); spawn(FIRE[i % 4], p, V(Math.cos(a) * c * s, e * s + 5, Math.sin(a) * c * s), rnd(.6, 1.5), rnd(2, 5), { basic: true, drag: 3 }); }
    for (let i = 0; i < 34; i++) spawn(SMOKE[i % 3], V(p.x + rnd(-6, 6), p.y + rnd(-2, 7), p.z + rnd(-6, 6)), V(rnd(-7, 7), rnd(5, 15), rnd(-7, 7)), rnd(2.4, 4.4), rnd(3, 6), { drag: 1.3, grow: true });
    if (p.y - gy < BIG.blast) { dustRing(p.x, gy, p.z, 30, 26, 1.8); dustRing(p.x, gy, p.z, 22, 15, 1.3); } flash.position.copy(p); flK = 3.2; flT = .3;
  }
  function chain() {
    const p = hits.shift(), b = megaOn() && inBox(p.x, p.y, p.z); if (!b || !(b.st || b.scar)) return;
    wreck(b, { x: p.x, y: Math.max(b.y0 || 0, Math.min(p.y - 1.8, b.h - 3)), z: p.z, vx: dir2.x * 75, vz: dir2.z * 75, t: LIVE.simT, hard: true }, true);
    for (let i = 0; i < 10; i++) spawn(FIRE[i % 4], p, V(rnd(-12, 12), rnd(0, 16), rnd(-12, 12)), rnd(.4, .9), rnd(1.4, 3), { basic: true, drag: 3 });
  }
  function launch(m, from, to, speed) {
    m.on = true; m.d = 0; m.g.visible = true; m.g.position.copy(from); m.v.copy(to).sub(from).normalize().multiplyScalar(speed).add(q.set(S.vx * .4, 0, S.vz * .4)); m.g.lookAt(q.copy(from).add(m.v));
  }
  return {
    get aim() { return at; }, get n() { return pool.filter(m => m.on).length; }, get busy() { return BM.on || hits.length > 0; },
    fire(from) {   // from: la boca del lanzador · false: no queda ninguno libre
      const m = pool.find(o => !o.on && !o.big); if (!m) return false; launch(m, from, at, SPEED); m.foe = foe; m.seen = false; AU.sfx('misil', from.x, from.y, from.z);
      for (let i = 0; i < 7; i++) spawn(i % 2 ? 0xffe070 : 0xffffff, from, V(S.vx - m.v.x * .1 + rnd(-3, 3), S.vy + rnd(-2, 2), S.vz - m.v.z * .1 + rnd(-3, 3)), .22, rnd(.25, .5), { basic: true });
      return true;
    },
    charge(k) { load = k; full = k >= 1; },   // 0: nada · 1: listo
    fireBig() {
      const p = held.getWorldPosition(V()); load = 0; full = false; launch(BM, p, at, BIG.speed); BM.foe = foe; BM.g.scale.setScalar(BIG.hold); AU.sfx('misilG', p.x, p.y, p.z);
      for (let i = 0; i < 26; i++) spawn(i % 3 ? FIRE[i % 4] : SMOKE[0], p, V(S.vx - BM.v.x * .25 + rnd(-8, 8), S.vy + rnd(-5, 5), S.vz - BM.v.z * .25 + rnd(-8, 8)), rnd(.3, .7), rnd(.6, 1.5), { basic: true, drag: 2 });
      return true;
    },
    look, show(on) { aim.visible = on; if (!on) { load = 0; held.visible = false; } },
    draw() {
      held.visible = load > 0; if (load > 0) { const s = Math.min(1, load), j = full ? .03 : .015 * s; held.scale.setScalar(BIG.hold * s * (2 - s)); held.position.set(BIG.at[0] + rnd(-j, j), BIG.at[1] + rnd(-j, j), BIG.at[2]); held.rotation.z += .02 + s * .14; }
      if (!aim.visible) return; arc.visible = load > 0; arc.geometry.setDrawRange(0, Math.round(40 * Math.min(1, load)) * 6); arc.material.color.setHex(full && LIVE.simT * 9 % 1 < .5 ? 0xffffff : full ? 0xff1f3d : 0x35d8ff);
      aim.position.copy(at); aim.quaternion.copy(camera.quaternion); aim.scale.setScalar(clamp(camera.position.distanceTo(at) * .03, .5, 7)); aim.children.forEach(o => { if (o.renderOrder === 22) o.material.color.setHex(locked ? 0xff1f3d : 0xffffff); });
    },
    step(dt) {
      if (hits.length && (hitT -= dt) <= 0) { hitT = .06; chain(); }
      if (flT > 0) { flT -= dt; flash.visible = flT > 0; flash.scale.setScalar(flK * (3.5 + (1 - Math.min(1, flT / .22)) * 5)); flash.material.opacity = clamp(flT / .22, 0, 1) * .8; }
      for (const m of pool) {
        if (!m.on) continue; const p = m.g.position, l = m.v.length() * dt, n = Math.ceil(l / 1.2); m.d += l; m.g.rotateZ(dt * (m.big ? 4 : 9)); if (m.big) m.g.scale.setScalar(Math.min(BIG.fly, m.g.scale.x + dt * 9)); let hit = m.d > RANGE * 1.3, b = null;
        if (m.foe && !m.big && !m.seen) { const k = foes.see(m.foe, m.v, m.foe.p.distanceTo(p)); if (k) m.seen = true; if (k > 0) m.foe = null; }   // te ha visto venir
        if (m.foe?.on) { dir2.copy(m.foe.p).sub(p); dir2.y += m.foe.cy; const v = m.v.length(); if (dir2.dot(m.v) > 0) { m.v.lerp(dir2.setLength(v), Math.min(1, dt * 9)).setLength(v); m.g.lookAt(dir2.copy(p).add(m.v)); } }
        for (let i = 0; i < n && !hit; i++) { p.addScaledVector(m.v, dt / n); b = inBox(p.x, p.y, p.z); hit = !!b || under(p.x, p.y, p.z) || (m.big ? foes.hit(p, 7, true) : foes.hit(p, 3.6)); }
        if (hit) { m.on = false; m.g.visible = false; dir2.copy(m.v).normalize(); if (Math.hypot(dir2.x, dir2.z) < .2) dir2.x = .2; if (m.big) foes.blast(p, BIG.blast); (m.big ? bigBoom : boom)(p, b); continue; }
        if (m.big) { for (let i = 0; i < 3; i++) spawn(FIRE[i + 1], p, V(rnd(-3, 3) - m.v.x * .15, rnd(-3, 3), rnd(-3, 3) - m.v.z * .15), rnd(.2, .4), rnd(1, 1.9), { basic: true }); spawn(SMOKE[m.d % 2 | 0], p, V(rnd(-1.5, 1.5), rnd(0, 2), rnd(-1.5, 1.5)), rnd(1.1, 1.9), 1.3, { drag: 1, grow: true }); continue; }
        spawn(0xffb040, p, V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), .12, .34, { basic: true }); spawn(SMOKE[0], p, V(rnd(-.5, .5), rnd(0, .8), rnd(-.5, .5)), rnd(.5, .9), .3, { drag: 1, grow: true });
      }
    },
    clear() { hits.length = 0; load = 0; full = held.visible = false; for (const m of pool) { m.on = false; m.g.visible = false; } flash.visible = false; flT = 0; aim.visible = false; },
  };
}
