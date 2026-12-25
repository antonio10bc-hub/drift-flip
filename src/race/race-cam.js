// Drift Flip · Cámara de cine tras la meta: se acabó seguir al coche. Cámaras quietas a pie de pista (o grúas) lo ven pasar, como en
// una retransmisión, y se corta de una a otra. La primera, plantada pasada la meta, lo ve cruzarla a cámara lenta.
// A diferencia de la repetición (src/photo/replay.js) aquí no se sabe lo que va a pasar: el sitio de cada cámara se busca sobre el trazado
// por el que va a pasar el coche, y si en directo algo lo tapa, se corta antes.
import { V } from '../core/vec.js';
import { clamp, rnd } from '../core/math.js';
const NEXT = ['side', 'front', 'crane', 'wide'];
export function createRaceCam({ RACE, camera, sky, post, car, getS, groundH, camVis, camClose, camRail, camMovers, segHit }) {
  let sh = null, n = 0, last = null;
  const aim = V(), eye = V(), C = V(), G = V(), P = V(), tanV = f => Math.tan(f * Math.PI / 360);
  const seen = (c, p) => { camVis(Math.min(c.x, p.x) - 1, Math.min(c.z, p.z) - 1, Math.max(c.x, p.x) + 1, Math.max(c.z, p.z) + 1); return segHit(c, p, .1) >= 1; };
  // metros que caben en el lado corto de la pantalla → campo de visión a esa distancia
  const zoom = (d, frame) => clamp(2 * Math.atan(frame / 2 / Math.max(d, 1) / Math.min(1, camera.aspect)) * 180 / Math.PI, 14, 62);
  const ahead = m => { const T = RACE.T, i = RACE.idx < 0 ? T.near(car.position.x, car.position.z) : RACE.idx; return T.CL[(i + Math.round(m * T.N / RACE.R.L) + T.N * 4) % T.N]; };

  // una cámara de ese tipo, con su azar: sitio (cp), encuadre en metros, cuánto dura y cuánto sube por segundo
  function place(type, v) {
    const W = RACE.R.HWS, sd = Math.random() < .5 ? 1 : -1, k = camera.aspect < 1 ? 1.25 : 1;
    let m, off, up, frame, dur, rise = 0;
    if (type === 'line') { m = rnd(15, 26); off = sd * rnd(W - 2.5, W + 3); up = rnd(.9, 2); frame = 8; dur = 2.9; }
    else if (type === 'side') { m = v * rnd(1.1, 1.8); off = sd * rnd(W, W + 9); up = rnd(1.2, 3.2); frame = rnd(8, 11); dur = rnd(2.8, 3.6); }
    else if (type === 'front') { m = v * rnd(2.2, 2.9); off = sd * rnd(W - 2, W + 3); up = rnd(1, 2.4); frame = rnd(7, 9); dur = rnd(3, 3.7); }
    else if (type === 'crane') { m = v * rnd(1.2, 2.4); off = sd * rnd(W + 8, W + 34); up = rnd(9, 24); frame = rnd(16, 24); dur = rnd(4, 5.2); rise = rnd(.6, 2); }
    else if (type === 'wide') { m = v * rnd(1.2, 2); off = sd * rnd(W + 6, W + 24); up = rnd(2.5, 7); frame = rnd(18, 26); dur = rnd(3.4, 4.2); }
    else { m = v * rnd(1.4, 2.2); off = sd * (W - 1.6); up = 1.7; frame = 9; dur = 2.6; }   // 'edge': dentro de la pista, para túneles y pasos estrechos
    const q = ahead(m), cp = V(q.x - q.dz * off, 0, q.z + q.dx * off);
    cp.y = Math.max(groundH(cp.x, cp.z, q.y + 3), q.y - (type === 'crane' ? 0 : 1)) + up;
    return { type, cp, frame: frame * k, dur, rise, t: 0, blk: 0, d0: Math.hypot(cp.x - q.x, cp.y - q.y, cp.z - q.z) };
  }
  // nota: qué parte del recorrido que viene se ve desde ahí. Lo que tapa el principio la descarta
  function grade(s, v) {
    if (camRail(s.cp)) return -1;
    let ok = 0, N = 8;
    for (let k = 0; k <= N; k++) {
      const q = ahead(v * s.dur * k / N * (s.type === 'line' ? .7 : 1)); G.set(q.x, q.y + 1, q.z);
      const d = G.distanceTo(s.cp); if (d > 4 && d < 120 && seen(G, s.cp) && !(k < 6 && camClose(G, s.cp))) ok++; else if (k < 4) return -1; else break;
    }
    return ok / (N + 1) + rnd(0, .15);
  }
  function cut() {
    const S = getS(), v = clamp(Math.hypot(S.vx, S.vz), 14, 42);
    let best = null, bs = 0; const first = n === 0, order = first ? ['line', 'line'] : NEXT.filter(t => t !== last).sort(() => Math.random() - .5);
    for (const type of [...order, 'edge']) {
      for (let k = 0; k < 6; k++) { const s = place(type, v), g = grade(s, v); if (g > bs) { bs = g; best = s; } if (bs > .95) break; }
      if (bs > .7) break;
    }
    if (!best) {   // nada lo ve entero: desde donde está la cámara ahora si aún lo ve y, si no, desde arriba
      C.copy(car.position); C.y += .8; best = place('crane', v); best.dur = 1.6; best.frame = 16; best.rise = 0;
      if (first || (camera.position.distanceTo(C) < 60 && seen(C, camera.position))) best.cp.copy(camera.position); else { const q = ahead(v * .8); best.cp.set(q.x, q.y + 26, q.z); }
      best.d0 = Math.max(8, best.cp.distanceTo(C));
    }
    sh = best; last = sh.type; n++; aim.copy(car.position); aim.y += .8;
  }

  return {
    get shot() { return sh; },
    reset() { sh = null; n = 0; last = null; },
    // una vez por fotograma, con el coche ya colocado
    step(dt) {
      camMovers(car.position.x, car.position.z);
      C.copy(car.position); C.y += .8;
      if (sh) {
        sh.t += dt; const d = C.distanceTo(sh.cp);
        sh.blk = seen(C, sh.cp) ? 0 : sh.blk + dt;
        if (sh.t > sh.dur || (sh.t > .7 && (sh.blk > .25 || d > 135)) || C.distanceTo(aim) > 14) sh = null;   // se acabó, algo lo tapa o el coche ha saltado de sitio (rescate)
      }
      if (!sh) cut();
      const S = getS(); P.set(S.vx, 0, S.vz).multiplyScalar(1 / 14).add(C);   // el retraso del suavizado se compensa apuntando algo delante
      aim.lerp(P, 1 - Math.exp(-dt * 14));
      eye.copy(sh.cp); eye.y += sh.rise * sh.t;
      const d = eye.distanceTo(aim);
      camera.fov = zoom(d, sh.frame * Math.pow(d / Math.max(sh.d0, 4), .5)); camera.updateProjectionMatrix();   // se cierra solo en parte: crece al acercarse y se pierde al irse
      P.copy(aim); if (camera.aspect < 1) P.y -= d * tanV(camera.fov) * .16;   // en vertical la tarjeta va abajo: el coche, algo por encima del centro
      camera.position.copy(eye); camera.lookAt(P);
      sky.position.copy(camera.position); post.uniforms.uVig.value = .35;
    },
  };
}
