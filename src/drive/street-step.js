// Drift Flip · la calle al pasar: barrios, rompibles, coches aparcados, conos y lo que vuelve a su sitio.
import { rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { G } from '../game/constants.js';
import { bkGrid, bkGlass } from '../city/brk-index.js';
import { S, LIVE } from '../game/state.js';

export function createStreetStep({ groundH, cones, PARKED, FXL, spawn, dustRing, DEB, megaOn, AU, glassT, MBRK, inCasa, brkSmash, MRAIL, railHeal, dxStep, BRK_SP, zoneMsg, LATE }) {
  const qBk = [];
  // la calle al pasar: barrio nuevo, rompibles, coches aparcados, lo que vuelve a su sitio y conos
  function streetStep(dt, spd) {
    // cartel al cambiar de distrito
    const md = LATE.MODES.active();
    if (md.hasDistricts) { const dN = md.districtAt(S.x, S.z); if (S.dist !== dN) { if (S.dist && (LATE.BARRIOS.has(dN) || !LIVE.ZONES.includes(dN))) zoneMsg(LATE.ZNAME[dN]); S.dist = dN; } }   // si es nuevo, su nombre sale en grande

    // decorado pequeño rompible (árboles, farolas, bidones, palés, bolardos): estalla en voxels sin frenar en seco
    const BK = md.brk;   // rompibles del mapa en el que estás (indexados en Grid)
    if (spd > 3 && md.hasBreakables) for (const o of bkGrid(BK).near(S.x, S.z, qBk)) {
      if (o.broken) continue; const dx = o.x - S.x, dz = o.z - S.z, rr = o.r + 1.5;
      if (o.casa ? !inCasa(o, S.x, S.z) || S.y > o.h : dx * dx + dz * dz > rr * rr || S.y > o.h) continue;
      if (spd < BRK_SP.pole && S.grounded && megaOn() && !o.glass && o.h > 3) {   // árboles y farolas: muy despacio te paran, no se rompen
        const d = Math.hypot(dx, dz) || 1, vn = (S.vx * dx + S.vz * dz) / d; if (vn > 0) { S.vx -= dx / d * vn * 1.2; S.vz -= dz / d * vn * 1.2; } continue;
      }
      brkSmash(BK, o);
    }

    // coches aparcados que salieron volando (parkHit): caen y vuelven a su plaza al rato, cuando ya no estás cerca
    if (md.hasBreakables) for (const P of PARKED) {
      if (P.fly) {
        const f = P.fly; f.vy -= 26 * dt; P.g.position.x += f.vx * dt; P.g.position.y = Math.max(0, P.g.position.y + f.vy * dt); P.g.position.z += f.vz * dt;
        if (P.g.position.y > 0) { P.g.rotation.x += f.rx * dt; P.g.rotation.z += f.rz * dt; } else { f.vx *= .9; f.vz *= .9; f.vy = Math.abs(f.vy) > 4 ? -f.vy * .3 : 0; }
        if (megaOn() ? LIVE.simT - P.t > 10 && Math.hypot(S.x - P.x, S.z - P.z) > 10 : LIVE.simT - P.t > 30 && Math.hypot(S.x - P.x, S.z - P.z) > 70) { P.fly = null; P.g.position.set(P.x, 0, P.z); P.g.rotation.set(0, P.yaw, 0); P.box.h = 1.45; }
        continue;
      }
    }

    // los jarrones rotos se reponen al rato, cuando ya no estás cerca
    if (md.hasBreakables && LIVE.simT - glassT.r > .5) { glassT.r = LIVE.simT; for (const o of bkGlass(BK)) if (o.broken && LIVE.simT - o.t > 25 && Math.hypot(S.x - o.x, S.z - o.z) > 70) { BK.fix(o); FXL.push([LIVE.simT, 'B', o]); }
    }
    // destrucción masiva: lo roto vuelve rebobinado a los 10 s (aviso holográfico desde los 8 s), si no estás encima
    // escombros grandes en el camino: los apartas y das un saltito
    if (megaOn() && spd > 6 && LIVE.simT - (S.pushT || 0) > .25) { const m = DEB.push(S); if (m) { S.pushT = LIVE.simT; S.vx *= .985; S.vz *= .985; S.trauma = Math.min(1, S.trauma + .15); if (S.grounded && !S.grind && spd > 10) { S.vy = Math.max(S.vy, 2.5 + Math.min(3.5, m)); S.grounded = false; } AU.sfx('smash', 'crate', S.x, .5, S.z, .6); } }
    dxStep();
    const ghosts = [];
    for (let i = MRAIL.length - 1; i >= 0; i--) {   // barras rotas: aviso a los 8 s y vuelven rebobinadas a los 10 s si no estás cerca
      const k = MRAIL[i], age = LIVE.simT - k.t;
      if (k.asmT) { if (LIVE.simT - k.asmT > .6) { railHeal(k); MRAIL.splice(i, 1); } continue; }
      if (age < 8) continue;
      if (age < 10 || Math.hypot(S.x - k.x, S.z - k.z) < 6) { if (ghosts.length < 60) ghosts.push(...k.parts); continue; }
      k.asmT = LIVE.simT; DEB.assemble(k.parts, .6, 0);
    }
    if (md.hasBreakables && MBRK.size) for (const o of MBRK) {
      if (!o.broken) { MBRK.delete(o); continue; }
      if (o.asmT) { if (LIVE.simT - o.asmT > .6) { BK.fix(o); FXL.push([LIVE.simT, 'B', o]); o.asmT = 0; MBRK.delete(o); dustRing(o.x, 0, o.z, 6, 2.5, .5); } continue; }
      const age = LIVE.simT - o.t; if (age < 8) continue;
      const P = o._parts || (o._parts = BK.parts(o)); if (age < 10 || Math.hypot(S.x - o.x, S.z - o.z) < o.r + 5) { if (ghosts.length < 60) ghosts.push(...P); continue; }
      o.asmT = LIVE.simT; DEB.assemble(P, .6, 0);
    }
    // destrucción masiva: los agujeros y lo roto vuelven a los 10 s si no estás encima ni dentro
    if (LIVE.MEGA && !md.isRace) for (const a of LIVE.MEGA.update(LIVE.simT, S, ghosts)) { const cx = (a[0] + a[3]) / 2, cz = (a[2] + a[5]) / 2; LIVE.CITYFX?.restoreLed(a); LIVE.CDET?.restore(a); dustRing(cx, a[1], cz, 14, 5, 1.1); AU.sfx('smash', 'bush', cx, a[1] + 1, cz, .8); }

    // conos
    if (md.hasCones) for (const c of cones) {
      if (!c.g.parent || !c.g.parent.visible) continue;   // conos del otro mapa
      if (!c.fly) { const dx = c.g.position.x - S.x, dz = c.g.position.z - S.z; if (dx * dx + dz * dz < 4.4 && Math.abs(c.g.position.y - S.y) < 1.5 && spd > 2) {
        c.fly = true; c.v.set(S.vx * 1.15 + dx * 2, 5 + spd * .25, S.vz * 1.15 + dz * 2); c.w.set(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12));
        LIVE.score += 50; AU.sfx('smash', 'cone', c.g.position.x, .5, c.g.position.z, .5); for (let i = 0; i < 6; i++) spawn(0xf07a1c, c.g.position, V(rnd(-4, 4), rnd(2, 6), rnd(-4, 4)), .5, .2, { g: 20 }); } }
      else { c.v.y -= G * dt; c.g.position.addScaledVector(c.v, dt); c.g.rotation.x += c.w.x * dt; c.g.rotation.y += c.w.y * dt; c.g.rotation.z += c.w.z * dt;
        const h = groundH(c.g.position.x, c.g.position.z, c.g.position.y + .5); if (c.g.position.y < h) { c.g.position.y = h; c.v.y *= -.35; c.v.x *= .6; c.v.z *= .6; c.w.multiplyScalar(.6); } }
    }
  }

  return { streetStep };
}
