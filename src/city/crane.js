// Drift Flip · grúa imán (polígono): te atrapa en el aire, gira y te lanza como catapulta a otro barrio.
import * as THREE from 'three';
import { angDiff, smooth } from '../core/math.js';
import { seedAt } from '../core/seed.js';
import { FIXED_DT, G } from '../game/constants.js';
import { S, LIVE } from '../game/state.js';

export function createCrane({ part, railNear, RING, CITY, pop, LATE }) {
  seedAt('g:crane'); const CRANE = (() => {
    const a = CITY.anchors.find(a => a.type === 'crane'); if (!a) return null;
    const top = 34, magY = 11, arm = Math.hypot(a.gx - a.mx, a.gz - a.mz), idle = Math.atan2(a.gx - a.mx, a.gz - a.mz);
    const head = new THREE.Group(); head.position.set(a.mx, top, a.mz); head.rotation.y = idle; head.userData.dyn = true; LIVE.world.add(head);
    part(head, 2.4, 2.4, arm + 4, 0xe8b02e, 0, 1.2, (arm + 4) / 2 - 2);
    for (let z = 2; z < arm; z += 4) part(head, 2.5, .5, .5, 0xc83a2e, 0, 2.2, z, false);
    part(head, 2, 1.6, 10, 0xe8b02e, 0, 1, -6); part(head, 3.4, 3, 3.4, 0x5a5e66, 0, .2, -10); part(head, 3, 2.6, 3, 0xf4f4e8, 0, -1.4, 2.2); part(head, .8, 7, .8, 0xe8b02e, 0, 4.5, 0);
    part(head, 2.6, .8, 2.6, 0x3a3a46, 0, -.4, arm); part(head, .16, top - magY - 1, .16, 0x1a1a24, 0, -(top - magY) / 2, arm, false);
    const mag = new THREE.Group(); mag.position.set(0, magY - top, arm); head.add(mag);
    part(mag, 5, 1.4, 5, 0x2a2a36, 0, 0, 0); part(mag, 5.1, .4, 5.1, 0xc83a2e, 0, .3, 0, false);
    const gm = new THREE.MeshBasicMaterial({ color: 0x8ad8f0 }); part(mag, 4.4, .2, 4.4, 0, 0, -.8, 0, false, gm).userData.dyn = true;   // cambia de color: no se fusiona
    const roof = CITY.anchors.find(a => a.type === 'roof');
    // la barra se coge en z = 75: hacia z = 40 el vuelo atravesaba la torre de 63 m de (224, 100)
    const cat = [{ n: 'BARRA INFINITA', x: 200, z: 75, ring: true }, { n: 'PARQUE', x: 0, z: 0, h: 0, apex: 105 }];
    if (roof) cat.push({ n: 'PUERTO', x: roof.x, z: roof.z, h: roof.h, apex: 115 });
    return { a, magY, arm, idle, th: idle, cd: 0, n: 0, head, gm, cat };
  })();
  const magPos = th => [CRANE.a.mx + Math.sin(th) * CRANE.arm, CRANE.magY - 1.9, CRANE.a.mz + Math.cos(th) * CRANE.arm];
  function magStep(dt) {
    const m = S.mag, C = CRANE, P = .45, SW = 1.25; m.t += dt;
    if (m.t < P) { const k = smooth(m.t / P), [x, y, z] = magPos(C.th); S.x = m.x0 + (x - m.x0) * k; S.y = m.y0 + (y - m.y0) * k; S.z = m.z0 + (z - m.z0) * k; S.yaw += dt * 4; }
    else { const k = smooth(Math.min(1, (m.t - P) / SW)); C.th = m.th0 + angDiff(m.th1, m.th0) * k; [S.x, S.y, S.z] = magPos(C.th); S.yaw += dt * 6 * (1 - k); }
    C.head.rotation.y = C.th; S.vx = S.vy = S.vz = 0; S.w = 0; S.grounded = false; S.airT = 0; S.trick = null; S.vflip = null;
    if (m.t < P + SW) return;
    const tg = m.tg; let ty = tg.h, apex = tg.apex;
    if (tg.ring) { ty = railNear(RING, tg.x, tg.z).h - .25; apex = ty + 14; }
    const vy0 = Math.sqrt(2 * G * Math.max(1, apex - S.y)), T = (vy0 + Math.sqrt(Math.max(0, vy0 * vy0 - 2 * G * (ty - S.y)))) / G;
    S.vx = (tg.x - S.x) / T; S.vz = (tg.z - S.z) / T; S.vy = vy0 + .5 * G * FIXED_DT;   // corrige el integrador (Euler semi-implícito)
    S.yaw = Math.atan2(S.vx, S.vz); S.mag = null; S.cat = true; S.railCd = .5; S.trauma = Math.min(1, S.trauma + .6); C.cd = 3.5;
    LATE.showTrick('CATAPULTA', LATE.addCombo('IMÁN', 300)); pop('→ ' + tg.n, '#fff'); LATE.AU.sfx('catapult', S.x, S.y, S.z);
  }
  // punto del vuelo de la catapulta hacia tg a 0,55 s de soltarte (mismo cálculo que magStep): ahí flota la letra
  function catSpot(tg, tq = .55) {
    const C = CRANE, [x0, y0, z0] = magPos(Math.atan2(tg.x - C.a.mx, tg.z - C.a.mz)); let ty = tg.h, apex = tg.apex;
    if (tg.ring) { ty = railNear(RING, tg.x, tg.z).h - .25; apex = ty + 14; }
    const vy0 = Math.sqrt(2 * G * Math.max(1, apex - y0)), T = (vy0 + Math.sqrt(Math.max(0, vy0 * vy0 - 2 * G * (ty - y0)))) / G;
    return { x: x0 + (tg.x - x0) * tq / T, y: y0 + vy0 * tq - G * tq * tq / 2 + .6, z: z0 + (tg.z - z0) * tq / T };
  }
  function craneStep(dt, live) {
    const C = CRANE; if (!C) return;
    C.cd -= dt; if (!(live && S.mag)) { C.th += angDiff(C.idle, C.th) * Math.min(1, dt * 1.2); C.head.rotation.y = C.th; }
    const ready = C.cd <= 0 && Math.abs(angDiff(C.idle, C.th)) < .05; C.gm.color.setHex(ready ? 0x8ad8f0 : 0x3a4a5a);
    if (!live || !ready || S.mag || S.grounded || S.grind || S.wall || S.lip || LATE.LOC.ridingApex()) return;
    const [x, y, z] = magPos(C.th);
    if (Math.hypot(S.x - x, S.z - z) < 7 && S.y > 1.5 && S.y < y + 4) {
      const tg = C.cat[C.n++ % C.cat.length];
      S.mag = { t: 0, x0: S.x, y0: S.y, z0: S.z, th0: C.th, th1: Math.atan2(tg.x - C.a.mx, tg.z - C.a.mz), tg }; S.cat = false;
      if (S.drifting) LATE.endDrift(true); pop('¡IMÁN!', '#fff'); LATE.AU.sfx('magGrab', S.x, S.y, S.z);
    }
  }

  return { CRANE, magPos, magStep, catSpot, craneStep };
}
