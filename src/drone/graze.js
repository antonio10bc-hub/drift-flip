// Drift Flip · rasantes: pasar rozando un edificio volando deprisa da puntos y recarga el turbo; en pleno tonel, el doble (DISENO.md §30.3).
import { V } from '../core/vec.js';
import { clamp, rnd } from '../core/math.js';
import { S } from '../game/state.js';

const FAST = 26, GAP = 2.8, TALL = 6, SIDE = 2, LONG = .5, REST = .3;   // m/s, como poco · m de aire entre el dron y la pared · alto y ancho del edificio que cuenta · s pegado a una fachada larga · s entre una y otra

export function createGraze({ GB, spawn, AU, pay }) {
  const near = [], seen = new Map(); let rest = 0;
  return {
    clear() { seen.clear(); },
    step(dt, R, high, roll, hit) {   // R, high: lo que ocupa el dron · hit: ha tocado algo, y ya no es una rasante
      rest -= dt; if (hit) { rest = .7; for (const e of seen.values()) e.done = true; }
      const ok = Math.hypot(S.vx, S.vz) > FAST, W = R + GAP; for (const e of seen.values()) e.now = false;
      for (const b of GB.range(S.x - W, S.z - W, S.x + W, S.z + W, near)) {
        const y0 = b.y0 || 0; if (b.dyn || b.h - y0 < TALL || Math.min(b.hw, b.hd) < SIDE || b.h < S.y + .7 || y0 > S.y + high) continue;
        const x = clamp(S.x, b.x - b.hw, b.x + b.hw), z = clamp(S.z, b.z - b.hd, b.z + b.hd), d = Math.hypot(S.x - x, S.z - z); if (d > W) continue;
        let e = seen.get(b); if (!e) seen.set(b, e = { min: 1e9, t: 0, roll: false, done: !ok || hit, x, z, now: true });
        e.now = true; e.t += dt; if (roll) e.roll = true; if (d < e.min) { e.min = d; e.x = x; e.z = z; }
        if (d > e.min + .6 || e.t > LONG) end(e, R, ok);
      }
      for (const [b, e] of seen) if (!e.now) { end(e, R, ok); seen.delete(b); }
    },
  };
  function end(e, R, ok) {
    if (e.done) return; e.done = true; if (!ok || rest > 0) return; rest = REST;
    for (let i = 0; i < 12; i++) spawn(i % 2 ? 0x8fe8ff : 0xffffff, V(e.x, S.y + rnd(0, 1.6), e.z), V(S.vx * .5 + rnd(-5, 5), rnd(-1, 6), S.vz * .5 + rnd(-5, 5)), rnd(.2, .4), rnd(.12, .28), { basic: true });
    AU.sfx('roce', e.roll); pay(clamp(1 - (e.min - R) / GAP, 0, 1), e.roll);
  }
}
