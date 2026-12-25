// Drift Flip · cámara contra la geometría: que nada tape el coche, ni en el ascensor imán, ni en las barras, ni en la repetición.
import * as THREE from 'three';
import { occScan, occSteps, occGrid, occBrk, moversAt } from './cam-occ.js';
import { clamp, angDiff, smooth } from '../core/math.js';
import { V } from '../core/vec.js';
import { S, RACE } from '../game/state.js';
import { SET } from '../game/saved.js';

export function createChaseCam({ cityWorld, GB, GR_, qB3, groundH, CITY, CAR, camPos, camLook, camYaw, LATE }) {
  // ---- cámara del ascensor imán: gira con el gancho por FUERA de la torre (así nunca se cruza el edificio) y en la cima acaba detrás del coche ----
  // Todo sale del ángulo, la distancia al eje y la altura, sin perseguir al coche: no puede atravesar la torre ni quedarse atrás.
  function apexCam(r, dt, por) {
    const o = r.cam ||= (() => { const x = camPos.x - r.x, z = camPos.z - r.z; return { t: 0, a: r.camA + angDiff(Math.atan2(x, z), r.camA), R: Math.hypot(x, z), y: camPos.y, l: camLook.clone() }; })();
    o.t += dt;
    const CC = CAR.fx.cam, k = smooth(Math.min(1, o.t / 1.3)), kl = smooth(Math.min(1, o.t / .7)), mix = (a, b, t) => a + (b - a) * t;
    const R = mix(Math.min(34, r.r + 11 * SET.camD / 100 * (1 + .35 * por)), 7 * CC.d * SET.camD / 100 * (1 + .55 * por), r.q), H = mix(3.4, 3 * CC.h * SET.camH / 100, r.q) + 1.8 * por;
    const a = mix(o.a, r.camA, smooth(Math.min(1, o.t / .8))), d = mix(o.R, R, k);   // primero se pone detrás y luego se abre
    camPos.set(r.x + Math.sin(a) * d, mix(o.y, S.y + H, k), r.z + Math.cos(a) * d);
    const near = Math.hypot(camPos.x - S.x, camPos.z - S.z); if (near < 6) camPos.y = Math.max(camPos.y, S.y + Math.sqrt(36 - near * near));   // si entras pegado a la torre, pasa por encima del coche y no a través
    camPos.y = Math.max(camPos.y, groundH(camPos.x, camPos.z, camPos.y) + 1.2);
    camLook.copy(o.l).lerp(V(S.x + Math.sin(r.exit) * 3 * r.q, S.y + 1.1, S.z + Math.cos(r.exit) * 3 * r.q), kl);
    camYaw.v = Math.atan2(S.x - camPos.x, S.z - camPos.z); S.camRef = S.y; S.camOcc = 0;   // al soltarte, la cámara normal sigue desde aquí
  }
  // ---- cámara contra la geometría: segmento coche→cámara contra las cajas cercanas (edificios, torre, contenedores, barco) ----
  const camBoxes = [];
  function camNear(x, z, r) {
    camBoxes.length = 0;
    for (const b of GB.range(x - r, z - r, x + r, z + r, qB3)) if (b.h > 2.5 && Math.abs(b.x - x) < b.hw + r && Math.abs(b.z - z) < b.hd + r) camBoxes.push(b);
  }
  function segHit(a, b, pad = .4) {   // fracción del recorrido a→b libre hasta la primera caja (1 = sin choque)
    let best = 1; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, ax = a.x, ay = a.y, az = a.z;
    for (let i = 0; i < camBoxes.length; i++) {
      const o = camBoxes[i], lox = o.x - o.hw - pad, hix = o.x + o.hw + pad, loy = o.y0 ? o.y0 - pad : -1, hiy = o.h + pad, loz = o.z - o.hd - pad, hiz = o.z + o.hd + pad;
      if (ax > lox && ax < hix && az > loz && az < hiz && ay < hiy && ay > loy) continue;   // el coche ya está dentro del margen
      if (hiy < ay + .3 && dy >= 0) continue;   // caja más baja que el coche y la cámara por encima: no puede taparlo
      let t0 = 0, t1 = best, u, v;
      if (Math.abs(dx) < 1e-6) { if (ax < lox || ax > hix) continue; } else { u = (lox - ax) / dx; v = (hix - ax) / dx; if (u > v) { const t = u; u = v; v = t; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
      if (Math.abs(dy) < 1e-6) { if (ay < loy || ay > hiy) continue; } else { u = (loy - ay) / dy; v = (hiy - ay) / dy; if (u > v) { const t = u; u = v; v = t; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
      if (Math.abs(dz) < 1e-6) { if (az < loz || az > hiz) continue; } else { u = (loz - az) / dz; v = (hiz - az) / dz; if (u > v) { const t = u; u = v; v = t; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
      if (t0 < best) best = t0;
    }
    return best;
  }
  // repetición (src/photo/replay.js): cajas de colisión estáticas (lo que se mueve no está, en la repetición, donde dice su caja) y lo que
  // se ve sin colisión (src/drive/cam-occ.js: edificios lejos de la pista, árboles, decorado), en el rectángulo [x0, x1] × [z0, z1]
  const qO = [];
  // se recorre la primera vez que hace falta (al abrir la repetición en ese mapa), no al cargarlo; null = hay que recorrerlo
  let OCC_CITY = null, occN = 0;   // occN: rompibles que había al recorrerla (al cargarse el aeropuerto se suman los suyos y hay que repetirlo)
  function occNow() {
    const md = LATE.MODES.active(), bk = md.hasBreakables && md.brk, scan = root => { const L = occScan(root); return occGrid(bk ? occBrk(L, bk) : L); };
    if (RACE.on) { while (!RACE.occ) occWarm(1e3); return RACE.occ; }
    if (!OCC_CITY || occN !== CITY.brk.list.length) { OCC_CITY = scan(cityWorld); occN = CITY.brk.list.length; }
    return OCC_CITY;
  }
  // el circuito se recorre a trozos durante la carrera: al cruzar la meta la cámara de cine (src/race/race-cam.js) ya lo tiene, sin tirón
  function occWarm(ms) {
    if (RACE.occ) return;
    RACE.occG ||= occSteps(LATE.raceGroup);
    for (const e = performance.now() + ms; performance.now() < e;) { const r = RACE.occG.next(); if (r.done) { RACE.occ = occGrid(r.value); RACE.occG = null; return; } }
  }
  let MOV = [];   // lo grande que se mueve, donde lo pinta ahora la repetición (camMovers, una vez por fotograma)
  const camMovers = (x, z) => { MOV = moversAt(occNow().movers, x, z, 160); };
  function camVis(x0, z0, x1, z1) {
    camBoxes.length = 0;
    for (const b of MOV) if (b.x + b.hw > x0 && b.x - b.hw < x1 && b.z + b.hd > z0 && b.z - b.hd < z1) camBoxes.push(b);
    for (const b of GB.range(x0, z0, x1, z1, qB3)) if (b.h > 1 && (!b.dyn || (b.h > 8 && b.hw > 1.5 && b.hd > 1.5))) camBoxes.push(b);   // de lo que se mueve, solo lo grande (edificio que se dobla, torre que gira)
    const og = occNow();
    if (og) for (const b of og.range(x0, z0, x1, z1, qO)) if (!b.brk?.broken) camBoxes.push(b);
  }
  // ¿algo pequeño o plano (banco, toldo, letrero, público) delante del objetivo? Solo en los últimos `r` m hasta la cámara: a lo
  // lejos no tapa el coche, pero pegado a la cámara llena la pantalla
  const _cc = new THREE.Vector3();
  function camClose(car, cam, r = 4) {
    const og = occNow(); if (!og) return false;
    const d = car.distanceTo(cam); _cc.copy(car).sub(cam).multiplyScalar(Math.min(1, r / Math.max(d, .01))).add(cam);
    camBoxes.length = 0;
    for (const b of og.small.range(Math.min(_cc.x, cam.x) - .5, Math.min(_cc.z, cam.z) - .5, Math.max(_cc.x, cam.x) + .5, Math.max(_cc.z, cam.z) + .5, qO)) if (!b.brk?.broken) camBoxes.push(b);
    return camBoxes.length > 0 && segHit(_cc, cam, .25) < 1;
  }
  // ¿una barra a menos de 1,5 m de la cámara? Son finas y no tapan el coche, pero ahí llenan la pantalla
  function camRail(c) {
    for (const b of MOV) if (Math.abs(b.x - c.x) < b.hw + 3 && Math.abs(b.z - c.z) < b.hd + 3 && c.y < b.h + 4 && c.y > (b.y0 || 0) - 3) return true;   // ni pegada a un camión o un avión que se mueve, ni subida en él
    for (const r of GR_.near(c.x, c.z, qR3)) for (const q of r.segs) {
      const u = clamp((c.x - q.ax) * q.dx + (c.z - q.az) * q.dz, 0, q.len), y = q.ah + q.dh * u;
      if (Math.hypot(c.x - q.ax - q.dx * u, c.y - y, c.z - q.az - q.dz * u) < 1.5) return true;
    }
    return false;
  }
  const qR3 = [];
  function pullIn(from, cam) {   // acerca la cámara al coche si algo se interpone (nunca a menos de 1,5 m)
    const h = segHit(from, cam); if (h >= 1) return;
    const d = from.distanceTo(cam); cam.sub(from).multiplyScalar(Math.max(h * .92, Math.min(1, 1.5 / Math.max(d, .01)))).add(from);
  }

  return { apexCam, camBoxes, camNear, segHit, qO, occNow, occWarm, camMovers, camVis, camClose, camRail, pullIn };
}
