// Drift Flip · extras en marcha: letras que se cogen, carteles que se rompen y rampas hidráulicas.
import { LET_T, LET_FLY } from './holo-letters.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { S, LIVE } from '../game/state.js';

export function createExtrasStep({ camera, letterPos, CRANE, catSpot, car, FXL, spawn, DEB, AU, mine, addCombo, showTrick, METER, BARRIOS, MODES }) {
  function lettersFx(dt) {   // en cada fotograma (también en la repetición): posición, flotar y deshacerse al cogerla
    const k = 1 - Math.exp(-dt * 16);
    for (const L of LIVE.EX.letters) {
      if (L.a <= 0) continue; if (!L.W.got.has(L.i)) { if (L.rail) letterPos(L); continue; }
      L.a = Math.max(0, L.a - dt / LET_T); if (L.a < .3 || LIVE.running === false) continue;   // cogida: se viene con el coche, por encima, hasta que se va en un hilo de luz
      L.x += (car.position.x + S.vx * .06 - L.x) * k; L.y += (car.position.y + 2.6 - L.y) * k; L.z += (car.position.z + S.vz * .06 - L.z) * k;
    }
    LIVE.EX.holo.update(LIVE.simT);
  }
  function extrasStep(dt, spd) {
    const md = MODES.active();
    if (md.isRace) return;
    // rampas hidráulicas
    if (md.hasPops) for (const p of LIVE.EX.pops) {
      const d = Math.hypot(S.x - p.x, S.z - p.z), up = d < 48;
      const k = clamp(p.k + (up ? 2.2 : -1.2) * dt, .05, 1);
      if (up && !p.up && k > .1) { AU.sfx('magGrab', p.x, 1, p.z); p.up = true; } else if (!up && k < .1) p.up = false;
      if (k !== p.k) { p.k = k; p.s.H = 2.8 * k; p.g.scale.y = k; }
    }
    // carteles: se rompen al atravesarlos y suman al combo
    for (const s of md.signs) {
      if (s.broken) { if (LIVE.simT - s.t > 30 && Math.hypot(S.x - s.x, S.z - s.z) > 80) { s.broken = false; s.g.visible = true; FXL.push([LIVE.simT, 'C', s]); } continue; }
      const dx = S.x - s.x, dz = S.z - s.z, a = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw), l = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw);
      if (Math.abs(a) > 1.6 || Math.abs(l) > 3.2 * s.sc || Math.abs(S.y + .7 - s.y) > 2.2 * s.sc || spd < 4) continue;
      s.broken = true; s.t = LIVE.simT; s.g.visible = false; FXL.push([LIVE.simT, 'c', s]);
      const p = addCombo('CARTEL', s.sc > 1 ? 600 : 250); showTrick(s.sc > 1 ? '¡CARTELAZO!' : '¡CARTEL ROTO!', p); S.trauma = Math.min(1, S.trauma + .3 * s.sc); LIVE.hitstop = Math.max(LIVE.hitstop, .05 * s.sc);
      AU.sfx('smash', 'crate', s.x, s.y, s.z, 1.6 * s.sc);
      DEB.frac(s.parts, { x: S.x, z: S.z, vx: S.vx, vz: S.vz, gy: s.y - 1.2 * s.sc - 3 }, { size: 2 * s.sc, H: 4 * s.sc, k: 1.1 });   // el cartel se parte en placas grandes y los postes en tramos
      for (let i = 0; i < 8; i++) spawn(s.cols[i % 2], V(s.x + rnd(-2, 2) * s.sc, s.y + rnd(-1, 1) * s.sc, s.z), V(S.vx * rnd(.3, .7) + rnd(-4, 4), rnd(2, 6), S.vz * rnd(.3, .7) + rnd(-4, 4)), rnd(.6, 1), rnd(.12, .25), { g: 26 });
    }
    // letras
    if (md.hasLetters) for (const L of LIVE.EX.letters) {
      if (L.W.got.has(L.i)) continue;
      if (L.cat && !S.mag && !S.cat && L.key !== CRANE.n) { L.key = CRANE.n; const q = catSpot(CRANE.cat[CRANE.n % CRANE.cat.length]); L.x = q.x; L.y = q.y; L.z = q.z; }   // sigue al próximo destino de la grúa
      if (L.rail) letterPos(L);
      if (L.off || Math.hypot(S.x - L.x, S.y + .6 - L.y - (L.cat ? 0 : .5), S.z - L.z) > 3.6) continue;   // la letra es grande: rozarla vale
      const Q = L.W, at = V(L.x, L.y, L.z); Q.got.add(L.i); BARRIOS.hide(); if (mine()) METER.track('letter_found', { palabra: Q.w, lleva: Q.got.size, total: Q.w.length }); try { localStorage.setItem(Q.key, JSON.stringify([...Q.got])); } catch (e) {}
      if (mine()) LIVE.EX.word.show({ w: Q.w, got: Q.got, i: L.i, css: Q.css, prize: Q.prize, fly: LET_T * LET_FLY, at: () => { const p = V(L.x, L.y + 2.2, L.z).project(camera), ok = p.z < 1; return { x: ok ? clamp((p.x + 1) / 2, .05, .95) * innerWidth : innerWidth / 2, y: ok ? clamp((1 - p.y) / 2, .08, .9) * innerHeight : innerHeight / 2 }; } });
      for (let i = 0; i < 30; i++) spawn(i % 3 ? L.col : 0xffffff, at, V(S.vx * .5 + rnd(-6, 6), rnd(2, 8), S.vz * .5 + rnd(-6, 6)), rnd(.6, 1.1), rnd(.18, .38), { g: 12, basic: true });
      for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; spawn(i % 4 ? L.col : 0xffffff, at, V(S.vx * .7 + Math.cos(a) * 13, rnd(-.5, 1), S.vz * .7 + Math.sin(a) * 13), rnd(.35, .6), rnd(.14, .26), { basic: true, drag: 2 }); }   // anillo que se abre
      S.trauma = Math.min(1, S.trauma + .22);
      if (Q.got.size === Q.w.length) { LIVE.score += Q.prize; AU.sfx('sky'); } else LIVE.score += 500;
      AU.sfx('letra');
    }
  }

  return { lettersFx, extrasStep };
}
