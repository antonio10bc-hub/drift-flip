// Drift Flip · trucos en el aire, barras (engancharse y soltarse) y manual.
import { clamp, rnd, angDiff } from '../core/math.js';
import { RAIL_VMAX, G } from '../game/constants.js';
import { S, K, RACE } from '../game/state.js';
import { railMat, trickAxis, TR } from './trick-list.js';

export function createTricks({ GR_, qR, railAt, railNear, gradH, confetti, dustRing, AU, pop, mine, addCombo, showTrick, balStep, bankCombo, loseCombo, LATE }) {
  function startTrick(id) {
    const T = TR[id], fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), rx = -fz, rz = fx;
    if (S.grounded || S.grind) {
      const fromRail = !!S.grind;
      // desde la barra conserva la inercia de la barra (también la vertical: en una cuesta arriba sigue subiendo con ella)
      let climb = 0; if (!fromRail) { const [hx, hz] = gradH(S.x, S.z, S.y + .6); climb = clamp(hx * S.vx + hz * S.vz, 0, 30); }   // subiendo una rampa: el salto suma lo que sube el suelo (si no, la rampa te alcanza y cuenta como mal aterrizaje)
      S.vy = Math.max(11.5, G * T.dur * .56) + (fromRail ? S.vy : climb); S.grounded = false; S.trickGnd = !fromRail; S.compV -= 3.5; S.trauma = Math.min(1, S.trauma + .2);
      if (fromRail) {   // con A/D (o un barrel roll) el salto sale de lado: así se cambia a la barra paralela
        const sl = ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0), f = sl ? -sl : (T.lat || 0);
        if (f) { const sp = Math.hypot(S.vx, S.vz) || 1, rx2 = -S.vz / sp, rz2 = S.vx / sp; S.vx += rx2 * f * 6.5; S.vz += rz2 * f * 6.5; }   // lateral respecto a la marcha por la barra (no al morro: en slides va de lado)
        S.vx += S.grind.r.vx || 0; S.vz += S.grind.r.vz || 0; S.lastRail = S.grind.r; S.grind = null; S.railCd = .2; S.railTrick = true;
      }
      else { S.railTrick = false; if (S.drifting && S.driftT > 1.1 && !S.combo) addCombo('DRIFT', Math.round(S.driftScore)); if (T.lat) { S.vx += rx * T.lat * 7.5; S.vz += rz * T.lat * 7.5; } dustRing(S.x, S.y, S.z, 16, 7); if (S.drifting) LATE.endDrift(true); }
      AU.sfx('jump'); AU.sfx('trick', trickAxis(T));
    } else AU.sfx('trick', trickAxis(T));
    S.trick = { T, t: 0, done: false };
  }
  function snapRail(dt) {
    if (S.railCd > 0) return false;
    for (const r of GR_.near(S.x, S.z, qR)) {
      if (r === S.skipRail) continue;
      const n = railNear(r, S.x, S.z); if (!n) continue;
      let t = r.closed ? n.s : clamp(n.s, .3, r.len - .3), q = railAt(r, t);
      const Fx = Math.sin(S.yaw), Fz = Math.cos(S.yaw), Rx = -Fz, Rz = Fx, wx = S.x - q.x, wz = S.z - q.z;
      const cr = q.dx * Fz - q.dz * Fx;   // seno del ángulo entre barra y coche
      let off, lat;
      if (Math.abs(cr) < .35) {   // casi paralela: imán lateral hacia la barra
        lat = -(wx * Rx + wz * Rz); off = 0;
        if (Math.abs(lat) < 3.6 && S.y > q.h - .55 && S.y < q.h + 5) { const k = Math.min(1, dt * 7); S.x += Rx * lat * k; S.z += Rz * lat * k; }
      } else {   // cruzada: dónde corta la barra al eje del coche
        const tc = (wx * Fz - wz * Fx) / cr; off = (wx * q.dz - wz * q.dx) / cr; lat = 0;
        if (Math.abs(tc) > 3) continue; t = r.closed ? t + tc : clamp(t + tc, .3, r.len - .3); q = railAt(r, t);
      }
      if (Math.abs(lat) > 2.8 || Math.abs(off) > 2.4) continue;
      const yb = q.h - .25, vR = (S.vx * q.dx + S.vz * q.dz) * q.dh;   // la barra sube/baja bajo el coche: se compara en relativo
      if (S.vy - vR > 1 || !(S.prevY - vR * dt >= yb - .6 && S.y <= yb + .7)) continue;
      // eje de apoyo: delantero, centro o trasero según dónde cae la barra (en paralelo: cayendo en picado = morro, a medio truco = cola)
      let axle = Math.abs(cr) < .35 ? (S.trick && !S.trick.done ? -1.4 : S.vy < -8 ? 1.4 : 0) : off > .7 ? 1.4 : off < -.7 ? -1.4 : 0;
      if (S.trick && !S.trick.done) { if (S.trick.t / S.trick.T.dur < .5) continue; finishTrick(); }
      grabRail(r, t, q, axle, yb); return true;
    }
    return false;
  }
  // auto-enganche: yendo rápido y alineado hacia una barra (p. ej. saliendo de una rampa), se sube sola en vez de chocar
  function autoRail() {
    if (S.railCd > 0 || S.grind || S.wall || S.lip || S.mag) return false;
    const sp = Math.hypot(S.vx, S.vz); if (sp < 9) return false;
    if (S.trick && !S.trick.done && S.trick.t / S.trick.T.dur < .5) return false;
    const vx = S.vx / sp, vz = S.vz / sp;
    for (const ahead of [0, 1.2, 2.4]) {   // centro y morro: en barras empinadas el morro tropieza antes de que el centro llegue
      const px = S.x + vx * ahead, pz = S.z + vz * ahead;
      for (const r of GR_.near(px, pz, qR)) {
        if (r === S.skipRail || r.sky) continue;
        const n = railNear(r, px, pz); if (!n || n.d > (r.grab && n.s < 14 ? r.grab : 1.4)) continue;   // la entrada de un atajo engancha con más margen
        const q = railAt(r, n.s), cr = q.dx * vz - q.dz * vx; if (Math.abs(cr) > .5) continue;
        const vd = S.vx * q.dx + S.vz * q.dz, dir = Math.sign(vd);
        if (!r.closed && (dir > 0 ? r.len - n.s : n.s) < 2) continue;   // queda barra por delante
        const t = r.closed ? n.s - dir * ahead : clamp(n.s - dir * ahead, .3, r.len - .3), q0 = railAt(r, t), yb = q0.h - .25;
        const rel = q.h - S.y; if (rel < -1.2 || rel > 2.4 || yb - S.y > 1.6) continue;   // a la altura del coche: ni muy alta ni ya por debajo
        if (S.trick && !S.trick.done) finishTrick();
        grabRail(r, t, q0, 0, yb); return true;
      }
    }
    return false;
  }
  function grabRail(r, t, q, axle, yb) {
    const Fx = Math.sin(S.yaw), Fz = Math.cos(S.yaw);
    {
      const vd = (S.vx - (r.vx || 0)) * q.dx + (S.vz - (r.vz || 0)) * q.dz; let dir = Math.sign(vd);   // en barras que se mueven (tren, ballena...) cuenta la velocidad relativa
      if (Math.abs(vd) < 3) dir = Math.sign(Math.sin(S.yaw) * q.dx + Math.cos(S.yaw) * q.dz) || 1;
      const railYaw = Math.atan2(q.dx * dir, q.dz * dir), a = angDiff(S.yaw, railYaw), slide = Math.abs(a) > .75 && Math.abs(a) < 2.4;
      let spd = Math.max(Math.abs(vd), 11);
      if (S.trick) {   // truco cayendo en barra = acelerón (más fuerte si saltaste desde la propia barra)
        S.railChain = S.railTrick ? (S.railChain || 0) + 1 : 0;   // trucos encadenados de barra en barra sin tocar el suelo: cada uno empuja más
        spd = Math.min(RACE.on ? 64 : RAIL_VMAX, spd + (S.railTrick ? 11 + Math.min(S.railChain, 8) * 2 : 6)); S.boost = .7; pop('¡ACELERÓN!', '#ff1f3d'); AU.sfx('railBoost');
      } else S.railChain = 0;
      if (S.lastRail && S.lastRail !== r) { const p = addCombo('TRANSFER', 300); showTrick('¡TRANSFER!', p); S.trauma = Math.min(1, S.trauma + .15); }   // de una barra a otra sin tocar el suelo
      S.lastRail = null; S.railTrick = false; S.skipRail = null; LATE.awardSpin();
      S.grind = { r, dir, t, spd, slide, side: Math.sign(a) || 1, back: Math.abs(a) >= 2.4, axle, bal: rnd(-.2, .2), balV: rnd(-.6, .6), time: 0 };
      S.trick = null; S.vflip = null; S.grounded = false; S.vy = 0; S.x = q.x - Fx * axle; S.z = q.z - Fz * axle; S.y = yb; S.drifting = false;
      const GN = axle > 0 ? (slide ? 'NOSESLIDE' : 'NOSEGRIND') : axle < 0 ? (slide ? 'TAILSLIDE' : '5-0 GRIND') : (slide ? 'BOARDSLIDE' : 'GRIND');
      addCombo(GN, axle ? 200 : 150); S.cat = false;
      if (r.boss) { pop('¡ENCIMA DEL JEFE!', '#ff1f3d'); addCombo('JEFE', 400); } else if (r.sky) { pop(r.label || 'BARRA INFINITA', '#fff'); AU.sfx('sky'); } else if (r.label) { pop(r.label, '#fff'); addCombo(r.comboName, r.comboPts); }
      S.compV += 2; S.trauma = Math.min(1, S.trauma + .15);
      AU.sfx('grindOn', railMat(r), axle);
    }
  }
  function finishTrick() { const T = S.trick.T; S.trick.done = true; confetti(24); const p = addCombo(T.name, T.pts); showTrick(T.name + (p < T.pts ? ' ↓' : ''), p); S.sinceDone = 0; AU.sfx('trickDone', S.combo.mult); if (mine()) LATE.METER.trick(); }
  // ---- manual: S+W en el suelo, el coche va a dos ruedas y mantiene vivo el combo ----
  function manualStart() { S.manual = { t: 0, bal: rnd(-.15, .15), balV: rnd(-.5, .5) }; showTrick('MANUAL', addCombo('MANUAL', 120)); AU.sfx('manual'); }
  function manualStep(dt, thr, brk, hb, vf, sIn) {
    const want = thr && brk && !hb && vf > 6 && !S.drifting;
    if (!S.manual) { if (!want) return false; manualStart(); }
    if (!want) { endManual(true); return false; }
    const m = S.manual; m.t += dt; if (S.combo) S.combo.pts += 90 * dt;
    if (balStep(m, dt, sIn, .9 + m.t * .12)) { endManual(false); return false; }
    return true;
  }
  function endManual(ok) {
    S.manual = null;
    if (ok) bankCombo(); else { S.trauma = 1; S.compV += 3; loseCombo(); pop('¡TE CAÍSTE DEL MANUAL!', '#ff1f3d'); AU.sfx('manualFall'); }
  }

  return { startTrick, snapRail, autoRail, grabRail, finishTrick, manualStart, manualStep };
}
