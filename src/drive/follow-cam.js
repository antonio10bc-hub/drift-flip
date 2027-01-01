// Drift Flip · cámara que persigue al coche.
import { clamp, rnd, angDiff } from '../core/math.js';
import { V } from '../core/vec.js';
import { SET } from '../game/saved.js';
import { S, LIVE } from '../game/state.js';

export function createFollowCam({ camera, post, sky, railAt, groundH, CAR, camPos, camLook, camYaw, LATE }) {
  // cámara que persigue al coche: detrás de hacia donde va, abierta en las curvas de las barras y sin nada que lo tape
  function followCam(dt, apexRide, { fx, fz, vf, spd }) {
    const D = LIVE.DRONE, sw = D?.on ? D.sway : 0, velYaw = spd > 3 ? Math.atan2(S.vx + fz * sw, S.vz - fx * sw) : S.yaw;
    let dyaw = angDiff(velYaw, S.yaw); if (vf < -1 || S.grind) dyaw = 0;
    if (D?.on) dyaw *= clamp(vf / 14, 0, 1);   // volando, ni el tonel ni ir de lado casi parado giran la cámara
    if (!S.vflip) camYaw.v += angDiff(S.yaw + dyaw * .55 + (S.grind && S.grind.slide ? -S.grind.side * Math.PI / 2 : 0), camYaw.v) * Math.min(1, dt * 5);
    // altura de referencia: la del último apoyo (suelo, barra, pared). En el aire no sube del todo para que el salto se note, pero nunca se queda más de 6 m por debajo
    const sup = S.grounded || S.grind || S.wall || apexRide, refT = sup ? S.y : clamp(S.camRef, S.y - 6, S.y);
    S.camRef += (refT - S.camRef) * Math.min(1, dt * (sup || refT < S.camRef ? 5 : 8));
    const CC = CAR.fx.cam;   // cámara de la clase: el truck, más alta y lejos para ver por encima; el deportivo, baja y pegada
    const por = clamp((1 - camera.aspect) / .55, 0, 1);   // pantalla en vertical: cámara más lejos, alta y abierta (si no, el coche tapa la calle y no se ven las curvas)
    const dk = LIVE.DRONE?.k || 0;   // modo dron: más lejos y más alta, que la carcasa es grande y hay que ver dónde apuntas
    const dist = (7 * CC.d + dk * 6.5 + Math.min(spd, 58) * .05 + (S.vflip ? 4 : 0) + S.chK * 5) * SET.camD / 100 * (1 + .55 * por), look = V(S.x, S.y + 1.1 * CC.l + S.chK * 2.5, S.z);
    let camY = (S.vflip ? S.camRef + 6 + (S.y - S.camRef) * .45 : S.camRef + 3 * CC.h * SET.camH / 100 + (S.y - S.camRef) * .6) + Math.min(spd, 60) * .014 + 1.8 * por + dk * 2.4 - dk * clamp(S.vy * .1, -2, 1.5);
    const lg = D?.lag || 0, lx = fz * lg, lz = -fx * lg;   // en el tonel la cámara se queda un poco atrás, de lado y sin girar: así se ve al dron cruzar la pantalla
    let camAt = a => V(S.x + lx - Math.sin(camYaw.v + a) * dist, camY, S.z + lz - Math.cos(camYaw.v + a) * dist);
    if (S.grind) {   // en barra: detrás según la barra; en curvas cerradas (espiral de la torre) se abre hacia fuera de la curva
      const g = S.grind, at = k => railAt(g.r, g.r.closed ? g.t - g.dir * dist * k : clamp(g.t - g.dir * dist * k, 0, g.r.len));
      // flecha de la curva medida sobre la propia barra (no sobre el coche, que en nose/5-0 va desplazado 1,4 m y fingía una curva) y sin componente a lo largo de ella
      const c0 = at(0), q = at(1), m = at(.5), tx = c0.dx * g.dir, tz = c0.dz * g.dir;
      let nx = m.x - (q.x + c0.x) / 2, nz = m.z - (q.z + c0.z) / 2; const al = nx * tx + nz * tz; nx -= al * tx; nz -= al * tz; const sg = Math.hypot(nx, nz);
      const b = clamp((sg - .2) * 1.2, 0, .95);   // ángulo de apertura según lo cerrada que sea la curva (hasta ~55°)
      if (sg > .01) { nx /= sg; nz /= sg; } camY += b * 3;   // y algo más alta, para ver por encima de las vueltas de la barra
      const bx = (-c0.dx * g.dir * Math.cos(b) + nx * Math.sin(b)) * dist, bz = (-c0.dz * g.dir * Math.cos(b) + nz * Math.sin(b)) * dist;
      camAt = a => V(S.x + bx * Math.cos(a) + bz * Math.sin(a), camY, S.z - bx * Math.sin(a) + bz * Math.cos(a));
    }
    // si detrás hay una torre o un edificio, gira la cámara hacia el lado libre más cercano (p. ej. por fuera de la espiral)
    LATE.camNear(S.x, S.z, dist + 4);
    let occT = 0;
    if (LATE.segHit(look, camAt(0)) < 1) {   // detrás está tapado: el ángulo libre más cercano al actual
      occT = S.camOcc;
      for (const a of [.4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6, 2.1, -2.1].sort((p, q) => Math.abs(p - S.camOcc) - Math.abs(q - S.camOcc) + (Math.abs(p) - Math.abs(q)) * .3))
        if (LATE.segHit(look, camAt(a)) >= 1) { occT = a; break; }
    }
    S.camOcc += (occT - S.camOcc) * Math.min(1, dt * 4); if (Math.abs(S.camOcc) < .005) S.camOcc = 0;
    if (S.grind && S.camLast) { const d = V(S.x, S.y, S.z).sub(S.camLast); camPos.add(d); camLook.add(d); }   // en barra suaviza el desfase respecto al coche (si no, en la espiral corta por dentro de la torre). El punto al que mira va igual: si se queda atrás, la cámara se inclina hacia el suelo cuanto más corres
    S.camLast = V(S.x, S.y, S.z);
    camPos.lerp(camAt(S.camOcc), Math.min(1, dt * 7)); camPos.y = Math.max(camPos.y, groundH(camPos.x, camPos.z, camPos.y) + 1.2);
    LATE.pullIn(look, camPos);
    camLook.lerp(V(S.x + lx + fx * 3, S.y + 1.1, S.z + lz + fz * 3), Math.min(1, dt * (10 - 3 * dk)));   // volando, a la par que la cámara: así un empujón de lado la traslada, no la gira
    if (apexRide && LATE.LOC.apexRide()) LATE.apexCam(LATE.LOC.apexRide(), dt, por);
    if (S.leap) LATE.LEAP.cam(camPos, camLook, dt);   // salto de fe: cámara de cine mientras te lleva
    const tr = S.trauma * S.trauma * SET.shake / 100;
    camera.position.copy(camPos).add(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(tr * .6));
    camera.lookAt(camLook); camera.rotateZ(rnd(-1, 1) * tr * .05 + (S.trick && S.trick.T.roll && !S.trick.done ? -S.trick.T.roll * Math.sin(Math.PI * clamp(S.trick.t / S.trick.T.dur, 0, 1)) * .08 : 0));
    const fov = clamp(60 + 20 * por + SET.fov + SET.fish * .35 + Math.min(spd, 60) * .26 + clamp(spd - 60, 0, 60) * .1 + (S.boost > 0 ? (S.boostL === 2 ? 15 : S.boostL === 1 ? 11 : 7) : 0), 45, 92 + 20 * por + SET.fov + SET.fish * .35); camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
    post.uniforms.uVig.value = .28 + (S.boost > 0 ? (S.boostL ? .4 : .25) : 0) + clamp((spd - 30) / 40, 0, .15);
    sky.position.copy(camera.position);
  }

  return { followCam };
}
