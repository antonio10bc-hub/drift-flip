// Drift Flip · un paso de física del coche: mandos, movimiento según dónde va, derrape, muelles, efectos, calle, dibujo, cámara y HUD.
import { JOY } from '../input/mobile.js';
import { clamp, rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { TB_LO, TB_HI, TB_MAX, BANK_GRACE } from '../game/constants.js';
import { pickTrick } from './trick-list.js';
import { toWorld } from '../car/car-space.js';
import { S, K, pressed, N, RACE, LIVE } from '../game/state.js';

export function createDrive({
  gradH, BWALL, magStep, CAR, spawn, AU, reset, bankCombo, startTrick, wallStep, hopStep, exitWall, grindStep, rollStep, driveFx, streetStep, modelStep,
  driveHud, followCam, LATE,
}) {
  // P y O: otra vez desde la salida, o de vuelta a la pista (o a la pieza). true: este paso ya no simula nada más
  const HOLD_P = 500; let holdP = 0;
  function restartKeys() {
    if (RACE.on) {
      const now = performance.now(), again = () => { RACE.again = false; pressed.KeyP = false; holdP = 0; LATE.RHUD.hold(null); LATE.raceRespawn(true); return true; };
      if (RACE.again || (pressed.KeyP && (RACE.done || RACE.go === null))) return again();   // en la meta y en el semáforo, al instante
      if (pressed.KeyP) { pressed.KeyP = false; holdP = now; LATE.RHUD.hold(0); }   // en carrera hay que mantenerla: un toque sin querer no la tira
      if (holdP) { const k = (now - holdP) / HOLD_P; if (K.KeyP && k >= 1) return again(); if (K.KeyP) LATE.RHUD.hold(k); else { holdP = 0; LATE.RHUD.hold(null); } }
      if (pressed.KeyO) { pressed.KeyO = false; LATE.raceRespawn(false); return true; }
      return false;
    }
    holdP = 0; RACE.again = false;
    if (pressed.KeyP) { pressed.KeyP = false; if (LIVE.RETO?.again(S)) return true; LIVE.RIV?.cancel(); reset(); N.cur = N.run = N.guide = N.last = null; return true; }
    if (pressed.KeyO) { pressed.KeyO = false; LATE.restartPiece(); return true; }
    return false;
  }
  // trucos y paracaídas: lo pulsado un poco antes de tiempo se guarda y se usa en cuanto se puede
  function airKeys(dt) {
    if (S.grounded || S.wall) S.skipRail = null;
    if (pressed.Space && S.grounded && !S.grind && !S.lip) AU.sfx('hand');
    S.prevY = S.y; S.railCd = Math.max(0, S.railCd - dt); S.sinceDone += dt;
    S.landSpaceT = Math.max(0, (S.landSpaceT || 0) - dt);
    if (!S.grounded && pressed.Space) S.landSpaceT = .14;   // buffer corto para aterrizaje perfecto con Espacio
    // trucos (suelo, barra o aire) con input buffer de 110 ms para no perder pulsaciones en el labio
    if (pressed.KeyQ) S.trickBuf = { q: true, t: .11 };
    else if (pressed.KeyE) S.trickBuf = { q: false, t: .11 };
    if (JOY.trick) { S.trickBuf = { id: JOY.trick, t: .11 }; JOY.trick = null; }   // móvil: el deslizamiento ya dice qué truco es
    pressed.KeyQ = pressed.KeyE = false;
    if (S.trickBuf) {
      S.trickBuf.t -= dt;
      if (!S.lip && !S.mag && !LATE.LOC.ridingApex() && (!S.trick || S.trick.done)) { if (S.wall) exitWall(true); startTrick(S.trickBuf.id || pickTrick(S.trickBuf.q)); S.trickBuf = null; }
      else if (S.trickBuf.t <= 0) S.trickBuf = null;
    }
    // 1 en el aire: abre el paracaídas a mano (u otra vez para soltarlo; entonces no se vuelve a abrir solo hasta tocar algo)
    // pulsado en una barra o pared (justo antes de saltar) se guarda medio segundo y se abre al despegar
    if (pressed.Digit1 || pressed.Numpad1) { pressed.Digit1 = pressed.Numpad1 = false;
      if (S.chute) { S.chute = null; S.chuteCut = true; S.chuteReq = 0; AU.sfx('grindOff'); }
      else S.chuteReq = S.grounded ? 0 : .6; }
    if (S.chuteReq > 0) { S.chuteReq -= dt; if (!S.chute && !S.grounded && !S.grind && !S.wall && !S.lip && !S.mag && !LATE.LOC.ridingApex() && !S.vflip && !S.cat && !S.slam) { S.chuteReq = 0; S.chuteCut = false; LATE.openChute(); } }
  }
  // golpe contra algo: sacudida, chispas y sonido
  function crash(hitImp) {
    S.trauma = Math.min(1, S.trauma + hitImp / 25); S.w += rnd(-1, 1) * hitImp * .08; S.compV += hitImp * .08;
    const p = toWorld(0, .6, 2.3); for (let i = 0; i < 14; i++) spawn(i % 2 ? 0xffe070 : 0xffffff, p, V(rnd(-6, 6), rnd(2, 8), rnd(-6, 6)), .4, .14, { g: 25, basic: true });
    AU.sfx(BWALL.uHit.value > .9 ? 'holoZap' : 'crash', ...(BWALL.uHit.value > .9 ? [S.x, S.y + 1, S.z] : [clamp(hitImp / 25, .2, 1)])); if (S.drifting) LATE.endDrift(false);
  }
  // derrape: cuándo empieza y acaba, turbo que carga y cobro del combo al rodar en llano. Devuelve cómo se mueve el coche en este paso
  function driftStep(dt, thr, hb) {
    const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), vf = S.vx * fx + S.vz * fz, vl = S.vx * -fz + S.vz * fx;
    const spd = Math.hypot(S.vx, S.vz), slip = Math.atan2(Math.abs(vl), vf + .01);   // marcha atrás da > 90°: no es derrape
    let gHC = null; const getGradH = () => gHC || (gHC = gradH(S.x, S.z, S.y + .6));
    S.tapT = Math.max(0, (S.tapT || 0) - dt);
    if (!S.drifting && S.grounded && spd > 9 && vf > 4 && ((slip > .22 && !S.tapT) || (hb && Math.abs(S.sSm) > .3 && slip > .1))) { S.drifting = true; S.driftT = 0; S.turboT = S.tbBank || 0; S.tbBank = 0; S.driftScore = 0; S.noDrift = 0; AU.sfx('driftOn'); }
    if (S.drifting && !S.grounded) LATE.endDrift(true);   // en el aire, en barra o en un tubo no se acumula derrape
    if (S.drifting) {
      const [gx, gz] = getGradH();
      if (gx * gx + gz * gz > .1) LATE.endDrift(true);   // en rampas/tubos la gravedad empuja de lado: no es un derrape
    }
    if (S.drifting) {
      if (!thr && (S.turboT || 0) > TB_LO) { LATE.endDrift(true); }   // soltar W con turbo cargado: se dispara ya
    }
    if (S.drifting) {
      if ((S.driftT < 1.1 && S.driftT + dt >= 1.1) || (S.driftT < 2.6 && S.driftT + dt >= 2.6)) AU.sfx('turboReady', S.driftT < 1.1 ? 1 : 2);
      S.driftT += dt; if (!(S.turboCd > 0)) S.turboT = Math.min(TB_MAX, (S.turboT || 0) + dt * CAR.tune.turbo); S.driftScore += slip * spd * dt * 14; if (S.combo) S.combo.pts += slip * spd * dt * 6;
      if (slip < .1 || spd < 5 || vf < 1 || (slip > 1.35 && !hb)) { S.noDrift += dt; if (S.noDrift > .25) LATE.endDrift(true); } else S.noDrift = 0;
    }
    S.slip = S.drifting ? slip : 0;
    // tocar suelo plano cobra el combo, pero con un margen: da tiempo a enlazar con la barra, el salto o el manual siguiente
    if (S.combo && S.grounded && !S.drifting && !S.manual && !S.lip && !S.grind) { const [gx, gz] = getGradH(); if (gx * gx + gz * gz < .1) { S.bankT = (S.bankT || 0) + dt; if (S.bankT > BANK_GRACE) bankCombo(); } } else S.bankT = 0;
    const tT = S.turboT || 0, lvl = !S.drifting ? 0 : tT > TB_HI ? 2 : tT > TB_LO ? 1 : 0;
    return { fx, fz, vf, vl, spd, slip, lvl, getGradH };
  }
  const FLY = { k: 80, c: 8.5 };   // volando, todas igual: con peso, se pasa un poco y vuelve
  // suspensión, inclinación con la superficie y squash
  function springStep(dt, thr, { fx, fz, vf, vl, spd, getGradH }) {
    const aF = (vf - S.prevVf) / Math.max(dt, 1e-3); S.prevVf = vf;
    let pT;
    if (S.vflip) { const p = clamp(S.vflip.t / S.vflip.dur, 0, 1); pT = -(1 - 2 * p) * 1.25; }
    else pT = S.lip ? .45 : S.manual ? -.3 : S.grounded ? clamp(-aF * .0075, -.09, .09) : S.grind ? S.grind.axle * .09 : S.chute ? Math.sin(S.chute.t * 1.7 + 1) * .06 : clamp(-Math.atan2(S.vy, Math.max(spd, 5)) * .5, -.4, .4);
    let lT = S.grind ? S.grind.bal * (LIVE.blind ? .8 : .45) + Math.sin(performance.now() / 120) * .03 : S.manual ? S.manual.bal * .3 : S.lip ? S.lip.bal * .35 : S.grounded ? clamp(S.w * vf * .0055 + (S.drifting ? -Math.sign(vl) * .05 : 0), -.12, .12) : S.chute ? Math.sin(S.chute.t * 2.3 + 1) * -.08 : 0;
    const fly = LIVE.DRONE?.on; if (fly) { pT = S.pT + Math.sin(LIVE.simT * 1.9) * .018; lT = S.lT + Math.sin(LIVE.simT * 1.3) * .022; }
    const CF = fly ? FLY : CAR.fx;   // cada clase se mueve a su manera (solo lo visual): el truck se mece, el deportivo va duro, las rarezas son de gelatina
    S.pitchV += (CF.k * (pT - S.pitch) - CF.c * S.pitchV) * dt; S.pitch += S.pitchV * dt;
    S.leanV += (CF.k * (lT - S.lean) - CF.c * S.leanV) * dt; S.lean += S.leanV * dt;
    S.compV += (-CF.k * 1.4 * S.comp - CF.c * 1.1 * S.compV) * dt; S.comp += S.compV * dt; S.comp = clamp(S.comp, -.35, .4);
    S.trauma = Math.max(0, S.trauma - dt * 1.6);
    S.launch = thr && vf < 9 && S.grounded ? Math.min(1, S.launch + dt) : 0;
    {
      let tp = 0, tr = 0;
      if (S.grounded) { const [hx, hz] = getGradH(); tp = Math.atan(hx * fx + hz * fz); tr = Math.atan(hx * fz - hz * fx); }
      const k = Math.min(1, dt * (S.grounded ? 16 : 4)); S.surfP += (tp - S.surfP) * k; S.surfR += (tr - S.surfR) * k;
    }
  }
  function step(dt) {   // un paso de física
    const thr = K.KeyW || K.ArrowUp, brk = K.KeyS || K.ArrowDown, hb = K.Space;
    const sIn = JOY.on ? -JOY.x : ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0);   // móvil: giro analógico del joystick táctil
    S.sSm += (sIn - S.sSm) * Math.min(1, dt * (sIn ? 7 : 10));
    const D = LIVE.DRONE; D?.step(dt); if (restartKeys()) return;
    if (!D?.on) airKeys(dt);
    const keys = { thr, brk, hb, sIn }, fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), rx = -fz, rz = fx;
    let hitImp = 0;
    const apexRide = !RACE.on && LATE.LOC.ridingApex();
    if (S.grind || S.wall || S.lip || S.mag || apexRide) { S.chute = null; S.apex = null; S.chuteCut = false; }   // barra, pared, tubo o imán: se pliega y la caída se mide de nuevo desde ahí
    if (D?.on) hitImp = D.fly(dt, keys);   // modo dron (src/drone/drone.js)
    else if (S.grind) grindStep(dt, thr, sIn, rx, rz);
    else if (S.hop) hopStep(dt);
    else if (S.leap) LATE.LEAP.car(dt);   // salto de fe (src/race/leap.js): sin control hasta el final
    else if (S.mag) magStep(dt);
    else if (apexRide) {
      if (pressed.Space) S.elevBail = true;
      S.vx = S.vy = S.vz = 0; S.w = 0; S.grounded = false; S.airT = 0; S.drifting = false; S.trick = null; S.vflip = null;
      LATE.LOC.apexStep(dt);
    } else if (S.wall) wallStep(dt);
    else if (S.lip) LATE.lipStep(dt, sIn);
    else { hitImp = rollStep(dt, keys, fx, fz, rx, rz); if (hitImp === null) return; }
    if (S.grind && S.trick) S.trick = null;
    if (S.manual && !S.grounded) S.manual = null;   // despegó a medio manual: el combo sigue en el aire
    pressed.Space = false;
    S.boost = Math.max(0, S.boost - dt); S.turboCd = Math.max(0, (S.turboCd || 0) - dt);   // cooldown tras lanzar turbo de derrape
    if (S.boost <= 0) S.boostL = 0;
    if (hitImp > 4) crash(hitImp);
    const mov = driftStep(dt, thr, hb), { spd, slip, lvl } = mov;
    springStep(dt, thr, mov);
    const { burn, slide } = driveFx(dt, keys, mov);
    streetStep(dt, spd);
    LATE.extrasStep(dt, spd);
    modelStep(dt, brk, hb, mov);
    followCam(dt, apexRide, mov);
    driveHud(dt, spd, lvl);
    S.skid = slide ? (S.drifting ? clamp(slip * 1.2 + .15, 0, 1) * clamp(spd / 20, .3, 1) : burn ? .8 : hb ? .6 * clamp(spd / 20, .3, 1) : .45) : 0; S.slipping = burn || (S.grounded && (S.drifting || (hb && spd > 4)));
  }

  return { step };
}
