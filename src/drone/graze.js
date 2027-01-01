// Drift Flip · rasantes: pasar rozando un edificio volando deprisa da puntos, un golpe de nitro y recarga el turbo; en pleno tonel, el doble (DISENO.md §30.3).
// Mientras rozas, el aire de los rotores deja tres líneas de luz en la fachada y chispas; al completarla, se encienden y una onda se abre en la pared.
import * as THREE from 'three';
import { V } from '../core/vec.js';
import { clamp, rnd } from '../core/math.js';
import { S } from '../game/state.js';

const FAST = 26, GAP = 2.8, TALL = 6, SIDE = 2, LONG = .5, REST = .3, FADE = .7, WAVE = .5, CY = 0x35d8ff, HOT = 0xffe070;   // m/s, como poco · m de aire entre el dron y la pared · alto y ancho del edificio que cuenta · s pegado a una fachada larga · s entre una y otra · s que tardan en irse las líneas y la onda

export function createGraze({ scene, GB, spawn, AU, pay }) {
  const near = [], seen = new Map(), all = new THREE.Group(), to = V(); all.userData.noMini = true; scene.add(all); let rest = 0;
  const light = o => new THREE.MeshBasicMaterial({ color: CY, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const line = new THREE.BoxGeometry(.1, .16, 1).translate(0, 0, .5), ringG = new THREE.RingGeometry(.82, 1, 40), discG = new THREE.RingGeometry(.35, .5, 40);
  const marks = Array.from({ length: 4 }, () => {
    const g = new THREE.Group(), m = light(1), w = new THREE.Group(), wm = light(1); for (const y of [.1, .75, 1.4]) { const o = new THREE.Mesh(line, m); o.position.y = y; g.add(o); } w.add(new THREE.Mesh(ringG, wm), new THREE.Mesh(discG, wm));
    g.visible = w.visible = false; all.add(g, w); return { g, m, w, wm, a: V(), e: null, t: 0, wt: 0, won: false };
  });
  function out(e) { const k = e.k; if (!k) return; e.k = null; k.e = null; k.t = Math.min(k.t, FADE); }   // suelta sus líneas: se apagan solas
  function draw(dt) {
    for (const k of marks) {
      if (k.e) { const c = k.e; to.set(c.cx + c.nx * .15, S.y, c.cz + c.nz * .15); const l = to.distanceTo(k.a); if (l > .3) { k.g.visible = true; k.g.position.copy(k.a); k.g.lookAt(to); k.g.children.forEach((o, i) => { o.scale.z = l * (1 - i * .12); }); } k.m.opacity = .55; k.m.color.setHex(CY); }
      else if (k.t > 0) { k.t -= dt; const u = clamp(k.t / FADE, 0, 1); k.m.opacity = u * (k.won ? 1 : .4); k.m.color.setHex(k.won && u > .6 ? 0xffffff : k.won ? HOT : CY); for (const o of k.g.children) o.scale.y = k.won ? .3 + u * 2.6 : 1; if (k.t <= 0) k.g.visible = false; }
      if (k.wt > 0) { k.wt -= dt; const u = 1 - clamp(k.wt / WAVE, 0, 1), o = 1 - (1 - u) ** 3; k.w.scale.setScalar(.6 + o * (k.big ? 11 : 7.5)); k.wm.opacity = (1 - u) ** 1.5; if (k.wt <= 0) k.w.visible = false; }
    }
  }
  return {
    clear() { seen.clear(); for (const k of marks) { k.e = null; k.t = k.wt = 0; k.g.visible = k.w.visible = false; } },
    show(v) { all.visible = v; },
    step(dt, R, high, roll, hit) {   // R, high: lo que ocupa el dron · hit: ha tocado algo, y ya no es una rasante
      rest -= dt; if (hit) { rest = .7; for (const e of seen.values()) { e.done = true; out(e); } }
      const ok = Math.hypot(S.vx, S.vz) > FAST, W = R + GAP; for (const e of seen.values()) e.now = false;
      for (const b of GB.range(S.x - W, S.z - W, S.x + W, S.z + W, near)) {
        const y0 = b.y0 || 0; if (b.dyn || b.h - y0 < TALL || Math.min(b.hw, b.hd) < SIDE || b.h < S.y + .7 || y0 > S.y + high) continue;
        const x = clamp(S.x, b.x - b.hw, b.x + b.hw), z = clamp(S.z, b.z - b.hd, b.z + b.hd), d = Math.hypot(S.x - x, S.z - z); if (d > W || d < .01) continue;
        const side = Math.abs(S.x - x) > Math.abs(S.z - z), nx = side ? Math.sign(S.x - x) : 0, nz = side ? 0 : Math.sign(S.z - z);   // hacia dónde mira esa pared
        let e = seen.get(b); if (!e) { seen.set(b, e = { min: 1e9, t: 0, roll: false, done: !ok || hit, k: null }); const k = !e.done && rest < .1 && marks.find(m => !m.e && m.t <= 0 && m.wt <= 0); if (k) { e.k = k; k.e = e; k.t = FADE; k.won = false; k.a.set(x + nx * .15, S.y, z + nz * .15); for (const o of k.g.children) o.scale.y = 1; } }
        e.now = true; e.t += dt; if (roll) e.roll = true; e.cx = x; e.cz = z; e.nx = nx; e.nz = nz; e.min = Math.min(e.min, d);
        if (!e.done) for (let i = 0; i < 2; i++) spawn(i ? HOT : 0x8fe8ff, V(x + nx * .2, S.y + rnd(0, 1.6), z + nz * .2), V(S.vx * rnd(.1, .5) + nx * rnd(1, 7), rnd(-2, 5), S.vz * rnd(.1, .5) + nz * rnd(1, 7)), rnd(.2, .45), rnd(.08, .2), { basic: true, g: 16 });
        if (d > e.min + .6 || e.t > LONG) end(e, R, ok);
      }
      for (const [b, e] of seen) if (!e.now) { end(e, R, ok); seen.delete(b); }
      draw(dt);
    },
  };
  function end(e, R, ok) {
    if (e.done) return; e.done = true; const k = e.k; out(e); if (!ok || rest > 0) return; rest = REST; const y = S.y + .7;
    if (k) { k.won = true; k.big = e.roll; k.t = FADE; k.wt = WAVE; k.wm.color.setHex(e.roll ? HOT : CY); k.w.visible = true; k.w.position.set(e.cx + e.nx * .2, y, e.cz + e.nz * .2); k.w.lookAt(e.cx + e.nx * 5, y, e.cz + e.nz * 5); }
    for (let i = 0; i < (e.roll ? 34 : 20); i++) { const u = rnd(-1, 1), v = rnd(-1, 1); spawn([0xffffff, 0x8fe8ff, HOT][i % 3], V(e.cx + e.nx * .3, y, e.cz + e.nz * .3), V(S.vx * .6 + e.nz * u * 13 + e.nx * rnd(2, 9), v * 12 + 2, S.vz * .6 + e.nx * u * 13 + e.nz * rnd(2, 9)), rnd(.25, .55), rnd(.12, .3), { basic: true, g: 10 }); }
    AU.sfx('roce', e.roll); pay(clamp(1 - (e.min - R) / GAP, 0, 1), e.roll);
  }
}
