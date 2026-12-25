// Drift Flip · taller: el coche flota quieto en el sitio, cámara orbital y mandos que lo animan.
import { smokeColor, flamePal } from './car-colors.js';
import { SMOKE_COLS as smokeCols } from '../render/particles.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { setSty } from '../core/dom.js';
import { S, K, pressed, GR, LIVE } from '../game/state.js';
import { trickAxis, TR, pickTrick } from '../drive/trick-list.js';
import { toWorld } from './car-space.js';

export function createGarageView({
  camera, post, sky, groundH, CAR, car, tilt, body, wheels, tipL, tipR, exL, exR, tailSet, chuteVis, garageEl, shadow, spawn, TRL, trailSeg, AU,
  camPos, camYaw, elBal, SPDO, HFX, camNear, segHit, pullIn, elFlash, elLines, METER,
}) {
  // ---------- taller: el coche flota quieto en el sitio, cámara orbital con el ratón y los controles siguen animándolo ----------
  // vista de cada pestaña del taller: [giro respecto al morro, inclinación, distancia] (carrocería, aero, ruedas, pintura, serigrafía, luces, cabina, motor)
  const GR_VIEW = [[.8, .15, 10], [Math.PI - .6, .35, 9], [Math.PI / 2, .22, 8.5], [2.2, .3, 10], [-Math.PI / 2, .12, 9], [.25, .1, 8.5], [Math.PI - .3, .9, 8], [Math.PI + .7, .08, 8.5]];
  addEventListener('pointerdown', e => { if (!garageEl.hidden && !e.target.closest?.('#garage,#mycars,#circ,#tc')) { GR.drag = [e.clientX, e.clientY]; GR.tgt = null; } });
  addEventListener('pointermove', e => { if (!GR.drag) return; GR.yaw -= (e.clientX - GR.drag[0]) * .008; GR.pitch = clamp(GR.pitch + (e.clientY - GR.drag[1]) * .006, -.35, 1.3); GR.drag = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => { GR.drag = null; });
  addEventListener('wheel', e => { if (!garageEl.hidden && !e.target.closest?.('#garage,#mycars,#circ')) { GR.dist = clamp(GR.dist * (1 + Math.sign(e.deltaY) * .1), 4, 16); GR.tgt = null; e.preventDefault(); } }, { passive: false });
  function garageStep(dt) {
    const open = !garageEl.hidden;
    if (!GR.on) {   // entrar: parar el coche en el suelo y olvidar estados de movimiento
      AU.sfx('garageIn'); GR.on = true; GR.was = { ...CAR.cfg }; GR.hu = CAR.cfg.huella; GR.yaw = camYaw.v + Math.PI * .8; GR.pitch = .12; GR.trick = null; GR.spin = 0; GR.tgt = null;
      S.grind = null; S.trick = null; S.vflip = null; S.drifting = false; S.combo = null; S.manual = null; S.wall = null; S.lip = null; S.airYaw = 0; S.wallRoll = 0; elBal.hidden = true; S.vx = S.vz = S.vy = S.w = 0; S.chute = S.apex = null; S.chK = S.chV = 0; chuteVis(0);
      S.y = groundH(S.x, S.z, S.y + .6); S.grounded = true; S.pitch = S.lean = 0;
      // taller limpio: fuera textos temporales (turbo +N, trucos…) y efectos de pantalla que se quedarían congelados
      HFX.clear(); setSty(elLines, 'opacity', '0'); elFlash.style.transition = 'none'; elFlash.style.opacity = 0; S.boost = 0; S.trauma = 0;
    }
    const thr = K.KeyW, brk = K.KeyS, hb = K.Space;   // en el taller las flechas eligen pieza: se prueba con WASD
    const sIn = (K.KeyA ? 1 : 0) - (K.KeyD ? 1 : 0);
    S.sSm += (sIn - S.sSm) * Math.min(1, dt * (sIn ? 7 : 10));
    for (const [code, q] of [['KeyQ', true], ['KeyE', false]]) if (pressed[code] && open && !GR.trick) { GR.trick = { T: TR[pickTrick(q)], t: 0 }; AU.sfx('trick', trickAxis(GR.trick.T)); }
    pressed.KeyQ = pressed.KeyE = pressed.Space = pressed.KeyP = pressed.KeyO = false;
    GR.spin = hb ? GR.spin * Math.exp(-6 * dt) : clamp(GR.spin + ((thr ? 40 : 0) - (brk ? 30 : 0)) * dt - GR.spin * .6 * dt, -12, 60);   // velocidad virtual de las ruedas
    GR.lift += ((open ? 3.2 : 0) - GR.lift) * Math.min(1, dt * 4);
    if (!open) {   // salir: caída en picado desde donde flota y aterrizaje con golpe (lo resuelve la física normal)
      const h = groundH(S.x, S.z, S.y + .6); S.y = h + GR.lift; S.grounded = false; S.vy = -30; S.airT = 0; S.slam = true;
      { const a = GR.was || {}, b = CAR.cfg, piezas = Object.keys(b).filter(k => a[k] !== b[k]); if (piezas.length) METER.track('car_changed', { clase: b.clase, piezas, cambia_clase: a.clase !== b.clase }); }   // solo qué partes, no los textos de serigrafía
      GR.on = false; GR.lift = 0; GR.trick = null; GR.show = null; GR.demo = null; TRL.clear(); LIVE.demoT = 0; camPos.copy(camera.position); return false;
    }
    let tR = 0, tP = 0, tY = 0;
    if (GR.trick) { const T = GR.trick.T; GR.trick.t += dt; const p = clamp(GR.trick.t / T.dur, 0, 1), e = (1 - (1 - p) ** 2.4) * TAU; tR = (T.roll || 0) * e; tP = (T.pitch || 0) * e; tY = (T.yaw || 0) * e; if (p >= 1) GR.trick = null; }
    const lT = S.sSm * -.055 * clamp(GR.spin / 20, 0, 1) + (hb ? S.sSm * .07 : 0), pT = thr ? -.035 : brk ? .04 : 0;
    S.leanV += (140 * (lT - S.lean) - 11 * S.leanV) * dt; S.lean += S.leanV * dt;
    S.pitchV += (140 * (pT - S.pitch) - 11 * S.pitchV) * dt; S.pitch += S.pitchV * dt;
    const t = performance.now() / 1000, bob = Math.sin(t * 1.6) * .08;
    if (GR.show != null) { GR.show += dt; const p = clamp(GR.show / 1.1, 0, 1); tY += (1 - (1 - p) ** 3) * TAU; if (p >= 1) GR.show = null; }   // vuelta de escaparate
    car.position.set(S.x, S.y + GR.lift + bob, S.z); car.rotation.y = S.yaw + (hb ? S.sSm * .35 : 0);
    tilt.rotation.set(S.pitch + tP, tY, S.lean + tR); body.scale.set(1, 1, 1); body.position.y = 0; body.rotation.set(0, 0, 0);
    GR.st = (GR.st ?? .65) + ((sIn || .65) - (GR.st ?? .65)) * Math.min(1, dt * 7);   // ruedas giradas en reposo: pose de catálogo
    for (const w of wheels) { w.sp.rotation.x += GR.spin * dt / .36; if (w.front) w.piv.rotation.y = GR.st * .45; }
    tailSet(brk || hb, brk && GR.spin < -1, null);
    const fx = Math.sin(car.rotation.y), fz = Math.cos(car.rotation.y);
    if (thr && GR.spin > 25) for (const ex of [exL, exR]) spawn(flamePal(CAR.cfg, [0xffffff, 0xffe070, 0xff8a20])[Math.random() * 3 | 0], ex.getWorldPosition(V()), V(-fx * 8 + rnd(-1, 1), rnd(0, 1.5), -fz * 8 + rnd(-1, 1)), .15, rnd(.2, .4), { basic: true });
    if (hb && GR.spin > 4) for (const k of [1, -1]) if (Math.random() < .5) spawn(smokeColor(CAR.cfg, smokeCols), toWorld(k * .88, -GR.lift - bob, -1.4).setY(S.y + GR.lift + bob + .1), V(rnd(-1, 1) - fx * 2, rnd(.5, 1.5), rnd(-1, 1) - fz * 2), rnd(.5, .8), rnd(.3, .55), { drag: 1.5, grow: true });
    if (GR.trick) for (const tp of [tipL, tipR]) spawn(0xf4f4ff, tp.getWorldPosition(V()), V(), .35, .22, { basic: true });
    const sh = groundH(S.x, S.z, S.y + .6); shadow.position.set(S.x, sh + .05, S.z); shadow.rotation.z = car.rotation.y; shadow.scale.setScalar(.9 + bob); shadow.material.opacity = .62;
    if (GR.tgt) {   // pestaña nueva: la cámara gira suave hasta su vista (arrastrar o la rueda la sueltan)
      const [dy, tp, td] = GR.tgt, k = Math.min(1, dt * 4), da = ((S.yaw + dy - GR.yaw) % TAU + TAU * 1.5) % TAU - Math.PI;
      GR.yaw += da * k; GR.pitch += (tp - GR.pitch) * k; GR.dist += (td - GR.dist) * k;
      if (Math.abs(da) < .005 && Math.abs(tp - GR.pitch) < .005 && Math.abs(td - GR.dist) < .02) GR.tgt = null;
    }
    const c = V(S.x, S.y + GR.lift * .55 + .6, S.z), d = GR.dist * Math.cos(GR.pitch);
    const cp = c.clone().add(V(Math.sin(GR.yaw) * d, Math.sin(GR.pitch) * GR.dist, Math.cos(GR.yaw) * d));
    cp.y = Math.max(cp.y, groundH(cp.x, cp.z, cp.y) + .5);
    camNear(c.x, c.z, GR.dist + 3);
    for (let k = 1; k <= 4 && segHit(c, cp) < 1; k++) { const pa = Math.min(1.3, GR.pitch + k * .3), dd = GR.dist * Math.cos(pa); cp.set(c.x + Math.sin(GR.yaw) * dd, c.y + Math.sin(pa) * GR.dist, c.z + Math.cos(GR.yaw) * dd); }   // pared detrás: mira desde más arriba
    camera.position.lerp(cp, Math.min(1, dt * (open ? 8 : 3))); pullIn(c, camera.position); camera.lookAt(c);
    camera.fov += (55 - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); sky.position.copy(camera.position);
    post.uniforms.uVig.value = .28; SPDO.speed(0);
    LIVE.demoT += dt;
    if (GR.demo != null) {   // huella recién elegida: se dibuja una rosquilla de muestra en el suelo, bajo el coche
      for (let i = 0; i < 2; i++) { GR.demo += dt * 1.7; for (const k of [0, 1]) { const r = k ? 3.1 : 4.7, x = S.x + Math.sin(GR.demo) * r, z = S.z + Math.cos(GR.demo) * r; trailSeg(k, V(x, groundH(x, z, S.y + .6), z), false); } }
      if (GR.demo > TAU * 1.5) { GR.demo = null; TRL.lift(0); TRL.lift(1); }
    }
    S.skid = hb && GR.spin > 4 ? .5 : 0;
    return true;
  }

  return { GR_VIEW, garageStep };
}
