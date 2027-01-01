// Drift Flip · el coche dibujado y el HUD de conducir, al final de cada paso.
import { TAU, clamp } from '../core/math.js';
import { setSty } from '../core/dom.js';
import { BANK_GRACE } from '../game/constants.js';
import { BEST, saveBest } from '../game/saved.js';
import { S, LIVE } from '../game/state.js';

export function createDriveView({ groundH, CAR, car, tilt, body, wheels, tailSet, chuteVis, shadow, elBal, elBalN, SPDO, HFX, LATE }) {
  // el coche dibujado: postura, truco, carrocería, ruedas, luces, paracaídas y sombra
  function modelStep(dt, brk, hb, { vf, spd }) {
    S.manK += ((S.manual ? 1 : 0) - S.manK) * Math.min(1, dt * 10);
    let wr = 0; if (S.wall) wr = -Math.sign(Math.cos(S.yaw) * S.wall.n[0] - Math.sin(S.yaw) * S.wall.n[1]) * Math.PI / 2 * .92;   // ruedas contra la pared
    S.wallRoll += (wr - S.wallRoll) * Math.min(1, dt * 14);
    car.position.set(S.x, S.y + S.manK * .42, S.z); car.rotation.y = S.yaw;
    let tR = 0, tP = 0, tY = 0;
    if (S.trick) { const p = S.trick.done ? 1 : clamp(S.trick.t / S.trick.T.dur, 0, 1), e = (1 - (1 - p) ** 2.4) * TAU, T = S.trick.T; tR = (T.roll || 0) * e; tP = (T.pitch || 0) * e; tY = (T.yaw || 0) * e; }
    tR += LIVE.DRONE?.roll || 0;   // el tonel del dron
    tilt.rotation.set(S.pitch - S.surfP + tP, tY, S.lean + S.surfR + tR + S.wallRoll);
    if (S.leap) LATE.LEAP.tilt(tilt);
    body.scale.set(1 + S.comp * .5, 1 - S.comp, 1 + S.comp * .25); body.position.y = -S.comp * .2;
    { const CF = CAR.fx; body.rotation.set(S.pitch * Math.max(.45, CF.roll) * .7, 0, S.lean * Math.max(.4, CF.roll));   // la carrocería se mece sobre las ruedas
      if (CF.bob && S.grounded) body.position.y += Math.abs(Math.sin(LIVE.simT * 13)) * CF.bob * clamp(spd / 20, 0, 1); }
    const dk = LIVE.DRONE?.k || 0; if (dk) { body.rotation.x *= 1 - dk; body.rotation.z *= 1 - dk; }   // con la carcasa puesta va sujeto: se inclina todo junto
    for (const w of wheels) { w.sp.rotation.x += (S.grind || dk ? 0 : vf) * dt / .36; if (w.front) w.piv.rotation.y = S.sSm * .45; }
    tailSet(brk || hb, vf < -.5, groundH(S.x, S.z, S.y + .6));
    S.chV += (((S.chute ? 1 : 0) - S.chK) * (S.chute ? 160 : 90) - (S.chute ? 9 : 16) * S.chV) * dt; S.chK = Math.max(0, S.chK + S.chV * dt); chuteVis(S.chK, S.chute ? S.chute.t : 0);
    const sh = groundH(S.x, S.z, S.y + .6); shadow.position.set(S.x, sh + .05, S.z); shadow.rotation.z = S.yaw; const hk = clamp(1 - (S.y - sh) / 12, .3, 1); shadow.scale.setScalar(.7 + hk * .3); shadow.material.opacity = .5 * hk;
  }
  function driveHud(dt, spd, lvl) {
    SPDO.speed(Math.round(spd * 3.6));
    if (LIVE.score > BEST.score) { BEST.score = LIVE.score; LIVE.bestDirty = true; }
    if (LIVE.bestDirty && !S.combo && performance.now() - LIVE.bestSaveT > 2000) saveBest();
    LATE.turboHud(lvl);
    HFX.step(dt, S.combo, clamp((S.bankT || 0) / BANK_GRACE, 0, 1), S.drifting && S.driftT > .3 ? S.driftScore : null, lvl);
    const bm = S.grind || S.manual || S.lip; if (elBal.hidden !== !bm) elBal.hidden = !bm; if (bm) { setSty(elBalN, 'left', (50 + clamp(bm.bal, -1, 1) * 50).toFixed(1) + '%'); setSty(elBalN, 'background', Math.abs(bm.bal) > .7 ? '#d83a4a' : '#f4f4e8'); }
  }

  return { modelStep, driveHud };
}
