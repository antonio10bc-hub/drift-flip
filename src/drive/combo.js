// Drift Flip · combo: sumar trucos, equilibrio, cobrarlo o perderlo.
import { TAU, clamp, rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { S, RACE, LIVE } from '../game/state.js';
import { BEST, saveBest } from '../game/saved.js';

export function createCombo({ camera, CCITY, spawn, AU, HFX, STATS, mine, LATE }) {
  // trucos repetidos dentro del combo valen menos (100 %, 50 %, 25 %, 10 %) y desde la 3.ª vez no suben el multiplicador
  const REP = [1, .5, .25, .1];
  function addCombo(name, pts) {
    if (!S.combo) S.combo = { items: [], pts: 0, mult: 0 };
    const n = S.combo.items.filter(i => i === name).length; pts = Math.round(pts * REP[Math.min(n, 3)]);
    S.combo.items.push(name); S.combo.pts += pts; if (n < 2) { S.combo.mult++; }
    return pts;
  }
  // nombre del truco grande en pantalla (con sus puntos)
  function showTrick(name, pts) { S.trickEv = { name, pts, n: (S.trickEv ? S.trickEv.n : 0) + 1 }; HFX.trick(name, pts); }
  // equilibrio (grind y manual): tiende a irse a un lado; A/D lo corrigen. Devuelve true si se cae
  function balStep(m, dt, sIn, k) {
    m.balV += (m.bal * k * 2.2 + rnd(-1, 1) * 2.6 * k - sIn * 5.5) * dt;
    m.balV *= Math.exp(-1.2 * dt); m.bal += m.balV * dt;
    return Math.abs(m.bal) >= 1;
  }
  function bankCombo() {
    const c = S.combo; S.combo = null; if (!c || RACE.done) return;   // tras la meta conduce el piloto automático: sus trucos no puntúan
    const total = Math.round(c.pts * c.mult); LIVE.score += total; if (mine()) { STATS.add('combos'); STATS.max('mult', c.mult); LATE.METER.combo(total); }
    const hs = total >= 3000 ? .15 : total >= 1000 ? .1 : total >= 400 ? .06 : 0;   // hitstop: congela un instante al cobrar trucos grandes
    if (hs) { LIVE.hitstop = hs; camera.fov -= hs * 40; S.trauma = Math.min(1, S.trauma + hs * 3); }
    const rec = total > BEST.combo && total >= 500; if (total > BEST.combo) BEST.combo = total; saveBest();
    if (!RACE.on) CCITY.bank();
    HFX.bank(total, c.mult, rec, RACE.on && total >= 120); AU.sfx('bank', total, rec);
    LIVE.CITYFX?.onBank(total, c.mult);
    if (!RACE.on) LIVE.DRONES?.onBank(total, c.mult);   // combo grande: tus puntos en el cielo de Hongyadong
    if (RACE.on && total >= 120) raceTurbo(total);
  }
  // circuitos: el combo cobrado se convierte en velocidad (más combo, más empujón y más turbo)
  function raceTurbo(total) {
    const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
    if (total >= 600) { const lv = total >= 2500 ? 2 : 1; S.boostL = lv; S.boost = Math.max(S.boost, clamp(.6 + total / 2500, .6, 2.2)); LATE.turboKick(lv); AU.sfx('turbo', lv); S.trauma = Math.min(1, S.trauma + .3); return; }
    const k = clamp(total / 120, 1.5, 5); S.vx += fx * k; S.vz += fz * k; S.boost = Math.max(S.boost, .3 + total / 1500);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; spawn(i % 2 ? 0xffffff : 0xffe070, V(S.x, S.y + .5, S.z), V(Math.cos(a) * 9 - fx * 5, rnd(1, 3), Math.sin(a) * 9 - fz * 5), .25, .3, { basic: true }); }
  }
  function loseCombo() { if (S.combo && !RACE.done) { HFX.lose(S.combo.pts * S.combo.mult); AU.sfx('lose'); if (!RACE.on) CCITY.lose(); } S.combo = null; }

  return { addCombo, showTrick, balStep, bankCombo, loseCombo };
}
