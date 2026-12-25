// Drift Flip · el coche rodando o en el aire, y la caída al agua.
import { SOUTH_LIMIT, NORTH_LIMIT } from '../city/city-grid.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { VMAX, RACE_VMAX, ACC, G, WORLD } from '../game/constants.js';
import { SET } from '../game/saved.js';
import { S, K, N, RACE, AIR, LIVE } from '../game/state.js';

export function createRoll({
  GS, qS, qpH, surfLocal, groundH, gradH, BWALL, parkHit, CAR, CHUTE_MIN, CHUTE_VY, spawn, megaOn, AU, BRK_SP, groundWall, megaHit, megaThru, camPos,
  camLook, camYaw, pop, loseCombo, glance, blocked, ceilHit, snapRail, autoRail, finishTrick, manualStep, turnWallNear, tryWall, cityWallEdge, LATE,
}) {
  // rodando o en el aire: motor, giro, agarre, choques, tubos, gravedad y aterrizaje. Devuelve la fuerza del golpe (0: ninguno) o null si ha acabado en el agua
  function rollStep(dt, { thr, brk, hb, sIn }, fx, fz, rx, rz) {
    let vf = S.vx * fx + S.vz * fz, vl = S.vx * rx + S.vz * rz;
    const spd0 = Math.hypot(vf, vl);
    let hitImp = 0;
    if (S.grounded) {
      if (!manualStep(dt, thr, brk, hb, vf, sIn)) {
      if (thr) { if (vf < 0) vf += 30 * dt; else vf += ACC * (1 - clamp(vf / VMAX, 0, 1) ** 2) * dt; }
      if (brk) { if (vf > .5) vf -= 34 * dt; else vf = Math.max(vf - 14 * dt, -12); }
      if (!thr && !brk) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 3.5 * dt);
      }
      vf -= vf * .1 * dt;
      if (S.boost > 0) { const bk = RACE.on ? clamp(1 - Math.max(0, vf - 48) / 20, .15, 1) : 1; vf += (S.boostL === 2 ? 58 : S.boostL === 1 ? 42 : 26) * bk * dt; }
      if (RACE.on && vf > 55) vf -= (vf - 55) * 1.4 * dt;   // resistencia suave por encima de ~200 km/h en circuito
      const spdK = clamp(Math.abs(vf) / 7, 0, 1), hiK = 1 - .38 * clamp(Math.abs(vf) / VMAX, 0, 1);
      let tw = S.sSm * 2.4 * (SET.sens / 100) * spdK * hiK * (vf < -.5 ? -1 : 1) * (S.manual ? .5 : 1);
      if (hb) tw *= 1.8; else if (S.drifting) tw *= 1.4;
      if (S.drifting && S.slip > .85) tw *= clamp((1.25 - S.slip) / .4, -.6, 1);   // contravolante automático: el derrape no se convierte en trompo
      S.w += (tw - S.w) * Math.min(1, dt * (S.drifting || hb ? 5 : 12));
      const wetK = LIVE.LIGHT_C ? clamp(Math.max(LIVE.LIGHT_C.wet || 0, LIVE.LIGHT_C.rain || 0), 0, 1) : 0;
      const gt = (hb ? .8 : S.drifting ? 2.3 * CAR.tune.drift : 13) * (RACE.on ? RACE.grip : AIR.X.slip(S)) * (1 - wetK * .16);   // puesta a punto + mojado en lluvia: derrape más fluido
      S.grip = gt < S.grip ? gt : S.grip + (gt - S.grip) * Math.min(1, dt * 2.5);
      const vl0 = vl; vl *= Math.exp(-S.grip * dt);
      if (vf > 2 && vf < VMAX * 1.05 && S.grip < 12.5) vf += Math.abs(vl0 - vl) * .6;   // al recuperar agarre, la velocidad lateral pasa a la marcha
      if (hb || S.drifting) { const m = spd0 * (1 - (hb ? .12 : .05) * dt); if (vf > 2) vf = Math.sqrt(Math.max(0, m * m - vl * vl)); }
    } else {
      S.spinK = sIn ? Math.min(1, S.spinK + dt * 2.5) : 0;
      if (!S.vflip) S.w += (S.sSm * (1.6 + S.spinK * 4) * (SET.sens / 100) * (S.chute ? .3 : 1) - S.w) * Math.min(1, dt * 5);   // con paracaídas solo se gira despacio
      if (!S.cat) vf -= vf * .05 * dt;
      if (S.chute) { const k = Math.exp(-.8 * dt); vf *= k; vl *= k; }   // el paracaídas frena también en horizontal   // la catapulta no pierde velocidad: cae justo en el destino
    }
    S.vx = fx * vf + rx * vl; S.vz = fz * vf + rz * vl;
    if (RACE.on) { const hs = Math.hypot(S.vx, S.vz); if (hs > RACE_VMAX) { const f = RACE_VMAX / hs; S.vx *= f; S.vz *= f; } }
    if (S.grounded) {   // la gravedad tira cuesta abajo en rampas y tubos
      const [hx, hz] = gradH(S.x, S.z, S.y + .6), g2 = hx * hx + hz * hz;
      if (g2 > .001 && g2 < 40) { S.vx -= G * hx / (1 + g2) * dt; S.vz -= G * hz / (1 + g2) * dt; }
    }
    if (S.vflip) { const v = S.vflip; v.t += dt; const p = clamp(v.t / v.dur, 0, 1); S.yaw = v.from + v.dir * Math.PI * (p * p * (3 - 2 * p)); }
    else { S.yaw += S.w * dt; if (!S.grounded) S.airYaw += S.w * dt; }

    // movimiento con colisiones por ejes
    const ox = S.x, oz = S.z, nx = S.x + S.vx * dt, nz = S.z + S.vz * dt;
    if (autoRail()) { /* se sube a la barra */ }
    else {
      if (S.y < .9 && Math.hypot(S.vx, S.vz) > (megaOn() ? BRK_SP.car : 13)) parkHit(nx, nz);   // coche aparcado: a más de 13 m/s sale volando en vez de pararte (en destrucción masiva, un poco antes)
      const blk = blocked(nx, nz);
      if (blk && (!S.grounded || turnWallNear(nx, nz)) && tryWall(nx, nz)) { /* entra en wallride (en las paredes de giro, también rodando) */ }
      else if (blk && megaOn() && groundWall(LIVE.blkB, nx, nz)) { /* edificio en diagonal, rodando: wallride */ }
      else if (blk && megaOn() && (LIVE.blkB ? megaHit(LIVE.blkB) : LIVE.blkO && megaThru(LIVE.blkO))) { S.x = nx; S.z = nz; }   // destrucción masiva: lo atraviesas rompiéndolo
      else if (!blk) { S.x = nx; S.z = nz; }
      else if (LIVE.blkO?.side && glance(LIVE.blkO, dt)) { /* roza el costado de una rampa o de una barra: sigue a lo largo */ }
      else if (!blocked(nx, S.z)) { S.x = nx; hitImp = Math.abs(S.vz); S.vz *= -.3; }
      else if (!blocked(S.x, nz)) { S.z = nz; hitImp = Math.abs(S.vx); S.vx *= -.3; }
      else { hitImp = Math.hypot(S.vx, S.vz); S.vx *= -.3; S.vz *= -.3; }
    }
    const open = LATE.MODES.active().open;   // sitio sin bordes (el yermo de la primera partida)
    if (!open && Math.abs(S.x) > WORLD) { S.x = clamp(S.x, -WORLD, WORLD); if (Math.abs(S.vx) > 3) BWALL.uHit.value = 1; hitImp = Math.max(hitImp, Math.abs(S.vx)); S.vx *= -.4; }
    // el borde del muelle es un muro a ras de suelo; por el aire (saltos, barra del barco, cable de la grúa) se puede pasar sobre el agua
    const zMin = LATE.MODES.active().zMin(S);
    const zMax = RACE.on ? WORLD : NORTH_LIMIT;
    if (!open && (S.z > zMax || S.z < zMin)) { S.z = clamp(S.z, zMin, zMax); if ((S.z >= zMax || S.z <= -470) && Math.abs(S.vz) > 3) BWALL.uHit.value = 1; hitImp = Math.max(hitImp, Math.abs(S.vz)); S.vz *= -.4; }
    if (!open) cityWallEdge();

    // cuarto de tubo: al cruzar la zona casi vertical sale hacia arriba y vuelve a caer en la curva
    if (S.grounded) for (const sf of GS.near(S.x, S.z, qS)) {
      if (sf.k !== 'q') continue; const uL = sf.R * .9, [u0] = surfLocal(sf, ox, oz), [u1, v1] = surfLocal(sf, S.x, S.z);
      if (!(u0 < uL && u1 >= uL && Math.abs(v1) <= sf.w / 2)) continue;
      const vn = S.vx * sf.s + S.vz * sf.c; if (vn < 2) continue;
      const hL = qpH(sf.R, uL), vy = Math.min(44, vn * 1.05 - 2); if (vy < 5) continue;   // cuanto más rápido entras, más alto sales
      if (K.Space) { LATE.lipStart(sf, v1); break; }
      S.x -= sf.s * (u1 - uL); S.z -= sf.c * (u1 - uL); S.y = hL;
      S.vy = vy; S.vx -= sf.s * (vn + 1.2); S.vz -= sf.c * (vn + 1.2); S.grounded = false;
      S.vflip = { from: S.yaw, t: 0, dur: 2 * S.vy / G, dir: S.sSm < 0 ? -1 : 1 }; S.w = 0; if (S.drifting) LATE.endDrift(true);
      AU.sfx('qp'); break;
    }
    // vertical
    const h = groundH(S.x, S.z, S.y + .6);
    if (S.grounded) {
      if (h < S.y - .15 - Math.max(0, -S.gvy) * dt * 1.5) { S.grounded = false; S.vy = clamp(S.gvy, 0, 24); if (S.drifting) LATE.endDrift(true); }
      else { S.gvy = (h - S.y) / dt; S.y = h; }
    }
    if (!S.grounded) {
      S.airT += dt; if (S.apex == null || S.y > S.apex) S.apex = S.y;
      // salto muy alto: a mitad de la caída se abre el paracaídas (no en tubos, catapulta, caída del taller ni con un truco a medias)
      if (!S.chute && !S.chuteCut && S.vy < 0 && !S.vflip && !S.cat && !S.slam && (!S.trick || S.trick.done) && S.apex - h > CHUTE_MIN && S.y < h + (S.apex - h) * .5) LATE.openChute();
      if (S.chute) { S.chute.t += dt; S.vy += (CHUTE_VY - S.vy) * Math.min(1, dt * 3.2 * Math.min(1, S.chute.t / .25)); }   // tirón progresivo hasta la velocidad de bajada
      else S.vy -= G * dt;
      S.y += S.vy * dt; ceilHit();
      if (S.trick && !S.trick.done) {
        S.trick.t += dt * CAR.tune.spin;
        if (!S.trick.safeFlash && S.trick.t / S.trick.T.dur >= .82) {   // destello verde/oro: umbral seguro de aterrizaje alcanzado
          S.trick.safeFlash = true;
          const cp = V(S.x, S.y + .7, S.z);
          for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; spawn(k % 2 ? 0x5ad06a : 0xf2c230, cp, V(Math.cos(a) * 6 + S.vx * .5, rnd(1, 3), Math.sin(a) * 6 + S.vz * .5), .25, .18, { basic: true }); }
        }
        if (S.trick.t >= S.trick.T.dur) finishTrick();
      }
      if (!snapRail(dt) && S.y <= h) { if (h < .5 && LATE.inWater(S.x, S.z)) { splash(); return null; } LATE.land(h); }
    } else { S.airT = 0; S.apex = null; S.chute = null; S.chuteCut = false; }
    if (S.grounded && S.y < .5 && LATE.inWater(S.x, S.z)) { splash(); return null; }
    return hitImp;
  }
  function splash() {   // caer al mar: chapuzón y vuelta al muelle (o a la orilla del canal)
    const p = V(S.x, .3, S.z), cr = LATE.LOC.canalResp(S.x, S.z, S.vx);
    for (let i = 0; i < 34; i++) spawn(i % 3 ? 0x8ad8f0 : 0xffffff, p, V(rnd(-5, 5), rnd(6, 15), rnd(-5, 5)), rnd(.6, 1.1), rnd(.25, .5), { g: 26 });
    AU.sfx('splash');
    if (RACE.on) { LATE.raceRescue('¡AL AGUA!'); return; }
    loseCombo(); pop('¡AL AGUA!', '#fff');
    if (cr) { LATE.placeAt(cr); S.trauma = .6; return; }
    const nx = N.last && N.last.next; if (nx && Math.hypot(nx.entry.x - S.x, nx.entry.z - S.z) < 260) { LATE.placeAt(nx.entry); S.trauma = .6; N.cur = null; N.guide = null; return; }
    S.x = clamp(S.x, -WORLD + 6, WORLD - 6); S.z = -SOUTH_LIMIT + 9; S.y = groundH(S.x, S.z); S.vx = S.vz = S.vy = S.w = 0; S.yaw = 0;
    S.grounded = true; S.trick = S.vflip = S.wall = S.manual = S.grind = S.lip = null; S.airYaw = 0; S.drifting = false; S.trauma = .6; S.camRef = S.y; S.camOcc = 0; S.chute = S.apex = null; S.chK = S.chV = 0;
    camYaw.v = 0; camPos.set(S.x, S.y + 4, S.z - 8); camLook.set(S.x, S.y + 1.1, S.z + 3); LIVE.teleported = true;
  }

  return { rollStep };
}
